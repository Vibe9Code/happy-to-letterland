import type { WordEntry } from '../types';
import { FRIENDS, type FriendId } from './friends';
import { WORDS_BY_ID } from './words';

/**
 * What every word becomes in Word Town. Our own little cube models, made from lists of coloured boxes.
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

const WHITE = '#ffffff';
const INK = '#1d2433';
const RED = '#f2545b';
const DARKRED = '#c23a41';
const ORANGE = '#ff9f43';
const YELLOW = '#ffd23f';
const GOLD = '#ffb700';
const GREEN = '#4fc264';
const DARKGREEN = '#2e9148';
const LIME = '#a7e35a';
const BLUE = '#4aa8f0';
const DARKBLUE = '#2f62b8';
const SKY = '#bfe6ff';
const PINK = '#ff8fc3';
const PURPLE = '#9b7bf0';
const BROWN = '#9a6436';
const DARKBROWN = '#6b4224';
const TAN = '#d9a86c';
const CREAM = '#fff0d2';
const GREY = '#aab4c3';
const DARKGREY = '#69748a';
const LIGHT = '#ffe57a';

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
const wheel = (x: number, z: number, r: number): Box[] => [box(x, 0, z, r, r, 1.2, INK), box(x, r * 0.3, z, r * 0.4, r * 0.4, 1.5, GREY)];
/** Windows that light up at night. */
const windows = (xs: number[], y: number, z: number, w = 1.6, h = 1.6): Box[] => xs.map((x) => box(x, y, z, w, h, 0.4, LIGHT, 1));

const bird = (body: string, wing: string, belly = CREAM): Box[] => [
  ...pair(1.1, 0, 0.5, 0.6, 2, 0.6, ORANGE),
  box(0, 1.6, 0, 5, 4, 5.4, body),
  box(0, 1.8, 2.8, 3.4, 2.4, 0.4, belly),
  box(0, 5.2, 1, 3.8, 3.4, 3.8, body),
  ...eyes(0, 6.8, 3, 1),
  box(0, 5.8, 3.6, 1.4, 1, 1.6, ORANGE),
  ...pair(3, 2.4, -0.2, 1.2, 2.6, 3.8, wing),
  box(0, 3.4, -3.4, 2.6, 1.2, 2, wing),
];

