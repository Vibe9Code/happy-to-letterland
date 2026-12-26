import { ball, cyl, oval, rot, sides, plush, soft, tube, INK, PINK, PLUM, RED, SKY, WHITE, YELLOW, type Box, type V } from './kit';

/** A ball placed by its true centre. */
const orb = (x: number, y: number, z: number, d: number, c: string, steps = 8) => ball(x, y - d / 2, z, d, c, steps);
/** The same parts on the left (s = -1) and the right (s = 1). */
const both = (part: (s: number) => Box[]): Box[] => sides.flatMap(part);
/** An oval leaning in the picture plane. */
const tilted = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, lean: number, steps = 8) =>
  rot(oval(x, y, z, w, h, d, c, steps), 0, 0, lean);

/** The face all friends share: eyes E high on the front plane F, at x = ±a, with glints and cheeks. */
const friendFace = (E: number, F: number, a = 1.35, cheekX = a + 0.78): Box[] =>
  both((s) => [
    oval(s * a, E - 0.7, F, 1.16, 1.4, 0.68, INK, 12),
    orb(s * a + 0.16, E + 0.25, F + 0.29, 0.5, WHITE),
    oval(s * cheekX, E - 1.18, F - 0.1, 1, 0.6, 0.5, PINK, 8),
  ]);
const smile = (E: number, F: number, c = PLUM) =>
  tube(
    [
      [-0.72, E - 1.08, F],
      [-0.42, E - 1.31, F],
      [0, E - 1.42, F],
      [0.42, E - 1.31, F],
      [0.72, E - 1.08, F],
    ],
    0.4,
    c,
  );

const standardFeet = (c: string): Box[] => sides.map((s) => oval(s * 1.08, 0, 0.45, 1.95, 1.25, 2.45, c, 8));
const fourPaws = (x: number, z: number, c: string): Box[] =>
  both((s) => [soft(s * x, 0, z, 1.45, 1.7, 1.65, c, 0.52), soft(s * x, 0, -z, 1.45, 1.7, 1.65, c, 0.52)]);

const WOOL = '#fff5f9',
  WOOL_SHADE = '#ffe3ee',
  CHARCOAL = '#5b5566',
  VIOLET = '#9b7bf0',
  INDIGO = '#3b3f78',
  DUSK = '#565ba0',
  AQUA = '#8fe3dc',
  FOAM = '#d8fbf7',
  FIN = '#4fc4ba',
  GINGER = '#f7b267',
  QUILL = '#f0b070',
  ICING = '#ffb3d9';

