import { Suspense, useEffect, useState } from 'react';
import { SkyBackdrop } from './components/Decor';
import { RewardScreen } from './components/RewardScreen';
import { setMuted, setVoiceName, unlockAudio } from './engine/audio';
import { daysUntil, useActiveList } from './engine/lists';
import { refreshDayIfNeeded, requestPersistentStorage, useProgress } from './engine/progress';
import { pickMixed } from './engine/scheduler';
import { GAMES, type GameId } from './games/registry';
import { useRoute } from './routes';
import { Garden } from './screens/Garden';
import { BookBuddy } from './screens/BookBuddy';
import { Home } from './screens/Home';
import { Parent } from './screens/Parent';
import { QuestRunner } from './screens/QuestRunner';
import type { GameResult, WordEntry } from './types';

export default function App() {
  const [route, navigate] = useRoute();
  const { settings } = useProgress();
  const goHome = () => navigate({ name: 'home' });

  useEffect(() => {
    setMuted(!settings.sound);
  }, [settings.sound]);

  useEffect(() => {
    setVoiceName(settings.voiceName);
  }, [settings.voiceName]);

  useEffect(() => {
    document.body.classList.toggle('galaxy-mode', settings.galaxy);
  }, [settings.galaxy]);

  useEffect(() => {
    requestPersistentStorage();
    refreshDayIfNeeded();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshDayIfNeeded();
    };
    document.addEventListener('visibilitychange', onVisible);
    // iOS: audio can only start inside a user gesture.
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <>
      <SkyBackdrop />
      <div className="app">{renderRoute()}</div>
    </>
  );

  function renderRoute() {
    switch (route.name) {
      case 'game':
        return GAMES[route.game] ? <SingleGame key={route.game} gameId={route.game} onExit={goHome} /> : <Home navigate={navigate} />;
      case 'quest':
        return <QuestRunner onExit={goHome} />;
      case 'garden':
        return <Garden onExit={goHome} />;
      case 'parent':
        return <Parent onExit={goHome} />;
      case 'book-buddy':
        return <BookBuddy onExit={goHome} />;
      default:
        return <Home navigate={navigate} />;
    }
  }
}

/** Plays one game (free play from the home screen) with scheduler-picked words from this week's list. */
function SingleGame({ gameId, onExit }: { gameId: GameId; onExit: () => void }) {
  const game = GAMES[gameId];
  const { entries, extras, list, loading } = useActiveList();
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [playCount, setPlayCount] = useState(0);

  useEffect(() => {
    if (!loading && words === null) setWords(pickMixed(entries, extras, game.rounds, daysUntil(list.dictationDate)));
  }, [loading, words, entries, extras, game.rounds, list.dictationDate]);

  if (!words) return <div className="loading">Loading…</div>;
  const Game = game.component;
  return (
    <>
      <Suspense fallback={<div className="loading">Loading…</div>}>
        <Game key={playCount} words={words} onExit={onExit} onFinish={(r) => setResult(r)} />
      </Suspense>
      {result && (
        <RewardScreen
          key={`r${playCount}`}
          correct={result.correct}
          total={result.total}
          bonus={result.bonus}
          gameId={gameId}
          friend={game.friend}
          onAgain={() => {
            setResult(null);
            setWords(null);
            setPlayCount((n) => n + 1);
          }}
          onDone={onExit}
        />
      )}
    </>
  );
}