export const MODELS: Record<string, Model> = {
  /* ---------- flyers ---------- */
  bird: { kind: 'flyer', emoji: '🐦', yaw: 0.4, boxes: bird(BLUE, DARKBLUE) },
  blackbird: { kind: 'flyer', emoji: '🐦‍⬛', yaw: 0.4, boxes: bird('#39415a', INK, '#56607c') },
  owl: {
    kind: 'flyer',
    emoji: '🦉',
    boxes: [
      ...pair(1.3, 0, 1, 1.3, 1, 1.6, ORANGE),
      box(0, 1, 0, 6, 7.6, 5, BROWN),
      box(0, 1.2, 2.6, 4, 3.6, 0.4, TAN),
      ...pair(1.5, 5.4, 2.7, 2.6, 2.6, 0.4, CREAM),
      ...pair(1.5, 6, 3, 1.3, 1.4, 0.4, INK),
      box(0, 4.8, 3.2, 1, 1.2, 0.8, ORANGE),
      ...pair(2.3, 8.6, 0, 1.4, 1.6, 2, DARKBROWN),
      ...pair(3.5, 2, 0, 1, 4.6, 3.6, DARKBROWN),
    ],
  },
  butterfly: {
    kind: 'flyer',
    emoji: '🦋',
    boxes: [
      box(0, 3, 0, 1.3, 6, 1.3, INK),
      box(0, 8.6, 0.2, 2, 2, 2, INK),
      ...eyes(0, 9.4, 1.3, 0.6, 0.7),
      ...pair(0.9, 10.4, 0, 0.3, 2, 0.3, INK),
      ...pair(1.2, 12.2, 0, 0.8, 0.8, 0.8, PINK),
      ...pair(2.9, 6, -0.2, 4.6, 4.4, 0.8, ORANGE),
      ...pair(2.4, 2.4, -0.2, 3.4, 3.4, 0.8, PINK),
      ...pair(3.1, 7.3, 0.3, 1.8, 1.8, 0.3, YELLOW),
      ...pair(2.4, 3.3, 0.3, 1.2, 1.2, 0.3, WHITE),
    ],
  },
  wasp: {
    kind: 'flyer',
    emoji: '🐝',
    yaw: 0.9,
    boxes: [
      box(0, 3, -2.6, 3.8, 3.4, 1.4, YELLOW),
      box(0, 3, -1.2, 3.8, 3.4, 1.4, INK),
      box(0, 3, 0.2, 3.8, 3.4, 1.4, YELLOW),
      box(0, 3, 1.5, 3.4, 3, 1.2, INK),
      box(0, 2.8, 3, 3.6, 3.6, 2, YELLOW),
      ...eyes(0, 4.4, 4.1, 0.9),
      box(0, 4, -3.8, 0.8, 0.8, 1.4, INK),
      ...pair(2.6, 6.6, -0.4, 3.4, 0.5, 2.6, SKY),
      ...pair(0.9, 6.4, 3.4, 0.4, 1.8, 0.4, INK),
    ],
  },

  /* ---------- animals ---------- */
  swan: {
    kind: 'animal',
    emoji: '🦢',
    yaw: -0.7,
    boxes: [
      box(0, 0, 0, 9, 0.8, 7, BLUE),
      box(-1, 0.8, 0, 6, 2.8, 4.6, WHITE),
      box(-3.8, 2.6, 0, 1.6, 2.6, 2.4, WHITE),
      box(-1.2, 1.6, 2.4, 4, 1.8, 0.8, '#e8eefb'),
      box(2.2, 2.6, 0, 1.6, 6, 1.8, WHITE),
      box(2.8, 7.8, 0, 3, 2.2, 2.2, WHITE),
      box(4.6, 7.8, 0, 1.4, 1, 1.4, ORANGE),
      box(3.2, 8.8, 1.2, 0.7, 0.7, 0.3, INK),
      box(3.9, 8.4, 0, 0.5, 1, 2.3, INK),
    ],
  },
  cow: {
    kind: 'animal',
    emoji: '🐄',
    yaw: 0.6,
    boxes: [
      ...legs(1.8, 2.4, 2.4, WHITE, 1.4),
      box(0, 2.4, -0.4, 5.6, 4, 7, WHITE),
      box(-2.9, 3.4, -1.6, 0.3, 2.4, 2.6, INK),
      box(2.9, 2.8, 0, 0.3, 2.2, 2.2, INK),
      box(0.6, 6.5, -2, 2.6, 0.3, 2.4, INK),
      box(0, 5, 3.4, 4.2, 4, 3, WHITE),
      box(0, 5, 5.2, 4.4, 1.8, 0.8, PINK),
      ...pair(0.9, 5.6, 5.7, 0.6, 0.6, 0.3, DARKBROWN),
      ...eyes(0, 7.3, 5, 1.1),
      ...pair(2.7, 7.6, 3.2, 1.4, 1, 1, INK),
      ...pair(1.3, 9, 3.2, 0.8, 1.4, 0.8, TAN),
      box(0, 1.6, -0.8, 2.2, 1, 2.2, PINK),
      box(0, 2.6, -4.2, 0.6, 3.4, 0.6, INK),
    ],
  },
  horse: {
    kind: 'animal',
    emoji: '🐴',
    yaw: -0.8,
    boxes: [
      ...[-2.8, 2.2].flatMap((x) => [box(x, 0, -1.4, 1.2, 3.4, 1.2, DARKBROWN), box(x, 0, 1.4, 1.2, 3.4, 1.2, DARKBROWN)]),
      box(-0.4, 3.4, 0, 7, 3.4, 4, BROWN),
      box(2.6, 5.4, 0, 2.2, 4.4, 2.6, BROWN),
      box(3.8, 8.4, 0, 3.8, 2.4, 2.8, BROWN),
      box(5.4, 8.4, 0, 1, 1.6, 2.6, TAN),
      box(4, 9.6, 1.5, 0.8, 0.8, 0.3, INK),
      box(2.8, 10.8, -0.8, 0.8, 1.6, 0.8, BROWN),
      box(2.8, 10.8, 0.8, 0.8, 1.6, 0.8, BROWN),
      box(1.4, 6.4, 0, 1, 5, 1.2, INK),
      box(-4.4, 3, 0, 1, 3.6, 1.6, INK),
    ],
  },
  donkey: {
    kind: 'animal',
    emoji: '🫏',
    yaw: 0.6,
    boxes: [
      ...legs(1.6, 2.2, 2.6, DARKGREY, 1.3),
      box(0, 2.6, -0.4, 4.8, 3.6, 6.6, GREY),
      box(0, 5, 3.2, 4, 3.8, 3, GREY),
      box(0, 4.8, 4.9, 3, 2, 1, CREAM),
      ...pair(0.7, 5.6, 5.5, 0.5, 0.5, 0.3, INK),
      ...eyes(0, 7.1, 4.8, 1),
      ...pair(1.4, 8.8, 2.8, 1.2, 4.2, 0.9, GREY),
      ...pair(1.4, 9.4, 3.3, 0.6, 3, 0.2, PINK),
      box(0, 6.2, -0.4, 1, 0.8, 5, INK),
      box(0, 2.4, -4, 0.6, 3.6, 0.6, DARKGREY),
      box(0, 1.6, -4, 1.2, 1.2, 1.2, INK),
    ],
  },
  snake: {
    kind: 'animal',
    emoji: '🐍',
    boxes: [
      box(0, 0, 0, 8.6, 1.8, 6.6, GREEN),
      box(0, 0.2, 0, 5, 1.9, 3.2, DARKGREEN),
      box(0, 1.8, -0.4, 6.4, 1.8, 4.8, LIME),
      box(0, 3.4, -0.8, 4.4, 1.6, 3.4, GREEN),
      box(0, 4.6, 0.2, 2, 3.4, 2, GREEN),
      box(0, 7.6, 1.2, 3.8, 2.8, 3.6, GREEN),
      ...eyes(0, 9, 3.1, 1),
      box(0, 7.8, 3.9, 0.7, 0.4, 2, RED),
      ...pair(0.7, 7.8, 5.1, 0.5, 0.4, 0.8, RED),
    ],
  },
  mouse: {
    kind: 'animal',
    emoji: '🐁',
    yaw: 0.5,
    boxes: [
      ...legs(1.4, 1.4, 0.8, PINK, 1),
      box(0, 0.8, -0.4, 4.4, 3.4, 4.8, GREY),
      box(0, 2, 2.6, 3.8, 3.4, 2.4, GREY),
      ...pair(2.2, 4.8, 2.2, 2.6, 2.6, 0.8, GREY),
      ...pair(2.2, 5.3, 2.7, 1.6, 1.6, 0.3, PINK),
      ...eyes(0, 4, 3.9, 0.9, 0.9),
      box(0, 2.6, 4.2, 1, 0.9, 0.8, PINK),
      ...pair(1.9, 2.8, 4, 2, 0.2, 0.2, INK),
      box(0, 1.4, -4, 0.5, 0.5, 2.6, PINK),
      box(0, 1.9, -5.2, 0.5, 1.8, 0.5, PINK),
    ],
  },
  turtle: {
    kind: 'animal',
    emoji: '🐢',
    yaw: 0.8,
    boxes: [
      ...legs(3, 2.2, 1.6, LIME, 1.8),
      box(0, 1.2, 0, 7, 1.2, 6.6, TAN),
      box(0, 2.4, 0, 6.4, 2, 6, DARKGREEN),
      box(0, 4.4, 0, 4.6, 1.4, 4.4, GREEN),
      box(0, 5.8, 0, 2.2, 0.5, 2.2, LIME),
      box(0, 2, 4.4, 3, 2.8, 2.6, LIME),
      ...eyes(0, 3.4, 5.8, 0.8, 0.8),
      box(0, 1.4, -3.8, 1, 0.8, 1.4, LIME),
    ],
  },
  monkey: {
    kind: 'animal',
    emoji: '🐵',
    boxes: [
      ...pair(1.4, 0, 0.6, 1.6, 2, 2.2, DARKBROWN),
      box(0, 2, 0, 4.4, 3.8, 3.2, BROWN),
      box(0, 2.4, 1.7, 2.6, 2.6, 0.4, TAN),
      ...pair(2.9, 2.4, 0.4, 1.2, 3.6, 1.2, BROWN),
      box(0, 5.8, 0.2, 5.6, 4.6, 4, BROWN),
      box(0, 6, 2.3, 4, 3.4, 0.4, TAN),
      ...eyes(0, 7.8, 2.6, 1),
      box(0, 6.4, 2.7, 2.2, 0.5, 0.3, DARKBROWN),
      ...pair(3.5, 7, 0.2, 1.6, 2.4, 1, TAN),
      box(0, 2.4, -2.4, 0.8, 0.8, 2, BROWN),
      box(0, 2.4, -3.6, 0.8, 4.6, 0.8, BROWN),
      box(0.9, 6.2, -3.6, 1.8, 0.8, 0.8, BROWN),
    ],
  },
  dog: {
    kind: 'animal',
    emoji: '🐶',
    yaw: 0.6,
    boxes: [
      ...legs(1.5, 1.8, 2, TAN),
      box(0, 2, -0.4, 4.4, 3, 5.6, TAN),
      box(0, 4, 2.6, 4.4, 4, 3.2, TAN),
      box(0, 4, 4.5, 2.6, 1.8, 1, CREAM),
      box(0, 5.2, 5.1, 1.1, 0.8, 0.4, INK),
      ...eyes(0, 6.3, 4.3, 1.1),
      ...pair(2.7, 4.8, 2.4, 1.1, 3.4, 2, DARKBROWN),
      box(0, 4, -3.4, 0.9, 2.8, 0.9, DARKBROWN),
    ],
  },
  worm: {
    kind: 'animal',
    emoji: '🪱',
    boxes: [
      box(-3.4, 0, -1, 2.4, 2.2, 2.4, PINK),
      box(-1.6, 0, 0.2, 2.4, 2.8, 2.4, '#ff7fb0'),
      box(0.4, 0, -0.4, 2.4, 3.6, 2.4, PINK),
      box(2.2, 0, 0.6, 2.4, 3, 2.4, '#ff7fb0'),
      box(2.8, 2.6, 1, 3.4, 3.6, 3.4, PINK),
      ...eyes(2.8, 4.6, 2.9, 0.8),
      box(2.8, 3.4, 2.8, 1.4, 0.4, 0.2, DARKRED),
    ],
  },
  bookworm: {
    kind: 'animal',
    emoji: '🐛',
    boxes: [
      box(0, 0, 0, 8.6, 1.6, 6.4, RED),
      box(0, 1.6, 0, 8, 1.2, 6, CREAM),
      box(-2.2, 2.8, -0.4, 2.6, 2.4, 2.6, LIME),
      box(0, 2.8, 0, 2.6, 3, 2.6, GREEN),
      box(2, 4.4, 0.6, 3.6, 3.6, 3.4, LIME),
      ...eyes(2, 6.4, 2.5, 0.9),
      ...pair(1.2, 6.6, 2.8, 2.2, 0.4, 0.2, INK).map((b): Box => [b[0] + 2, b[1], b[2], b[3], b[4], b[5], b[6]]),
      ...pair(1, 8, 0.4, 0.4, 1.4, 0.4, INK).map((b): Box => [b[0] + 2, b[1], b[2], b[3], b[4], b[5], b[6]]),
    ],
  },
  goldfish: {
    kind: 'animal',
    emoji: '🐠',
    yaw: 0.3,
    boxes: [
      box(0, 0, 0, 9, 1.4, 6.6, BLUE),
      box(0.8, 2.4, 0, 5.4, 4.4, 3, ORANGE),
      box(3.8, 3.2, 0, 1, 2.6, 2.4, ORANGE),
      box(-2.6, 3.4, 0, 1.6, 2.4, 1, GOLD),
      box(-3.9, 2.4, 0, 1.4, 4.4, 1, GOLD),
      box(0.4, 6.8, 0, 2.6, 1.4, 1, GOLD),
      box(0.4, 1.6, 0, 1.6, 1, 1, GOLD),
      ...eyes(2.4, 4.8, 1.6, 0.1, 1.3),
      box(4.4, 3.8, 0.8, 0.3, 0.5, 1, DARKRED),
      box(-3, 8, 0, 1, 1, 1, SKY),
      box(-1.8, 9.6, 0, 0.7, 0.7, 0.7, SKY),
    ],
  },
  mermaid: {
    kind: 'animal',
    emoji: '🧜',
    boxes: [
      box(0, 0, 0, 7.6, 1.2, 6.2, GREY),
      box(1.4, 1.2, 1, 5, 1.6, 2.2, '#2ec4b6'),
      box(3.6, 2.4, 1, 1.4, 2.6, 3.6, '#57e0d2'),
      box(-0.6, 1.2, 0.4, 3, 3, 2.8, '#2ec4b6'),
      box(-0.6, 4.2, 0, 3, 3.2, 2.2, '#f4c7a1'),
      ...pair(0.8, 5.6, 1.2, 1.2, 1, 0.4, PURPLE).map((b): Box => [b[0] - 0.6, b[1], b[2], b[3], b[4], b[5], b[6]]),
      box(-0.6, 7.4, 0, 3.6, 3.2, 3, '#f4c7a1'),
      ...eyes(-0.6, 8.6, 1.6, 0.8, 0.8),
      box(-0.6, 10.4, -0.2, 4.2, 1.4, 3.6, ORANGE),
      box(-0.6, 5, -1.7, 4.2, 6, 0.8, ORANGE),
    ],
  },

  /* ---------- places ---------- */
  house: {
    kind: 'still',
    emoji: '🏠',
    yaw: 0.35,
    boxes: [
      box(0, 0, 0, 7.6, 5.4, 6.6, CREAM),
      box(0, 5.4, 0, 9.2, 1.6, 8, RED),
      box(0, 7, 0, 6.6, 1.6, 8, RED),
      box(0, 8.6, 0, 4, 1.6, 8, RED),
      box(0, 10.2, 0, 1.6, 1.2, 8, DARKRED),
      box(2.4, 8, -1.4, 1.4, 4, 1.4, DARKBROWN),
      box(-1.6, 0, 3.4, 2.2, 3.6, 0.4, BROWN),
      box(-1, 1.6, 3.7, 0.4, 0.4, 0.2, GOLD),
      ...windows([1.8], 2, 3.4, 2.2, 2),
    ],
  },
  church: {
    kind: 'still',
    emoji: '⛪',
    yaw: 0.35,
    boxes: [
      box(1.4, 0, 0, 5.6, 4.6, 6.4, CREAM),
      box(1.4, 4.6, 0, 6, 1.4, 7, DARKGREY),
      box(1.4, 6, 0, 3.6, 1.4, 7, DARKGREY),
      box(-2.8, 0, 1.2, 3.4, 9, 3.6, CREAM),
      box(-2.8, 9, 1.2, 4, 1.4, 4.2, DARKBLUE),
      box(-2.8, 10.4, 1.2, 2.4, 1.6, 2.6, DARKBLUE),
      box(-2.8, 12, 1.2, 0.5, 2.6, 0.5, GOLD),
      box(-2.8, 13.2, 1.2, 1.8, 0.5, 0.5, GOLD),
      box(-2.8, 0, 3.1, 1.8, 3, 0.4, BROWN),
      box(-2.8, 6, 3.1, 1.4, 1.8, 0.4, LIGHT, 1),
      ...windows([0.4, 2.8], 1.6, 3.3, 1.2, 2.2),
    ],
  },
  school: {
    kind: 'still',
    emoji: '🏫',
    yaw: 0.25,
    boxes: [
      box(0, 0, 0, 9.4, 5.6, 5.6, '#e4785c'),
      box(0, 5.6, 0, 9.8, 0.9, 6, DARKBROWN),
      box(0, 6.5, 0.6, 3.6, 2.8, 3.6, '#e4785c'),
      box(0, 9.3, 0.6, 4.2, 1, 4.2, DARKBROWN),
      box(0, 7, 2.5, 2, 2, 0.3, WHITE),
      box(0, 7.8, 2.8, 0.3, 1, 0.2, INK),
      box(0.4, 7.8, 2.8, 0.9, 0.3, 0.2, INK),
      box(0, 0, 2.9, 2.4, 3.4, 0.4, DARKBLUE),
      ...windows([-3.2, 3.2], 2.6, 2.9, 1.8, 1.8),
      box(0, 10.3, 0.6, 0.4, 3, 0.4, GREY),
      box(1.1, 12, 0.6, 1.8, 1.2, 0.2, YELLOW),
    ],
  },
  lighthouse: {
    kind: 'still',
    emoji: '🗼',
    boxes: [
      box(0, 0, 0, 8, 1.4, 8, GREY),
      box(0, 1.4, 0, 5, 2.4, 5, RED),
      box(0, 3.8, 0, 4.4, 2.4, 4.4, WHITE),
      box(0, 6.2, 0, 3.8, 2.4, 3.8, RED),
      box(0, 8.6, 0, 3.2, 2.4, 3.2, WHITE),
      box(0, 11, 0, 4.6, 0.6, 4.6, INK),
      box(0, 11.6, 0, 2.6, 2.4, 2.6, LIGHT, 1),
      box(0, 14, 0, 3.6, 1, 3.6, RED),
      box(0, 15, 0, 1.4, 0.8, 1.4, RED),
      box(0, 1.4, 2.6, 1.4, 1.8, 0.3, DARKBROWN),
    ],
  },
  station: {
    kind: 'still',
    emoji: '🚉',
    boxes: [
      box(0, 0, 1.4, 9.6, 1.2, 5, GREY),
      box(0, 1.2, -0.4, 7.4, 4.4, 2.6, '#e8c07a'),
      ...pair(4, 1.2, 3, 0.6, 5, 0.6, DARKGREEN),
      box(0, 6.2, 1, 9.8, 1, 6, DARKGREEN),
      box(0, 7.2, 1, 7, 0.8, 4, GREEN),
      box(0, 4.4, 4, 3.6, 1.8, 0.4, WHITE),
      box(0, 5, 4.3, 2.4, 0.5, 0.2, RED),
      ...windows([-2.2, 2.2], 2.8, 1, 1.6, 1.8),
      box(0, 1.2, 1, 1.6, 3, 0.3, DARKBROWN),
      box(0, 0, 4.7, 9.6, 1.3, 0.6, YELLOW),
    ],
  },
  farm: {
    kind: 'still',
    emoji: '🚜',
    yaw: 0.3,
    boxes: [
      box(-1.2, 0, -0.4, 6.4, 5, 6, RED),
      box(-1.2, 5, -0.4, 7, 1.4, 6.6, DARKGREY),
      box(-1.2, 6.4, -0.4, 5, 1.4, 6.6, DARKGREY),
      box(-1.2, 7.8, -0.4, 2.4, 1, 6.6, DARKGREY),
      box(-1.2, 0, 2.7, 3, 3.4, 0.3, WHITE),
      box(-1.2, 0, 2.9, 2.2, 3, 0.2, DARKRED),
      box(-1.2, 4.8, 2.7, 1.6, 1.4, 0.3, LIGHT, 1),
      box(3.4, 0, -0.6, 2.8, 7.4, 2.8, GREY),
      box(3.4, 7.4, -0.6, 3.2, 1.2, 3.2, BLUE),
      box(2.8, 0, 3.2, 2.8, 1.8, 2, YELLOW),
    ],
  },
  igloo: {
    kind: 'still',
    emoji: '🧊',
    boxes: [
      box(0, 0, -0.4, 9, 2.4, 7.6, WHITE),
      box(0, 2.4, -0.4, 7.8, 2, 6.4, '#e6f4ff'),
      box(0, 4.4, -0.4, 6, 1.8, 4.8, WHITE),
      box(0, 6.2, -0.4, 3.4, 1.2, 2.8, '#e6f4ff'),
      box(0, 0, 3.8, 4.2, 3.8, 2.6, '#d3ebff'),
      box(0, 0, 5.2, 2.2, 2.8, 0.3, DARKBLUE),
      box(0, 2.3, 3.5, 8, 0.2, 0.2, SKY),
    ],
  },
  mansion: {
    kind: 'still',
    emoji: '🏰',
    boxes: [
      box(0, 0, -0.4, 5.6, 7, 5, PURPLE),
      ...pair(3.8, 0, 0.4, 2.4, 8.4, 3.4, '#b49bf7'),
      ...pair(3.8, 8.4, 0.4, 3, 1.2, 4, DARKBLUE),
      ...pair(3.8, 9.6, 0.4, 1.6, 1.2, 2.4, DARKBLUE),
      box(0, 7, -0.4, 6, 1.2, 5.6, DARKBLUE),
      box(0, 8.2, -0.4, 3.6, 1.2, 4, DARKBLUE),
      box(0, 0, 2.2, 2.2, 3.4, 0.4, BROWN),
      ...windows([-1.6, 1.6], 4.4, 2.2, 1.4, 1.8),
      ...windows([-3.8, 3.8], 5.4, 2.2, 1.2, 1.6),
      ...windows([-3.8, 3.8], 2, 2.2, 1.2, 1.6),
    ],
  },
  gate: {
    kind: 'still',
    emoji: '🚪',
    boxes: [
      ...pair(4, 0, 0, 1.8, 7.4, 1.8, GREY),
      ...pair(4, 7.4, 0, 2.2, 0.8, 2.2, DARKGREY),
      ...pair(4, 8.2, 0, 1.2, 1.2, 1.2, GOLD),
      ...[-2.4, -0.8, 0.8, 2.4].map((x) => box(x, 0.6, 0, 0.7, 5.6, 0.6, DARKBROWN)),
      box(0, 1.6, 0, 6.2, 0.8, 0.8, BROWN),
      box(0, 4.6, 0, 6.2, 0.8, 0.8, BROWN),
      box(1.8, 3, 0.6, 0.8, 0.8, 0.4, GOLD),
    ],
  },
  wall: {
    kind: 'still',
    emoji: '🧱',
    boxes: [0, 1, 2, 3].flatMap((row) =>
      (row % 2 ? [-3.6, -1.2, 2.2] : [-2.4, 0.8, 3.6]).map((x, i) =>
        box(row % 2 && i === 2 ? 2.4 : x, row * 1.8, 0, row % 2 ? (i === 2 ? 4.2 : 2.2) : i === 2 ? 2 : 3, 1.6, 2.6, (row + i) % 2 ? '#e4785c' : '#cf5f47'),
      ),
    ),
  },

  /* ---------- vehicles ---------- */
  car: {
    kind: 'vehicle',
    emoji: '🚗',
    yaw: 0.45,
    boxes: [
      box(0, 1.2, 0, 9, 2.6, 5, RED),
      box(-0.6, 3.8, 0, 5, 2.6, 4.6, RED),
      box(-1.8, 4.2, 0, 1.8, 1.8, 4.9, SKY),
      box(0.6, 4.2, 0, 1.8, 1.8, 4.9, SKY),
      box(4.6, 2.2, 1.4, 0.3, 1, 1, LIGHT, 1),
      box(4.6, 2.2, -1.4, 0.3, 1, 1, LIGHT, 1),
      ...wheel(-2.8, 2.6, 2.4),
      ...wheel(2.8, 2.6, 2.4),
      ...wheel(-2.8, -2.6, 2.4),
      ...wheel(2.8, -2.6, 2.4),
    ],
  },
  bike: {
    kind: 'vehicle',
    emoji: '🚲',
    yaw: 0.15,
    boxes: [
      ...[-3, 3].flatMap((x) => [
        box(x, 0, 0, 2.6, 0.8, 1, INK),
        box(x, 3.6, 0, 2.6, 0.8, 1, INK),
        box(x - 1.6, 0.8, 0, 0.8, 2.8, 1, INK),
        box(x + 1.6, 0.8, 0, 0.8, 2.8, 1, INK),
        box(x, 1.8, 0, 0.8, 0.8, 1.2, GREY),
      ]),
      box(0, 2, 0, 6, 0.7, 0.7, BLUE),
      box(-1.2, 2.4, 0, 0.7, 3.4, 0.7, BLUE),
      box(0.4, 4.4, 0, 3.6, 0.7, 0.7, BLUE),
      box(2.4, 2.4, 0, 0.7, 4.2, 0.7, BLUE),
      box(-1.4, 5.8, 0, 2.2, 0.8, 1.2, INK),
      box(2.6, 6.6, 0, 0.8, 0.8, 3.2, RED),
    ],
  },
  rocket: {
    kind: 'vehicle',
    emoji: '🚀',
    boxes: [
      box(0, 0, 0, 2.2, 1, 2.2, ORANGE, 1),
      box(0, 1, 0, 3, 1.2, 3, DARKGREY),
      box(0, 2.2, 0, 4.2, 7.2, 4.2, WHITE),
      box(0, 9.4, 0, 3.4, 1.6, 3.4, RED),
      box(0, 11, 0, 2.2, 1.4, 2.2, RED),
      box(0, 12.4, 0, 1, 1.2, 1, RED),
      box(0, 6, 2.2, 2.4, 2.4, 0.4, DARKBLUE),
      box(0, 6.4, 2.5, 1.6, 1.6, 0.2, SKY),
      ...pair(3, 1.2, 0, 1.8, 4, 1, RED),
      box(0, 1.2, 2.6, 1, 3.2, 1.2, RED),
    ],
  },
  train: {
    kind: 'vehicle',
    emoji: '🚂',
    yaw: 0.45,
    boxes: [
      box(0, 1.4, 0, 9.4, 1, 4.6, INK),
      box(1.2, 2.4, 0, 5.4, 3.4, 3.8, GREEN),
      box(-2.8, 2.4, 0, 3.4, 5.4, 4.4, RED),
      box(-2.8, 7.8, 0, 4, 0.8, 5, YELLOW),
      box(-2.8, 5.2, 2.3, 2, 1.8, 0.3, SKY),
      box(3, 5.8, 0, 1.4, 2.2, 1.4, INK),
      box(3, 8, 0, 2, 0.8, 2, INK),
      box(4.1, 3.2, 0, 0.4, 1.6, 1.6, LIGHT, 1),
      box(3, 9.6, 0, 1.6, 1.4, 1.6, WHITE),
      ...[-2.8, 0.4, 3.2].flatMap((x) => [...wheel(x, 2.4, 2.2), ...wheel(x, -2.4, 2.2)]),
    ],
  },
  boat: {
    kind: 'vehicle',
    emoji: '🚢',
    yaw: 0.35,
    boxes: [
      box(0, 0, 0, 9.8, 0.8, 7, BLUE),
      box(0, 0.8, 0, 7, 1.2, 3.6, DARKRED),
      box(0, 2, 0, 9, 1.4, 4.4, RED),
      box(-1.4, 3.4, 0, 3.6, 2.6, 3, WHITE),
      box(-1.4, 6, 0, 1.4, 1.8, 1.4, INK),
      ...windows([-2.3, -0.6], 4, 1.6, 1, 1),
      box(2.4, 3.4, 0, 1.4, 2, 1.4, DARKBLUE),
      box(2.4, 5.4, 0, 1.5, 1.5, 1.5, '#f4c7a1'),
      box(2.4, 6.9, 0, 1.8, 0.6, 1.8, WHITE),
      ...eyes(2.4, 5.9, 0.8, 0.35, 0.3),
    ],
  },

  /* ---------- plants and weather ---------- */
  cloud: {
    kind: 'flyer',
    emoji: '☁️',
    boxes: [
      box(0, 7, 0, 8.6, 2.8, 4.6, WHITE),
      box(-1.6, 9.6, 0, 3.8, 2.2, 3.8, WHITE),
      box(1.8, 9.4, 0, 3.2, 1.8, 3.4, '#eef6ff'),
      box(0, 6.4, 0, 6, 0.8, 3.4, '#dcecfb'),
      box(4.4, 7.6, 0, 1.2, 1.8, 3, '#eef6ff'),
      box(-4.4, 7.6, 0, 1.2, 1.8, 3, '#eef6ff'),
      ...eyes(0, 8.4, 2.4, 1.2),
      box(0, 7.4, 2.4, 1.4, 0.4, 0.2, PINK),
    ],
  },
  storm: {
    kind: 'flyer',
    emoji: '🌩️',
    boxes: [
      box(0, 8, 0, 8.6, 2.8, 4.6, DARKGREY),
      box(-1.4, 10.6, 0, 4, 2, 3.8, DARKGREY),
      box(2, 10.4, 0, 2.8, 1.6, 3.4, GREY),
      ...eyes(0, 9.4, 2.4, 1.2),
      box(0.6, 6, 0, 1.6, 2.2, 1, YELLOW, 1),
      box(-0.4, 4.6, 0, 2, 1.6, 1, YELLOW, 1),
      box(-1, 2.6, 0, 1.2, 2.2, 1, YELLOW, 1),
      ...[-3, 3].map((x) => box(x, 4.4, 0, 0.6, 1.6, 0.6, BLUE)),
      box(2.4, 2, 1, 0.6, 1.6, 0.6, BLUE),
      box(-2.8, 1.2, -1, 0.6, 1.6, 0.6, BLUE),
    ],
  },
  flower: {
    kind: 'plant',
    emoji: '🌼',
    boxes: [
      box(0, 0, 0, 5, 1, 5, BROWN),
      box(0, 1, 0, 1, 6, 1, DARKGREEN),
      ...pair(1.6, 3, 0, 2.6, 0.8, 1.6, GREEN),
      box(0, 7, 0, 3, 3, 1.6, YELLOW),
      box(0, 10, 0, 2.6, 2.6, 1.4, PINK),
      box(0, 4.4, 0, 2.6, 2.6, 1.4, PINK),
      ...pair(2.8, 7.2, 0, 2.6, 2.6, 1.4, PINK),
      ...eyes(0, 8.4, 0.9, 0.7, 0.7),
      box(0, 7.6, 0.9, 1.4, 0.4, 0.2, DARKRED),
    ],
  },
  fern: {
    kind: 'plant',
    emoji: '🌿',
    boxes: [
      box(0, 0, 0, 3.6, 2.4, 3.6, '#d9774a'),
      box(0, 2.4, 0, 4.2, 0.6, 4.2, '#c4623a'),
      box(0, 3, 0, 0.8, 7, 0.8, DARKGREEN),
      ...[3.6, 5.2, 6.8, 8.4].flatMap((y, i) => [
        ...pair(2.6 - i * 0.45, y, 0, 4.2 - i * 0.8, 0.8, 1.6, i % 2 ? LIME : GREEN),
        box(0, y + 0.6, (i % 2 ? 1 : -1) * 1.6, 1.4, 0.7, 2.6 - i * 0.4, GREEN),
      ]),
      box(0, 9.8, 0, 1.4, 1.4, 1.4, LIME),
    ],
  },
  corn: {
    kind: 'plant',
    emoji: '🌽',
    boxes: [
      box(0, 0, 0, 6, 0.8, 6, BROWN),
      box(0, 0.8, 0, 3.4, 8, 3.4, YELLOW),
      box(0, 8.8, 0, 2.4, 1.4, 2.4, YELLOW),
      ...[2, 4, 6, 8].map((y) => box(0, y, 1.75, 3.2, 0.3, 0.2, GOLD)),
      box(0, 2, 1.8, 0.3, 7, 0.2, GOLD),
      ...pair(2.2, 0.8, 0.4, 1.2, 5.4, 2.6, GREEN),
      box(0, 0.8, -1.9, 3.6, 6, 0.8, DARKGREEN),
      ...eyes(0, 6.4, 1.9, 0.8, 0.9),
    ],
  },
  garden: {
    kind: 'plant',
    emoji: '🌻',
    boxes: [
      box(0, 0, 0, 9.4, 1.4, 8, BROWN),
      ...pair(4.6, 0, 0, 0.6, 2.2, 8.4, TAN),
      box(0, 0, 4.1, 9.4, 2.2, 0.6, TAN),
      ...(
        [
          [-3, -2, 5, RED],
          [0, -2.4, 6.4, YELLOW],
          [3, -1.8, 4.6, PINK],
          [-1.6, 1.4, 3.6, PURPLE],
          [2, 1.6, 3.2, ORANGE],
        ] as const
      ).flatMap(([x, z, h, c]) => [box(x, 1.4, z, 0.6, h - 1.4, 0.6, DARKGREEN), box(x, h, z, 2.2, 1.6, 2.2, c), box(x, h + 1.6, z, 0.9, 0.5, 0.9, CREAM)]),
    ],
  },
  field: {
    kind: 'plant',
    emoji: '🌾',
    boxes: [
      box(0, 0, 0, 9.4, 0.8, 9.4, TAN),
      ...[-3.2, 0, 3.2].flatMap((z, r) =>
        [-3.4, -1.1, 1.1, 3.4].flatMap((x, i) => [
          box(x, 0.8, z, 0.5, 3 + ((i + r) % 2), 0.5, GOLD),
          box(x, 3.8 + ((i + r) % 2), z, 1.2, 2, 1.2, YELLOW),
        ]),
      ),
    ],
  },

  /* ---------- food ---------- */
  cake: {
    kind: 'still',
    emoji: '🎂',
    boxes: [
      box(0, 0, 0, 9, 0.6, 9, GREY),
      box(0, 0.6, 0, 7.6, 3, 7.6, TAN),
      box(0, 3.6, 0, 8, 1, 8, PINK),
      ...[-2.8, 0, 2.8].map((x) => box(x, 2.4, 3.9, 1.2, 1.2, 0.3, PINK)),
      box(0, 4.6, 0, 5, 2.2, 5, CREAM),
      box(0, 6.8, 0, 5.4, 0.8, 5.4, PINK),
      ...pair(1.4, 7.6, 0, 0.6, 2.2, 0.6, BLUE),
      box(0, 7.6, 1, 0.6, 2.2, 0.6, YELLOW),
      ...pair(1.4, 9.8, 0, 0.8, 1, 0.8, ORANGE),
      box(0, 9.8, 1, 0.8, 1, 0.8, ORANGE, 1),
    ],
  },
  bread: {
    kind: 'still',
    emoji: '🍞',
    yaw: 0.5,
    boxes: [
      box(0, 0, 0, 8.4, 0.6, 6, DARKBROWN),
      box(-0.8, 0.6, 0, 6.2, 3.4, 4.6, TAN),
      box(-0.8, 4, 0, 6.6, 1.8, 5, '#c98a46'),
      ...[-2.6, -0.8, 1].map((x) => box(x, 5.8, 0, 0.7, 0.3, 3.6, CREAM)),
      box(3.4, 0.6, 0.4, 1, 3.6, 4.4, CREAM),
      box(3.4, 4.2, 0.4, 1.1, 0.9, 4.8, '#c98a46'),
      ...eyes(-0.8, 2.6, 2.5, 1.1),
      box(-0.8, 1.6, 2.4, 1.4, 0.4, 0.2, DARKRED),
    ],
  },
  popcorn: {
    kind: 'still',
    emoji: '🍿',
    boxes: [
      ...[-2.1, -0.7, 0.7, 2.1].flatMap((x, i) => [box(x, 0, 0, 1.4, 6, 5.6, i % 2 ? WHITE : RED)]),
      ...(
        [
          [-2, 6, 1.4],
          [0, 6.4, 1],
          [2, 6, 1.6],
          [-1.2, 6, -1.4],
          [1.4, 6.2, -1.2],
          [-0.8, 7.8, 0],
          [1.2, 7.6, 0.4],
          [0.2, 9.2, -0.2],
        ] as const
      ).map(([x, y, z], i) => box(x, y, z, 2.2, 2, 2.2, i % 2 ? CREAM : '#fff8c9')),
      ...eyes(0, 3, 2.9, 1.1),
    ],
  },
  strawberry: {
    kind: 'still',
    emoji: '🍓',
    boxes: [
      box(0, 0, 0, 2.2, 1.6, 2.2, RED),
      box(0, 1.6, 0, 4.6, 2, 4.6, RED),
      box(0, 3.6, 0, 6.6, 3.6, 6.2, RED),
      box(0, 7.2, 0, 5.8, 1, 5.4, RED),
      box(0, 8.2, 0, 7, 0.8, 2, GREEN),
      box(0, 8.2, 0, 2, 0.8, 6.4, GREEN),
      box(0, 9, 0, 0.8, 1.8, 0.8, DARKGREEN),
      ...eyes(0, 5.6, 3.2, 1.2),
      ...(
        [
          [-2.4, 4.4],
          [0, 4],
          [2.4, 4.6],
          [-1.2, 2.4],
          [1.2, 2.2],
        ] as const
      ).map(([x, y]) => box(x, y, y > 3 ? 3.15 : 2.35, 0.5, 0.5, 0.2, YELLOW)),
    ],
  },
  straw: {
    kind: 'still',
    emoji: '🥤',
    boxes: [
      box(0, 0, 0, 4.4, 2.6, 4.4, PINK),
      box(0, 2.6, 0, 5, 3.6, 5, PINK),
      box(0, 6.2, 0, 5.6, 0.8, 5.6, WHITE),
      box(0.6, 7, 0, 1, 3, 1, RED),
      box(0.6, 8, 0, 1.05, 0.8, 1.05, WHITE),
      box(1.2, 10, 0, 2.2, 1, 1, RED),
      box(0, 3, 2.6, 2.4, 2, 0.2, WHITE),
      ...eyes(0, 4.2, 2.6, 0.7, 0.7),
    ],
  },

  /* ---------- things ---------- */
  ball: {
    kind: 'still',
    emoji: '⚽',
    boxes: [
      box(0, 0, 0, 4, 1, 4, RED),
      box(0, 1, 0, 6, 1.2, 6, RED),
      box(0, 2.2, 0, 7, 3, 7, WHITE),
      box(0, 5.2, 0, 6, 1.2, 6, BLUE),
      box(0, 6.4, 0, 4, 1, 4, BLUE),
      ...eyes(0, 3.8, 3.6, 1.2),
      box(0, 2.8, 3.6, 2, 0.5, 0.2, DARKRED),
    ],
  },
  bell: {
    kind: 'still',
    emoji: '🔔',
    boxes: [
      box(0, 0.6, 0, 1.6, 1.4, 1.6, DARKBROWN),
      box(0, 1.8, 0, 7.6, 1.2, 7.6, GOLD),
      box(0, 3, 0, 5.8, 1.2, 5.8, YELLOW),
      box(0, 4.2, 0, 4.8, 3.6, 4.8, YELLOW),
      box(0, 7.8, 0, 3.4, 1, 3.4, GOLD),
      box(0, 8.8, 0, 1.2, 1.6, 1.2, DARKBROWN),
      ...eyes(0, 6, 2.5, 0.9),
    ],
  },
  broom: {
    kind: 'still',
    emoji: '🧹',
    boxes: [
      box(0, 0, 0, 6, 2, 2.4, YELLOW),
      box(0, 2, 0, 5, 1.6, 2.2, GOLD),
      ...[-2, -0.6, 0.8, 2.2].map((x) => box(x, 0, 1.25, 0.3, 2.8, 0.2, BROWN)),
      box(0, 3.6, 0, 3.4, 0.9, 2.4, RED),
      box(0, 4.5, 0, 1.2, 8, 1.2, BROWN),
      box(0, 12.5, 0, 1.6, 0.9, 1.6, DARKBROWN),
    ],
  },
  stool: {
    kind: 'still',
    emoji: '🪑',
    boxes: [...legs(2.4, 2.4, 4.6, BROWN), box(0, 2, 0, 5.4, 0.6, 0.6, DARKBROWN), box(0, 4.6, 0, 7, 1.2, 7, TAN), box(0, 5.8, 0, 5.4, 0.8, 5.4, RED)],
  },
  trombone: {
    kind: 'still',
    emoji: '🎺',
    yaw: 0.2,
    boxes: [
      box(0, 0, 0, 3, 0.6, 3, DARKGREY),
      box(0, 0.6, 0, 0.8, 2.6, 0.8, DARKGREY),
      box(-0.6, 3.2, 0, 7.4, 0.8, 0.8, GOLD),
      box(-0.6, 6, 0, 7.4, 0.8, 0.8, GOLD),
      box(-4.4, 3.2, 0, 0.8, 3.6, 0.8, GOLD),
      box(3, 6, 0, 1, 1, 1, GOLD),
      box(3.8, 5.3, 0, 1, 2.4, 2.4, YELLOW),
      box(4.8, 4.6, 0, 1, 3.8, 3.8, YELLOW),
      box(5.4, 5.1, 0, 0.2, 2.8, 2.8, DARKBROWN),
      box(-1.6, 4, 0, 0.6, 2, 0.6, GOLD),
    ],
  },
  mailbox: {
    kind: 'still',
    emoji: '📮',
    boxes: [
      box(0, 0, 0, 1.4, 3, 1.4, DARKGREY),
      box(0, 3, 0, 5.6, 5.4, 5, RED),
      box(0, 8.4, 0, 6.2, 0.9, 5.6, DARKRED),
      box(0, 9.3, 0, 3.6, 0.8, 3.6, DARKRED),
      box(0, 6.6, 2.55, 3.4, 0.6, 0.2, INK),
      box(0, 4.2, 2.55, 2.6, 1.8, 0.3, WHITE),
      box(0, 5.2, 2.75, 1.2, 0.3, 0.2, RED),
    ],
  },
  trophy: {
    kind: 'still',
    emoji: '🏆',
    boxes: [
      box(0, 0, 0, 5, 1.6, 4, DARKBROWN),
      box(0, 1.6, 0, 1.6, 2.4, 1.6, GOLD),
      box(0, 4, 0, 4, 1.2, 3.6, GOLD),
      box(0, 5.2, 0, 6, 4.4, 4.4, YELLOW),
      box(0, 9.6, 0, 6.6, 0.8, 5, GOLD),
      ...pair(3.9, 8, 0, 2, 0.8, 1, GOLD),
      ...pair(4.5, 6, 0, 0.8, 2, 1, GOLD),
      ...pair(3.6, 5.6, 0, 1.2, 0.8, 1, GOLD),
      ...eyes(0, 7.4, 2.3, 1.1),
      box(0, 6, 2.3, 1.8, 0.5, 0.2, DARKBROWN),
    ],
  },
  gold: {
    kind: 'still',
    emoji: '🥇',
    boxes: [
      ...[-2.6, 0, 2.6].map((x) => box(x, 0, 0.6, 2.4, 2, 4, GOLD)),
      ...[-1.3, 1.3].map((x) => box(x, 2, 0.4, 2.4, 2, 3.8, YELLOW)),
      box(0, 4, 0.2, 2.4, 2, 3.6, GOLD),
      box(-1.6, 3.8, 2.3, 0.5, 1.6, 0.2, WHITE, 1),
      box(-1.6, 4.35, 2.3, 1.6, 0.5, 0.2, WHITE, 1),
      box(2.6, 2.6, 2, 0.4, 1.2, 0.2, WHITE, 1),
      box(2.6, 3, 2, 1.2, 0.4, 0.2, WHITE, 1),
    ],
  },
  key: {
    kind: 'still',
    emoji: '🔑',
    boxes: [
      box(0, 0, 0, 4, 0.8, 3, GREY),
      box(0, 0.8, 0, 1.2, 6.4, 1, GOLD),
      box(1.4, 1.2, 0, 1.8, 1, 1, GOLD),
      box(1.2, 3, 0, 1.4, 1, 1, GOLD),
      box(0, 6.8, 0, 5.4, 1.4, 1.2, YELLOW),
      box(0, 11, 0, 5.4, 1.4, 1.2, YELLOW),
      ...pair(2, 8.2, 0, 1.4, 2.8, 1.2, YELLOW),
    ],
  },
  cube: {
    kind: 'still',
    emoji: '🧊',
    yaw: 0.5,
    boxes: [
      box(0, 0, 0, 7, 7, 7, PURPLE),
      box(0, 7, 0, 5, 0.4, 5, PINK),
      ...eyes(0, 4.2, 3.6, 1.4, 1.3),
      box(0, 2, 3.6, 2.6, 0.7, 0.2, INK),
      box(3.6, 2.4, 0, 0.3, 2.4, 2.4, YELLOW),
      box(-3.6, 2.4, 0, 0.3, 2.4, 2.4, BLUE),
    ],
  },
  bone: {
    kind: 'still',
    emoji: '🦴',
    boxes: [
      box(0, 1.2, 0, 6.6, 1.8, 1.8, CREAM),
      ...pair(3.8, 0, 0, 2.2, 2.2, 2.2, CREAM),
      ...pair(3.8, 2.2, 0, 2.2, 2.2, 2.2, WHITE),
    ],
  },
  astronaut: {
    kind: 'animal',
    emoji: '👩‍🚀',
    boxes: [
      ...pair(1.3, 0, 0.3, 1.8, 2.4, 2.2, DARKGREY),
      box(0, 2.4, 0, 4.6, 3.8, 3.2, WHITE),
      box(0, 3.4, 1.7, 2.4, 1.6, 0.4, BLUE),
      box(-0.6, 3.8, 2, 0.6, 0.6, 0.2, RED),
      ...pair(3, 2.6, 0, 1.4, 3.4, 1.6, WHITE),
      box(0, 6.2, 0, 5.6, 4.8, 4.6, WHITE),
      box(0, 6.8, 2.4, 4.4, 3.4, 0.4, DARKBLUE),
      ...eyes(0, 8, 2.8, 0.9, 0.9),
      box(0, 3, -2.2, 3.4, 3.6, 1.4, GREY),
      box(2, 11, 0, 0.4, 1.6, 0.4, GREY),
      box(2, 12.6, 0, 1, 1, 1, RED, 1),
    ],
  },
  chalk: {
    kind: 'still',
    emoji: '🖍️',
    boxes: [
      box(0, 0, 0, 8.6, 0.8, 6, DARKBROWN),
      box(-2.4, 0.8, 0, 2.6, 8, 2.6, PINK),
      box(-2.4, 8.8, 0, 1.8, 1, 1.8, PINK),
      box(0.6, 0.8, -0.6, 2.6, 10.4, 2.6, WHITE),
      box(0.6, 11.2, -0.6, 1.8, 1, 1.8, WHITE),
      box(3, 0.8, 0.8, 2.4, 6, 2.4, SKY),
      box(3, 6.8, 0.8, 1.6, 1, 1.6, SKY),
      ...eyes(0.6, 8, 0.8, 0.6, 0.8),
    ],
  },
};

