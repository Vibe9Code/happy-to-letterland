import type { FriendId } from '../data/friends';

export type GameId = 'missing-chunk' | 'sound-train' | 'spell-it' | 'pencil-test';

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
  'sound-train': {
    id: 'sound-train',
    title: 'Sound Train',
    emoji: '🚂',
    description: 'Count the sounds, load the letters',
    intro: 'Count the sounds, then load the letters on the train!',
    color: '#8fd3ff',
    friend: 'pepper',
    rounds: 3,
  },
  'missing-chunk': {
    id: 'missing-chunk',
    title: 'Missing Chunk',
    emoji: '🔍',
    description: 'Find the missing heart letters',
    intro: 'Find the missing heart letters!',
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
  'pencil-test': {
    id: 'pencil-test',
    title: 'Pencil Test',
    emoji: '✏️',
    description: 'Look, say, cover, write, check',
    intro: 'Get your pencil and book. Look, say, cover, write, check!',
    color: '#9be88f',
    friend: 'pip',
    rounds: 5,
  },
};

export const GAME_ORDER: GameId[] = ['sound-train', 'missing-chunk', 'spell-it', 'pencil-test'];

/** Daily Star Quest medley: warm-up → pattern → recall (recall is always last). */
export const QUEST_SEQUENCE: GameId[] = ['sound-train', 'missing-chunk', 'spell-it'];
