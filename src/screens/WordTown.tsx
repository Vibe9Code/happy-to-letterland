import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { TopBar } from '../components/TopBar';
import { hasModel, lookFor, SECRETS, wordFor, type Secret } from '../data/town';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { useDiary } from '../engine/diary';
import { daysUntil, useActiveList } from '../engine/lists';
import { getState, isMastered, splitTreat, useProgress } from '../engine/progress';
import { pickWords } from '../engine/scheduler';
import { addWish, foundSecret, openGift, placeThing, putAway, turnThing } from '../engine/town';
import { landSize, thingCount, type PlacedThing } from '../engine/townState';
import { useSequencer } from '../games/shared';
import { webglAvailable } from '../three/stage';
import type { WordEntry } from '../types';
import { Town3D } from './Town3D';
import { TownFlat } from './TownFlat';
import type { TownViewHandle } from './townView';
import { WishSpell } from './WishSpell';
import './WordTown.css';

type Mode = 'town' | 'wishes' | 'spell' | 'toybox';

const HELLOS = ['Woof! I love your town!', 'Make a wish! What shall we build?', 'Put friends next to each other. Something funny might happen!'];

/**
 * Three things to wish for: at least one homework word, and words she does not have in town come first.
 * One of the others is preferably a word with its own cube model.
 */
function pickWishes(homework: WordEntry[], extras: WordEntry[], have: Set<string>, days: number | null): WordEntry[] {
  const unique = [...new Map([...homework, ...extras].map((w) => [w.id, w])).values()];
  const fresh = (list: WordEntry[]) => list.filter((w) => !have.has(w.id));
  const hw = fresh(homework);
  const out = pickWords(hw.length ? hw : homework, 1, days);
  const add = (pool: WordEntry[]) => {
    const open = pool.filter((w) => !out.some((o) => o.id === w.id));
    out.push(...pickWords(open, Math.min(1, open.length), days));
  };
  const rest = fresh(unique).length >= 3 ? fresh(unique) : unique;
  add(rest.filter((w) => hasModel(w.id)));
  while (out.length < Math.min(3, unique.length)) {
    const before = out.length;
    add(rest);
    if (out.length === before) add(unique);
  }
  return shuffle(out);
}

/** Pairs of neighbours that match a secret (only those touching `uid`, when given). */
function neighbours(items: PlacedThing[], uid?: string): { secret: Secret; a: string; b: string }[] {
  const found: { secret: Secret; a: string; b: string }[] = [];
  for (const x of items) {
    for (const y of items) {
      if (Math.abs(x.x - y.x) + Math.abs(x.z - y.z) !== 1) continue;
      if (uid && x.uid !== uid && y.uid !== uid) continue;
      const secret = SECRETS.find((s) => s.a === lookFor(x.id).key && s.b === lookFor(y.id).key);
      if (secret) found.push({ secret, a: x.uid, b: y.uid });
    }
  }
  return found;
}