/* ---------- builder pieces: for presents, and for words with no picture of their own ---------- */

export const PIECES: Record<string, Model> = {
  road: {
    kind: 'still',
    emoji: '🛣️',
    boxes: [box(0, 0, 0, 10, 0.5, 7, '#5d6678'), ...[-3.4, 0, 3.4].map((x) => box(x, 0.5, 0, 1.8, 0.15, 0.7, WHITE)), ...pair(0, 0, 3.6, 10, 0.7, 0.5, GREY), box(0, 0, -3.6, 10, 0.7, 0.5, GREY)],
  },
  path: {
    kind: 'still',
    emoji: '👣',
    boxes: (
      [
        [-3, -2.6, TAN],
        [0.4, -2, CREAM],
        [2.8, 0.4, TAN],
        [-0.6, 0.6, TAN],
        [-3, 2.4, CREAM],
        [1, 3, TAN],
      ] as const
    ).map(([x, z, c]) => box(x, 0, z, 2.8, 0.6, 2.4, c)),
  },
  fence: {
    kind: 'still',
    emoji: '🚧',
    boxes: [
      ...[-4, -1.35, 1.35, 4].flatMap((x) => [box(x, 0, 0, 1.4, 5, 0.9, WHITE), box(x, 5, 0, 0.8, 0.8, 0.9, WHITE)]),
      box(0, 1.4, -0.3, 9.8, 0.8, 0.6, CREAM),
      box(0, 3.6, -0.3, 9.8, 0.8, 0.6, CREAM),
    ],
  },
  tree: {
    kind: 'plant',
    emoji: '🌳',
    boxes: [
      box(0, 0, 0, 2.2, 5, 2.2, BROWN),
      box(0, 4.6, 0, 7.6, 4, 7, GREEN),
      box(0, 8.6, 0, 5.2, 2.6, 5, DARKGREEN),
      box(0, 11.2, 0, 2.8, 1.6, 2.8, GREEN),
      box(2.4, 6, 3.55, 1.2, 1.2, 0.5, RED),
      box(-1.8, 7, 3.55, 1.2, 1.2, 0.5, RED),
      box(1, 9.4, 2.55, 1.2, 1.2, 0.5, RED),
    ],
  },
  bush: {
    kind: 'plant',
    emoji: '🌿',
    boxes: [
      box(0, 0, 0, 7.6, 3.4, 6, DARKGREEN),
      box(-1.6, 3.4, 0, 4, 2, 4.4, GREEN),
      box(2, 3.2, 0.4, 3.2, 1.6, 3.6, GREEN),
      ...(
        [
          [-2.4, 2],
          [0.6, 1],
          [2.6, 2.4],
        ] as const
      ).map(([x, y]) => box(x, y, 3.1, 0.9, 0.9, 0.3, PINK)),
    ],
  },
  lamp: {
    kind: 'still',
    emoji: '💡',
    boxes: [
      box(0, 0, 0, 2.8, 0.8, 2.8, INK),
      box(0, 0.8, 0, 1, 9, 1, DARKGREY),
      box(0, 9.8, 0, 3.6, 0.5, 3.6, INK),
      box(0, 10.3, 0, 2.6, 2.6, 2.6, LIGHT, 1),
      box(0, 12.9, 0, 3.6, 0.8, 3.6, INK),
    ],
  },
  bench: {
    kind: 'still',
    emoji: '🪑',
    boxes: [...pair(3.4, 0, 0, 0.9, 2.6, 3.4, INK), box(0, 2.6, 0.2, 8.6, 0.8, 3.6, TAN), box(0, 4.2, -1.6, 8.6, 1, 0.7, TAN), box(0, 5.8, -1.6, 8.6, 1, 0.7, TAN), ...pair(3.4, 3.4, -1.6, 0.7, 3.4, 0.5, INK)],
  },
  pond: {
    kind: 'still',
    emoji: '💧',
    boxes: [
      box(0, 0, 0, 9, 0.5, 7, BLUE),
      box(0, 0, 0, 7, 0.5, 9, BLUE),
      box(-1.6, 0.5, 1.4, 2.6, 0.2, 2.4, GREEN),
      box(-1.6, 0.7, 1.4, 0.9, 0.9, 0.9, PINK),
      box(2.2, 0.5, -2, 2, 0.2, 2, GREEN),
      box(1.6, 0.5, 1, 2.2, 0.1, 0.4, SKY),
      box(-2.2, 0.5, -1.6, 2.2, 0.1, 0.4, SKY),
      ...pair(4.6, 0, 2.6, 0.9, 0.9, 1.4, GREY),
      box(0, 0, -4.6, 1.8, 0.9, 0.9, GREY),
    ],
  },
  bridge: {
    kind: 'still',
    emoji: '🌉',
    boxes: [
      box(0, 0, 0, 7, 0.4, 8, BLUE),
      box(-4, 0, 0, 2, 1.6, 5.4, TAN),
      box(4, 0, 0, 2, 1.6, 5.4, TAN),
      box(0, 2.6, 0, 6, 1, 5.4, BROWN),
      ...pair(3, 1.6, 0, 1.4, 1.2, 5.4, BROWN),
      ...[-3, 0, 3].flatMap((x) => [box(x, 3.6, 2.5, 0.6, 2.4, 0.6, DARKBROWN), box(x, 3.6, -2.5, 0.6, 2.4, 0.6, DARKBROWN)]),
      box(0, 6, 2.5, 7, 0.6, 0.6, DARKBROWN),
      box(0, 6, -2.5, 7, 0.6, 0.6, DARKBROWN),
    ],
  },
  flag: {
    kind: 'plant',
    emoji: '🚩',
    boxes: [
      box(0, 0, 0, 4, 1, 4, GREY),
      box(-1.6, 1, 0, 0.8, 11.6, 0.8, DARKBROWN),
      box(0.8, 8.8, 0, 4.2, 3.4, 0.4, RED),
      box(0.8, 10, 0.25, 1.2, 1.2, 0.2, YELLOW),
      box(-1.6, 12.6, 0, 1.4, 1.4, 1.4, GOLD),
    ],
  },
};

