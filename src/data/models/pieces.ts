import { WHITE, INK, RED, YELLOW, GOLD, GREEN, DARKGREEN, BLUE, SKY, PINK, BROWN, DARKBROWN, TAN, CREAM, GREY, DARKGREY, LIGHT, box, pair, ball, cyl, oval, soft, panel, disc, tube, rot, sides, type Box, type Model } from './kit';

/* ---------- builder pieces, for presents ---------- */

/** One path stone in a 3 by 3 grid. The pale ones make a diagonal that carries on from tile to tile. */
const cobble = (i: number, j: number) => soft((10 * i) / 3, 0.19, (10 * j) / 3, 3.12, 0.61, 3.12, i === j ? CREAM : '#ebc38d', 0.3);

/** A round-shouldered post with a wooden button. */
const picket = (x: number) => [soft(x, 0, 0, 1.68, 5.36, 1.15, WHITE, 0.54), ball(x, 3.64 - 0.275, 0.56, 0.55, TAN, 8)];

/** How far the back of the bench leans */
const RECLINE = -0.18;

/** One side of the bench: the curved runner, its two round feet, the back upright and its peg. */
const runner = (x: number): Box[] => [
  tube(
    [
      [x, 0.43, 1.59],
      [x, 1.95, 1.59],
      [x, 2.4, 1.1],
      [x, 2.4, -1.1],
      [x, 1.95, -1.59],
      [x, 0.43, -1.59],
    ],
    0.86,
    INK,
  ),
  ...sides.map((s) => ball(x, 0, s * 1.59, 0.86, INK, 8)),
  rot(soft(x, 2.24, -2.06, 0.81, 4.6, 0.8, DARKGREY, 0.32), RECLINE),
  ball(x, 6.23 - 0.28, -1.39, 0.56, GOLD, 8),
];

/** Three posts and the bowed rail over them, along one edge of the bridge. */
const handrail = (z: number): Box[] => [
  cyl(0, 1.64, z, 0.73, 2.33, DARKBROWN, 0.73, 12),
  ...sides.flatMap((s) => [cyl(s * 3.32, 1.19, z, 0.73, 2.06, DARKBROWN, 0.73, 12), ball(s * 3.32, 3.22 - 0.43, z, 0.86, GOLD, 8)]),
  tube(
    [
      [-3.32, 3.22, z],
      [-1.7, 3.78, z],
      [0, 3.96, z],
      [1.7, 3.78, z],
      [3.32, 3.22, z],
    ],
    0.72,
    DARKBROWN,
  ),
];

