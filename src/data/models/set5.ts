import * as K from './kit';
const { soft, rot, oval, ball, disc, cyl, tube, sides, RED, ORANGE, GOLD, YELLOW, WHITE, TEAL, INK, CREAM, BROWN, BLUE } = K;
export const SET_5: Record<string, K.Model> = {
  flew: {
    kind: 'flyer',
    emoji: '🐦',
    yaw: -0.21,
    boxes: [
      ...K.cloud(0, 0, 0, 0.84),
      oval(0, 5.69, 0, 4.17, 3.84, 6.22, BLUE, 16),
      oval(0, 5.51, 1.02, 3.23, 2.46, 4.42, CREAM),
      soft(0, 7.09, 1.96, 3.93, 3.59, 3.63, BLUE, 1.11),
      ...K.eyes(0, 8.59, 3.79, 0.94, 0.78),
      oval(0, 7.68, 4.03, 1.67, 0.86, 1.87, GOLD),
      ...sides.flatMap((s) => [
        rot(oval(s * 2.99, 6.6, 0, 1.99, 5.67, 3.26, BLUE), 0, 0, -s * 0.62),
        rot(oval(s * 3.18, 6.68, -1.33, 1.43, 4.41, 2.71, K.DARKBLUE), 0, 0, -s * 0.81),
        rot(oval(s * 0.82, 6.54, -3.22, 1.72, 1.26, 3.42, K.DARKBLUE), 0, -s * 0.31),
      ]),
      ...[0, 1].map((i) =>
        tube(
          [
            [-3.7 + i, 4.32 + i * 0.56, -2],
            [-1.51 + i, 4.32 + i * 0.56, -2],
          ],
          0.23,
          K.SKY,
        ),
      ),
    ],
  },
  wild: {
    kind: 'animal',
    emoji: '🦁',
    yaw: 0.08,
    boxes: [
      oval(0, 0.24, 0, 5.46, 6.55, 4.96, GOLD),
      ...Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5;
        return ball(Math.sin(a) * 3.07, 5.72 + 3.07 * Math.cos(a), 0, 3.51, i % 2 ? BROWN : '#b96432');
      }),
      soft(0, 4.35, 1.29, 6.4, 6.16, 4.81, YELLOW, 1.61),
      ...sides.flatMap((s) => [
        oval(s * 1.79, 0, 1.68, 2.44, 2.27, 3.56, YELLOW),
        ball(s * 2.69, 9.03, 1.99, 1.92, GOLD),
        disc(s * 2.69, 9.47, 2.86, 1.03, 0.23, K.PINK),
        oval(s * 0.69, 5.02, 3.68, 1.81, 1.65, 1.21, CREAM),
      ]),
      ...K.eyes(0, 7.04, 3.72, 1.43, 0.92),
      oval(0, 6.08, 4.13, 1.27, 0.86, 0.82, INK),
      oval(0, 4.73, 3.86, 0.89, 0.81, 0.49, K.PINK),
    ],
  },
  launch: {
    kind: 'flyer',
    emoji: '🚀',
    boxes: [
      ...K.cloud(0, 0, 0, 1.18),
      rot(cyl(0, 1.22, 0, 2.91, 4.78, ORANGE, 0), Math.PI),
      oval(0, 2, 0.81, 1.62, 4.13, 1.14, YELLOW),
      cyl(0, 5.52, 0, 3.36, 0.81, K.DARKGREY),
      cyl(0, 6.12, 0, 4.12, 5.02, CREAM),
      cyl(0, 11.1, 0, 4.12, 2.81, RED, 0.36),
      ...sides.map((s) => rot(soft(s * 2.12, 5.19, 0, 1.46, 3.67, 1.32, RED, 0.49), 0, 0, s * -0.42)),
      disc(0, 7.61, 2, 2.76, 0.53, TEAL),
      disc(0, 8, 2.31, 1.98, 0.21, K.DARKBLUE),
      ball(-0.31, 9.12, 2.44, 0.49, WHITE, 8),
    ],
  },
  call: {
    kind: 'still',
    emoji: '☎️',
    boxes: [
      soft(0, 0, 0, 8.87, 1.02, 5.79, K.DARKRED, 0.47),
      soft(0, 0.64, 0, 8.52, 4.84, 5.58, RED, 0.83),
      disc(0, 1.01, 2.81, 4.39, 0.54, CREAM),
      disc(0, 2.18, 3.17, 2.06, 0.41, RED),
      ...Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5;
        return disc(1.61 * Math.sin(a), 2.96 + 1.61 * Math.cos(a), 3.13, 0.52, 0.16, INK, 12);
      }),
      ...sides.flatMap((s) => [
        soft(s * 2.19, 5, 0, 1.32, 1.48, 2.12, K.DARKRED),
        rot(soft(s * 3.33, 5.9, 0, 2.82, 2.89, 3.23, RED, 0.81), 0, 0, s * 0.26),
      ]),
      tube(
        [
          [-3.71, 7.28, 0],
          [-2.94, 8.14, 0],
          [-1.61, 8.53, 0],
          [1.61, 8.53, 0],
          [2.94, 8.14, 0],
          [3.71, 7.28, 0],
        ],
        1.53,
        RED,
        12,
      ),
      ...sides.map((s) => rot(K.box(s * 4.12, 9.31, 0, 0.44, 1.48, 0.49, GOLD), 0, 0, -s * 0.59)),
    ],
  },
  kite: {
    kind: 'flyer',
    emoji: '🪁',
    yaw: 0.19,
    boxes: [
      tube(
        [
          [0, 5.23, 0],
          [0.41, 4.52, 0],
          [2.12, 3.61, 0],
          [2.51, 2.38, 0],
          [1.21, 0.92, 0],
          [-0.69, 0.134, 0],
        ],
        0.29,
        K.DARKBLUE,
      ),

      ...sides.flatMap((s) => [
        K.panel(
          1.45 * s,
          10.63,
          0,
          (s === 1
            ? [
                [0, 3.54],
                [0, 0],
                [4.35, 0],
              ]
            : [
                [0, 3.54],
                [-4.35, 0],
                [0, 0],
              ]
          ).map(([x, y]) => [x - s * 1.45, y - 1.18]),
          0.59,
          s > 0 ? YELLOW : RED,
        ),
        K.panel(
          1.45 * s,
          8.04,
          0,
          (s === 1
            ? [
                [0, 0],
                [0, -4.23],
                [4.35, 0],
              ]
            : [
                [0, 0],
                [-4.35, 0],
                [0, -4.23],
              ]
          ).map(([x, y]) => [x - s * 1.45, y + 1.41]),
          0.59,
          s > 0 ? TEAL : BLUE,
        ),
      ]),
      tube(
        [
          [0, 5.24, 0.37],
          [0, 12.98, 0.37],
        ],
        0.22,
        CREAM,
      ),
      tube(
        [
          [-4.34, 9.45, 0.37],
          [4.34, 9.45, 0.37],
        ],
        0.23,
        CREAM,
      ),
      ball(0, 8.97, 0.52, 0.96, RED),
      ...[
        [0.52, 4.46],
        [2.49, 2.51],
        [0.41, 0.62],
      ].flatMap(([x, y], i) => sides.map((s) => rot(oval(x + s * 0.51, y - 0.49, 0, 1.37, 0.93, 0.61, i === 1 ? YELLOW : RED), 0, 0, s * 0.42))),
    ],
  },
};
