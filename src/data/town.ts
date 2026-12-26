import type { WordEntry } from '../types';
import { letterBoxes, MYSTERY } from './models/letters';
import { SET_1 } from './models/set1';
import { SET_2 } from './models/set2';
import { SET_3 } from './models/set3';
import { SET_4 } from './models/set4';
import { SET_5 } from './models/set5';
import { WORDS_BY_ID } from './words';
import { PIECES } from './models/pieces';
import type { Kind, Model } from './models/kit';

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
