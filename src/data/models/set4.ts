import * as K from './kit';
const { box, soft, rot, oval, ball, disc, cyl, tube, sides, RED, ORANGE, GOLD, YELLOW, WHITE, TEAL, INK, SKY, CREAM, BROWN } = K;
function leaf(x: number, y: number, z: number, h: number, a: number, c: string) {
  const k = h / 2;
  return rot(
    K.panel(
      x,
      y + k,
      z,
      [
        [0, 1.2],
        [-0.35, 0.41],
        [-0.88, 0.69],
        [-0.7, 0.06],
        [-1, -0.09],
        [-0.16, -0.55],
        [0, -1],
        [0.16, -0.55],
        [1, -0.09],
        [0.7, 0.06],
        [0.88, 0.69],
        [0.35, 0.41],
      ].map(([u, v]) => [u * k, v * k]),
      0.27,
      c,
    ),
    0,
    0,
    a,
  );
}
export const SET_4: Record<string, K.Model> = {
  fall: {
    kind: 'plant',
    emoji: '🍂',
    yaw: 0.18,
    boxes: [
      oval(0, 0, 0, 9.72, 1.29, 7.72, '#c4c461', 16),
      cyl(-0.7, 0.69, 0, 1.91, 7.42, BROWN, 1.02),
      ...sides.map((s) =>
        tube(
          [
            [-0.7, 4.22, 0],
            [-0.7 + 1.42 * s, 5.71, 0],
            [-0.7 + s * 2.34, 7.17, 0],
          ],
          0.91,
          BROWN,
        ),
      ),
      soft(-0.71, 6.61, -0.49, 6.71, 4.96, 5.3, ORANGE, 1.66),
      oval(-2.54, 5.92, 0, 4.72, 4.68, 5.44, RED, 16),
      oval(1.27, 7.03, 0, 5.3, 4.77, 5.72, GOLD, 16),
      oval(-1, 8.72, 0, 5.81, 4.59, 5.3, ORANGE, 16),
      leaf(-2.41, 8.14, 2.73, 1.91, 0.84, YELLOW),
      leaf(0.63, 9.22, 2.72, 1.72, -0.68, RED),
      leaf(3.72, 4.78, 1, 2.18, -0.79, RED),
      leaf(2.23, 2.82, 1.26, 2.03, 1.18, ORANGE),
      leaf(-3.31, 2.46, 0.48, 1.87, 0.66, GOLD),
      ...[-2.51, 0.11, 2.46].map((x, i) => rot(oval(x, 0.41, 1.63, 1.24, 1.91, 0.57, [ORANGE, RED, GOLD][i]), 1.32, i - 0.72)),
    ],
  },
  snowy: {
    kind: 'still',
    emoji: '⛄',
    boxes: [
      ball(0, 0, 0, 6.32, WHITE, 16),
      ball(0, 5, 0, 5.16, WHITE, 16),
      ...sides.flatMap((s) => [
        tube(
          [
            [s * 2, 4, 0],
            [s * 4.42, 5.8, 0],
            [s * 4.54, 6.75, 0],
          ],
          0.48,
          BROWN,
        ),
        ball(s * 0.97, 7.48, 2.29, 0.68, INK, 8),
      ]),
      rot(cyl(0, 5.79, 3.22, 1, 2.46, ORANGE, 0), 1.57),
      cyl(0, 5.13, 0, 5.12, 1.09, RED),
      rot(box(1.25, 3.16, 2.48, 1.17, 2.78, 0.74, RED), 0, 0, 0.21),
      cyl(0, 9.32, 0, 5.78, 0.55, TEAL),
      cyl(0, 9.84, 0, 3.92, 2.49, TEAL),
      cyl(0, 9.98, 0, 4, 0.6, RED),
      ...[0, 1].map((i) => ball(0, 2.31 + i * 1.44, 3.01, 0.74, INK)),
    ],
  },
  weather: {
    kind: 'still',
    emoji: '🌦️',
    yaw: 0.22,
    boxes: [
      ...K.water(),
      ...[RED, GOLD, K.GREEN, K.BLUE].map((c, i) =>
        tube(
          Array.from({ length: 17 }, (_, j) => {
            const a = (Math.PI * j) / 16,
              r = 4.41 - i * 0.64;
            return [r * Math.cos(a), 5.31 + r * Math.sin(a), -1];
          }),
          0.74,
          c,
        ),
      ),
      disc(-2.33, 6.42, 0, 4.28, 0.92, YELLOW),
      ...K.cloud(1.31, 4.59, 0.47, 0.98),
      ...K.cloud(-2.59, 4.49, 0.34, 0.64),
      ...[-2.41, -0.76, 1, 2.56].map((x, i) => rot(oval(x, 1.32 + (i % 2), 0.56, 0.73, 1.73, 0.73, K.BLUE), 0, 0, -0.34)),
    ],
  },
  traffic: {
    kind: 'still',
    emoji: '🚦',
    yaw: 0.1,
    boxes: [
      box(0, 0, 0, 9.76, 0.61, 6.42, K.DARKGREY),
      cyl(-2.44, 0.6, -0.89, 0.79, 4.66, INK),
      soft(-2.44, 4.27, -0.89, 3.82, 8.5, 2.37, INK, 0.54),
      ...[K.GREEN, YELLOW, RED].map((c, i) => disc(-2.44, 4.76 + i * 2.5, 0.42, 2.13, 0.68, c)),
      soft(1.31, 1.29, 1.11, 6.97, 2.21, 3.52, K.BLUE),
      soft(1.21, 2.85, 1.11, 4.26, 2.27, 3.31, K.BLUE),
      box(1.21, 3.44, 2.74, 3.44, 1.24, 0.32, SKY),
      box(1.21, 3.4, 2.95, 0.28, 1.32, 0.15, K.BLUE),
      ...sides.flatMap((s) => K.shift(K.wheel(1.31 + s * 2, 2.88, 1.99), 0, 0.6, 0)),
    ],
  },
  home: {
    kind: 'still',
    emoji: '🏡',
    boxes: [
      soft(0, 0, 0, 9.71, 0.71, 9.24, K.GREEN),
      box(0, 0.67, -0.51, 7.82, 5.57, 5.92, CREAM),
      K.panel(
        0,
        7,
        -0.51,
        [
          [-3.9, -0.95],
          [3.9, -0.95],
          [0, 2.51],
        ],
        5.9,
        CREAM,
      ),
      ...sides.map((s) => rot(soft(2.13 * s, 7.27, -0.52, 6.31, 1.02, 7.12, RED, 0.32), 0, 0, -s * 0.69)),
      box(-2.57, 7, -2, 1.27, 2.83, 1.47, BROWN),
      K.heart(0, 7, 2.62, 1.16),
      soft(-1.29, 0.67, 2.54, 2.57, 4.31, 0.48, TEAL),
      ball(-0.58, 2.17, 2.87, 0.49, YELLOW),
      box(1.75, 2.33, 2.54, 2.43, 2.38, 0.51, BROWN),
      ...K.windows([1.75], 2.54, 2.71, 2, 1.94),
      box(1.75, 2.48, 2.94, 0.21, 2.01, 0.18, BROWN),
      box(-1.29, 0.66, 3.58, 2.81, 0.27, 1.86, K.TAN),
      cyl(3.39, 0.65, 3.82, 0.34, 2, BROWN),
      soft(3.39, 2.27, 3.82, 1.97, 1.38, 1.54, RED),
      box(3.39, 2.94, 4.6, 1.26, 0.21, 0.18, INK),
    ],
  },
};
