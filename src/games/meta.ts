import type { FriendId } from '../data/friends';

export type GameId =
  | 'cube-word'
  | 'impostor-smash'
  | 'feed-chompy'
  | 'silly-true'
  | 'write-it'
  | 'missing-chunk'
  | 'sentence-bridge'
  | 'sentence-police'
  | 'story-director';

/** Home screen groups */
export type GameSection = 'words' | 'sentences';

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
  /** Home screen group */
  section: GameSection;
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
    section: 'words',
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
    section: 'words',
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
    section: 'words',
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
    section: 'words',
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
    section: 'words',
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
    section: 'words',
  },
  'sentence-bridge': {
    id: 'sentence-bridge',
    title: 'Sentence Bridge 3D',
    emoji: '🌉',
    description: 'Fill the gaps so the car can cross',
    intro: 'Build the word bridge so the little car can cross the river!',
    color: '#7dd3c0',
    friend: 'biscuit',
    rounds: 5,
    section: 'sentences',
    is3d: true,
  },
  'sentence-police': {
    id: 'sentence-police',
    title: 'Sentence Police!',
    emoji: '🚨',
    description: 'Fix the Ink-Goblin’s tricks',
    intro: 'The Ink-Goblin messed up the sentence! Find his tricks and fix them!',
    color: '#93c5fd',
    friend: 'mochi',
    rounds: 5,
    section: 'sentences',
  },
  'story-director': {
    id: 'story-director',
    title: 'Story Director',
    emoji: '🎬',
    description: 'Put the story in order, then ACTION!',
    intro: 'You are the director! Put the story in order: beginning, middle and end!',
    color: '#fca5a5',
    friend: 'pip',
    rounds: 3,
    section: 'sentences',
  },
};

export const GAME_ORDER: GameId[] = [
  'cube-word',
  'impostor-smash',
  'feed-chompy',
  'silly-true',
  'write-it',
  'missing-chunk',
  'sentence-bridge',
  'sentence-police',
  'story-director',
];

export const SECTIONS: { id: GameSection; title: string }[] = [
  { id: 'words', title: '🔤 Word games' },
  { id: 'sentences', title: '📝 Sentence & story games' },
];

/** Names of games from older versions (they still appear in the grown-ups' mistake log). */
export const LEGACY_GAME_NAMES: Record<string, string> = {
  'spell-it': 'Spell It',
  'word-builder': 'Word Builder',
  'pencil-test': 'Pencil Test',
  'sound-train': 'Sound Train',
};

/**
 * Today's Star Quest (3 games): a 3D builder → Feed Chompy (spelling from memory, while she is fresh)
 * → a funny finale. `run` is 0 for the first quest of the day; the next one is a different quest.
 */
export function questSequence(date = new Date(), run = 0): GameId[] {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const d = day + run * 3;
  const builder: GameId = d % 2 ? 'sentence-bridge' : 'cube-word';
  const finales: GameId[] = ['impostor-smash', 'silly-true', 'sentence-police', 'story-director'];
  return [builder, 'feed-chompy', finales[(d + Math.floor(d / 4)) % 4]];
}
