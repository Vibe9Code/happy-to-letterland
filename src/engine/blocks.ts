import { BLOCK_BY_CH, BLUEPRINT_BY_ID } from '../data/blocks';
import { boundsOf, type PlacedThing, type TownState } from './townState';

/**
 * The rules for blocks. Pure: every function takes a town and gives back a new one (or the same one when
 * nothing may change). Blocks in the bag + blocks on the lands never change here.
 */

export interface Cell {
  x: number;
  y: number;
  z: number;
}

/** Every land is this many cells wide and deep (smaller lands use the middle). */
export const GRID = 12;
/** Blocks can be stacked this high. */
export const HEIGHT = 6;
/** A thing needs this much room above its feet. */
const HEADROOM = 2;
const NONE = '.';
export const EMPTY_LAND = NONE.repeat(GRID * GRID * HEIGHT);

export const cellIndex = (x: number, y: number, z: number) => (y * GRID + z) * GRID + x;
const inGrid = (x: number, y: number, z: number) => x >= 0 && x < GRID && z >= 0 && z < GRID && y >= 0 && y < HEIGHT;

/** The block in a cell, or '' */
export function blockAt(grid: string, x: number, y: number, z: number): string {
  if (!inGrid(x, y, z)) return '';
  const ch = grid[cellIndex(x, y, z)];
  return ch === NONE ? '' : ch;
}

function withCells(grid: string, cells: (Cell & { ch: string })[]): string {
  const out = [...grid];
  for (const c of cells) out[cellIndex(c.x, c.y, c.z)] = c.ch || NONE;
  return out.join('');
}

/** Keep only a well-formed land; unknown blocks become air. */
export function normalizeLand(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length !== EMPTY_LAND.length) return EMPTY_LAND;
  return [...raw].map((ch) => (BLOCK_BY_CH[ch] ? ch : NONE)).join('');
}

export function blocksOn(grid: string): number {
  let n = 0;
  for (const ch of grid) if (ch !== NONE) n++;
  return n;
}

export function forEachBlock(grid: string, fn: (ch: string, x: number, y: number, z: number) => void): void {
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== NONE) fn(grid[i], i % GRID, Math.floor(i / (GRID * GRID)), Math.floor(i / GRID) % GRID);
  }
}

/** How high the stack in a column is (0 = bare ground). */
export function topOf(grid: string, x: number, z: number): number {
  for (let y = HEIGHT - 1; y >= 0; y--) if (blockAt(grid, x, y, z)) return y + 1;
  return 0;
}

const fits = (grid: string, x: number, y: number, z: number) => {
  for (let h = 0; h < HEADROOM; h++) if (blockAt(grid, x, y + h, z)) return false;
  return true;
};

/**
 * Where a thing's feet go in a column: on top of the stack, or (with the roof lifted) on the lowest floor
 * inside. null = no room.
 */
export function standAt(grid: string, x: number, z: number, roofLifted: boolean): number | null {
  if (!roofLifted) return topOf(grid, x, z);
  for (let y = LIFTED_LEVELS - 1; y >= 0; y--) {
    if ((y === 0 || blockAt(grid, x, y - 1, z)) && fits(grid, x, y, z)) return y;
  }
  return null;
}

/** With the roof lifted only this many levels are drawn. */
export const LIFTED_LEVELS = 2;

/** Saved feet that no longer make sense: inside a block → null, in the air → down to the floor. */
export function settle(grid: string, x: number, y: number, z: number): number | null {
  if (!fits(grid, x, y, z)) return null;
  let feet = y;
  while (feet > 0 && !blockAt(grid, x, feet - 1, z)) feet--;
  return feet;
}

export const inThing = (items: PlacedThing[], land: number, x: number, y: number, z: number) =>
  items.some((i) => i.land === land && i.x === x && i.z === z && y >= i.y && y < i.y + HEADROOM);

export type PutProblem = 'edge' | 'high' | 'full' | 'thing' | 'bag';

