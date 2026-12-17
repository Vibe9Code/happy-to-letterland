import type { FriendId } from '../data/friends';

export type GameId = 'missing-chunk' | 'word-builder' | 'spell-it' | 'write-it';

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
}

export const GAME_META: Record<GameId, GameMeta> = {
  'word-builder': {
    id: 'word-builder',
    title: 'Word Builder',
    emoji: '🧱',
    description: 'Hear a word, build it with letter blocks',
    intro: 'Listen to the word, then build it with the letter blocks!',
    color: '#8fd3ff',
    friend: 'pepper',
    rounds: 5,
  },
  'missing-chunk': {
    id: 'missing-chunk',
    title: 'Missing Letters',
    emoji: '🔍',
    description: 'Pick the letters that fill the gap',
    intro: 'Which letters are missing? Pick the right ones!',
    color: '#c9b6ff',
    friend: 'mochi',
    rounds: 6,
  },
  'spell-it': {
    id: 'spell-it',
    title: 'Spell It',
    emoji: '🧪',
    description: 'Listen, then spell the whole word',
    intro: 'Listen, then spell the whole word!',
    color: '#ffd84f',
    friend: 'biscuit',
    rounds: 5,
  },
  'write-it': {
    id: 'write-it',
    title: 'Write It',
    emoji: '✍️',
    description: 'Write the word with your finger',
    intro: 'Write the word with your finger on the screen!',
    color: '#9be88f',
    friend: 'pip',
    rounds: 5,
  },
};

export const GAME_ORDER: GameId[] = ['missing-chunk', 'word-builder', 'spell-it', 'write-it'];

/** Daily Star Quest medley, easiest first: fill the gap → build the word → spell from memory (always last). */
export const QUEST_SEQUENCE: GameId[] = ['missing-chunk', 'word-builder', 'spell-it'];
