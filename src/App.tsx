import { useEffect, useState } from 'react';
import { RewardScreen } from './components/RewardScreen';
import { unlockAudio } from './engine/audio';
import { daysUntil, useActiveList } from './engine/lists';
import { requestPersistentStorage } from './engine/progress';
import { pickWords } from './engine/scheduler';
import { GAMES, type GameId } from './games/registry';
import { useRoute } from './routes';
import { Garden } from './screens/Garden';
import { Home } from './screens/Home';
import { Parent } from './screens/Parent';
import { QuestRunner } from './screens/QuestRunner';
import type { WordEntry } from './types';

export default function App() {
  const [route, navigate] = useRoute();
  const goHome = () => navigate({ name: 'home' });

  useEffect(() => {
    requestPersistentStorage();
    // iOS: audio can only start inside a user gesture.
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  switch (route.name) {
    case 'game':
      return GAMES[route.game] ? <SingleGame key={route.game} gameId={route.game} onExit={goHome} /> : <Home navigate={navigate} />;
    case 'quest':
      return <QuestRunner onExit={goHome} />;
    case 'garden':
      return <Garden onExit={goHome} />;
    case 'parent':
      return <Parent onExit={goHome} />;
    default:
      return <Home navigate={navigate} />;
  }
}

/** Plays one game (free play from the home screen) with scheduler-picked words from this week's list. */
function SingleGame({ gameId, onExit }: { gameId: GameId; onExit: () => void }) {
  const game = GAMES[gameId];
  const { entries, list, loading } = useActiveList();
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [seeds, setSeeds] = useState<number | null>(null);

  useEffect(() => {
    if (!loading && words === null) setWords(pickWords(entries, game.rounds, daysUntil(list.dictationDate)));
  }, [loading, words, entries, game.rounds, list.dictationDate]);

  if (seeds !== null) return <RewardScreen seeds={seeds} onDone={onExit} />;
  if (!words) return <div className="loading">Loading…</div>;
  const Game = game.component;
  return <Game words={words} onExit={onExit} onFinish={(r) => setSeeds(r.seeds)} />;
}
