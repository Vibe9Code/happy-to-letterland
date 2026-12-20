/**
 * The helper friends, shared with the family's Numberblocks Play Lab game
 * (the Cube Pups Biscuit, Pepper, Mochi and Pip the piglet: original characters).
 * Here the pups wear a LETTER tag instead of a number tag.
 */

export type FriendId = 'biscuit' | 'pepper' | 'mochi' | 'pip';

export interface FriendDef {
  name: string;
  kind: 'pup' | 'piglet';
  who: string;
  /** Letter on the name tag (pups only) */
  letter?: string;
  tagColor?: string;
  fur?: string;
  ear?: string;
  muzzle?: string;
  scarf?: string;
  ears?: 'floppy' | 'perky';
  mark?: 'blaze' | 'patch' | 'tuft';
  bow?: boolean;
  /** Hello lines; {name} is replaced with the (possibly custom) name */
  lines: string[];
}

export const FRIENDS: Record<FriendId, FriendDef> = {
  biscuit: {
    name: 'Biscuit',
    kind: 'pup',
    who: 'the golden pup',
    letter: 'b',
    tagColor: '#2F8CFF',
    fur: '#F0BD72',
    ear: '#B97A35',
    muzzle: '#FFF1DA',
    scarf: '#E2363C',
    ears: 'floppy',
    mark: 'blaze',
    lines: [
      "Hi! I'm {name}! Some sounds need two letters!",
      'Woof! Chompy is hungry for words!',
      "Let's spell some words together!",
    ],
  },
  pepper: {
    name: 'Pepper',
    kind: 'pup',
    who: 'the grey pup',
    letter: 'p',
    tagColor: '#22B35A',
    fur: '#B9C3D0',
    ear: '#5F6B7D',
    muzzle: '#F4F7FB',
    scarf: '#2F8CFF',
    ears: 'perky',
    mark: 'patch',
    lines: [
      "Hello! I'm {name}! I'm super at listening!",
      'Woof woof! Can you hear every sound in a word?',
      "Let's spin the stage and snap the letter cubes!",
    ],
  },
  mochi: {
    name: 'Mochi',
    kind: 'pup',
    who: 'the fluffy cream pup',
    letter: 'm',
    tagColor: '#FF5FAE',
    fur: '#FFF6EA',
    ear: '#E2BE93',
    muzzle: '#FFFFFF',
    scarf: '#FF5FAE',
    ears: 'floppy',
    mark: 'tuft',
    bow: true,
    lines: [
      "Hi hi! I'm {name}! I love finding missing letters!",
      'Yip! Can you spot the impostor words?',
      'The word all hides inside ball, call and fall!',
    ],
  },
  pip: {
    name: 'Pip',
    kind: 'piglet',
    who: 'the piglet',
    lines: [
      "Oink! I'm {name}! Let's write with our fingers!",
      'Oink oink! Magic frosting makes writing yummy!',
      'Writing words makes them stick!',
    ],
  },
};

export const FRIEND_ORDER: FriendId[] = ['biscuit', 'pepper', 'mochi', 'pip'];

/** Which friend helps in which game. */
export const GAME_FRIEND: Record<string, FriendId> = {
  'cube-word': 'pepper',
  'impostor-smash': 'mochi',
  'feed-chompy': 'biscuit',
  'silly-true': 'pepper',
  'missing-chunk': 'mochi',
  'write-it': 'pip',
  'book-buddy': 'pip',
  quest: 'biscuit',
  garden: 'mochi',
};

/**
 * Custom names are shared with the Numberblocks game: both are served from the same
 * github.io origin, so a rename there shows up here too. Names stay on this device.
 */
const NAMES_KEY = 'numberblocks-friend-names';

function customNames(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(NAMES_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function friendName(id: FriendId): string {
  const custom = customNames()[id];
  return (typeof custom === 'string' && custom.trim()) || FRIENDS[id].name;
}

export function setFriendName(id: FriendId, name: string): void {
  const names = customNames();
  const clean = name.replace(/[<>]/g, '').trim().slice(0, 16);
  if (clean && clean !== FRIENDS[id].name) names[id] = clean;
  else delete names[id];
  try {
    localStorage.setItem(NAMES_KEY, JSON.stringify(names));
  } catch {
    /* storage unavailable */
  }
}

export function friendLine(id: FriendId): string {
  const lines = FRIENDS[id].lines;
  return lines[Math.floor(Math.random() * lines.length)].replaceAll('{name}', friendName(id));
}

const CHEERS = ['Well done!', 'Brilliant!', 'Super spelling!', 'You did it!', 'Amazing!'];
export function cheerLine(): string {
  return CHEERS[Math.floor(Math.random() * CHEERS.length)];
}
