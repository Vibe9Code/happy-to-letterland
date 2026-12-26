import { ball, cyl, oval, rot, sides, plush, soft, tube, INK, PINK, PLUM, RED, SKY, TAN, WHITE, YELLOW, ORANGE, CREAM, DARKGREY, GOLD, type Box, type V } from './kit';

/** A ball placed by its centre. */
const bead = (x: number, y: number, z: number, d: number, c: string) => ball(x, y - d / 2, z, d, c, 8);
/** An egg shape leaning sideways by `tilt`. */
const lean = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, tilt: number, steps = 8) =>
  rot(oval(x, y, z, w, h, d, c, steps), 0, 0, tilt);

/** The friends' shared eyes: eye centres at height `e` on the front plane `f`, `a` either side. */
const eyes = (e: number, f: number, a = 1.35, iris = INK): Box[] =>
  sides.flatMap((s) => [oval(s * a, e - 0.7, f, 1.16, 1.4, 0.68, iris, 12), bead(s * a + 0.16, e + 0.25, f + 0.29, 0.5, WHITE)]);
const cheeks = (x: number, y: number, z: number): Box[] => sides.map((s) => oval(s * x, y, z, 1, 0.6, 0.5, PINK, 8));
/** Eyes and cheeks. `sink` sets the cheeks further back on a narrow bevel. */
const face = (e: number, f: number, a = 1.35, sink = 0, iris = INK): Box[] => [
  ...eyes(e, f, a, iris),
  ...cheeks(a + 0.78, e - 1.18, f - 0.1 - sink),
];
const smile = (e: number, f: number, c = PLUM) =>
  tube(
    [
      [-0.72, e - 1.08, f],
      [-0.42, e - 1.31, f],
      [0, e - 1.42, f],
      [0.42, e - 1.31, f],
      [0.72, e - 1.08, f],
    ],
    0.4,
    c,
  );
const feet = (c: string) => sides.map((s) => oval(s * 1.08, 0, 0.45, 1.95, 1.25, 2.45, c, 8));
const paws = (x: number, z: number, c: string) => sides.flatMap((s) => sides.map((t) => soft(s * x, 0, t * z, 1.45, 1.7, 1.65, c, 0.52)));

/** The snail: long foot, round shell, and eyes up on two stalks. */
function dew(): Box[] {
  const pale = '#8fd0ff';
  return [
    oval(0, 0, 0, 4.8, 1.9, 8.9, SKY),
    oval(0, 0.93, -1.55, 6.4, 6.65, 6.6, '#4aa8f0', 16),
    plush(0, 0.86, 2.5, 5.64, 4.3, 3.55, SKY, 1.22),
    ...sides.flatMap((s) => [
      tube(
        [
          [s * 0.98, 4.68, 2.6],
          [s * 1.45, 6.75, 2.88],
        ],
        0.64,
        pale,
      ),
      bead(s * 1.45, 6.75, 2.88, 1.85, SKY),
      oval(s * 3, 2.4, -1.55, 0.82, 3.65, 3.7, pale, 8),
      bead(s * 3.36, 4.3, -1.5, 1.4, SKY),
    ]),
    ...eyes(6.75, 3.61, 1.45),
    ...cheeks(2, 2.8, 4.1),
    smile(4.31, 4.29),
  ];
}

/** The spring bug: a cuff above and below a bouncy coil with a hollow middle. */
function coil(): Box[] {
  const spring = Array.from({ length: 21 }, (_, i): V => {
    const t = (i * Math.PI) / 5;
    return [1.85 * Math.sin(t), 0.61 + 0.168 * i, -1.85 * Math.cos(t)];
  });
  return [
    cyl(0, 0, 0, 5, 0.85, ORANGE, 4.6, 12),
    tube(spring, 0.78, YELLOW),
    cyl(0, 3.72, 0, 4.5, 0.72, RED, 5, 12),
    plush(0, 4.12, 0, 6, 4.95, 4.8, '#4fc264', 1.25),
    ...face(6.8, 2.4, 1.28),
    oval(0, 5.03, 2.38, 1.52, 1.06, 0.6, PLUM, 8),
    ...sides.flatMap((s) => {
      const tip: V = [s * 1.65, 10.68 + s * 0.31, 0.22];
      return [tube([[s * 1.15, 8.8, 0], tip], 0.54, INK), bead(...tip, 1.32, PINK)];
    }),
  ];
}

/** The chick, one wing lifted to tickle with its plume. */
function feather(): Box[] {
  const butter = '#ffe27a';
  return [
    ...feet(ORANGE),
    oval(0, 0.55, -0.3, 5.5, 4.7, 5, butter),
    oval(0, 1, 1.86, 3.54, 2.85, 1, CREAM, 8),
    plush(0, 3, 0.3, 6.1, 4.95, 5, butter, 1.45),
    ...face(5.7, 2.8),
    oval(0, 4.32, 3, 1.72, 0.82, 1.55, ORANGE, 8),
    oval(0, 3.89, 2.96, 1.31, 0.64, 1.12, ORANGE, 8),
    lean(-2.92, 1.77, -0.36, 1.68, 3.34, 2.7, YELLOW, -0.32),
    lean(3.36, 3.06, -0.3, 1.68, 3.34, 2.7, YELLOW, -0.65),
    lean(0, 7.04, 0, 1.13, 2.94, 1.26, PINK, -0.43),
    lean(1, 8.27, 0, 1.94, 1.2, 1.18, '#ffb3d9', -0.32),
    rot(oval(0, 1.95, -2.55, 2.6, 1.6, 2.75, YELLOW, 8), 0.42),
  ];
}

