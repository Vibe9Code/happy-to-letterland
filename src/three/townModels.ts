import { triangles } from '../data/models/mesh';
import { CRITTER_BY_ID } from '../data/critters';
import { critterBoxes, pupBoxes } from '../data/models/friends';
import type { Box } from '../data/models/kit';
import { lookFor, type Look } from '../data/town';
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
  look: Pick<Look, 'key' | 'kind'>;
  /** Resting turn of `inner` */
  yaw: number;
  /** Height of the model in world units */
  height: number;
}

export interface TownKit {
  /** `hidden`: cube letters stay in their present */
  make(id: string, mastered: boolean, hidden?: boolean): Thing;
  pup(id: FriendId): Thing;
  critter(id: string): Thing;
  /** A floating emoji (little bits for surprises) */
  sprite(emoji: string): THREE.Sprite;
  dispose(): void;
}

const MODEL_SCALE = 1.3;

function merge(boxes: Box[]) {
  const { positions, normals, colors, split } = triangles(boxes);
  const geo = new THREE.BufferGeometry(),
    rgb = new Float32Array(positions.length),
    color = new THREE.Color();
  colors.forEach((c, i) => {
    color.setHex(c);
    for (let j = 0; j < 3; j++) color.toArray(rgb, 9 * i + j * 3);
  });
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      positions.map((x) => x / 10),
      3,
    ),
  );
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  if (split && split < colors.length) {
    geo.addGroup(0, 3 * split, 0);
    geo.addGroup(3 * split, 3 * (colors.length - split), 1);
  }
  return geo;
}
const GOLD_BASE: Box[] = [
  [0, 0, 0, 9.6, 0.8, 9.6, '#ffc61a'],
  [0, 0.8, 0, 8.6, 0.2, 8.6, '#ffe27a'],
];
const SPARKLE: Box[] = [
  [0, -1.4, 0, 0.7, 2.8, 0.7, '#fff3a6', 1],
  [0, -0.35, 0, 2.8, 0.7, 0.7, '#fff3a6', 1],
  [0, -0.35, 0, 0.7, 0.7, 2.8, '#fff3a6', 1],
];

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

  const emojiTexture = (emoji: string) => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.font = `100px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 6);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const thing = (look: Pick<Look, 'key' | 'kind'>, body: THREE.Object3D[], yaw: number): Thing => {
    const group = new THREE.Group();
    const inner = new THREE.Group();
    inner.add(...body);
    inner.rotation.y = yaw;
    group.add(inner);
    const box = new THREE.Box3().setFromObject(inner);
    return { group, inner, look, yaw, height: box.max.y };
  };

  return {
    make(id, mastered, hidden = false) {
      const look = lookFor(id, hidden);
      const body = mesh(look.key, look.model.boxes);
      // Friends and things fill their tile; roads, fences and ponds keep to it so they line up.
      if (!look.key.startsWith('piece:')) body.scale.setScalar(MODEL_SCALE);
      const t = thing(look, [body], look.model.yaw ?? 0);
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
      const look = { key: `friend:${id}`, kind: 'animal' as const };
      const m = mesh(`friend:${id}`, pupBoxes(id));
      m.scale.setScalar(MODEL_SCALE);
      return thing(look, [m], 0);
    },
    critter(id) {
      const { kind } = CRITTER_BY_ID[id];
      const m = mesh(`critter:${id}`, critterBoxes(id));
      m.scale.setScalar(MODEL_SCALE);
      return thing({ key: `critter:${id}`, kind }, [m], 0);
    },
    sprite(emoji) {
      const mat = material(`sprite:${emoji}`, () => new THREE.SpriteMaterial({ map: emojiTexture(emoji), depthWrite: false }));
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
