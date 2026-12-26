import * as K from './kit';
const { box, soft, rot, oval, tube, ball, disc, sides, CREAM, WHITE, RED, TEAL, INK, SKY, YELLOW } = K;
export const SET_3: Record<string, K.Model> = {
  new: {
    kind: 'still',
    emoji: '👟',
    yaw: -0.22,
    boxes: [
      soft(0, 0, 0, 8.88, 2.49, 7.29, TEAL, 0.38),
      box(0, 2.21, 0, 9.23, 0.67, 7.63, K.MINT),
      ...sides.flatMap((s) => {
        const x = s * 1.96;
        return [
          soft(x, 2.83, 0, 3.41, 0.82, 6.69, CREAM, 0.39),
          soft(x, 3.44, 0, 3.34, 1.73, 6.42, RED, 0.81),
          soft(x, 4.34, -1.31, 3.24, 1.92, 3.71, RED, 0.71),
          oval(x, 5.92, -1.52, 2.51, 0.52, 2.95, K.PLUM),
          soft(x, 3.51, 2.5, 3.28, 1.41, 1.84, WHITE, 0.66),
          ...[0, 1, 2].map((i) => rot(soft(x, 4.94 + i * 0.32, 1.53 - i * 0.55, 2.29, 0.44, 0.43, WHITE), 0.28)),
          rot(K.star(x + s * 1.69, 4.43, 0, 0.66, YELLOW), 0, s * Math.PI / 2),
        ];
      }),
      tube(
        [
          [2.54, 6, -1],
          [3.93, 6.55, 0.27],
          [4.17, 5.02, 1.64],
        ],
        0.13,
        INK,
      ),
      rot(box(4.04, 3.68, 1.91, 1.46, 2.28, 0.29, YELLOW), 0, 0.52, -0.2),
      ball(4.22, 5.34, 2.02, 0.29, INK, 8),
      K.spark(-3.19, 7.37, 1, 1.16, YELLOW),
      K.spark(1.11, 8.19, 0, 0.94, YELLOW),
      K.spark(-1.43, 8.84, 0, 0.51, K.GOLD),
    ],
  },
  hammer: {
    kind: 'still',
    emoji: '🔨',
    boxes: [
      box(0, 0, 0, 8.93, 1.86, 5.41, K.TAN),
      box(-0.94, 0.51, 2.7, 5.79, 0.21, 0.15, K.BROWN),
      K.cyl(2, 1.81, 0, 0.51, 2.21, K.DARKGREY),
      K.cyl(2, 3.94, 0, 1.48, 0.41, K.GREY),
      tube(
        [
          [-4, 2.84, 0],
          [1.36, 7.27, 0],
        ],
        1.29,
        K.BROWN,
        12,
      ),
      tube(
        [
          [-4, 2.84, 0],
          [-1.7, 4.74, 0],
        ],
        1.52,
        TEAL,
        12,
      ),
      rot(soft(1.05, 5.37, 0, 2.41, 4.82, 2.61, K.DARKGREY, 0.37), 0, 0, 0.52),
      rot(K.cyl(2.46, 4.79, 0, 2.89, 1, K.GREY), 0, 0, 0.52),
      disc(1.13, 7, 1.31, 1.11, 0.21, K.GREY),
      K.spark(3.84, 4.6, 0.37, 0.81, YELLOW),
    ],
  },
  letter: {
    kind: 'still',
    emoji: '💌',
    yaw: 0.13,
    boxes: [
      box(0, 0, 0, 9.16, 5.73, 1.23, TEAL),
      K.panel(
        0,
        6,
        -0.51,
        [
          [-4.53, -0.46],
          [4.53, -0.46],
          [0, 3.26],
        ],
        0.61,
        SKY,
      ),
      rot(box(0.07, 2.89, 0.63, 7.38, 5.93, 0.43, WHITE), 0, 0, -0.12),
      ...[0, 1, 2].map((i) => rot(box(-0.43, 6 + i * 0.71, 0.88, 5 - i * 0.64, 0.23, 0.16, K.GREY), 0, 0, -0.12)),
      box(0, 0.05, 1, 9.11, 4.71, 0.62, SKY),
      K.panel(
        0,
        2,
        1.41,
        [
          [-4.53, -1.89],
          [4.53, -1.89],
          [0, 1.48],
        ],
        0.28,
        K.BLUE,
      ),
      ...sides.map((s) =>
        tube(
          [
            [4.41 * s, 4.56, 1.42],
            [0, 2.14, 1.42],
          ],
          0.23,
          WHITE,
        ),
      ),
      K.heart(0, 2.54, 1.74, 1.38),
    ],
  },
  shirt: {
    kind: 'still',
    emoji: '👕',
    yaw: 0.12,
    boxes: [
      K.cyl(0, 0, 0, 5, 0.57, K.TAN),
      K.cyl(0, 0.46, 0, 0.52, 8.36, K.BROWN),
      tube(
        [
          [0, 8, 0],
          [0, 9.36, 0],
          [0.91, 10.08, 0],
          [0.81, 10.99, 0],
          [0, 11.43, 0],
          [-0.79, 11.03, 0],
          [-0.99, 10.4, 0],
        ],
        0.39,
        K.BROWN,
      ),
      soft(0, 1.96, 0, 5.46, 6.97, 2.24, TEAL, 0.43),
      ...sides.flatMap((s) => [
        rot(box(s * 3.07, 5.64, 0, 2.62, 3, 2.07, TEAL), 0, 0, s * 0.62),
        rot(box(s * 3.77, 5.46, 0, 2.23, 0.53, 2.15, K.MINT), 0, 0, s * 0.62),
      ]),
      oval(0, 7.75, 1.04, 2.86, 2.19, 0.5, K.MINT),
      oval(0, 8.15, 1.14, 2.28, 1.79, 0.48, K.DARKBLUE),
      K.star(0, 5.22, 1.21, 1.71, YELLOW),
      box(0, 2.28, 1.11, 5, 0.34, 0.22, K.MINT),
    ],
  },
  coil: {
    kind: 'still',
    emoji: '➰',
    boxes: [
      tube(
        Array.from({ length: 97 }, (_, i) => {
          const a = (i * Math.PI) / 12;
          return [3.1 * Math.cos(a), 0.59 + i * 0.103, 3.1 * Math.sin(a)];
        }),
        1.18,
        K.BLUE,
        10,
      ),
      ball(3.1, 0, 0, 1.18, YELLOW),
      ball(3.1, 9.888, 0, 1.18, YELLOW),
    ],
  },
};
