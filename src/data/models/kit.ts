export type V = [number, number, number];
type Shape =
  | number
  | { type: 'ball'; steps: number }
  | { type: 'cyl'; top: number; steps: number }
  | { type: 'tube'; points: V[]; steps: number }
  | { type: 'panel'; points: [number, number][]; steps: number };
/** Tenths of a tile. x,z centre, y bottom before rotation. +z faces the player. */
export type Box = [x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow?: 1, rotation?: V, shape?: Shape];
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
export const RED = '#ef5863';
export const DARKRED = '#c23a41';
export const ORANGE = '#ff9f43';
export const YELLOW = '#ffd23f';
export const GOLD = '#f6a328';
export const GREEN = '#58be89';
export const DARKGREEN = '#238971';
export const LIME = '#b3d961';
export const BLUE = '#55afe5';
export const DARKBLUE = '#4265b2';
export const SKY = '#bfe6ff';
export const PINK = '#f889ac';
export const PURPLE = '#a38adc';
export const BROWN = '#a76642';
export const DARKBROWN = '#633b33';
export const TAN = '#d9a86c';
export const CREAM = '#fff0d2';
export const GREY = '#aab4c3';
export const DARKGREY = '#69748a';
export const LIGHT = '#ffe57a';

export const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow?: 1): Box => [
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  glow,
];
/** The same box on the left and the right. */
export const pair = (x: number, y: number, z: number, w: number, h: number, d: number, color: string): Box[] => [
  box(-x, y, z, w, h, d, color),
  box(x, y, z, w, h, d, color),
];
export const MINT = '#88dfcb',
  TEAL = '#219caa',
  PEACH = '#ffcb9e',
  COCOA = '#99573f',
  CARAMEL = '#d98d5c',
  BLUSH = '#ff887f',
  PLUM = '#512940';
export const sides = [-1, 1];
export function rot(b: Box, x = 0, y = 0, z = 0): Box {
  const copy: Box = [...b];
  copy[8] = [x, y, z];
  return copy;
}
export function soft(x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0.7): Box {
  return [x, y, z, w, h, d, c, undefined, undefined, r];
}
export function oval(x: number, y: number, z: number, w: number, h: number, d: number, c: string, steps = 12): Box {
  return [x, y, z, w, h, d, c, undefined, undefined, { type: 'ball', steps }];
}
export const ball = (x: number, y: number, z: number, d: number, c: string, steps = 12) => oval(x, y, z, d, d, d, c, steps);
export function cyl(x: number, y: number, z: number, d: number, h: number, c: string, top = d, steps = 20): Box {
  return [x, y, z, d, h, d, c, undefined, undefined, { type: 'cyl', top: top / d, steps }];
}
/** Upright medallion, y at the bottom of the circle. */
export const disc = (x: number, y: number, z: number, d: number, depth: number, c: string, steps = 24) =>
  rot(cyl(x, y + (d - depth) / 2, z, d, depth, c, d, steps), Math.PI / 2);
export function tube(points: V[], width: number, c: string, steps = 8): Box {
  return [0, -width / 2, 0, width, width, width, c, undefined, undefined, { type: 'tube', points, steps }];
}
/** CCW perimeter about an interior centre which can see all edges. */
export function panel(x: number, y: number, z: number, points: [number, number][], depth: number, c: string): Box {
  return [x, y - 0.5, z, 1, 1, depth, c, undefined, undefined, { type: 'panel', points, steps: points.length }];
}
export function star(x: number, y: number, z: number, r: number, c = YELLOW, n = 5): Box {
  return panel(
    x,
    y,
    z,
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * Math.PI) / n,
        k = i % 2 ? r * (n === 4 ? 0.29 : 0.53) : r;
      return [-Math.sin(a) * k, Math.cos(a) * k];
    }),
    r * 0.21,
    c,
  );
}
export const spark = (x: number, y: number, z: number, r = 0.8, c = LIGHT) => star(x, y, z, r, c, 4);
export const heart = (x: number, y: number, z: number, r = 1, c = RED) =>
  panel(
    x,
    y,
    z,
    [
      [0, 0.49],
      [-0.36, 0.84],
      [-0.7, 0.82],
      [-1, 0.52],
      [-0.97, 0.08],
      [-0.75, -0.24],
      [0, -0.94],
      [0.75, -0.24],
      [0.97, 0.08],
      [1, 0.52],
      [0.7, 0.82],
      [0.36, 0.84],
    ].map(([a, b]) => [a * r, b * r]),
    r * 0.38,
    c,
  );
