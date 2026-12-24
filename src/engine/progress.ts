import { useSyncExternalStore } from 'react';
import { WORDS_BY_ID } from '../data/words';
import type { GameId } from '../games/meta';
import type { WeeklyList } from '../types';
import { BLOCKS_FOR, emptyTown, MAX_GIFTS, normalizeTown, type TownState } from './townState';

/**
 * All progress lives in localStorage on this device. Nothing personal is ever sent anywhere.
 *
 * Mastery rule (PLAN.md §2): a word is MASTERED after correct UNAIDED recall
 * (Feed Chompy on the full keyboard, or Magic Frosting Write It in Test mode) on 2 DIFFERENT days.
 * A wrong recall clears those days and sends the word back to Leitner box 1.
 * Practice games (Cube Word 3D, Impostor Smash 3D, Silly or True?, Missing Letters) are logged but never move mastery.
 */

const KEY = 'htl.progress.v1';
/** A copy of what was saved before blocks came to Word Town (v7), made once. */
const BEFORE_V7_KEY = 'htl.progress.backup-v6';
/** Saved text that could not be read, kept instead of being overwritten. */
const UNREADABLE_KEY = 'htl.progress.unreadable';
/** Building saves at most this often. */
const LAZY_SAVE_MS = 400;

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
  /** Minutes a day before the sun sets in Word Town (0 = no limit) */
  townMinutes: number;
}

export const TOWN_MINUTES = [10, 15, 20, 30, 0] as const;

export type Tier = 'auto' | 1 | 2 | 3;
export type InkId = 'classic' | 'rainbow' | 'gold' | 'bubble' | 'galaxy';
/** Stars needed to unlock each Magic Frosting ink. */
export const INK_UNLOCK: Record<InkId, number> = { classic: 0, rainbow: 0, gold: 10, bubble: 25, galaxy: 50 };

export interface TreatGoal {
  /** Off until a grown-up turns it on */
  enabled: boolean;
  /** Daily star target (3–50, default 12) */
  target: number;
  /** Grown-up-defined treat text, e.g. "🍬 1 candy" */
  treat: string;
  /** 4-digit grown-up PIN ('' = not set yet) */
  pin: string;
}

export interface DailyProgress {
  /** Local date YYYY-MM-DD — resets automatically at midnight */
  date: string;
  /** Stars counted toward today's treat jar */
  stars: number;
  /** Completed plays per game id counted today (capped at MAX_PLAYS_PER_GAME_PER_DAY) */
  plays: Record<string, number>;
  /** True once a grown-up taps "Treat given ✓" today */
  claimed: boolean;
}

export interface AwardOutcome {
  /** Total stars added to overall counter */
  stars: number;
  /** Newly unlocked garden critters */
  critters: string[];
  /** Stars added to today's treat jar (0 if this game already hit its daily cap) */
  dailyAdded: number;
  /** True if this game already counted MAX_PLAYS_PER_GAME_PER_DAY times today */
  capped: boolean;
  /** Updated treat-jar star total for today */
  dailyStars: number;
  /** True if this award just reached today's enabled, unclaimed treat goal */
  justReachedGoal: boolean;
}

/** A treat she earned on an earlier day that no grown-up has handed over yet. */
export interface OwedTreat {
  date: string;
  treat: string;
}

/** Today's Star Quest, saved so she can leave and come back to the same place. */
export interface QuestState {
  date: string;
  /** 0 = the first quest of the day, 1 = the second… */
  run: number;
  /** Quest games finished (0–3) */
  index: number;
  totals: { correct: number; total: number };
  outcome: AwardOutcome;
  done: boolean;
  /** "One more?" games finished after this quest */
  bonus: GameId[];
}

/** One visit to a game or to Word Town (grown-ups' play diary). */
export interface DiaryEntry {
  id: string;
  date: string;
  activity: string;
  /** Seconds on screen */
  sec: number;
  finished: boolean;
}

export const MAX_OWED_TREATS = 7;
export const MAX_DIARY = 300;
export const QUEST_LENGTH = 3;

