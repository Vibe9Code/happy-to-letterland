import { useDiary } from '../engine/diary';
import type { GameProps } from '../types';
import { GAMES, type GameId } from './registry';

/** One play of a game, with its visit written in the grown-ups' play diary. */
export function TrackedGame({ gameId, onFinish, ...props }: GameProps & { gameId: GameId }) {
  const finish = useDiary(gameId);
  const Game = GAMES[gameId].component;
  return (
    <Game
      {...props}
      onFinish={(r) => {
        finish();
        onFinish(r);
      }}
    />
  );
}
