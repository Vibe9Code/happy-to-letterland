import { useEffect, useRef, useState } from 'react';
import { RewardScreen } from '../components/RewardScreen';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { daysUntil, useActiveList } from '../engine/lists';
import { pickWords } from '../engine/scheduler';
import { GAMES, QUEST_SEQUENCE } from '../games/registry';
import type { GameResult, WordEntry } from '../types';
import './QuestRunner.css';

type Phase = 'game' | 'between' | 'done';

/**
 * Daily Star Quest: plays QUEST_SEQUENCE back to back with fresh scheduler-picked words for each game,
 * shows a short "Next:" card between games, then one RewardScreen for all seeds earned.
 * Seeds are awarded only by RewardScreen (once).
 */
export function QuestRunner({ onExit }: { onExit: () => void }) {
  const { entries, list, loading } = useActiveList();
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
      setWords(pickWords(entries, game.rounds, daysUntil(list.dictationDate)));
    }
  }, [phase, loading, words, entries, game.rounds, list.dictationDate]);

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
    return (
      <div className="quest-between">
        <button
          className="icon-btn quest-home"
          aria-label="Back to home"
          onClick={() => {
            stopSpeech();
            onExit();
          }}
        >
          🏠
        </button>
        <QuestStars done={index + 1} />
        <h1 className="quest-great anim-pop">Great!</h1>
        <p className="quest-seeds">{total.correct} of {total.total} right so far</p>
        <button className="quest-next anim-bounce" style={{ background: nextGame.color }} onClick={goNext}>
          <span className="quest-next-label">Next:</span>
          <span className="quest-next-game">
            <span aria-hidden>{nextGame.emoji}</span> {nextGame.title}
          </span>
          <span className="quest-next-go">Tap to go! ▶</span>
        </button>
      </div>
    );
  }

  if (!words) return <div className="loading">Loading…</div>;
  const Game = game.component;
  return <Game key={`${index}-${gameId}`} words={words} onExit={onExit} onFinish={onFinish} />;
}

function QuestStars({ done }: { done: number }) {
  return (
    <div className="quest-stars" aria-label={`${done} of ${QUEST_SEQUENCE.length} games done`}>
      {QUEST_SEQUENCE.map((id, i) => (
        <span key={id} className={i < done ? 'quest-star filled' : 'quest-star'} aria-hidden>
          {i < done ? '⭐' : '☆'}
        </span>
      ))}
    </div>
  );
}