export const MAX_PLAYS_PER_GAME_PER_DAY = 2;
export const DEFAULT_TREAT_GOAL: TreatGoal = {
  enabled: false,
  target: 12,
  treat: '🍬 1 candy',
  pin: '',
};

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
  /** Adult-configured daily treat goal (protected by a 4-digit PIN) */
  treatGoal: TreatGoal;
  /** Today's stars & per-game counts toward the treat jar (resets at midnight) */
  daily: DailyProgress;
  town: TownState;
  quest: QuestState | null;
  owedTreats: OwedTreat[];
  diary: DiaryEntry[];
}

export const CRITTERS = ['🐝', '🦋', '🐞', '🐌', '🐰', '🐱', '🐦', '🐢', '🦔', '🐿️', '🦄', '🐸', '🦊', '🐼', '🐨', '🦉', '🐥', '🐠', '🐶', '🐉'];
export const STARS_PER_CRITTER = 5;

function emptyDaily(date = localDate()): DailyProgress {
  return { date, stars: 0, plays: {}, claimed: false };
}

function initialState(): AppState {
  return {
    version: 1,
    settings: { childName: '', keyboard: 'abc', sound: true, voiceName: '', familyWords: true, tier: 'auto', galaxy: false, ink: 'rainbow', townMinutes: 20 },
    words: {},
    stars: 0,
    best: {},
    critters: [],
    listOverride: null,
    treatGoal: { ...DEFAULT_TREAT_GOAL },
    daily: emptyDaily(),
    town: emptyTown(),
    quest: null,
    owedTreats: [],
    diary: [],
  };
}

export function emptyOutcome(): AwardOutcome {
  return { stars: 0, critters: [], dailyAdded: 0, capped: false, dailyStars: 0, justReachedGoal: false };
}

export function freshQuest(run = 0, date = localDate()): QuestState {
  return { date, run, index: 0, totals: { correct: 0, total: 0 }, outcome: emptyOutcome(), done: false, bonus: [] };
}

/** A new day: an earned treat nobody handed over is kept as owed, then the jar empties. */
function rolled(s: AppState, today = localDate()): AppState {
  if (s.daily.date === today) return s;
  const { treatGoal: goal, daily } = s;
  const owes =
    goal.enabled && !daily.claimed && daily.stars >= goal.target && !s.owedTreats.some((o) => o.date === daily.date);
  return {
    ...s,
    daily: emptyDaily(today),
    owedTreats: owes ? [...s.owedTreats, { date: daily.date, treat: goal.treat }].slice(-MAX_OWED_TREATS) : s.owedTreats,
  };
}

const count = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

function normalizeQuest(raw: unknown): QuestState | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw as Partial<QuestState>;
  if (typeof q.date !== 'string') return null;
  const index = Math.min(QUEST_LENGTH, count(q.index));
  return {
    date: q.date,
    run: count(q.run),
    index,
    totals: { correct: count(q.totals?.correct), total: count(q.totals?.total) },
    outcome: {
      ...emptyOutcome(),
      ...q.outcome,
      critters: Array.isArray(q.outcome?.critters) ? q.outcome.critters : [],
    },
    done: index >= QUEST_LENGTH,
    bonus: Array.isArray(q.bonus) ? q.bonus.filter((g) => typeof g === 'string') : [],
  };
}

function normalizeState(parsed: Partial<AppState>): AppState {
  const base = initialState();
  const rawGoal = { ...base.treatGoal, ...parsed.treatGoal };
  const target = Math.max(3, Math.min(50, Math.round(Number(rawGoal.target) || DEFAULT_TREAT_GOAL.target)));
  const pin = typeof rawGoal.pin === 'string' && /^\d{4}$/.test(rawGoal.pin) ? rawGoal.pin : '';
  const treat = typeof rawGoal.treat === 'string' && rawGoal.treat.trim() ? rawGoal.treat : DEFAULT_TREAT_GOAL.treat;
  const rawDaily = parsed.daily;
  // Keep the saved day as it is here; rolled() below turns an earlier day into today.
  const daily: DailyProgress =
    rawDaily && typeof rawDaily.date === 'string'
      ? {
          date: rawDaily.date,
          stars: count(rawDaily.stars),
          plays: rawDaily.plays && typeof rawDaily.plays === 'object' ? { ...rawDaily.plays } : {},
          claimed: Boolean(rawDaily.claimed),
        }
      : emptyDaily();
  const words = parsed.words && typeof parsed.words === 'object' ? parsed.words : {};
  return rolled({
    ...base,
    ...parsed,
    version: 1,
    words,
    settings: { ...base.settings, ...parsed.settings },
    treatGoal: { enabled: Boolean(rawGoal.enabled), target, treat, pin },
    daily,
    town: normalizeTown(parsed.town, (id) => id.startsWith('piece:') || Object.hasOwn(WORDS_BY_ID, id) || Object.hasOwn(words, id)),
    quest: normalizeQuest(parsed.quest),
    owedTreats: (Array.isArray(parsed.owedTreats) ? parsed.owedTreats : [])
      .filter((o) => o && typeof o.date === 'string' && typeof o.treat === 'string')
      .slice(-MAX_OWED_TREATS),
    diary: (Array.isArray(parsed.diary) ? parsed.diary : [])
      .filter((d) => d && typeof d.id === 'string' && typeof d.date === 'string' && typeof d.activity === 'string' && d.sec >= 0)
      .slice(-MAX_DIARY),
  });
}

