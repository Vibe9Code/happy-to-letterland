import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { LetterPad } from '../components/LetterPad';
import { sayWord, sfx, speak, stopSpeech } from '../engine/audio';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import { coachFor, letters, useSequencer, type Coach } from './shared';
import './FeedChompy.css';

/**
 * Feed Chompy! — the core unaided a–z recall game (counts toward mastery).
 * She hears the word + sentence and feeds Chompy the letters as sugar cubes.
 * The word length is never revealed (one "next cube" slot only): that would turn recall into recognition.
 *
 * Per round:
 *  - 1st submission = the RECALL attempt (recorded once, kind 'recall').
 *  - Right → Chompy turns gold, propeller ears spin, rainbow burp, Gold Heart Word.
 *  - Wrong → "BLEHHH! Too sour!", he sneezes the cubes away (her spelling vanishes), a coach line,
 *    a 3-second Peek card, then she rewrites it from memory (kind 'practice').
 *  - 3rd wrong → copy mode: the word stays visible and only the right next letter is accepted.
 */

const GAME_ID = 'feed-chompy';
const MAX_TRIES = 3;
const PEEK_SECONDS = 3;
const MAX_LETTERS = 14;
const SNEEZE_MS = 1300;

type Phase = 'typing' | 'sour' | 'look' | 'copy' | 'correct' | 'copied';

/** -1 (a) … 1 (z): where Chompy's eyes look when a key is pressed. */
function lookX(ch: string | undefined): number {
  if (!ch) return 0;
  return ((ch.charCodeAt(0) - 97) / 25) * 2 - 1;
}

function Chompy({ phase, chewing, count, look }: { phase: Phase; chewing: number; count: number; look: number }) {
  const gold = phase === 'correct' || phase === 'copied';
  const sour = phase === 'sour';
  return (
    <div
      className={`chompy${gold ? ' is-gold' : ''}${sour ? ' is-sour' : ''}`}
      style={{ '--look': look, '--puff': Math.min(count, 8) } as CSSProperties}
      aria-hidden
    >
      {gold && (
        <>
          <span className="ch-prop left" />
          <span className="ch-prop right" />
          <span className="ch-burp" />
        </>
      )}
      <div className="ch-ears">
        <span />
        <span />
      </div>
      <div className="ch-head" key={chewing}>
        <div className="ch-eyes">
          <span className="ch-eye">
            <i />
          </span>
          <span className="ch-eye">
            <i />
          </span>
        </div>
        <span className="ch-cheek left" />
        <span className="ch-cheek right" />
        <div className={`ch-mouth${chewing > 0 && !gold && !sour ? ' chew' : ''}`}>
          <span className="ch-tooth" />
          <span className="ch-tooth" />
        </div>
        {sour && <span className="ch-lemon">🍋</span>}
      </div>
    </div>
  );
}

