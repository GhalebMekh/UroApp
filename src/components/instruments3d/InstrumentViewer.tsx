import { useEffect, useId, useRef, useState } from 'react';
import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MODELS, type ModelId } from './models';

interface Props {
  modelId: ModelId;
  selected: string | null;
  onSelect: (part: string | null) => void;
  showLabels: boolean;
  /** The "Take apart" view: parts slide to their explode offsets. */
  apart: boolean;
}

/** Reads a colour token from the rendered CSS, so no hex lives in this file. */
function token(host: HTMLElement, className: string, prop: 'color' | 'backgroundColor'): Color {
  const probe = document.createElement('span');
  probe.className = className;
  probe.style.display = 'none';
  host.appendChild(probe);
  const value = getComputedStyle(probe)[prop];
  probe.remove();
  return new Color(value);
}

function meshesOf(root: Object3D): Mesh[] {
  const out: Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh) out.push(o);
  });
  return out;
}

/**
 * The point on a part's surface nearest its middle (where its arrow lands)
 * and the part's radius (how close to zoom). Meshes hidden inside the
 * assembled instrument are ignored.
 */
function anchorOf(group: Object3D): { point: Vector3; radius: number } {
  const visible = meshesOf(group).filter((m) => !m.userData.noAnchor);
  const bounds = new Box3();
  for (const m of visible) bounds.expandByObject(m);
  const centre = bounds.getCenter(new Vector3());
  const radius = bounds.getSize(new Vector3()).length() / 2;
  const best = centre.clone();
  let bestD = Infinity;
  const a = new Vector3();
  const b = new Vector3();
  const p = new Vector3();
  // Sample along triangle edges, not just vertices: a long cylinder only has
  // vertices at its two ends, and its middle is where the arrow belongs.
  for (const m of visible) {
    const pos = m.geometry.getAttribute('position');
    if (!pos) continue;
    const index = m.geometry.getIndex();
    const tris = (index ? index.count : pos.count) / 3;
    const step = Math.max(1, Math.floor(tris / 1500));
    const vert = (k: number) => (index ? index.getX(k) : k);
    for (let t = 0; t < tris; t += step) {
      for (let e = 0; e < 3; e++) {
        a.fromBufferAttribute(pos, vert(t * 3 + e)).applyMatrix4(m.matrixWorld);
        b.fromBufferAttribute(pos, vert(t * 3 + ((e + 1) % 3))).applyMatrix4(m.matrixWorld);
        for (let s = 0; s <= 8; s++) {
          p.lerpVectors(a, b, s / 8);
          const d = p.distanceToSquared(centre);
          if (d < bestD) {
            bestD = d;
            best.copy(p);
          }
        }
      }
    }
  }
  return { point: best, radius };
}

/** Width of each label column beside the model. */
const columnWidth = (w: number) => Math.round(Math.min(120, Math.max(84, w * 0.27)));

/**
 * One instrument on a WebGL canvas: drag to turn, pinch to zoom, tap a part
 * or its label to name it. Labels sit in two columns with an arrow to each
 * part, re-laid out every frame so they follow the model as it turns.
 * Only one viewer is ever mounted (iOS caps WebGL contexts).
 */