export const PIECES: Record<string, Model> = {
  road: {
    kind: 'still',
    emoji: '🛣️',
    // Square ends, so roads placed side by side make one ribbon
    boxes: [
      soft(0, 0, 0, 10, 0.56, 7, '#5d6678', 0),
      ...sides.map((s) => soft(0, 0, s * 3.73, 10, 0.78, 0.74, GREY, 0)),
      ...[-10 / 3, 0, 10 / 3].map((x) => soft(x, 0.16, 0, 1.98, 0.55, 0.72, WHITE, 0.25)),
    ],
  },
  path: {
    kind: 'still',
    emoji: '👣',
    boxes: [soft(0, 0, 0, 10, 0.5, 10, TAN, 0), ...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => cobble(i, j)))],
  },
  fence: {
    kind: 'still',
    emoji: '🚧',
    boxes: [
      ...[1.18, 3.24].map((y) => soft(0, y, -0.42, 10, 0.86, 0.76, CREAM, 0)),
      ...[-3.75, -1.25, 1.25, 3.75].flatMap(picket),
    ],
  },
  tree: {
    kind: 'plant',
    emoji: '🌳',
    boxes: [
      cyl(0, 0, 0, 2.4, 5.5, BROWN, 1.6, 12),
      ball(-1.7, 4, 0, 5, DARKGREEN, 16),
      ball(1.7, 4.2, 0.3, 4.8, GREEN, 16),
      ball(0, 6.2, 0, 5.6, GREEN, 16),
      ...(
        [
          [-2.2, 5.6, 2.35],
          [2, 5.4, 2.55],
          [0.6, 8.4, 2.55],
        ] as const
      ).map(([x, y, z]) => ball(x, y, z, 1.15, RED, 8)),
    ],
  },
  bush: {
    kind: 'plant',
    emoji: '🌿',
    boxes: [
      ball(-2.1, 0, 0, 4.4, DARKGREEN, 16),
      ball(2.1, 0, 0.2, 4.2, DARKGREEN, 16),
      ball(0, 0, 0, 5.6, GREEN, 16),
      ...(
        [
          [-2.6, 2.2, 1.85],
          [0.4, 3, 2.45],
          [2.6, 1.6, 1.95],
        ] as const
      ).flatMap(([x, y, z]) => [ball(x, y, z, 1.1, PINK, 8), ball(x, y + 0.35, z + 0.45, 0.45, YELLOW, 8)]),
    ],
  },
  lamp: {
    kind: 'still',
    emoji: '💡',
    boxes: [
      cyl(0, 0, 0, 3, 0.9, INK, 2.2, 16),
      cyl(0, 0.8, 0, 0.9, 9, DARKGREY, 0.7, 12),
      cyl(0, 9.6, 0, 1.6, 0.6, INK, 2.8, 16),
      box(0, 10.2, 0, 2.3, 2.5, 2.3, LIGHT, 1),
      cyl(0, 12.6, 0, 3.8, 1.2, INK, 0.8, 16),
    ],
  },
  bench: {
    kind: 'still',
    emoji: '🪑',
    boxes: [
      ...sides.flatMap((s) => runner(s * 3.24)),
      ...[-0.84, 1.06].map((z) => soft(0, 2.43, z, 8.92, 0.86, 1.78, TAN, 0.39)),
      ...[
        [3.68, -1.49],
        [5.48, -1.81],
      ].map(([y, z]) => rot(soft(0, y, z, 8.92, 1.49, 0.85, TAN, 0.4), RECLINE)),
    ],
  },
  pond: {
    kind: 'still',
    emoji: '💧',
    boxes: [
      oval(0, 0, 0, 9.8, 0.7, 8.6, TAN, 24),
      oval(0, 0.1, 0, 9, 0.75, 7.8, BLUE, 24),
      oval(-1.8, 0.62, 1.4, 2.6, 0.3, 2.2, GREEN, 12),
      ball(-1.8, 0.8, 1.4, 1, PINK, 10),
      oval(2.2, 0.62, -1.6, 2, 0.3, 1.8, GREEN, 12),
      oval(1.8, 0.72, 1.2, 2.2, 0.14, 0.4, SKY, 8),
      oval(-1.8, 0.72, -1.6, 2.2, 0.14, 0.4, SKY, 8),
      ...pair(4.2, 0, 1.6, 1.2, 1, 1.5, GREY),
    ],
  },
  bridge: {
    kind: 'still',
    emoji: '🌉',
    boxes: [
      soft(0, 0, 0, 6.2, 0.52, 9.9, BLUE, 0.25),
      soft(0, 1.1, 0, 4.2, 0.77, 5.8, BROWN, 0.32),
      ...sides.flatMap((s) => [
        soft(s * 2.8, 0.64, 0, 1.6, 0.8, 5.8, TAN, 0.2),
        soft(s * 4.25, 0, 0, 1.5, 0.96, 5.8, TAN, 0.2),
        soft(s * 2.47, 0.39, 0, 1.32, 0.94, 5.34, BROWN, 0.32),
        ...handrail(s * 2.57),
      ]),
    ],
  },
  flag: {
    kind: 'plant',
    emoji: '🚩',
    boxes: [
      cyl(-1.65, 0, 0, 4.3, 1.04, GREY, 3.38, 12),
      cyl(-1.65, 0.92, 0, 2, 0.88, DARKGREY, 1.4, 12),
      cyl(-1.65, 1.45, 0, 0.78, 10.73, DARKBROWN, 0.78, 12),
      ball(-1.65, 12.38 - 0.74, 0, 1.48, GOLD, 12),
      // The cloth turns one way at the pole and the other at the point, which makes the soft fold
      rot(soft(-0.04, 7.55, 0.22, 3.36, 3.84, 0.76, RED, 0.32), 0, -0.17),
      rot(
        panel(
          2.39,
          9.47,
          0.32,
          [
            [-1.05, -1.87],
            [2.18, 0.22],
            [-1.05, 1.87],
          ],
          0.74,
          RED,
        ),
        0,
        0.23,
      ),
      rot(disc(-0.03, 8.57, 0.22, 1.8, 1.06, YELLOW, 12), Math.PI / 2, -0.17),
    ],
  },
};
