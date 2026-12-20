import { useSyncExternalStore } from 'react';
import type { WeeklyList } from '../types';

/**
 * All progress lives in localStorage on this device. Nothing personal is ever sent anywhere.
 *
 * Mastery rule (PLAN.md §2): a word is MASTERED after correct UNAIDED recall
 * (Feed Chompy on the full keyboard, or Magic Frosting Write It in Test mode) on 2 DIFFERENT days.
 * A wrong recall clears those days and sends the word back to Leitner box 1.
 * Practice games (Cube Word 3D, Impostor Smash 3D, Silly or True?, Missing Letters) are logged but never move mastery.
 */

const KEY = 'htl.progress.v1';

/** Leitner box → days until next review. */
export const BOX_INTERVAL_DAYS = [0, 0, 1, 3, 7, 14] as const;

export type Box = 1 | 2 | 3 | 4 | 5;

export interface Mistake {
  answer: string;
  game: string;
  at: number;
}

export interface WordProgress {
  box: Box;
  nextReviewAt: number;
  /** Local dates (YYYY-MM-DD) with a correct unaided recall since the last miss */
  recallDays: string[];
  attempts: number;
  correct: number;
  mistakes: Mistake[];
  lastSeenAt: number;
}

export interface Settings {
  childName: string;
  keyboard: 'abc' | 'qwerty';
  /** Voice + sound effects on/off (top-bar speaker toggle) */
  sound: boolean;
  /** Speech voice name chosen by a grown-up ('' = automatic woman's voice) */
  voiceName: string;
  /** Mix in more words from the bank, not just the homework list (false = "Homework list only") */
  familyWords: boolean;
  /** Which bank level the extra words come from: Auto-Mix by mastery, or a fixed level */
  tier: Tier;
  /** 🌙 Galaxy Dark Mode (top-bar toggle) */
  galaxy: boolean;
  /** Magic Frosting ink chosen in Write It */
  ink: InkId;
}

export type Tier = 'auto' | 1 | 2 | 3;
export type InkId = 'classic' | 'rainbow' | 'gold' | 'bubble' | 'galaxy';
/** Stars needed to unlock each Magic Frosting ink. */
export const INK_UNLOCK: Record<InkId, number> = { classic: 0, rainbow: 0, gold: 10, bubble: 25, galaxy: 50 };

export interface AppState {
  version: 1;
  settings: Settings;
  words: Record<string, WordProgress>;
  /** The one reward currency: stars ⭐ (up to 3 per game played) */
  stars: number;
  /** Best stars (0–3) per game id, shown on the home cards */
  best: Record<string, number>;
  /** Garden critters unlocked, in order */
  critters: string[];
  /** Parent's on-device override of public/lists/current.json */
  listOverride: WeeklyList | null;
}

export const CRITTERS = ['🐝', '🦋', '🐞', '🐌', '🐰', '🐱', '🐦', '🐢', '🦔', '🐿️', '🦄', '🐸', '🦊', '🐼', '🐨', '🦉', '🐥', '🐠', '🐶', '🐉'];
export const STARS_PER_CRITTER = 5;

