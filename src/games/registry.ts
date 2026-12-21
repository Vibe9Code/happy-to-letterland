import { lazy, type ComponentType } from 'react';
import type { GameProps } from '../types';
import { FeedChompy } from './FeedChompy';
import { GAME_META, type GameId, type GameMeta } from './meta';
import { MissingChunk } from './MissingChunk';
import { SentencePolice } from './SentencePolice';
import { SillyTrue } from './SillyTrue';
import { StoryDirector } from './StoryDirector';
import { WriteIt } from './WriteIt';

export { GAME_ORDER, questSequence, SECTIONS, type GameId } from './meta';

export interface GameDef extends GameMeta {
  component: ComponentType<GameProps>;
}

/** The 3D games (and Three.js) load only when one is opened — render them inside <Suspense>. */
const CubeWord3D = lazy(() => import('./CubeWord3D').then((m) => ({ default: m.CubeWord3D })));
const ImpostorSmash3D = lazy(() => import('./ImpostorSmash3D').then((m) => ({ default: m.ImpostorSmash3D })));
const SentenceBridge3D = lazy(() => import('./SentenceBridge3D').then((m) => ({ default: m.SentenceBridge3D })));

const COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  'cube-word': CubeWord3D,
  'impostor-smash': ImpostorSmash3D,
  'feed-chompy': FeedChompy,
  'silly-true': SillyTrue,
  'write-it': WriteIt,
  'missing-chunk': MissingChunk,
  'sentence-bridge': SentenceBridge3D,
  'sentence-police': SentencePolice,
  'story-director': StoryDirector,
};

export const GAMES: Record<GameId, GameDef> = Object.fromEntries(
  (Object.keys(GAME_META) as GameId[]).map((id) => [id, { ...GAME_META[id], component: COMPONENTS[id] }]),
) as Record<GameId, GameDef>;