function keep(key: string, raw: string): void {
  try {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
  } catch {
    /* no room for a copy */
  }
}

function load(): AppState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (parsed.version !== 1) throw new Error('unknown version');
    const loaded = normalizeState(parsed);
    if (parsed.town?.bag === undefined) keep(BEFORE_V7_KEY, raw);
    return loaded;
  } catch {
    if (raw) keep(UNREADABLE_KEY, raw);
    return initialState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer = 0;

function save(): void {
  window.clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full / private mode — keep in memory */
  }
}

/** `lazy`: show it now, write it within LAZY_SAVE_MS (for quick block after block). */
function commit(next: AppState, lazy = false): void {
  state = next;
  if (!lazy) save();
  else if (!saveTimer) saveTimer = window.setTimeout(save, LAZY_SAVE_MS);
  listeners.forEach((l) => l());
}

const saveNow = () => {
  if (saveTimer) save();
};
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', saveNow);

/** Change saved state (used by engine/town). Return the same object to change nothing. */
export function update(change: (s: AppState) => AppState, lazy = false): void {
  const next = change(state);
  if (next !== state) commit(next, lazy);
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

/** Return today's daily treat progress, resetting automatically after midnight. */
export function todayDaily(s: AppState = state): DailyProgress {
  const today = localDate();
  return s.daily.date === today ? s.daily : emptyDaily(today);
}

/** If the calendar day rolled over while the app stayed open, reset today's jar cleanly. */
export function refreshDayIfNeeded(): void {
  update((s) => rolled(s));
}

/** Split a parent-entered treat like "🍬 1 candy" into an icon, clean display label and speech-safe phrase. */
export function splitTreat(raw: string): { icon: string; label: string; speech: string } {
  const trimmed = raw.trim() || DEFAULT_TREAT_GOAL.treat;
  const match = trimmed.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u);
  const icon = match ? match[1] : '🎁';
  const label = (match ? match[2] : trimmed).trim() || 'your treat';
  const speech = label.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim() || 'your treat';
  return { icon, label, speech };
}

/**
 * Add stars for a finished game; records the game's best; updates today's treat jar
 * (counting each game at most MAX_PLAYS_PER_GAME_PER_DAY times per day so it can't be farmed).
 */
export function awardStars(n: number, gameId?: string): AwardOutcome {
  refreshDayIfNeeded();
  const prevDaily = todayDaily(state);
  if (n <= 0) {
    return { stars: 0, critters: [], dailyAdded: 0, capped: false, dailyStars: prevDaily.stars, justReachedGoal: false };
  }
  const stars = state.stars + n;
  const shouldHave = Math.min(CRITTERS.length, Math.floor(stars / STARS_PER_CRITTER));
  const unlocked = CRITTERS.slice(state.critters.length, shouldHave);
  const best = gameId ? { ...state.best, [gameId]: Math.max(state.best[gameId] ?? 0, Math.min(3, n)) } : state.best;

  const playKey = gameId || 'other';
  const prevPlays = prevDaily.plays[playKey] ?? 0;
  const capped = prevPlays >= MAX_PLAYS_PER_GAME_PER_DAY;
  const dailyAdded = capped ? 0 : n;
  const nextDaily: DailyProgress = capped
    ? prevDaily
    : {
        ...prevDaily,
        stars: prevDaily.stars + dailyAdded,
        plays: { ...prevDaily.plays, [playKey]: prevPlays + 1 },
      };

  const goal = state.treatGoal;
  const justReachedGoal =
    goal.enabled && !prevDaily.claimed && prevDaily.stars < goal.target && nextDaily.stars >= goal.target;

  // The one place presents and blocks are given: every finished game anywhere feeds the town.
  const town =
    gameId && gameId !== 'word-town'
      ? { ...state.town, gifts: Math.min(MAX_GIFTS, state.town.gifts + 1), bag: state.town.bag + BLOCKS_FOR.game }
      : state.town;

  commit({ ...state, stars, best, critters: [...state.critters, ...unlocked], daily: nextDaily, town });
  return { stars: n, critters: unlocked, dailyAdded, capped, dailyStars: nextDaily.stars, justReachedGoal };
}

