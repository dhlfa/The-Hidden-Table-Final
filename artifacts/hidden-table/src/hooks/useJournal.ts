import { useState, useEffect, useCallback } from 'react';
import type { ReadingResult, SelectedCard } from '../types';

const STORAGE_KEY = 'the-hidden-table:journal';
const MAX_ENTRIES = 100;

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

  useEffect(() => {
    const loaded = readEntries();
    setEntries(loaded);
    // Persist once so the migrated shape is written back and future reads skip re-migration.
    if (loaded.length > 0) persist(loaded);
  }, []);

  const save = useCallback((result: ReadingResult) => {
    setEntries((previous) => {
      const withoutDuplicate = previous.filter((entry) => entry.id !== result.id);
      const next = [result, ...withoutDuplicate].slice(0, MAX_ENTRIES);
      persist(next);
      return next;
    });
  }, []);

  const update = useCallback((id: string, patch: Partial<ReadingResult>) => {
    setEntries((previous) => {
      const next = previous.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry));
      persist(next);
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setEntries((previous) => {
      const next = previous.filter((entry) => entry.id !== id);
      persist(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setEntries([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setEntries((previous) => {
      const next = previous.map((entry) => (entry.id === id ? { ...entry, favorite: !entry.favorite } : entry));
      persist(next);
      return next;
    });
  }, []);

  const updateNote = useCallback((id: string, personalNote: string) => {
    setEntries((previous) => {
      const next = previous.map((entry) => (entry.id === id ? { ...entry, personalNote } : entry));
      persist(next);
      return next;
    });
  }, []);

  return { entries, save, update, remove, clearAll, toggleFavorite, updateNote };
}
