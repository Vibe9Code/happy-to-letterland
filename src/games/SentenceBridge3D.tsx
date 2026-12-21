import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { BRIDGES, bridgeHint, bridgeSentence, parseBridge, type Bridge, type ParsedBridge } from '../data/sentenceGames';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { burst, createStage, easeInOut, easeOutBack, fontsReady, makeBlock, THREE, webglAvailable, type Stage } from '../three/stage';
import type { GameProps } from '../types';
import { GAME_META } from './meta';
import { useSequencer } from './shared';
import './SentenceBridge3D.css';

/**
 * Sentence Bridge 3D — a river cuts across the grass stage. The sentence is a bridge of word planks with
 * 1–2 glowing gaps; a little kart waits on the left pier. Tap the right word block on the river bank:
 *  - right → it flies into the gap and is bolted in gold; when the bridge is whole the kart zooms
 *    across (wheelie + honk) while the 🏆 word counter counts every plank;
 *  - wrong → it wobbles like jelly and splashes into the river, the kart brakes ("BEEP BEEP!") and a
 *    friend gives a short hint ("so tells what happens next!"). A word needed for a LATER gap just hops back.
 * The sentence is always shown big in the sign above the stage. Without WebGL a flat bridge is used.
 */

const GAME_ID = 'sentence-bridge';
const META = GAME_META[GAME_ID];
const ROUNDS = 5;
const DECK_Y = 0.45;
const BRIDGE_Z = -0.9;
const RIVER_W = 2.2;
const CHOICE_COLORS = ['#ffb4d6', '#9fd8ff', '#c3f2b4', '#ffe08a'];
const WOOD = [0xb7834f, 0xa5713f];

function pickBridges(): Bridge[] {
  const by = (k: Bridge['kind']) => shuffle(BRIDGES.filter((b) => b.kind === k));
  const [j, q, a] = [by('join'), by('question'), by('action')];
  return shuffle([j[0], j[1], q[0], q[1], a[0]].filter(Boolean)).slice(0, ROUNDS);
}

function makeCar(): THREE.Group {
  const car = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xff4d5e, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.6), red);
  body.position.y = 0.27;
  body.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.52), new THREE.MeshStandardMaterial({ color: 0x9be3ff, roughness: 0.2 }));
  cabin.position.set(-0.08, 0.55, 0);
  cabin.castShadow = true;
  car.add(body, cabin);
  const wheelGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.12, 16);
  const black = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.7 });
  for (const [x, z] of [
    [0.3, 0.31],
    [-0.3, 0.31],
    [0.3, -0.31],
    [-0.3, -0.31],
  ]) {
    const w = new THREE.Mesh(wheelGeo, black);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.15, z);
    car.add(w);
  }
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff27a, emissive: 0x887700 });
  for (const z of [0.18, -0.18]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), lamp);
    l.position.set(0.48, 0.3, z);
    car.add(l);
  }
  // googly eyes on the windscreen
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff });
  for (const z of [0.12, -0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), white);
    eye.position.set(0.16, 0.6, z);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), black);
    pupil.position.set(0.06, 0, 0);
    eye.add(pupil);
    car.add(eye);
  }
  return car;
}

interface Scene3D {
  planks: THREE.Object3D[];
  gaps: THREE.Mesh[];
  car: THREE.Group;
  carStart: number;
  carEnd: number;
  plankX: number[];
}

