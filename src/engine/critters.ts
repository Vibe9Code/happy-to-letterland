import { STARTER_BLOCKS } from '../data/blocks';
import { CRITTER_BY_ID, CRITTERS, HOME_BLOCKS, type Critter } from '../data/critters';
import { lookFor, SECRETS } from '../data/town';
import type { WordEntry } from '../types';
import { blockAt, forEachBlock, HEIGHT, topOf } from './blocks';
import { pickWords } from './scheduler';
import type { SecretHit } from './townRules';
import { boundsOf, LANDS, type Ask, type PlacedThing, type Resident, type TownState } from './townState';

/** The rules for critters: when they move in and what they ask for. Pure, like engine/blocks. */

/** Things and blocks this close to its home belong to it (also diagonally). */
export const NEAR = 3;
export const MAX_OPEN_ASKS = 3;
/** After this many in one day, the critters are happy until tomorrow. */
export const ASKS_PER_DAY = 6;

const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) <= NEAR;

/** Blocks she can build with: the first six, and one from each critter. */
export function knownBlocks(t: TownState): string {
  return STARTER_BLOCKS + t.critters.map((c) => CRITTER_BY_ID[c.id].brings).join('');
}

function blocksNear(grid: string, spot: { x: number; z: number }, ch: string): number {
  let n = 0;
  forEachBlock(grid, (c, x, _y, z) => {
    if (c === ch && near(spot, { x, z })) n++;
  });
  return n;
}

function highestNear(grid: string, spot: { x: number; z: number }): number {
  let top = 0;
  for (let x = spot.x - NEAR; x <= spot.x + NEAR; x++) for (let z = spot.z - NEAR; z <= spot.z + NEAR; z++) top = Math.max(top, topOf(grid, x, z));
  return top;
}

/** The best home spot for a critter, or null when something is missing or too far apart. */
export function homeSpot(t: TownState, critter: Critter): { land: number; x: number; z: number } | null {
  for (let land = 0; land < LANDS; land++) {
    const here = t.items.filter((i) => i.land === land);
    const [first, second] = critter.needs.map((id) => here.filter((i) => i.id === id));
    if (!first.length || !second.length) continue;
    const grid = t.blocks[land];
    const [min, max] = boundsOf(t, land);
    const mid = { x: (first[0].x + second[0].x) / 2, z: (first[0].z + second[0].z) / 2 };
    let best: { x: number; z: number; far: number } | null = null;
    for (let x = min; x <= max; x++) {
      for (let z = min; z <= max; z++) {
        const spot = { x, z };
        if (blockAt(grid, x, 0, z) || here.some((i) => i.x === x && i.z === z)) continue;
        if (!first.some((i) => near(spot, i)) || !second.some((i) => near(spot, i))) continue;
        const far = Math.hypot(x - mid.x, z - mid.z);
        if (best && far >= best.far) continue;
        if (blocksNear(grid, spot, critter.block) >= HOME_BLOCKS) best = { x, z, far };
      }
    }
    if (best) return { land, x: best.x, z: best.z };
  }
  return null;
}

/** The next critter whose home is ready. */
export function newcomer(t: TownState): Resident | null {
  for (const c of CRITTERS) {
    if (t.critters.some((r) => r.id === c.id)) continue;
    const spot = homeSpot(t, c);
    if (spot) return { id: c.id, ...spot, hearts: 1, named: false };
  }
  return null;
}

export interface HomeProgress {
  /** Does she have each of the two things (anywhere)? */
  things: [boolean, boolean];
  /** Blocks of its kind on the land where she has most of them (at most HOME_BLOCKS) */
  blocks: number;
  /** 0–3 */
  done: number;
}

export function homeProgress(t: TownState, critter: Critter): HomeProgress {
  const have = (id: string) => t.items.some((i) => i.id === id) || t.toybox.some((i) => i.id === id);
  const things = critter.needs.map(have) as [boolean, boolean];
  const placed = t.blocks.map((grid) => [...grid].filter((ch) => ch === critter.block).length);
  const blocks = Math.min(HOME_BLOCKS, Math.max(...placed));
  return { things, blocks, done: Number(things[0]) + Number(things[1]) + (blocks >= HOME_BLOCKS ? 1 : 0) };
}

