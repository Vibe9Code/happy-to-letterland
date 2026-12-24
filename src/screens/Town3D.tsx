import { useEffect, useImperativeHandle, useRef } from 'react';
import { blockAt, HEIGHT, LIFTED_LEVELS, standAt, topOf } from '../engine/blocks';
import { landBounds } from '../engine/townState';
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
}

interface World {
  stage: Stage;
  kit: TownKit;
  things: Map<string, Rec>;
  tiles: THREE.InstancedMesh;
  ring: THREE.Mesh;
  blocks: BlockView;
  bridge: THREE.Group;
  friend: Thing & { x: number; z: number; next: number };
  sync: () => void;
}

/** Framing radius while building: about 6 tiles across a phone. */
const CLOSE = 3.3;

/** One land on a little 3D board. Rebuilt cleanly when it grows, when night falls or when she changes land. */
export function Town3D(props: TownViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const latest = useRef(props);
  const { ref, land, size, night, items, grid, lifted, placing, building, ghost, selected, learned, shiny, bridge } = props;

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const host = hostRef.current!;
    const rect = host.getBoundingClientRect();
    const tall = rect.width / Math.max(1, rect.height) < 0.95;
    const overview = { radius: size * (tall ? 0.6 : 0.5), center: [0, 0.2, 0] as [number, number, number], elevation: tall ? 1.02 : 0.74 };
    const stage = createStage(host, { boardSize: size, orbit: true, zoom: true, ground: land > 0 ? 'sand' : 'grass', ...overview });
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
    const pup = kit.pup('biscuit');
    const friend = { ...pup, x: 6, z: 6, next: performance.now() + 2500 };
    friend.group.userData.pick = 'friend';
    friend.group.position.set(at(6), 0, at(6));
    stage.root.add(friend.group);

    const things = new Map<string, Rec>();
    const w: World = { stage, kit, things, tiles, ring, blocks, bridge: way, friend, sync: () => sync(w, latest.current) };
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
  }, [items, grid, lifted, placing, building, ghost, selected, learned, shiny, bridge]);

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
        const first = w?.things.get(a);
        const second = w?.things.get(b);
        if (w && first && second) surprise(w, secret.move, secret.bits, first, second);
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
    if (wanted.has(uid) && r.learned === p.learned.has(wanted.get(uid)!.id)) continue;
    r.group.removeFromParent();
    things.delete(uid);
  }

  const first = things.size === 0;
  for (const [uid, want] of wanted) {
    let r = things.get(uid);
    if (!r) {
      const learned = p.learned.has(want.id);
      r = { ...kit.make(want.id, learned), uid, learned, phase: Math.random() * 10, cell: want.cell, busy: 0, shine: null };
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
  const seen = [...things.values()].filter((r) => r.group.visible).map((r) => r.group);
  if (p.placing) stage.pickables = w.blocks.meshes();
  else if (p.building) stage.pickables = [...w.blocks.meshes(), w.blocks.ghostMesh, ...seen];
  else stage.pickables = [...w.blocks.meshes(), w.friend.group, ...(p.bridge ? [w.bridge] : []), ...seen];

  const chosen = p.items.find((i) => i.uid === p.selected);
  w.ring.visible = !!chosen;
  if (chosen) w.ring.position.set(at(chosen.x), chosen.y + 0.02, at(chosen.z));

  const f = w.friend;
  f.group.visible = !p.building && topOf(p.grid, f.x, f.z) < levels + 1;
  if (taken.has(`${f.x},${f.z}`) || Math.abs(f.group.position.y - topOf(p.grid, f.x, f.z)) > 0.6) stroll(w, p, performance.now());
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

function surprise(w: World, move: string, emoji: string, a: Rec, b: Rec): void {
  const A = a.group.position.clone();
  const B = b.group.position.clone();
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const dur = 2600;
  const run = (r: Rec, update: (k: number) => void) => {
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

/** The friend hops to a free cell next door, up or down one block at most. */
function stroll(w: World, p: TownViewProps, now: number): void {
  const f = w.friend;
  f.next = now + 2200 + Math.random() * 2600;
  const [min, max] = landBounds(p.size);
  const taken = new Set(p.items.map((i) => `${i.x},${i.z}`));
  const here = f.group.position.y;
  const free: Spot[] = [];
  for (let x = min; x <= max; x++) {
    for (let z = min; z <= max; z++) if (!taken.has(`${x},${z}`)) free.push({ x, y: topOf(p.grid, x, z), z });
  }
  if (free.length === 0) {
    f.group.visible = false;
    return;
  }
  const near = free.filter((c) => Math.abs(c.x - f.x) + Math.abs(c.z - f.z) === 1 && Math.abs(c.y - here) <= 1.1);
  const stuck = taken.has(`${f.x},${f.z}`) || Math.abs(here - topOf(p.grid, f.x, f.z)) > 0.6;
  if (near.length === 0 && !stuck) return;
  const low = free.filter((c) => c.y === 0);
  const pool = near.length ? near : low.length ? low : free;
  const { x, y, z } = pool[Math.floor(Math.random() * pool.length)];
  const from = f.group.position.clone();
  f.x = x;
  f.z = z;
  f.group.rotation.y = Math.atan2(at(x) - from.x, at(z) - from.z);
  w.stage.tween(
    600,
    (k) => f.group.position.set(from.x + (at(x) - from.x) * k, from.y + (y - from.y) * k + Math.sin(k * Math.PI) * 0.45, from.z + (at(z) - from.z) * k),
    () => {
      f.group.rotation.y = 0;
    },
  );
}

/** Idle life: every kind of thing moves in its own way. */
function animate(w: World, now: number, p: TownViewProps): void {
  const s = now / 1000;
  (w.tiles.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(s * 5) * 0.25;
  w.blocks.pulse(s);
  if (now > w.friend.next && !p.building) stroll(w, p, now);
  w.friend.inner.scale.y = 1 + Math.sin(s * 4) * 0.03;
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
