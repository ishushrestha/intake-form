export interface RecordsAdminLogin {
  readonly username: string;
  readonly password: string;
}

/**
 * One-time records-admin logins for a verify job. Held only in this process.
 * Never written to SQLite, responses to the browser, logs, or screenshots.
 */
const credentials = new Map<string, RecordsAdminLogin>();

export function storeRecordsAdminCredentials(id: string, login: RecordsAdminLogin): void {
  credentials.set(id, login);
}

export function takeRecordsAdminCredentials(id: string): RecordsAdminLogin | undefined {
  const login = credentials.get(id);
  credentials.delete(id);
  return login;
}

export function hasRecordsAdminCredentials(id: string): boolean {
  return credentials.has(id);
}

/** Empties memory the way an API process restart would. */
export function clearRecordsAdminCredentials(): void {
  credentials.clear();
}