export function FeedChompy({ words, onFinish, onExit }: GameProps) {
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>('typing');
  const [tries, setTries] = useState(0);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [peekLeft, setPeekLeft] = useState<number | null>(null);
  const [wobble, setWobble] = useState(false);
  const [chewing, setChewing] = useState(0);
  /** Her wrong cubes, shown only while they are sneezed off-screen */
  const [sneezed, setSneezed] = useState('');

  const seq = useSequencer();
  const roundRef = useRef(0);
  const recallDoneFor = useRef(-1);
  const accepting = useRef(true);
  const stats = useRef({ firstTry: 0 });
  const finished = useRef(false);

  const entry: WordEntry | undefined = words[round];
  const target = entry ? entry.word.toLowerCase() : '';

  useEffect(() => {
    const e = words[round];
    if (!e) return;
    const t = window.setTimeout(() => sayWord(e.word, e.sentence), 400);
    return () => window.clearTimeout(t);
  }, [round, words]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    seq.next();
    stopSpeech();
    onFinish({ correct: stats.current.firstTry, total: words.length });
  }, [seq, onFinish, words.length]);

  const goNext = useCallback(
    (fromRound: number) => {
      if (roundRef.current !== fromRound || finished.current) return;
      seq.next();
      if (fromRound + 1 >= words.length) {
        finish();
        return;
      }
      roundRef.current = fromRound + 1;
      setRound(fromRound + 1);
      setTyped('');
      setTries(0);
      setCoach(null);
      setPeekLeft(null);
      setSneezed('');
      setChewing(0);
      setPhase('typing');
      accepting.current = true;
    },
    [seq, words.length, finish],
  );

  const celebrate = useCallback(
    (e: WordEntry, kind: 'correct' | 'copied') => {
      sfx('win');
      window.setTimeout(() => sfx('burp'), 450);
      setPhase(kind);
      setTyped('');
      setCoach(kind === 'correct' ? { show: 'YUM! Golden Chompy!', say: '' } : { show: 'Yum! Well done!', say: '' });
      const r = roundRef.current;
      const line = kind === 'correct' ? `Yum yum! ${letters(e.word)}. ${e.word}!` : `Well done! ${letters(e.word)}. ${e.word}.`;
      seq.speakThen(line, () => seq.later(() => goNext(r), 1100));
    },
    [seq, goNext],
  );

  const startCountdown = useCallback(
    (word: string) => {
      for (let s = PEEK_SECONDS; s >= 1; s--) {
        seq.later(() => setPeekLeft(s), (PEEK_SECONDS - s) * 1000);
      }
      seq.later(() => {
        setPeekLeft(null);
        setTyped('');
        setCoach({ show: 'Covered! Feed him from memory.', say: '' });
        setPhase('typing');
        accepting.current = true;
        speak(`Now you try! ${word}.`);
      }, PEEK_SECONDS * 1000);
    },
    [seq],
  );

  const submit = useCallback(() => {
    if (!entry || !accepting.current) return;
    if (phase === 'copy') {
      setWobble(true);
      return;
    }
    if (phase !== 'typing') return;
    if (typed.length === 0) {
      sayWord(entry.word);
      setWobble(true);
      return;
    }

    accepting.current = false;
    seq.next();
    const answer = typed;
    const correct = answer === target;
    const isRecall = recallDoneFor.current !== round;
    recallDoneFor.current = round;
    recordResult({ wordId: entry.id, game: GAME_ID, kind: isRecall ? 'recall' : 'practice', correct, answer });

    if (correct) {
      if (isRecall) stats.current.firstTry++;
      celebrate(entry, 'correct');
      return;
    }

    // Wrong: BLEH! He sneezes her cubes away, then the coach line and a peek.
    const n = tries + 1;
    setTries(n);
    setSneezed(answer);
    setTyped('');
    setPhase('sour');
    setCoach({ show: 'BLEHHH! Too sour! 🍋🤪', say: '' });
    sfx('wrong');
    window.setTimeout(() => sfx('whoosh'), 300);
    speak('Bleh! Too sour!');
    const c = coachFor(entry, answer);
    seq.later(() => {
      setSneezed('');
      setCoach(c);
      if (n >= MAX_TRIES) {
        setPhase('copy');
        accepting.current = true;
        speak(`${c.say} Now copy it, letter by letter.`);
        return;
      }
      setPeekLeft(null);
      setPhase('look');
      seq.speakThen(c.say, () => startCountdown(entry.word));
    }, SNEEZE_MS);
  }, [entry, phase, typed, target, round, tries, seq, celebrate, startCountdown]);

  const onLetter = useCallback(
    (ch: string) => {
      if (!entry || !accepting.current) return;
      if (phase === 'typing') {
        if (typed.length >= MAX_LETTERS) return;
        setTyped(typed + ch);
        setChewing((c) => c + 1);
        return;
      }
      if (phase === 'copy') {
        if (ch !== target[typed.length]) {
          setWobble(true);
          return;
        }
        const next = typed + ch;
        setTyped(next);
        setChewing((c) => c + 1);
        if (next === target) {
          accepting.current = false;
          seq.next();
          celebrate(entry, 'copied');
        }
      }
    },
    [entry, phase, typed, target, seq, celebrate],
  );

  const onBackspace = useCallback(() => {
    if (!accepting.current || (phase !== 'typing' && phase !== 'copy')) return;
    setTyped((t) => t.slice(0, -1));
  }, [phase]);

  const meta = GAME_META[GAME_ID];

  if (!entry) {
    return (
      <GameShell title={meta.title} color={meta.color} friend={meta.friend} prompt="No words to spell yet!" onExit={onExit}>
        <div className="play-panel fc-empty">
          <div className="coach">Ask a grown-up to add this week's words.</div>
          <button className="big-button fc-back" onClick={onExit}>
            Back
          </button>
        </div>
      </GameShell>
    );
  }

  const padEnabled = phase === 'typing' || phase === 'copy';
  const showWin = phase === 'correct' || phase === 'copied';
  const showBib = phase === 'typing' || phase === 'copy' || phase === 'sour';

  let prompt: string;
  if (phase === 'copy') prompt = coach ? coach.show : 'Copy it, letter by letter.';
  else if (coach) prompt = coach.show;
  else prompt = 'Listen, then feed Chompy the whole word!';
  const mood: Mood = showWin ? 'cheer' : tries > 0 ? 'think' : 'happy';
  const cubes = phase === 'sour' ? sneezed : typed;

  return (
    <GameShell
      title={meta.title}
      color={meta.color}
      friend={meta.friend}
      friendMood={mood}
      prompt={
        <span className="fc-prompt anim-pop" key={`${round}-${phase}-${tries}`}>
          {prompt}
        </span>
      }
      progress={{ current: round, total: words.length }}
      onExit={onExit}
      onReplay={() => sayWord(entry.word, entry.sentence)}
    >
      <div className="feed-chompy">
        <section className={`play-panel fc-panel is-${phase}`} aria-label="Chompy's table">
          <div className="fc-picture" aria-hidden key={round}>
            {entry.emoji}
          </div>
          <button className="big-button fc-slow" onClick={() => speak(entry.word, { rate: 0.5 })} aria-label="Say it slowly">
            <span aria-hidden>🐢</span>
            <span className="fc-slow-label">Slow</span>
          </button>

          <div className="fc-stage" style={{ '--len': Math.max(entry.word.length, 4) } as CSSProperties}>
            {phase === 'look' && (
              <div className="fc-word-card fc-peek anim-pop">
                <span className="fc-card-tag">👀 Peek!</span>
                <HeartWord entry={entry} size="xl" />
                <span className="fc-countdown" key={peekLeft ?? 'look'} aria-live="polite">
                  {peekLeft ?? '👀'}
                </span>
              </div>
            )}

            {phase === 'copy' && (
              <div className="fc-word-card fc-copy anim-pop">
                <span className="fc-card-tag">✍️ Copy it!</span>
                <HeartWord entry={entry} size="xl" />
              </div>
            )}

            {showWin && (
              <div className="fc-win">
                <Chompy phase={phase} chewing={0} count={0} look={0} />
                <div className="fc-word-card fc-done anim-pop">
                  <div className="fc-sparkles" aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => (
                      <span key={i} className="fc-sparkle" style={{ '--i': i } as CSSProperties}>
                        ✨
                      </span>
                    ))}
                  </div>
                  <span className="fc-card-tag good">{phase === 'correct' ? '⭐ Gold Heart Word!' : '👏 Well done!'}</span>
                  <HeartWord entry={entry} size="xl" />
                </div>
                <button className="big-button next fc-next anim-bounce" onClick={() => goNext(round)}>
                  Next ➜
                </button>
              </div>
            )}

            {showBib && (
              <div className="fc-table">
                {phase !== 'copy' && <Chompy phase={phase} chewing={chewing} count={typed.length} look={lookX(typed[typed.length - 1])} />}
                <div
                  className={`fc-bib${wobble ? ' anim-wobble' : ''}${phase === 'sour' ? ' sneeze' : ''}`}
                  onAnimationEnd={(ev) => {
                    if (ev.target === ev.currentTarget) setWobble(false);
                  }}
                  style={{ '--n': Math.max(cubes.length + 1, 5) } as CSSProperties}
                  aria-label={typed ? `Your letters: ${letters(typed)}` : 'Empty plate'}
                >
                  <div className="fc-letters">
                    {cubes.split('').map((ch, i) => (
                      <span key={i} className="fc-cube" style={{ '--k': i } as CSSProperties}>
                        {ch}
                      </span>
                    ))}
                    {phase !== 'sour' && <i className="fc-cursor" aria-hidden />}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <LetterPad onLetter={onLetter} onBackspace={onBackspace} onEnter={submit} disabled={!padEnabled} />
      </div>
    </GameShell>
  );
}
