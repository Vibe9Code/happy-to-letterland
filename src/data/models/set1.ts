import * as K from './kit';
const { person, scale, shift, soft, oval, ball, box, tube, rot, heart, disc, star, sides, RED, CREAM, WHITE, YELLOW, TEAL, INK, DARKBLUE, PLUM } = K;
export const SET_1: Record<string, K.Model> = {
  child: {
    kind: 'animal',
    emoji: '👋',
    yaw: 0.14,
    boxes: [
      ...person({ child: true, arms: 'wave', cut: 'bunches', top: YELLOW, shoes: RED }),
      soft(0, 1.62, 1.19, 2.86, 1.67, 0.52, DARKBLUE),
      ...K.pair(1, 3, 1.3, 0.43, 1.48, 0.27, DARKBLUE),
      ...sides.map((s) => ball(s, 3.03, 1.48, 0.33, YELLOW, 8)),
      heart(0, 2.42, 1.51, 0.53, K.PINK),
      ...sides.map((s) => rot(box(4 + s * 0.44, 6.83, 0.65, 0.21, 0.78, 0.23, K.GOLD), 0, 0, -0.35 * s)),
    ],
  },
  grandpa: {
    kind: 'animal',
    emoji: '👴',
    yaw: 0.08,
    boxes: [
      ...person({ cut: 'bald', top: TEAL, shoes: K.DARKBROWN }),
      ...sides.flatMap((s) => [
        oval(2.18 * s, 8.36, -0.27, 1, 1.72, 3, WHITE),
        disc(s * 1.05, 7.48, 2.14, 1.73, 0.16, INK, 16),
        disc(s * 1.05, 7.63, 2.24, 1.43, 0.14, CREAM, 16),
        oval(s * 1.05, 8.05, 2.32, 0.51, 0.67, 0.16, INK, 8),
        rot(oval(s * 0.64, 6.84, 2.27, 1.66, 0.66, 0.72, WHITE), 0, 0, -s * 0.22),
      ]),
      box(0, 8.25, 2.22, 0.6, 0.18, 0.17, INK),
      ball(0, 7.26, 2.26, 0.75, K.PEACH),
      oval(0, 5.65, 1.84, 3.4, 2.14, 1.26, WHITE),
      tube(
        [
          [3.03, 0, 1],
          [3.03, 3.36, 1],
          [2.85, 3.71, 1],
          [2.37, 3.74, 1],
          [2.17, 3.49, 1],
        ],
        0.43,
        K.BROWN,
      ),
    ],
  },
  friend: {
    kind: 'animal',
    emoji: '🫶',
    yaw: 0.26,
    boxes: [
      ...shift(scale(person({ child: true, top: K.PINK, skin: K.CARAMEL, cut: 'curls', hair: INK }), 0.83), -2.21, 0, 0),
      ...shift(scale(person({ child: true, top: TEAL, hair: K.BROWN, shoes: YELLOW }), 0.81), 2.2, 0, 0.28),
      tube(
        [
          [-0.76, 2.93, 0],
          [0, 2.5, 0.66],
          [0.88, 2.9, 0.28],
        ],
        0.79,
        K.CARAMEL,
      ),
      heart(0, 9, 0.1, 1.42),
      ...sides.map((s) => K.spark(s * 1.96, 8.84, 0, 0.45, YELLOW)),
    ],
  },
  head: {
    kind: 'still',
    emoji: '🧢',
    yaw: 0.01,
    boxes: [
      ...scale(K.head(), 1.57),
      soft(0, 5.98, -0.2, 8.48, 2.81, 7.47, TEAL, 1.28),
      oval(0.33, 5.87, 3.06, 7.95, 0.64, 3.8, K.DARKBLUE),
      ball(0, 8.47, -0.24, 1.06, YELLOW),
      star(0, 7.39, 3.6, 0.94, YELLOW),
    ],
  },
  happy: {
    kind: 'still',
    emoji: '😄',
    yaw: 0.2,
    boxes: [
      soft(0, 0, 0, 8.6, 8.3, 6.8, YELLOW, 2),
      ...sides.flatMap((s) => [
        tube(
          [
            [s * 1.04, 4.57, 3.47],
            [s * 1.31, 5.04, 3.47],
            [s * 1.76, 5.22, 3.47],
            [s * 2.21, 5.04, 3.47],
            [s * 2.48, 4.57, 3.47],
          ],
          0.43,
          INK,
        ),
        oval(s * 2.79, 3.18, 3.28, 1.38, 0.78, 0.65, K.BLUSH),
      ]),
      K.panel(
        0,
        3,
        3.47,
        [
          [-1.94, 0.7],
          [-1.6, -0.38],
          [-0.92, -1.08],
          [0, -1.3],
          [0.92, -1.08],
          [1.6, -0.38],
          [1.94, 0.7],
          [0, 0.46],
        ],
        0.25,
        PLUM,
      ),
      oval(0, 1.82, 3.59, 1.96, 0.88, 0.21, K.PINK),
    ],
  },
};
