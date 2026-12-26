import { BLOCK_BY_CH, BLUEPRINT_BY_ID } from '../data/blocks';
import { CRITTER_BY_ID, MAX_HEARTS } from '../data/critters';
import { blocksOn, EMPTY_LAND, GRID, HEIGHT, normalizeLand, settle, type Plan } from './blocks';

/**
 * The saved shape of Word Town and its rules. Pure (no React, no storage), so
 * engine/progress can validate saved data with it.
 */

export interface TownThing {
  uid: string;
  /** A word id, or "piece:tree" for a builder piece from a present */
  id: string;
}

export interface PlacedThing extends TownThing {
  /** 0 = her town, 1 = Block Island */
  land: number;
  /** Cell on the 12×12 grid. Smaller lands use the middle of it, so growing never moves anything. */
  x: number;
  z: number;
  /** Which level its feet are on (0 = the ground, 1 = on top of one block…) */
  y: number;
  /** Quarter turns, 0–3 */
  rot: number;
}

/** What she did in Word Town on one day (grown-ups' page, and the sunset). */
export interface TownDay {
  date: string;
  words: number;
  gold: number;
  /** Seconds on screen */
  sec: number;
}

/** A critter who moved in. It stays for good, whatever happens to its home. */
export interface Resident {
  id: string;
  land: number;
  x: number;
  z: number;
  /** 1–5 */
  hearts: number;
  /** She has spelled its name */
  named: boolean;
}

/** Something a critter asks for. */
export type Ask = { uid: string; critter: string } & (
  | { kind: 'make' | 'gold'; word: string }
  /** `n` more blocks of one kind near its home; `from` is how many there were */
  | { kind: 'build'; block: string; n: number; from: number }
  /** A stack `n` blocks high near its home */
  | { kind: 'tower'; n: number }
);

export interface AskDay {
  date: string;
  /** Asks made today, open and done */
  made: number;
  open: Ask[];
}

export interface TownState {
  items: PlacedThing[];
  /** Things put away (or not placed yet). Nothing is ever lost. */
  toybox: TownThing[];
  /** Presents waiting to be opened */
  gifts: number;
  /** Ids of secret friend pairs found */
  secrets: string[];
  /** Words spelled into the town */
  spelled: number;
  /** Words right first time since the last stars */
  clean: number;
  /** One string per land, one character per cell (engine/blocks) */
  blocks: string[];
  /** Blocks in her bag */
  bag: number;
  /** The blueprint she is filling in */
  plan: Plan | null;
  /** Words whose thing turned gold. It stays gold. */
  gold: string[];
  /** The first blocks were shown to her */
  welcomed: boolean;
  /** She was told that every word has its own model now */
  upgraded: boolean;
  days: TownDay[];
  critters: Resident[];
  asks: AskDay;
}

export { GRID };
export const LANDS = 2;
export const MAX_GIFTS = 20;
/** Block Island opens at this many things. */
export const ISLAND_AT = 40;
const MAX_DAYS = 30;
/** What fills the block bag. Blocks come only from spelling and from finished games. */
export const BLOCKS_FOR = { firstTry: 10, later: 6, gold: 15, game: 10, ask: 10 } as const;

/** Blocks everybody starts with: 2 for each thing already made, 20–100. */
export const starterBlocks = (things: number) => Math.max(20, Math.min(100, things * 2));

export function emptyTown(): TownState {
  return {
    items: [],
    toybox: [],
    gifts: 0,
    secrets: [],
    spelled: 0,
    clean: 0,
    blocks: Array.from({ length: LANDS }, () => EMPTY_LAND),
    bag: starterBlocks(0),
    plan: null,
    gold: [],
    welcomed: false,
    upgraded: false,
    days: [],
    critters: [],
    asks: { date: '', made: 0, open: [] },
  };
}

export function thingCount(t: TownState): number {
  return t.items.length + t.toybox.length;
}

/** 8×8, then 10×10 at 15 things and 12×12 at 40. */
export function landSize(count: number): 8 | 10 | 12 {
  return count >= 40 ? 12 : count >= 15 ? 10 : 8;
}

/** Block Island is always big. */
export const sizeOf = (t: TownState, land: number) => (land > 0 ? GRID : landSize(thingCount(t)));

/** First and last usable cell for a land size. */
export function landBounds(size: number): [number, number] {
  const min = (GRID - size) / 2;
  return [min, min + size - 1];
}

export const boundsOf = (t: TownState, land: number) => landBounds(sizeOf(t, land));

export function islandOpen(t: TownState): boolean {
  return thingCount(t) >= ISLAND_AT || blocksOn(t.blocks[1]) > 0 || t.items.some((i) => i.land === 1);
}

