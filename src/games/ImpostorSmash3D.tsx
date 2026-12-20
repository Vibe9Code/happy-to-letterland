import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { foilsFor, shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import { burst, createStage, easeOutBack, fontsReady, makeBlock, refaceBlock, THREE, webglAvailable, type Stage } from '../three/stage';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import { letters, useSequencer } from './shared';
import './ImpostorSmash3D.css';

/**
 * Impostor Smash 3D — 2–3 block towers pop out of trapdoors, each holding up a word.
 * One is the real spelling; the others are impostors (berd, wollet, Thirsday…), and EVERY tower wears a
 * disguise so the costume never gives the answer away. Tap the real word:
 *  - right → Golden Star Crown, rule badge, the impostors explode into mini-cubes;
 *  - wrong → the mustache pops off ("Hehe, disguised!"), impostors sink at once, only the real word
 *    stays, in gold. Misspellings are on screen only until the first tap.
 * Without WebGL a flat version with the same rules is shown.
 */

const GAME_ID = 'impostor-smash';
const META = GAME_META[GAME_ID];
const GOLD = '#ffd23f';
const TOWER_COLORS = ['#ff8fc3', '#8fd3ff', '#b8f0ad'];
const ROWS = [
  { z: 1.7, y: 0.5 },
  { z: 0, y: 1.45 },
  { z: -1.7, y: 2.4 },
];

type Disguise = 'mustache' | 'glasses' | 'both';

function disguiseTexture(kind: Disguise): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  if (kind !== 'glasses') {
    ctx.fillStyle = '#3b2314';
    ctx.beginPath();
    ctx.moveTo(128, 168);
    ctx.bezierCurveTo(100, 140, 52, 150, 34, 186);
    ctx.bezierCurveTo(60, 176, 84, 196, 128, 184);
    ctx.bezierCurveTo(172, 196, 196, 176, 222, 186);
    ctx.bezierCurveTo(204, 150, 156, 140, 128, 168);
    ctx.fill();
  }
  if (kind !== 'mustache') {
    ctx.strokeStyle = '#1d2433';
    ctx.fillStyle = 'rgba(120, 200, 255, 0.35)';
    ctx.lineWidth = 12;
    for (const x of [82, 174]) {
      ctx.beginPath();
      ctx.arc(x, 96, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(122, 96);
    ctx.lineTo(134, 96);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function crown(): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.35, roughness: 0.3, emissive: 0x553300 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 20, 1, true), gold);
  band.material.side = THREE.DoubleSide;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), gold);
    spike.position.set(Math.cos(a) * 0.38, 0.25, Math.sin(a) * 0.38);
    g.add(spike);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: 0xff5fae, emissive: 0x551133 }));
  star.position.set(0, 0.1, 0.42);
  g.add(star);
  return g;
}

interface Option {
  text: string;
  real: boolean;
  disguise: Disguise;
}

function makeOptions(entry: WordEntry): Option[] {
  const foils = foilsFor(entry, entry.level >= 2 ? 2 : 1);
  const kinds: Disguise[] = shuffle(['mustache', 'glasses', 'both']);
  return shuffle([entry.word, ...foils]).map((text, i) => ({ text, real: text === entry.word, disguise: kinds[i % kinds.length] }));
}

