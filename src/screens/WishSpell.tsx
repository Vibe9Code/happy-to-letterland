import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { HeartWord } from '../components/HeartWord';
import { LetterPad } from '../components/LetterPad';
import { sayWord, sfx, speak } from '../engine/audio';
import { localDate, recordResult } from '../engine/progress';
import { wordPicture } from '../data/models/picture';
import { usePeek } from '../games/peek';
import { coachFor, letters, useSequencer } from '../games/shared';
import type { WordEntry } from '../types';

const MAX_TRIES = 3;
const MAX_LETTERS = 14;
const SNEEZE_MS = 700;

/** Words she got wrong here today ("date word"): a later "first try" the same day is only practice. */
const missed = new Set<string>();
const missKey = (id: string) => `${localDate()} ${id}`;

type Phase = 'typing' | 'oops' | 'look' | 'copy' | 'done';

/**
 * Spell a wish from memory. The word's length is never shown. First submission = the recall attempt;
 * after a miss a peek card and another go; after 3 misses she copies it. She always gets her thing.
 */
export function WishSpell({ entry, gold = false, title, picture, onDone, onBack }: { entry: WordEntry; gold?: boolean; title?: string; picture?: string; onDone: (firstTry: boolean) => void; onBack: () => void }) {
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>('typing');
  const [line, setLine] = useState(title ?? (gold ? '✨ Spell it to make it gold! ✨' : 'Spell your wish!'));
  const [wobble, setWobble] = useState(false);
  const tries = useRef(0);
  const done = useRef(false);
  const seq = useSequencer();
  const peek = usePeek(seq);
  const target = entry.word.toLowerCase();

  useEffect(() => {
    const t = window.setTimeout(() => sayWord(entry.word, entry.sentence), 250);
    return () => window.clearTimeout(t);
  }, [entry]);

  const finish = useCallback(
    (firstTry: boolean) => {
      if (done.current) return;
      done.current = true;
      seq.next();
      setPhase('done');
      setLine(gold || title ? '✨ Well done! ✨' : '✨ Your wish is coming! ✨');
      sfx('win');
      const word = () => {
        if (done.current) seq.later(() => onDone(firstTry), 250);
      };
      seq.speakThen(`${letters(entry.word)}. ${entry.word}!`, word);
    },
    [entry, gold, title, onDone, seq],
  );

  const cover = useCallback(() => {
    setPhase('typing');
    setLine('Now you try!');
    speak(`Now you try! ${entry.word}.`);
  }, [entry]);

  const submit = useCallback(() => {
    if (phase !== 'typing') return;
    if (!typed) {
      sayWord(entry.word);
      setWobble(true);
      return;
    }
    seq.next();
    const correct = typed === target;
    const recall = tries.current === 0 && !missed.has(missKey(entry.id));
    recordResult({ wordId: entry.id, game: 'word-town', kind: recall ? 'recall' : 'practice', correct, answer: typed });
    if (correct) {
      finish(tries.current === 0 && recall);
      return;
    }
    // Her letters vanish at once: no wrong spelling stays on screen.
    missed.add(missKey(entry.id));
    tries.current++;
    setTyped('');
    setPhase('oops');
    setLine('Ooh, nearly! Have a look.');
    sfx('wrong');
    const coach = coachFor(entry, typed);
    seq.later(() => {
      setLine(coach.show);
      if (tries.current >= MAX_TRIES) {
        setPhase('copy');
        speak(`${coach.say} Now copy it, letter by letter.`);
        return;
      }
      setPhase('look');
      peek.start(coach.say, cover);
    }, SNEEZE_MS);
  }, [phase, typed, target, entry, seq, finish, peek, cover]);

  const onLetter = useCallback(
    (ch: string) => {
      if (phase === 'typing') {
        setTyped((t) => (t.length >= MAX_LETTERS ? t : t + ch));
        return;
      }
      if (phase !== 'copy') return;
      // Copy mode: only the right next letter goes in.
      if (ch !== target[typed.length]) {
        setWobble(true);
        return;
      }
      const next = typed + ch;
      setTyped(next);
      if (next === target) finish(false);
    },
    [phase, typed, target, finish],
  );

  const onBackspace = useCallback(() => {
    if (phase === 'typing' || phase === 'copy') setTyped((t) => t.slice(0, -1));
  }, [phase]);

  return (
    <div className="wt-spell">
      <div className="wt-spell-head">
        <button className="wt-round" onClick={onBack} aria-label="Back to my town" disabled={phase === 'done'}>
          ✕
        </button>
        <div className="wt-spell-picture">
          <img src={picture ?? wordPicture(entry.id, phase !== 'done')} alt="" />
        </div>
        <button className="wt-round" onClick={() => sayWord(entry.word, entry.sentence)} aria-label="Hear it again">
          🔊
        </button>
        <button className="wt-round" onClick={() => speak(entry.word, { rate: 0.5 })} aria-label="Say it slowly">
          🐢
        </button>
      </div>
      <p className="wt-line" aria-live="polite">
        {line}
      </p>

      <div className="wt-tray-area">
        {phase === 'copy' && (
          <div className="wt-card anim-pop">
            <HeartWord entry={entry} size="lg" />
          </div>
        )}
        {(phase === 'typing' || phase === 'copy' || phase === 'oops') && (
          <div
            className={`wt-tray${wobble ? ' anim-wobble' : ''}`}
            onAnimationEnd={() => setWobble(false)}
            style={{ '--n': Math.max(typed.length + 1, 6) } as CSSProperties}
            aria-label={typed ? `Your letters: ${letters(typed)}` : 'No letters yet'}
          >
            {typed.split('').map((ch, i) => (
              <span key={i} className="wt-letter">
                {ch}
              </span>
            ))}
            {phase !== 'oops' && <i className="wt-cursor" aria-hidden />}
          </div>
        )}
        {phase === 'done' && (
          <div className="wt-fly" style={{ '--n': Math.max(target.length, 6) } as CSSProperties}>
            {entry.word.split('').map((ch, i) => (
              <span
                key={i}
                className="wt-letter"
                style={{ '--dx': `${((i * 97) % 220) - 110}px`, '--dy': `${((i * 61) % 160) - 80}px`, '--i': i } as CSSProperties}
              >
                {ch}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* The peek card sits over the resting keyboard, so it has room on the smallest phone. */}
      {phase === 'look' && (
        <div className="wt-peek">
          <div className="wt-card anim-pop">
            <span className="wt-card-tag">👀 {peek.left || ''}</span>
            <HeartWord entry={entry} size="xl" />
            {peek.canSkip && (
              <button className="big-button next ready-button anim-pop" onClick={peek.skip}>
                I'm ready! ▶
              </button>
            )}
          </div>
        </div>
      )}

      <LetterPad onLetter={onLetter} onBackspace={onBackspace} onEnter={submit} disabled={phase !== 'typing' && phase !== 'copy'} />
    </div>
  );
}
