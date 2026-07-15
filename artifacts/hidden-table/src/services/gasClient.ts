import { HIDDEN_TABLE_API_URL } from './hiddenTableApi';

/** Same 150s ceiling used by `generateReading`, applied to every auth/user-data call. */
export const GAS_REQUEST_TIMEOUT_MS = 150_000;

export interface GasResponse {
  success: boolean;
  message?: string;
  [key: string]: unknown;
}

export class GasApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GasApiError';
  }
}

/**
 * De-dupes identical in-flight action calls (same action + same payload) so a fast
 * double-click or a React Strict Mode double-invoke never fires two requests.
 */
const inFlight = new Map<string, Promise<GasResponse>>();

function buildKey(action: string, payload: Record<string, unknown>): string {
  try {
    return `${action}:${JSON.stringify(payload)}`;
  } catch {
    return `${action}:${Date.now()}`;
  }
}

async function parseGasResponse(response: Response): Promise<GasResponse> {
  const text = (await response.text()).trim();

  if (!response.ok) {
    throw new GasApiError(`Server merespons dengan status ${response.status}.`);
  }
  if (!text) {
    throw new GasApiError('Server tidak mengirimkan respons.');
  }
  if (text.startsWith('<!DOCTYPE') || text.startsWith('<html')) {
    throw new GasApiError('Endpoint Apps Script mengembalikan halaman HTML, bukan data JSON. Periksa deployment Web App.');
  }

  let data: GasResponse;
  try {
    data = JSON.parse(text) as GasResponse;
  } catch {
    throw new GasApiError('Format respons server tidak valid.');
  }

  if (!data.success) {
    throw new GasApiError(data.message || 'Gagal memproses permintaan.');
  }
  return data;
}

/**
 * Generic caller for every Apps Script `action` beyond `generateReading` /
 * `getDailyCard` (which keep their own dedicated functions in `hiddenTableApi.ts`).
 * Never logs the payload verbatim in production — only the action name — so a
 * `session_token` or Google identity token never ends up in the console.
 */
export async function callGasAction(
  action: string,
  payload: Record<string, unknown> = {},
  signal?: AbortSignal,
): Promise<GasResponse> {
  const body = { action, ...payload };
  const key = buildKey(action, payload);
  const existing = inFlight.get(key);
  if (existing) return existing;

  if (import.meta.env.DEV) {
    console.info('[HiddenTable] GAS action', action);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GAS_REQUEST_TIMEOUT_MS);
  const combinedSignal = signal
    ? anySignal([signal, controller.signal])
    : controller.signal;

  const requestPromise = fetch(HIDDEN_TABLE_API_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(body),
    redirect: 'follow',
    signal: combinedSignal,
  })
    .then(parseGasResponse)
    .catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new GasApiError('Permintaan memakan waktu terlalu lama dan dibatalkan.');
      }
      if (error instanceof GasApiError) throw error;
      throw new GasApiError(error instanceof Error ? error.message : 'Terjadi kesalahan jaringan.');
    })
    .finally(() => {
      clearTimeout(timeoutId);
      inFlight.delete(key);
    });

  inFlight.set(key, requestPromise);
  return requestPromise;
}

/** Minimal AbortSignal.any polyfill (Safari <17.4 / older Chromium in some webviews). */
function anySignal(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal !== 'undefined' && 'any' in AbortSignal) {
    return (AbortSignal as unknown as { any: (s: AbortSignal[]) => AbortSignal }).any(signals);
  }
  const controller = new AbortController();
  for (const s of signals) {
    if (s.aborted) {
      controller.abort();
      break;
    }
    s.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return controller.signal;
}