function InstrumentViewer({ modelId, selected, onSelect, showLabels, apart }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const highlight = useRef<(id: string | null) => void>(() => {});
  const focus = useRef<(id: string | null) => void>(() => {});
  const apartOn = useRef(apart);
  apartOn.current = apart;
  const select = useRef(onSelect);
  select.current = onSelect;
  const labelsOn = useRef(showLabels);
  labelsOn.current = showLabels;
  const selectedNow = useRef(selected);
  selectedNow.current = selected;
  const labelEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const lineEls = useRef<Record<string, SVGPolylineElement | null>>({});
  const [failed, setFailed] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const parts = MODELS[modelId].parts;

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }

    const accent = token(el, 'text-violet', 'color');
    const ground = token(el, 'bg-navy-2', 'backgroundColor');
    const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(ground);
    renderer.toneMapping = ACESFilmicToneMapping;
    const canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    el.prepend(canvas);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `3D model of the ${MODELS[modelId].title.toLowerCase()}`);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envMap;
    scene.environmentIntensity = 0.7;
    renderer.toneMappingExposure = 0.85;
    room.dispose();
    pmrem.dispose();
    scene.add(new HemisphereLight(0xffffff, 0x223044, 0.6));
    const key = new DirectionalLight(0xffffff, 1.2);
    key.position.set(4, 8, 6);
    scene.add(key);
    // A cool rim light from behind picks out the edges of steel.
    const rim = new DirectionalLight(0xdfe6ff, 0.7);
    rim.position.set(-6, -3, -7);
    scene.add(rim);

    const def = MODELS[modelId];
    const model = def.build();
    // On a portrait screen stand the instrument up (patient end at the top),
    // so it fills the frame and the turntable spins it about its own axis.
    if (el.clientHeight > el.clientWidth) model.rotation.z = Math.PI / 2;

    // Where each part sits when taken apart (model-local offsets).
    const explodeTo = new Map<string, Vector3>();
    for (const pd of def.parts) if (pd.explode) explodeTo.set(pd.id, new Vector3(...pd.explode));
    const groups = new Map(model.children.map((c) => [c.name, c] as const));

    // Frame both the assembled and the taken-apart layouts.
    model.updateMatrixWorld(true);
    const box = new Box3().setFromObject(model);
    if (explodeTo.size) {
      for (const [id, off] of explodeTo) groups.get(id)?.position.copy(off);
      model.updateMatrixWorld(true);
      box.union(new Box3().setFromObject(model));
      for (const id of explodeTo.keys()) groups.get(id)?.position.set(0, 0, 0);
    }
    const size = box.getSize(new Vector3());
    model.position.sub(box.getCenter(new Vector3()));
    scene.add(model);
    model.updateMatrixWorld(true);

    // Anchors are kept in each part's own frame, so arrows ride along when
    // the part slides away in the taken-apart view.
    const anchors = new Map<string, { local: Vector3; radius: number }>();
    for (const child of model.children) {
      const a = anchorOf(child);
      anchors.set(child.name, { local: child.worldToLocal(a.point.clone()), radius: a.radius });
    }

    const camera = new PerspectiveCamera(32, 1, 0.1, 2000);
    // Trackball, not orbit (owner 2026-12-12): a drag turns the instrument any
    // way with no stop at the poles. On a phone the instrument stands upright,
    // so an orbit's sideways drag only spun it about its own long axis and an
    // up-down drag stopped at 90 degrees; now an up-down drag tumbles it end
    // over end as far as you like, as a sideways drag does on the iPad.
    const controls = new TrackballControls(camera, canvas);
    controls.noPan = true;
    controls.rotateSpeed = 3;
    controls.zoomSpeed = 1.2;
    controls.dynamicDampingFactor = 0.15;
    const spin = { on: !still };
    controls.addEventListener('start', () => {
      spin.on = false;
    });
    // Slow turntable until the first touch: turn the camera about its up axis.
    const spinAxis = new Vector3();
    const spinOffset = new Vector3();
    function turntable() {
      if (!spin.on) return;
      spinAxis.copy(camera.up).normalize();
      spinOffset.copy(camera.position).sub(controls.target).applyAxisAngle(spinAxis, 0.004);
      camera.position.copy(controls.target).add(spinOffset);
      camera.lookAt(controls.target);
    }

    let framed = false;
    let homeDist = 1;
    function fit() {
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      if (!framed) {
        // Fit the model between the two label columns, with a margin.
        const free = Math.max(w - 2 * (columnWidth(w) + 16), w * 0.35);
        const vfov = (camera.fov * Math.PI) / 180;
        const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (free / h));
        const fitW = size.x / 2 / Math.tan(hfov / 2);
        const fitH = size.y / 2 / Math.tan(vfov / 2);
        const dist = Math.max(fitW, fitH) * 1.15 + size.z / 2;
        camera.position.copy(new Vector3(0.3, 0.12, 1).normalize().multiplyScalar(dist));
        controls.minDistance = dist * 0.04;
        controls.maxDistance = dist * 2;
        camera.near = dist * 0.005;
        camera.far = dist * 10;
        homeDist = dist;
        framed = true;
      }
      camera.updateProjectionMatrix();
      controls.handleResize();
    }
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const meshes = meshesOf(model);
    const black = new Color(0x000000);
    highlight.current = (id) => {
      for (const m of meshes) {
        const mat = m.material as MeshStandardMaterial;
        const on = id !== null && m.userData.part === id;
        mat.emissive.copy(on ? accent : black);
        mat.emissiveIntensity = on ? 0.55 : 0;
      }
    };

    // A tap (not a drag) names the part under the finger. Labels take no
    // touches themselves (on a phone they cover much of the view, so a drag or
    // a pinch finger landing on one never reached the model; owner 2026-12-12):
    // a tap on a label is found here by its box instead.
    const ray = new Raycaster();
    const down = new Vector2();
    const onDown = (e: PointerEvent) => down.set(e.clientX, e.clientY);
    const labelAt = (x: number, y: number): string | null => {
      if (!labelsOn.current) return null;
      for (const [id, b] of Object.entries(labelEls.current)) {
        if (!b || b.style.visibility === 'hidden') continue;
        const r = b.getBoundingClientRect();
        if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) return id;
      }
      return null;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const label = labelAt(e.clientX, e.clientY);
      if (label) {
        select.current(selectedNow.current === label ? null : label);
        return;
      }
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      select.current((hit?.object.userData.part as string | undefined) ?? null);
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);

    const worldAnchor = (id: string, out: Vector3) => {
      const a = anchors.get(id);
      const g = groups.get(id);
      if (!a || !g) return null;
      return g.localToWorld(out.copy(a.local));
    };

    // Selecting a part flies the camera in to it; clearing flies back out.
    // The glide runs for a moment, then hands control back to the finger.
    let goal: { target: Vector3; dist: number } | null = null;
    let glide = 0;
    focus.current = (id) => {
      const a = id ? anchors.get(id) : undefined;
      if (id && a) {
        const target = worldAnchor(id, new Vector3());
        if (!target) return;
        goal = { target, dist: Math.min(homeDist, Math.max(controls.minDistance, a.radius * 4)) };
        spin.on = false;
      } else {
        goal = { target: new Vector3(), dist: homeDist };
      }
      glide = 60;
    };
    const offset = new Vector3();
    function steer() {
      if (!goal || glide <= 0) return;
      glide--;
      controls.target.lerp(goal.target, 0.1);
      offset.copy(camera.position).sub(controls.target);
      const len = offset.length();
      offset.setLength(len + (goal.dist - len) * 0.1);
      camera.position.copy(controls.target).add(offset);
    }

    // Take apart: each part eases towards its offset (or back home).
    function slide() {
      const k = apartOn.current ? 1 : 0;
      for (const [id, off] of explodeTo) {
        const g = groups.get(id);
        if (!g) continue;
        offset.copy(off).multiplyScalar(k);
        if (g.position.distanceToSquared(offset) > 1e-6) g.position.lerp(offset, 0.1);
      }
    }

    // Callouts: each label goes to the side its part is on (split at the
    // middle of the parts, keeping the sides within one of each other), each
    // column runs top to bottom in the same order as its parts so no two
    // arrows cross, and every label eases towards its slot so nothing jumps
    // while the model turns. A part keeps its side until it moves clearly
    // past the middle.
    const eased = new Map<string, number>();
    const sideOf = new Map<string, 'L' | 'R'>();
    const orderOf = new Map<'L' | 'R', string[]>();
    const p = new Vector3();
    function layout() {
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const col = columnWidth(w);
      const all = [...anchors.keys()].map((id) => {
        worldAnchor(id, p);
        p.project(camera);
        return { id, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, behind: p.z > 1 };
      });
      // A part zoomed out of the frame loses its label until it comes back.
      const inFrame = (q: (typeof all)[number]) => !q.behind && q.x > -4 && q.x < w + 4 && q.y > -4 && q.y < h + 4;
      for (const q of all) {
        const show = inFrame(q) ? '' : 'hidden';
        const label = labelEls.current[q.id];
        const line = lineEls.current[q.id];
        if (label) label.style.visibility = show;
        if (line) line.style.visibility = show;
      }
      const pts = all.filter(inFrame);
      const byX = [...pts].sort((a, b) => a.x - b.x);
      const mid = byX.length ? (byX[0]!.x + byX[byX.length - 1]!.x) / 2 : w / 2;
      for (const pt of pts) {
        const prev = sideOf.get(pt.id);
        const want = pt.x < mid ? 'L' : 'R';
        if (!prev || (prev !== want && Math.abs(pt.x - mid) > 24)) sideOf.set(pt.id, want);
      }
      // Balance: move the parts nearest the middle until the sides differ by one at most.
      const count = (sd: 'L' | 'R') => pts.filter((q) => sideOf.get(q.id) === sd).length;
      let guard = pts.length;
      while (Math.abs(count('L') - count('R')) > 1 && guard-- > 0) {
        const from = count('L') > count('R') ? 'L' : 'R';
        const movable = pts.filter((q) => sideOf.get(q.id) === from).sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid));
        sideOf.set(movable[0]!.id, from === 'L' ? 'R' : 'L');
      }
      const columns: Record<'L' | 'R', typeof pts> = { L: [], R: [] };
      for (const pt of [...pts].sort((a, b) => a.y - b.y)) columns[sideOf.get(pt.id) ?? 'L'].push(pt);

      type Pt = (typeof pts)[number];
      // Stacks a column in the given order: each label as near its part's
      // height as it can be without overlapping the one above or below.
      // The column fans out evenly about the middle of its parts, so labels
      // for parts in a line (a long scope lying flat) do not bunch up.
      const stack = (list: Pt[]) => {
        let floor = 8;
        const n = list.length;
        const mean = n ? list.reduce((a, q) => a + q.y, 0) / n : h / 2;
        const gap = n > 1 ? Math.min(58, (h - 24) / n) : 0;
        const placed = list.map((pt, i) => {
          const lh = labelEls.current[pt.id]?.offsetHeight ?? 24;
          const want = mean + (i - (n - 1) / 2) * gap;
          const y = Math.max(want - lh / 2, floor);
          floor = y + lh + 8;
          return { pt, lh, y };
        });
        let ceiling = h - 8;
        for (let i = placed.length - 1; i >= 0; i--) {
          const q = placed[i]!;
          if (q.y + q.lh > ceiling) q.y = ceiling - q.lh;
          ceiling = q.y - 8;
        }
        return placed;
      };
      // How tangled a column is: crossing arrows count heavily, length lightly.
      const cost = (side: 'L' | 'R', list: Pt[]) => {
        const edge = side === 'L' ? 8 + col : w - 8 - col;
        const segs = stack(list).map((q) => [edge, q.y + q.lh / 2, q.pt.x, q.pt.y] as const);
        let c = 0;
        for (let i = 0; i < segs.length; i++) {
          const [ax, ay, bx, by] = segs[i]!;
          c += Math.hypot(bx - ax, by - ay) * 0.001;
          for (let j = i + 1; j < segs.length; j++) {
            const [cx, cy, dx, dy] = segs[j]!;
            const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
              Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
            if (o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0) c += 1;
          }
        }
        return c;
      };

      for (const side of ['L', 'R'] as const) {
        // Start from last frame's order so labels do not shuffle, then swap
        // neighbours while that untangles the arrows.
        const ids = new Set(columns[side].map((q) => q.id));
        const byId = new Map(columns[side].map((q) => [q.id, q]));
        const prevOrder = (orderOf.get(side) ?? []).filter((id) => ids.has(id));
        const fresh = columns[side].filter((q) => !prevOrder.includes(q.id)).map((q) => q.id);
        let list = [...prevOrder, ...fresh].map((id) => byId.get(id)!);
        if (fresh.length) list.sort((a, b) => a.y - b.y);
        let best = cost(side, list);
        for (let pass = 0, improved = true; improved && pass < 8; pass++) {
          improved = false;
          for (let i = 0; i + 1 < list.length; i++) {
            const trial = [...list];
            [trial[i], trial[i + 1]] = [trial[i + 1]!, trial[i]!];
            const c = cost(side, trial);
            if (c < best - 1e-6) {
              best = c;
              list = trial;
              improved = true;
            }
          }
        }
        orderOf.set(side, list.map((q) => q.id));
        const placed = stack(list);
        for (const { pt, lh, y: target } of placed) {
          const prev = eased.get(pt.id);
          const y = prev === undefined ? target : prev + (target - prev) * 0.2;
          eased.set(pt.id, y);
          const label = labelEls.current[pt.id];
          const line = lineEls.current[pt.id];
          if (!label || !line) continue;
          const left = side === 'L' ? 8 : w - 8 - col;
          label.style.width = `${col}px`;
          label.style.textAlign = side === 'L' ? 'right' : 'left';
          label.style.transform = `translate(${left}px, ${y}px)`;
          // a short level stub off the label, then straight to the part
          const x1 = side === 'L' ? left + col + 2 : left - 2;
          const y1 = y + lh / 2;
          const knee = side === 'L' ? Math.min(x1 + 14, pt.x) : Math.max(x1 - 14, pt.x);
          line.setAttribute('points', `${x1},${y1} ${knee},${y1} ${pt.x},${pt.y}`);
        }
      }
    }

    let frame = 0;
    const tick = () => {
      slide();
      steer();
      turntable();
      controls.update();
      renderer.render(scene, camera);
      if (labelsOn.current) layout();
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      for (const m of meshes) {
        m.geometry.dispose();
        const mat = m.material as MeshStandardMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
      envMap.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      highlight.current = () => {};
      focus.current = () => {};
    };
  }, [modelId]);

  useEffect(() => {
    highlight.current(selected);
    focus.current(selected);
  }, [selected, modelId]);

  if (failed) {
    return (
      <div className="grid h-full place-items-center px-6 text-center text-[13px] text-muted">
        3D needs WebGL, which this device has turned off. The details below still apply.
      </div>
    );
  }

  return (
    <div ref={host} className="relative h-full w-full touch-none overflow-hidden">
      {showLabels && (
        <>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <marker id={`${uid}a`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto" className="text-muted">
                <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
              </marker>
              <marker id={`${uid}s`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto" className="text-violet">
                <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
              </marker>
            </defs>
            {parts.map((pt) => (
              <polyline
                key={pt.id}
                fill="none"
                strokeLinejoin="round"
                ref={(n) => {
                  lineEls.current[pt.id] = n;
                }}
                stroke="currentColor"
                strokeWidth={selected === pt.id ? 1.5 : 1}
                markerEnd={`url(#${uid}${selected === pt.id ? 's' : 'a'})`}
                className={selected === pt.id ? 'text-violet' : 'text-muted'}
              />
            ))}
          </svg>
          {parts.map((pt) => (
            <button
              key={pt.id}
              type="button"
              ref={(n) => {
                labelEls.current[pt.id] = n;
              }}
              onClick={() => onSelect(selected === pt.id ? null : pt.id)}
              aria-pressed={selected === pt.id}
              className={`pointer-events-none absolute left-0 top-0 rounded-[8px] border px-2 py-1 text-[12px] leading-[1.25] transition-colors ${
                selected === pt.id ? 'border-violet bg-violet-deep text-white' : 'border-line bg-navy/85 text-ink'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

/**
 * The model with its labels, the label switch and the selected part's note.
 * The default export, so the whole panel (and three.js) loads lazily.
 */
export default function InstrumentModelPanel({ modelId }: { modelId: ModelId }) {
  const model = MODELS[modelId];
  const [part, setPart] = useState<string | null>(null);
  const [labels, setLabels] = useState(true);
  const [apart, setApart] = useState(false);
  const canTakeApart = model.parts.some((p) => p.explode);
  const picked = model.parts.find((p) => p.id === part);
  const pill = 'min-h-[36px] rounded-full border px-3 text-[13px] transition-colors';

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted">{model.title}</p>
        <div className="flex gap-2">
          {canTakeApart && (
            <button
              type="button"
              aria-pressed={apart}
              onClick={() => setApart((on) => !on)}
              className={`${pill} ${apart ? 'border-violet bg-violet-deep text-white' : 'border-line text-muted hover:bg-steel'}`}
            >
              {apart ? 'Put together' : 'Take apart'}
            </button>
          )}
          <button type="button" aria-pressed={labels} onClick={() => setLabels((on) => !on)} className={`${pill} border-line text-muted hover:bg-steel`}>
            {labels ? 'Hide labels' : 'Show labels'}
          </button>
        </div>
      </div>
      <div className="h-[min(66dvh,600px)] overflow-hidden rounded-[16px] border border-line bg-navy-2">
        <InstrumentViewer modelId={modelId} selected={part} onSelect={setPart} showLabels={labels} apart={apart} />
      </div>
      <p className="mt-2 text-[12px] text-muted-2">
        Schematic, not to scale. Drag to turn, pinch to zoom, tap a part or label to zoom in; tap it again to zoom out.
      </p>

      <div className="mt-3 min-h-[44px] text-[14px]" aria-live="polite">
        {picked ? (
          <>
            <span className="font-medium text-ink">{picked.label}</span>
            {picked.note && <span className="text-muted">. {picked.note}</span>}
          </>
        ) : (
          <span className="text-muted-2">Tap a part or a label to read about it.</span>
        )}
      </div>
    </>
  );
}
