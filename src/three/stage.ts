import * as THREE from 'three';

/**
 * A small Three.js stage shared by the 3D games (loaded only when a 3D game opens).
 * Numberblocks Play Lab look: grass checkerboard on a wooden base, soft shadows,
 * kawaii-face cubes, drag-to-orbit + turn buttons, tap picking, simple tweens.
 * `dispose()` frees every GPU resource and forces the context to be lost — iOS Safari only
 * allows a handful of live WebGL contexts, so a leaked one would break the next game.
 */

export { THREE };

const MIN_EL = 0.22;
const MAX_EL = 1.25;
export const LETTER_FONT = "'Andika', 'Fredoka', system-ui, sans-serif";

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Make sure the letter font is ready before drawing it on canvases. */
export async function fontsReady(): Promise<void> {
  try {
    await Promise.race([document.fonts.load(`700 80px ${LETTER_FONT}`), new Promise((r) => setTimeout(r, 1200))]);
  } catch {
    // canvas falls back to the next font
  }
}

export interface Tween {
  start: number;
  dur: number;
  update: (k: number) => void;
  done?: () => void;
}

export interface StageOptions {
  boardSize: number;
  orbit: boolean;
  /** Camera framing radius (world units) */
  radius: number;
  /** Where the camera looks */
  center?: [number, number, number];
  elevation?: number;
  /** Two fingers zoom and move the view (Word Town) */
  zoom?: boolean;
  ground?: 'grass' | 'sand';
  /** Redraw the shadows only every n-th frame (a big town has many) */
  shadowEvery?: number;
}

/** Closest zoom (framing radius) */
const MIN_RADIUS = 3;

export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const GROUND = {
  grass: { light: '#C9F3BB', dark: '#B6EBA6', line: 'rgba(60, 140, 70, 0.45)' },
  sand: { light: '#FBEBC0', dark: '#F5DFA6', line: 'rgba(190, 140, 60, 0.4)' },
};

function boardTexture(size: number, look: keyof typeof GROUND): THREE.CanvasTexture {
  const cell = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = cell * size;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      ctx.fillStyle = (x + z) % 2 ? GROUND[look].dark : GROUND[look].light;
      ctx.fillRect(x * cell, z * cell, cell, cell);
    }
  }
  ctx.strokeStyle = GROUND[look].line;
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size * cell);
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size * cell, i * cell);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

export type FaceStyle = 'none' | 'kawaii' | 'silly' | 'mustache' | 'glasses' | 'googly';

