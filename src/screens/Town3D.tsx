import { useEffect, useImperativeHandle, useRef } from 'react';
import { blockAt, HEIGHT, LIFTED_LEVELS, standAt, topOf } from '../engine/blocks';
import { NEAR } from '../engine/critters';
import { landBounds, type Resident } from '../engine/townState';
import { at, cellOf, createBlockView, tappedCells, type BlockView } from '../three/blockMesh';
import { burst, createStage, easeInOut, easeOutBack, THREE, type Stage } from '../three/stage';
import { createTownKit, type Thing, type TownKit } from '../three/townModels';
import type { TownViewProps } from './townView';

const GOLDEN = ['#ffd23f', '#ffb700', '#fff3a6', '#ffffff'];
/** A thing waiting for its spot floats above everything she built. */
const hoverY = (grid: string) => {
  let top = 0;
  for (let y = 0; y < HEIGHT; y++) for (let i = 0; i < 144; i++) if (blockAt(grid, i % 12, y, Math.floor(i / 12))) top = y + 1;
  return top + 1.5;
};
const BITS = ['#ffd23f', '#ff8fc3', '#4fc3f7', '#5fd47a', '#ffffff'];

interface Spot {
  x: number;
  y: number;
  z: number;
}

interface Rec extends Thing {
  uid: string;
  phase: number;
  /** Where its tile is (null while it hovers, waiting for a spot) */
  cell: Spot | null;
  /** Shown only when its word is ready to be spelled again */
  shine: THREE.Sprite | null;
  /** A tween is moving it: leave the idle motion alone */
  busy: number;
  learned: boolean;
  /** Its cube letters wait in a present */
  hidden: boolean;
}

/** Somebody who walks about: Biscuit, or a critter who stays near its home. */
interface Walker extends Thing {
  x: number;
  z: number;
  next: number;
  phase: number;
  busy: number;
  home: Resident | null;
  /** 💬 it wants to ask something, 💤 it sleeps */
  sign: { emoji: string; sprite: THREE.Sprite } | null;
}

/** Things and walkers can both take part in a surprise. */
type Mover = Pick<Rec, 'group' | 'inner' | 'yaw' | 'busy'>;

interface World {
  stage: Stage;
  kit: TownKit;
  things: Map<string, Rec>;
  tiles: THREE.InstancedMesh;
  ring: THREE.Mesh;
  blocks: BlockView;
  bridge: THREE.Group;
  friend: Walker;
  critters: Map<string, Walker>;
  tracks: THREE.Sprite;
  dusk: boolean;
  sync: () => void;
}

/** Framing radius while building: about 6 tiles across a phone. */
const CLOSE = 3.3;

