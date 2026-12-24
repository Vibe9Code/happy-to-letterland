import { BLOCK_BY_CH } from '../data/blocks';
import { forEachBlock, GRID, type Cell } from '../engine/blocks';
import { FACE, paintFace } from './blockArt';
import { easeOutBack, THREE, type Stage } from './stage';

/** World position of a cell's centre. */
export const at = (cell: number) => cell - 5.5;
/** Which cell a world position is in. */
export const cellOf = (world: number) => Math.round(world + 5.5);

/** The cell a tapped block is in, and the free cell next to the tapped side. */
export function tappedCells(hit: THREE.Intersection): { block: Cell; next: Cell } {
  const n = hit.face?.normal ?? new THREE.Vector3(0, 1, 0);
  const cell = (d: number): Cell => ({ x: cellOf(hit.point.x + n.x * d), y: Math.floor(hit.point.y + n.y * d), z: cellOf(hit.point.z + n.z * d) });
  return { block: cell(-0.3), next: cell(0.3) };
}

/** A cube whose top and bottom use the right half of the picture. */
function blockGeometry(): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    uv.setX(i, uv.getX(i) / 2 + (face === 2 || face === 3 ? 0.5 : 0));
  }
  return geo;
}

function frameTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = FACE * 2;
  canvas.height = FACE;
  const c = canvas.getContext('2d')!;
  for (const x of [0, FACE]) {
    c.fillStyle = x ? '#8cc0ff' : '#5a9dff';
    c.fillRect(x, 0, FACE, FACE);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.strokeRect(x + 3, 3, FACE - 6, FACE - 6);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export interface BlockView {
  /** Draw a land (only the first `levels` levels). Blocks that are new since last time pop in. */
  show(grid: string, levels: number, pop: boolean): void;
  /** The see-through shape to fill in */
  ghost(cells: (Cell & { ch: string })[], levels: number): void;
  /** What can be tapped */
  meshes(): THREE.Object3D[];
  ghostMesh: THREE.InstancedMesh;
  pulse(seconds: number): void;
  dispose(): void;
}

const CAPACITY = GRID * GRID * 6;

/** All blocks of one kind are one instanced mesh, so a full land stays cheap to draw. */
export function createBlockView(stage: Stage, night: boolean): BlockView {
  const geo = blockGeometry();
  geo.userData.shared = true;
  const kinds = new Map<string, THREE.InstancedMesh>();
  const textures: THREE.Texture[] = [];
  const matrix = new THREE.Matrix4();
  let shown = '';
  let version = 0;

  const material = (ch: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = FACE * 2;
    canvas.height = FACE;
    const face = document.createElement('canvas');
    face.width = face.height = FACE;
    const fc = face.getContext('2d')!;
    const ctx = canvas.getContext('2d')!;
    for (const top of [false, true]) {
      paintFace(fc, ch, top);
      ctx.drawImage(face, top ? FACE : 0, 0);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    textures.push(map);
    const look = BLOCK_BY_CH[ch]?.look;
    const mat = new THREE.MeshStandardMaterial({ map, roughness: look === 'clear' ? 0.2 : 0.75, transparent: look === 'clear' });
    if (look === 'glow') {
      mat.emissive.set('#ffd257');
      mat.emissiveMap = map;
      mat.emissiveIntensity = night ? 0.9 : 0.3;
    }
    mat.userData.shared = true;
    return mat;
  };

  const kind = (ch: string) => {
    let mesh = kinds.get(ch);
    if (!mesh) {
      mesh = new THREE.InstancedMesh(geo, material(ch), CAPACITY);
      mesh.count = 0;
      mesh.castShadow = BLOCK_BY_CH[ch]?.look !== 'clear';
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      stage.root.add(mesh);
      kinds.set(ch, mesh);
    }
    return mesh;
  };

  // Blue glass with a white frame; only the nearest side shows, so the shape stays easy to read.
  const ghostMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: frameTexture(), transparent: true, opacity: 0.6 }), 64);
  ghostMesh.count = 0;
  ghostMesh.frustumCulled = false;
  ghostMesh.userData.pick = 'ghost';
  stage.root.add(ghostMesh);

  // Taps look here, not at the pretty blocks: those may still be popping in when she taps quickly.
  const solid = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), CAPACITY);
  solid.count = 0;
  solid.visible = false;
  solid.userData.pick = 'block';
  stage.root.add(solid);

  return {
    ghostMesh,
    show(grid, levels, pop) {
      version++;
      solid.count = 0;
      const mine = version;
      const fresh: { mesh: THREE.InstancedMesh; index: number; x: number; y: number; z: number }[] = [];
      for (const mesh of kinds.values()) mesh.count = 0;
      forEachBlock(grid, (ch, x, y, z) => {
        if (y >= levels) return;
        const mesh = kind(ch);
        const index = mesh.count++;
        mesh.setMatrixAt(index, matrix.makeTranslation(at(x), y + 0.5, at(z)));
        solid.setMatrixAt(solid.count++, matrix);
        const i = (y * GRID + z) * GRID + x;
        if (pop && shown && shown[i] !== ch) fresh.push({ mesh, index, x, y, z });
      });
      for (const mesh of kinds.values()) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
      solid.boundingSphere = null; // measured again at the next tap
      shown = grid;
      const q = new THREE.Quaternion();
      const size = new THREE.Vector3();
      const place = new THREE.Vector3();
      for (const f of fresh.slice(0, 40)) {
        stage.tween(260, (k) => {
          if (mine !== version) return;
          const s = Math.max(0.05, easeOutBack(k));
          f.mesh.setMatrixAt(f.index, matrix.compose(place.set(at(f.x), f.y + s / 2, at(f.z)), q, size.setScalar(s)));
          f.mesh.instanceMatrix.needsUpdate = true;
        });
      }
    },
    ghost(cells, levels) {
      let n = 0;
      for (const c of cells) if (c.y < levels && n < 64) ghostMesh.setMatrixAt(n++, matrix.makeScale(0.9, 0.9, 0.9).setPosition(at(c.x), c.y + 0.5, at(c.z)));
      ghostMesh.count = n;
      ghostMesh.visible = n > 0;
      ghostMesh.instanceMatrix.needsUpdate = true;
      ghostMesh.boundingSphere = null;
    },
    meshes: () => [solid],
    pulse(seconds) {
      (ghostMesh.material as THREE.MeshBasicMaterial).opacity = 0.62 + Math.sin(seconds * 4) * 0.14;
    },
    dispose() {
      geo.dispose();
      textures.forEach((t) => t.dispose());
      kinds.forEach((m) => {
        (m.material as THREE.Material).dispose();
        m.dispose();
      });
      ghostMesh.dispose();
      solid.dispose();
    },
  };
}