/** The friends as little cube pals (one of them strolls around the town). */
export function friendBoxes(id: FriendId): Box[] {
  const f = FRIENDS[id];
  const fur = f.fur ?? '#ffb3c7';
  const ear = f.ear ?? '#ff7fa8';
  return [
    ...legs(1.3, 1.2, 1.4, ear, 1.2),
    box(0, 1.4, -0.4, 4, 2.6, 4, fur),
    box(0, 3.6, 0.8, 4.6, 4, 3.6, fur),
    box(0, 3.8, 2.8, 2.6, 1.6, 0.8, f.muzzle ?? '#ff9dbb'),
    box(0, 4.8, 3.3, 1, 0.7, 0.3, INK),
    ...eyes(0, 5.9, 2.7, 1.1),
    ...(f.ears === 'floppy' ? pair(2.7, 4.6, 0.8, 1.1, 3.2, 1.8, ear) : pair(1.6, 7.6, 0.8, 1.4, 1.8, 1.2, ear)),
    box(0, 3.3, 1, 4.8, 0.7, 3.8, f.scarf ?? BLUE),
    box(0, 3, -2.8, 0.8, 2.2, 0.8, ear),
  ];
}

/* ---------- which word becomes what ---------- */

const ALIAS: Record<string, string> = {
  crew: 'boat',
  cruise: 'boat',
  songbird: 'bird',
  birdhouse: 'house',
  thunderstorm: 'storm',
  lightning: 'storm',
  rainy: 'storm',
  cloudy: 'cloud',
  earthworm: 'worm',
  barked: 'dog',
  horseback: 'horse',
  cornfield: 'field',
  bluebell: 'bell',
  cupcake: 'cake',
  fruitcake: 'cake',
  birthday: 'cake',
  launch: 'rocket',
  home: 'house',
};