/** One land on a little 3D board. Rebuilt cleanly when it grows, when night falls or when she changes land. */
export function Town3D(props: TownViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const latest = useRef(props);
  const { ref, land, size, night, items, grid, lifted, placing, building, ghost, selected, learned, hidden, shiny, bridge, critters, asking, tracks, dusk, asleep } = props;

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const host = hostRef.current!;
    const rect = host.getBoundingClientRect();
    const tall = rect.width / Math.max(1, rect.height) < 0.95;
    const overview = { radius: size * (tall ? 0.6 : 0.5), center: [0, 0.2, 0] as [number, number, number], elevation: tall ? 1.02 : 0.74 };
    const stage = createStage(host, { boardSize: size, orbit: true, zoom: true, shadowEvery: 3, ground: land > 0 ? 'sand' : 'grass', ...overview });
    const kit = createTownKit(night);
    if (land > 0) stage.board.add(sea());
    if (night) moonlight(stage);

    const tileMat = new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.6, depthWrite: false });
    const tileGeo = new THREE.PlaneGeometry(0.7, 0.7).rotateX(-Math.PI / 2);
    const tiles = new THREE.InstancedMesh(tileGeo, tileMat, 144);
    tiles.count = 0;
    tiles.frustumCulled = false;
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff5fae, transparent: true, opacity: 0.75, depthWrite: false }),
    );
    ring.visible = false;
    stage.root.add(tiles, ring);
    const blocks = createBlockView(stage, night);

    // The way to the other land, at the edge of the board
    const way = kit.make('piece:bridge', false).group;
    way.userData.pick = 'bridge';
    way.position.set(size / 2 + 0.75, -0.1, 0);
    way.scale.setScalar(1.25);
    stage.root.add(way);

    // One friend strolls about, so even a brand-new town is alive.
    const friend: Walker = { ...kit.pup('biscuit'), x: 6, z: 6, next: performance.now() + 2500, phase: 0, busy: 0, home: null, sign: null };
    friend.group.userData.pick = 'friend';
    friend.group.position.set(at(6), 0, at(6));
    stage.root.add(friend.group);

    const prints = kit.sprite('👣');
    prints.userData.pick = 'tracks';
    prints.visible = false;
    stage.root.add(prints);

    const things = new Map<string, Rec>();
    const w: World = { stage, kit, things, tiles, ring, blocks, bridge: way, friend, critters: new Map(), tracks: prints, dusk: false, sync: () => sync(w, latest.current) };
    world.current = w;

    stage.onTap = (obj, point, hit) => {
      const p = latest.current;
      const pick = obj?.userData.pick as string | undefined;
      if (p.building) {
        if (pick === 'ghost' && hit) {
          const { block } = tappedCells(hit);
          p.onBuild({ on: 'ghost', x: block.x, z: block.z });
        } else if (pick === 'block' && hit) p.onBuild({ on: 'block', ...tappedCells(hit) });
        else if (pick) {
          p.onBuild({ on: 'thing', uid: pick });
        } else if (point) p.onBuild({ on: 'ground', next: { x: cellOf(point.x), y: 0, z: cellOf(point.z) } });
        return;
      }
      if (p.placing) {
        if (!point) return;
        const { x, z } = pick === 'block' && hit ? tappedCells(hit).block : { x: cellOf(point.x), z: cellOf(point.z) };
        const [min, max] = landBounds(p.size);
        if (x >= min && x <= max && z >= min && z <= max) p.onCell(x, z);
        return;
      }
      if (pick === 'friend') {
        hop(w.stage, w.friend.inner);
        p.onFriend();
      } else if (pick === 'bridge') p.onBridge();
      else if (pick === 'tracks') p.onTracks();
      else if (pick?.startsWith('critter:')) p.onCritter(pick.slice(8));
      else if (pick && pick !== 'block') p.onThing(pick);
      else p.onGround();
    };
    stage.onFrame = (now) => animate(w, now, latest.current);
    w.sync();

    return () => {
      world.current = null;
      blocks.dispose();
      kit.dispose();
      stage.dispose();
      tileGeo.dispose();
      tileMat.dispose();
    };
  }, [land, size, night]);

  useEffect(() => {
    world.current?.sync();
  }, [items, grid, lifted, placing, building, ghost, selected, learned, hidden, shiny, bridge, critters, asking, tracks, dusk, asleep]);

  useImperativeHandle(
    ref,
    () => ({
      trick(uid) {
        const w = world.current;
        const r = w?.things.get(uid);
        if (w && r) trick(w.stage, r);
      },
      golden(uid) {
        const w = world.current;
        const r = w?.things.get(uid);
        if (!w || !r) return;
        trick(w.stage, r);
        for (let i = 0; i < 3; i++) {
          w.stage.tween(1, () => undefined, () => burst(w.stage, r.group.position.clone().setY(r.group.position.y + 1.2 + i * 0.5), GOLDEN, 22), i * 380);
        }
      },
      turn(dir) {
        world.current?.stage.turn(dir);
      },
      nudge(right, forward) {
        world.current?.stage.nudge(right, forward);
      },
      look(cell) {
        const w = world.current;
        if (!w) return;
        const { size: s } = latest.current;
        const host = hostRef.current!;
        const tall = host.clientWidth / Math.max(1, host.clientHeight) < 0.95;
        if (cell) w.stage.glide({ radius: CLOSE, center: [at(cell.x), 0.8, at(cell.z)], elevation: 0.86 });
        else w.stage.glide({ radius: s * (tall ? 0.6 : 0.5), center: [0, 0.2, 0], elevation: tall ? 1.02 : 0.74 });
      },
      middle() {
        const c = world.current?.stage.lookingAt();
        return c ? { x: cellOf(c.x), z: cellOf(c.z) } : { x: 6, z: 6 };
      },
      surprise(secret, a, b) {
        const w = world.current;
        const second = w?.things.get(b);
        if (!w || !second) return;
        const first = w.things.get(a);
        if (first) surprise(w, secret.move, secret.bits, first, second);
        const guest = w.critters.get(a.slice(8));
        if (guest) visit(w, latest.current, guest, second, () => surprise(w, secret.move, secret.bits, guest, second));
      },
      dance(id) {
        const w = world.current;
        const c = w?.critters.get(id);
        if (!w || !c || c.busy) return;
        c.busy++;
        bits(w, '💕', c.group.position.clone().setY(c.group.position.y + 0.8), 0);
        w.stage.tween(
          2200,
          (k) => {
            c.inner.rotation.y = easeInOut(k) * Math.PI * 6;
            c.inner.position.y = Math.abs(Math.sin(k * Math.PI * 5)) * 0.6;
          },
          () => {
            c.busy--;
            c.inner.rotation.y = 0;
            c.inner.position.y = 0;
          },
        );
      },
    }),
    [],
  );

  return <div className="wt-canvas" ref={hostRef} />;
}

