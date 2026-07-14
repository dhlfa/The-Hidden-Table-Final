import { MEMBER_LEVELS, type MemberLevel } from '../types';
import { getTodayKey } from '../utils/date';

const STREAK_KEY = 'the-hidden-table:streak';
const TOTAL_READINGS_KEY = 'the-hidden-table:total-readings';

interface StreakData {
  current: number;
  longest: number;
  lastDate: string | null;
}

function readStreak(): StreakData {
  try {
    const stored = localStorage.getItem(STREAK_KEY);
    if (!stored) return { current: 0, longest: 0, lastDate: null };
    const parsed = JSON.parse(stored) as Partial<StreakData>;
    return {
      current: typeof parsed.current === 'number' ? parsed.current : 0,
      longest: typeof parsed.longest === 'number' ? parsed.longest : 0,
      lastDate: typeof parsed.lastDate === 'string' ? parsed.lastDate : null,
    };
  } catch {
    return { current: 0, longest: 0, lastDate: null };
  }
}

function writeStreak(data: StreakData): void {
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(data)); } catch { /* ignore */ }
}

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86_400_000);
}

/** Records that a reading happened today (any reading: spread, daily card, etc.). Idempotent per day. */
export function recordReadingActivity(): StreakData {
  const today = getTodayKey();
  const streak = readStreak();

  if (streak.lastDate === today) return streak;

  const gap = streak.lastDate ? daysBetween(streak.lastDate, today) : null;
  const nextCurrent = gap === 1 ? streak.current + 1 : 1;
  const next: StreakData = {
    current: nextCurrent,
    longest: Math.max(streak.longest, nextCurrent),
    lastDate: today,
  };
  writeStreak(next);

  try {
    const total = Number(localStorage.getItem(TOTAL_READINGS_KEY) || '0') + 1;
    localStorage.setItem(TOTAL_READINGS_KEY, String(total));
  } catch { /* ignore */ }

  return next;
}

export function getStreak(): StreakData {
  const today = getTodayKey();
  const streak = readStreak();
  if (streak.lastDate && daysBetween(streak.lastDate, today) > 1) {
    // Streak broken — current resets to 0 for display purposes, but longest is preserved.
    return { ...streak, current: 0 };
  }
  return streak;
}

export function getTotalReadings(): number {
  try {
    return Number(localStorage.getItem(TOTAL_READINGS_KEY) || '0');
  } catch {
    return 0;
  }
}

export function getMemberLevel(totalReadings: number): { level: MemberLevel; next: MemberLevel | null; progress: number } {
  let current = MEMBER_LEVELS[0];
  let next: MemberLevel | null = null;
  for (let i = 0; i < MEMBER_LEVELS.length; i += 1) {
    if (totalReadings >= MEMBER_LEVELS[i].minReadings) {
      current = MEMBER_LEVELS[i];
      next = MEMBER_LEVELS[i + 1] ?? null;
    }
  }
  const progress = next
    ? Math.min(1, (totalReadings - current.minReadings) / (next.minReadings - current.minReadings))
    : 1;
  return { level: current, next, progress };
}