function drawEyes(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, gap: number, googly = false) {
  for (const x of [cx - gap, cx + gap]) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    const off = googly ? (x < cx ? -r * 0.25 : r * 0.3) : r * 0.12;
    ctx.arc(x + off, cy + (googly ? r * 0.3 : r * 0.18), r * (googly ? 0.55 : 0.48), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + off + r * 0.18, cy - r * 0.05, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Front face of a letter block: rounded tile colour, big letters, optional kawaii face.
 * `w` is the block width in world units (height is 1) so the canvas keeps the right aspect.
 */
export function blockFaceTexture(text: string, opts: { w: number; bg: string; ink: string; face: FaceStyle }): THREE.CanvasTexture {
  const H = 256;
  const W = Math.round(H * opts.w);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, W, H);
  // soft highlight band
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, 0, W, H * 0.12);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, H * 0.9, W, H * 0.1);

  const hasFace = opts.face !== 'none';
  const textY = hasFace ? H * 0.66 : H * 0.56;
  if (hasFace) {
    const eyeR = 19;
    const gap = Math.min(W * 0.22, 46);
    const cy = H * 0.22;
    if (opts.face === 'silly') {
      // squeezed >_< eyes and tongue
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        const x = W / 2 + s * gap;
        ctx.beginPath();
        ctx.moveTo(x - 14 * s, cy - 12);
        ctx.lineTo(x + 8 * s, cy);
        ctx.lineTo(x - 14 * s, cy + 12);
        ctx.stroke();
      }
    } else {
      drawEyes(ctx, W / 2, cy, eyeR, gap, opts.face === 'googly');
    }
    if (opts.face === 'glasses') {
      ctx.strokeStyle = '#1d2433';
      ctx.lineWidth = 8;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(W / 2 + s * gap, cy, eyeR + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(W / 2 - gap + eyeR + 9, cy);
      ctx.lineTo(W / 2 + gap - eyeR - 9, cy);
      ctx.stroke();
    }
    // blush
    ctx.fillStyle = 'rgba(255, 105, 140, 0.5)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(W / 2 + s * (gap + 30), cy + 26, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // letters
  ctx.fillStyle = opts.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxW = W * 0.86;
  let size = hasFace ? 150 : 180;
  ctx.font = `700 ${size}px ${LETTER_FONT}`;
  const m = ctx.measureText(text).width;
  if (m > maxW) {
    size = Math.floor((size * maxW) / m);
    ctx.font = `700 ${size}px ${LETTER_FONT}`;
  }
  ctx.fillText(text, W / 2, textY);
  return canvasTexture(canvas);
}

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  root: THREE.Group;
  /** Current camera azimuth (blocks can yaw to face it) */
  azimuth(): number;
  /** Objects that can be tapped (their userData identifies them) */
  pickables: THREE.Object3D[];
  /** `point` is where the tap landed: on the object, else on the ground (null = the sky) */
  onTap: ((obj: THREE.Object3D | null, point: THREE.Vector3 | null, hit?: THREE.Intersection) => void) | null;
  /** The grass board and its wooden base */
  board: THREE.Group;
  /** Called every frame (after tweens) */
  onFrame: ((now: number) => void) | null;
  tween(dur: number, update: (k: number) => void, done?: () => void, delay?: number): void;
  turn(dir: -1 | 1): void;
  frame(opts: { radius: number; center?: [number, number, number]; elevation?: number }): void;
  /** Move the camera there softly */
  glide(opts: { radius?: number; center?: [number, number, number]; elevation?: number }): void;
  /** Move the view over the ground, in screen directions (world units) */
  nudge(right: number, forward: number): void;
  /** Where the camera is heading */
  lookingAt(): THREE.Vector3;
  /** Remove + free everything under root (keeps the board) */
  clear(): void;
  /** Free one object's geometry/materials/textures (shared ones are skipped) */
  disposeObject(obj: THREE.Object3D): void;
  shared: {
    cube: THREE.BoxGeometry;
  };
  /** Client (CSS pixel) position of an object's centre — used by the dev smoke tests */
  screenPoint(obj: THREE.Object3D): { x: number; y: number };
  dispose(): void;
}

