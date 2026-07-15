import { useState, useEffect, useCallback, useRef } from 'react';
import type { ReadingResult, SelectedCard } from '../types';
import { getSessionToken } from '../services/session';
import * as userDataApi from '../services/userDataApi';

const STORAGE_KEY = 'the-hidden-table:journal';
const MAX_ENTRIES = 100;

/**
 * Guards the one-time "pull from server" fetch so it fires once per authenticated
 * session rather than once per `useJournal()` call site (several pages mount it
 * concurrently). Reset on logout by `clearServerJournalCache`.
 */
let serverJournalFetched = false;

export function clearServerJournalCache(): void {
  serverJournalFetched = false;
}

function mergeServerEntries(local: ReadingResult[], server: ReadingResult[]): ReadingResult[] {
  const byId = new Map<string, ReadingResult>();
  for (const entry of local) byId.set(entry.id, entry);
  // Server is the source of truth once logged in — it overwrites any local entry with the same id.
  for (const entry of server) byId.set(entry.id, entry);
  return Array.from(byId.values())
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, MAX_ENTRIES);
}

/**
 * Older builds stored the AI narrative split across `overallReflection` /
 * `positionMeanings` / `patternBetweenCards` / `reflection` / `considerations`,
 * and used `note` instead of `personalNote`. This coerces any shape found in
 * localStorage into the current `ReadingResult` contract without discarding data.
 */
function migrateEntry(raw: unknown): ReadingResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.cards) || typeof r.id !== 'string') return null;

  let aiResult = typeof r.aiResult === 'string' ? r.aiResult : '';
  if (!aiResult) {
    const legacyParts = [
      typeof r.overallReflection === 'string' ? r.overallReflection : '',
      typeof r.reflection === 'string' ? r.reflection : '',
      Array.isArray(r.positionMeanings)
        ? (r.positionMeanings as Array<{ positionName?: string; meaning?: string }>)
            .map((p) => (p?.positionName && p?.meaning ? `**${p.positionName}**: ${p.meaning}` : ''))
            .filter(Boolean)
            .join('\n')
        : '',
      typeof r.patternBetweenCards === 'string' ? r.patternBetweenCards : '',
      typeof r.considerations === 'string' ? r.considerations : '',
    ].filter(Boolean);
    aiResult = legacyParts.join('\n\n');
  }

  return {
    id: r.id as string,
    date: typeof r.date === 'string' ? r.date : new Date().toISOString(),
    question: typeof r.question === 'string' ? r.question : '',
    category: typeof r.category === 'string' ? r.category : 'General',
    spreadId: typeof r.spreadId === 'string' ? r.spreadId : '',
    spreadName: typeof r.spreadName === 'string' ? r.spreadName : '',
    cards: r.cards as SelectedCard[],
    aiResult,
    readingId: typeof r.readingId === 'string' ? r.readingId : undefined,
    favorite: typeof r.favorite === 'boolean' ? r.favorite : false,
    personalNote: typeof r.personalNote === 'string' ? r.personalNote : (typeof r.note === 'string' ? r.note : ''),
    moodBefore: typeof r.moodBefore === 'string' ? r.moodBefore : undefined,
    moodAfter: typeof r.moodAfter === 'string' ? r.moodAfter : undefined,
    clarifyingCard: (r.clarifyingCard as SelectedCard | undefined) ?? undefined,
    clarifyingNote: typeof r.clarifyingNote === 'string' ? r.clarifyingNote : undefined,
    followUps: Array.isArray(r.followUps) ? (r.followUps as ReadingResult['followUps']) : [],
    isOffline: typeof r.isOffline === 'boolean' ? r.isOffline : undefined,
  };
}

function readEntries(): ReadingResult[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) return [];
    const migrated = parsed.map(migrateEntry).filter((e): e is ReadingResult => e !== null).slice(0, MAX_ENTRIES);
    return migrated;
  } catch {
    return [];
  }
}

function persist(entries: ReadingResult[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch { /* ignore */ }
}

export function useJournal() {
  const [entries, setEntries] = useState<ReadingResult[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  useEffect(() => {
    const loaded = readEntries();
    setEntries(loaded);
    // Persist once so the migrated shape is written back and future reads skip re-migration.
    if (loaded.length > 0) persist(loaded);

    if (getSessionToken() && !serverJournalFetched) {
      serverJournalFetched = true;
      setSyncing(true);
      userDataApi.getUserReadings()
        .then((serverEntries) => {
          if (!mountedRef.current) return;
          const merged = mergeServerEntries(loaded, serverEntries);
          persist(merged);
          setEntries(merged);
        })
        .catch((error) => {
          serverJournalFetched = false; // allow a retry on the next mount/navigation
          if (mountedRef.current) setSyncError(error instanceof Error ? error.message : 'Gagal memuat jurnal dari server.');
        })
        .finally(() => { if (mountedRef.current) setSyncing(false); });
    }
  }, []);

  /** Best-effort push to the backend; never throws, so guest fallback / offline use is unaffected. */
  const pushToServer = useCallback((fn: () => Promise<void>) => {
    if (!getSessionToken()) return;
    fn().catch((error) => {
      console.warn('[HiddenTable] Gagal sinkronisasi jurnal ke server:', error instanceof Error ? error.message : error);
    });
  }, []);

  const save = useCallback((result: ReadingResult) => {
    setEntries((previous) => {
      const withoutDuplicate = previous.filter((entry) => entry.id !== result.id);
      const next = [result, ...withoutDuplicate].slice(0, MAX_ENTRIES);
      persist(next);
      return next;
    });
    pushToServer(() => userDataApi.saveUserReading(result));
  }, [pushToServer]);

  const update = useCallback((id: string, patch: Partial<ReadingResult>) => {
    setEntries((previous) => {
      const next = previous.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry));
      persist(next);
      return next;
    });
    pushToServer(() => userDataApi.updateUserReading(id, patch));
  }, [pushToServer]);

  const remove = useCallback((id: string) => {
    setEntries((previous) => {
      const next = previous.filter((entry) => entry.id !== id);
      persist(next);
      return next;
    });
    pushToServer(() => userDataApi.deleteUserReading(id));
  }, [pushToServer]);

  const clearAll = useCallback(() => {
    setEntries([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    let nextFavorite = false;
    setEntries((previous) => {
      const next = previous.map((entry) => {
        if (entry.id !== id) return entry;
        nextFavorite = !entry.favorite;
        return { ...entry, favorite: nextFavorite };
      });
      persist(next);
      return next;
    });
    pushToServer(() => userDataApi.toggleFavoriteReading(id, nextFavorite));
  }, [pushToServer]);

  const updateNote = useCallback((id: string, personalNote: string) => {
    setEntries((previous) => {
      const next = previous.map((entry) => (entry.id === id ? { ...entry, personalNote } : entry));
      persist(next);
      return next;
    });
    pushToServer(() => userDataApi.updateUserReading(id, { personalNote }));
  }, [pushToServer]);

  return { entries, save, update, remove, clearAll, toggleFavorite, updateNote, syncing, syncError };
}
