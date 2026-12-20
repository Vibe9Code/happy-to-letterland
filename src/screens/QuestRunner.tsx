import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { RewardScreen } from '../components/RewardScreen';
import { TopBar } from '../components/TopBar';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { daysUntil, useActiveList } from '../engine/lists';
import { pickMixed } from '../engine/scheduler';
import { GAMES, questSequence, type GameId } from '../games/registry';
import type { GameResult, WordEntry } from '../types';
import './QuestRunner.css';

type Phase = 'game' | 'between' | 'done';

/**
 * Daily Star Quest: plays today's questSequence() back to back with fresh scheduler-picked words for each game,
 * shows a short "Next:" card between games, then one RewardScreen for all seeds earned.
 * Seeds are awarded only by RewardScreen (once).
 */
export function QuestRunner({ onExit }: { onExit: () => void }) {
  const { entries, extras, list, loading } = useActiveList();
  const [QUEST_SEQUENCE] = useState(() => questSequence());
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('game');
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [total, setTotal] = useState({ correct: 0, total: 0 });
  /** Games already finished — guards against a game calling onFinish twice. */
  const finished = useRef(new Set<number>());

  const gameId = QUEST_SEQUENCE[index];
  const game = GAMES[gameId];

  // Pick words at the start of each game (once the list has loaded).
  useEffect(() => {
    if (phase === 'game' && !loading && words === null) {
      setWords(pickMixed(entries, extras, game.rounds, daysUntil(list.dictationDate)));
    }
  }, [phase, loading, words, entries, extras, game.rounds, list.dictationDate]);

  const nextGame = phase === 'between' ? GAMES[QUEST_SEQUENCE[index + 1]] : null;

  // Announce the next game on the interstitial.
  useEffect(() => {
    if (nextGame) speak(`Great! Next: ${nextGame.title}!`);
  }, [nextGame]);

  const onFinish = (r: GameResult) => {
    if (finished.current.has(index)) return;
    finished.current.add(index);
    setTotal((t) => ({ correct: t.correct + r.correct, total: t.total + r.total }));
    setWords(null);
    setPhase(index + 1 >= QUEST_SEQUENCE.length ? 'done' : 'between');
  };

  const goNext = () => {
    stopSpeech();
    sfx('tap');
    setIndex((i) => i + 1);
    setWords(null);
    setPhase('game');
  };

  if (phase === 'done') return <RewardScreen correct={total.correct} total={total.total} gameId="quest" friend="biscuit" doneLabel="Home" onDone={onExit} />;

  if (phase === 'between' && nextGame) {
    const exit = () => {
      stopSpeech();
      sfx('tap');
      onExit();
    };
    return (
      <div className="quest-between" style={{ '--game-color': nextGame.color } as CSSProperties}>
        <TopBar title="Today's Star Quest" color="#ffd84f" onHome={exit} />
        <div className="overlay is-open" role="dialog" aria-modal="true" aria-labelledby="quest-great">
          <div className="overlay-card quest-card">
            <div className="quest-card-art" aria-hidden>
              <span className="quest-card-emoji">{nextGame.emoji}</span>
              <span className="quest-card-friend">
                <Friend id={nextGame.friend} mood="cheer" />
              </span>
            </div>
            <QuestStars done={index + 1} sequence={QUEST_SEQUENCE} />
            <h2 id="quest-great" className="quest-great">
              Great!
            </h2>
            <p className="overlay-sub">
              {total.correct} of {total.total} right so far
            </p>
            <div className="result-actions">
              <button className="big-button next quest-next" onClick={goNext}>
                Next: <span aria-hidden>{nextGame.emoji}</span> {nextGame.title} ▶
              </button>
              <button className="big-button quest-exit" onClick={exit}>
                All games
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!words) return <div className="loading">Loading…</div>;
  const Game = game.component;
  return (
    <Suspense fallback={<div className="loading">Loading…</div>}>
      <Game key={`${index}-${gameId}`} words={words} onExit={onExit} onFinish={onFinish} />
    </Suspense>
  );
}

function QuestStars({ done, sequence: QUEST_SEQUENCE }: { done: number; sequence: GameId[] }) {
  return (
    <div className="quest-stars" aria-label={`${done} of ${QUEST_SEQUENCE.length} games done`}>
      {QUEST_SEQUENCE.map((id, i) => (
        <span
          key={id}
          className={i < done ? `quest-star is-on${i === done - 1 ? ' is-new' : ''}` : 'quest-star'}
          aria-hidden
        >
          ★
        </span>
      ))}
    </div>
  );
}