/** Add stars for a finished game; records the game's best; returns any newly unlocked garden critters. */
export function addStars(n: number, gameId?: string): string[] {
  return awardStars(n, gameId).critters;
}

export function updateTreatGoal(patch: Partial<TreatGoal>): void {
  refreshDayIfNeeded();
  const merged = { ...state.treatGoal, ...patch };
  const target = Math.max(3, Math.min(50, Math.round(Number(merged.target) || DEFAULT_TREAT_GOAL.target)));
  const pin = typeof merged.pin === 'string' && /^\d{4}$/.test(merged.pin) ? merged.pin : merged.pin === '' ? '' : state.treatGoal.pin;
  const treat = typeof merged.treat === 'string' ? merged.treat : state.treatGoal.treat;
  commit({ ...state, treatGoal: { enabled: Boolean(merged.enabled), target, treat, pin } });
}

export function claimDailyTreat(): void {
  refreshDayIfNeeded();
  commit({ ...state, daily: { ...todayDaily(state), claimed: true } });
}

export function unclaimDailyTreat(): void {
  refreshDayIfNeeded();
  commit({ ...state, daily: { ...todayDaily(state), claimed: false } });
}

/** A grown-up handed over the oldest owed treat. */
export function claimOwedTreat(): void {
  update((s) => ({ ...s, owedTreats: s.owedTreats.slice(1) }));
}

/** Today's quest (a fresh one on a new day). */
export function currentQuest(s: AppState = state): QuestState {
  return s.quest && s.quest.date === localDate() ? s.quest : freshQuest();
}

export function saveQuest(quest: QuestState): void {
  update((s) => ({ ...s, quest }));
}

/** "Play another": after a finished quest, start the next one of the day. */
export function startNextQuest(): void {
  const q = currentQuest();
  if (q.done) saveQuest(freshQuest(q.run + 1));
}

/** Add or update one visit in the play diary. */
export function logVisit(entry: DiaryEntry): void {
  update((s) => ({ ...s, diary: [...s.diary.filter((d) => d.id !== entry.id), entry].slice(-MAX_DIARY) }));
}

export function resetDailyProgress(): void {
  refreshDayIfNeeded();
  commit({ ...state, daily: emptyDaily() });
}

export function updateSettings(patch: Partial<Settings>): void {
  commit({ ...state, settings: { ...state.settings, ...patch } });
}

export function setListOverride(list: WeeklyList | null): void {
  commit({ ...state, listOverride: list });
}

export function resetProgress(): void {
  try {
    localStorage.removeItem(BEFORE_V7_KEY);
    localStorage.removeItem(UNREADABLE_KEY);
  } catch {
    /* nothing kept */
  }
  commit({
    ...initialState(),
    settings: state.settings,
    listOverride: state.listOverride,
    treatGoal: state.treatGoal,
  });
}

export function exportBackup(): string {
  return JSON.stringify(state, null, 2);
}

export function importBackup(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as Partial<AppState>;
    if (parsed.version !== 1 || typeof parsed.words !== 'object') return false;
    commit(normalizeState(parsed));
    return true;
  } catch {
    return false;
  }
}

/** Is there a copy from before the block update? */
export function hasCopyBeforeV7(): boolean {
  try {
    return localStorage.getItem(BEFORE_V7_KEY) !== null;
  } catch {
    return false;
  }
}

/** Go back to that copy. The copy itself stays. */
export function restoreCopyBeforeV7(): boolean {
  return importBackup(localStorage.getItem(BEFORE_V7_KEY) ?? '');
}
