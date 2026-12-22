import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { RewardScreen } from '../components/RewardScreen';
import { TopBar } from '../components/TopBar';
import { friendName } from '../data/friends';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { daysUntil, useActiveList } from '../engine/lists';
import { awardStars, currentQuest, saveQuest, starsFor, useProgress, type AwardOutcome, type QuestState } from '../engine/progress';
import { pickMixed } from '../engine/scheduler';
import { GAME_ORDER, GAMES, questSequence, type GameId } from '../games/registry';
import { TrackedGame } from '../games/TrackedGame';
import type { GameResult, WordEntry } from '../types';
import './QuestRunner.css';

type Phase = 'game' | 'between' | 'done';

/** After this many "One more?" games it is time for a break. */
const MAX_BONUS = 3;

function addOutcome(a: AwardOutcome, b: AwardOutcome): AwardOutcome {
  return {
    stars: a.stars + b.stars,
    critters: [...a.critters, ...b.critters],
    dailyAdded: a.dailyAdded + b.dailyAdded,
    capped: a.dailyAdded + b.dailyAdded === 0 && (a.capped || b.capped),
    dailyStars: b.dailyStars,
    justReachedGoal: a.justReachedGoal || b.justReachedGoal,
  };
}

/**
 * Daily Star Quest: plays today's questSequence() (3 games) back to back with fresh scheduler-picked words,
 * then offers "One more?". Her place is saved after every game, so leaving and coming back resumes there.
 * Each game awards its own 1–3 stars and counts as 1 play of that game toward the daily treat jar cap.
 */