export function createStage(host: HTMLElement, opts: StageOptions): Stage {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  canvas.style.touchAction = 'none';
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fd39a, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = Math.max(7, opts.boardSize);
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0015;
  scene.add(sun);

  // Board: grass checkerboard on a wooden base
  const size = opts.boardSize;
  const boardTex = boardTexture(size, opts.ground ?? 'grass');
  const top = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.002;
  top.receiveShadow = true;
  const base = new THREE.Mesh(new THREE.BoxGeometry(size + 0.36, 0.34, size + 0.36), new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.85 }));
  base.position.y = -0.175;
  base.receiveShadow = true;
  const board = new THREE.Group();
  board.add(base, top);
  scene.add(board);

  const root = new THREE.Group();
  scene.add(root);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const view = {
    az: 0,
    azTarget: 0,
    el: opts.elevation ?? 0.62,
    elTarget: opts.elevation ?? 0.62,
    dist: 12,
    radius: opts.radius,
    radiusTarget: opts.radius,
    center: new THREE.Vector3(...(opts.center ?? [0, 0.6, 0])),
    centerTarget: new THREE.Vector3(...(opts.center ?? [0, 0.6, 0])),
  };
  const maxRadius = opts.radius * 1.15;
  const zoomTo = (radius: number) => {
    view.radiusTarget = Math.min(maxRadius, Math.max(MIN_RADIUS, radius));
  };

  const fit = () => {
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    view.dist = (view.radius / Math.sin(Math.min(vfov, hfov) / 2)) * 1.02;
  };
  const resize = () => {
    const r = host.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    fit();
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(host);
  window.addEventListener('resize', resize);
  resize();

  const tweens: Tween[] = [];
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const stage: Stage = {
    scene,
    camera,
    root,
    azimuth: () => view.az,
    pickables: [],
    onTap: null,
    onFrame: null,
    shared: { cube },
    board,
    tween(dur, update, done, delay = 0) {
      tweens.push({ start: performance.now() + delay, dur, update, done });
    },
    screenPoint(obj) {
      const v = new THREE.Vector3();
      obj.getWorldPosition(v);
      v.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    turn(dir) {
      view.azTarget += (dir * Math.PI) / 4;
    },
    frame(f) {
      view.radius = view.radiusTarget = f.radius;
      if (f.center) view.centerTarget.copy(view.center.set(...f.center));
      if (f.elevation !== undefined) view.el = view.elTarget = f.elevation;
      fit();
    },
    glide(g) {
      if (g.radius !== undefined) view.radiusTarget = g.radius;
      if (g.center) view.centerTarget.set(...g.center);
      if (g.elevation !== undefined) view.elTarget = g.elevation;
    },
    nudge(right, forward) {
      const sin = Math.sin(view.az);
      const cos = Math.cos(view.az);
      const half = size / 2;
      const c = view.centerTarget;
      c.x = Math.max(-half, Math.min(half, c.x + right * cos - forward * sin));
      c.z = Math.max(-half, Math.min(half, c.z - right * sin - forward * cos));
    },
    lookingAt: () => view.centerTarget.clone(),
    disposeObject(obj) {
      obj.traverse((node) => {
        const mesh = node as THREE.Mesh;
        // Cached geometry and materials (userData.shared) belong to whoever cached them.
        if (mesh.geometry && mesh.geometry !== cube && !mesh.geometry.userData.shared) mesh.geometry.dispose();
        const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
        for (const m of mats) {
          if (m.userData.shared) continue;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          m.dispose();
        }
      });
    },
    clear() {
      tweens.length = 0;
      stage.pickables = [];
      while (root.children.length) {
        const c = root.children.pop()!;
        stage.disposeObject(c);
      }
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
      stage.clear();
      stage.disposeObject(board);
      boardTex.dispose();
      cube.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };

  // ---- pointer: drag to orbit (if enabled), tap to pick
  let pointer: { id: number; x: number; y: number; moved: boolean; az: number; el: number } | null = null;
  // ---- two fingers: zoom and move (if enabled)
  const fingers = new Map<number, { x: number; y: number }>();
  let pinch: { gap: number; x: number; y: number } | null = null;
  const pinchNow = () => {
    const [a, b] = [...fingers.values()];
    return { gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const down = (e: PointerEvent) => {
    if (opts.zoom) {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) {
        // The first finger was not a tap or a turn after all.
        pointer = null;
        pinch = pinchNow();
        return;
      }
      if (fingers.size > 2) return;
    }
    if (pointer) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, az: view.azTarget, el: view.elTarget };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };
  const move = (e: PointerEvent) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size >= 2) {
      const now = pinchNow();
      zoomTo((view.radiusTarget * pinch.gap) / now.gap);
      const unit = (view.radiusTarget * 2) / Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight));
      stage.nudge((pinch.x - now.x) * unit, (now.y - pinch.y) * unit);
      pinch = now;
      return;
    }
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x;
    const dy = e.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx, dy) > 10) pointer.moved = true;
    if (pointer.moved && opts.orbit) {
      view.az = view.azTarget = pointer.az - dx * 0.011;
      view.el = view.elTarget = Math.min(MAX_EL, Math.max(MIN_EL, pointer.el + dy * 0.007));
    }
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) pinch = null;
    if (!pointer || e.pointerId !== pointer.id) return;
    const tapped = !pointer.moved && e.type === 'pointerup';
    pointer = null;
    if (!tapped || !stage.onTap) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(stage.pickables, true)[0];
    let obj: THREE.Object3D | null = hit ? hit.object : null;
    while (obj && !obj.userData.pick) obj = obj.parent;
    stage.onTap(obj, hit?.point ?? raycaster.ray.intersectPlane(ground, new THREE.Vector3()), hit);
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    zoomTo(view.radiusTarget * (1 + Math.max(-0.2, Math.min(0.2, e.deltaY * 0.002))));
  };
  if (opts.zoom) canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  // ---- loop
  let alive = true;
  let raf = 0;
  let last = performance.now();
  let frames = 0;
  const loop = (now: number) => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    view.az += (view.azTarget - view.az) * 0.14;
    view.el += (view.elTarget - view.el) * 0.14;
    // Same speed on slow and fast screens
    const ease = 1 - Math.pow(0.84, Math.min(6, (now - last) / 16.7));
    last = now;
    view.center.lerp(view.centerTarget, ease);
    if (Math.abs(view.radiusTarget - view.radius) > 0.002) {
      view.radius += (view.radiusTarget - view.radius) * ease;
      fit();
    }
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      if (now < t.start) continue;
      const k = Math.min(1, (now - t.start) / t.dur);
      t.update(k);
      if (k >= 1) {
        tweens.splice(i, 1);
        t.done?.();
      }
    }
    stage.onFrame?.(now);
    const c = view.center;
    const cosEl = Math.cos(view.el);
    camera.position.set(c.x + view.dist * cosEl * Math.sin(view.az), c.y + view.dist * Math.sin(view.el), c.z + view.dist * cosEl * Math.cos(view.az));
    camera.lookAt(c);
    if (opts.shadowEvery) {
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = frames++ % opts.shadowEvery === 0;
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  if (import.meta.env.DEV) (window as unknown as { __stage?: Stage }).__stage = Object.assign(stage, { renderer });
  return stage;
}

