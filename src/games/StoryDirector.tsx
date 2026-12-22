import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { LetterPad } from '../components/LetterPad';
import { STAGE_LABELS, STORIES, type Story } from '../data/sentenceGames';
import { WORDS_BY_ID } from '../data/words';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import { usePeek } from './peek';
import { coachFor, letters, useSequencer } from './shared';
import './StoryDirector.css';

/**
 * Story Director — 3 mini-movies. Each one:
 *  1. ORDER: tap the 3 comic panels Beginning → Middle → End (or Morning → Afternoon → Evening);
 *  2. TITLE: pick the title that fits the story;
 *  3. STAR WORD: spell one word of the story from memory on the a–z pad (1st try = unaided recall,
 *     then a 3-second peek and another try, like Feed Chompy);
 *  4. 🎬 ACTION! — the strip plays.
 * Score: each of the 3 stages right first time, per movie.
 */

const GAME_ID = 'story-director';
const META = GAME_META[GAME_ID];
const MOVIES = 3;
const MAX_TRIES = 3;
const MAX_LETTERS = 14;
const SNEEZE_MS = 700;

type Stage = 'order' | 'title' | 'spell' | 'action';

function pickStories(words: WordEntry[]): Story[] {
  const today = new Set(words.map((w) => w.id));
  const pool = shuffle(STORIES.filter((s) => WORDS_BY_ID[s.star]));
  pool.sort((a, b) => Number(today.has(b.star)) - Number(today.has(a.star)));
  const picked = pool.slice(0, MOVIES);
  // at least one weather diary when there's room
  if (!picked.some((s) => s.kind === 'weather')) {
    const w = pool.find((s) => s.kind === 'weather');
    if (w) picked[picked.length - 1] = w;
  }
  return shuffle(picked);
}

/** Splits a panel sentence around the star word: ["In the morning it was ", "windy", "."] */
function splitStar(text: string, star: string): [string, string, string] | null {
  const m = new RegExp(`\\b(${star})\\b`, 'i').exec(text);
  if (!m) return null;
  return [text.slice(0, m.index), m[1], text.slice(m.index + m[1].length)];
}

