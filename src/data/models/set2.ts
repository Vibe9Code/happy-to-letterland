import * as K from './kit';
const { cyl, disc, ball, oval, box, rot, tube, sides, CREAM, WHITE, ORANGE, GOLD, YELLOW, RED, TEAL, BROWN } = K;
export const SET_2: Record<string, K.Model> = {
  coin: {
    kind: 'still',
    emoji: '🪙',
    yaw: -0.13,
    boxes: [
      disc(0, 0, 0, 8.8, 1.34, '#d47a23', 32),
      disc(0, 0.04, 0.54, 8.72, 0.55, YELLOW, 32),
      disc(0, 0.61, 0.83, 7.58, 0.17, '#e48a1a', 32),
      disc(0, 0.84, 0.95, 7.12, 0.16, GOLD, 32),
      K.star(0, 4.25, 1.12, 3.04, '#d77a21'),
      K.star(0, 4.46, 1.22, 2.91, K.LIGHT),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return ball(Math.sin(a) * 3.93, 4.29 + Math.cos(a) * 3.93, 0.82, 0.21, CREAM, 8);
      }),
      K.spark(-2.71, 7.53, 1.41, 1.12, WHITE),
      K.spark(3.81, 3.11, 1, 0.65, WHITE),
    ],
  },
  soup: {
    kind: 'still',
    emoji: '🍲',
    boxes: [
      cyl(0, 0, 0, 4.6, 0.62, TEAL),
      cyl(0, 0.47, 0, 4.66, 3.32, TEAL, 8.66),
      cyl(0, 3.53, 0, 8.83, 0.51, CREAM),
      cyl(0, 3.99, 0, 8.07, 0.12, ORANGE),
      oval(-1, 4.05, 0.8, 1.67, 0.18, 0.97, CREAM),
      ...[-2, -0.1, 1.3].map((x, i) => K.leaf(x, 3.72, i - 1, 1.14, 1.12, K.GREEN)),
      rot(box(2.23, 3, -1, 0.66, 5.19, 0.43, K.GREY), 0, 0, -0.53),
      ball(3.46, 7.29, -1, 0.83, K.GREY),
      ...sides.map((s) =>
        tube(
          [
            [s, 4.92, 0],
            [s - 0.36, 5.68, 0],
            [s + 0.2, 6.63, 0],
            [s - 0.11, 7.47, 0],
          ],
          0.32,
          WHITE,
        ),
      ),
    ],
  },
  cupcake: {
    kind: 'still',
    emoji: '🧁',
    boxes: [
      cyl(0, 0, 0, 4.85, 3.93, K.PINK, 6.76),
      ...Array.from({ length: 14 }, (_, i) => {
        const a = (i * Math.PI) / 7;
        return tube(
          [
            [2.4 * Math.cos(a), 0.1, 2.4 * Math.sin(a)],
            [3.37 * Math.cos(a), 3.87, 3.37 * Math.sin(a)],
          ],
          0.39,
          '#ffbad1',
        );
      }),
      oval(0, 3.38, 0, 7.3, 2.2, 6.99, BROWN, 16),
      ...[0, 1, 2].map((i) => rot(oval(i * 0.19, 4.39 + i * 1.04, 0, 7.3 - i * 1.93, 2.2, 7.1 - i * 1.89, CREAM, 16), 0, 0, 0.12)),
      ball(0.54, 7.69, 0, 2.19, RED, 16),
      tube(
        [
          [0.55, 9.6, 0],
          [0.9, 10.41, 0],
          [1.63, 10.88, 0],
        ],
        0.21,
        BROWN,
      ),
      K.leaf(-0.44, 9.19, 0, 1.85, 1.16),
      ball(0.21, 9.01, 0.94, 0.37, WHITE, 8),
      ...sides.flatMap((s) => [rot(box(s * 1.83, 5.29, 2.99, 0.32, 0.75, 0.29, RED), 0, 0, s * 0.56), ball(s * 0.91, 6.39, 2.53, 0.42, TEAL, 8)]),
    ],
  },
  honey: {
    kind: 'still',
    emoji: '🍯',
    boxes: [
      cyl(0, 0, 0, 5, 0.84, BROWN),
      oval(0, 0.19, 0, 7.74, 6.92, 7.74, GOLD, 16),
      cyl(0, 5.57, 0, 5.41, 1.1, BROWN),
      cyl(0, 6.34, 0, 6.15, 0.73, YELLOW),
      cyl(0, 7, 0, 5.36, 0.15, ORANGE),
      ...[-1.42, -0.68, 0.97].map((x, i) => oval(x, 4.74 + i * 0.46, 2.84, 0.93, 2.34 - i * 0.46, 0.89, YELLOW)),
      disc(0, 1.51, 3.73, 3.26, 0.25, CREAM, 6),
      oval(0, 2.46, 3.9, 1.14, 1.34, 0.25, GOLD),
      oval(1, 7.04, 0, 1.64, 0.35, 1.52, GOLD),
      rot(cyl(1.58, 6, 0, 0.54, 5, BROWN), 0, 0, -0.43),
      ...[0, 1, 2, 3].map((i) => rot(cyl(2.06 + i * 0.23, 9.36 + i * 0.49, 0, 2, 0.38, K.TAN), 0, 0, -0.43)),
    ],
  },
  fireplace: {
    kind: 'still',
    emoji: '🔥',
    boxes: [
      box(0, 0, 0, 9.72, 0.89, 4.93, K.DARKGREY),
      box(0, 0.85, -1, 8.69, 6.52, 1.52, K.INK),
      ...sides.flatMap((s) => Array.from({ length: 5 }, (_, i) => box(3.47 * s, 0.86 + i * 1.19, 0, 1.95, 1.16, 3.72, i % 2 ? K.DARKRED : RED))),
      box(0, 6.71, 0, 8.95, 1.31, 3.81, RED),
      box(0, 8, 0, 9.74, 0.74, 4.44, BROWN),
      ...K.flame(0, 1, 0.51),
      ...sides.map((s) => rot(box(1 * s, 1, 1.55, 2.77, 0.85, 0.92, BROWN), 0, 0, s * 0.23)),
      disc(0, 8.67, 0, 2.91, 1.38, TEAL),
      disc(0, 8.94, 0.73, 2.37, 0.21, CREAM),
      tube(
        [
          [0, 11, 0.92],
          [0, 10, 0.92],
          [0.65, 10.36, 0.92],
        ],
        0.18,
        K.INK,
      ),
    ],
  },
};