/** The mole in a mortarboard, holding up its chalk. */
function chalk(): Box[] {
  const snow = '#f4f6fb',
    rose = '#ffb3c7',
    slate = '#39415a';
  return [
    ...paws(1.48, 1.45, rose),
    oval(0, 0.68, -0.62, 5.4, 4.8, 5.8, snow),
    plush(0, 2.72, 0.95, 6, 4.96, 4.6, snow, 1.28),
    ...face(5.54, 3.25),
    oval(0, 3.31, 3.24, 3.12, 1.96, 1.54, '#dfe6f2'),
    bead(0, 4.65, 3.94, 1.18, PINK),
    lean(-2.69, 1.1, 1.68, 1.85, 2.46, 2.15, rose, 0.48),
    // The raised mitten comes forward of the design, clear of the head, to hold the chalk.
    lean(3, 2.2, 2.55, 1.85, 2.46, 2.15, rose, -0.48),
    rot(cyl(3.54, 2.87, 2.7, 0.95, 3.16, WHITE, 0.95, 8), 0, 0, -0.32),
    cyl(0, 7, 0.52, 3.94, 0.94, slate, 3.94, 12),
    rot(soft(0, 7.8, 0.52, 6, 0.62, 5.4, slate), 0, 0.2),
    // The tassel hangs just outside the board's edge.
    tube(
      [
        [0, 8.45, 0.52],
        [3.15, 8.45, 0],
        [3.5, 7.07, 0],
      ],
      0.54,
      YELLOW,
    ),
  ];
}

/** The robot fox: visor, metal ears, signal bulb and a white-tipped brush. */
function bolt(): Box[] {
  return [
    ...paws(1.54, 1.68, DARKGREY),
    plush(0, 1.4, -0.65, 4.72, 3.4, 5.15, ORANGE, 1),
    plush(0, 4, 1, 6.25, 4.8, 4.8, ORANGE, 1.15),
    soft(0, 5.68, 3.34, 5.3, 2.12, 0.8, INK, 0.4),
    ...eyes(6.75, 3.72, 1.31, '#6ef0ff'),
    ...cheeks(2.05, 5.06, 3.26),
    oval(0, 4.36, 3.46, 3, 1.6, 1.66, WHITE),
    bead(0, 5.43, 4.24, 0.94, INK),
    ...sides.map((s) => rot(cyl(s * 2, 8.31, 0.8, 2.24, 2.42, DARKGREY, 0.55, 8), 0, 0, -s * 0.22)),
    tube(
      [
        [0, 8.58, 0],
        [0.42, 11, 0],
      ],
      0.56,
      DARKGREY,
    ),
    bead(0.42, 11, 0, 1.22, YELLOW),
    lean(0, 2.1, -3.35, 2.28, 3.22, 2.24, '#ffb870', 0.45),
    bead(-0.83, 5, -3.69, 1.62, WHITE),
  ];
}

/** The bear with a honey pot on one hip. */
function honey(): Box[] {
  const cinnamon = '#c98a4b',
    dark = '#a9713f',
    wheat = '#ffe0a8';
  return [
    ...feet(dark),
    oval(0, 0.65, -0.36, 5.44, 5.24, 4.6, cinnamon),
    oval(0, 1, 1.62, 3.55, 3.66, 1.02, wheat),
    plush(0, 4.68, 0.38, 6.28, 5, 4.8, cinnamon, 1.38),
    ...face(7.46, 2.78),
    // The inner ears sit a little forward of the design so they show.
    ...sides.flatMap((s) => [bead(s * 2.23, 9.39, 0.28, 2.13, dark), oval(s * 2.23, 8.94, 1.16, 1.24, 1.24, 0.62, TAN, 8)]),
    oval(0, 5.23, 2.78, 3, 1.94, 1.5, wheat),
    oval(0, 6.12, 3.45, 1.23, 0.85, 0.71, INK, 8),
    ...sides.map((s) => lean(s * 2.44, 2.04, 1, 1.66, 2.85, 2, cinnamon, -s * 0.41)),
    oval(2.63, 1.44, 2.92, 2.93, 2.96, 2.96, GOLD),
    cyl(2.63, 3.77, 2.92, 2.78, 0.58, CREAM, 2.78, 12),
    cyl(2.63, 3.94, 2.92, 2.14, 0.5, YELLOW, 2.14, 12),
    oval(2.63, 3, 4.24, 0.7, 1.42, 0.64, YELLOW, 8),
    bead(0, 2, -2.52, 1.52, cinnamon),
  ];
}

/** Critter models, by critter id. */
export const CRITTERS_1: Record<string, Box[]> = {
  dew: dew(),
  coil: coil(),
  feather: feather(),
  chalk: chalk(),
  bolt: bolt(),
  honey: honey(),
};