/** Block Island lies in the sea. */
function sea(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 11.5, 0.3, 40),
    new THREE.MeshStandardMaterial({ color: 0x5bbcf2, roughness: 0.35 }),
  );
  mesh.position.y = -0.42;
  mesh.receiveShadow = true;
  return mesh;
}

/** Golden light before bedtime. */
function sunset(stage: Stage, on: boolean): void {
  for (const light of stage.scene.children) {
    if (light instanceof THREE.HemisphereLight) light.color.set(on ? 0xffd9ae : 0xffffff);
    else if (light instanceof THREE.DirectionalLight) light.color.set(on ? 0xffa552 : 0xffffff);
  }
}

function moonlight(stage: Stage): void {
  for (const light of stage.scene.children) {
    if (light instanceof THREE.HemisphereLight) {
      light.color.set(0x9fb0ff);
      light.groundColor.set(0x2a2f6b);
      light.intensity = 1.75;
    } else if (light instanceof THREE.DirectionalLight) {
      light.color.set(0xc4d0ff);
      light.intensity = 1.6;
    }
  }
  stage.board.traverse((node) => {
    const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    mat?.color.multiply(new THREE.Color(0xa9b8e8));
  });
}

/** Make the scene match the saved town. */
function sync(w: World, p: TownViewProps): void {
  const { stage, kit, things } = w;
  const wanted = new Map<string, { id: string; cell: Spot | null; rot: number }>();
  const levels = p.lifted ? LIFTED_LEVELS : HEIGHT;
  for (const i of p.items) wanted.set(i.uid, { id: i.id, cell: { x: i.x, y: i.y, z: i.z }, rot: i.rot });
  if (p.placing) {
    const was = p.items.find((i) => i.uid === p.placing!.uid);
    wanted.set(p.placing.uid, { id: p.placing.id, cell: null, rot: was?.rot ?? 0 });
  }

  for (const [uid, r] of things) {
    const id = wanted.get(uid)?.id;
    if (id && r.learned === p.learned.has(id) && r.hidden === p.hidden.has(id)) continue;
    r.group.removeFromParent();
    things.delete(uid);
  }

  const first = things.size === 0;
  for (const [uid, want] of wanted) {
    let r = things.get(uid);
    if (!r) {
      const learned = p.learned.has(want.id);
      const hidden = p.hidden.has(want.id);
      r = { ...kit.make(want.id, learned, hidden), uid, learned, hidden, phase: Math.random() * 10, cell: want.cell, busy: 0, shine: null };
      r.group.userData.pick = uid;
      stage.root.add(r.group);
      things.set(uid, r);
      const rec = r;
      if (want.cell) {
        rec.group.position.set(at(want.cell.x), want.cell.y, at(want.cell.z));
        // grow in one after another when the town opens
        rec.group.scale.setScalar(0.01);
        stage.tween(420, (k) => rec.group.scale.setScalar(Math.max(0.01, easeOutBack(k))), undefined, first ? Math.min(900, things.size * 22) : 0);
      } else {
        const c = stage.lookingAt();
        const high = hoverY(p.grid);
        rec.group.position.set(c.x, high, c.z);
        rec.group.scale.setScalar(0.01);
        stage.tween(520, (k) => rec.group.scale.setScalar(Math.max(0.01, easeOutBack(k) * 1.35)));
        burst(stage, new THREE.Vector3(c.x, high + 0.4, c.z), BITS, 22);
      }
    } else if (!want.cell && r.cell) {
      // picked up to be moved
      const rec = r;
      const from = rec.group.position.y;
      const high = hoverY(p.grid);
      stage.tween(300, (k) => {
        rec.group.position.y = from + (high - from) * easeInOut(k);
        rec.group.scale.setScalar(1 + 0.25 * k);
      });
    } else if (want.cell && (!r.cell || r.cell.x !== want.cell.x || r.cell.y !== want.cell.y || r.cell.z !== want.cell.z)) {
      land(w, r, want.cell);
    }
    const shines = p.shiny.has(uid) && !p.placing && !p.building;
    if (shines && !r.shine) {
      r.shine = kit.sprite('✨');
      r.shine.position.y = Math.max(1, r.height) + 0.35;
      r.group.add(r.shine);
    } else if (!shines && r.shine) {
      r.shine.removeFromParent();
      r.shine = null;
    }
    r.group.visible = !want.cell || want.cell.y < levels;
    r.cell = want.cell;
    r.group.rotation.y = (want.rot * Math.PI) / 2;
  }

  // Glowing free spots
  const taken = new Set(p.items.filter((i) => i.uid !== p.placing?.uid).map((i) => `${i.x},${i.z}`));
  const m = new THREE.Matrix4();
  let n = 0;
  if (p.placing) {
    const [min, max] = landBounds(p.size);
    for (let x = min; x <= max; x++) {
      for (let z = min; z <= max; z++) {
        const y = taken.has(`${x},${z}`) ? null : standAt(p.grid, x, z, p.lifted);
        if (y !== null) w.tiles.setMatrixAt(n++, m.makeTranslation(at(x), y + 0.03, at(z)));
      }
    }
  }
  w.tiles.count = n;
  w.tiles.instanceMatrix.needsUpdate = true;
  w.blocks.show(p.grid, levels, true);
  w.blocks.ghost(p.building ? p.ghost : [], levels);
  w.bridge.visible = p.bridge;
  if (!p.night && w.dusk !== p.dusk) sunset(stage, (w.dusk = p.dusk));
  syncWalkers(w, p, levels);
  const seen = [...things.values()].filter((r) => r.group.visible).map((r) => r.group);
  const walkers = [w.friend, ...w.critters.values()].filter((c) => c.group.visible).map((c) => c.group);
  if (p.placing) stage.pickables = w.blocks.meshes();
  else if (p.building) stage.pickables = [...w.blocks.meshes(), w.blocks.ghostMesh, ...seen];
  else stage.pickables = [...w.blocks.meshes(), ...walkers, ...(p.bridge ? [w.bridge] : []), ...(w.tracks.visible ? [w.tracks] : []), ...seen];

  const chosen = p.items.find((i) => i.uid === p.selected);
  w.ring.visible = !!chosen;
  if (chosen) w.ring.position.set(at(chosen.x), chosen.y + 0.02, at(chosen.z));
}