/** A rounded letter block: coloured box, front face = letters (+ face). Width grows with the text. */
export function makeBlock(stage: Stage, text: string, opts: { color: string; ink?: string; face?: FaceStyle; w?: number }): THREE.Group {
  const w = opts.w ?? Math.max(1, 0.62 + 0.38 * text.length);
  const g = new THREE.Group();
  const body = new THREE.Mesh(stage.shared.cube, new THREE.MeshStandardMaterial({ color: opts.color, roughness: 0.55 }));
  body.scale.set(w * 0.96, 0.96, 0.96);
  body.castShadow = true;
  body.receiveShadow = true;
  const faceMat = new THREE.MeshStandardMaterial({
    map: blockFaceTexture(text, { w, bg: opts.color, ink: opts.ink ?? '#1d2433', face: opts.face ?? 'none' }),
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 0.9), faceMat);
  front.position.z = 0.485;
  // same face on the back, so a spinning block always shows its letters
  const back = new THREE.Mesh(front.geometry, faceMat);
  back.position.z = -0.485;
  back.rotation.y = Math.PI;
  g.add(body, front, back);
  g.userData.w = w;
  return g;
}

/** Swap a block's face (e.g. a decoy reveals its silly face). */
export function refaceBlock(block: THREE.Group, text: string, opts: { color: string; ink?: string; face: FaceStyle }): void {
  const front = block.children[1] as THREE.Mesh;
  const body = block.children[0] as THREE.Mesh;
  const mat = front.material as THREE.MeshStandardMaterial;
  mat.map?.dispose();
  mat.map = blockFaceTexture(text, { w: block.userData.w as number, bg: opts.color, ink: opts.ink ?? '#1d2433', face: opts.face });
  mat.needsUpdate = true;
  (body.material as THREE.MeshStandardMaterial).color.set(opts.color);
}

/** Burst of mini-cubes (impostor explosions, celebrations). */
export function burst(stage: Stage, at: THREE.Vector3, colors: string[], n = 18): void {
  const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  const mats = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const group = new THREE.Group();
  stage.root.add(group);
  const bits = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.position.copy(at);
    m.castShadow = true;
    group.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 3;
    return { m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 3 + Math.random() * 4, spin: Math.random() * 10 };
  });
  stage.tween(1100, (k) => {
    const t = k * 1.1;
    for (const b of bits) {
      b.m.position.set(at.x + b.vx * t, Math.max(0.1, at.y + b.vy * t - 9.8 * 0.5 * t * t), at.z + b.vz * t);
      b.m.rotation.set(b.spin * t, b.spin * t * 0.7, 0);
      b.m.scale.setScalar(1 - k * 0.7);
    }
  }, () => {
    group.removeFromParent();
    geo.dispose();
    mats.forEach((m) => m.dispose());
  });
}