export function ImpostorSmash3D({ words, onFinish, onExit }: GameProps) {
  const [gl] = useState(() => webglAvailable());
  const [failed, setFailed] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<null | { right: boolean; picked: string }>(null);
  const [mood, setMood] = useState<Mood>('happy');
  const seq = useSequencer();
  const stats = useRef({ correct: 0, finished: false });
  const towers = useRef<THREE.Group[]>([]);

  const entry = words[round] as WordEntry | undefined;
  const options = useMemo(() => (entry ? makeOptions(entry) : []), [entry]);
  const use3d = gl && !failed;

  useEffect(() => () => stopSpeech(), []);

  // ---- stage
  useEffect(() => {
    if (!use3d) return;
    let cancelled = false;
    let stage: Stage | null = null;
    void fontsReady().then(() => {
      if (cancelled || !hostRef.current) return;
      try {
        stage = createStage(hostRef.current, { boardSize: 7, orbit: false, radius: 4, center: [0, 1.3, 0], elevation: 0.3 });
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
      towers.current = [];
    };
  }, [use3d]);

  // ---- towers for each round
  useEffect(() => {
    const stage = stageRef.current;
    if (!ready || !stage || !entry) return;
    stage.clear();
    towers.current = [];
    let maxW = 0;
    options.forEach((opt, i) => {
      const row = ROWS[i];
      const tower = new THREE.Group();
      const plank = makeBlock(stage, opt.text, { color: TOWER_COLORS[i], w: Math.max(2, 0.5 * opt.text.length + 0.7) });
      const w = plank.userData.w as number;
      maxW = Math.max(maxW, w + 1.1);
      plank.position.set(0.55, row.y, 0);
      tower.add(plank);
      // pillar down to the floor
      if (row.y > 0.6) {
        const pillar = new THREE.Mesh(stage.shared.cube, new THREE.MeshStandardMaterial({ color: 0xc9a27a, roughness: 0.8 }));
        pillar.scale.set(w * 0.8, row.y - 0.5, 0.7);
        pillar.position.set(0.55, (row.y - 0.5) / 2, 0);
        pillar.castShadow = true;
        tower.add(pillar);
      }
      // head with a kawaii face + disguise
      const head = makeBlock(stage, '', { color: '#fff3c4', face: 'kawaii', w: 1 });
      head.position.set(-w / 2 - 0.05, row.y, 0);
      tower.add(head);
      const dis = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.95),
        new THREE.MeshStandardMaterial({ map: disguiseTexture(opt.disguise), transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }),
      );
      dis.position.set(0, 0, 0.5);
      head.add(dis);
      // trapdoor
      const door = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.3, 1.1), new THREE.MeshStandardMaterial({ color: 0x5b3b22, roughness: 0.9 }));
      door.rotation.x = -Math.PI / 2;
      door.position.set(0, 0.006, row.z);
      stage.root.add(door);

      tower.position.set(0, 0, row.z);
      tower.userData = { pick: true, idx: i, plank, head, dis };
      tower.scale.set(1, 0.01, 1);
      stage.root.add(tower);
      stage.pickables.push(tower);
      towers.current.push(tower);
      stage.tween(600, (k) => tower.scale.set(1, Math.max(0.01, easeOutBack(k)), 1), undefined, 250 + i * 220);
    });
    const top = ROWS[options.length - 1].y;
    stage.frame({ radius: Math.max(2.8, maxW / 2 + 0.4, top * 0.9 + 0.8), center: [0, top / 2 + 0.35, 0], elevation: 0.3 });
    sfx('boing');
    const t = window.setTimeout(() => speak(`Which one is the real ${entry.word}? Smash the impostors!`), 450);
    return () => window.clearTimeout(t);
  }, [ready, entry, options]);

  const choose = useCallback(
    (idx: number) => {
      if (!entry || result) return;
      const opt = options[idx];
      if (!opt) return;
      const right = opt.real;
      setResult({ right, picked: opt.text });
      if (right) stats.current.correct++;
      recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct: right, answer: right ? undefined : opt.text });
      setMood(right ? 'cheer' : 'think');

      const stage = stageRef.current;
      const realIdx = options.findIndex((o) => o.real);
      if (stage) {
        const real = towers.current[realIdx];
        const ud = real.userData as { plank: THREE.Group; head: THREE.Group; dis: THREE.Mesh };
        refaceBlock(ud.plank, entry.word, { color: GOLD, face: 'none' });
        towers.current.forEach((t, i) => {
          if (i === realIdx) return;
          stage.pickables = stage.pickables.filter((p) => p !== t);
          if (right) {
            const pos = new THREE.Vector3();
            (t.userData.plank as THREE.Group).getWorldPosition(pos);
            burst(stage, pos, [TOWER_COLORS[i], '#ffffff', '#ffd23f'], 22);
            t.visible = false;
          } else {
            stage.tween(450, (k) => t.scale.set(1, Math.max(0.01, 1 - k), 1), () => (t.visible = false));
          }
        });
        if (!right) {
          // the tapped impostor's disguise pops off first
          const tapped = towers.current[idx];
          const dis = (tapped.userData as { dis: THREE.Mesh }).dis;
          stage.tween(700, (k) => {
            dis.position.set(k * 1.2, k * 2.4 - k * k * 1.2, 0.5 + k);
            dis.rotation.z = k * 6;
          });
        }
        if (right) {
          const c = crown();
          ud.head.add(c);
          c.position.set(0, 3, 0);
          stage.tween(700, (k) => c.position.set(0, 0.62 + 2.4 * (1 - easeOutBack(k)), 0), undefined, 150);
        }
      }
      if (right) {
        sfx('win');
        window.setTimeout(() => sfx('boom'), 200);
        seq.speakThen(`Yes! ${letters(entry.word)}. ${entry.word}!`, () => {});
      } else {
        sfx('squeak');
        seq.speakThen(`Hee hee, disguised! The real word is ${entry.word}. ${letters(entry.word)}.`, () => {});
      }
    },
    [entry, options, result, seq],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.onTap = (obj) => {
      if (obj && typeof obj.userData.idx === 'number') choose(obj.userData.idx as number);
    };
  }, [choose, ready]);

  const next = () => {
    if (stats.current.finished) return;
    seq.next();
    if (round + 1 >= words.length) {
      stats.current.finished = true;
      onFinish({ correct: stats.current.correct, total: words.length });
      return;
    }
    setRound(round + 1);
    setResult(null);
    setMood('happy');
  };

  if (!entry) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No words yet!" onExit={onExit}>
        <button className="big-button next" onClick={onExit}>
          Home
        </button>
      </GameShell>
    );
  }

  const pattern = PATTERNS[entry.pattern];
  const prompt = result ? (result.right ? '👑 You found the real word!' : 'Hehe, disguised! 🥸') : 'Tap the REAL word! 🔨';

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={
        <span className="anim-pop" key={`${round}-${!!result}`}>
          {prompt}
        </span>
      }
      progress={{ current: round, total: words.length }}
      onExit={onExit}
      onReplay={() => speak(entry.word, { rate: 0.75 })}
    >
      <div className="impostor-smash">
        <div className="is3d-stage play-panel" ref={hostRef}>
          <div className="is-picture" aria-hidden key={round}>
            {entry.emoji}
          </div>
          {use3d && !ready && <div className="stage-loading">Opening the trapdoors… 🔨</div>}
          {!use3d && (
            <div className="is-flat">
              {options.map((o, i) => {
                const gone = result && !o.real;
                if (gone) return null;
                return (
                  <button key={`${round}-${i}`} className={`is-flat-tower${result && o.real ? ' gold' : ''}`} onClick={() => choose(i)}>
                    <span aria-hidden>{o.disguise === 'mustache' ? '🥸' : o.disguise === 'glasses' ? '🤓' : '😎'}</span>
                    <span className="is-flat-word">{o.text}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="is-bottom">
          {result ? (
            <>
              <div className="is-badge anim-pop" style={{ borderColor: pattern.color }}>
                <span className="is-badge-rule">
                  {pattern.emoji} {pattern.hint}
                </span>
                <HeartWord entry={entry} size="md" />
              </div>
              <button className="big-button next anim-bounce is-next" onClick={next}>
                Next ➜
              </button>
            </>
          ) : (
            <div className="is-tip">Which tower has the real spelling?</div>
          )}
        </div>
      </div>
    </GameShell>
  );
}