/** Words with no picture of their own: each one is built as a town piece. */
const NO_PICTURE = new Set(
  (
    'join point spoil noise moist joy head spread breath health small walk talk new few true group smooth kind find mind was work ' +
    'could would should third stir first hurt turn learn her perch high fight tight piece found count sound down claw paw draw haunt ' +
    'who why when where what how there their they were come very many into under black strong pal ready instead behind kindness ' +
    'helpless handful allow awful august because friend coming together cheerful pleasant forward backward expected quizzed ' +
    'revision wounded outside annoy enjoy destroy action question fiction nature asleep believes scared wrote filled toy'
  ).split(' '),
);

const PIECE_IDS = Object.keys(PIECES);

export function wordFor(id: string): string {
  return id.startsWith('piece:') ? id.slice(6) : (WORDS_BY_ID[id]?.word ?? id.split('#')[0]);
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface Look {
  /** Model key ("cow", "piece:tree") or "toy:🍍" for a picture toy */
  key: string;
  kind: Kind;
  emoji: string;
  model: Model | null;
}

/** How a saved thing looks. Stable: the same id always looks the same. */
export function lookFor(id: string): Look {
  const piece = (name: string): Look => ({ key: `piece:${name}`, kind: PIECES[name].kind, emoji: PIECES[name].emoji, model: PIECES[name] });
  if (id.startsWith('piece:')) return piece(PIECES[id.slice(6)] ? id.slice(6) : 'tree');
  const word = wordFor(id);
  const key = ALIAS[word] ?? word;
  if (Object.hasOwn(MODELS, key)) return { key, kind: MODELS[key].kind, emoji: MODELS[key].emoji, model: MODELS[key] };
  if (Object.hasOwn(PIECES, key)) return piece(key);
  const entry: WordEntry | undefined = WORDS_BY_ID[id];
  if (!entry || NO_PICTURE.has(word)) return piece(PIECE_IDS[hash(word) % PIECE_IDS.length]);
  return { key: `toy:${entry.emoji}`, kind: 'animal', emoji: entry.emoji, model: null };
}

export const hasModel = (id: string): boolean => lookFor(id).model !== null && !lookFor(id).key.startsWith('piece:');

/* ---------- secret friends: two things side by side set off a surprise ---------- */

export type SecretMove = 'sweep' | 'rain' | 'dance' | 'launch' | 'jump' | 'sing' | 'love';

export interface Secret {
  id: string;
  /** Model keys. The first one "does" the trick. */
  a: string;
  b: string;
  move: SecretMove;
  /** What the little bits flying around look like */
  bits: string;
  line: string;
}

export const SECRETS: Secret[] = [
  { id: 'sweep', a: 'monkey', b: 'broom', move: 'sweep', bits: '✨', line: 'The monkey is sweeping up! Swish, swish!' },
  { id: 'milk', a: 'cloud', b: 'cow', move: 'rain', bits: '🥛', line: 'It is raining milk! Moo!' },
  { id: 'snakedance', a: 'snake', b: 'trombone', move: 'dance', bits: '🎵', line: 'Toot toot! The snake is doing a snake dance!' },
  { id: 'blastoff', a: 'rocket', b: 'astronaut', move: 'launch', bits: '🔥', line: 'Three, two, one, blast off!' },
  { id: 'bone', a: 'dog', b: 'bone', move: 'jump', bits: '💕', line: 'Woof! A bone! The puppy is so happy!' },
  { id: 'splash', a: 'goldfish', b: 'piece:pond', move: 'jump', bits: '💦', line: 'Splash! The fish jumped in the pond!' },
  { id: 'song', a: 'bird', b: 'piece:tree', move: 'sing', bits: '🎶', line: 'Tweet tweet! The bird is singing in the tree!' },
  { id: 'butterfly', a: 'butterfly', b: 'flower', move: 'love', bits: '🌸', line: 'The butterfly loves the flower!' },
  { id: 'cheese', a: 'mouse', b: 'cake', move: 'dance', bits: '😋', line: 'Nibble, nibble! The mouse found the cake!' },
  { id: 'hop', a: 'horse', b: 'piece:fence', move: 'jump', bits: '⭐', line: 'Neigh! Watch the horse jump!' },
  { id: 'dingdong', a: 'bell', b: 'church', move: 'sing', bits: '🔔', line: 'Ding dong! Ding dong!' },
  { id: 'moonwalk', a: 'owl', b: 'piece:lamp', move: 'dance', bits: '🌟', line: 'Twit twoo! The owl is having a disco!' },
  // Critters come over to a thing within 3 tiles of their home.
  { id: 'dewboat', a: 'critter:dew', b: 'boat', move: 'jump', bits: '💦', line: 'Dew is a sailor! Splash!' },
  { id: 'coiljump', a: 'critter:coil', b: 'cake', move: 'launch', bits: '🍰', line: 'Boing! Coil jumped over the cake!' },
  { id: 'feathersing', a: 'critter:feather', b: 'trombone', move: 'sing', bits: '🎵', line: 'Feather plays the trombone! Toot!' },
  { id: 'boltbike', a: 'critter:bolt', b: 'bike', move: 'sweep', bits: '💨', line: 'Zoom! Bolt is super fast!' },
  { id: 'honeywasp', a: 'critter:honey', b: 'wasp', move: 'love', bits: '🍯', line: 'Honey and the wasp share the honey!' },
  { id: 'curlhop', a: 'critter:curl', b: 'piece:fence', move: 'jump', bits: '💤', line: 'One sheep! Two sheep! Curl jumps the fence!' },
  { id: 'stormcorn', a: 'critter:storm', b: 'popcorn', move: 'dance', bits: '🍿', line: 'Pop pop pop! Storm makes popcorn!' },
  { id: 'midnightlamp', a: 'critter:midnight', b: 'lighthouse', move: 'dance', bits: '🌟', line: 'Midnight dances in the light!' },
  { id: 'pawball', a: 'critter:paw', b: 'ball', move: 'jump', bits: '🐾', line: 'Paw caught the ball!' },
  { id: 'cupcakeparty', a: 'critter:cupcake', b: 'popcorn', move: 'love', bits: '🎉', line: 'Cupcake is having a party!' },
  { id: 'jam', a: 'strawberry', b: 'bread', move: 'love', bits: '💖', line: 'Yum! Strawberry jam sandwich!' },
];