/** Word Town: whatever she spells comes alive in her own cube town. */
export function WordTown({ onExit }: { onExit: () => void }) {
  const state = useProgress();
  const { town, settings } = state;
  const { list, entries, extras, loading } = useActiveList();
  const [gl] = useState(() => webglAvailable());
  const [mode, setMode] = useState<Mode>('town');
  const [wishes, setWishes] = useState<WordEntry[]>([]);
  const [wish, setWish] = useState<WordEntry | null>(null);
  const [placingUid, setPlacingUid] = useState<string | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [grew, setGrew] = useState<number | null>(null);
  const view = useRef<TownViewHandle>(null);
  const played = useRef(new Set<string>());
  const toastTimer = useRef(0);
  const seq = useSequencer();
  useDiary('word-town', true);

  const things = thingCount(town);
  const size = landSize(things);
  const placing = [...town.items, ...town.toybox].find((t) => t.uid === placingUid) ?? null;
  const selected = town.items.find((t) => t.uid === selectedUid) ?? null;
  const learned = useMemo(
    () => new Set([...town.items, ...town.toybox].map((t) => t.id).filter((id) => isMastered(state.words[id]))),
    [town.items, town.toybox, state.words],
  );

  const say = useCallback((text: string, ms = 3500) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const playSecret = useCallback(
    (hit: { secret: Secret; a: string; b: string }) => {
      if (played.current.has(hit.secret.id)) return;
      played.current.add(hit.secret.id);
      foundSecret(hit.secret.id);
      view.current?.surprise(hit.secret, hit.a, hit.b);
      sfx('chime');
      speak(hit.secret.line);
      say(`🔎 ${hit.secret.line}`);
    },
    [say],
  );

  // Friends already side by side show off when she visits.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const hit = neighbours(getState().town.items).find((h) => !played.current.has(h.secret.id));
      if (hit) playSecret(hit);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [playSecret]);

  const quiet = () => {
    seq.next();
    stopSpeech();
  };

  const makeWish = () => {
    quiet();
    sfx('chime');
    setSelectedUid(null);
    setPlacingUid(null);
    const have = new Set([...town.items, ...town.toybox].map((t) => t.id));
    const next = pickWishes(entries, extras, have, daysUntil(list.dictationDate));
    setWishes(next);
    setMode('wishes');
    speak(`Make a wish! ${next.map((w) => w.word).join(', or ')}?`);
  };

  /** Hold a thing over the land until she taps a free spot. */
  const startPlacing = (uid: string, line: string) => {
    setMode('town');
    setSelectedUid(null);
    const t = getState().town;
    if (t.items.length >= landSize(thingCount(t)) ** 2 && !t.items.some((i) => i.uid === uid)) {
      say('Your land is full! Put something away first.');
      return;
    }
    setPlacingUid(uid);
    speak(line);
  };

  /** A new thing: celebrate if the land just grew, then place it. */
  const arrived = (uid: string, before: number, line: string) => {
    const after = landSize(thingCount(getState().town));
    if (after > before) {
      setGrew(after);
      sfx('win');
      startPlacing(uid, `Wow! Your land grew bigger! ${line}`);
      window.setTimeout(() => setGrew(null), 3200);
    } else startPlacing(uid, line);
  };

  const wishDone = (firstTry: boolean) => {
    if (!wish) return;
    const before = landSize(thingCount(getState().town));
    const { uid, award } = addWish(wish.id, firstTry);
    setWish(null);
    sfx('pop');
    arrived(uid, before, `Here is your ${wish.word}! Tap a glowing spot!`);
    if (award) {
      const treat = award.justReachedGoal ? ` You earned ${splitTreat(getState().treatGoal.treat).label}! Go show a grown-up!` : '';
      say(`⭐ +${award.stars} ${award.stars === 1 ? 'star' : 'stars'}!${treat}`, 4500);
    }
  };

  const onCell = (x: number, z: number) => {
    if (!placing) return;
    const { uid, id } = placing;
    placeThing(uid, x, z);
    setPlacingUid(null);
    sfx('boing');
    seq.next();
    seq.later(() => speak(`${wordFor(id)}!`), 400);
    seq.later(() => {
      const hit = neighbours(getState().town.items, uid).find((h) => !played.current.has(h.secret.id));
      if (hit) playSecret(hit);
    }, 1400);
  };

  const onThing = (uid: string) => {
    const item = town.items.find((i) => i.uid === uid);
    if (!item) return;
    setSelectedUid(uid);
    view.current?.trick(uid);
    sfx('squeak');
    speak(`${wordFor(item.id)}!`);
  };

  const gift = () => {
    quiet();
    const before = landSize(thingCount(getState().town));
    const thing = openGift();
    if (!thing) {
      speak('No presents yet. Play a game to get one!');
      say('🎁 Play a game to get a present!');
      return;
    }
    sfx('win');
    arrived(thing.uid, before, `A present! It is a ${wordFor(thing.id)}! Tap a glowing spot!`);
  };

  const viewProps = {
    ref: view,
    size,
    items: town.items,
    learned,
    night: settings.galaxy,
    placing,
    selected: selected?.uid ?? null,
    onCell,
    onThing,
    onFriend: () => {
      const line = HELLOS[Math.floor(Math.random() * HELLOS.length)];
      sfx('pop');
      speak(line);
      say(line);
    },
    onGround: () => setSelectedUid(null),
  };

  return (
    <div className="word-town">
      <TopBar
        title="Word Town"
        color="#9be88f"
        onHome={() => {
          quiet();
          onExit();
        }}
      />
      <div className="wt-body">
        <div className="wt-stage">
          {gl ? <Town3D {...viewProps} /> : <TownFlat {...viewProps} />}

          <div className="wt-chips">
            <span className="wt-chip">
              🏠 {things} {things === 1 ? 'thing' : 'things'}
            </span>
            <span className="wt-chip">
              🔎 {town.secrets.length} of {SECRETS.length} secrets found
            </span>
          </div>
          {toast && (
            <div className="wt-toast anim-pop" role="status" key={toast}>
              <span className="wt-toast-friend" aria-hidden>
                <Friend id="biscuit" mood="cheer" />
              </span>
              {toast}
            </div>
          )}
          {!toast && things === 0 && mode === 'town' && <div className="wt-toast">Make a wish and watch it come alive!</div>}
          {grew && (
            <div className="wt-grew anim-bounce" role="status">
              🎉 Your land grew! 🎉
              <small>
                {grew} × {grew}
              </small>
            </div>
          )}
          {gl && mode === 'town' && (
            <>
              <button className="wt-turn left" aria-label="Turn left" onClick={() => view.current?.turn(-1)}>
                ⟲
              </button>
              <button className="wt-turn right" aria-label="Turn right" onClick={() => view.current?.turn(1)}>
                ⟳
              </button>
            </>
          )}
        </div>

        <div className="wt-dock">
          {placing ? (
            <>
              <span className="wt-hint">👇 Tap a glowing spot!</span>
              <button className="big-button wt-small" onClick={() => setPlacingUid(null)}>
                Later
              </button>
            </>
          ) : selected ? (
            <div className="wt-bar" aria-label="Things to do">
              <button className="big-button wt-small" onClick={() => startPlacing(selected.uid, 'Tap a glowing spot!')}>
                <span aria-hidden>✋</span> Move
              </button>
              <button
                className="big-button wt-small"
                onClick={() => {
                  sfx('pop');
                  turnThing(selected.uid);
                }}
              >
                <span aria-hidden>🔄</span> Turn
              </button>
              <button
                className="big-button wt-small"
                onClick={() => {
                  sfx('whoosh');
                  putAway(selected.uid);
                  setSelectedUid(null);
                  say('🧸 Safe in your toybox!');
                }}
              >
                <span aria-hidden>🧸</span> Put away
              </button>
              <button className="wt-round" onClick={() => setSelectedUid(null)} aria-label="Done">
                ✓
              </button>
            </div>
          ) : (
            <>
              <button className="big-button next wt-wish" style={{ '--game-color': '#ffd84f' } as CSSProperties} onClick={makeWish} disabled={loading}>
                ✨ Make a wish
              </button>
              <button
                className="big-button wt-side"
                onClick={() => {
                  quiet();
                  sfx('tap');
                  setMode('toybox');
                }}
                aria-label={`Toybox, ${town.toybox.length}`}
              >
                <span aria-hidden>🧸</span>
                <b>{town.toybox.length}</b>
              </button>
              <button className={`big-button wt-side${town.gifts > 0 ? ' has-gift' : ''}`} onClick={gift} aria-label={`Presents, ${town.gifts}`}>
                <span aria-hidden>🎁</span>
                <b>{town.gifts}</b>
              </button>
            </>
          )}
        </div>

        {mode === 'wishes' && (
          <div className="wt-sheet" role="dialog" aria-label="Make a wish">
            <div className="wt-sheet-card anim-pop">
              <h2>What do you wish for?</h2>
              <div className="wt-clouds">
                {wishes.map((w, i) => (
                  <button
                    key={w.id}
                    className="wt-cloud"
                    style={{ animationDelay: `${-i * 0.8}s` }}
                    aria-label={`Wish ${i + 1}`}
                    onClick={() => {
                      quiet();
                      sfx('pop');
                      setWish(w);
                      setMode('spell');
                    }}
                  >
                    <span aria-hidden>{w.emoji}</span>
                  </button>
                ))}
              </div>
              <div className="wt-sheet-actions">
                <button className="big-button wt-small" onClick={() => speak(`${wishes.map((w) => w.word).join(', or ')}?`)}>
                  🔊 Hear them
                </button>
                <button
                  className="big-button wt-small"
                  onClick={() => {
                    quiet();
                    setMode('town');
                  }}
                >
                  ✕ Close
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'toybox' && (
          <div className="wt-sheet" role="dialog" aria-label="Toybox">
            <div className="wt-sheet-card anim-pop">
              <h2>🧸 Toybox</h2>
              {town.toybox.length === 0 ? (
                <p>Empty! Things you put away wait here.</p>
              ) : (
                <div className="wt-toys">
                  {town.toybox.map((t) => (
                    <button
                      key={t.uid}
                      className="wt-toy"
                      aria-label={wordFor(t.id)}
                      onClick={() => startPlacing(t.uid, `${wordFor(t.id)}! Tap a glowing spot!`)}
                    >
                      <span aria-hidden>{lookFor(t.id).emoji}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="wt-sheet-actions">
                <button className="big-button wt-small" onClick={() => setMode('town')}>
                  ✕ Close
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'spell' && wish && (
          <WishSpell
            key={wish.id}
            entry={wish}
            onDone={wishDone}
            onBack={() => {
              quiet();
              setWish(null);
              setMode('town');
            }}
          />
        )}
      </div>
    </div>
  );
}
