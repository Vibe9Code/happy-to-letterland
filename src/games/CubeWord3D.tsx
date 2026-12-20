import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { cubePieces, heartAlternatives, shuffle, type Piece } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import { createStage, easeInOut, easeOutBack, fontsReady, makeBlock, refaceBlock, THREE, webglAvailable, type Stage } from '../three/stage';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import { letters, useSequencer } from './shared';
import { WordBuilder } from './WordBuilder';
import './CubeWord3D.css';

/**
 * Cube Word 3D — hear the word, then find its letter cubes on a little 3D grass stage and tap
 * them in order onto the docking rail. Gold cubes with faces are the heart parts. A gust
 * scatters the cubes; on Levels 2–3 some hide behind bushes and rocks (drag to look around).
 * Goofy decoy cubes look like heart cubes until poked — then they hop, squeak and give a hint.
 * At the end the word fuses into a googly-eyed creature that does a trick while it is spelled out.
 * Falls back to the 2D Word Builder when the device has no WebGL.
 */

const GAME_ID = 'cube-word';
const META = GAME_META[GAME_ID];
const BOARD = 7;
const GOLD = '#ffd23f';
const COLORS = ['#ff6b6b', '#ff9f43', '#4fc3f7', '#5fd47a', '#a78bfa', '#ff8fc3', '#2ec4b6'];

interface CubeData {
  pick: true;
  /** Piece text, or the decoy's text */
  text: string;
  decoy: boolean;
  heart: boolean;
  gone?: boolean;
  /** extra yaw while a tween spins it */
  spin?: number;
}

export function CubeWord3D(props: GameProps) {
  const [gl] = useState(() => webglAvailable());
  return gl ? <CubeWordGame {...props} /> : <WordBuilder {...props} />;
}

function decoysFor(entry: WordEntry, pieces: Piece[], n: number): string[] {
  const have = new Set(pieces.map((p) => p.text.toLowerCase()));
  const out: string[] = [];
  for (const ci of entry.heartChunks) {
    for (const alt of heartAlternatives(entry, ci)) {
      const k = alt.toLowerCase();
      if (!alt || have.has(k) || out.some((o) => o.toLowerCase() === k)) continue;
      out.push(alt);
    }
  }
  if (out.length === 0) {
    for (const d of PATTERNS[entry.pattern].chunkDistractors) if (d && !have.has(d)) out.push(d);
  }
  return shuffle(out).slice(0, n);
}