/** Critters who moved in, their signs, and the footprints of the next one. */
function syncWalkers(w: World, p: TownViewProps, levels: number): void {
  for (const home of p.critters) {
    let c = w.critters.get(home.id);
    if (!c) {
      c = { ...w.kit.critter(home.id), x: home.x, z: home.z, next: performance.now() + 1500 + Math.random() * 3000, phase: Math.random() * 9, busy: 0, home, sign: null };
      const { group } = c;
      group.userData.pick = `critter:${home.id}`;
      group.position.set(at(home.x), topOf(p.grid, home.x, home.z), at(home.z));
      group.scale.setScalar(0.01);
      w.stage.root.add(group);
      w.critters.set(home.id, c);
      w.stage.tween(500, (k) => group.scale.setScalar(Math.max(0.01, easeOutBack(k))));
    }
    const emoji = p.asleep ? '💤' : p.asking.has(home.id) && !p.building && !p.placing ? '💬' : '';
    if ((c.sign?.emoji ?? '') !== emoji) {
      c.sign?.sprite.removeFromParent();
      c.sign = emoji ? { emoji, sprite: w.kit.sprite(emoji) } : null;
      if (c.sign) {
        c.sign.sprite.position.y = c.height + 0.45;
        c.group.add(c.sign.sprite);
      }
    }
  }
  const taken = new Set(p.items.map((i) => `${i.x},${i.z}`));
  for (const c of [w.friend, ...w.critters.values()]) {
    const floor = topOf(p.grid, c.x, c.z);
    c.group.visible = floor < levels + 1;
    if (taken.has(`${c.x},${c.z}`) || Math.abs(c.group.position.y - floor) > 0.6) stroll(w, p, c, performance.now());
  }
  w.tracks.visible = p.tracks !== null && !p.building && !p.placing && !p.asleep;
  if (p.tracks) w.tracks.position.set(at(p.tracks.x), 0.45, at(p.tracks.z));
}

