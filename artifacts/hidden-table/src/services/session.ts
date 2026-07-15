const SESSION_KEY = 'the-hidden-table:session-token';

/**
 * Reads the current session token from localStorage. Never logged, never sent
 * anywhere except as the `session_token` field of an Apps Script request body.
 */
export function getSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionToken(token: string): void {
  try {
    localStorage.setItem(SESSION_KEY, token);
  } catch {
    /* ignore — auth simply won't persist across reloads */
  }
}

export function clearSessionToken(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function hasSessionToken(): boolean {
  return getSessionToken() !== null;
}