function CubeWordGame({ words, onFinish, onExit }: GameProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [docked, setDocked] = useState(0);
  const [done, setDone] = useState(false);
  const [coach, setCoach] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>('happy');
  const seq = useSequencer();

  const entry = words[round] as WordEntry | undefined;
  const [pieces, setPieces] = useState<Piece[]>([]);

  const game = useRef({ docked: 0, wrongs: 0, slotWrongs: 0, firstWrong: undefined as string | undefined, firstTry: 0, finished: false, busy: false });
  const blocks = useRef<THREE.Group[]>([]);

  // ---- create / dispose the 3D stage
  useEffect(() => {
    let cancelled = false;
    let stage: Stage | null = null;
    void fontsReady().then(() => {
      if (cancelled || !hostRef.current) return;
      try {
        stage = createStage(hostRef.current, { boardSize: BOARD, orbit: true, radius: 4.4, center: [0, 0.3, 0] });
      } catch {
        setFailed(true);
        return;
      }
      stage.onFrame = () => {
        const az = stage!.azimuth();
        for (const b of blocks.current) {
          const d = b.userData as CubeData;
          b.rotation.y = az + (d.spin ?? 0);
        }
      };
      stageRef.current = stage;
      setReady(true);
    });
    return () => {
      cancelled = true;
      stage?.dispose();
      stageRef.current = null;
      blocks.current = [];
    };
  }, []);

  useEffect(() => () => stopSpeech(), []);

  // ---- build each round
  useEffect(() => {
    const stage = stageRef.current;
    if (!ready || !stage || !entry) return;
    stage.clear();
    blocks.current = [];
    const ps = cubePieces(entry);
    setPieces(ps);
    const g = game.current;
    g.docked = 0;
    g.wrongs = 0;
    g.slotWrongs = 0;
    g.firstWrong = undefined;
    g.busy = false;
    stage.frame({ radius: 4.4, center: [0, 0.3, 0], elevation: stage.camera.aspect < 0.8 ? 0.85 : 0.62 });

    const decoys = decoysFor(entry, ps, entry.level >= 2 ? 2 : 1);
    const half = Math.floor(BOARD / 2);
    const cells: [number, number][] = [];
    for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) cells.push([x, z]);
    const free = shuffle(cells);
    const taken = new Set<string>();
    const take = (x: number, z: number) => taken.add(`${x},${z}`);
    const isFree = (x: number, z: number) => Math.abs(x) <= half && Math.abs(z) <= half && !taken.has(`${x},${z}`);

    // Obstacles (Level 2–3): a bush or rock with a cube hiding right behind it (seen from the start view).
    const hidden: [number, number][] = [];
    if (entry.level >= 2) {
      const n = Math.min(2, ps.length);
      for (const [x, z] of free) {
        if (hidden.length >= n) break;
        if (z < -half + 1 || z > half - 1 || !isFree(x, z) || !isFree(x, z - 1)) continue;
        take(x, z);
        take(x, z - 1);
        hidden.push([x, z - 1]);
        const rock = hidden.length % 2 === 0;
        const ob = new THREE.Group();
        if (rock) {
          const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62), new THREE.MeshStandardMaterial({ color: 0xa3a8b8, roughness: 0.9, flatShading: true }));
          m.scale.set(1, 1.5, 0.9);
          m.position.y = 0.8;
          m.castShadow = true;
          ob.add(m);
        } else {
          const mat = new THREE.MeshStandardMaterial({ color: 0x3fb15a, roughness: 0.8 });
          for (const [dx, dy, r] of [
            [0, 0.62, 0.62],
            [-0.3, 1.15, 0.45],
            [0.3, 1.2, 0.42],
          ]) {
            const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
            s.position.set(dx, dy, 0);
            s.castShadow = true;
            ob.add(s);
          }
        }
        ob.position.set(x, 0, z);
        stage.root.add(ob);
        ob.scale.setScalar(0.01);
        stage.tween(500, (k) => ob.scale.setScalar(Math.max(0.01, easeOutBack(k))), undefined, 200);
      }
    }

    // Cubes: real pieces + decoys, scattered by a gust from the middle.
    const all: { text: string; heart: boolean; decoy: boolean }[] = [
      ...ps.map((p) => ({ text: p.text, heart: p.heart, decoy: false })),
      ...decoys.map((d) => ({ text: d, heart: true, decoy: true })),
    ];
    const order = shuffle(all.map((_, i) => i));
    let hi = 0;
    order.forEach((ai, k) => {
      const c = all[ai];
      let spot: [number, number] | undefined;
      // real pieces fill the hidden spots first
      if (!c.decoy && hi < hidden.length) spot = hidden[hi++];
      if (!spot) spot = free.find(([x, z]) => isFree(x, z) && (Math.abs(x) > 0 || Math.abs(z) > 0));
      if (!spot) return;
      take(spot[0], spot[1]);
      const color = c.heart ? GOLD : COLORS[k % COLORS.length];
      const b = makeBlock(stage, c.text, { color, face: c.heart ? 'kawaii' : 'none' });
      const w = b.userData.w as number;
      // wide blocks stay on the board
      const tx = Math.max(-half + w / 2 - 0.5, Math.min(half - w / 2 + 0.5, spot[0]));
      Object.assign(b.userData, { pick: true, text: c.text, decoy: c.decoy, heart: c.heart } satisfies CubeData, { w });
      b.position.set(0, 3, 0);
      b.scale.setScalar(0.01);
      stage.root.add(b);
      stage.pickables.push(b);
      blocks.current.push(b);
      const delay = 350 + k * 70;
      stage.tween(
        850,
        (t) => {
          const e = easeInOut(t);
          b.scale.setScalar(Math.max(0.01, Math.min(1, t * 2)));
          b.position.set(tx * e, 0.5 + 2.5 * (1 - e) + Math.sin(e * Math.PI) * 1.6, spot![1] * e);
          (b.userData as CubeData).spin = (1 - e) * Math.PI * 3;
        },
        () => {
          (b.userData as CubeData).spin = 0;
        },
        delay,
      );
    });
    sfx('whoosh');
    const t = window.setTimeout(() => speak(`${entry.word}. Snap the cubes for ${entry.word}!`, { rate: 0.8 }), 350);
    return () => window.clearTimeout(t);
  }, [ready, round, entry]);

  const finishGame = useCallback(() => {
    const g = game.current;
    if (g.finished) return;
    g.finished = true;
    seq.next();
    stopSpeech();
    onFinish({ correct: g.firstTry, total: words.length });
  }, [seq, onFinish, words.length]);

  const next = useCallback(() => {
    if (round + 1 >= words.length) {
      finishGame();
      return;
    }
    seq.next();
    setRound(round + 1);
    setDocked(0);
    setDone(false);
    setCoach(null);
    setMood('happy');
  }, [round, words.length, finishGame, seq]);

  /** The word fuses into a creature that does a trick. */
  const finale = useCallback(
    (stage: Stage, e: WordEntry) => {
      stage.clear();
      blocks.current = [];
      const len = e.word.length;
      const w = Math.max(2.2, 0.62 * len);
      const creature = makeBlock(stage, e.word, { color: GOLD, face: 'googly', w });
      creature.scale.set(1, 1.25, 1);
      const feet = new THREE.MeshStandardMaterial({ color: 0x2b3a67, roughness: 0.6 });
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.55), feet);
        f.position.set((s * w) / 4, -0.55, 0.1);
        f.castShadow = true;
        creature.add(f);
      }
      Object.assign(creature.userData, { pick: true, text: e.word, decoy: false, heart: true } satisfies CubeData);
      stage.root.add(creature);
      blocks.current.push(creature);
      stage.frame({ radius: Math.max(2.6, w * 0.62 + 0.6), center: [0, 0.9, 0], elevation: 0.32 });
      const trick = Math.floor(Math.random() * 3);
      creature.position.set(0, 5, 0);
      stage.tween(600, (k) => creature.position.set(0, 0.72 + 4.3 * (1 - easeOutBack(k)), 0));
      stage.tween(
        1300,
        (k) => {
          const hop = Math.sin(k * Math.PI);
          if (trick === 0) {
            // backflip
            creature.position.y = 0.72 + hop * 2.2;
            creature.rotation.x = -k * Math.PI * 2;
          } else if (trick === 1) {
            // spin
            creature.position.y = 0.72 + hop * 1.2;
            (creature.userData as CubeData).spin = k * Math.PI * 4;
          } else {
            // bounce bounce bounce
            creature.position.y = 0.72 + Math.abs(Math.sin(k * Math.PI * 3)) * 1.1;
            creature.scale.set(1 + Math.sin(k * Math.PI * 6) * 0.06, 1.25 - Math.sin(k * Math.PI * 6) * 0.08, 1);
          }
        },
        () => {
          creature.rotation.x = 0;
          creature.position.y = 0.72;
          creature.scale.set(1, 1.25, 1);
          (creature.userData as CubeData).spin = 0;
        },
        700,
      );
      sfx('win');
    },
    [],
  );

  // ---- taps on cubes
  const onTap = useCallback(
    (obj: THREE.Object3D | null) => {
      const stage = stageRef.current;
      const g = game.current;
      if (!stage || !entry || !obj || g.busy || done) return;
      const d = obj.userData as CubeData;
      const block = obj as THREE.Group;
      if (d.gone) return;
      const need = pieces[g.docked];
      if (!need) {
        // creature: tap for another spell-out
        speak(`${letters(entry.word)}. ${entry.word}!`, { rate: 0.8 });
        return;
      }
      const pattern = PATTERNS[entry.pattern];

      if (d.decoy) {
        d.gone = true;
        g.wrongs++;
        if (g.firstWrong === undefined) g.firstWrong = d.text;
        stage.pickables = stage.pickables.filter((p) => p !== block);
        refaceBlock(block, d.text, { color: '#d9d4ff', face: 'silly' });
        sfx('squeak');
        setMood('think');
        setCoach(`Hehe! Not me! ${pattern.hint}`);
        speak(`Hee hee! Not me! ${pattern.hintSay}`);
        const y0 = block.position.y;
        stage.tween(700, (k) => {
          block.position.y = y0 + Math.sin(k * Math.PI * 2) * 0.6 * (1 - k * 0.3);
        });
        stage.tween(
          450,
          (k) => block.scale.setScalar(Math.max(0.01, 1 - k)),
          () => {
            blocks.current = blocks.current.filter((b) => b !== block);
            block.removeFromParent();
            stage.disposeObject(block);
          },
          1500,
        );
        return;
      }

      if (d.text.toLowerCase() === need.text.toLowerCase()) {
        d.gone = true;
        stage.pickables = stage.pickables.filter((p) => p !== block);
        const n = g.docked + 1;
        g.docked = n;
        g.slotWrongs = 0;
        setDocked(n);
        setCoach(null);
        setMood('happy');
        sfx('pop');
        const from = block.position.clone();
        stage.tween(
          420,
          (k) => {
            block.position.set(from.x * (1 - k), from.y + Math.sin(k * Math.PI) * 1.5 + k * 2, from.z + k * 3);
            block.scale.setScalar(Math.max(0.01, 1 - k));
          },
          () => {
            blocks.current = blocks.current.filter((b) => b !== block);
            block.removeFromParent();
            stage.disposeObject(block);
          },
        );
        if (n >= pieces.length) {
          g.busy = true;
          const correct = g.wrongs === 0;
          if (correct) g.firstTry++;
          recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct, answer: g.firstWrong });
          setMood('cheer');
          seq.later(() => {
            finale(stage, entry);
            setDone(true);
            setCoach(correct ? 'Fused! You built it! 🎉' : 'Fused! You did it! 🎉');
            seq.speakThen(`${letters(entry.word)}. ${entry.word}!`, () => {});
          }, 520);
        }
        return;
      }

      // A real cube, but not the next one
      g.wrongs++;
      g.slotWrongs++;
      if (g.firstWrong === undefined) g.firstWrong = d.text;
      sfx('wrong');
      setMood('think');
      stage.tween(450, (k) => {
        block.rotation.z = Math.sin(k * Math.PI * 4) * 0.25 * (1 - k);
      });
      if (g.slotWrongs >= 2) {
        const target = blocks.current.find((b) => {
          const bd = b.userData as CubeData;
          return !bd.gone && !bd.decoy && bd.text.toLowerCase() === need.text.toLowerCase();
        });
        if (target) {
          const y0 = 0.5;
          stage.tween(1200, (k) => {
            target.position.y = y0 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.7;
          });
        }
        setCoach('Look for the bouncing cube!');
        speak('Look for the bouncing cube!');
      } else if (need.heart) {
        setCoach(pattern.hint);
        speak(`${pattern.hintSay} ${entry.word}.`);
      } else {
        setCoach('Not yet! What comes next?');
        speak(`Listen: ${entry.word}.`, { rate: 0.6 });
      }
    },
    [entry, pieces, done, seq, finale],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (stage) stage.onTap = onTap;
  }, [onTap, ready]);

  if (failed) return <WordBuilder words={words} onFinish={onFinish} onExit={onExit} />;

  if (!entry) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No words yet!" onExit={onExit}>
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
        <span className="anim-pop" key={`${round}-${coach ?? ''}`}>
          {coach ?? 'Listen! Tap the cubes in order.'}
        </span>
      }
      progress={{ current: round, total: words.length }}
      onExit={onExit}
      onReplay={() => speak(entry.word, { rate: 0.75 })}
    >
      <div className="cube-word">
        <div className="cw-stage play-panel" ref={hostRef}>
          {!ready && <div className="stage-loading">Building the stage… 🧊</div>}
          <button className="cw-picture" onClick={() => speak(entry.word, { rate: 0.75 })} aria-label="Hear the word again" key={round}>
            {entry.emoji}
          </button>
          {!done && (
            <>
              <button className="cw-turn left" aria-label="Turn left" onClick={() => stageRef.current?.turn(-1)}>
                ⟲
              </button>
              <button className="cw-turn right" aria-label="Turn right" onClick={() => stageRef.current?.turn(1)}>
                ⟳
              </button>
            </>
          )}
          {done && (
            <div className="cw-done anim-pop">
              <HeartWord entry={entry} size="lg" />
            </div>
          )}
        </div>
        <div className="cw-rail" aria-label="Docking rail">
          {done ? (
            <button className="big-button next anim-bounce cw-next" onClick={next}>
              Next ➜
            </button>
          ) : (
            pieces.map((p, i) => (
              <span key={`${round}-${i}`} className={`cw-slot${i < docked ? ' filled' : ''}${i === docked ? ' now' : ''}${p.heart && i < docked ? ' heart' : ''}`}>
                {i < docked ? p.text : ''}
              </span>
            ))
          )}
        </div>
      </div>
    </GameShell>
  );
}
