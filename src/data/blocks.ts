/**
 * The building blocks of Word Town. A land is saved as one string with one character per cell,
 * so `ch` must never change for a kind that has been released.
 */
export interface BlockKind {
  ch: string;
  name: string;
  /** clear = see-through, glow = shines at night */
  look?: 'clear' | 'glow';
}

export const BLOCKS: BlockKind[] = [
  // Everybody starts with these six.
  { ch: 'a', name: 'grass' },
  { ch: 'b', name: 'wood' },
  { ch: 'c', name: 'brick' },
  { ch: 'd', name: 'stone' },
  { ch: 'e', name: 'water', look: 'clear' },
  { ch: 'f', name: 'white' },
  // The others are brought by the critters who move in.
  { ch: 'g', name: 'ice', look: 'clear' },
  { ch: 'h', name: 'rainbow' },
  { ch: 'i', name: 'leaf' },
  { ch: 'j', name: 'chalkboard' },
  { ch: 'k', name: 'metal' },
  { ch: 'l', name: 'honeycomb' },
  { ch: 'm', name: 'wool' },
  { ch: 'n', name: 'roof' },
  { ch: 'o', name: 'lamp', look: 'glow' },
  { ch: 'p', name: 'glass', look: 'clear' },
  { ch: 'q', name: 'door' },
  { ch: 'r', name: 'candy' },
];

export const STARTER_BLOCKS = 'abcdef';
export const BLOCK_BY_CH: Record<string, BlockKind> = Object.fromEntries(BLOCKS.map((b) => [b.ch, b]));

export interface Blueprint {
  id: string;
  name: string;
  emoji: string;
  /** Footprint */
  w: number;
  d: number;
  /** [x, y, z, block] from the back left corner; +z is the front */
  cells: [number, number, number, string][];
}

const box = (w: number, h: number, d: number, pick: (x: number, y: number, z: number) => string | null): Blueprint['cells'] => {
  const out: Blueprint['cells'] = [];
  for (let y = 0; y < h; y++)
    for (let z = 0; z < d; z++)
      for (let x = 0; x < w; x++) {
        const ch = pick(x, y, z);
        if (ch) out.push([x, y, z, ch]);
      }
  return out;
};

/** See-through shapes to fill in. Only starter blocks, 20–40 each. */
export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'house',
    name: 'little house',
    emoji: '🏠',
    w: 4,
    d: 4,
    cells: box(4, 3, 4, (x, y, z) => {
      if (y === 2) return 'c';
      if (x > 0 && x < 3 && z > 0 && z < 3) return null;
      if (z === 3 && x === 1) return null; // the doorway
      return (x === 0 || x === 3) && (z === 0 || z === 3) ? 'b' : 'f';
    }),
  },
  {
    id: 'tower',
    name: 'tower',
    emoji: '🗼',
    w: 3,
    d: 3,
    cells: box(3, 5, 3, (x, y, z) => {
      if (x === 1 && z === 1) return null;
      if (y === 4) return x !== 1 && z !== 1 ? 'c' : null;
      if (z === 2 && x === 1 && y < 2) return null;
      return 'd';
    }),
  },
  {
    id: 'bridge',
    name: 'bridge',
    emoji: '🌉',
    w: 6,
    d: 2,
    cells: box(6, 2, 2, (x, y) => (y === 1 ? 'b' : x === 0 || x === 5 ? 'd' : 'e')),
  },
  {
    id: 'castle',
    name: 'castle wall',
    emoji: '🏰',
    w: 7,
    d: 1,
    cells: box(7, 5, 1, (x, y) => {
      const tower = x === 0 || x === 6;
      if (x === 3 && y < 2) return null; // the gate
      if (tower) return y === 4 ? 'c' : 'd';
      return y < 3 || (y === 3 && x % 2 === 1) ? 'd' : null;
    }),
  },
  {
    id: 'rainbow',
    name: 'rainbow',
    emoji: '🌈',
    w: 7,
    d: 1,
    cells: box(7, 6, 1, (x, y) => {
      const side = Math.min(x, 6 - x);
      if (side === 0) return y < 4 ? 'c' : null;
      if (side === 1) return y < 4 ? 'a' : y === 4 ? 'c' : null;
      if (side === 2) return y < 3 ? 'e' : y === 3 ? 'e' : y === 4 ? 'a' : 'c';
      return y === 3 ? 'e' : y === 4 ? 'a' : y === 5 ? 'c' : null;
    }),
  },
];

export const BLUEPRINT_BY_ID: Record<string, Blueprint> = Object.fromEntries(BLUEPRINTS.map((b) => [b.id, b]));