/** Who will move in next? The one with most of its home ready. */
export function closest(t: TownState): Critter | null {
  const waiting = CRITTERS.filter((c) => !t.critters.some((r) => r.id === c.id));
  if (waiting.length === 0) return null;
  const score = (c: Critter) => {
    const p = homeProgress(t, c);
    return p.done * 10 + p.blocks;
  };
  return waiting.reduce((best, c) => (score(c) > score(best) ? c : best));
}

/** Its footprints: a free spot beside one of the things it likes. */
export function tracks(t: TownState, land: number): { critter: string; x: number; z: number } | null {
  const c = closest(t);
  const thing = c && t.items.find((i) => i.land === land && c.needs.includes(i.id));
  if (!c || !thing) return null;
  const [min, max] = boundsOf(t, land);
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const [x, z] = [thing.x + dx, thing.z + dz];
    if (x < min || x > max || z < min || z > max || topOf(t.blocks[land], x, z)) continue;
    if (!t.items.some((i) => i.land === land && i.x === x && i.z === z)) return { critter: c.id, x, z };
  }
  return null;
}

/** Is a building ask fulfilled? */
export function askBuilt(t: TownState, ask: Ask): boolean {
  const home = t.critters.find((c) => c.id === ask.critter);
  if (!home) return false;
  const grid = t.blocks[home.land];
  if (ask.kind === 'tower') return highestNear(grid, home) >= ask.n;
  return ask.kind === 'build' && blocksNear(grid, home, ask.block) >= ask.from + ask.n;
}

/**
 * The next ask of the day. The mix over four asks is: make, gold, make, build. Making uses a homework word
 * she has not seen today, else a word of the critter's own sound family.
 */
export function nextAsk(
  t: TownState,
  opts: { homework: WordEntry[]; family: (id: string) => WordEntry[]; ready: string[]; fresh: (w: WordEntry) => boolean; lastSeen: (w: WordEntry) => number; uid: string },
): Ask | null {
  const free = t.critters.filter((c) => !t.asks.open.some((a) => a.critter === c.id));
  if (free.length === 0 || t.asks.open.length >= MAX_OPEN_ASKS || t.asks.made >= ASKS_PER_DAY) return null;
  // Whoever has the fewest hearts asks first.
  const home = free.reduce((a, b) => (b.hearts < a.hearts ? b : a));
  const base = { uid: opts.uid, critter: home.id };
  const asked = t.asks.open.flatMap((a) => ('word' in a ? [a.word] : []));
  const turn = t.asks.made % 4;
  if (turn === 1) {
    const word = opts.ready.find((id) => !asked.includes(id));
    if (word) return { ...base, kind: 'gold', word };
  }
  if (turn === 3) {
    const grid = t.blocks[home.land];
    const high = highestNear(grid, home);
    if (t.asks.made % 8 === 3 && high <= HEIGHT - 2) return { ...base, kind: 'tower', n: Math.max(3, high + 1) };
    const blocks = knownBlocks(t);
    const block = blocks[blocks.length - 1];
    return { ...base, kind: 'build', block, n: 3, from: blocksNear(grid, home, block) };
  }
  const open = (list: WordEntry[]) => list.filter((w) => !asked.includes(w.id) && opts.fresh(w));
  // The homework word she has not seen for the longest time, so each one comes back every day or two.
  const [oldest] = open(opts.homework).sort((a, b) => opts.lastSeen(a) - opts.lastSeen(b));
  const word = oldest ?? pickWords(open(opts.family(home.id)), 1)[0];
  return word ? { ...base, kind: 'make', word: word.id } : null;
}

/** Critters with a thing they love within reach of their home. */
export function critterSecrets(critters: Resident[], items: PlacedThing[]): SecretHit[] {
  return critters.flatMap((c) =>
    items.flatMap((i) => {
      if (i.land !== c.land || !near(c, i)) return [];
      const secret = SECRETS.find((s) => s.a === `critter:${c.id}` && s.b === lookFor(i.id).role);
      return secret ? [{ secret, a: `critter:${c.id}`, b: i.uid }] : [];
    }),
  );
}
