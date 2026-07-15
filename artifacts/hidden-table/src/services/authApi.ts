import type { AuthUser, ReadingResult } from '../types';
import { callGasAction } from './gasClient';
import { getSessionToken } from './session';

export interface LoginResult {
  user: AuthUser;
  sessionToken: string;
}

function toAuthUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  if (typeof u.userId !== 'string' && typeof u.user_id !== 'string') return null;
  return {
    userId: (u.userId as string) ?? (u.user_id as string),
    email: typeof u.email === 'string' ? u.email : '',
    displayName: typeof u.displayName === 'string' ? u.displayName : (typeof u.display_name === 'string' ? u.display_name : ''),
    photoUrl: typeof u.photoUrl === 'string' ? u.photoUrl : (typeof u.photo_url === 'string' ? u.photo_url : undefined),
    provider: typeof u.provider === 'string' ? u.provider : 'google',
    createdAt: typeof u.createdAt === 'string' ? u.createdAt : (typeof u.created_at === 'string' ? u.created_at : undefined),
  };
}

/**
 * Exchanges a Google Identity Services credential (JWT) for a `session_token` minted
 * by Apps Script. The identity token itself is never persisted or logged — only the
 * resulting session token is stored (via `session.ts`).
 */
export async function loginWithGoogle(idToken: string): Promise<LoginResult> {
  const response = await callGasAction('loginWithGoogle', { id_token: idToken });
  const user = toAuthUser(response.user);
  const sessionToken = typeof response.session_token === 'string' ? response.session_token : '';
  if (!user || !sessionToken) {
    throw new Error('Respons login tidak lengkap dari server.');
  }
  return { user, sessionToken };
}

export async function logout(): Promise<void> {
  const sessionToken = getSessionToken();
  if (!sessionToken) return;
  await callGasAction('logout', { session_token: sessionToken });
}

/** Resolves to `null` (not throwing) whenever the session is missing/invalid — callers fall back to guest mode. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const sessionToken = getSessionToken();
  if (!sessionToken) return null;
  try {
    const response = await callGasAction('getCurrentUser', { session_token: sessionToken });
    return toAuthUser(response.user);
  } catch {
    return null;
  }
}

export interface SyncGuestDataResult {
  syncedCount: number;
}

/** Pushes local guest journal entries to the server, keyed by client-generated `id` so re-runs never duplicate. */
export async function syncGuestData(entries: ReadingResult[]): Promise<SyncGuestDataResult> {
  const sessionToken = getSessionToken();
  if (!sessionToken) throw new Error('Tidak ada sesi aktif.');
  const response = await callGasAction('syncGuestData', {
    session_token: sessionToken,
    readings: entries,
  });
  const syncedCount = typeof response.synced_count === 'number' ? response.synced_count : entries.length;
  return { syncedCount };
}
