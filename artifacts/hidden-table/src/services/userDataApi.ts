import type { Collection, ReadingResult, Settings, FavoriteCard } from '../types';
import { callGasAction } from './gasClient';
import { getSessionToken } from './session';

function requireSession(): string {
  const token = getSessionToken();
  if (!token) throw new Error('Tidak ada sesi aktif.');
  return token;
}

/* ---------------------------------- Readings ---------------------------------- */

export async function getUserReadings(): Promise<ReadingResult[]> {
  const session_token = requireSession();
  const response = await callGasAction('getUserReadings', { session_token });
  return Array.isArray(response.readings) ? (response.readings as ReadingResult[]) : [];
}

export async function saveUserReading(reading: ReadingResult): Promise<void> {
  const session_token = requireSession();
  await callGasAction('saveUserReading', { session_token, reading });
}

export async function updateUserReading(id: string, patch: Partial<ReadingResult>): Promise<void> {
  const session_token = requireSession();
  await callGasAction('updateUserReading', { session_token, reading_id: id, patch });
}

export async function deleteUserReading(id: string): Promise<void> {
  const session_token = requireSession();
  await callGasAction('deleteUserReading', { session_token, reading_id: id });
}

export async function toggleFavoriteReading(id: string, favorite: boolean): Promise<void> {
  const session_token = requireSession();
  await callGasAction('toggleFavoriteReading', { session_token, reading_id: id, favorite });
}

/* ---------------------------------- Settings ---------------------------------- */

export async function getUserSettings(): Promise<Partial<Settings> | null> {
  const session_token = requireSession();
  const response = await callGasAction('getUserSettings', { session_token });
  return (response.settings as Partial<Settings>) ?? null;
}

export async function saveUserSettings(settings: Settings): Promise<void> {
  const session_token = requireSession();
  await callGasAction('saveUserSettings', {
    session_token,
    language: settings.language,
    sound: settings.soundEnabled,
    reduce_motion: settings.reduceMotion,
    animation_level: settings.animationIntensity,
    theme: 'dark',
  });
}

/* -------------------------------- Favorite cards -------------------------------- */

export async function getFavoriteCards(): Promise<FavoriteCard[]> {
  const session_token = requireSession();
  const response = await callGasAction('getFavoriteCards', { session_token });
  const raw = Array.isArray(response.favorites) ? response.favorites : [];
  return raw
    .map((f) => {
      const item = f as Record<string, unknown>;
      const cardId = Number(item.card_id ?? item.cardId);
      if (!Number.isFinite(cardId)) return null;
      return { cardId, createdAt: typeof item.created_at === 'string' ? item.created_at : new Date().toISOString() };
    })
    .filter((f): f is FavoriteCard => f !== null);
}

export async function saveFavoriteCard(cardId: number): Promise<void> {
  const session_token = requireSession();
  await callGasAction('saveFavoriteCard', { session_token, card_id: cardId });
}

export async function removeFavoriteCard(cardId: number): Promise<void> {
  const session_token = requireSession();
  await callGasAction('removeFavoriteCard', { session_token, card_id: cardId });
}

/* ---------------------------------- Collections ---------------------------------- */

export async function getCollections(): Promise<Collection[]> {
  const session_token = requireSession();
  const response = await callGasAction('getCollections', { session_token });
  return Array.isArray(response.collections) ? (response.collections as Collection[]) : [];
}

export async function createCollection(name: string, description?: string): Promise<Collection> {
  const session_token = requireSession();
  const response = await callGasAction('createCollection', { session_token, name, description: description ?? '' });
  return response.collection as Collection;
}

export async function updateCollection(id: string, patch: { name?: string; description?: string }): Promise<void> {
  const session_token = requireSession();
  await callGasAction('updateCollection', { session_token, collection_id: id, ...patch });
}

export async function deleteCollection(id: string): Promise<void> {
  const session_token = requireSession();
  await callGasAction('deleteCollection', { session_token, collection_id: id });
}

export async function addReadingToCollection(collectionId: string, readingId: string): Promise<void> {
  const session_token = requireSession();
  await callGasAction('addReadingToCollection', { session_token, collection_id: collectionId, reading_id: readingId });
}

export async function removeReadingFromCollection(collectionId: string, readingId: string): Promise<void> {
  const session_token = requireSession();
  await callGasAction('removeReadingFromCollection', { session_token, collection_id: collectionId, reading_id: readingId });
}

/* ---------------------------------- Stats / calendar ---------------------------------- */

export interface UserStats {
  totalReadings: number;
  currentStreak: number;
  longestStreak: number;
  favoriteSpread?: string;
  mostFrequentCard?: string;
  mostCommonCategory?: string;
}

export async function getUserStats(): Promise<UserStats> {
  const session_token = requireSession();
  const response = await callGasAction('getUserStats', { session_token });
  const s = (response.stats ?? response) as Record<string, unknown>;
  return {
    totalReadings: Number(s.total_readings ?? s.totalReadings ?? 0),
    currentStreak: Number(s.current_streak ?? s.currentStreak ?? 0),
    longestStreak: Number(s.longest_streak ?? s.longestStreak ?? 0),
    favoriteSpread: typeof s.favorite_spread === 'string' ? s.favorite_spread : undefined,
    mostFrequentCard: typeof s.most_frequent_card === 'string' ? s.most_frequent_card : undefined,
    mostCommonCategory: typeof s.most_common_category === 'string' ? s.most_common_category : undefined,
  };
}

export interface CalendarActivity {
  date: string;
  readingCount: number;
  hasDailyReflection: boolean;
}

export async function getReadingCalendar(month: string): Promise<CalendarActivity[]> {
  const session_token = requireSession();
  const response = await callGasAction('getReadingCalendar', { session_token, month });
  const raw = Array.isArray(response.days) ? response.days : [];
  return raw.map((d) => {
    const item = d as Record<string, unknown>;
    return {
      date: String(item.date ?? ''),
      readingCount: Number(item.reading_count ?? item.readingCount ?? 0),
      hasDailyReflection: Boolean(item.has_daily_reflection ?? item.hasDailyReflection),
    };
  });
}
