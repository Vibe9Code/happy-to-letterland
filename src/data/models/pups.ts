import { FRIENDS, type FriendId } from '../friends';
import { INK, WHITE, PINK, YELLOW, ORANGE, PLUM, sides, ball, cyl, oval, rot, plush, soft, tube, type Box, type V } from './kit';

/** A ball placed by its centre. */
const bead = (x: number, y: number, z: number, d: number, color: string) => ball(x, y - d / 2, z, d, color, 8);

/** Eyes, glints and cheeks: eye line E on the front plane F. */
function friendFace(E: number, F: number, a = 1.35): Box[] {
  return sides.flatMap((s) => [
    oval(s * a, E - 0.7, F, 1.16, 1.4, 0.68, INK, 12),
    bead(s * a + 0.16, E + 0.25, F + 0.29, 0.5, WHITE),
    oval(s * (a + 0.78), E - 1.18, F - 0.1, 1, 0.6, 0.5, PINK, 8),
  ]);
}

/** Big head, face, egg body and two arms: all four friends stand like this. */
function body(fur: string): Box[] {
  return [
    plush(0, 3.7, 0.5, 6.4, 5.4, 5, fur, 1.35),
    ...friendFace(6.55, 3),
    oval(0, 0.55, 0, 4.3, 4, 3.6, fur, 12),
    ...sides.map((s) => rot(oval(s * 2.12, 1.45, 0.5, 1.35, 2.45, 1.55, fur, 8), 0, 0, s * 0.32)),
  ];
}

const feet = (w: number, h: number, d: number, color: string): Box[] => sides.map((s) => oval(s * 1.08, 0, 0.45, w, h, d, color, 8));

/** What the three dogs share, in their own colours from FRIENDS. */
function pup(id: FriendId): Box[] {
  const f = FRIENDS[id];
  const fur = f.fur!;
  const ear = f.ear!;
  const tail: V[] = [
    [1, 1.7, -1],
    [2, 1.75, -1.7],
    [2.8, 2, -2],
    [3.3, 2.45, -2],
    [3.5, 3.1, -2],
    [3.5, 4, -2],
  ];
  return [
    ...body(fur),
    ...feet(1.95, 1.25, 2.45, fur),
    oval(0, 4.12, 3, 3.36, 2.03, 1.55, f.muzzle!, 12),
    oval(0, 5.24, 3.7, 1.36, 0.94, 0.75, INK, 8),
    oval(0, 4.45, 3.59, 1.28, 0.9, 0.55, PLUM, 8),
    oval(0, 4.32, 3.76, 0.84, 0.8, 0.5, '#ff7a95', 8),
    soft(0, 3.03, 0.3, 4.9, 1, 4.1, f.scarf!, 0.48),
    soft(0, 1.88, 2.34, 1.62, 1.62, 0.65, f.tagColor!, 0.32),
    tube(tail, 1, ear),
    bead(...tail[tail.length - 1], 1, ear),
  ];
}

const floppyEars = (color: string): Box[] => sides.map((s) => rot(oval(s * 3.24, 4.55, 0.65, 2.05, 4.65, 3, color, 12), 0, 0, s * 0.24));

const biscuit = (): Box[] => [
  ...pup('biscuit'),
  ...floppyEars(FRIENDS.biscuit.ear!),
  // the blaze
  oval(0, 6.08, 2.76, 1.1, 2.81, 0.88, FRIENDS.biscuit.muzzle!, 8),
];

function pepper(): Box[] {
  const ear = FRIENDS.pepper.ear!;
  // the eye and glint over the patch sit a little further forward
  const onPatch = pup('pepper').map((b): Box => {
    const [x, y, z, w, h, d, color, ...rest] = b;
    return x > 1 && x < 1.6 && z >= 3 && (color === INK || color === WHITE) ? [x, y, z + 0.18, w, h, d, color, ...rest] : b;
  });
  return [
    ...onPatch,
    ...sides.flatMap((s) => [
      rot(cyl(s * 2, 8, 0.48, 2.5, 3, ear, 0.68, 12), 0, 0, -s * 0.26),
      rot(oval(s * 2.08, 8.78, 1.18, 1.28, 1.75, 0.72, '#f4b6c2', 8), 0, 0, -s * 0.26),
    ]),
    oval(1.35, 5.38, 2.88, 2.38, 2.38, 0.62, '#8794a6', 12),
  ];
}

function mochi(): Box[] {
  const f = FRIENDS.mochi;
  return [
    ...pup('mochi'),
    ...floppyEars(f.ear!),
    ...sides.map((s) => bead(s * 0.98, 8.86, 1.58, 1.54, f.fur!)),
    bead(0, 9.27, 1.48, 1.92, f.fur!),
    // the bow: two loops and a darker knot
    ...sides.map((s) => rot(soft(1.98 + s * 0.73, 8.48 - s * 0.22, 2, 1.34, 1.54, 1.1, f.scarf!, 0.5), 0, 0, -0.29 + s * 0.18)),
    bead(1.98, 9.24, 2.46, 1.04, '#e94292'),
  ];
}

function pip(): Box[] {
  const skin = '#ffb8cb';
  const inner = '#ff94b2';
  const teal = '#4fc3a1';
  const strap = '#2e8f73';
  const petal = Array.from({ length: 5 }, (_, i) => (i * Math.PI * 2) / 5);
  return [
    ...body(skin),
    ...feet(2, 1.3, 2.5, '#c9557a'),
    ...sides.flatMap((s) => [
      rot(cyl(s * 2.25, 8.18, 1, 2.65, 2.92, skin, 0.55, 8), 0, 0, -s * 0.48),
      rot(oval(s * 2.52, 8.95, 1.72, 1.2, 1.68, 0.62, inner, 8), 0, 0, -s * 0.48),
      oval(s * 0.57, 5, 3.71, 0.55, 0.8, 0.5, '#b8476a', 8),
      rot(soft(s * 1.24, 2.44, 1.65, 0.62, 1.48, 0.63, strap, 0.3), 0, 0, -s * 0.4),
      bead(s * 0.83, 2.86, 2.12, 0.56, YELLOW),
    ]),
    oval(0, 4.44, 3, 3.1, 1.99, 1.6, inner, 12),
    // smile on the lower snout: under it, the snout would hide the mouth
    tube(
      [
        [-0.65, 4.91, 3.55],
        [-0.35, 4.7, 3.57],
        [0, 4.62, 3.54],
        [0.35, 4.7, 3.57],
        [0.65, 4.91, 3.55],
      ],
      0.28,
      PLUM,
      6,
    ),
    // dungarees
    oval(0, 0.44, 0, 4.45, 2.34, 3.85, teal, 12),
    soft(0, 1.54, 1.73, 2.54, 1.7, 0.65, teal, 0.32),
    // the flower
    ...petal.map((a) => bead(-2.32 + 0.78 * Math.cos(a), 8.58 + 0.78 * Math.sin(a), 2.35, 1.32, YELLOW)),
    bead(-2.32, 8.58, 2.84, 1.14, ORANGE),
    tube(
      [
        [1, 1.6, -1.3],
        [1.8, 1.75, -1.95],
        [2.15, 2.35, -2],
        [1.95, 2.85, -2],
        [1.5, 2.95, -2],
        [1.2, 2.65, -2],
        [1.35, 2.3, -2],
      ],
      0.5,
      '#e5708f',
    ),
  ];
}

export const PUPS: Record<FriendId, Box[]> = {
  biscuit: biscuit(),
  pepper: pepper(),
  mochi: mochi(),
  pip: pip(),
};
