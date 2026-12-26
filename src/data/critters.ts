import type { PatternId } from '../types';
import type { Kind } from './models/kit';

/**
 * The critters who move into Word Town: our own cube creatures. Each belongs to one sound family and is
 * named after a real word of it (`id` is that word's id), so she can learn to spell her friends' names.
 * Their models are in models/critters1 and models/critters2.
 */
export interface Critter {
  id: string;
  name: string;
  family: PatternId;
  kind: Kind;
  /** Two words whose things must stand near its home… */
  needs: [string, string];
  /** …and HOME_BLOCKS blocks of this (starter) kind */
  block: string;
  /** The new block it brings */
  brings: string;
  hello: string;
}

export const CRITTERS: Critter[] = [
  {
    id: 'dew',
    name: 'Dew',
    family: 'ew',
    kind: 'animal',
    needs: ['fruit', 'grass'],
    block: 'e',
    brings: 'g',
    hello: 'I am slow, but I am cute!',
  },
  {
    id: 'coil',
    name: 'Coil',
    family: 'oi',
    kind: 'animal',
    needs: ['coin', 'ball'],
    block: 'c',
    brings: 'h',
    hello: 'Boing! Boing! Boing!',
  },
  {
    id: 'feather',
    name: 'Feather',
    family: 'ea',
    kind: 'flyer',
    needs: ['bread', 'bird'],
    block: 'a',
    brings: 'i',
    hello: 'Tickle, tickle! Tee hee!',
  },
  {
    id: 'chalk',
    name: 'Chalk',
    family: 'all',
    kind: 'animal',
    needs: ['wall', 'school'],
    block: 'd',
    brings: 'j',
    hello: 'I can draw! Look at my line!',
  },
  {
    id: 'bolt',
    name: 'Bolt',
    family: 'old',
    kind: 'animal',
    needs: ['gold', 'car'],
    block: 'd',
    brings: 'k',
    hello: 'Beep! Robot fox at your service!',
  },
  {
    id: 'honey',
    name: 'Honey',
    family: 'ey',
    kind: 'animal',
    needs: ['key', 'flower'],
    block: 'b',
    brings: 'l',
    hello: 'Yum! Is it time for a snack?',
  },
  {
    id: 'curl',
    name: 'Curl',
    family: 'er',
    kind: 'animal',
    needs: ['fern', 'cloud'],
    block: 'a',
    brings: 'm',
    hello: 'Baa! Feel my fluffy curls!',
  },
  {
    id: 'storm',
    name: 'Storm',
    family: 'ar',
    kind: 'animal',
    needs: ['corn', 'church'],
    block: 'c',
    brings: 'n',
    hello: 'Roar! Oops, that was a hiccup!',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    family: 'igh',
    kind: 'flyer',
    needs: ['light', 'owl'],
    block: 'd',
    brings: 'o',
    hello: 'Good night! Oh, is it morning?',
  },
  {
    id: 'cloudy',
    name: 'Cloudy',
    family: 'ou',
    kind: 'flyer',
    needs: ['cow', 'swan'],
    block: 'f',
    brings: 'p',
    hello: 'Puff! I am a flying fish!',
  },
  {
    id: 'paw',
    name: 'Paw',
    family: 'aw',
    kind: 'animal',
    needs: ['straw', 'mouse'],
    block: 'b',
    brings: 'q',
    hello: 'Meow! Can I sit in that box?',
  },
  {
    id: 'cupcake',
    name: 'Cupcake',
    family: 'magic',
    kind: 'animal',
    needs: ['cake', 'snake'],
    block: 'c',
    brings: 'r',
    hello: 'I am a hedgehog. Please do not eat me!',
  },
];

export const CRITTER_BY_ID: Record<string, Critter> = Object.fromEntries(CRITTERS.map((c) => [c.id, c]));
/** Blocks of its favourite kind a critter wants near its home */
export const HOME_BLOCKS = 4;
export const MAX_HEARTS = 5;
