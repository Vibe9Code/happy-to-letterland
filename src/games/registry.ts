import type { ComponentType } from 'react';
import type { GameProps } from '../types';
import { GAME_META, type GameId, type GameMeta } from './meta';
import { MissingChunk } from './MissingChunk';
import { SpellIt } from './SpellIt';
import { WordBuilder } from './WordBuilder';
import { WriteIt } from './WriteIt';

export { GAME_ORDER, QUEST_SEQUENCE, type GameId } from './meta';

export interface GameDef extends GameMeta {
  component: ComponentType<GameProps>;
}

const COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  'missing-chunk': MissingChunk,
  'word-builder': WordBuilder,
  'spell-it': SpellIt,
  'write-it': WriteIt,
};

export const GAMES: Record<GameId, GameDef> = Object.fromEntries(
  (Object.keys(GAME_META) as GameId[]).map((id) => [id, { ...GAME_META[id], component: COMPONENTS[id] }]),
) as Record<GameId, GameDef>;
