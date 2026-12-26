import { WHITE, INK, RED, YELLOW, GOLD, GREEN, DARKGREEN, BLUE, SKY, PINK, BROWN, DARKBROWN, TAN, CREAM, GREY, DARKGREY, LIGHT, box, pair, ball, cyl, oval, type Model } from './kit';

/* ---------- builder pieces, for presents ---------- */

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
    boxes: [...pair(3.4, 0, 0, 0.9, 2.6, 3.4, INK), box(0, 2.6, 0.2, 8.6, 0.8, 3.6, TAN), box(0, 4.2, -1.6, 8.6, 1, 0.7, TAN), box(0, 5.8, -1.6, 8.6, 1, 0.7, TAN), ...pair(3.4, 3.4, -1.6, 0.7, 3.4, 0.5, INK)],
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
