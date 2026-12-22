import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { parsePolice, POLICE, type PoliceRound, type TrickKind } from '../data/sentenceGames';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { getState } from '../engine/progress';
import type { GameProps } from '../types';
import { GAME_META } from './meta';
import { useSequencer } from './shared';
import './SentencePolice.css';

/**
 * Sentence Police! — the Ink-Goblin scrambled a sentence on a street sign. She finds his 2–3 tricks:
 *  - a shrunk capital at the start / on a name  → tap: the bicycle pump 💨 blows it up (in → In)
 *  - a sneaky capital in the middle             → tap: the shrink-ray ⚡ zaps it (Is → is)
 *  - two words glued together                   → tap: karate chop ✋ adds a finger space
 *  - the missing end mark                       → 🔨 . full stop or 🪃 ? question mark
 * Tapping an honest word is a gentle nudge; after 2 nudges the tricks left pulse.
 * Her own name (only from this device's settings) is sometimes the shrunk name to fix.
 */

const GAME_ID = 'sentence-police';
const META = GAME_META[GAME_ID];
const ROUNDS = 5;
const TOOL: Record<TrickKind, string> = { shrunk: '💨', sneaky: '⚡', glued: '✋' };
const WH = /^(who|why|when|where|what|how)$/i;

function pickRounds(): PoliceRound[] {
  const name = getState().settings.childName;
  const all = POLICE.map((l) => parsePolice(l, name)).filter((r): r is PoliceRound => r !== null);
  const asks = shuffle(all.filter((r) => r.end === '?'));
  const tells = shuffle(all.filter((r) => r.end === '.'));
  // 2 asking + 3 telling sentences, mixed
  return shuffle([...asks.slice(0, 2), ...tells.slice(0, ROUNDS - 2)]);
}

function tricksIn(r: PoliceRound): number {
  return r.tokens.filter((t) => t.trick).length + 1;
}

