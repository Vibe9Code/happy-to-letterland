import { PIECES } from '../data/models/pieces';
import { isLetters } from '../data/town';
import { CRITTER_BY_ID, MAX_HEARTS } from '../data/critters';
import { WORD_BANK } from '../data/words';
import type { Level, WordEntry } from '../types';
import { fillPlanColumn, planSpot, putBlock, settle, takeBlock, type Cell } from './blocks';
import { resolveWord, shuffle } from './chunker';
import { newcomer, nextAsk } from './critters';
import { awardStars, getState, isMastered, localDate, starsFor, update, type AppState, type AwardOutcome } from './progress';
import { BLOCKS_FOR, logDay, type Resident, type TownState } from './townState';

/** Changes to Word Town. Every word or present goes into the toybox first, so nothing can be lost. */

/** Words between two star rewards. */
export const WORDS_PER_AWARD = 3;

const change = (fn: (t: TownState) => TownState, lazy = false) =>
  update((s) => {
    const town = fn(s.town);
    return town === s.town ? s : { ...s, town };
  }, lazy);
const newUid = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** What a spelled word earned: blocks now, and stars after every 3rd word. */
export interface Earned {
  blocks: number;
  award: AwardOutcome | null;
}

function wordSpelled(firstTry: boolean, blocks: number, gold: number): Earned {
  change((t) => ({
    ...t,
    spelled: t.spelled + 1,
    clean: Math.min(3, t.clean + (firstTry ? 1 : 0)),
    bag: t.bag + blocks,
    days: logDay(t.days, localDate(), { words: 1, gold }),
  }));
  const { spelled, clean } = getState().town;
  if (spelled % WORDS_PER_AWARD !== 0) return { blocks, award: null };
  change((t) => ({ ...t, clean: 0 }));
  return { blocks, award: awardStars(starsFor(clean, WORDS_PER_AWARD), 'word-town') };
}

/** A spelled word becomes a thing and some blocks. */
export function addWish(id: string, firstTry: boolean): Earned & { uid: string } {
  const uid = newUid();
  change((t) => ({ ...t, toybox: [...t.toybox, { uid, id }] }));
  return { uid, ...wordSpelled(firstTry, firstTry ? BLOCKS_FOR.firstTry : BLOCKS_FOR.later, 0) };
}

/** She spelled a thing's word again. On its second right day it turns gold, for good. */
export function polish(id: string, firstTry: boolean): Earned & { gold: boolean } {
  const s = getState();
  const gold = firstTry && isMastered(s.words[id]) && !s.town.gold.includes(id);
  if (gold) change((t) => ({ ...t, gold: [...t.gold, id] }));
  const blocks = gold ? BLOCKS_FOR.gold : firstTry ? BLOCKS_FOR.firstTry : BLOCKS_FOR.later;
  return { gold, ...wordSpelled(firstTry, blocks, gold ? 1 : 0) };
}

/** Words she learned in any game turn their things gold too. */
export function syncGold(): void {
  change((t) => {
    const { words } = getState();
    const more = [...new Set([...t.items, ...t.toybox].map((i) => i.id))].filter((id) => isMastered(words[id]) && !t.gold.includes(id));
    return more.length ? { ...t, gold: [...t.gold, ...more] } : t;
  });
}

/**
 * Things ready to be spelled again: seen on an earlier day, not gold, and not tried today.
 * The ones that would turn gold come first, then this week's homework. At most `limit` shine at once.
 */
export function shinyThings(s: AppState, land: number, homework: string[], limit = 6): Map<string, WordEntry> {
  const today = localDate();
  const seen = new Set<string>();
  const ready = s.town.items.flatMap((i) => {
    const p = s.words[i.id];
    if (i.land !== land || i.id.startsWith('piece:') || !p || seen.has(i.id) || s.town.gold.includes(i.id)) return [];
    if (p.lastSeenAt === 0 || localDate(p.lastSeenAt) === today) return [];
    seen.add(i.id);
    return [{ uid: i.uid, entry: resolveWord(i.id), score: p.recallDays.length * 2 + (homework.includes(i.id) ? 1 : 0) }];
  });
  ready.sort((a, b) => b.score - a.score);
  return new Map(ready.slice(0, limit).map((r) => [r.uid, r.entry]));
}

/**
 * Cube letters would show her the spelling, so they wait in a present until she has learned the word.
 * On a day she already practised it, they stand open.
 */
export function hiddenLetters(s: AppState, learned: Set<string>): Set<string> {
  const today = localDate();
  const ids = [...s.town.items, ...s.town.toybox].map((t) => t.id);
  return new Set(ids.filter((id) => isLetters(id) && !learned.has(id) && localDate(s.words[id]?.lastSeenAt ?? 0) !== today));
}

/** Open a present: a surprise builder piece (the kinds she has fewest of come first). */
export function openGift(): { uid: string; id: string } | null {
  const t = getState().town;
  if (t.gifts <= 0) return null;
  const have = [...t.items, ...t.toybox].map((x) => x.id);
  const count = (name: string) => have.filter((id) => id === `piece:${name}`).length;
  const [name] = shuffle(Object.keys(PIECES)).sort((a, b) => count(a) - count(b));
  const thing = { uid: newUid(), id: `piece:${name}` };
  change((town) => ({ ...town, gifts: town.gifts - 1, toybox: [...town.toybox, thing] }));
  return thing;
}