export function logDay(days: TownDay[], date: string, add: Partial<Omit<TownDay, 'date'>>): TownDay[] {
  const today = days.find((d) => d.date === date) ?? { date, words: 0, gold: 0, sec: 0 };
  const next = { date, words: today.words + (add.words ?? 0), gold: today.gold + (add.gold ?? 0), sec: today.sec + (add.sec ?? 0) };
  return [...days.filter((d) => d.date !== date), next].slice(-MAX_DAYS);
}

const whole = (v: unknown, max = 1_000_000) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string'))] : []);

function normalizePlan(raw: unknown): Plan | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Plan>;
  const print = typeof p.id === 'string' ? BLUEPRINT_BY_ID[p.id] : undefined;
  if (!print) return null;
  const plan = { id: print.id, land: whole(p.land, LANDS - 1), x: whole(p.x), z: whole(p.z) };
  return plan.x + print.w <= GRID && plan.z + print.d <= GRID ? plan : null;
}

function normalizeCritters(raw: unknown): Resident[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((c: Partial<Resident> | null) => {
    if (!c || typeof c.id !== 'string' || !CRITTER_BY_ID[c.id] || seen.has(c.id)) return [];
    seen.add(c.id);
    return [
      {
        id: c.id,
        land: whole(c.land, LANDS - 1),
        x: whole(c.x, GRID - 1),
        z: whole(c.z, GRID - 1),
        hearts: Math.max(1, whole(c.hearts, MAX_HEARTS)),
        named: c.named === true,
      },
    ];
  });
}

function normalizeAsks(raw: unknown, critters: Resident[], known: (id: string) => boolean): AskDay {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<AskDay>;
  const open = (Array.isArray(r.open) ? r.open : []).filter((a) => {
    if (!a || typeof a.uid !== 'string' || !critters.some((c) => c.id === a.critter)) return false;
    if (a.kind === 'make' || a.kind === 'gold') return typeof a.word === 'string' && known(a.word);
    if (a.kind === 'tower') return whole(a.n) > 0;
    return a.kind === 'build' && whole(a.n) > 0 && !!BLOCK_BY_CH[a.block];
  });
  return { date: typeof r.date === 'string' ? r.date : '', made: whole(r.made), open };
}

/** Validate saved town data: unknown ids are dropped; off-land or overlapping things go to the toybox. */
export function normalizeTown(raw: unknown, known: (id: string) => boolean): TownState {
  if (!raw || typeof raw !== 'object') return emptyTown();
  const r = raw as Partial<Record<keyof TownState, unknown>>;
  const uids = new Set<string>();
  const read = (list: unknown): (PlacedThing | TownThing)[] =>
    (Array.isArray(list) ? list : []).filter((t): t is PlacedThing => {
      if (!t || typeof t.id !== 'string' || typeof t.uid !== 'string' || uids.has(t.uid) || !known(t.id)) return false;
      uids.add(t.uid);
      return true;
    });
  const placed = read(r.items) as PlacedThing[];
  const toybox: TownThing[] = read(r.toybox).map(({ uid, id }) => ({ uid, id }));
  const size = landSize(placed.length + toybox.length);
  const blocks = Array.from({ length: LANDS }, (_, i) => normalizeLand(Array.isArray(r.blocks) ? r.blocks[i] : undefined));
  const taken = new Set<string>();
  const items: PlacedThing[] = [];
  for (const t of placed) {
    const land = whole(t.land, LANDS - 1);
    const [min, max] = landBounds(land > 0 ? GRID : size);
    const fits = Number.isInteger(t.x) && Number.isInteger(t.z) && t.x >= min && t.x <= max && t.z >= min && t.z <= max;
    const y = fits ? settle(blocks[land], t.x, whole(t.y, HEIGHT), t.z) : null;
    const key = `${land},${t.x},${t.z}`;
    if (y !== null && !taken.has(key)) {
      taken.add(key);
      items.push({ uid: t.uid, id: t.id, land, x: t.x, z: t.z, y, rot: whole(t.rot) % 4 });
    } else toybox.push({ uid: t.uid, id: t.id });
  }
  const critters = normalizeCritters(r.critters);
  return {
    items,
    toybox,
    critters,
    asks: normalizeAsks(r.asks, critters, known),
    gifts: whole(r.gifts, MAX_GIFTS),
    secrets: strings(r.secrets),
    spelled: whole(r.spelled),
    clean: whole(r.clean, 3),
    blocks,
    // A town from before blocks: a thank-you for everything she already made.
    bag: r.bag === undefined ? starterBlocks(items.length + toybox.length) : whole(r.bag, 9999),
    plan: normalizePlan(r.plan),
    gold: strings(r.gold),
    welcomed: r.welcomed === true,
    upgraded: r.upgraded === true,
    days: (Array.isArray(r.days) ? r.days : [])
      .filter((d) => d && typeof d.date === 'string')
      .map((d) => ({ date: d.date, words: whole(d.words), gold: whole(d.gold), sec: whole(d.sec) }))
      .slice(-MAX_DAYS),
  };
}