/** A critter hops over to a thing it loves, then the fun starts. */
function visit(w: World, p: TownViewProps, c: Walker, to: Rec, then: () => void): void {
  const { cell } = to;
  if (!cell || c.busy) return;
  const taken = new Set(p.items.map((i) => `${i.x},${i.z}`));
  const [min, max] = landBounds(p.size);
  const spot = [[0, 1], [1, 0], [-1, 0], [0, -1]]
    .map(([dx, dz]) => ({ x: cell.x + dx, z: cell.z + dz }))
    .find((s) => s.x >= min && s.x <= max && s.z >= min && s.z <= max && !taken.has(`${s.x},${s.z}`) && topOf(p.grid, s.x, s.z) <= cell.y + 1);
  if (!spot) then();
  else walk(w, c, { ...spot, y: topOf(p.grid, spot.x, spot.z) }, then);
  c.next = performance.now() + 5000;
}

/** Drop onto a tile with a bounce. */
function land(w: World, r: Rec, cell: Spot): void {
  const from = r.group.position.clone();
  const scale = r.group.scale.x;
  const x = at(cell.x);
  const z = at(cell.z);
  const y = cell.y;
  r.busy++;
  w.stage.tween(
    520,
    (k) => {
      const e = easeInOut(k);
      r.group.position.set(from.x + (x - from.x) * e, from.y + (y - from.y) * k * k + Math.sin(k * Math.PI) * 0.7, from.z + (z - from.z) * e);
      r.group.scale.setScalar(scale + (1 - scale) * k);
    },
    () => {
      r.busy--;
      r.group.position.set(x, y, z);
      burst(w.stage, new THREE.Vector3(x, y + 0.3, z), BITS, 14);
      w.stage.tween(300, (k) => r.group.scale.set(1 + Math.sin(k * Math.PI) * 0.18, 1 - Math.sin(k * Math.PI) * 0.22, 1 + Math.sin(k * Math.PI) * 0.18));
    },
  );
}

