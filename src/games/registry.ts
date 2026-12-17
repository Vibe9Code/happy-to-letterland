import type { ComponentType } from 'react';
import type { GameProps } from '../types';
import { GAME_META, type GameId, type GameMeta } from './meta';
import { MissingChunk } from './MissingChunk';
import { PencilTest } from './PencilTest';
import { SoundTrain } from './SoundTrain';
import { SpellIt } from './SpellIt';

export { GAME_ORDER, QUEST_SEQUENCE, type GameId } from './meta';

export interface GameDef extends GameMeta {
  component: ComponentType<GameProps>;
}

const COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  'sound-train': SoundTrain,
  'missing-chunk': MissingChunk,
  'spell-it': SpellIt,
  'pencil-test': PencilTest,
};

export const GAMES: Record<GameId, GameDef> = Object.fromEntries(
  (Object.keys(GAME_META) as GameId[]).map((id) => [id, { ...GAME_META[id], component: COMPONENTS[id] }]),
) as Record<GameId, GameDef>;
