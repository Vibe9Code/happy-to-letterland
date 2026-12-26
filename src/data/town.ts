import type { WordEntry } from '../types';
import { FRIENDS, type FriendId } from './friends';
import { letterBoxes, MYSTERY } from './models/letters';
import { SET_1 } from './models/set1';
import { SET_2 } from './models/set2';
import { SET_3 } from './models/set3';
import { SET_4 } from './models/set4';
import { SET_5 } from './models/set5';
import { WORDS_BY_ID } from './words';
import { WHITE, INK, RED, YELLOW, GOLD, GREEN, DARKGREEN, BLUE, SKY, PINK, BROWN, DARKBROWN, TAN, CREAM, GREY, DARKGREY, LIGHT, box, pair, eyes, legs, ball, cyl, oval, type Box, type Kind, type Model } from './models/kit';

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

/** The friends as little cube pals (one of them strolls around the town). */
export function friendBoxes(id: FriendId): Box[] {
  const f = FRIENDS[id];
  const fur = f.fur ?? '#ffb3c7';
  const ear = f.ear ?? '#ff7fa8';
  return [
    ...legs(1.3, 1.2, 1.4, ear, 1.2),
    box(0, 1.4, -0.4, 4, 2.6, 4, fur),
    box(0, 3.6, 0.8, 4.6, 4, 3.6, fur),
    box(0, 3.8, 2.8, 2.6, 1.6, 0.8, f.muzzle ?? '#ff9dbb'),
    box(0, 4.8, 3.3, 1, 0.7, 0.3, INK),
    ...eyes(0, 5.9, 2.7, 1.1),
    ...(f.ears === 'floppy' ? pair(2.7, 4.6, 0.8, 1.1, 3.2, 1.8, ear) : pair(1.6, 7.6, 0.8, 1.4, 1.8, 1.2, ear)),
    box(0, 3.3, 1, 4.8, 0.7, 3.8, f.scarf ?? BLUE),
    box(0, 3, -2.8, 0.8, 2.2, 0.8, ear),
  ];
}

/* ---------- which word becomes what ---------- */

/** What a word also counts as for the secret pairs. (These words used to share one model.) */
const COUNTS_AS: Record<string, string> = {
  crew: 'boat',
  cruise: 'boat',
  songbird: 'bird',
  birdhouse: 'house',
  thunderstorm: 'storm',
  lightning: 'storm',
  rainy: 'storm',
  cloudy: 'cloud',
  earthworm: 'worm',
  barked: 'dog',
  horseback: 'horse',
  cornfield: 'field',
  bluebell: 'bell',
  cupcake: 'cake',
  fruitcake: 'cake',
  birthday: 'cake',
  launch: 'rocket',
  home: 'house',
};

/** Words nobody can draw. They become the word itself, in cube letters. */
const LETTER_WORDS = new Set(
  'could would should was were very who why when where what how there their they into come because instead her'.split(' '),
);

const OWN: Record<string, Model> = { ...SET_1, ...SET_2, ...SET_3, ...SET_4, ...SET_5 };
const spelled = new Map<string, Model>();

function letterModel(id: string, word: string): Model {
  let m = spelled.get(id);
  if (!m) {
    const e: WordEntry | undefined = WORDS_BY_ID[id];
    spelled.set(id, (m = { kind: 'still', emoji: '🔤', boxes: letterBoxes(e?.teachChunks ?? [word], e?.heartChunks ?? []) }));
  }
  return m;
}

const PRESENT: Model = { kind: 'still', emoji: '🎁', yaw: 0.4, boxes: MYSTERY };

export function wordFor(id: string): string {
  return id.startsWith('piece:') ? id.slice(6) : (WORDS_BY_ID[id]?.word ?? id.split('#')[0]);
}

export interface Look {
  /** Model key: "cow", "piece:tree", "letters:was" or "present" */
  key: string;
  /** What it is in the secret pairs */
  role: string;
  kind: Kind;
  /** Only for lists without pictures */
  emoji: string;
  model: Model;
}

/** True for words that are shown as cube letters. */
export function isLetters(id: string): boolean {
  if (id.startsWith('piece:')) return false;
  const word = wordFor(id);
  return LETTER_WORDS.has(word) || !Object.hasOwn(OWN, word.toLowerCase());
}