function hop(stage: Stage, o: THREE.Object3D): void {
  stage.tween(500, (k) => {
    o.position.y = Math.sin(k * Math.PI) * 0.7;
  });
}

/** Tapping plays a bigger trick. */
function trick(stage: Stage, r: Rec): void {
  if (r.busy) return;
  r.busy++;
  const yaw = r.yaw;
  stage.tween(
    900,
    (k) => {
      const up = Math.sin(k * Math.PI);
      r.inner.position.set(0, up * (r.look.kind === 'still' ? 0.55 : 1.2), 0);
      r.inner.rotation.set(r.look.kind === 'flyer' ? -k * Math.PI * 2 : 0, yaw + easeInOut(k) * Math.PI * 2, 0);
      const s = 1 + up * 0.3;
      r.inner.scale.set(s, s + Math.sin(k * Math.PI * 4) * 0.12, s);
    },
    () => {
      r.busy--;
      r.inner.rotation.set(0, yaw, 0);
      r.inner.scale.setScalar(1);
    },
  );
}

function bits(w: World, emoji: string, from: THREE.Vector3, fall: number): void {
  for (let i = 0; i < 9; i++) {
    const s = w.kit.sprite(emoji);
    s.visible = false;
    w.stage.root.add(s);
    const dx = (Math.random() - 0.5) * 1.6;
    const dz = (Math.random() - 0.5) * 1.2;
    w.stage.tween(
      1100,
      (k) => {
        s.visible = true;
        s.position.set(from.x + dx * (0.4 + k), from.y + (fall ? -fall * k * k : k * 1.6), from.z + dz * (0.4 + k));
        s.scale.setScalar(0.6 * Math.min(1, 3 * (1 - k)) + 0.01);
      },
      () => s.removeFromParent(),
      i * 190,
    );
  }
}

function surprise(w: World, move: string, emoji: string, a: Mover, b: Mover): void {
  const A = a.group.position.clone();
  const B = b.group.position.clone();
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const dur = 2600;
  const run = (r: Mover, update: (k: number) => void) => {
    r.busy++;
    w.stage.tween(dur, update, () => {
      r.busy--;
      r.inner.position.set(0, 0, 0);
      r.inner.rotation.set(0, r.yaw, 0);
      r.inner.scale.setScalar(1);
    });
  };
  const wave = (k: number, n: number) => Math.sin(k * Math.PI * n);
  const toB = B.clone().sub(A).applyAxisAngle(new THREE.Vector3(0, 1, 0), -a.group.rotation.y);
  switch (move) {
    case 'sweep':
      run(a, (k) => {
        a.inner.rotation.y = a.yaw + wave(k, 8) * 0.9;
        a.inner.position.set(toB.x * 0.3 * Math.abs(wave(k, 4)), 0, toB.z * 0.3 * Math.abs(wave(k, 4)));
      });
      run(b, (k) => {
        b.inner.rotation.z = wave(k, 8) * 0.55;
      });
      bits(w, emoji, B.clone().setY(B.y + 0.3), 0);
      break;
    case 'rain':
      run(a, (k) => {
        const t = Math.min(1, k * 4, (1 - k) * 4);
        a.inner.position.set(toB.x * t, t * 0.8, toB.z * t);
      });
      run(b, (k) => {
        b.inner.position.y = Math.abs(wave(k, 5)) * 0.25;
      });
      bits(w, emoji, B.clone().setY(B.y + 2.2), 2);
      bits(w, '💧', B.clone().setY(B.y + 2.4), 2.2);
      break;
    case 'launch':
      run(a, (k) => {
        a.inner.position.y = k < 0.3 ? wave(k, 40) * 0.05 : Math.sin(((k - 0.3) / 0.7) * Math.PI) * 4.5;
      });
      run(b, (k) => {
        b.inner.position.y = Math.abs(wave(k, 6)) * 0.5;
      });
      bits(w, emoji, A.clone().setY(A.y + 0.4), 0);
      break;
    case 'jump':
      run(a, (k) => {
        const t = Math.sin(k * Math.PI);
        a.inner.position.set(toB.x * t, Math.abs(wave(k, 2)) * 2, toB.z * t);
      });
      run(b, (k) => {
        b.inner.scale.setScalar(1 + Math.abs(wave(k, 6)) * 0.15);
      });
      bits(w, emoji, B.clone().setY(B.y + 0.6), 0);
      break;
    default:
      for (const [r, dir] of [
        [a, 1],
        [b, -1],
      ] as const) {
        run(r, (k) => {
          r.inner.rotation.z = wave(k, 8) * 0.3 * dir;
          r.inner.position.y = Math.abs(wave(k, 8)) * 0.45;
          r.inner.rotation.y = r.yaw + (move === 'dance' ? easeInOut(k) * Math.PI * 4 * dir : 0);
        });
      }
      bits(w, emoji, mid.setY(mid.y + 1), 0);
  }
}