export function QuestRunner({ onExit, onTown }: { onExit: () => void; onTown: () => void }) {
  const { entries, extras, list, loading } = useActiveList();
  const gifts = useProgress().town.gifts;
  const [quest, setQuest] = useState<QuestState>(() => currentQuest());
  const sequence = useMemo(() => {
    const [y, m, d] = quest.date.split('-').map(Number);
    return questSequence(new Date(y, m - 1, d), quest.run);
  }, [quest.date, quest.run]);
  const [phase, setPhase] = useState<Phase>(() => (quest.done ? 'done' : 'game'));
  const [bonusGame, setBonusGame] = useState<GameId | null>(null);
  /** The "One more?" game just finished (null = show the whole quest) */
  const [lastBonus, setLastBonus] = useState<{ correct: number; total: number; outcome: AwardOutcome } | null>(null);
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [lastEarned, setLastEarned] = useState(0);
  /** Games already finished — guards against a game calling onFinish twice. */
  const finished = useRef(new Set<string>());

  const gameId = bonusGame ?? sequence[Math.min(quest.index, sequence.length - 1)];
  const game = GAMES[gameId];
  const playKey = `${quest.run}-${quest.index}-${quest.bonus.length}-${gameId}`;

  // Pick words at the start of each game (once the list has loaded).
  useEffect(() => {
    if (phase === 'game' && !loading && words === null) {
      setWords(pickMixed(entries, extras, game.rounds, daysUntil(list.dictationDate)));
    }
  }, [phase, loading, words, entries, extras, game.rounds, list.dictationDate]);

  const nextGame = phase === 'between' ? GAMES[sequence[quest.index]] : null;

  // Announce the next game on the interstitial.
  useEffect(() => {
    if (nextGame) speak(`Great! ${lastEarned} ${lastEarned === 1 ? 'star' : 'stars'}! Next: ${nextGame.title}!`);
  }, [nextGame, lastEarned]);

  const save = (next: QuestState) => {
    setQuest(next);
    saveQuest(next);
  };

  const onFinish = (r: GameResult) => {
    if (finished.current.has(playKey)) return;
    finished.current.add(playKey);
    const subStars = starsFor(r.correct, r.total, r.bonus ?? 0);
    const out = awardStars(subStars, gameId);
    const totals = { correct: quest.totals.correct + r.correct, total: quest.totals.total + r.total };
    const outcome = addOutcome(quest.outcome, out);
    setLastEarned(subStars);
    setWords(null);
    if (bonusGame) {
      setLastBonus({ correct: r.correct, total: r.total, outcome: out });
      save({ ...quest, totals, outcome, bonus: [...quest.bonus, bonusGame] });
      setPhase('done');
      return;
    }
    const index = quest.index + 1;
    const done = index >= sequence.length;
    save({ ...quest, index, totals, outcome, done });
    setPhase(done ? 'done' : 'between');
  };

  const play = (bonus: GameId | null) => {
    stopSpeech();
    sfx('tap');
    setBonusGame(bonus);
    setWords(null);
    setPhase('game');
  };

  const leave = (go: () => void) => () => {
    stopSpeech();
    sfx('tap');
    go();
  };

  // Two surprise games she has not played in this quest.
  const surprises = useMemo(
    () => shuffle(GAME_ORDER.filter((id) => !sequence.includes(id) && !quest.bonus.includes(id))).slice(0, 2),
    [sequence, quest.bonus],
  );

  if (phase === 'done') {
    const rest = quest.bonus.length >= MAX_BONUS;
    const shown = lastBonus ?? { ...quest.totals, outcome: quest.outcome };
    return (
      <RewardScreen
        key={quest.bonus.length}
        correct={shown.correct}
        total={shown.total}
        gameId="quest"
        preAwarded={shown.outcome}
        friend={rest ? 'pip' : 'biscuit'}
        extraLine={rest ? `${friendName('pip')} says: great time for a break!` : 'One more?'}
        onDone={onExit}
        actions={
          <div className="quest-more">
            <h3 className="quest-more-title">{rest ? `${friendName('pip')} says: great time for a break! 🌈` : 'One more?'}</h3>
            {!rest && (
              <div className="quest-more-grid">
                {surprises.map((id) => (
                  <button key={id} className="quest-pick" style={{ '--c': GAMES[id].color } as CSSProperties} onClick={() => play(id)}>
                    <span className="quest-pick-emoji" aria-hidden>
                      {GAMES[id].emoji}
                    </span>
                    <span className="quest-pick-title">{GAMES[id].title}</span>
                  </button>
                ))}
              </div>
            )}
            <button className="big-button next quest-town" style={{ '--game-color': '#9be88f' } as CSSProperties} onClick={leave(onTown)}>
              🏙️ My Town{gifts > 0 ? ` · 🎁 ${gifts}` : ''}
            </button>
            <button className="quest-home" onClick={leave(onExit)}>
              Home
            </button>
          </div>
        }
      />
    );
  }

  if (phase === 'between' && nextGame) {
    return (
      <div className="quest-between" style={{ '--game-color': nextGame.color } as CSSProperties}>
        <TopBar title="Today's Star Quest" color="#ffd84f" onHome={leave(onExit)} />
        <div className="overlay is-open" role="dialog" aria-modal="true" aria-labelledby="quest-great">
          <div className="overlay-card quest-card">
            <div className="quest-card-art" aria-hidden>
              <span className="quest-card-emoji">{nextGame.emoji}</span>
              <span className="quest-card-friend">
                <Friend id={nextGame.friend} mood="cheer" />
              </span>
            </div>
            <QuestStars done={quest.index} sequence={sequence} />
            <h2 id="quest-great" className="quest-great">
              Great! +{lastEarned} ⭐
            </h2>
            <p className="overlay-sub">
              {quest.totals.correct} of {quest.totals.total} right so far · {quest.outcome.stars} ⭐ earned · 🎁 a present for your town
            </p>
            <div className="result-actions">
              <button className="big-button next quest-next" onClick={() => play(null)}>
                Next: <span aria-hidden>{nextGame.emoji}</span> {nextGame.title} ▶
              </button>
              <button className="big-button quest-exit" onClick={leave(onExit)}>
                All games
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!words) return <div className="loading">Loading…</div>;
  return (
    <Suspense fallback={<div className="loading">Loading…</div>}>
      <TrackedGame key={playKey} gameId={gameId} words={words} onExit={onExit} onFinish={onFinish} />
    </Suspense>
  );
}

function QuestStars({ done, sequence }: { done: number; sequence: GameId[] }) {
  return (
    <div className="quest-stars" aria-label={`${done} of ${sequence.length} games done`}>
      {sequence.map((id, i) => (
        <span key={id} className={i < done ? `quest-star is-on${i === done - 1 ? ' is-new' : ''}` : 'quest-star'} aria-hidden>
          ★
        </span>
      ))}
    </div>
  );
}