/** How a saved thing looks. `hidden`: cube letters wait in a present, so they do not give the spelling away. */
export function lookFor(id: string, hidden = false): Look {
  if (id.startsWith('piece:')) {
    const name = PIECES[id.slice(6)] ? id.slice(6) : 'tree';
    const model = PIECES[name];
    return { key: `piece:${name}`, role: `piece:${name}`, kind: model.kind, emoji: model.emoji, model };
  }
  const word = wordFor(id).toLowerCase();
  if (isLetters(id)) {
    const model = hidden ? PRESENT : letterModel(id, word);
    return { key: hidden ? 'present' : `letters:${id}`, role: word, kind: model.kind, emoji: model.emoji, model };
  }
  const model = OWN[word];
  return { key: word, role: COUNTS_AS[word] ?? word, kind: model.kind, emoji: model.emoji, model };
}

/* ---------- secret friends: two things side by side set off a surprise ---------- */

export type SecretMove = 'sweep' | 'rain' | 'dance' | 'launch' | 'jump' | 'sing' | 'love';

export interface Secret {
  id: string;
  /** Model keys. The first one "does" the trick. */
  a: string;
  b: string;
  move: SecretMove;
  /** What the little bits flying around look like */
  bits: string;
  line: string;
}

export const SECRETS: Secret[] = [
  { id: 'sweep', a: 'monkey', b: 'broom', move: 'sweep', bits: '✨', line: 'The monkey is sweeping up! Swish, swish!' },
  { id: 'milk', a: 'cloud', b: 'cow', move: 'rain', bits: '🥛', line: 'It is raining milk! Moo!' },
  { id: 'snakedance', a: 'snake', b: 'trombone', move: 'dance', bits: '🎵', line: 'Toot toot! The snake is doing a snake dance!' },
  { id: 'blastoff', a: 'rocket', b: 'astronaut', move: 'launch', bits: '🔥', line: 'Three, two, one, blast off!' },
  { id: 'bone', a: 'dog', b: 'bone', move: 'jump', bits: '💕', line: 'Woof! A bone! The puppy is so happy!' },
  { id: 'splash', a: 'goldfish', b: 'piece:pond', move: 'jump', bits: '💦', line: 'Splash! The fish jumped in the pond!' },
  { id: 'song', a: 'bird', b: 'piece:tree', move: 'sing', bits: '🎶', line: 'Tweet tweet! The bird is singing in the tree!' },
  { id: 'butterfly', a: 'butterfly', b: 'flower', move: 'love', bits: '🌸', line: 'The butterfly loves the flower!' },
  { id: 'cheese', a: 'mouse', b: 'cake', move: 'dance', bits: '😋', line: 'Nibble, nibble! The mouse found the cake!' },
  { id: 'hop', a: 'horse', b: 'piece:fence', move: 'jump', bits: '⭐', line: 'Neigh! Watch the horse jump!' },
  { id: 'dingdong', a: 'bell', b: 'church', move: 'sing', bits: '🔔', line: 'Ding dong! Ding dong!' },
  { id: 'moonwalk', a: 'owl', b: 'piece:lamp', move: 'dance', bits: '🌟', line: 'Twit twoo! The owl is having a disco!' },
  // Critters come over to a thing within 3 tiles of their home.
  { id: 'dewboat', a: 'critter:dew', b: 'boat', move: 'jump', bits: '💦', line: 'Dew is a sailor! Splash!' },
  { id: 'coiljump', a: 'critter:coil', b: 'cake', move: 'launch', bits: '🍰', line: 'Boing! Coil jumped over the cake!' },
  { id: 'feathersing', a: 'critter:feather', b: 'trombone', move: 'sing', bits: '🎵', line: 'Feather plays the trombone! Toot!' },
  { id: 'boltbike', a: 'critter:bolt', b: 'bike', move: 'sweep', bits: '💨', line: 'Zoom! Bolt is super fast!' },
  { id: 'honeywasp', a: 'critter:honey', b: 'wasp', move: 'love', bits: '🍯', line: 'Honey and the wasp share the honey!' },
  { id: 'curlhop', a: 'critter:curl', b: 'piece:fence', move: 'jump', bits: '💤', line: 'One sheep! Two sheep! Curl jumps the fence!' },
  { id: 'stormcorn', a: 'critter:storm', b: 'popcorn', move: 'dance', bits: '🍿', line: 'Pop pop pop! Storm makes popcorn!' },
  { id: 'midnightlamp', a: 'critter:midnight', b: 'lighthouse', move: 'dance', bits: '🌟', line: 'Midnight dances in the light!' },
  { id: 'pawball', a: 'critter:paw', b: 'ball', move: 'jump', bits: '🐾', line: 'Paw caught the ball!' },
  { id: 'cupcakeparty', a: 'critter:cupcake', b: 'popcorn', move: 'love', bits: '🎉', line: 'Cupcake is having a party!' },
  { id: 'jam', a: 'strawberry', b: 'bread', move: 'love', bits: '💖', line: 'Yum! Strawberry jam sandwich!' },
];