function walk(w: World, c: Walker, to: Spot, then?: () => void): void {
  const from = c.group.position.clone();
  c.x = to.x;
  c.z = to.z;
  c.group.rotation.y = Math.atan2(at(to.x) - from.x, at(to.z) - from.z);
  w.stage.tween(
    600,
    (k) =>
      c.group.position.set(from.x + (at(to.x) - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 0.45, from.z + (at(to.z) - from.z) * k),
    () => {
      c.group.rotation.y = 0;
      then?.();
    },
  );
}

/** Hop to a free cell next door, up or down one block at most. Critters stay near their home. */
function stroll(w: World, p: TownViewProps, c: Walker, now: number): void {
  c.next = now + 2200 + Math.random() * 2600;
  if (c.busy) return;
  const [min, max] = landBounds(p.size);
  const others = [w.friend, ...w.critters.values()].filter((o) => o !== c);
  const taken = new Set([...p.items, ...others].map((i) => `${i.x},${i.z}`));
  const here = c.group.position.y;
  const free: Spot[] = [];
  for (let x = min; x <= max; x++) {
    for (let z = min; z <= max; z++) {
      if (c.home && Math.max(Math.abs(x - c.home.x), Math.abs(z - c.home.z)) > NEAR) continue;
      if (!taken.has(`${x},${z}`)) free.push({ x, y: topOf(p.grid, x, z), z });
    }
  }
  if (free.length === 0) return;
  const near = free.filter((s) => Math.abs(s.x - c.x) + Math.abs(s.z - c.z) === 1 && Math.abs(s.y - here) <= 1.1);
  const stuck = p.items.some((i) => i.x === c.x && i.z === c.z) || Math.abs(here - topOf(p.grid, c.x, c.z)) > 0.6;
  // A bench next door? Sit down for a while.
  const bench = p.items.find((i) => i.id === 'piece:bench' && i.y === 0 && Math.abs(i.x - c.x) + Math.abs(i.z - c.z) === 1);
  if (bench && !stuck && Math.random() < 0.35 && !others.some((o) => Math.hypot(o.group.position.x - at(bench.x), o.group.position.z - at(bench.z)) < 0.5)) {
    const { x, z } = c;
    walk(w, c, { x: bench.x, y: 0.35, z: bench.z });
    // Its own cell stays free for the way back.
    c.x = x;
    c.z = z;
    c.next = now + 6000;
    return;
  }
  if (near.length === 0 && !stuck) return;
  const low = free.filter((s) => s.y === 0);
  const pool = near.length ? near : low.length ? low : free;
  walk(w, c, pool[Math.floor(Math.random() * pool.length)], () => {
    const pal = others.find((o) => !o.busy && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) === 1);
    if (!pal || Math.random() > 0.4) return;
    // Two friends meet: hello!
    hop(w.stage, c.inner);
    hop(w.stage, pal.inner);
    const heart = w.kit.sprite('💗');
    const mid = c.group.position.clone().add(pal.group.position).multiplyScalar(0.5);
    w.stage.root.add(heart);
    w.stage.tween(1200, (k) => heart.position.set(mid.x, mid.y + 1.2 + k * 0.7, mid.z), () => heart.removeFromParent());
  });
}

