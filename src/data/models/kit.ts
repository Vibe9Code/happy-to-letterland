/**
 * The kit for Word Town's cube models: lists of coloured boxes.
 * Units are tenths of a tile: a box is [x, y, z, width, height, depth, colour, glows?] where x/z are its
 * centre (0 = middle of the tile), y is its bottom, and +z is the front.
 */
export type Box = [x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow?: 1];

/** How a thing moves. */
export type Kind = 'animal' | 'flyer' | 'vehicle' | 'plant' | 'still';

export interface Model {
  kind: Kind;
  boxes: Box[];
  emoji: string;
  /** Resting turn in radians, so side shapes are seen nicely from the start view */
  yaw?: number;
}

export const WHITE = '#ffffff';
export const INK = '#1d2433';
export const RED = '#f2545b';
export const DARKRED = '#c23a41';
export const ORANGE = '#ff9f43';
export const YELLOW = '#ffd23f';
export const GOLD = '#ffb700';
export const GREEN = '#4fc264';
export const DARKGREEN = '#2e9148';
export const LIME = '#a7e35a';
export const BLUE = '#4aa8f0';
export const DARKBLUE = '#2f62b8';
export const SKY = '#bfe6ff';
export const PINK = '#ff8fc3';
export const PURPLE = '#9b7bf0';
export const BROWN = '#9a6436';
export const DARKBROWN = '#6b4224';
export const TAN = '#d9a86c';
export const CREAM = '#fff0d2';
export const GREY = '#aab4c3';
export const DARKGREY = '#69748a';
export const LIGHT = '#ffe57a';

export const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow?: 1): Box => [x, y, z, w, h, d, color, glow];
/** The same box on the left and the right. */
export const pair = (x: number, y: number, z: number, w: number, h: number, d: number, color: string): Box[] => [
  box(-x, y, z, w, h, d, color),
  box(x, y, z, w, h, d, color),
];
/** Two friendly eyes on a face whose front is at z. */
export const eyes = (x: number, y: number, z: number, spread = 1.1, size = 1.1): Box[] => [
  ...pair(spread, y, z, size + 0.5, size + 0.5, 0.4, WHITE).map((b): Box => [b[0] + x, b[1], b[2], b[3], b[4], b[5], b[6]]),
  ...pair(spread, y + 0.1, z + 0.25, size * 0.7, size * 0.9, 0.3, INK).map((b): Box => [b[0] + x, b[1], b[2], b[3], b[4], b[5], b[6]]),
];
export const legs = (x: number, z: number, h: number, color: string, w = 1.3): Box[] => [
  ...pair(x, 0, z, w, h, w, color),
  ...pair(x, 0, -z, w, h, w, color),
];
/** A wheel on the front and back face of a side-on vehicle. */
export const wheel = (x: number, z: number, r: number): Box[] => [box(x, 0, z, r, r, 1.2, INK), box(x, r * 0.3, z, r * 0.4, r * 0.4, 1.5, GREY)];
/** Windows that light up at night. */
export const windows = (xs: number[], y: number, z: number, w = 1.6, h = 1.6): Box[] => xs.map((x) => box(x, y, z, w, h, 0.4, LIGHT, 1));

export const bird = (body: string, wing: string, belly = CREAM): Box[] => [
  ...pair(1.1, 0, 0.5, 0.6, 2, 0.6, ORANGE),
  box(0, 1.6, 0, 5, 4, 5.4, body),
  box(0, 1.8, 2.8, 3.4, 2.4, 0.4, belly),
  box(0, 5.2, 1, 3.8, 3.4, 3.8, body),
  ...eyes(0, 6.8, 3, 1),
  box(0, 5.8, 3.6, 1.4, 1, 1.6, ORANGE),
  ...pair(3, 2.4, -0.2, 1.2, 2.6, 3.8, wing),
  box(0, 3.4, -3.4, 2.6, 1.2, 2, wing),
];


export interface PersonLook {
  skin?: string;
  hair?: string;
  /** Hair shape */
  cut?: 'short' | 'long' | 'bun' | 'bald' | 'bunches';
  top?: string;
  legs?: string;
  shoes?: string;
  arms?: 'down' | 'up' | 'out' | 'front';
  face?: 'happy' | 'sad' | 'oh' | 'sleepy' | 'angry';
  /** A child is shorter than a grown-up */
  child?: boolean;
  /** Moves the whole person */
  x?: number;
  y?: number;
  z?: number;
}

