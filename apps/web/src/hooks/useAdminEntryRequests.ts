import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { AdminEntryRequestsViewProps } from "@/components/admin/AdminEntryRequestsView";
import { AdminApiError, fetchEntryRequests, logout, reviewEntryRequest } from "@/lib/adminApi";

interface CredentialDraft {
  readonly username: string;
  readonly password: string;
}

const emptyDraft: CredentialDraft = { username: "", password: "" };

export function useAdminEntryRequests(): AdminEntryRequestsViewProps {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [savingId, setSavingId] = useState<string | undefined>(undefined);
  const [drafts, setDrafts] = useState<Record<string, CredentialDraft>>({});

  const list = useQuery({
    queryKey: ["entry-requests"],
    queryFn: fetchEntryRequests,
    refetchInterval: 3000,
  });

  useEffect(() => {
    if (list.error instanceof AdminApiError && list.error.status === 401) {
      void navigate("/admin/login");
    }
  }, [list.error, navigate]);

  const review = useMutation({
    mutationFn: ({
      id,
      action,
      username,
      password,
    }: {
      readonly id: string;
      readonly action: "verify" | "reject";
      readonly username?: string;
      readonly password?: string;
    }) =>
      reviewEntryRequest(
        id,
        action,
        action === "verify" ? { username: username ?? "", password: password ?? "" } : undefined,
      ),
    onMutate: (variables) => {
      setSavingId(variables.id);
    },
    onSuccess: async (_result, variables) => {
      setDrafts((current) => {
        if (current[variables.id] === undefined) {
          return current;
        }
        const next = { ...current };
        delete next[variables.id];
        return next;
      });
      await queryClient.invalidateQueries({ queryKey: ["entry-requests"] });
    },
    onSettled: () => {
      setSavingId(undefined);
    },
  });

  const error = review.isError
    ? review.error instanceof AdminApiError
      ? review.error.message
      : "Could not update the entry request."
    : list.isError && !(list.error instanceof AdminApiError && list.error.status === 401)
      ? "Could not load entry requests."
      : undefined;

  return {
    requests: list.data ?? [],
    isLoading: list.isLoading,
    isSaving: review.isPending,
    error,
    savingId,
    usernameFor: (id) => drafts[id]?.username ?? emptyDraft.username,
    passwordFor: (id) => drafts[id]?.password ?? emptyDraft.password,
    onUsernameChange: (id, username) => {
      setDrafts((current) => ({
        ...current,
        [id]: { username, password: current[id]?.password ?? "" },
      }));
    },
    onPasswordChange: (id, password) => {
      setDrafts((current) => ({
        ...current,
        [id]: { username: current[id]?.username ?? "", password },
      }));
    },
    onGoHome: () => {
      void navigate("/");
    },
    onGoToSubmissions: () => {
      void navigate("/admin");
    },
    onGoToEntryRequests: () => {
      void navigate("/admin/entry-requests");
    },
    onOpenSubmission: (id) => {
      void navigate(`/admin/submissions/${id}`);
    },
    onApprove: (id) => {
      const draft = drafts[id] ?? emptyDraft;
      review.mutate({ id, action: "verify", username: draft.username, password: draft.password });
    },
    onReject: (id) => {
      review.mutate({ id, action: "reject" });
    },
    onLogout: () => {
      void logout().finally(async () => {
        queryClient.clear();
        await navigate("/admin/login");
      });
    },
  };
}