/** Put a thing on a free cell (from the toybox, or move it). `y` is the level its feet stand on. */
export function placeThing(uid: string, land: number, x: number, y: number, z: number): void {
  change((t) => {
    const thing = t.items.find((i) => i.uid === uid) ?? t.toybox.find((i) => i.uid === uid);
    if (!thing || t.items.some((i) => i.uid !== uid && i.land === land && i.x === x && i.z === z)) return t;
    if (settle(t.blocks[land], x, y, z) !== y) return t;
    const rot = 'rot' in thing ? (thing.rot as number) : 0;
    return {
      ...t,
      items: [...t.items.filter((i) => i.uid !== uid), { uid, id: thing.id, land, x, y, z, rot }],
      toybox: t.toybox.filter((i) => i.uid !== uid),
    };
  });
}

export function turnThing(uid: string): void {
  change((t) => ({ ...t, items: t.items.map((i) => (i.uid === uid ? { ...i, rot: (i.rot + 1) % 4 } : i)) }));
}

export function putAway(uid: string): void {
  change((t) => {
    const thing = t.items.find((i) => i.uid === uid);
    if (!thing) return t;
    return { ...t, items: t.items.filter((i) => i.uid !== uid), toybox: [...t.toybox, { uid, id: thing.id }] };
  });
}

export function foundSecret(id: string): void {
  change((t) => (t.secrets.includes(id) ? t : { ...t, secrets: [...t.secrets, id] }));
}

/** She heard that her things have a new look. */
export function upgraded(): void {
  change((t) => (t.upgraded ? t : { ...t, upgraded: true }));
}

export function welcomed(): void {
  change((t) => (t.welcomed ? t : { ...t, welcomed: true }));
}

/* ---------- critters ---------- */

/** Let the next critter move in, if a home is ready. */
export function moveIn(): Resident | null {
  const who = newcomer(getState().town);
  if (who) change((t) => ({ ...t, critters: [...t.critters, who] }));
  return who;
}

/** A new day clears yesterday's asks; then critters ask for things until three are open. */
export function refreshAsks(homework: WordEntry[], levels: Level[]): void {
  const today = localDate();
  change((t) => {
    const s = getState();
    let town = t.asks.date === today ? t : { ...t, asks: { date: today, made: 0, open: [] } };
    // A word asked for may have turned gold in another game, or its thing may be put away: that is fine, any spelling counts.
    const lastSeen = (w: WordEntry) => s.words[w.id]?.lastSeenAt ?? 0;
    const fresh = (w: WordEntry) => lastSeen(w) === 0 || localDate(lastSeen(w)) !== today;
    const family = (id: string) =>
      WORD_BANK.filter((w) => w.pattern === CRITTER_BY_ID[id].family && levels.includes(w.level) && !isMastered(s.words[w.id]));
    const ready = [0, 1].flatMap((land) => [...shinyThings(s, land, homework.map((w) => w.id)).values()].map((w) => w.id));
    for (;;) {
      const ask = nextAsk(town, { homework, family, ready, fresh, lastSeen, uid: newUid() });
      if (!ask) break;
      town = { ...town, asks: { ...town.asks, made: town.asks.made + 1, open: [...town.asks.open, ask] } };
    }
    return town;
  });
}

/** Thank you! A heart and some blocks. */
export function askDone(uid: string): void {
  change((t) => {
    const ask = t.asks.open.find((a) => a.uid === uid);
    if (!ask) return t;
    return {
      ...t,
      bag: t.bag + BLOCKS_FOR.ask,
      asks: { ...t.asks, open: t.asks.open.filter((a) => a.uid !== uid) },
      critters: t.critters.map((c) => (c.id === ask.critter ? { ...c, hearts: Math.min(MAX_HEARTS, c.hearts + 1) } : c)),
    };
  });
}

/** She spelled a critter's name. */
export function critterNamed(id: string): void {
  change((t) => ({ ...t, critters: t.critters.map((c) => (c.id === id ? { ...c, named: true } : c)) }));
}

/* ---------- time in town ---------- */

export function addTownTime(sec: number): void {
  change((t) => ({ ...t, days: logDay(t.days, localDate(), { sec }) }), true);
}

export const secondsToday = (t: TownState) => t.days.find((d) => d.date === localDate())?.sec ?? 0;

/* ---------- building (saved a moment later, so quick tapping stays smooth) ---------- */

export const build = {
  put: (land: number, cell: Cell, ch: string) => change((t) => putBlock(t, land, cell, ch), true),
  take: (land: number, cell: Cell) => change((t) => takeBlock(t, land, cell), true),
  fill: (x: number, z: number) => change((t) => fillPlanColumn(t, x, z), true),
};

/** Put a blueprint on the nearest free place. false = no room on this land. */
export function startPlan(id: string, land: number, near: { x: number; z: number }): boolean {
  const plan = planSpot(getState().town, land, id, near);
  if (plan) change((t) => ({ ...t, plan }));
  return plan !== null;
}

export function endPlan(): void {
  change((t) => (t.plan ? { ...t, plan: null } : t));
}

/** What building can change. Undo puts these back together, so no block is made or lost. */
export type BuildStep = Pick<TownState, 'blocks' | 'bag' | 'items' | 'plan'>;

export function buildStep(): BuildStep {
  const { blocks, bag, items, plan } = getState().town;
  return { blocks, bag, items, plan };
}

export function undoTo(step: BuildStep): void {
  change((t) => ({ ...t, ...step }), true);
}