/** Critter models, by critter id. */
export const CRITTERS_2: Record<string, Box[]> = {
  curl: [
    ...fourPaws(1.67, 1.58, CHARCOAL),
    // short legs close the daylight between the paws and the round fleece
    ...both((s) => [cyl(s * 1.55, 1.4, 1.5, 1.15, 1.6, CHARCOAL, 1.15, 8), cyl(s * 1.55, 1.4, -1.5, 1.15, 1.6, CHARCOAL, 1.15, 8)]),
    oval(0, 1.25, -0.69, 6.78, 5.7, 6.52, WOOL, 12),
    ...both((s) => [
      orb(s * 2.53, 4.1, -1.56, 2.35, WOOL_SHADE),
      orb(s * 2.53, 4.26, 0.14, 2.35, WOOL_SHADE),
      orb(s * 1.13, 6, -1.05, 2.95, WOOL),
    ]),
    orb(0, 4.21, -3.57, 1.92, WOOL),
    plush(0, 3.11, 2.52, 4.95, 4.42, 3.32, CHARCOAL, 1.12),
    ...friendFace(5.46, 4.18, 1.03, 1.61),
    oval(0, 4.22, 4.17, 0.95, 0.65, 0.56, PINK, 8),
    smile(5.17, 4.24, '#ffb3c7'),
    ...sides.map((s) => tilted(s * 2.68, 5.14, 2.31, 2.2, 1.14, 1.44, CHARCOAL, s * 0.25)),
    // the fringe, with one curl hanging a little to the right
    ...sides.map((s) => orb(s * 1.18, 7.27, 2.13, 2.28, WOOL)),
    orb(0.36, 7.24, 3.16, 2.16, WOOL),
  ],
  storm: [
    ...standardFeet('#7b5bd6'),
    oval(0, 0.62, -0.45, 5, 4.6, 4.8, VIOLET, 12),
    oval(0, 1, 1.7, 3.2, 3, 1, '#e6dcff', 12),
    plush(0, 3.6, 0.5, 6.4, 5.4, 5, VIOLET, 1.35),
    ...friendFace(6.45, 3),
    oval(0, 4.12, 3, 3.65, 1.95, 1.76, '#b8a0ff', 12),
    orb(0, 4.5, 3.69, 0.8, PLUM),
    ...both((s) => [
      orb(s * 0.72, 5.33, 3.76, 0.56, INK),
      rot(cyl(s * 1.72, 8.6, 0.3, 1.36, 2, YELLOW, 0.55, 12), 0, 0, -s * 0.24),
      tilted(s * 3.3, 2.92, -1.3, 1.88, 3.7, 1.4, PINK, -s * 0.53, 12),
      tilted(s * 3.5, 2.5, -1.3, 1.65, 2.45, 1.3, PINK, -s * 0.82),
    ]),
    tube(
      [
        [0, 2, -1.9],
        [0.54, 1.66, -3.32],
        [1.6, 2.3, -3.96],
      ],
      1.63,
      VIOLET,
    ),
    orb(1.6, 2.3, -3.96, 1.42, YELLOW),
    orb(0, 4.43, -2.04, 1.15, YELLOW),
    orb(0.31, 2.92, -3.15, 1.15, YELLOW),
  ],
  midnight: [
    oval(0, 0, 0, 4, 4, 3.55, INDIGO, 12),
    oval(0, 0.42, 1.48, 2.9, 2.4, 0.85, '#6d73b8', 12),
    plush(0, 2.3, 0.45, 5.6, 4.86, 4.4, INDIGO, 1.23),
    ...friendFace(4.94, 2.65, 1.2),
    oval(0, 3.11, 2.65, 1.8, 0.92, 0.64, PLUM, 12),
    ...both((s) => [
      oval(s * 0.54, 3.04, 2.92, 0.56, 0.85, 0.5, WHITE, 8),
      tilted(s * 1.86, 6, 0.4, 1.85, 3.5, 1.65, INDIGO, -s * 0.28, 12),
      tilted(s * 1.94, 6.81, 1.02, 1, 2, 0.6, PINK, -s * 0.28),
      tilted(s * 3.2, 2.2, -0.88, 2.1, 4.15, 1.3, DUSK, -s * 0.74, 12),
      tilted(s * 2.78, 1.54, -0.88, 1.6, 3.1, 1.2, DUSK, -s * 0.42),
    ]),
    // crescent: a yellow ball with an indigo bite taken from its upper right
    orb(0, 6.57, 2.44, 1.56, YELLOW, 12),
    orb(0.42, 6.86, 2.62, 1.3, INDIGO, 12),
  ],
  cloudy: [
    oval(0, 0, 0.46, 5.56, 2.92, 5.54, FOAM, 12),
    plush(0, 0.44, 0.28, 6.44, 5.94, 5.92, AQUA, 1.63),
    oval(0, 0.92, 2.85, 4.14, 2.14, 0.92, FOAM, 12),
    ...friendFace(4.18, 3.24, 1.44),
    oval(0, 2.27, 3.32, 1.54, 1.17, 0.88, PINK, 12),
    orb(0, 2.88, 3.69, 0.54, PLUM),
    ...both((s) => [tilted(s * 3.58, 2, 0, 1.68, 3.6, 2.68, FIN, -s * 0.56, 12), orb(s * 1.78, 6.17, 1.12, 0.97, FIN)]),
    rot(oval(0, 5.7, -0.48, 1.18, 2.44, 3.68, FIN, 12), -0.33),
    ...sides.map((s) => rot(oval(0, 2.05 + s * 0.93, -3.34, 1.34, 2.8, 2.88, FIN, 12), -s * 0.55)),
  ],
  paw: [
    ...fourPaws(1.43, 1.62, WHITE),
    ...sides.map((s) => cyl(s * 1.43, 1.4, 1.62, 1.25, 2.3, GINGER, 1.25, 8)), // front legs, up into the chin
    oval(0, 1, -0.63, 4.85, 4.08, 5.59, GINGER, 12),
    plush(0, 3.46, 1.28, 6.05, 4.98, 4.58, GINGER, 1.23),
    ...friendFace(6.19, 3.57),
    ...sides.map((s) => oval(s * 0.6, 4.08, 3.58, 1.79, 1.48, 1.24, WHITE, 12)),
    orb(0, 5.19, 4.1, 0.82, '#ff7fa8'),
    ...both((s) => [
      rot(cyl(s * 2.07, 7.78, 1.22, 2.46, 2.44, GINGER, 0.52, 12), 0, 0, -s * 0.27),
      tilted(s * 2.21, 8.19, 1.93, 1.22, 1.38, 0.6, PINK, -s * 0.27),
    ]),
    oval(0, 7.13, 3.22, 0.84, 1.52, 0.85, '#d98a3a', 8),
    tube(
      [
        [0, 2.33, -2.46],
        [2.42, 3, -3.34],
        [3.81, 4.81, -3],
        [3.81, 6.42, -2.55],
        [3.04, 7.18, -2.25],
      ] as V[],
      1.32,
      GINGER,
    ),
    orb(3.04, 7.18, -2.25, 1.62, WHITE, 12),
  ],
  cupcake: [
    ...standardFeet('#f0c08a'),
    plush(0, 0.75, 0.38, 5.85, 4.58, 5, '#ffd9a8', 1.32),
    ...friendFace(3.42, 2.88, 1.24),
    oval(0, 1.38, 2.86, 2.6, 1.65, 1.68, '#fff0d2', 12),
    orb(0, 2.57, 3.62, 1.13, INK),
    ...both((s) => [
      orb(s * 2.6, 4.64, 1.93, 1.52, QUILL),
      tilted(s * 2.85, 1, -0.9, 1.5, 3.12, 2.6, QUILL, -s * 0.4),
      tilted(s * 1.44, 1.43, -2.01, 1.5, 3.12, 2.6, QUILL, -s * 0.4),
    ]),
    oval(0, 4.66, -0.32, 7.1, 2.8, 6.72, PINK, 12),
    oval(-0.32, 6.23, -0.32, 5, 2.6, 4.9, ICING, 12),
    oval(0.28, 7.7, -0.34, 3.08, 2, 3.38, PINK, 12),
    orb(0.68, 9.85, -0.35, 1.74, RED, 12),
    orb(-1.52, 6.24, 2.55, 0.74, YELLOW),
    orb(1.58, 6.05, 2.57, 0.74, SKY),
  ],
};
