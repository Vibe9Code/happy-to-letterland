import type { FriendId } from '../data/friends';

export type GameId = 'cube-word' | 'impostor-smash' | 'feed-chompy' | 'silly-true' | 'write-it' | 'missing-chunk';

/** Game info without the components, so shared UI can use it without import cycles. */
export interface GameMeta {
  id: GameId;
  title: string;
  emoji: string;
  /** Short line under the title on the home card */
  description: string;
  /** Spoken when she taps the card */
  intro: string;
  /** Card / home-button colour (Numberblocks-style pastel) */
  color: string;
  /** Helper friend for this game */
  friend: FriendId;
  /** How many words one play uses */
  rounds: number;
  /** Uses Three.js (loaded only when the game opens) */
  is3d?: boolean;
  /** Counts toward the 2-day unaided-recall mastery */
  recall?: boolean;
}

export const GAME_META: Record<GameId, GameMeta> = {
  'cube-word': {
    id: 'cube-word',
    title: 'Cube Word 3D',
    emoji: '🧊',
    description: 'Spin the stage, snap the letter cubes',
    intro: 'Listen! Then find the letter cubes and snap them in order!',
    color: '#8fd3ff',
    friend: 'pepper',
    rounds: 5,
    is3d: true,
  },
  'impostor-smash': {
    id: 'impostor-smash',
    title: 'Impostor Smash 3D',
    emoji: '🔨',
    description: 'Tap the real word, smash the fakes',
    intro: 'One tower is the real word. The others are impostors in disguise!',
    color: '#ffb36b',
    friend: 'mochi',
    rounds: 6,
    is3d: true,
  },
  'feed-chompy': {
    id: 'feed-chompy',
    title: 'Feed Chompy!',
    emoji: '🦖',
    description: 'Spell the word to feed the hungry monster',
    intro: 'Chompy is hungry! Spell the whole word to feed him!',
    color: '#ffd84f',
    friend: 'biscuit',
    rounds: 5,
    recall: true,
  },
  'silly-true': {
    id: 'silly-true',
    title: 'Silly or True?',
    emoji: '🤪',
    description: 'Highlight the sounds, then answer',
    intro: 'Highlight the sounds, then decide: silly or true?',
    color: '#ff9fd0',
    friend: 'pepper',
    rounds: 4,
  },
  'write-it': {
    id: 'write-it',
    title: 'Magic Frosting',
    emoji: '🎂',
    description: 'Write the word with magic frosting',
    intro: 'Write the word with your finger and magic frosting!',
    color: '#9be88f',
    friend: 'pip',
    rounds: 5,
    recall: true,
  },
  'missing-chunk': {
    id: 'missing-chunk',
    title: 'Missing Letters',
    emoji: '🔍',
    description: 'Quick warm-up: fill the gap',
    intro: 'Which letters are missing? Pick the right ones!',
    color: '#c9b6ff',
    friend: 'mochi',
    rounds: 6,
  },
};

export const GAME_ORDER: GameId[] = ['cube-word', 'impostor-smash', 'feed-chompy', 'silly-true', 'write-it', 'missing-chunk'];

/** Names of games from older versions (they still appear in the grown-ups' mistake log). */
export const LEGACY_GAME_NAMES: Record<string, string> = {
  'spell-it': 'Spell It',
  'word-builder': 'Word Builder',
  'pencil-test': 'Pencil Test',
  'sound-train': 'Sound Train',
};

/**
 * Today's Star Quest (~5 min): build it in 3D → spot the real spelling (Impostor Smash, or Silly or True? on
 * odd days) → spell it from memory for Chompy. Always ends with strict unaided recall.
 */
export function questSequence(date = new Date()): GameId[] {
  const day = Math.floor(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86_400_000);
  return ['cube-word', day % 2 === 0 ? 'impostor-smash' : 'silly-true', 'feed-chompy'];
}