export function StoryDirector({ words, onFinish, onExit }: GameProps) {
  const [stories] = useState(() => pickStories(words));
  const [movie, setMovie] = useState(0);
  const [stage, setStage] = useState<Stage>('order');
  const [placed, setPlaced] = useState<number[]>([]);
  const [wobble, setWobble] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>('happy');
  const [line, setLine] = useState('');
  const [typed, setTyped] = useState('');
  const [tries, setTries] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [playing, setPlaying] = useState(-1);
  const seq = useSequencer();
  const card = usePeek(seq);
  /** true from a miss until the word is covered again (the keyboard waits) */
  const [looking, setLooking] = useState(false);
  const peek = looking ? card.left : null;
  const stats = useRef({ correct: 0, firstTry: true, finished: false });

  const s = stories[movie];
  const labels = s ? STAGE_LABELS[s.kind] : STAGE_LABELS.story;
  const order = useMemo(() => (s ? shuffle([0, 1, 2]) : []), [s]);
  const titles = useMemo(() => (s ? shuffle([0, 1]) : []), [s]);
  const entry: WordEntry | undefined = s ? WORDS_BY_ID[s.star] : undefined;
  const starPanel = s ? s.panels.findIndex((p) => splitStar(p.text, s.star)) : -1;

  useEffect(() => () => stopSpeech(), []);

  // Stage intros
  useEffect(() => {
    if (!s) return;
    stats.current.firstTry = true;
    if (stage === 'order') {
      const t = window.setTimeout(() => speak(`Lights, camera! Tap the pictures in order: ${labels.join(', ')}.`), 350);
      return () => window.clearTimeout(t);
    }
    if (stage === 'title') {
      speak('Great order! Now pick the best title for the movie.');
    }
    if (stage === 'spell' && entry) {
      speak(`Spell the star word: ${entry.word}. ${s.panels[starPanel]?.text ?? ''}`);
    }
  }, [s, stage, labels, entry, starPanel]);

  const markStage = () => {
    if (stats.current.firstTry) stats.current.correct++;
  };

  const miss = (key: string, show: string, say: string) => {
    stats.current.firstTry = false;
    setWobble(key);
    setMood('think');
    setLine(show);
    sfx('squeak');
    speak(say);
    seq.later(() => setWobble(null), 450);
  };

  const tapPanel = (i: number) => {
    if (!s || stage !== 'order' || placed.includes(i)) return;
    const want = placed.length;
    if (i !== want) {
      const what = labels[want].toLowerCase();
      miss(`p${i}`, `Hmm… what happens in the ${what}?`, `Hmm. Which picture is the ${what}?`);
      return;
    }
    const next = [...placed, i];
    setPlaced(next);
    setMood('cheer');
    sfx('pop');
    speak(s.panels[i].text);
    if (next.length === 3) {
      markStage();
      seq.later(() => {
        sfx('chime');
        setMood('happy');
        setLine('');
        setStage('title');
      }, 1900);
    }
  };

  const pickTitle = (t: number) => {
    if (!s || stage !== 'title') return;
    if (t !== 0) {
      miss(`t${t}`, `Is this story about “${s.titles[1]}”? 🤔`, `Hmm. Is this story really about ${s.titles[1]}? Look at the pictures again!`);
      return;
    }
    markStage();
    sfx('correct');
    setMood('cheer');
    setLine(`🎞️ “${s.titles[0]}”`);
    speak(`${s.titles[0]}! What a great title!`);
    seq.later(() => {
      setLine('');
      setStage(entry ? 'spell' : 'action');
    }, 1700);
  };

  const onLetter = useCallback(
    (ch: string) => {
      if (stage !== 'spell' || looking || revealed) return;
      setTyped((t) => (t.length >= MAX_LETTERS ? t : t + ch));
    },
    [stage, looking, revealed],
  );
  const onBack = useCallback(() => {
    if (stage !== 'spell' || looking || revealed) return;
    setTyped((t) => t.slice(0, -1));
  }, [stage, looking, revealed]);

  const playAction = useCallback(() => {
    setStage('action');
    setMood('cheer');
    setLine('🎬 ACTION!');
    sfx('whoosh');
    [0, 1, 2].forEach((k) => seq.later(() => {
      setPlaying(k);
      sfx('pop');
    }, 300 + k * 650));
    seq.later(() => {
      setPlaying(3);
      sfx('win');
    }, 300 + 3 * 650);
    if (s) speak(`Action! ${s.titles[0]}!`);
  }, [s, seq]);

  const submit = useCallback(() => {
    if (!entry || stage !== 'spell' || looking || revealed) return;
    if (!typed) {
      speak(entry.word);
      return;
    }
    const right = typed === entry.word.toLowerCase();
    recordResult({ wordId: entry.id, game: GAME_ID, kind: tries === 0 ? 'recall' : 'practice', correct: right, answer: typed });
    if (right) {
      if (tries === 0) markStage();
      sfx('win');
      setMood('cheer');
      setLine('⭐ Star word! Perfect!');
      seq.speakThen(`Yes! ${letters(entry.word)}. ${entry.word}!`, () => seq.later(playAction, 300));
      return;
    }
    const n = tries + 1;
    setTries(n);
    stats.current.firstTry = false;
    setMood('think');
    sfx('wrong');
    const c = coachFor(entry, typed);
    setLine(c.show);
    if (n >= MAX_TRIES) {
      setRevealed(true);
      setTyped('');
      seq.speakThen(`${c.say}`, () => {});
      return;
    }
    setTyped('');
    setLooking(true);
    seq.later(
      () =>
        card.start(c.say, () => {
          setLooking(false);
          setLine('Covered! Spell it from memory.');
          speak(`Now you try! ${entry.word}.`);
        }),
      SNEEZE_MS,
    );
  }, [entry, stage, looking, revealed, typed, tries, seq, playAction, card]);

  const nextMovie = () => {
    if (stats.current.finished) return;
    seq.next();
    stopSpeech();
    if (movie + 1 >= stories.length) {
      stats.current.finished = true;
      onFinish({ correct: stats.current.correct, total: stories.length * 3 });
      return;
    }
    setMovie(movie + 1);
    setLine('');
    setStage('order');
    setPlaced([]);
    setTyped('');
    setTries(0);
    card.reset();
    setLooking(false);
    setRevealed(false);
    setPlaying(-1);
    setMood('happy');
  };

  if (!s) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No stories yet!" onExit={onExit}>
        <button className="big-button next" onClick={onExit}>
          Home
        </button>
      </GameShell>
    );
  }

  const stageLine =
    stage === 'order' ? `🎬 Put the story in order: ${labels.join(' → ')}` : stage === 'title' ? '🎞️ Pick the best title for your movie!' : stage === 'spell' ? '⭐ Spell the star word!' : '🎬 ACTION!';
  const shown = line || stageLine;
  const parts = starPanel >= 0 ? splitStar(s.panels[starPanel].text, s.star) : null;

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={
        <span className="anim-pop" key={shown}>
          {shown}
        </span>
      }
      progress={{ current: movie, total: stories.length }}
      onExit={onExit}
      onReplay={() => {
        if (stage === 'spell' && entry) speak(entry.word, { rate: 0.75 });
        else speak(s.panels.map((p) => p.text).join(' '));
      }}
    >
      <div className={`story-director stage-${stage}`}>
        {(stage === 'order' || stage === 'title' || stage === 'action') && (
          <div className="sd-board play-panel">
            <div className="sd-clapper" aria-hidden>
              <span className="sd-clapper-top" />
              <span className="sd-clapper-text">
                🎬 {stage === 'action' ? s.titles[0] : stage === 'title' ? 'Title: ???' : `Movie ${movie + 1}`}
              </span>
            </div>
            <div className="sd-slots">
              {[0, 1, 2].map((k) => {
                const pi = placed[k];
                return (
                  <div key={k} className={`sd-slot${pi !== undefined ? ' filled' : ''}${playing === k ? ' is-playing' : ''}`}>
                    <span className="sd-slot-num">
                      {k + 1} · {labels[k]}
                    </span>
                    {pi !== undefined ? (
                      <span className="sd-panel-in anim-pop">
                        <span className="sd-emoji">{s.panels[pi].emoji}</span>
                        <span className="sd-text">{s.panels[pi].text}</span>
                      </span>
                    ) : (
                      <span className="sd-slot-empty">?</span>
                    )}
                  </div>
                );
              })}
            </div>
            {stage === 'order' && (
              <div className="sd-deck">
                {order.map((pi) =>
                  placed.includes(pi) ? null : (
                    <button key={pi} className={`sd-card${wobble === `p${pi}` ? ' anim-wobble' : ''}`} onClick={() => tapPanel(pi)}>
                      <span className="sd-emoji">{s.panels[pi].emoji}</span>
                      <span className="sd-text">{s.panels[pi].text}</span>
                    </button>
                  ),
                )}
              </div>
            )}
            {stage === 'title' && (
              <div className="sd-titles">
                {titles.map((t) => (
                  <button key={t} className={`sd-title-banner${wobble === `t${t}` ? ' anim-wobble' : ''}`} onClick={() => pickTitle(t)}>
                    {s.titles[t]}
                  </button>
                ))}
              </div>
            )}
            {stage === 'action' && playing >= 3 && (
              <div className="sd-action-end anim-bounce">
                <span className="sd-the-end">⭐ The End ⭐</span>
                <button className="big-button next" onClick={nextMovie}>
                  {movie + 1 >= stories.length ? 'Finish 🎉' : 'Next movie ➜'}
                </button>
              </div>
            )}
          </div>
        )}

        {stage === 'spell' && entry && parts && (
          <div className="sd-spell">
            <div className="sd-spell-panel play-panel">
              <span className="sd-emoji">{s.panels[starPanel].emoji}</span>
              <span className="sd-spell-line">
                {parts[0]}
                <span className={`sd-blank${typed ? ' has-text' : ''}`}>{peek !== null || revealed ? entry.word : typed || ' '}</span>
                {parts[2]}
              </span>
              {revealed && (
                <div className="sd-peek anim-pop">
                  <HeartWord entry={entry} size="md" />
                </div>
              )}
            </div>
            {revealed ? (
              <button className="big-button next anim-bounce" onClick={playAction}>
                🎬 Action! ➜
              </button>
            ) : (
              /* the peek card lies over the resting keyboard, so nothing jumps */
              <div className="sd-pad">
                <LetterPad onLetter={onLetter} onBackspace={onBack} onEnter={submit} disabled={looking} />
                {peek !== null && (
                  <div className="sd-peek is-over anim-pop">
                    <HeartWord entry={entry} size="lg" />
                    <span className="sd-peek-count">👀 {peek || ''}</span>
                    {card.canSkip && (
                      <button className="big-button next ready-button anim-pop" onClick={card.skip}>
                        I'm ready! ▶
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </GameShell>
  );
}
