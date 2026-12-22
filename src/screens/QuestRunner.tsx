import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { RewardScreen } from '../components/RewardScreen';
import { TopBar } from '../components/TopBar';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { daysUntil, useActiveList } from '../engine/lists';
import { awardStars, starsFor, type AwardOutcome } from '../engine/progress';
import { pickMixed } from '../engine/scheduler';
import { GAMES, questSequence, type GameId } from '../games/registry';
import type { GameResult, WordEntry } from '../types';
import './QuestRunner.css';

type Phase = 'game' | 'between' | 'done';

/**
 * Daily Star Quest: plays today's questSequence() (3 games) back to back with fresh scheduler-picked words.
 * Each of the 3 games awards its own 1–3 stars (up to 9 stars total for a full quest) and counts as 1 play
 * of that game toward the daily treat jar cap. RewardScreen displays the combined summary at the end.
 */
export function QuestRunner({ onExit }: { onExit: () => void }) {
  const { entries, extras, list, loading } = useActiveList();
  const [QUEST_SEQUENCE] = useState(() => questSequence());
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('game');
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [total, setTotal] = useState({ correct: 0, total: 0 });
  const [lastEarned, setLastEarned] = useState(0);
  const [questOutcome, setQuestOutcome] = useState<AwardOutcome>({
    stars: 0,
    critters: [],
    dailyAdded: 0,
    capped: false,
    dailyStars: 0,
    justReachedGoal: false,
  });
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
    if (nextGame) speak(`Great! ${lastEarned} ${lastEarned === 1 ? 'star' : 'stars'}! Next: ${nextGame.title}!`);
  }, [nextGame, lastEarned]);

  const onFinish = (r: GameResult) => {
    if (finished.current.has(index)) return;
    finished.current.add(index);
    const subStars = starsFor(r.correct, r.total, r.bonus ?? 0);
    const out = awardStars(subStars, gameId);
    setLastEarned(subStars);
    setQuestOutcome((prev) => ({
      stars: prev.stars + out.stars,
      critters: [...prev.critters, ...out.critters],
      dailyAdded: prev.dailyAdded + out.dailyAdded,
      capped: prev.dailyAdded + out.dailyAdded === 0 && (prev.capped || out.capped),
      dailyStars: out.dailyStars,
      justReachedGoal: prev.justReachedGoal || out.justReachedGoal,
    }));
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

  if (phase === 'done') {
    return (
      <RewardScreen
        correct={total.correct}
        total={total.total}
        gameId="quest"
        preAwarded={questOutcome}
        friend="biscuit"
        doneLabel="Home"
        onDone={onExit}
      />
    );
  }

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
              Great! +{lastEarned} ⭐
            </h2>
            <p className="overlay-sub">
              {total.correct} of {total.total} right so far · {questOutcome.stars} ⭐ earned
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
