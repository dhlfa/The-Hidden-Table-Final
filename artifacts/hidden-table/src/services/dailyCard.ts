import type { DailyCard, Orientation } from '../types';
import { tarotCards } from '../data/cards';
import { getTodayKey } from '../utils/date';
import { fetchDailyCardFromApi } from './hiddenTableApi';

const STORAGE_KEY = 'the-hidden-table:daily-card';
const HISTORY_KEY = 'the-hidden-table:daily-card-history';
const MAX_HISTORY = 60;
const API_TIMEOUT_MS = 10_000;

function readHistory(): DailyCard[] {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? (parsed as DailyCard[]) : [];
  } catch {
    return [];
  }
}

function persistHistory(history: DailyCard[]): void {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY))); } catch { /* ignore */ }
}

function upsertHistory(daily: DailyCard): void {
  const history = readHistory();
  const withoutToday = history.filter((h) => h.date !== daily.date);
  persistHistory([daily, ...withoutToday]);
}

function readCachedToday(today: string): DailyCard | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed: DailyCard = JSON.parse(stored);
    return parsed.date === today ? parsed : null;
  } catch {
    return null;
  }
}

function buildLocalDailyCard(today: string): DailyCard {
  const card = tarotCards[Math.floor(Math.random() * tarotCards.length)];
  const orientation: Orientation = Math.random() > 0.5 ? 'upright' : 'reversed';
  const reflection = orientation === 'upright' ? card.upright : card.reversed;
  return { date: today, card, orientation, reflection, source: 'local' };
}

function persistCurrent(daily: DailyCard): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(daily)); } catch { /* ignore */ }
  upsertHistory(daily);
}

/**
 * Synchronous, cache/local-only lookup — used for the very first render so the UI has
 * something to show immediately while `refreshDailyCard` attempts the live API in the
 * background.
 */
export function getOrCreateDailyCard(): DailyCard {
  const today = getTodayKey();
  const cached = readCachedToday(today);
  if (cached) return cached;
  const local = buildLocalDailyCard(today);
  persistCurrent(local);
  return local;
}

/**
 * Attempts to fetch today's card from the Apps Script `getDailyCard` endpoint. On success,
 * the result is cached and returned; on any failure (network, timeout, malformed response,
 * or unknown card id) the existing local/cached card is kept and an error is thrown so the
 * caller can show a subtle "offline" indicator without blocking the reveal flow.
 */
export async function refreshDailyCard(): Promise<DailyCard> {
  const today = getTodayKey();
  const cached = readCachedToday(today);
  if (cached && cached.source === 'api') return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetchDailyCardFromApi(controller.signal);
    clearTimeout(timeout);
    if (!response.card) throw new Error('Respons kartu harian tidak lengkap.');
    const card = tarotCards.find((c) => c.id === response.card!.id);
    if (!card) throw new Error('Kartu tidak dikenali.');
    const orientation: Orientation = response.card.orientation === 'reversed' ? 'reversed' : 'upright';
    const reflection = response.card.reflection || (orientation === 'upright' ? card.upright : card.reversed);
    const daily: DailyCard = {
      date: response.date || today,
      card,
      orientation,
      reflection,
      source: 'api',
      // Preserve any local favorite/mood/note already set on today's cached card.
      favorite: cached?.favorite,
      mood: cached?.mood,
      note: cached?.note,
    };
    persistCurrent(daily);
    return daily;
  } catch (error) {
    clearTimeout(timeout);
    throw error instanceof Error ? error : new Error('Gagal memuat kartu harian dari server.');
  }
}

export function toggleDailyCardFavorite(daily: DailyCard): DailyCard {
  const next: DailyCard = { ...daily, favorite: !daily.favorite };
  persistCurrent(next);
  return next;
}

export function updateDailyCardMood(daily: DailyCard, mood: string): DailyCard {
  const next: DailyCard = { ...daily, mood };
  persistCurrent(next);
  return next;
}

export function updateDailyCardNote(daily: DailyCard, note: string): DailyCard {
  const next: DailyCard = { ...daily, note };
  persistCurrent(next);
  return next;
}

export function getDailyCardHistory(): DailyCard[] {
  return readHistory();
}
