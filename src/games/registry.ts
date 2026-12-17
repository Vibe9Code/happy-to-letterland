import type { ComponentType } from 'react';
import type { GameProps } from '../types';
import { MissingChunk } from './MissingChunk';
import { PencilTest } from './PencilTest';
import { SoundTrain } from './SoundTrain';
import { SpellIt } from './SpellIt';

export type GameId = 'missing-chunk' | 'sound-train' | 'spell-it' | 'pencil-test';

export interface GameDef {
  id: GameId;
  title: string;
  emoji: string;
  /** One-line, spoken when she taps the tile */
  intro: string;
  color: string;
  component: ComponentType<GameProps>;
  /** How many words one play uses */
  rounds: number;
}

export const GAMES: Record<GameId, GameDef> = {
  'sound-train': {
    id: 'sound-train',
    title: 'Sound Train',
    emoji: '🚂',
    intro: 'Count the sounds, then load the letters on the train!',
    color: '#0ea5e9',
    component: SoundTrain,
    rounds: 3,
  },
  'missing-chunk': {
    id: 'missing-chunk',
    title: 'Missing Chunk',
    emoji: '🔍',
    intro: 'Find the missing heart letters!',
    color: '#8b5cf6',
    component: MissingChunk,
    rounds: 6,
  },
  'spell-it': {
    id: 'spell-it',
    title: 'Spell It',
    emoji: '🧪',
    intro: 'Listen, then spell the whole word!',
    color: '#f59e0b',
    component: SpellIt,
    rounds: 5,
  },
  'pencil-test': {
    id: 'pencil-test',
    title: 'Pencil Test',
    emoji: '✏️',
    intro: 'Get your pencil and book. Look, say, cover, write, check!',
    color: '#10b981',
    component: PencilTest,
    rounds: 5,
  },
};

export const GAME_ORDER: GameId[] = ['sound-train', 'missing-chunk', 'spell-it', 'pencil-test'];

/** Daily Star Quest medley: warm-up → pattern → recall (recall is always last). */
export const QUEST_SEQUENCE: GameId[] = ['sound-train', 'missing-chunk', 'spell-it'];
