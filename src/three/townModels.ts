import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CRITTER_BY_ID } from '../data/critters';
import { friendBoxes, lookFor, type Box, type Look } from '../data/town';
import type { FriendId } from '../data/friends';
import { THREE } from './stage';

/**
 * Meshes for Word Town. One merged, vertex-coloured geometry per model, cached and marked
 * `userData.shared` so the stage leaves it alone. Make one kit per stage and dispose it with the stage.
 */

export interface Thing {
  /** Stands on its tile (position and quarter turns) */
  group: THREE.Group;
  /** Moves about: hops, flaps, sways */
  inner: THREE.Group;
  look: Look;
  /** Resting turn of `inner` */
  yaw: number;
  /** Height of the model in world units */
  height: number;
}

export interface TownKit {
  make(id: string, mastered: boolean): Thing;
  pup(id: FriendId): Thing;
  critter(id: string): Thing;
  /** A floating emoji (little bits for surprises) */
  sprite(emoji: string): THREE.Sprite;
  dispose(): void;
}

const INK = '#1d2433';
const MODEL_SCALE = 1.3;

function paint(box: Box): THREE.BufferGeometry {
  const [x, y, z, w, h, d, color] = box;
  const geo = new THREE.BoxGeometry(w / 10, h / 10, d / 10);
  geo.translate(x / 10, (y + h / 2) / 10, z / 10);
  geo.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Plain boxes are group 0; glowing ones (windows, lamps) group 1. */
function merge(boxes: Box[]): THREE.BufferGeometry {
  const parts = [boxes.filter((b) => !b[7]), boxes.filter((b) => b[7])]
    .filter((list) => list.length > 0)
    .map((list) => {
      const painted = list.map(paint);
      const one = mergeGeometries(painted);
      painted.forEach((g) => g.dispose());
      return one;
    });
  if (parts.length === 1) return parts[0];
  const all = mergeGeometries(parts, true);
  parts.forEach((g) => g.dispose());
  return all;
}

const TOY_EXTRAS: Box[] = [
  [-1.7, 0, 0.6, 2, 2, 2.6, '#ff9f43'],
  [1.7, 0, 0.6, 2, 2, 2.6, '#ff9f43'],
  [-1.7, 8.4, 2.4, 2.8, 2.8, 1.6, '#ffffff'],
  [1.7, 8.4, 2.4, 2.8, 2.8, 1.6, '#ffffff'],
  [-1.4, 8.8, 3.25, 1.3, 1.4, 0.2, INK],
  [2.1, 9.5, 3.25, 1.3, 1.4, 0.2, INK],
];
const GOLD_BASE: Box[] = [
  [0, 0, 0, 9.6, 0.8, 9.6, '#ffc61a'],
  [0, 0.8, 0, 8.6, 0.2, 8.6, '#ffe27a'],
];
const SPARKLE: Box[] = [
  [0, -1.4, 0, 0.7, 2.8, 0.7, '#fff3a6', 1],
  [0, -0.35, 0, 2.8, 0.7, 0.7, '#fff3a6', 1],
  [0, -0.35, 0, 0.7, 0.7, 2.8, '#fff3a6', 1],
];
const PASTELS = ['#ffd6e8', '#d5efff', '#e4ffd2', '#fff0b8', '#eadcff', '#ffe0c2'];

export function createTownKit(night: boolean): TownKit {
  const geometries = new Map<string, THREE.BufferGeometry>();
  const materials = new Map<string, THREE.Material>();

  const share = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    x.userData.shared = true;
    return x;
  };
  const geometry = (key: string, build: () => THREE.BufferGeometry) => {
    let g = geometries.get(key);
    if (!g) geometries.set(key, (g = share(build())));
    return g;
  };
  const material = <T extends THREE.Material>(key: string, build: () => T): T => {
    let m = materials.get(key) as T | undefined;
    if (!m) materials.set(key, (m = share(build())));
    return m;
  };

  const plain = () => material('plain', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }));
  const glow = () =>
    material(
      'glow',
      () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#ffd257', emissiveIntensity: night ? 0.85 : 0.12 }),
    );

  const mesh = (key: string, boxes: Box[]) => {
    const geo = geometry(key, () => merge(boxes));
    const onlyGlow = boxes.every((b) => b[7]);
    const m = new THREE.Mesh(geo, onlyGlow ? glow() : geo.groups.length > 1 ? [plain(), glow()] : plain());
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const emojiTexture = (emoji: string, bg: string | null) => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(29, 36, 51, 0.18)';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, size, size);
    }
    ctx.font = `${bg ? 82 : 100}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 6);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const thing = (look: Look, body: THREE.Object3D[], yaw: number): Thing => {
    const group = new THREE.Group();
    const inner = new THREE.Group();
    inner.add(...body);
    inner.rotation.y = yaw;
    group.add(inner);
    const box = new THREE.Box3().setFromObject(inner);
    return { group, inner, look, yaw, height: box.max.y };
  };

  return {
    make(id, mastered) {
      const look = lookFor(id);
      let body: THREE.Object3D[];
      if (look.model) {
        const m = mesh(look.key, look.model.boxes);
        // Friends and things fill their tile; roads, fences and ponds keep to it so they line up.
        if (!look.key.startsWith('piece:')) m.scale.setScalar(MODEL_SCALE);
        body = [m];
      } else {
        const tint = PASTELS[[...look.emoji].reduce((n, c) => n + c.codePointAt(0)!, 0) % PASTELS.length];
        const face = material(`toy:${look.emoji}`, () => new THREE.MeshStandardMaterial({ map: emojiTexture(look.emoji, tint), roughness: 0.6 }));
        const cube = new THREE.Mesh(geometry('toy-cube', () => new THREE.BoxGeometry(0.68, 0.68, 0.68).translate(0, 0.52, 0)), face);
        cube.castShadow = true;
        const extras = mesh('toy-extras', TOY_EXTRAS);
        extras.castShadow = false;
        cube.scale.setScalar(MODEL_SCALE);
        extras.scale.setScalar(MODEL_SCALE);
        body = [cube, extras];
      }
      const t = thing(look, body, look.model?.yaw ?? 0);
      if (mastered) {
        // A learned word stands on gold and sparkles.
        const base = mesh('gold-base', GOLD_BASE);
        const sparkle = mesh('sparkle', SPARKLE);
        sparkle.name = 'sparkle';
        sparkle.castShadow = false;
        sparkle.position.set(0.32, Math.max(0.9, t.height) + 0.35, 0.2);
        const lift = new THREE.Group();
        lift.position.y = 0.1;
        lift.add(t.inner);
        t.group.add(base, lift, sparkle);
      }
      return t;
    },
    pup(id) {
      const look: Look = { key: `friend:${id}`, kind: 'animal', emoji: '🐶', model: null };
      const m = mesh(`friend:${id}`, friendBoxes(id));
      m.scale.setScalar(MODEL_SCALE);
      return thing(look, [m], 0);
    },
    critter(id) {
      const { boxes, kind } = CRITTER_BY_ID[id];
      const m = mesh(`critter:${id}`, boxes);
      m.scale.setScalar(MODEL_SCALE);
      return thing({ key: `critter:${id}`, kind, emoji: '🐾', model: null }, [m], 0);
    },
    sprite(emoji) {
      const mat = material(`sprite:${emoji}`, () => new THREE.SpriteMaterial({ map: emojiTexture(emoji, null), depthWrite: false }));
      const s = new THREE.Sprite(mat);
      s.scale.setScalar(0.6);
      return s;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      });
      geometries.clear();
      materials.clear();
    },
  };
}
