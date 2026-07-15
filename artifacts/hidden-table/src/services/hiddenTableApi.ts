import type { SelectedCard, Spread, Language } from '../types';

const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbweGNjDwsVjmElROrLfIdFQcrkRUiV7CIDxpN4pZMleYwgPtVxJ4F_Xwn_UKWRdQ443/exec';

const API_URL = (import.meta.env.VITE_HIDDEN_TABLE_API_URL || DEFAULT_API_URL).trim();

/** Same Apps Script endpoint, exposed for the auth/user-data services so no second URL is ever introduced. */
export const HIDDEN_TABLE_API_URL = API_URL;

/** Single source of truth for the question length cap, shared by UI and request validation. */
export const QUESTION_MAX_LENGTH = 300;

/** How long a single request is allowed to run before we give up and surface an error. */
export const REQUEST_TIMEOUT_MS = 150_000;

export interface ApiCardPayload {
  id: number;
  position: string;
  name: string;
  orientation: 'upright' | 'reversed';
  meaning: string;
  keywords: string;
}

export interface ApiResponse {
  success: boolean;
  message: string;
  reading_id: string;
  result: string;
  question: string;
  category: string;
  spread: string;
  cards: unknown[];
}

export interface GenerateReadingParams {
  question: string;
  category: string;
  spread: Spread;
  cards: SelectedCard[];
  language: Language;
}

export interface DailyCardApiResponse {
  success: boolean;
  message?: string;
  date?: string;
  card?: {
    id: number;
    name: string;
    orientation: 'upright' | 'reversed';
    reflection?: string;
  };
}

async function parseResponse<T extends { success: boolean; message?: string }>(response: Response): Promise<T> {
  const text = (await response.text()).trim();

  if (!response.ok) {
    throw new Error(`Server merespons dengan status ${response.status}.`);
  }
  if (!text) {
    throw new Error('Server tidak mengirimkan respons.');
  }
  if (text.startsWith('<!DOCTYPE') || text.startsWith('<html')) {
    throw new Error('Endpoint Apps Script mengembalikan halaman HTML, bukan data JSON. Periksa deployment Web App.');
  }

  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    throw new Error('Format respons server tidak valid.');
  }

  if (!data.success) {
    throw new Error(data.message || 'Gagal memproses permintaan.');
  }
  return data;
}

/**
 * De-dupes identical in-flight `generateReading` calls (e.g. two effects firing under
 * StrictMode, or a fast double-click) so only one network request is made; every caller
 * for the same key shares the same settling promise.
 */
const inFlightReadingRequests = new Map<string, Promise<ApiResponse>>();

function buildRequestKey(payload: unknown): string {
  try {
    return JSON.stringify(payload);
  } catch {
    return String(Date.now());
  }
}

export async function generateReading(
  params: GenerateReadingParams,
  signal?: AbortSignal,
): Promise<ApiResponse> {
  const { question, category, spread, cards, language } = params;
  const cleanQuestion = question.trim().slice(0, QUESTION_MAX_LENGTH);

  if (!cleanQuestion) throw new Error('Pertanyaan tidak boleh kosong.');
  if (cards.length !== spread.cardCount) {
    throw new Error('Jumlah kartu tidak sesuai dengan spread yang dipilih.');
  }

  const cardPayload: ApiCardPayload[] = cards.map((sc) => ({
    id: sc.card.id,
    position: sc.positionName,
    name: sc.card.name,
    orientation: sc.orientation,
    meaning: sc.orientation === 'upright' ? sc.card.upright : sc.card.reversed,
    keywords: sc.card.keywords.join(', '),
  }));

  const payload = {
    action: 'generateReading',
    question: cleanQuestion,
    category,
    spread: spread.name,
    language,
    cards: cardPayload,
  };

  const requestKey = buildRequestKey(payload);
  const existing = inFlightReadingRequests.get(requestKey);
  if (existing) return existing;

  if (import.meta.env.DEV) {
    console.info('[HiddenTable] Mengirim pembacaan', {
      action: payload.action,
      category,
      spread: spread.name,
      language,
      cardCount: cards.length,
    });
  }

  const requestPromise = fetch(API_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
    signal,
  })
    .then((response) => parseResponse<ApiResponse>(response))
    .finally(() => {
      inFlightReadingRequests.delete(requestKey);
    });

  inFlightReadingRequests.set(requestKey, requestPromise);
  return requestPromise;
}

/**
 * Fetches today's daily card from the same Apps Script backend (`action=getDailyCard`).
 * Callers are responsible for caching the result and falling back to a local card when
 * this rejects (network failure, timeout, or a non-success response).
 */
export async function fetchDailyCardFromApi(signal?: AbortSignal): Promise<DailyCardApiResponse> {
  const url = new URL(API_URL);
  url.searchParams.set('action', 'getDailyCard');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  return parseResponse<DailyCardApiResponse>(response);
}