export function SentencePolice({ onFinish, onExit }: GameProps) {
  const [rounds] = useState(pickRounds);
  const [round, setRound] = useState(0);
  const [fixed, setFixed] = useState<Set<number>>(() => new Set());
  const [end, setEnd] = useState<'.' | '?' | null>(null);
  const [tool, setTool] = useState<{ idx: number; kind: TrickKind } | null>(null);
  const [nudges, setNudges] = useState(0);
  const [wobble, setWobble] = useState<number | 'end' | null>(null);
  const [line, setLine] = useState(() => (rounds[0] ? `Fix ${tricksIn(rounds[0])} goblin tricks!` : ''));
  const [mood, setMood] = useState<Mood>('happy');
  const seq = useSequencer();
  const stats = useRef({ correct: 0, mistakes: 0, finished: false });

  const r = rounds[round];
  const total = r ? tricksIn(r) : 0;
  const left = r ? total - fixed.size - (end ? 1 : 0) : 0;
  const solved = !!r && left === 0;

  useEffect(() => () => stopSpeech(), []);

  useEffect(() => {
    if (!r) return;
    const n = tricksIn(r);
    const t = window.setTimeout(() => speak(`Uh oh! The Ink-Goblin played ${n} tricks. Find them and fix them!`), 350);
    return () => window.clearTimeout(t);
  }, [r]);

  const nudge = useCallback(
    (what: number | 'end', show: string, say: string) => {
      stats.current.mistakes++;
      setNudges((n) => n + 1);
      setWobble(what);
      setMood('think');
      setLine(show);
      sfx('squeak');
      speak(say);
      seq.later(() => setWobble(null), 450);
    },
    [seq],
  );

  /** Explain the fix; on the last one, let that finish before reading the clean sentence. */
  const explain = (say: string, last: boolean) => {
    if (!last) return speak(say);
    win();
    seq.speakThen(say, () => speak(r!.clean));
  };

  const win = useCallback(() => {
    if (!r) return;
    if (stats.current.mistakes === 0) stats.current.correct++;
    setMood('cheer');
    setLine('🚔 Goblin caught! Great police work!');
    sfx('boom');
    seq.later(() => sfx('win'), 300);
  }, [r, seq]);

  const tapToken = (i: number) => {
    if (!r || solved || tool) return;
    const t = r.tokens[i];
    if (!t.trick || fixed.has(i)) {
      nudge(i, 'That part looks great! Look for a goblin trick! 🔎', 'That part looks great! Look for a goblin trick!');
      return;
    }
    const kind = t.trick;
    setTool({ idx: i, kind });
    sfx(kind === 'glued' ? 'whoosh' : kind === 'shrunk' ? 'boing' : 'pop');
    seq.later(() => {
      setTool(null);
      setMood('cheer');
      const next = new Set(fixed).add(i);
      setFixed(next);
      const show =
        kind === 'shrunk'
          ? `💨 Pump! ${t.fixed} gets a capital letter!`
          : kind === 'sneaky'
            ? `⚡ Zap! ${t.fixed} is small again!`
            : `✋ Hi-ya! A finger space: ${t.fixed.replace(' ', ' · ')}`;
      setLine(show);
      const say =
        kind === 'shrunk'
          ? i === 0
            ? 'A sentence starts with a capital letter!'
            : 'Names start with a capital letter!'
          : kind === 'sneaky'
            ? 'No capital letters in the middle of a sentence!'
            : 'Two words need a finger space!';
      explain(say, next.size + (end ? 1 : 0) === total);
    }, 650);
  };

  const pickEnd = (mark: '.' | '?') => {
    if (!r || solved || end || tool) return;
    if (mark !== r.end) {
      nudge(
        'end',
        r.end === '?' ? 'Hee hee! It is ASKING something…' : 'Hee hee! It is TELLING something…',
        r.end === '?' ? 'This sentence asks a question, so it needs a question mark!' : 'This sentence tells us something, so it needs a full stop!',
      );
      return;
    }
    setEnd(mark);
    setMood('cheer');
    sfx('correct');
    const say = mark === '?' ? 'Bonk! An asking sentence ends with a question mark!' : 'Bonk! A telling sentence ends with a full stop!';
    setLine(mark === '?' ? '🪃 Bonk! A question mark for an asking sentence!' : '🔨 Bonk! A full stop for a telling sentence!');
    explain(say, fixed.size + 1 === total);
  };

  const next = () => {
    if (stats.current.finished) return;
    seq.next();
    stopSpeech();
    if (round + 1 >= rounds.length) {
      stats.current.finished = true;
      onFinish({ correct: stats.current.correct, total: rounds.length });
      return;
    }
    stats.current.mistakes = 0;
    setLine(`Fix ${tricksIn(rounds[round + 1])} goblin tricks!`);
    setRound(round + 1);
    setFixed(new Set());
    setEnd(null);
    setTool(null);
    setNudges(0);
    setMood('happy');
  };

  const hintOn = nudges >= 2 && !solved;
  const whIdx = useMemo(() => (r && r.end === '?' ? r.tokens.findIndex((t) => WH.test(t.fixed)) : -1), [r]);

  if (!r) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No sentences yet!" onExit={onExit}>
        <button className="big-button next" onClick={onExit}>
          Home
        </button>
      </GameShell>
    );
  }

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={
        <span className="anim-pop" key={line}>
          {line}
        </span>
      }
      progress={{ current: round, total: rounds.length }}
      onExit={onExit}
      onReplay={() => speak(r.clean.replace(/[.?]$/, ''))}
    >
      <div className="sentence-police">
        <div className="sp-scene play-panel">
          <div className="sp-badge" aria-live="polite">
            {solved ? '✅ All fixed!' : `🚨 ${left} ${left === 1 ? 'trick' : 'tricks'} left`}
          </div>
          <div className={`sp-goblin${solved ? ' is-bonked' : ''}`} aria-hidden key={round}>
            <span className="sp-goblin-ear l" />
            <span className="sp-goblin-ear r" />
            <span className="sp-goblin-head">
              <span className="sp-goblin-eyes">
                <i />
                <i />
              </span>
              <span className="sp-goblin-grin" />
            </span>
            <span className="sp-goblin-pen">🖋️</span>
            {solved && <span className="sp-goblin-stars">💫</span>}
          </div>

          <div className="sp-sign" key={`s${round}`}>
            <div className="sp-sign-board">
              {r.tokens.map((t, i) => {
                const isFixed = fixed.has(i);
                const text = isFixed ? t.fixed : t.shown;
                const cls = [
                  'sp-word',
                  t.trick === 'glued' && !isFixed ? 'is-glued' : '',
                  isFixed ? `is-fixed fix-${t.trick}` : '',
                  hintOn && t.trick && !isFixed ? 'is-hint' : '',
                  wobble === i ? 'anim-wobble' : '',
                  solved && i === whIdx ? 'is-wh' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button key={i} className={cls} onClick={() => tapToken(i)} aria-label={text}>
                    {isFixed && t.trick === 'glued' ? (
                      <>
                        {t.fixed.split(' ')[0]}
                        <span className="sp-space" aria-hidden>
                          👆
                        </span>
                        {t.fixed.split(' ')[1]}
                      </>
                    ) : (
                      text
                    )}
                    {tool?.idx === i && (
                      <span className={`sp-tool tool-${tool.kind}`} aria-hidden>
                        {TOOL[tool.kind]}
                      </span>
                    )}
                  </button>
                );
              })}
              <span className={`sp-end${end ? ' is-set' : ''}${hintOn && !end ? ' is-hint' : ''}${wobble === 'end' ? ' anim-wobble' : ''}`} aria-label={end ? `end mark ${end}` : 'missing end mark'}>
                {end ?? ''}
              </span>
            </div>
            <span className="sp-pole" aria-hidden />
          </div>
        </div>

        <div className="answer-row sp-answers">
          {solved ? (
            <button className="big-button next anim-bounce" onClick={next}>
              Next ➜
            </button>
          ) : (
            <>
              <button className="big-button sp-mark" disabled={!!end} onClick={() => pickEnd('.')} aria-label="Full stop">
                <span aria-hidden>🔨</span>
                <b>.</b>
                <small>full stop</small>
              </button>
              <button className="big-button sp-mark" disabled={!!end} onClick={() => pickEnd('?')} aria-label="Question mark">
                <span aria-hidden>🪃</span>
                <b>?</b>
                <small>question</small>
              </button>
            </>
          )}
        </div>
        <p className="sp-help" style={{ '--c': META.color } as CSSProperties}>
          Tap a word that looks wrong. Pick the end mark below.
        </p>
      </div>
    </GameShell>
  );
}