export const leaf = (x: number, y: number, z: number, length: number, angle: number, c = GREEN) =>
  rot(oval(x, y, z, 0.56 * length, length, 0.23 * length, c), 0, 0, angle);
export const shift = (bs: Box[], dx: number, dy: number, dz: number) => bs.map(([x, y, z, ...rest]): Box => [x + dx, y + dy, z + dz, ...rest]);
export function scale(bs: Box[], k: number) {
  return bs.map(([x, y, z, w, h, d, c, g, r, s]): Box => {
    if (typeof s === 'number') s *= k;
    else if (s?.type === 'tube') s = { ...s, points: s.points.map((p) => p.map((a) => a * k) as V) };
    else if (s?.type === 'panel') s = { ...s, points: s.points.map(([a, b]) => [a * k, b * k]) };
    return [x * k, y * k, z * k, w * k, h * k, d * k, c, g, r, s];
  });
}
export const eyes = (x: number, y: number, z: number, spread = 1.1, size = 1.1) =>
  sides.flatMap((s) => [
    oval(x + s * spread, y, z + 0.08, size * 0.83, size * 1.12, 0.38, INK, 8),
    ball(x + s * spread - size * 0.14, y + size * 0.66, z + 0.25, size * 0.26, WHITE, 8),
  ]);
export const wheel = (x: number, z: number, d: number) => [disc(x, 0, z, d, 1.1, INK, 16), disc(x, d * 0.25, z, d * 0.5, 1.25, CREAM, 12)];
export const cloud = (x: number, y: number, z: number, k = 1, c = WHITE) =>
  shift(scale([oval(0, 0, 0, 7, 1.9, 3, c), ball(-2, 0, 0, 2.8, c), ball(0.1, 0.1, 0, 3.8, c), ball(2.2, 0, 0, 2.5, c)], k), x, y, z);
export const water = (y = 0) => [oval(0, y, 0, 9, 0.8, 7, BLUE), oval(-2, y + 0.66, 1, 2, 0.14, 0.4, SKY, 8)];
export const flame = (x: number, y: number, z: number, k = 1) =>
  shift(
    scale([oval(0, 0, 0, 3, 3.6, 2, ORANGE), rot(cyl(0.2, 1.6, 0, 2.6, 3.6, ORANGE, 0), 0, 0, -0.23), oval(0, 0.15, 0.72, 1.8, 2.6, 1, YELLOW)], k),
    x,
    y,
    z,
  );
export const book = (x: number, y: number, z: number, c = RED) => [
  box(x, y, z, 6, 0.3, 4, c),
  box(x, y + 0.25, z, 5.7, 1, 3.7, CREAM),
  box(x, y + 1.2, z, 6, 0.3, 4, c),
  soft(x - 2.8, y, z, 0.6, 1.5, 4, c),
];
export const legs = (x: number, z: number, h: number, color: string, w = 1.3): Box[] => [
  ...pair(x, 0, z, w, h, w, color),
  ...pair(x, 0, -z, w, h, w, color),
];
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
  cut?: 'short' | 'long' | 'bun' | 'bald' | 'bunches' | 'curls';
  top?: string;
  legs?: string;
  shoes?: string;
  arms?: 'down' | 'up' | 'out' | 'front' | 'wave';
  face?: 'happy' | 'sad' | 'oh' | 'sleepy' | 'angry';
  /** A child is shorter than a grown-up */
  child?: boolean;
  /** Moves the whole person */
  x?: number;
  y?: number;
  z?: number;
}