/** Idle life: every kind of thing moves in its own way. */
function animate(w: World, now: number, p: TownViewProps): void {
  const s = now / 1000;
  (w.tiles.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(s * 5) * 0.25;
  w.blocks.pulse(s);
  for (const c of [w.friend, ...w.critters.values()]) {
    // Somebody with a question waits for her, so it is easy to tap.
    if (now > c.next && !p.asleep && c.sign?.emoji !== '💬') stroll(w, p, c, now);
    if (c.sign) c.sign.sprite.scale.setScalar(0.7 + Math.sin(s * 4 + c.phase) * 0.1);
    if (c.busy) continue;
    c.inner.scale.y = p.asleep ? 0.86 + Math.sin(s * 1.6 + c.phase) * 0.03 : 1 + Math.sin(s * 4 + c.phase) * 0.03;
    if (c.look.kind === 'flyer') c.inner.position.y = p.asleep ? 0 : 0.2 + Math.sin(s * 2.4 + c.phase) * 0.12;
  }
  if (w.tracks.visible) w.tracks.scale.setScalar(0.62 + Math.sin(s * 3) * 0.08);
  for (const r of w.things.values()) {
    const sparkle = r.learned ? r.group.getObjectByName('sparkle') : undefined;
    if (sparkle) {
      sparkle.rotation.y = s * 2;
      sparkle.scale.setScalar(0.75 + Math.sin(s * 4 + r.phase) * 0.35);
    }
    if (r.shine) r.shine.scale.setScalar(0.62 + Math.sin(s * 3 + r.phase) * 0.12);
    if (r.busy) continue;
    const t = s + r.phase;
    const o = r.inner;
    if (!r.cell) {
      o.position.y = Math.sin(t * 3) * 0.15;
      o.rotation.y = r.yaw + Math.sin(t * 1.6) * 0.6;
      continue;
    }
    switch (r.look.kind) {
      case 'animal': {
        const k = (t % 3.4) / 0.45;
        o.position.y = k < 1 ? Math.sin(k * Math.PI) * 0.28 : 0;
        o.scale.y = 1 + Math.sin(t * 3) * 0.025;
        o.rotation.y = r.yaw + Math.sin(t * 0.8) * 0.4;
        break;
      }
      case 'flyer':
        o.position.y = 0.22 + Math.sin(t * 2.2) * 0.14;
        o.rotation.z = Math.sin(t * 2.6) * 0.1;
        o.scale.x = 1 + Math.sin(t * 9) * (r.look.key === 'cloud' || r.look.key === 'storm' ? 0.02 : 0.09);
        break;
      case 'vehicle':
        o.rotation.z = Math.sin(t * 11) * 0.025;
        o.position.x = Math.sin(t * 1.4) * 0.07;
        o.position.y = Math.abs(Math.sin(t * 11)) * 0.025;
        break;
      case 'plant':
        o.rotation.z = Math.sin(t * 1.5) * 0.08;
        o.rotation.x = Math.sin(t * 1.1) * 0.03;
        break;
      default:
        break;
    }
  }
}