export function SentenceBridge3D({ onFinish, onExit }: GameProps) {
  const [gl] = useState(() => webglAvailable());
  const [failed, setFailed] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const sceneRef = useRef<Scene3D | null>(null);
  const [ready, setReady] = useState(false);
  const [bridges] = useState(pickBridges);
  const [round, setRound] = useState(0);
  const [filled, setFilled] = useState(0);
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [wobble, setWobble] = useState<string | null>(null);
  const [crossing, setCrossing] = useState(false);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [line, setLine] = useState('');
  const seq = useSequencer();
  const stats = useRef({ correct: 0, clean: true, finished: false });
  const choiceObjs = useRef(new Map<string, THREE.Group>());

  const bridge = bridges[round];
  const parsed: ParsedBridge | null = useMemo(() => (bridge ? parseBridge(bridge) : null), [bridge]);
  const choices = useMemo(() => (parsed ? shuffle(parsed.choices) : []), [parsed]);
  const use3d = gl && !failed;

  useEffect(() => () => stopSpeech(), []);

  // ---- stage (once)
  useEffect(() => {
    if (!use3d) return;
    let cancelled = false;
    let stage: Stage | null = null;
    void fontsReady().then(() => {
      if (cancelled || !hostRef.current) return;
      try {
        stage = createStage(hostRef.current, { boardSize: 10, orbit: true, radius: 4.8, center: [0, 0.3, 0.85], elevation: 0.86 });
      } catch {
        setFailed(true);
        return;
      }
      stageRef.current = stage;
      setReady(true);
    });
    return () => {
      cancelled = true;
      stage?.dispose();
      stageRef.current = null;
      sceneRef.current = null;
    };
  }, [use3d]);

  // ---- round intro (speech + prompt)
  useEffect(() => {
    if (!bridge || !parsed) return;
    const t = window.setTimeout(() => {
      if (bridge.kind === 'question') {
        setLine('🌉 Build the QUESTION for this answer!');
        speak(`Here is the answer: ${bridge.clue} Now build the question!`);
      } else {
        setLine('🌉 Fill the gaps to fix the bridge!');
        speak(`Fill the gaps! ${bridgeSentence(parsed.planks, 'beep')}`);
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [bridge, parsed]);

  // ---- build the 3D bridge for each round
  useEffect(() => {
    const stage = stageRef.current;
    if (!ready || !stage || !parsed) return;
    stage.clear();
    choiceObjs.current.clear();
    stage.pickables = [];

    // river + ripples
    const river = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_W, 10), new THREE.MeshStandardMaterial({ color: 0x4fb3ff, roughness: 0.25, metalness: 0.1 }));
    river.rotation.x = -Math.PI / 2;
    river.position.y = 0.014;
    river.receiveShadow = true;
    stage.root.add(river);
    const ripples: THREE.Mesh[] = [];
    const rippleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 7; i++) {
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.09 + (i % 3) * 0.04, 12), rippleMat);
      r.rotation.x = -Math.PI / 2;
      r.scale.set(2.4, 1, 1);
      r.position.set(((i * 0.37) % 1.8) - 0.9, 0.02, -5 + i * 1.45);
      stage.root.add(r);
      ripples.push(r);
    }
    stage.onFrame = (now) => {
      ripples.forEach((r, i) => {
        r.position.z = ((now / 1400 + i * 1.45) % 10) - 5;
      });
    };

    // bridge planks (one per word / mark)
    const n = parsed.planks.length;
    const pw = Math.min(0.62, 6.6 / n);
    const L = n * pw;
    const plankX = parsed.planks.map((_, i) => -L / 2 + (i + 0.5) * pw);
    const planks: THREE.Object3D[] = [];
    const gaps: THREE.Mesh[] = [];
    parsed.planks.forEach((p, i) => {
      if (p.gap !== null) {
        const g = new THREE.Mesh(
          new THREE.BoxGeometry(pw * 0.9, 0.14, 1.3),
          new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0x665500, transparent: true, opacity: 0.45 }),
        );
        g.position.set(plankX[i], DECK_Y, BRIDGE_Z);
        stage.root.add(g);
        gaps[p.gap] = g;
        planks.push(g);
        return;
      }
      const plank = new THREE.Mesh(stage.shared.cube, new THREE.MeshStandardMaterial({ color: WOOD[i % 2], roughness: 0.8 }));
      plank.scale.set(pw * 0.92, 0.14, 1.3);
      plank.position.set(plankX[i], DECK_Y, BRIDGE_Z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      stage.root.add(plank);
      planks.push(plank);
    });
    // rails
    for (const z of [BRIDGE_Z + 0.68, BRIDGE_Z - 0.68]) {
      const rail = new THREE.Mesh(stage.shared.cube, new THREE.MeshStandardMaterial({ color: 0x8b5e3c }));
      rail.scale.set(L, 0.06, 0.06);
      rail.position.set(0, DECK_Y + 0.42, z);
      stage.root.add(rail);
      for (const x of [-L / 2, 0, L / 2]) {
        const post = new THREE.Mesh(stage.shared.cube, rail.material);
        post.scale.set(0.07, 0.42, 0.07);
        post.position.set(x, DECK_Y + 0.21, z);
        stage.root.add(post);
      }
    }
    // piers
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x9c7a54, roughness: 0.9 });
    for (const s of [-1, 1]) {
      const pier = new THREE.Mesh(stage.shared.cube, pierMat);
      pier.scale.set(1.2, DECK_Y + 0.07, 1.5);
      pier.position.set(s * (L / 2 + 0.6), (DECK_Y + 0.07) / 2, BRIDGE_Z);
      pier.castShadow = true;
      pier.receiveShadow = true;
      stage.root.add(pier);
    }
    // the kart
    const car = makeCar();
    const carStart = -(L / 2 + 0.6);
    const carEnd = L / 2 + 0.6;
    car.position.set(carStart, DECK_Y + 0.07, BRIDGE_Z);
    stage.root.add(car);

    // word blocks on the near banks (2 left, 2 right)
    const spots = [
      [-1, 0.75],
      [1, 0.75],
      [-1, 2.6],
      [1, 2.6],
    ];
    choices.forEach((c, i) => {
      const w = Math.min(2.6, Math.max(1, 0.55 + 0.34 * c.length));
      const block = makeBlock(stage, c, { color: CHOICE_COLORS[i % CHOICE_COLORS.length], w });
      const [side, z] = spots[i % spots.length];
      const x = side * (RIVER_W / 2 + 0.3 + w / 2);
      block.position.set(x, 0.5, z);
      block.userData = { ...block.userData, pick: true, choice: c, home: new THREE.Vector3(x, 0.5, z) };
      block.scale.setScalar(0.01);
      stage.root.add(block);
      stage.pickables.push(block);
      choiceObjs.current.set(c, block);
      stage.tween(500, (k) => block.scale.setScalar(Math.max(0.01, easeOutBack(k))), undefined, 200 + i * 140);
    });
    // glow the first gap
    gaps.forEach((g, gi) => {
      g.visible = true;
      (g.material as THREE.MeshStandardMaterial).opacity = gi === 0 ? 0.75 : 0.35;
    });

    sceneRef.current = { planks, gaps, car, carStart, carEnd, plankX };
    stage.frame({ radius: Math.max(4.5, L / 2 + 1.5), center: [0, 0.3, 0.85], elevation: 0.86 });
  }, [ready, parsed, choices]);

  // pulse the active gap
  useEffect(() => {
    const stage = stageRef.current;
    const sc = sceneRef.current;
    if (!stage || !sc) return;
    const prev = stage.onFrame;
    stage.onFrame = (now) => {
      prev?.(now);
      sc.gaps.forEach((g, gi) => {
        if (!g.visible) return;
        const mat = g.material as THREE.MeshStandardMaterial;
        mat.opacity = gi === filled ? 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(now / 220)) : 0.25;
      });
    };
    return () => {
      if (stageRef.current === stage) stage.onFrame = prev;
    };
  }, [filled, ready, parsed]);

  const driveAcross = useCallback(() => {
    if (!parsed) return;
    setCrossing(true);
    setMood('cheer');
    setLine(`🏆 ${parsed.wordCount} words! Beep beep!`);
    sfx('whoosh');
    const stage = stageRef.current;
    const sc = sceneRef.current;
    const DUR = 2400;
    if (stage && sc) {
      let counted = 0;
      stage.tween(DUR, (k) => {
        const e = easeInOut(k);
        const x = sc.carStart + (sc.carEnd - sc.carStart) * e;
        sc.car.position.x = x;
        sc.car.position.y = DECK_Y + 0.07 + Math.abs(Math.sin(k * Math.PI * 8)) * 0.05;
        sc.car.rotation.z = k > 0.55 && k < 0.8 ? Math.sin(((k - 0.55) / 0.25) * Math.PI) * 0.45 : 0;
        const passed = sc.plankX.filter((px, i) => px < x && /[a-z]/i.test(parsed.planks[i].text)).length;
        if (passed > counted) {
          counted = passed;
          setCount(passed);
          sfx('tap');
        }
      });
    } else {
      // flat version: count along with the CSS car
      parsed.planks.forEach((_, i) => seq.later(() => setCount((c) => Math.min(parsed.wordCount, c + (/[a-z]/i.test(parsed.planks[i].text) ? 1 : 0))), (DUR / parsed.planks.length) * (i + 1)));
    }
    seq.later(() => {
      setCount(parsed.wordCount);
      sfx('win');
      setDone(true);
      speak(`Beep beep! ${parsed.wordCount} words! ${bridgeSentence(parsed.planks)}`);
    }, DUR + 100);
  }, [parsed, seq]);

  const choose = useCallback(
    (c: string) => {
      if (!parsed || !bridge || crossing || filled >= parsed.answers.length || gone.has(c)) return;
      const need = parsed.answers[filled];
      const stage = stageRef.current;
      const sc = sceneRef.current;
      const obj = choiceObjs.current.get(c);
      if (c === need) {
        const nextFilled = filled + 1;
        setFilled(nextFilled);
        setGone((g) => new Set(g).add(c));
        setMood('cheer');
        sfx('correct');
        setLine(nextFilled < parsed.answers.length ? '🔩 Bolted in! One more gap!' : '🔩 Bolted in! The bridge is ready!');
        if (stage && sc && obj) {
          stage.pickables = stage.pickables.filter((p) => p !== obj);
          const gap = sc.gaps[filled];
          const from = obj.position.clone();
          const to = gap.position.clone();
          const s0 = obj.scale.x;
          stage.tween(
            650,
            (k) => {
              const e = easeInOut(k);
              obj.position.lerpVectors(from, to, e);
              obj.position.y += Math.sin(k * Math.PI) * 1.6;
              obj.scale.setScalar(s0 * (1 - 0.55 * e));
            },
            () => {
              obj.visible = false;
              gap.visible = false;
              const gold = new THREE.Mesh(stage.shared.cube, new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.3, roughness: 0.35, emissive: 0x442800 }));
              gold.scale.set((gap.geometry as THREE.BoxGeometry).parameters.width, 0.16, 1.3);
              gold.position.copy(gap.position);
              gold.castShadow = true;
              stage.root.add(gold);
              const bolt = new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 0.8, roughness: 0.3 });
              for (const z of [0.5, -0.5]) {
                const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), bolt);
                b.position.set(gap.position.x, DECK_Y + 0.09, BRIDGE_Z + z);
                stage.root.add(b);
              }
              burst(stage, gap.position.clone().setY(DECK_Y + 0.3), ['#ffd23f', '#ffffff', '#ff9fd0'], 14);
            },
          );
        }
        speak(c === '?' ? 'Question mark!' : c === '.' ? 'Full stop!' : c);
        if (nextFilled >= parsed.answers.length) {
          if (stats.current.clean) stats.current.correct++;
          seq.later(driveAcross, 1100);
        }
        return;
      }

      // wrong plank
      stats.current.clean = false;
      setMood('think');
      const later = parsed.answers.slice(filled + 1).includes(c);
      const hint = later ? { show: 'That one fits a LATER gap! Which word comes first?', say: 'That one fits a later gap! Which word comes first?' } : bridgeHint(bridge, need);
      setLine(later ? `🤔 ${hint.show}` : `🚗 BEEP BEEP! ${hint.show}`);
      sfx(later ? 'boing' : 'squeak');
      setWobble(c);
      seq.later(() => setWobble(null), 500);
      if (!later) setGone((g) => new Set(g).add(c));
      speak(later ? hint.say : `Beep beep! ${hint.say}`);
      if (stage && sc && obj) {
        const home = obj.userData.home as THREE.Vector3;
        // jelly wobble
        stage.tween(450, (k) => {
          const j = Math.sin(k * Math.PI * 5) * (1 - k) * 0.35;
          obj.scale.set(1 + j, 1 - j, 1 + j);
        });
        // the kart brakes with a little jolt
        stage.tween(400, (k) => {
          sc.car.position.x = sc.carStart + Math.sin(k * Math.PI) * 0.25;
          sc.car.rotation.z = -Math.sin(k * Math.PI) * 0.18;
        });
        if (!later) {
          stage.pickables = stage.pickables.filter((p) => p !== obj);
          const splashAt = new THREE.Vector3(0, 0.05, home.z);
          stage.tween(
            700,
            (k) => {
              obj.position.lerpVectors(home, splashAt, k);
              obj.position.y = 0.5 + Math.sin(k * Math.PI) * 1.2 - k * 0.9;
              obj.rotation.z = k * 2.5;
            },
            () => {
              obj.visible = false;
              burst(stage, splashAt, ['#4fb3ff', '#bfe6ff', '#ffffff'], 18);
              sfx('boing');
            },
            450,
          );
        }
      }
    },
    [parsed, bridge, crossing, filled, gone, seq, driveAcross],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.onTap = (obj) => {
      if (obj && typeof obj.userData.choice === 'string') choose(obj.userData.choice as string);
    };
  }, [choose, ready]);

  const next = () => {
    if (stats.current.finished) return;
    seq.next();
    stopSpeech();
    if (round + 1 >= bridges.length) {
      stats.current.finished = true;
      onFinish({ correct: stats.current.correct, total: bridges.length });
      return;
    }
    stats.current.clean = true;
    setRound(round + 1);
    setFilled(0);
    setGone(new Set());
    setCrossing(false);
    setDone(false);
    setCount(0);
    setMood('happy');
  };

  if (!bridge || !parsed) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No bridges yet!" onExit={onExit}>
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
      progress={{ current: round, total: bridges.length }}
      onExit={onExit}
      onReplay={() => speak(bridge.kind === 'question' ? `${bridge.clue} Build the question!` : bridgeSentence(parsed.planks, 'beep'))}
    >
      <div className="sentence-bridge">
        {bridge.clue && (
          <div className="sb-clue anim-pop" key={`c${round}`}>
            <span aria-hidden>💬</span> <b>Answer:</b> {bridge.clue}
          </div>
        )}
        <div className="sb-sign" key={`s${round}`} aria-label="Sentence">
          {parsed.planks.map((p, i) => {
            if (p.gap === null)
              return (
                <span key={i} className={/^[.,?!]$/.test(p.text) ? 'sb-word mark' : 'sb-word'}>
                  {p.text}
                </span>
              );
            const isFilled = p.gap < filled;
            return (
              <span key={i} className={`sb-gap${isFilled ? ' filled' : ''}${p.gap === filled ? ' active' : ''}`}>
                {isFilled ? p.text : ' '}
              </span>
            );
          })}
        </div>

        <div className="sb-stage play-panel" ref={hostRef}>
          {use3d && !ready && <div className="stage-loading">Building the bridge… 🌉</div>}
          {count > 0 && (
            <div className="sb-trophy anim-pop" aria-live="polite">
              🏆 {count} {count === 1 ? 'word' : 'words'}!
            </div>
          )}
          {!use3d && (
            <div className="sb-flat">
              <div className="sb-flat-river" aria-hidden>
                <span className={`sb-flat-car${crossing ? ' go' : ''}`}>🚗</span>
                <span className="sb-flat-planks">
                  {parsed.planks.map((p, i) => (
                    <i key={i} className={p.gap !== null && p.gap >= filled ? 'hole' : p.gap !== null ? 'gold' : ''} />
                  ))}
                </span>
              </div>
            </div>
          )}
          {!use3d && !crossing && (
            <div className="sb-flat-choices">
              {choices.map((c) =>
                gone.has(c) ? null : (
                  <button key={c} className={`sb-flat-choice${wobble === c ? ' anim-wobble' : ''}`} onClick={() => choose(c)}>
                    {c}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
        <div className="sb-bottom">
          {done ? (
            <button className="big-button next anim-bounce" onClick={next}>
              Next ➜
            </button>
          ) : (
            <div className="sb-tip" style={{ '--c': META.color } as CSSProperties}>
              {crossing ? 'Vroom! 🚗💨' : use3d ? 'Tap the word block that fits the glowing gap!' : 'Tap the word that fits the gap!'}
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
}