export function face(x: number, y: number, z: number, k = 1, mood: PersonLook['face'] = 'happy') {
  const bs = mood === 'sleepy' ? pair(1.06, 0, 0.1, 0.7, 0.17, 0.2, INK) : eyes(0, -0.2, 0, 1.05, 0.72);
  const bend = mood === 'sad' || mood === 'angry' ? -0.32 : 0.3;
  bs.push(
    mood === 'oh'
      ? oval(0, -0.96, 0.08, 0.55, 0.7, 0.25, PLUM, 8)
      : tube(
          [
            [-0.49, -0.72 + bend, 0.12],
            [-0.28, -0.73 + bend * 0.23, 0.12],
            [0, -0.73, 0.12],
            [0.28, -0.73 + bend * 0.23, 0.12],
            [0.49, -0.72 + bend, 0.12],
          ],
          0.17,
          PLUM,
          6,
        ),
  );
  for (const s of sides) {
    bs.push(oval(s * 1.51, -0.57, 0, 0.72, 0.38, 0.24, BLUSH, 8));
    if (mood === 'angry') bs.push(rot(box(s, 0.67, 0.12, 0.94, 0.18, 0.2, INK), 0, 0, s * 0.42));
  }
  return shift(scale(bs, k), x, y, z);
}
export function head({ skin = PEACH, hair = DARKBROWN, cut = 'short', face: mood }: PersonLook = {}) {
  const bs = [soft(0, 0, 0, 4.8, 4.3, 4, skin, 1), ...face(0, 1.77, 2, 1, mood)];
  for (const s of sides) bs.push(oval(s * 2.36, 1.16, 0, 0.95, 1.18, 1, skin, 8));
  if (cut !== 'bald') {
    bs.push(
      soft(0, 3.14, -0.11, 5.18, 1.76, 4.58, hair, 0.79),
      soft(0, cut === 'long' ? -1.4 : 0.8, -1.53, 5, cut === 'long' ? 5.4 : 3.4, 1.52, hair),
    );
    for (const s of sides)
      bs.push(soft(s * 2.18, 2, 0.22, 0.76, 2, 2.8, hair), rot(oval(s * 0.99, 2.92, 1.94, 2.7, 1.31, 0.91, hair, 8), 0, 0, s * -0.25));
    if (cut === 'bun') bs.push(ball(0.7, 4.24, -0.65, 2.25, hair));
    if (cut === 'bunches') for (const s of sides) bs.push(ball(s * 2.63, 2.34, -0.59, 2.06, hair), ball(s * 2.57, 3.91, 0.04, 0.75, RED, 8));
    if (cut === 'curls') for (let i = -2; i <= 2; i++) bs.push(ball(i, 2.94 + 0.18 * (i % 2), 1.63, 1.7, hair, 8));
  }
  return bs;
}
export function person(p: PersonLook = {}) {
  const { skin = PEACH, top = TEAL, legs: trousers = DARKBLUE, shoes = RED, arms = 'down', child = false } = p;
  const hip = child ? 2 : 3.1,
    neck = hip + (child ? 2.36 : 3.3);
  const bs = [soft(0, hip - 0.2, 0, 3.68, neck - hip + 0.5, 2.64, top), ...shift(head(p), 0, neck, 0)];
  for (const s of sides) {
    const up = arms === 'up' || (arms === 'wave' && s === 1);
    const hand: V = up
      ? [s * 3.66, neck + 1.35, 0.64]
      : arms === 'out'
        ? [4.14 * s, neck - 0.85, 0]
        : arms === 'front'
          ? [1.93 * s, neck - 1, 2.54]
          : [2.37 * s, hip + 0.14, 0.52];
    bs.push(
      soft(s * 0.92, 0, s * 0.21 + 0.32, 1.7, 0.91, 2.45, shoes, 0.41),
      soft(s * 0.92, 0.62, 0, 1.54, hip - 0.28, 1.82, trousers),
      tube([[s * 1.43, neck - 0.86, 0], [(hand[0] + s * 1.8) / 2, (hand[1] + neck - 1.2) / 2, hand[2] * 0.45], hand], 1.17, top),
      ball(hand[0], hand[1] - 0.54, hand[2], 1.22, skin, 8),
    );
  }
  return shift(bs, p.x ?? 0, p.y ?? 0, p.z ?? 0);
}