/** Moves boxes, so a part can be used again somewhere else. */
export const shift = (boxes: Box[], dx: number, dy: number, dz: number): Box[] =>
  boxes.map(([x, y, z, ...rest]): Box => [x + dx, y + dy, z + dz, ...rest]);
/** Makes a part smaller or bigger, from the middle of the tile. */
export const scale = (boxes: Box[], k: number): Box[] =>
  boxes.map(([x, y, z, w, h, d, ...rest]): Box => [x * k, y * k, z * k, w * k, h * k, d * k, ...rest]);

/** A cube person looking to the front. Every person in town is made here, so they belong together. */
export function person(p: PersonLook = {}): Box[] {
  const { skin = '#f3c9a0', hair = DARKBROWN, cut = 'short', top = BLUE, legs: trousers = DARKBLUE, shoes = INK, arms = 'down', face = 'happy', child = false } = p;
  const l = child ? 1.4 : 2.4; // legs
  const b = child ? 2.6 : 3.2; // body
  const hip = 0.6 + l;
  const neck = hip + b;
  const out: Box[] = [
    ...pair(0.9, 0, 0.2, 1.5, 0.6, 2, shoes),
    ...pair(0.9, 0.6, 0, 1.4, l, 1.6, trousers),
    box(0, hip, 0, 3.6, b, 2.2, top),
    box(0, neck, 0, 4.2, 3.8, 3.6, skin),
    ...pair(0.95, neck + 1.5, 1.85, 0.7, face === 'sleepy' ? 0.25 : 0.95, 0.2, INK),
  ];
  if (face === 'happy') out.push(box(0, neck + 0.6, 1.85, 1.5, 0.35, 0.2, DARKRED), ...pair(0.9, neck + 0.85, 1.85, 0.35, 0.35, 0.2, DARKRED));
  if (face === 'sad') out.push(box(0, neck + 0.8, 1.85, 1.3, 0.35, 0.2, DARKRED), ...pair(0.8, neck + 0.5, 1.85, 0.35, 0.35, 0.2, DARKRED));
  if (face === 'oh') out.push(box(0, neck + 0.4, 1.85, 0.9, 0.9, 0.2, DARKRED));
  if (face === 'sleepy') out.push(box(0, neck + 0.6, 1.85, 0.7, 0.4, 0.2, DARKRED));
  if (face === 'angry') out.push(box(0, neck + 0.6, 1.85, 1.6, 0.35, 0.2, DARKRED), ...pair(0.95, neck + 2.6, 1.9, 1.2, 0.35, 0.25, INK));
  if (cut !== 'bald') out.push(box(0, neck + 3.3, -0.2, 4.6, 1.1, 4.2, hair), box(0, neck + 1.2, -1.75, 4.6, 2.4, 0.9, hair));
  if (cut === 'long') out.push(...pair(2.2, neck - 0.8, -0.7, 0.7, 4.4, 2.4, hair), box(0, neck - 1.6, -1.75, 4.6, 3, 0.9, hair));
  if (cut === 'bun') out.push(box(0, neck + 4.3, -0.8, 1.9, 1.6, 1.9, hair));
  if (cut === 'bunches') out.push(...pair(2.8, neck + 0.6, -0.4, 1.2, 2.6, 1.3, hair));
  const hand = (x: number, y: number, z: number, w: number, h: number, d: number) => out.push(...pair(x, y, z, w, h, d, skin));
  const sleeve = (x: number, y: number, z: number, w: number, h: number, d: number) => out.push(...pair(x, y, z, w, h, d, top));
  if (arms === 'down') {
    sleeve(2.3, hip + 0.7, 0, 1, b - 0.7, 1.4);
    hand(2.3, hip, 0, 0.9, 0.7, 1.2);
  }
  if (arms === 'up') {
    sleeve(2.7, neck - 1, 0, 1, 3, 1.3);
    hand(2.7, neck + 2, 0, 1, 1, 1.2);
  }
  if (arms === 'out') {
    sleeve(2.9, neck - 1.2, 0, 2.2, 1, 1.3);
    hand(4.3, neck - 1.2, 0, 0.8, 1, 1.2);
  }
  if (arms === 'front') {
    sleeve(2.2, neck - 1.3, 1, 1, 1, 2.6);
    hand(2.2, neck - 1.3, 2.6, 1, 1, 0.8);
  }
  return shift(out, p.x ?? 0, p.y ?? 0, p.z ?? 0);
}