export function putProblem(t: TownState, land: number, { x, y, z }: Cell): PutProblem | null {
  const [min, max] = boundsOf(t, land);
  if (![x, y, z].every(Number.isInteger) || x < min || x > max || z < min || z > max || y < 0) return 'edge';
  if (y >= HEIGHT) return 'high';
  if (blockAt(t.blocks[land], x, y, z)) return 'full';
  if (inThing(t.items, land, x, y, z)) return 'thing';
  return t.bag > 0 ? null : 'bag';
}

const withLand = (t: TownState, land: number, grid: string) => t.blocks.map((g, i) => (i === land ? grid : g));

export function putBlock(t: TownState, land: number, cell: Cell, ch: string): TownState {
  if (!BLOCK_BY_CH[ch] || putProblem(t, land, cell)) return t;
  return { ...t, bag: t.bag - 1, blocks: withLand(t, land, withCells(t.blocks[land], [{ ...cell, ch }])) };
}

/** Take a block back into the bag. A thing standing on it comes down gently. */
export function takeBlock(t: TownState, land: number, cell: Cell): TownState {
  const { x, y, z } = cell;
  if (!blockAt(t.blocks[land], x, y, z)) return t;
  const grid = withCells(t.blocks[land], [{ ...cell, ch: '' }]);
  const items = t.items.map((i) => {
    if (i.land !== land || i.x !== x || i.z !== z || i.y !== y + 1) return i;
    return { ...i, y: settle(grid, x, i.y, z) ?? i.y };
  });
  return { ...t, items, bag: t.bag + 1, blocks: withLand(t, land, grid) };
}

/* ---------- blueprints ---------- */

export interface Plan {
  id: string;
  land: number;
  x: number;
  z: number;
}

/** The cells of a blueprint that still need a block. Any block will do; cells inside a thing are skipped. */
export function planMissing(t: TownState, plan: Plan | null): (Cell & { ch: string })[] {
  if (!plan) return [];
  return BLUEPRINT_BY_ID[plan.id].cells
    .map(([x, y, z, ch]) => ({ x: plan.x + x, y, z: plan.z + z, ch }))
    .filter((c) => !blockAt(t.blocks[plan.land], c.x, c.y, c.z) && !inThing(t.items, plan.land, c.x, c.y, c.z));
}

/** Fill one column of the blueprint, from the bottom, as far as the bag goes. */
export function fillPlanColumn(t: TownState, x: number, z: number): TownState {
  const plan = t.plan;
  if (!plan) return t;
  return planMissing(t, plan)
    .filter((c) => c.x === x && c.z === z)
    .sort((a, b) => a.y - b.y)
    .reduce((town, c) => putBlock(town, plan.land, c, c.ch), t);
}

/** The free place for a blueprint nearest to where she is looking. */
export function planSpot(t: TownState, land: number, id: string, near: { x: number; z: number }): Plan | null {
  const print = BLUEPRINT_BY_ID[id];
  const [min, max] = boundsOf(t, land);
  const busy = new Set(t.items.filter((i) => i.land === land).map((i) => `${i.x},${i.z}`));
  forEachBlock(t.blocks[land], (_ch, x, _y, z) => busy.add(`${x},${z}`));
  let best: { plan: Plan; far: number } | null = null;
  for (let z = min; z + print.d - 1 <= max; z++) {
    for (let x = min; x + print.w - 1 <= max; x++) {
      let free = true;
      for (let dx = 0; free && dx < print.w; dx++) for (let dz = 0; free && dz < print.d; dz++) free = !busy.has(`${x + dx},${z + dz}`);
      if (!free) continue;
      const far = Math.hypot(x + (print.w - 1) / 2 - near.x, z + (print.d - 1) / 2 - near.z);
      if (!best || far < best.far) best = { plan: { id, land, x, z }, far };
    }
  }
  return best?.plan ?? null;
}
