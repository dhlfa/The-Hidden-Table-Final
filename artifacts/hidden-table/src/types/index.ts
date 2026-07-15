export type Orientation = 'upright' | 'reversed';

export interface TarotCardData {
  id: number;
  name: string;
  arcana: 'major' | 'minor';
  element?: string;
  keywords: string[];
  upright: string;
  reversed: string;
  symbolism: string;
  accentColor: string;
}

export interface SpreadPosition {
  name: string;
  meaning: string;
}

export interface Spread {
  id: string;
  name: string;
  description: string;
  cardCount: number;
  positions: SpreadPosition[];
}

export interface SelectedCard {
  card: TarotCardData;
  orientation: Orientation;
  positionIndex: number;
  positionName: string;
}

export interface PositionMeaning {
  positionName: string;
  meaning: string;
}

/** A single follow-up exchange with The Keeper after the main reading. */
export interface FollowUpExchange {
  id: string;
  question: string;
  answer: string;
  date: string;
}

/**
 * Canonical shape for a saved reading. The AI's full response is kept as a single
 * markdown string (`aiResult`) rather than split into separate fields, since the
 * Apps Script backend already returns one composed narrative.
 */
export interface ReadingResult {
  id: string;
  date: string;
  question: string;
  category: string;
  spreadId: string;
  spreadName: string;
  cards: SelectedCard[];
  aiResult: string;
  readingId?: string;
  favorite?: boolean;
  personalNote?: string;
  moodBefore?: string;
  moodAfter?: string;
  clarifyingCard?: SelectedCard;
  clarifyingNote?: string;
  followUps?: FollowUpExchange[];
  isOffline?: boolean;
}

export interface DailyCard {
  date: string;
  card: TarotCardData;
  orientation: Orientation;
  reflection: string;
  favorite?: boolean;
  mood?: string;
  note?: string;
  source?: 'api' | 'local';
}

export type ReadingCategory =
  | 'General' | 'Love' | 'Career' | 'Decision' | 'Spiritual' | 'Shadow Work';

export type Language = 'en' | 'id';

export type AnimationIntensity = 'low' | 'normal' | 'high';

export type TextSize = 'small' | 'normal' | 'large';

export interface Settings {
  soundEnabled: boolean;
  volume: number;
  reduceMotion: boolean;
  animationIntensity: AnimationIntensity;
  language: Language;
  textSize: TextSize;
}

export const MOOD_OPTIONS = ['Tenang', 'Bersemangat', 'Ragu', 'Berharap', 'Cemas', 'Bersyukur'] as const;
export type Mood = typeof MOOD_OPTIONS[number];

/** Member level thresholds for the reading-streak gamification system. */
export interface MemberLevel {
  id: string;
  name: string;
  minReadings: number;
}

export const MEMBER_LEVELS: MemberLevel[] = [
  { id: 'seeker', name: 'Pencari', minReadings: 0 },
  { id: 'apprentice', name: 'Murid Penjaga', minReadings: 5 },
  { id: 'adept', name: 'Ahli Bayangan', minReadings: 15 },
  { id: 'sage', name: 'Bijak Malam', minReadings: 40 },
  { id: 'keeper', name: 'Penjaga Meja', minReadings: 100 },
];

/** Authenticated user profile, as returned by the Apps Script `getCurrentUser` / `loginWithGoogle` actions. */
export interface AuthUser {
  userId: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  provider: string;
  createdAt?: string;
}

/** A user-created grouping of saved readings (e.g. "Love", "Career"). */
export interface Collection {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  readingIds: string[];
}

/** A favorited tarot card, tracked independently of any specific reading. */
export interface FavoriteCard {
  cardId: number;
  createdAt: string;
}

/** An in-progress reading the user has not finished submitting, restorable on return. */
export interface ReadingDraft {
  question: string;
  category: string;
  spreadId: string;
  selectedCards: SelectedCard[];
  step: 'room' | 'cards';
  createdAt: string;
}