function initialState(): AppState {
  return {
    version: 1,
    settings: { childName: '', keyboard: 'abc', sound: true, voiceName: '', familyWords: true, tier: 'auto', galaxy: false, ink: 'rainbow' },
    words: {},
    stars: 0,
    best: {},
    critters: [],
    listOverride: null,
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as AppState;
    if (parsed.version !== 1) return initialState();
    return { ...initialState(), ...parsed, settings: { ...initialState().settings, ...parsed.settings } };
  } catch {
    return initialState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function commit(next: AppState): void {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full / private mode — keep in memory */
  }
  listeners.forEach((l) => l());
}

export function getState(): AppState {
  return state;
}

export function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** React hook: re-renders when progress changes. */
export function useProgress(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** Ask the browser not to evict our storage (Safari may clear unused sites after ~7 days). */
export function requestPersistentStorage(): void {
  void navigator.storage?.persist?.().catch(() => undefined);
}

export function localDate(ts = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDayPlus(days: number): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function emptyProgress(): WordProgress {
  return { box: 1, nextReviewAt: 0, recallDays: [], attempts: 0, correct: 0, mistakes: [], lastSeenAt: 0 };
}

export function getWordProgress(wordId: string): WordProgress {
  return state.words[wordId] ?? emptyProgress();
}

export function isMastered(p: WordProgress | undefined): boolean {
  return !!p && new Set(p.recallDays).size >= 2;
}

/** Words she got wrong and hasn't mastered yet — the Level 3 "mistake magnets". */
export function mistakeMagnetIds(): string[] {
  return Object.entries(state.words)
    .filter(([, p]) => p.mistakes.length > 0 && !isMastered(p))
    .map(([id]) => id);
}

export function masteredCount(): number {
  return Object.values(state.words).filter(isMastered).length;
}

export type WordStatus = 'new' | 'growing' | 'mastered';

export function wordStatus(wordId: string): WordStatus {
  const p = state.words[wordId];
  if (!p || p.attempts === 0) return 'new';
  return isMastered(p) ? 'mastered' : 'growing';
}

export interface ResultInput {
  wordId: string;
  /** Game id, e.g. "feed-chompy" — used in the mistake log */
  game: string;
  /** 'recall' = unaided full spelling (moves mastery). 'practice' = everything else (logged only). */
  kind: 'recall' | 'practice';
  correct: boolean;
  /** What she actually typed/picked (for the parent's mistake log) */
  answer?: string;
}

export function recordResult(r: ResultInput): void {
  const prev = getWordProgress(r.wordId);
  const now = Date.now();
  const p: WordProgress = {
    ...prev,
    attempts: prev.attempts + 1,
    correct: prev.correct + (r.correct ? 1 : 0),
    lastSeenAt: now,
    mistakes:
      !r.correct && r.answer !== undefined
        ? [...prev.mistakes, { answer: r.answer, game: r.game, at: now }].slice(-20)
        : prev.mistakes,
  };
  if (r.kind === 'recall') {
    if (r.correct) {
      const today = localDate(now);
      const firstToday = !p.recallDays.includes(today);
      p.recallDays = firstToday ? [...p.recallDays, today] : p.recallDays;
      // Only advance the box once per day, so cramming doesn't fake long-term memory.
      if (firstToday) {
        p.box = Math.min(5, p.box + 1) as Box;
        p.nextReviewAt = startOfDayPlus(BOX_INTERVAL_DAYS[p.box]);
      }
    } else {
      p.recallDays = [];
      p.box = 1;
      p.nextReviewAt = 0;
    }
  }
  commit({ ...state, words: { ...state.words, [r.wordId]: p } });
}

/** Stars for one finished game: 3 = (almost) all right first time, never less than 1 for finishing. */
export function starsFor(correct: number, total: number, bonus = 0): number {
  const ratio = total > 0 ? correct / total : 0;
  const base = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1;
  return Math.min(3, base + bonus);
}

/** Add stars for a finished game; records the game's best; returns any newly unlocked garden critters. */
export function addStars(n: number, gameId?: string): string[] {
  if (n <= 0) return [];
  const stars = state.stars + n;
  const shouldHave = Math.min(CRITTERS.length, Math.floor(stars / STARS_PER_CRITTER));
  const unlocked = CRITTERS.slice(state.critters.length, shouldHave);
  const best = gameId ? { ...state.best, [gameId]: Math.max(state.best[gameId] ?? 0, Math.min(3, n)) } : state.best;
  commit({ ...state, stars, best, critters: [...state.critters, ...unlocked] });
  return unlocked;
}

export function updateSettings(patch: Partial<Settings>): void {
  commit({ ...state, settings: { ...state.settings, ...patch } });
}

export function setListOverride(list: WeeklyList | null): void {
  commit({ ...state, listOverride: list });
}

export function resetProgress(): void {
  commit({ ...initialState(), settings: state.settings, listOverride: state.listOverride });
}

export function exportBackup(): string {
  return JSON.stringify(state, null, 2);
}

export function importBackup(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as AppState;
    if (parsed.version !== 1 || typeof parsed.words !== 'object') return false;
    commit({ ...initialState(), ...parsed, settings: { ...initialState().settings, ...parsed.settings } });
    return true;
  } catch {
    return false;
  }
}
