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
  /** Cell on the 12×12 grid. Smaller lands use the middle of it, so growing never moves anything. */
  x: number;
  z: number;
  /** Quarter turns, 0–3 */
  rot: number;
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
}

export const GRID = 12;
export const MAX_GIFTS = 20;

export function emptyTown(): TownState {
  return { items: [], toybox: [], gifts: 0, secrets: [], spelled: 0, clean: 0 };
}

export function thingCount(t: TownState): number {
  return t.items.length + t.toybox.length;
}

/** 8×8, then 10×10 at 15 things and 12×12 at 40. */
export function landSize(count: number): 8 | 10 | 12 {
  return count >= 40 ? 12 : count >= 15 ? 10 : 8;
}

/** First and last usable cell for a land size. */
export function landBounds(size: number): [number, number] {
  const min = (GRID - size) / 2;
  return [min, min + size - 1];
}

const whole = (v: unknown, max = 1_000_000) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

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
  const [min, max] = landBounds(landSize(placed.length + toybox.length));
  const taken = new Set<string>();
  const items: PlacedThing[] = [];
  for (const t of placed) {
    const fits = Number.isInteger(t.x) && Number.isInteger(t.z) && t.x >= min && t.x <= max && t.z >= min && t.z <= max;
    if (fits && !taken.has(`${t.x},${t.z}`)) {
      taken.add(`${t.x},${t.z}`);
      items.push({ uid: t.uid, id: t.id, x: t.x, z: t.z, rot: whole(t.rot) % 4 });
    } else toybox.push({ uid: t.uid, id: t.id });
  }
  return {
    items,
    toybox,
    gifts: whole(r.gifts, MAX_GIFTS),
    secrets: Array.isArray(r.secrets) ? [...new Set(r.secrets.filter((s): s is string => typeof s === 'string'))] : [],
    spelled: whole(r.spelled),
    clean: whole(r.clean, 3),
  };
}
