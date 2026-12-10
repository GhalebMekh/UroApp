/**
 * Schematic 3D models of urology instruments, drawn in code (owner, 2026-12-08:
 * interactive 3D, Pro; same day: "very detailed, with arrows to each part").
 * No downloaded meshes, so nothing to license and it all works offline.
 *
 * These are teaching schematics, NOT to scale: long shafts are shortened and
 * thin parts thickened so they can be seen and tapped. Every labelled part and
 * every note comes from the cited text in data/instruments.ts (Sabnis,
 * Patwardhan & Ganpule, "Urology Instrumentation", 2016), or is a plain
 * structural name (hub, handle, shaft). Do not add a number here that is not
 * in that card.
 *
 * The colours below depict the objects themselves (steel, latex, a blue stent,
 * the Storz red ring, the orange 16 Fr valve), not interface meaning, so they
 * are not design tokens. The selection colour comes from the `violet` token at
 * runtime (InstrumentViewer).
 *
 * Every model lies along +X with the patient end on the right.
 */
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type ModelId =
  | 'cystoscope'
  | 'cystoscopeOneChannel'
  | 'semirigid'
  | 'semirigidAngled'
  | 'flexible'
  | 'laserFibre'
  | 'guidewire'
  | 'guidewireTips'
  | 'jjStent'
  | 'accessSheath'
  | 'uretericCatheter'
  | 'balloonDilator'
  | 'basket'
  | 'foley'
  | 'foleyCoude'
  | 'foleyThreeWay'
  | 'malecot'
  | 'resectoscope'
  | 'pcnlAccess'
  | 'forceps'
  | 'robotXi'
  | 'robotEnergy'
  | 'robotGraspers'
  | 'robotDrivers';

export type V3 = [number, number, number];

export interface PartDef {
  id: string;
  label: string;
  /** One line from the cited card; optional. */
  note?: string;
  /** Where this part moves in the "Take apart" view, in model units. */
  explode?: V3;
}

export interface ModelDef {
  title: string;
  parts: PartDef[];
  build: () => Group;
}

// ---------- materials ----------

type Finish =
  | 'steel'
  | 'dark'
  | 'rubber'
  | 'plastic'
  | 'glass'
  | 'latex'
  | 'blue'
  | 'wire'
  | 'clear'
  | 'pink'
  | 'hole'
  | 'red'
  | 'orange'
  | 'ptfe'
  | 'gold'
  | 'stone'
  | 'green'
  | 'purple'
  | 'amber'
  | 'cover'
  | 'grey';

interface FinishDef {
  color: string;
  metalness: number;
  roughness: number;
  /** Glossy lacquer over plastics and painted parts. */
  clearcoat?: number;
  /** Brushed-metal streaks. */
  anisotropy?: number;
  /** See-through (balloons, clear sheaths). */
  transmission?: number;
  sheen?: number;
}

const FINISH: Record<Finish, FinishDef> = {
  steel: { color: '#b4bbc6', metalness: 0.95, roughness: 0.3 },
  dark: { color: '#2b3242', metalness: 0.3, roughness: 0.42, clearcoat: 0.4 },
  rubber: { color: '#1d222c', metalness: 0, roughness: 0.85, sheen: 0.3 },
  plastic: { color: '#ece9e1', metalness: 0, roughness: 0.45, clearcoat: 0.5 },
  glass: { color: '#1c2a44', metalness: 0.1, roughness: 0.02, clearcoat: 1 },
  latex: { color: '#d8b98c', metalness: 0, roughness: 0.55, sheen: 0.5, clearcoat: 0.2 },
  blue: { color: '#5f86c9', metalness: 0, roughness: 0.35, clearcoat: 0.6 },
  wire: { color: '#b9c1cb', metalness: 1, roughness: 0.2 },
  clear: { color: '#e8eef6', metalness: 0, roughness: 0.08, transmission: 0.92 },
  pink: { color: '#e58fb0', metalness: 0, roughness: 0.4, clearcoat: 0.5 },
  hole: { color: '#0b0f18', metalness: 0, roughness: 1 },
  red: { color: '#c2453b', metalness: 0.1, roughness: 0.3, clearcoat: 0.8 },
  orange: { color: '#e0873a', metalness: 0, roughness: 0.35, clearcoat: 0.6 },
  ptfe: { color: '#5f7f73', metalness: 0.1, roughness: 0.32, clearcoat: 0.5 },
  gold: { color: '#c8a24a', metalness: 0.95, roughness: 0.25 },
  stone: { color: '#b49a6c', metalness: 0, roughness: 0.95 },
  green: { color: '#2f9a7a', metalness: 0.1, roughness: 0.3, clearcoat: 0.8 },
  purple: { color: '#7b4fa8', metalness: 0, roughness: 0.35, clearcoat: 0.6 },
  amber: { color: '#c9913a', metalness: 0, roughness: 0.25, clearcoat: 1 },
  cover: { color: '#8a9099', metalness: 0, roughness: 0.4, clearcoat: 0.6 },
  grey: { color: '#8f959e', metalness: 0.25, roughness: 0.45 },
};

function material(f: Finish): MeshPhysicalMaterial {
  const s = FINISH[f];
  return new MeshPhysicalMaterial({
    color: new Color(s.color),
    metalness: s.metalness,
    roughness: s.roughness,
    clearcoat: s.clearcoat ?? 0,
    clearcoatRoughness: 0.2,
    anisotropy: s.anisotropy ?? 0,
    transmission: s.transmission ?? 0,
    thickness: s.transmission ? 0.15 : 0,
    ior: 1.45,
    sheen: s.sheen ?? 0,
    side: s.transmission ? DoubleSide : undefined,
  });
}

// ---------- primitives (all along +X) ----------

const v =(p: V3) => new Vector3(...p);
const arr = (p: Vector3): V3 => [p.x, p.y, p.z];

/** A cylinder from x0 to x0+len; r0 at x0, r1 at the far end. */
function cyl(r0: number, r1: number, x0: number, len: number, f: Finish, seg = 48): Mesh {
  const g = new CylinderGeometry(r1, r0, len, seg);
  g.rotateZ(-Math.PI / 2);
  g.translate(x0 + len / 2, 0, 0);
  return new Mesh(g, material(f));
}

/** A solid of revolution about X from [x, r] pairs. */
function lathe(profile: [number, number][], f: Finish): Mesh {
  const g = new LatheGeometry(profile.map(([x, r]) => new Vector2(Math.max(r, 0.0001), x)), 48);
  g.rotateZ(-Math.PI / 2);
  return new Mesh(g, material(f));
}

function ball(r: number, at: V3, f: Finish, scale: V3 = [1, 1, 1]): Mesh {
  const m = new Mesh(new SphereGeometry(r, 32, 16), material(f));
  m.position.set(...at);
  m.scale.set(...scale);
  return m;
}

/** A box with softly rounded edges, as machined parts have. */
function box(size: V3, at: V3, f: Finish): Mesh {
  const radius = Math.min(...size) * 0.25;
  const m = new Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), material(f));
  m.position.set(...at);
  return m;
}

/**
 * Printed or engraved text on a tube: a thin transparent sleeve carrying the
 * text twice round its circumference. Only cited figures go here. Without a
 * DOM (unit tests) the sleeve is blank.
 */
function engrave(text: string, x0: number, len: number, R: number, ink = '#1b2230'): Mesh {
  const g = new CylinderGeometry(R, R, len, 64, 1, true);
  g.rotateZ(-Math.PI / 2);
  g.translate(x0 + len / 2, 0, 0);
  const mat = new MeshStandardMaterial({ transparent: true, roughness: 0.6, depthWrite: false });
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = ink;
      const face = (px: number) => `600 ${px}px -apple-system, "SF Pro Text", system-ui, sans-serif`;
      ctx.font = face(72);
      ctx.font = face(Math.min(72, Math.floor((72 * 440) / Math.max(1, ctx.measureText(text).width))));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 64);
      ctx.fillText(text, 768, 64);
      const tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = 4;
      mat.map = tex;
    }
  } else {
    mat.opacity = 0;
  }
  return new Mesh(g, mat);
}

/** A torus round the X axis by default. */
function ring(R: number, r: number, at: V3, f: Finish, rot: V3 = [0, Math.PI / 2, 0], arc = Math.PI * 2): Mesh {
  const m = new Mesh(new TorusGeometry(R, r, 12, 56, arc), material(f));
  m.position.set(...at);
  m.rotation.set(...rot);
  return m;
}

/** A torus whose axis points along dir. */
function ringAlong(R: number, r: number, at: V3, dir: V3, f: Finish): Mesh {
  const m = new Mesh(new TorusGeometry(R, r, 10, 40), material(f));
  m.position.set(...at);
  m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), v(dir).normalize());
  return m;
}

/** A tube along a smooth path through the points. */
function path(points: V3[], r: number, f: Finish, segments = 160, radial = 20): Mesh {
  const curve = new CatmullRomCurve3(points.map((p) => v(p)));
  return new Mesh(new TubeGeometry(curve, segments, r, radial, false), material(f));
}

/** A cylinder between two points (side ports, light posts). */
function stub(from: V3, to: V3, r: number, f: Finish, r2 = r): Mesh {
  const a = v(from);
  const b = v(to);
  const m = new Mesh(new CylinderGeometry(r2, r, a.distanceTo(b), 28), material(f));
  m.position.copy(a.clone().add(b).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** A flat disc facing dir: an opening, a lens. */
function disc(at: V3, r: number, dir: V3, f: Finish = 'hole'): Mesh {
  const a = v(at);
  const d = v(dir).normalize().multiplyScalar(0.012);
  return stub(arr(a.clone().sub(d)), arr(a.clone().add(d)), r, f);
}

/** A coil wound along X (spring guides, reinforcing coils). */
function helix(x0: number, x1: number, R: number, pitch: number, wireR: number, f: Finish, yc = 0): Mesh {
  const turns = (x1 - x0) / pitch;
  const n = Math.max(12, Math.ceil(turns * 14));
  const pts: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * turns * Math.PI * 2;
    pts.push([x0 + (x1 - x0) * t, yc + R * Math.cos(a), R * Math.sin(a)]);
  }
  return path(pts, wireR, f, n * 2, 8);
}

/** Grip ridges round a ring (lock rings, nuts, wheels). */
function knurl(x0: number, len: number, R: number, n: number, f: Finish): Mesh[] {
  const out: Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = box([len, R * 0.14, R * 0.14], [x0 + len / 2, R * Math.cos(a), R * Math.sin(a)], f);
    m.rotation.x = a;
    out.push(m);
  }
  return out;
}

/** An irregular stone fragment, the same shape every time. */
function stone(r: number, at: V3): Mesh {
  const g = new IcosahedronGeometry(r, 2);
  const p = g.getAttribute('position')!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + 0.16 * Math.sin(x * 9 + y * 13) + 0.1 * Math.cos(z * 11 + x * 5);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  const m = new Mesh(g, material('stone'));
  m.position.set(...at);
  return m;
}

/** Points of a planar curl (stent pigtail) leaving (x, 0) along dir. */
function curl(x: number, dir: 1 | -1, R: number, turns = 1.15, n = 60): V3[] {
  const pts: V3[] = [];
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * turns * Math.PI * 2;
    const shrink = 1 - 0.12 * (i / n);
    pts.push([x + dir * R * shrink * Math.sin(a), R - R * shrink * Math.cos(a), 0.04 * i * (turns / n)]);
  }
  return pts;
}

/** A Luer connector: collar, flange and two thread turns, with an optional seal cap. */
function luer(at: V3, dir: V3, f: Finish = 'dark', cap = false): Mesh[] {
  const a = v(at);
  const d = v(dir).normalize();
  const pt = (s: number) => arr(a.clone().addScaledVector(d, s));
  const out = [
    stub(at, pt(0.5), 0.16, f, 0.18),
    stub(pt(0.5), pt(0.62), 0.25, f),
    ringAlong(0.19, 0.025, pt(0.2), dir, f),
    ringAlong(0.19, 0.025, pt(0.34), dir, f),
    disc(pt(0.63), 0.09, dir),
  ];
  if (cap) out.push(stub(pt(0.62), pt(0.82), 0.22, 'rubber', 0.2));
  return out;
}

/** A stopcock: stem, valve body, lever and a Luer outlet. */
function stopcock(base: V3, dir: V3, lever: V3, leverF: Finish = 'steel'): Mesh[] {
  const a = v(base);
  const d = v(dir).normalize();
  const mid = a.clone().addScaledVector(d, 0.8);
  const end = a.clone().addScaledVector(d, 1.25);
  const tip = mid.clone().add(v(lever));
  return [
    stub(base, arr(mid), 0.12, 'steel'),
    ball(0.2, arr(mid), 'steel'),
    stub(arr(mid), arr(tip), 0.05, 'steel'),
    ball(leverF === 'steel' ? 0.11 : 0.16, arr(tip), leverF, [1.6, 0.6, 1.6]),
    stub(arr(mid), arr(end), 0.11, 'steel'),
    ...luer(arr(end), dir, 'steel'),
  ];
}

/** A light post: stem, threads and cap. */
function lightPost(base: V3, len: number): Mesh[] {
  const [x, y, z] = base;
  const s = Math.sign(len);
  const top: V3 = [x, y + len, z];
  return [
    stub(base, top, 0.16, 'steel'),
    ringAlong(0.18, 0.025, [x, y + len * 0.62, z], [0, s, 0], 'steel'),
    ringAlong(0.18, 0.025, [x, y + len * 0.72, z], [0, s, 0], 'steel'),
    ringAlong(0.18, 0.025, [x, y + len * 0.82, z], [0, s, 0], 'steel'),
    stub(top, [x, y + len + s * 0.25, z], 0.25, 'dark'),
  ];
}

/** An eyepiece: funnel, glass and a rubber eyecup, opening towards -X. */
function eyepiece(x: number, y = 0): Mesh[] {
  const funnel = lathe([[x - 2.2, 0.95], [x - 1.9, 0.95], [x - 1.4, 0.5], [x, 0.3]], 'steel');
  funnel.position.y = y;
  return [funnel, disc([x - 2.16, y, 0], 0.62, [1, 0, 0], 'glass'), ring(0.93, 0.07, [x - 2.18, y, 0], 'rubber')];
}

/** Turns meshes about the Y axis through a vertical line at x = px. */
function turnY(meshes: Mesh[], px: number, angle: number): Mesh[] {
  const m = new Matrix4()
    .makeTranslation(px, 0, 0)
    .multiply(new Matrix4().makeRotationY(angle))
    .multiply(new Matrix4().makeTranslation(-px, 0, 0));
  for (const mesh of meshes) mesh.applyMatrix4(m);
  return meshes;
}

/** Turns meshes about the Z axis through a pivot (an offset arm). */
function turnZ(meshes: Mesh[], pivot: V3, angle: number): Mesh[] {
  const m = new Matrix4()
    .makeTranslation(...pivot)
    .multiply(new Matrix4().makeRotationZ(angle))
    .multiply(new Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  for (const mesh of meshes) mesh.applyMatrix4(m);
  return meshes;
}

/** Inside the instrument when assembled: not used to place the part's arrow. */
function inner(m: Mesh): Mesh {
  m.userData.noAnchor = true;
  return m;
}

/** Names a set of meshes as one tappable part. */
function part(id: string, ...meshes: Mesh[]): Group {
  const g = new Group();
  g.name = id;
  for (const m of meshes) {
    m.userData.part = id;
    g.add(m);
  }
  return g;
}

function assemble(...parts: Group[]): Group {
  const g = new Group();
  for (const p of parts) g.add(p);
  return g;
}

/**
 * A urethral catheter, long and thin as the real one (16 Fr is about 5 mm
 * across and 40 cm long): balloon near the tip, funnel and arms behind.
 */
function foley(o: { r: number; valve: Finish; text: string; coude?: boolean; threeWay?: boolean }): Group {
  const { r } = o;
  const L = 22;
  const eye = o.threeWay ? 0.13 : 0.08;
  const tip = o.coude
    ? [
        path([[L - 0.2, 0, 0], [L + 0.3, 0.02, 0], [L + 0.8, 0.3, 0], [L + 1.1, 0.55, 0]], r, 'latex', 40),
        ball(r, [L + 1.1, 0.55, 0], 'latex'),
        ball(eye, [L + 0.5, 0.1 + r, 0], 'hole', [1.8, 0.3, 1]),
      ]
    : [
        ball(r, [L, 0, 0], 'latex', [2.2, 1, 1]),
        ball(eye, [L - 0.25, r * 0.85, 0], 'hole', [2.2, 0.3, 1]),
        ball(eye, [L - 0.6, -r * 0.85, 0], 'hole', [2.2, 0.3, 1]),
      ];
  const fr = r * 2.6;
  const out = [
    part('tip', ...tip),
    part('balloon', ball(o.threeWay ? 0.7 : 0.55, [L - 1.3, 0, 0], 'clear', [1.15, 1, 1])),
    part('shaft', cyl(r, r, 0, L, 'latex'), engrave(o.text, 0.4, 2.2, r + 0.006, '#4a3a26'), lathe([[-0.7, r * 1.4], [0, r]], 'latex')),
    part(
      'drainage',
      lathe([[-3.2, fr], [-3, fr * 1.05], [-2.2, fr * 0.85], [-1, r * 1.5], [-0.7, r * 1.4]], 'latex'),
      disc([-3.2, 0, 0], fr * 0.75, [-1, 0, 0]),
    ),
    part(
      'valve',
      path([[-0.3, r * 0.6, 0], [-1, 0.45, 0], [-1.7, 0.85, 0]], r * 0.5, 'latex', 40),
      stub([-1.7, 0.85, 0], [-2.5, 1.25, 0], 0.17, o.valve),
      stub([-2.5, 1.25, 0], [-2.65, 1.33, 0], 0.12, 'plastic'),
    ),
  ];
  if (o.threeWay) {
    out.push(
      part(
        'irrigation',
        path([[-0.3, -r * 0.6, 0], [-1, -0.5, 0], [-1.8, -0.95, 0]], r * 0.75, 'latex', 40),
        stub([-1.8, -0.95, 0], [-2.6, -1.35, 0], 0.2, 'latex', 0.24),
        disc([-2.6, -1.35, 0], 0.14, [-2, -1, 0]),
      ),
    );
  }
  return assemble(...out);
}


/**
 * One da Vinci Xi arm hanging from the orienting platform, its instrument
 * converging on the patient. `tool` shapes the tip; the camera gets a thicker
 * scope and a camera head.
 */
function xiArm(z: number, tool: 'bipolar' | 'camera' | 'scissors' | 'driver'): Mesh[] {
  const tipZ = z * 0.3;
  const tip: V3 = [4.4, 0.9, tipZ];
  const holder: V3 = [5.1, 4.2, z * 0.85];
  const out: Mesh[] = [
    stub([4, 9.6, z * 0.5], [4, 8.3, z], 0.26, 'plastic'),
    ball(0.34, [4, 8.3, z], 'dark'),
    stub([4, 8.3, z], [6.4, 7.6, z], 0.25, 'plastic'),
    ball(0.32, [6.4, 7.6, z], 'dark'),
    stub([6.4, 7.6, z], holder, 0.21, 'plastic'),
    box([0.5, 0.9, 0.45], [5.75, 5.9, z * 0.92], 'plastic'),
    stub(holder, [4.75, 2.6, z * 0.6], 0.16, 'dark'),
  ];
  if (tool === 'camera') {
    out.push(
      box([0.55, 0.55, 0.55], [5.25, 4.85, z * 0.88], 'dark'),
      stub(holder, tip, 0.12, 'dark'),
      disc(tip, 0.1, [-0.2, -1, 0], 'glass'),
    );
  } else {
    out.push(stub(holder, tip, 0.07, 'steel'), ball(0.1, tip, 'dark'));
    const d = new Vector3(-0.2, -1, 0).normalize();
    const jaw = (side: number, f: Finish) =>
      stub(tip, [tip[0] + d.x * 0.5 + side * 0.08, tip[1] + d.y * 0.5, tip[2] + side * 0.08], 0.035, f);
    if (tool === 'bipolar') out.push(jaw(1, 'dark'), jaw(-1, 'dark'));
    if (tool === 'scissors') out.push(jaw(1, 'steel'), jaw(-1, 'steel'), ring(0.1, 0.03, [tip[0], tip[1] + 0.25, tip[2]], 'orange'));
    if (tool === 'driver') out.push(jaw(1, 'steel'), jaw(-1, 'steel'), box([0.12, 0.3, 0.2], [tip[0], tip[1] + 0.35, tip[2]], 'steel'));
  }
  return out;
}

// ---------- EndoWrist instrument tips (da Vinci X/Xi catalogue, Oct 2024) ----------

type P2 = [number, number];

/** A flat outline in the XY plane, extruded `depth` along Z and centred on z. */
function prism(pts: P2[], depth: number, f: Finish, z = 0): Mesh {
  const g = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.008, depth * 0.1),
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 6,
  });
  g.translate(0, 0, z - depth / 2);
  return new Mesh(g, material(f));
}

interface JawSpec {
  len: number;
  /** Thickness at the hinge and at the tip. */
  t0: number;
  t1: number;
  /** How far the tip rises (Maryland, scissors). */
  curve?: number;
  /** Tooth pitch along the grasping face; 0 for a smooth face. */
  pitch?: number;
  /** Tooth height. */
  tooth?: number;
}

/**
 * Side outline of one jaw from the hinge (x = 0) to the tip, between x = a and
 * x = b. The grasping face follows y = c(x); the body lies on side s (+1 for
 * the upper jaw, -1 for the lower) and the teeth point at the other jaw.
 */
function jawOutline(j: JawSpec, s: 1 | -1, a = 0, b = j.len): P2[] {
  const { len, t0, t1, curve = 0, pitch = 0.07, tooth = pitch * 0.55 } = j;
  const c = (x: number) => curve * (x / len) ** 2;
  const th = (x: number) => t0 + ((t1 - t0) * x) / len;
  const pts: P2[] = [[a, c(a)]];
  const f0 = Math.max(a, 0.1);
  const f1 = Math.min(b, len - th(len) / 2);
  if (pitch > 0 && f1 > f0) {
    const n = Math.max(1, Math.round((f1 - f0) / pitch));
    for (let i = 0; i < n; i++) {
      const x = f0 + ((f1 - f0) * i) / n;
      const xm = x + (f1 - f0) / (2 * n);
      pts.push([x, c(x)], [xm, c(xm) - s * tooth]);
    }
  }
  pts.push([f1, c(f1)]);
  if (b >= len) {
    // rounded tip
    const r = th(len) / 2;
    for (let k = 1; k < 8; k++) {
      const ang = -Math.PI / 2 + (Math.PI * k) / 8;
      pts.push([f1 + r * Math.cos(ang), c(f1) + s * (r + r * Math.sin(ang))]);
    }
  }
  for (let k = 0; k <= 12; k++) {
    const x = Math.min(b, f1) - ((Math.min(b, f1) - a) * k) / 12;
    pts.push([x, c(x) + s * th(x)]);
  }
  return pts;
}

/** A solid jaw `w` wide. */
/** Narrows a jaw towards its tip, as real jaws are: width falls by k at the tip. */
function taper(meshes: Mesh[], len: number, k = 0.35): Mesh[] {
  for (const m of meshes) {
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.max(0, pos.getX(i) / len));
      pos.setZ(i, pos.getZ(i) * (1 - k * t));
    }
    pos.needsUpdate = true;
    m.geometry.computeVertexNormals();
  }
  return meshes;
}

function solidJaw(j: JawSpec, s: 1 | -1, w: number, f: Finish = 'steel', k = 0.35): Mesh[] {
  return taper([prism(jawOutline(j, s), w, f)], j.len, k);
}

/**
 * A fenestrated jaw: two serrated rails `rail` wide joined at the heel and the
 * tip, leaving a window between them (Cadiere, ProGrasp, fenestrated bipolar).
 */
function windowJaw(j: JawSpec, s: 1 | -1, w: number, rail: number, win: [number, number], f: Finish = 'steel', k = 0.3): Mesh[] {
  const zr = w / 2 - rail / 2;
  return taper([
    prism(jawOutline(j, s), rail, f, zr),
    prism(jawOutline(j, s), rail, f, -zr),
    prism(jawOutline(j, s, 0, j.len * win[0]), w, f),
    prism(jawOutline(j, s, j.len * win[1]), w, f),
  ], j.len, k);
}

const HX = 0.95; // jaw hinge, just beyond the wrist

/** Moves jaw meshes built at the origin to the hinge, opened by `open` radians. */
function hinge(meshes: Mesh[], open: number): Mesh[] {
  const m = new Matrix4().makeTranslation(HX, 0, 0).multiply(new Matrix4().makeRotationZ(open));
  for (const mesh of meshes) mesh.applyMatrix4(m);
  return meshes;
}

/**
 * Shaft and two-axis wrist of an 8 mm EndoWrist instrument: black shaft, steel
 * collar, proximal clevis with its pin and pulleys, distal clevis turned 90
 * degrees, and the drive cables. Tip to the right.
 */
function wrist(opts: { amber?: boolean; cover?: boolean; shaft?: Finish } = {}): Mesh[] {
  const out: Mesh[] = [
    cyl(0.3, 0.3, -1.3, 0.95, opts.shaft ?? 'rubber'),
    cyl(0.31, 0.31, -0.4, 0.14, 'steel'),
    cyl(0.29, 0.27, -0.26, 0.3, 'steel'),
    // proximal clevis: two cheeks either side of the pulley stack, pin along Y
    box([0.42, 0.09, 0.42], [0.22, 0.19, 0], 'steel'),
    box([0.42, 0.09, 0.42], [0.22, -0.19, 0], 'steel'),
    stub([0.26, -0.27, 0], [0.26, 0.27, 0], 0.075, 'steel'),
    stub([0.26, -0.14, 0], [0.26, 0.14, 0], 0.19, 'dark'),
    ring(0.19, 0.012, [0.26, 0.05, 0], 'steel', [Math.PI / 2, 0, 0]),
    ring(0.19, 0.012, [0.26, -0.05, 0], 'steel', [Math.PI / 2, 0, 0]),
    // distal link and clevis, its pin along Z at a right angle to the first
    box([0.36, 0.28, 0.3], [0.52, 0, 0], 'steel'),
    box([0.36, 0.34, 0.08], [0.8, 0, 0.17], 'steel'),
    box([0.36, 0.34, 0.08], [0.8, 0, -0.17], 'steel'),
    stub([HX, 0, -0.24], [HX, 0, 0.24], 0.07, 'steel'),
    stub([HX, 0, -0.1], [HX, 0, 0.1], 0.14, 'steel'),
    ball(0.075, [HX, 0, 0.23], 'steel', [1, 1, 0.45]),
    ball(0.075, [HX, 0, -0.23], 'steel', [1, 1, 0.45]),
    box([0.1, 0.018, 0.02], [HX, 0, 0.26], 'hole'),
  ];
  for (const [y, z] of [[0.25, 0.12], [0.25, -0.12], [-0.25, 0.12], [-0.25, -0.12]] as P2[]) {
    out.push(path([[-0.3, y * 0.75, z * 1.6], [0.05, y * 0.9, z * 1.3], [0.26, y * 0.95, z * 1.6], [0.6, y * 0.5, z * 1.2]], 0.012, 'wire', 30, 6));
  }
  if (opts.amber) out.push(lathe([[0.6, 0.24], [0.64, 0.3], [0.88, 0.3], [0.98, 0.2]], 'amber'));
  if (opts.cover) out.push(lathe([[-0.5, 0.34], [0.2, 0.35], [0.8, 0.3], [1.05, 0.22], [1.08, 0.12]], 'cover'));
  return out;
}

/** Tilts an instrument about its own shaft so the jaw faces show, then sets it on row y. */
function place(meshes: Mesh[], y: number, tilt = -0.8): Mesh[] {
  const m = new Matrix4().makeTranslation(0, y, 0).multiply(new Matrix4().makeRotationX(tilt));
  for (const mesh of meshes) mesh.applyMatrix4(m);
  return meshes;
}

/** An open half-pipe jaw, rims at y = 0, hollow towards the other jaw (Cobra). */
function troughJaw(len: number, r: number, f: Finish = 'steel'): Mesh[] {
  const g = new CylinderGeometry(r, r, len, 24, 1, true, 0, Math.PI);
  g.rotateZ(-Math.PI / 2);
  g.translate(len / 2, 0, 0);
  const shell = new Mesh(g, material(f));
  (shell.material as MeshPhysicalMaterial).side = DoubleSide;
  const out = [shell, ball(r, [len, 0, 0], f, [0.6, 1, 1])];
  for (let x = 0.15; x < len - 0.05; x += 0.13) {
    out.push(box([0.05, 0.06, 0.05], [x, 0.02, r], f), box([0.05, 0.06, 0.05], [x, 0.02, -r], f));
  }
  return out;
}

const ROW = 1.35;

// ---------- the models ----------

export const MODELS: Record<ModelId, ModelDef> = {
  cystoscope: {
    title: 'Rigid cystoscope',
    parts: [
      { id: 'beak', label: 'Distal tip (beak)', note: 'Bulbous dorsally and smooth, for atraumatic passage.' },
      { id: 'markings', label: 'Shaft markings', note: 'The first 10 cm from the vesical end are unmarked, then every 1 cm for 13 cm. Use them to measure the prostatic urethra.' },
      { id: 'sheath', label: 'Sheath', note: 'Oval in cross-section, so "French" is strictly a misnomer. Adult length 22 cm.' },
      { id: 'taps', label: 'Irrigation taps', note: 'Inflow and outflow on the sheath.' },
      { id: 'albarran', label: 'Albarran lever', note: 'Deflects a ureteric catheter up to 90°; the knob pointer reads the angle. Needs a 19 Fr sheath or larger.', explode: [-1, -2.4, 0] },
      { id: 'bridge', label: 'Bridge', note: 'Couples telescope to sheath. 6 cm; adult bridges are universal and fit all sheath sizes.', explode: [-1, -2.4, 0] },
      { id: 'channels', label: 'Side channels', note: 'Two side channels let you pass two instruments at once, such as bilateral ureteric catheters.', explode: [-1, -2.4, 0] },
      { id: 'telescope', label: 'Telescope', note: '4 mm, 30 cm. Fits cystoscope, VIU and resectoscope sheaths; used with a bridge.', explode: [-2, 2.6, 0] },
      { id: 'colourRing', label: 'Colour ring (red = 30°)', note: 'Storz code: green 0°, red 30°, yellow 70°, white 120°. Codes vary by maker; trust the engraved angle.', explode: [-2, 2.6, 0] },
      { id: 'lightpost', label: 'Light post', note: 'Where the light cable connects.', explode: [-2, 2.6, 0] },
      { id: 'eyepiece', label: 'Eyepiece', note: 'The lens angle is engraved here.', explode: [-2, 2.6, 0] },
    ],
    build: () => {
      const sheath = cyl(0.3, 0.3, 0, 21.4, 'steel');
      sheath.scale.set(1, 1, 0.82);
      const marks: Mesh[] = [];
      for (let i = 0; i < 13; i++) {
        const m = ring(0.3, i % 5 === 0 ? 0.024 : 0.013, [11.3 - i * 0.88, 0, 0], 'dark');
        m.scale.x = 0.82;
        marks.push(m);
      }
      const wheel: Mesh[] = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        wheel.push(box([0.07, 0.07, 0.28], [-2.3 + 0.37 * Math.cos(a), 0.37 * Math.sin(a), 0.62], 'steel'));
      }
      return assemble(
        part('beak', ball(0.3, [21.4, 0.04, 0], 'steel', [2, 1.1, 0.82]), ball(0.16, [21.3, -0.21, 0], 'hole', [2.2, 0.3, 0.9])),
        part('markings', ...marks),
        part('sheath', sheath, (() => { const e = engrave('19 Fr', 0.5, 1.2, 0.31); e.scale.z = 0.82; return e; })(), lathe([[-1.6, 0.56], [-0.2, 0.5], [0, 0.31]], 'steel'), ...knurl(-1.6, 0.4, 0.58, 20, 'steel')),
        part('taps', ...stopcock([-1.1, 0.45, 0], [0, 1, 0.3], [0.5, 0, 0]), ...stopcock([-0.45, -0.45, 0], [0, -1, 0.3], [0.5, 0, 0])),
        part(
          'albarran',
          stub([-2.3, 0, 0.45], [-2.3, 0, 0.78], 0.36, 'steel'),
          ...wheel,
          ring(0.44, 0.015, [-2.3, 0, 0.47], 'dark', [0, 0, 0]),
          box([0.05, 0.32, 0.04], [-2.3, 0.18, 0.8], 'red'),
          box([0.5, 0.06, 0.12], [20.8, 0.14, 0], 'steel').rotateZ(0.5),
          inner(stub([-2.3, 0.14, 0], [20.6, 0.14, 0], 0.035, 'steel')),
        ),
        part('bridge', cyl(0.48, 0.48, -3.4, 1.8, 'steel'), box([0.7, 0.14, 0.24], [-2.05, 0.55, 0], 'steel'), ...knurl(-3.4, 0.3, 0.5, 18, 'steel')),
        part(
          'channels',
          stub([-2.8, 0.4, 0.15], [-3.8, 1.5, 0.4], 0.12, 'steel'),
          ...luer([-3.8, 1.5, 0.4], [-0.9, 1.1, 0.25], 'steel', true),
          stub([-2.8, 0.4, -0.15], [-3.8, 1.5, -0.4], 0.12, 'steel'),
          ...luer([-3.8, 1.5, -0.4], [-0.9, 1.1, -0.25], 'steel', true),
        ),
        part('telescope', cyl(0.26, 0.26, -9, 5.6, 'steel'), engrave('30°', -8.25, 0.5, 0.27), inner(cyl(0.18, 0.18, -3.4, 24.6, 'steel')), disc([21.2, 0, 0], 0.15, [1, 0, 0], 'glass')),
        part('colourRing', cyl(0.275, 0.275, -8.7, 0.4, 'red')),
        part('lightpost', ...lightPost([-7.6, 0.2, 0], 1.4)),
        part('eyepiece', ...eyepiece(-9)),
      );
    },
  },

  cystoscopeOneChannel: {
    title: 'Rigid cystoscope, one-channel bridge',
    parts: [
      { id: 'beak', label: 'Distal tip (beak)', note: 'Bulbous dorsally and smooth, for atraumatic passage.' },
      { id: 'markings', label: 'Shaft markings', note: 'The first 10 cm from the vesical end are unmarked, then every 1 cm for 13 cm. Use them to measure the prostatic urethra.' },
      { id: 'sheath', label: 'Sheath', note: 'Oval in cross-section, so "French" is strictly a misnomer. Adult length 22 cm.' },
      { id: 'taps', label: 'Irrigation taps', note: 'Inflow and outflow on the sheath.' },
      { id: 'bridge', label: 'Bridge', note: 'Couples telescope to sheath. Detach it to empty the bladder, pass a larger catheter or attach an Ellik evacuator.', explode: [-1, -2.4, 0] },
      { id: 'channel', label: 'Side channel', note: 'Bridges come with no, one or two side channels; this one has one.', explode: [-1, -2.4, 0] },
      { id: 'telescope', label: 'Telescope', note: '4 mm, 30 cm, used with a bridge. The 30° lens is the most commonly used.', explode: [-2, 2.6, 0] },
      { id: 'lightpost', label: 'Light post', note: 'Where the light cable connects.', explode: [-2, 2.6, 0] },
      { id: 'eyepiece', label: 'Eyepiece', note: 'The lens angle is engraved here. Colour codes vary by maker; trust the engraving.', explode: [-2, 2.6, 0] },
    ],
    build: () => {
      const sheath = cyl(0.3, 0.3, 0, 21.4, 'steel');
      sheath.scale.set(1, 1, 0.82);
      const marks: Mesh[] = [];
      for (let i = 0; i < 13; i++) {
        const m = ring(0.3, i % 5 === 0 ? 0.024 : 0.013, [11.3 - i * 0.88, 0, 0], 'dark');
        m.scale.x = 0.82;
        marks.push(m);
      }
      const x = -8.6;
      return assemble(
        part('beak', ball(0.3, [21.4, 0.04, 0], 'steel', [2, 1.1, 0.82]), ball(0.16, [21.3, -0.21, 0], 'hole', [2.2, 0.3, 0.9])),
        part('markings', ...marks),
        part(
          'sheath',
          sheath,
          lathe([[-2, 0.56], [-0.5, 0.52], [-0.1, 0.4], [0, 0.31]], 'steel'),
          cyl(0.5, 0.42, -0.45, 0.3, 'red'),
          ...knurl(-2, 0.4, 0.58, 20, 'steel'),
        ),
        part('taps', ...stopcock([-1.1, 0.48, 0], [0, 1, 0], [0.5, 0.1, 0]), ...stopcock([-1.1, -0.48, 0], [0, -1, 0], [0.5, -0.1, 0])),
        part(
          'bridge',
          cyl(0.46, 0.46, -3.9, 1.9, 'steel'),
          ...knurl(-3.9, 0.3, 0.48, 18, 'steel'),
          stub([-2.5, 0.42, 0], [-2.9, 1.2, 0], 0.06, 'steel'),
          stub([-2.9, 1.2, 0], [-3.7, 1.35, 0], 0.06, 'steel'),
          ball(0.1, [-3.75, 1.35, 0], 'steel', [1.6, 1, 1]),
        ),
        part('channel', stub([-3, -0.4, 0], [-3.7, -1.3, 0], 0.12, 'steel'), ...luer([-3.7, -1.3, 0], [-0.6, -1, 0], 'steel', true)),
        part('telescope', cyl(0.26, 0.26, x, 4.7, 'steel'), engrave('30°', x + 1.6, 0.5, 0.27), inner(cyl(0.18, 0.18, -3.9, 25.1, 'steel')), disc([21.2, 0, 0], 0.15, [1, 0, 0], 'glass')),
        part('lightpost', ...lightPost([x + 0.9, 0.22, 0], 2.1), ringAlong(0.24, 0.05, [x + 0.9, 0.5, 0], [0, 1, 0], 'steel')),
        part(
          'eyepiece',
          lathe([[x - 1.9, 1.05], [x - 1.2, 1.05], [x - 0.8, 0.62], [x - 0.3, 0.42], [x, 0.3]], 'dark'),
          cyl(0.44, 0.44, x - 0.45, 0.3, 'steel'),
          disc([x - 1.86, 0, 0], 0.7, [1, 0, 0], 'glass'),
          ring(1.02, 0.08, [x - 1.9, 0, 0], 'rubber'),
        ),
      );
    },
  },

  semirigid: {
    title: 'Semi-rigid ureteroscope',
    parts: [
      { id: 'tip', label: 'Angulated tip', note: 'Narrower than the shaft and angulated: engage the orifice with it, then lift the scope to pass.' },
      { id: 'shaft', label: 'Tapered shaft', note: 'Sized as tip/shaft French, e.g. 6/7.5. Wolf measures at the tip, Storz where the channel ends.' },
      { id: 'body', label: 'Body' },
      { id: 'straightChannel', label: 'Straight working channel', note: 'Takes rigid pneumatic probes; an oblique channel will not.' },
      { id: 'secondChannel', label: 'Second channel', note: 'With two channels a laser fibre and a basket can run together, with irrigation still flowing.' },
      { id: 'irrigation', label: 'Irrigation port' },
      { id: 'lightpost', label: 'Light post' },
      { id: 'eyepiece', label: 'Offset eyepiece', note: 'Straight, oblique or lateral offset, which frees the channel to run straight.' },
    ],
    build: () =>
      assemble(
        part(
          'tip',
          cyl(0.2, 0.15, 34, 2, 'steel'),
          ball(0.15, [36, 0.03, 0], 'steel', [1.3, 1, 1]),
          disc([36.18, 0.06, 0.03], 0.055, [1, 0.2, 0], 'glass'),
          disc([36.17, -0.04, -0.03], 0.05, [1, 0.2, 0]),
        ),
        part('shaft', cyl(0.26, 0.2, 0, 34, 'steel'), lathe([[-1.5, 0.55], [-0.2, 0.5], [0, 0.26]], 'steel')),
        part('body', cyl(0.5, 0.5, -5, 3.5, 'steel'), ...knurl(-4.7, 0.35, 0.52, 18, 'steel'), box([2, 0.1, 0.6], [-3.1, -0.5, 0], 'dark')),
        part('straightChannel', cyl(0.18, 0.18, -6.4, 1.4, 'steel'), ...luer([-6.4, 0, 0], [-1, 0, 0], 'steel', true)),
        part('secondChannel', stub([-4.2, 0.3, 0.3], [-5.3, 0.8, 1.2], 0.13, 'steel'), ...luer([-5.3, 0.8, 1.2], [-1.1, 0.5, 0.9], 'steel', true)),
        part('irrigation', ...stopcock([-2.6, 0, -0.48], [0, 0, -1], [0.45, 0, 0])),
        part('lightpost', ...lightPost([-2, -0.45, 0], -1.25)),
        part('eyepiece', path([[-4, 0.45, 0], [-5.5, 1.3, 0], [-7.4, 1.7, 0]], 0.22, 'steel'), ...eyepiece(-7.2, 1.7)),
      ),
  },

  semirigidAngled: {
    title: 'Semi-rigid ureteroscope, angled eyepiece',
    parts: [
      { id: 'tip', label: 'Angulated tip', note: 'Narrower than the shaft and angulated: engage the orifice with it, then lift the scope to pass.' },
      { id: 'shaft', label: 'Tapered shaft', note: 'Sized as tip/shaft French, e.g. 6/7.5. Wolf measures at the tip, Storz where the channel ends.' },
      { id: 'body', label: 'Body' },
      { id: 'straightChannel', label: 'Straight working channel', note: 'Runs in line with the shaft, so it takes rigid pneumatic probes; an oblique channel will not.' },
      { id: 'secondChannel', label: 'Second channel', note: 'With two channels a laser fibre and a basket can run together, with irrigation still flowing.' },
      { id: 'irrigation', label: 'Irrigation port' },
      { id: 'lightpost', label: 'Light post' },
      { id: 'eyepiece', label: 'Offset eyepiece', note: 'Straight, oblique or lateral offset, which frees the channel to run straight.' },
    ],
    build: () =>
      assemble(
        part(
          'tip',
          cyl(0.2, 0.15, 34, 2, 'steel'),
          ball(0.15, [36, 0.03, 0], 'steel', [1.3, 1, 1]),
          disc([36.18, 0.06, 0.03], 0.055, [1, 0.2, 0], 'glass'),
          disc([36.17, -0.04, -0.03], 0.05, [1, 0.2, 0]),
        ),
        part('shaft', cyl(0.24, 0.2, 0, 34, 'steel'), lathe([[-0.4, 0.34], [-0.1, 0.3], [0, 0.24]], 'steel')),
        part('body', box([2.2, 1.1, 0.8], [-1.5, 0.3, 0], 'steel'), cyl(0.38, 0.34, -0.6, 0.3, 'steel')),
        part(
          'straightChannel',
          cyl(0.24, 0.24, -4.8, 2.2, 'steel'),
          ...knurl(-3.6, 0.3, 0.26, 14, 'steel'),
          ...stopcock([-4.8, 0, 0], [-1, 0, 0], [0, 0.1, 0.55], 'rubber'),
        ),
        part(
          'secondChannel',
          stub([-3.2, -0.1, 0], [-4.6, -1.3, 0], 0.15, 'steel'),
          ...stopcock([-4.6, -1.3, 0], [-0.75, -0.65, 0], [0, -0.15, 0.55], 'rubber'),
        ),
        part('irrigation', ...stopcock([-2.6, -0.2, -0.4], [0, 0, -1], [0.5, 0, 0], 'rubber')),
        part('lightpost', ...lightPost([-0.9, 0.8, 0], 1.6), ring(0.2, 0.06, [-0.9, 1.15, 0], 'green', [Math.PI / 2, 0, 0])),
        part(
          'eyepiece',
          ...turnZ(
            [
              cyl(0.3, 0.3, -5.2, 2.7, 'steel'),
              cyl(0.42, 0.3, -7.6, 2.4, 'steel'),
              lathe([[-9.2, 1.15], [-8.6, 1.15], [-8.2, 0.75], [-7.6, 0.42]], 'dark'),
              disc([-9.17, 0, 0], 0.55, [1, 0, 0], 'glass'),
              ring(1.12, 0.08, [-9.2, 0, 0], 'rubber'),
            ].map((m) => {
              m.position.y += 0.55;
              return m;
            }),
            [-2.5, 0.55, 0],
            -0.32,
          ),
        ),
      ),
  },

  flexible: {
    title: 'Flexible ureteroscope',
    parts: [
      { id: 'tip', label: 'Active deflection', note: 'Check logic or anti-logic on the scope in your hand before you are inside the kidney.' },
      { id: 'secondary', label: 'Secondary deflection', note: 'A shock-absorbing bend proximal to the active one; rolls the distal ~10 cm for deeper calyces.' },
      { id: 'shaft', label: 'Shaft', note: 'Quoted by tip diameter, e.g. 7.5 Fr. Working length 67 cm on the Storz Flex-X2.' },
      { id: 'seal', label: 'O-ring seal', note: 'Sized to the instrument: stops irrigation leaking and can hold a laser fibre at a set distance.' },
      { id: 'channel', label: 'Working channel port', note: '3.6 Fr channel; instruments up to 3 Fr with irrigation still running.' },
      { id: 'irrigation', label: 'Irrigation port', note: 'Joins the working channel at a right angle.' },
      { id: 'lever', label: 'Deflection lever', note: 'Logic type: the tip follows the lever. Anti-logic: it moves the opposite way.' },
      { id: 'handle', label: 'Handle' },
      { id: 'cable', label: 'Cable', note: 'Light for a fibreoptic scope; the signal from the tip sensor in a digital one.' },
    ],
    build: () => {
      const end: V3 = [18.3, 4.3, 0];
      const d: V3 = [-0.75, 0.66, 0];
      const at = (s: number, z: number, side = 0): V3 => [end[0] + d[0] * s + 0.66 * side, end[1] + d[1] * s + 0.75 * side, z];
      const ridges: Mesh[] = [];
      for (let x = -9.6; x <= -7.4; x += 0.4) ridges.push(ring(1.04, 0.045, [x, 0, 0], 'rubber'));
      return assemble(
        part(
          'tip',
          path([[15, 0, 0], [17, 0.1, 0], [18.6, 0.8, 0], [19.4, 2.1, 0], [19.2, 3.5, 0], end], 0.17, 'dark'),
          disc(at(0.17, 0.07), 0.06, d, 'glass'),
          disc(at(0.17, -0.07), 0.06, d),
          disc(at(0.17, 0, 0.1), 0.035, d, 'clear'),
        ),
        part('secondary', path([[11, 0, 0], [13, -0.3, 0], [15, 0, 0]], 0.17, 'dark', 60)),
        part('shaft', path([[0, 0, 0], [5.5, 0, 0], [11, 0, 0]], 0.17, 'dark', 40), lathe([[-0.6, 0.45], [0, 0.22], [1.2, 0.17]], 'dark')),
        part('seal', stub([-2.92, 2.53, 0], [-3.05, 2.75, 0], 0.24, 'rubber', 0.2), ringAlong(0.23, 0.035, [-2.95, 2.58, 0], [-0.6, 1, 0], 'steel')),
        part('channel', stub([-1.6, 0.6, 0], [-2.6, 2, 0], 0.16, 'dark'), stub([-2.6, 2, 0], [-2.92, 2.53, 0], 0.2, 'dark')),
        part('irrigation', stub([-2.2, 1.44, 0], [-2.2, 1.44, 1.1], 0.12, 'dark'), ...luer([-2.2, 1.44, 1.1], [0, 0, 1])),
        part(
          'lever',
          stub([-6.3, 0.95, 0], [-7, 2.2, 0], 0.12, 'steel'),
          box([0.36, 0.12, 1.0], [-7.05, 2.25, 0], 'steel'),
          box([0.06, 0.04, 0.9], [-6.95, 2.32, 0], 'dark'),
          box([0.06, 0.04, 0.9], [-7.15, 2.32, 0], 'dark'),
        ),
        part('handle', lathe([[-11, 0.5], [-10.4, 0.95], [-7, 1.05], [-4, 0.95], [-1.8, 0.75], [-0.6, 0.45]], 'dark'), ...ridges),
        part(
          'cable',
          path([[-11, 0, 0], [-12.5, -0.8, 0], [-14, -3, 0], [-16, -4.5, 0], [-19, -5, 0]], 0.22, 'dark'),
          cyl(0.42, 0.42, -20.6, 1.6, 'dark').translateY(-5),
          cyl(0.3, 0.3, -21, 0.4, 'steel').translateY(-5),
        ),
      );
    },
  },

  laserFibre: {
    title: 'Laser fibre',
    parts: [
      { id: 'connector', label: 'Connector', note: 'Plugs into the laser generator.' },
      { id: 'boot', label: 'Strain relief' },
      { id: 'jacket', label: 'Jacket' },
      { id: 'fibreTip', label: 'Fibre tip', note: 'Energy leaves here. The first part of each holmium pulse is spent vaporising the water in front of it.' },
    ],
    build: () =>
      assemble(
        part(
          'connector',
          cyl(0.32, 0.32, -2.6, 1.4, 'steel', 6),
          cyl(0.36, 0.36, -3.4, 0.8, 'steel'),
          ...knurl(-3.4, 0.8, 0.37, 22, 'steel'),
          cyl(0.08, 0.08, -4, 0.6, 'steel'),
          cyl(0.22, 0.22, -1.2, 1.2, 'steel'),
        ),
        part('boot', lathe([[0, 0.22], [0.6, 0.18], [1.6, 0.1]], 'dark')),
        part('jacket', path([[1.6, 0, 0], [4, 0, 0], [6, -0.7, 0], [9, -0.5, 0], [12, 0, 0]], 0.1, 'blue')),
        part('fibreTip', cyl(0.075, 0.075, 12, 0.6, 'plastic'), cyl(0.05, 0.05, 12.6, 1, 'glass'), ball(0.05, [13.6, 0, 0], 'clear')),
      ),
  },

  guidewire: {
    title: 'Guidewire (cut away)',
    parts: [
      { id: 'coating', label: 'PTFE coating', note: 'Standard wires: PTFE over a stainless-steel core. Kinked, the coating can strip off.' },
      { id: 'spring', label: 'Spring guide', note: 'Wound around the core: it gives instruments a smooth track.' },
      { id: 'core', label: 'Inner core', note: 'Gives the wire its strength. Fixed (welded to the spring guide) or movable.' },
      { id: 'flexTip', label: 'Flexible J tip', note: 'Typically the distal 8 cm. A J tip leads with an elbow, not a point, so it is less likely to perforate.' },
    ],
    build: () =>
      assemble(
        part('coating', path([[-10, 0, 0], [-3, 0, 0], [4, 0, 0]], 0.3, 'ptfe', 60), disc([4, 0, 0], 0.3, [1, 0, 0], 'ptfe')),
        part('spring', helix(4.15, 10.1, 0.25, 0.17, 0.06, 'wire')),
        part('core', cyl(0.1, 0.1, 4, 6.4, 'steel'), cyl(0.1, 0.04, 10.4, 2, 'steel')),
        part('flexTip', path([[10, 0, 0], [12, 0, 0], [13.6, 0.4, 0], [14.2, 1.4, 0], [13.6, 2.2, 0], [12.7, 2.1, 0]], 0.25, 'ptfe'), ball(0.25, [12.7, 2.1, 0], 'ptfe')),
      ),
  },

  guidewireTips: {
    title: 'Guidewire tip types',
    parts: [
      { id: 'straight', label: 'Straight tip', note: 'The default working wire. The flexible tip is typically the distal 8 cm.' },
      { id: 'angled', label: 'Angled tip', note: 'Negotiates an awkwardly placed orifice, e.g. with median-lobe hypertrophy.' },
      { id: 'jTip', label: 'J tip', note: 'Leads with an elbow, not a point, so it is less likely to perforate: impacted stone, tortuous ureter, PCNL.' },
      { id: 'hydrophilic', label: 'Hydrophilic (Glidewire)', note: 'Nitinol core tapering at the tip, polyurethane with a hydrophilic coat. Keep it wet; it is for negotiating, not for holding safety access.' },
      { id: 'stiff', label: 'Stiff PTFE wire', note: 'The one to dilate a tract or rail a stent over. Stainless steel kinks easily, and a kinked coating can strip off.' },
    ],
    build: () =>
      assemble(
        part('straight', cyl(0.16, 0.16, -9, 14, 'blue'), cyl(0.16, 0.12, 5, 4, 'blue'), ball(0.12, [9, 0, 0], 'blue')),
        part(
          'angled',
          cyl(0.16, 0.16, -9, 14, 'dark').translateY(-1.6),
          path([[5, -1.6, 0], [7, -1.6, 0], [7.9, -1.4, 0], [8.7, -0.9, 0]], 0.13, 'dark', 40),
          ball(0.13, [8.7, -0.9, 0], 'dark'),
        ),
        part(
          'jTip',
          cyl(0.16, 0.16, -9, 14, 'blue').translateY(-3.2),
          path([[5, -3.2, 0], [7.5, -3.2, 0], [8.5, -3.05, 0], [9, -2.5, 0], [8.8, -1.95, 0], [8.2, -1.9, 0]], 0.14, 'blue', 60),
          ball(0.14, [8.2, -1.9, 0], 'blue'),
        ),
        part(
          'hydrophilic',
          cyl(0.15, 0.15, -9, 8, 'green').translateY(-4.8),
          path([[-1, -4.8, 0], [2, -4.6, 0], [4.5, -5.1, 0], [7, -4.6, 0], [9, -4.9, 0]], 0.13, 'green', 80),
          ball(0.13, [9, -4.9, 0], 'green'),
        ),
        part('stiff', cyl(0.2, 0.2, -9, 15, 'ptfe').translateY(-6.4), cyl(0.2, 0.15, 6, 3, 'ptfe').translateY(-6.4), ball(0.15, [9, -6.4, 0], 'ptfe')),
      ),
  },

  jjStent: {
    title: 'Double-J stent',
    parts: [
      { id: 'renalCoil', label: 'Renal coil', note: 'Sits in the renal pelvis.' },
      { id: 'straight', label: 'Straight segment = length', note: 'Stent length is this straight part, not tip to tip: 12 to 30 cm, 3 to 8 Fr.' },
      { id: 'bladderCoil', label: 'Bladder coil', note: 'A forgotten stent encrusts. Track the removal date.' },
    ],
    build: () => {
      const coil = (x: number, dir: 1 | -1) => {
        const pts = curl(x, dir, 1.3);
        const holes = pts.filter((_, i) => i % 9 === 4).map((p) => ball(0.07, [p[0], p[1], p[2] + 0.19], 'hole', [1, 1, 0.3]));
        return [path([[x, 0, 0], ...pts], 0.2, 'blue'), ...holes];
      };
      const holes: Mesh[] = [];
      for (let x = -6; x <= 6; x += 2) holes.push(ball(0.07, [x, 0, 0.19], 'hole', [1, 1, 0.3]));
      return assemble(
        part('renalCoil', ...coil(8, 1)),
        part(
          'straight',
          cyl(0.2, 0.2, -8, 16, 'blue'),
          ...holes,
          cyl(0.025, 0.025, -7.6, 15.2, 'steel').translateY(-0.9),
          cyl(0.12, 0.001, 7.6, 0.4, 'steel', 16).translateY(-0.9),
          cyl(0.001, 0.12, -8, 0.4, 'steel', 16).translateY(-0.9),
          stub([-8, -0.55, 0], [-8, -1.25, 0], 0.02, 'steel'),
          stub([8, -0.55, 0], [8, -1.25, 0], 0.02, 'steel'),
        ),
        part('bladderCoil', ...coil(-8, -1)),
      );
    },
  },

  accessSheath: {
    title: 'Ureteral access sheath',
    parts: [
      { id: 'dilator', label: 'Inner dilator', note: 'Railed over a super-stiff wire, then removed. The sheath can kink once it is out.', explode: [-6, 1.8, 0] },
      { id: 'marker', label: 'Radiopaque tip marker', note: 'A circular marker at the tip. Use it; do not advance blind.' },
      { id: 'coil', label: 'Reinforcing coil', note: 'A reinforced sheath resists buckling at the orifice and kinking.' },
      { id: 'sheath', label: 'Outer sheath', note: 'Irrigant returns around the scope, holding intrarenal pressure below 20 cm H₂O.' },
      { id: 'hub', label: 'Hub' },
    ],
    build: () =>
      assemble(
        part('dilator', cyl(0.3, 0.3, -3.4, 15.4, 'plastic'), cyl(0.3, 0.08, 12, 2.6, 'plastic'), cyl(0.45, 0.45, -4.2, 0.8, 'plastic'), ...luer([-4.2, 0, 0], [-1, 0, 0], 'plastic')),
        part('marker', ring(0.43, 0.05, [11.7, 0, 0], 'dark')),
        part('coil', helix(0.4, 11.4, 0.39, 0.3, 0.025, 'wire')),
        part('sheath', cyl(0.42, 0.42, 0, 12, 'clear')),
        part('hub', lathe([[-2.2, 0.9], [-1.4, 0.9], [-0.4, 0.55], [0, 0.42]], 'dark'), box([0.5, 0.5, 0.18], [-1.9, 1.05, 0], 'dark'), box([0.5, 0.5, 0.18], [-1.9, -1.05, 0], 'dark')),
      ),
  },

  uretericCatheter: {
    title: 'Double-lumen ureteric catheter',
    parts: [
      { id: 'tipHole', label: 'Tip opening' },
      { id: 'sideHole', label: 'Side opening', note: 'About 1 cm from the tip: a second lumen for a safety wire or contrast without losing the first wire.' },
      { id: 'shaft', label: 'Shaft', note: '10 Fr, 50 cm.' },
      { id: 'hubs', label: 'Two hubs', note: 'One per lumen: placement 0.038 in, injection 0.050 in.' },
    ],
    build: () =>
      assemble(
        part('tipHole', ball(0.25, [12, 0, 0], 'plastic', [1.4, 1, 1]), disc([12.35, 0, 0], 0.1, [1, 0, 0])),
        part('sideHole', ball(0.11, [11, 0.24, 0], 'hole', [1.8, 0.4, 1])),
        part('shaft', cyl(0.25, 0.25, 0, 12, 'plastic'), engrave('10 Fr', 0.6, 1.2, 0.26)),
        part(
          'hubs',
          lathe([[-0.8, 0.4], [0, 0.25]], 'plastic'),
          path([[-0.6, 0, 0], [-1.6, 0.3, 0], [-3, 1, 0]], 0.2, 'plastic'),
          path([[-0.6, 0, 0], [-1.6, -0.3, 0], [-3, -1, 0]], 0.2, 'plastic'),
          ...luer([-3, 1, 0], [-1, 0.4, 0]),
          ...luer([-3, -1, 0], [-1, -0.4, 0], 'blue'),
        ),
      ),
  },

  balloonDilator: {
    title: 'Ureteric balloon dilator',
    parts: [
      { id: 'balloon', label: 'Balloon', note: '4 to 5 mm wide and 4 to 6 cm long inflated. Opens a ureter that will not take the scope or sheath.' },
      { id: 'catheter', label: 'Catheter', note: 'About 65 cm; 3 to 7 Fr collapsed, depending on make.' },
      { id: 'port', label: 'Inflation port' },
      { id: 'wirePort', label: 'Guidewire port' },
    ],
    build: () =>
      assemble(
        part('balloon', lathe([[6, 0.12], [6.8, 0.55], [10.2, 0.55], [11, 0.12]], 'clear'), ring(0.14, 0.035, [6.8, 0, 0], 'steel'), ring(0.14, 0.035, [10.2, 0, 0], 'steel')),
        part('catheter', cyl(0.12, 0.12, -0.6, 12.6, 'plastic'), ball(0.12, [12, 0, 0], 'plastic', [2, 1, 1])),
        part('port', lathe([[-0.9, 0.3], [-0.2, 0.12]], 'plastic'), path([[-0.8, 0, 0], [-1.8, 0.4, 0], [-3, 1.1, 0]], 0.14, 'plastic'), ...luer([-3, 1.1, 0], [-1, 0.5, 0])),
        part('wirePort', cyl(0.2, 0.2, -2.6, 1.7, 'plastic'), ...luer([-2.6, 0, 0], [-1, 0, 0], 'dark')),
      ),
  },

  basket: {
    title: 'Tipless nitinol basket',
    parts: [
      { id: 'cage', label: 'Tipless cage', note: 'No nose on the cage, so it can trap stones close to the papilla and parenchyma.' },
      { id: 'stone', label: 'Fragment in the cage' },
      { id: 'sheath', label: 'Sheath', note: '1.3 to 3.2 Fr. A larger shaft crowds the scope channel and cuts irrigation and deflection.' },
      { id: 'handle', label: 'Handle and slider', note: 'Know how your basket disengages before you use it.' },
    ],
    build: () => {
      const wires: Mesh[] = [];
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const pts: V3[] = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const r = 1.2 * Math.sin(Math.PI * t) ** 0.8;
          pts.push([9 + 3.2 * t, r * Math.cos(a + t * 0.6), r * Math.sin(a + t * 0.6)]);
        }
        wires.push(path(pts, 0.045, 'wire', 80, 8));
      }
      return assemble(
        part('cage', ...wires, ball(0.07, [12.2, 0, 0], 'wire')),
        part('stone', stone(0.55, [10.7, 0, 0])),
        part('sheath', cyl(0.12, 0.12, 0, 9, 'plastic'), cyl(0.2, 0.12, -0.6, 0.6, 'dark')),
        part(
          'handle',
          cyl(0.35, 0.35, -5, 4.4, 'dark'),
          box([1.2, 0.3, 0.5], [-2.4, 0.42, 0], 'steel'),
          box([0.1, 0.06, 0.4], [-2.4, 0.6, 0], 'dark'),
          ring(0.45, 0.1, [-4.4, -0.75, 0], 'dark', [0, 0, 0]),
        ),
      );
    },
  },

  foley: {
    title: 'Foley catheter (two-way)',
    parts: [
      { id: 'tip', label: 'Tip and eyes', note: 'Straight tip: the everyday catheter.' },
      { id: 'balloon', label: 'Balloon', note: 'Deflated, it still adds a French or two that can catch at a stricture.' },
      { id: 'shaft', label: 'Shaft', note: 'Siliconized latex for 2 to 3 weeks; all-silicone up to 6 to 8 weeks.' },
      { id: 'drainage', label: 'Drainage funnel' },
      { id: 'valve', label: 'Balloon valve (orange = 16 Fr)', note: 'The colour at the balloon port gives the French size: 16 Fr orange, 5 to 10 cc balloon.' },
    ],
    build: () => foley({ r: 0.13, valve: 'orange', text: '16 Fr · 5–10 cc' }),
  },

  foleyCoude: {
    title: 'Coudé catheter',
    parts: [
      { id: 'tip', label: 'Coudé tip', note: 'A bent end to ride over an obstructing prostate. Also called Delinotte or Mercier.' },
      { id: 'balloon', label: 'Balloon', note: 'Deflated, it still adds a French or two that can catch at a stricture.' },
      { id: 'shaft', label: 'Shaft', note: 'All-silicone catheters are stiffer, which helps through an obstructing prostate.' },
      { id: 'drainage', label: 'Drainage funnel' },
      { id: 'valve', label: 'Balloon valve (orange = 16 Fr)', note: 'The colour at the balloon port gives the French size: 16 Fr orange, 5 to 10 cc balloon.' },
    ],
    build: () => foley({ r: 0.13, valve: 'orange', text: '16 Fr · 5–10 cc', coude: true }),
  },

  foleyThreeWay: {
    title: 'Three-way haematuria catheter',
    parts: [
      { id: 'tip', label: 'Tip and large eyes', note: 'Large eyeholes resist blockage by clot.' },
      { id: 'balloon', label: 'Balloon', note: '22 Fr: 10 to 20 cc balloon.' },
      { id: 'shaft', label: 'Shaft', note: 'Siliconized latex for 2 to 3 weeks; all-silicone up to 6 to 8 weeks.' },
      { id: 'drainage', label: 'Reinforced drainage funnel', note: 'Reinforced so it does not collapse when you aspirate.' },
      { id: 'irrigation', label: 'Irrigation port' },
      { id: 'valve', label: 'Balloon valve (purple = 22 Fr)', note: 'The colour at the balloon port gives the French size: 22 Fr purple.' },
    ],
    build: () => foley({ r: 0.18, valve: 'purple', text: '22 Fr · 10–20 cc', threeWay: true }),
  },

  malecot: {
    title: 'Malecot nephrostomy tube',
    parts: [
      { id: 'wings', label: 'Malecot wings', note: 'The flowered end seats itself in the collecting system.' },
      { id: 'tube', label: 'Tube', note: 'Drains the kidney and keeps a route back in for residual stone.' },
      { id: 'hub', label: 'Hub' },
    ],
    build: () => {
      const wings: Mesh[] = [];
      for (let k = 0; k < 4; k++) {
        for (const off of [-0.2, 0.2]) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4 + off;
          const pts: V3[] = [];
          for (let i = 0; i <= 16; i++) {
            const t = i / 16;
            const r = 0.28 + 0.9 * Math.sin(Math.PI * t);
            pts.push([10 + 2.4 * t, r * Math.cos(a), r * Math.sin(a)]);
          }
          wings.push(path(pts, 0.07, 'plastic', 40, 10));
        }
      }
      return assemble(
        part('wings', ...wings, ball(0.3, [12.5, 0, 0], 'plastic', [1.3, 1, 1])),
        part('tube', cyl(0.3, 0.3, 0, 10, 'plastic')),
        part('hub', lathe([[-2.6, 0.72], [-2.4, 0.74], [-1.8, 0.65], [-0.6, 0.35], [0, 0.3]], 'plastic'), disc([-2.6, 0, 0], 0.55, [-1, 0, 0])),
      );
    },
  },

  resectoscope: {
    title: 'Resectoscope with cutting loop',
    parts: [
      { id: 'loop', label: 'Cutting loop', note: 'Wears at the convex part and usually breaks in the centre. Never resect with a broken loop.', explode: [-1, -3.4, 0] },
      { id: 'shoulders', label: 'Insulated shoulders', note: 'The loop must never sit at more than a right angle to them, or it will not retract.', explode: [-1, -3.4, 0] },
      { id: 'sheath', label: 'Sheath and beak', note: 'Loop angle, beak angle and telescope window are designed as a set.' },
      { id: 'taps', label: 'Irrigation taps' },
      { id: 'cablePost', label: 'Active electrode connector', note: 'Monopolar circuit: generator, active electrode, patient, return electrode.', explode: [-1, -3.4, 0] },
      { id: 'element', label: 'Working element', note: 'Moves the loop; it should retract less than 1 mm inside the sheath.', explode: [-1, -3.4, 0] },
      { id: 'grip', label: 'Finger grip', explode: [-1, -3.4, 0] },
      { id: 'thumbRing', label: 'Thumb ring', explode: [-1, -3.4, 0] },
      { id: 'telescope', label: 'Telescope (red = 30°)', note: 'The loop angle matches the beak angle and the telescope window.', explode: [-2.4, 3, 0] },
      { id: 'lightpost', label: 'Light post', explode: [-2.4, 3, 0] },
      { id: 'eyepiece', label: 'Eyepiece', explode: [-2.4, 3, 0] },
    ],
    build: () => {
      const holes: Mesh[] = [];
      for (let i = 0; i < 9; i++) {
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + (i % 2) * (Math.PI / 8);
          holes.push(ball(0.045, [16.4 + i * 0.22, 0.45 * Math.cos(a), 0.45 * Math.sin(a)], 'hole', [1, 1, 1]));
        }
      }
      return assemble(
        part(
          'loop',
          ring(0.32, 0.035, [20.6, 0, 0], 'wire', [0, Math.PI / 2, Math.PI], Math.PI),
          stub([19.7, 0.04, 0.32], [20.6, 0, 0.32], 0.03, 'wire'),
          stub([19.7, 0.04, -0.32], [20.6, 0, -0.32], 0.03, 'wire'),
        ),
        part(
          'shoulders',
          stub([18.6, 0.1, 0.24], [19.7, 0.04, 0.32], 0.06, 'plastic'),
          stub([18.6, 0.1, -0.24], [19.7, 0.04, -0.32], 0.06, 'plastic'),
          inner(stub([-2.6, 0.12, 0], [18.6, 0.1, 0.24], 0.035, 'steel')),
          inner(stub([-2.6, 0.12, 0], [18.6, 0.1, -0.24], 0.035, 'steel')),
        ),
        part(
          'sheath',
          cyl(0.45, 0.45, 0, 16.2, 'steel'),
          cyl(0.46, 0.46, 16.2, 2.1, 'dark'),
          ...holes,
          cyl(0.4, 0.34, 18.3, 0.35, 'dark'),
          lathe([[-0.5, 0.85], [-0.2, 0.85], [-0.05, 0.55], [0, 0.45]], 'steel'),
          cyl(0.5, 0.5, -1.4, 0.9, 'steel'),
          cyl(0.8, 0.8, -2.2, 0.8, 'dark'),
          ...knurl(-2.2, 0.8, 0.82, 16, 'dark'),
        ),
        part('taps', ...stopcock([-1, 0.5, 0], [0, 1, 0], [0, 0.1, 0.55], 'rubber'), ...stopcock([-1, -0.5, 0], [0, -1, 0], [0, -0.1, 0.55], 'rubber')),
        part(
          'element',
          cyl(0.42, 0.42, -6.4, 4.2, 'steel'),
          box([1.4, 1.1, 0.9], [-3.6, 0.15, 0], 'plastic'),
          box([0.9, 1.2, 1], [-2.7, 0.1, 0], 'dark'),
          path([[-3.1, 0.6, 0], [-3.4, 1.7, 0], [-4.4, 2.2, 0], [-5.4, 1.4, 0], [-5.6, 0.45, 0]], 0.12, 'dark', 60),
          cyl(0.2, 0.2, -4.9, 0.8, 'dark').translateY(2.15),
          helix(-5.4, -4.4, 0.12, 0.12, 0.022, 'wire', 0.9),
        ),
        part('grip', path([[-3.1, -0.4, 0], [-3.3, -1.6, 0], [-3.6, -2.6, 0], [-3.4, -3.4, 0], [-3.9, -3.7, 0]], 0.24, 'dark', 60)),
        part('thumbRing', stub([-6.2, -0.4, 0], [-6.2, -0.9, 0], 0.1, 'steel'), ring(0.75, 0.14, [-6.2, -1.7, 0], 'dark', [0, Math.PI / 2, 0])),
        part('cablePost', stub([-5.9, 0.4, 0], [-5.6, 1.6, 0], 0.09, 'steel'), stub([-5.6, 1.6, 0], [-5.55, 1.85, 0], 0.15, 'dark')),
        part(
          'telescope',
          cyl(0.26, 0.26, -9.6, 3.2, 'steel'),
          cyl(0.36, 0.36, -8.4, 0.7, 'steel'),
          cyl(0.32, 0.32, -9.0, 0.35, 'red'),
          engrave('30°', -7.9, 0.45, 0.27),
          inner(cyl(0.17, 0.17, -6.4, 25, 'steel')),
          disc([18.4, 0, 0], 0.14, [1, 0, 0], 'glass'),
        ),
        part('lightpost', stub([-7.6, 0.25, 0], [-7.6, 1.7, 0], 0.22, 'steel'), ringAlong(0.24, 0.04, [-7.6, 1.2, 0], [0, 1, 0], 'steel'), ringAlong(0.24, 0.04, [-7.6, 1.4, 0], [0, 1, 0], 'steel'), stub([-7.6, 1.7, 0], [-7.6, 2.0, 0], 0.18, 'steel')),
        part(
          'eyepiece',
          lathe([[-11.5, 1.15], [-11, 1.15], [-10.6, 0.7], [-10, 0.42], [-9.6, 0.3]], 'dark'),
          disc([-11.46, 0, 0], 0.62, [1, 0, 0], 'glass'),
          ring(1.12, 0.08, [-11.5, 0, 0], 'rubber'),
        ),
      );
    },
  },

  pcnlAccess: {
    title: 'PCNL access needle and fascial dilators',
    parts: [
      { id: 'tip', label: 'Trocar tip', note: 'A bevelled tip drifts toward the bevel; a diamond tip does not.' },
      { id: 'needle', label: 'Needle (18 G, pink hub)', note: 'Two-part trocar-tip needle, 18 G, 20 cm: the most popular puncture needle. Pink 18 G, yellow 20 G, black 21 G.' },
      { id: 'stylet', label: 'Stylet', note: 'The second part of the two-part needle.' },
      { id: 'wire', label: 'Guidewire (0.035 in)', note: 'The three-part bevel-tip needle takes a 0.035 in wire.' },
      { id: 'dilators', label: 'Fascial dilators', note: 'Conical tip with an end channel, passed in sequence over the wire. Each exchange releases the tamponade.' },
    ],
    build: () => {
      const dil: Mesh[] = [];
      [0.22, 0.32, 0.42].forEach((r, i) => {
        const y = -1.6 - i * 1.2;
        dil.push(cyl(r, r, 0, 14, 'plastic').translateY(y), cyl(r, 0.09, 14, 2.2, 'plastic').translateY(y), disc([16.2, y, 0], 0.06, [1, 0, 0]));
        for (const x of [4, 8, 12]) dil.push(ring(r + 0.005, 0.012, [x, y, 0], 'dark'));
      });
      return assemble(
        part('tip', cyl(0.07, 0.001, 18, 0.6, 'steel', 3)),
        part('needle', cyl(0.07, 0.07, 0, 18, 'steel'), lathe([[-2, 0.4], [-0.6, 0.38], [0, 0.12]], 'pink'), box([0.4, 1.2, 0.12], [-1.2, 0, 0], 'pink')),
        part('stylet', cyl(0.3, 0.3, -2.8, 0.7, 'plastic'), ...knurl(-2.8, 0.7, 0.31, 16, 'plastic')),
        part('wire', path([[-2, -2.8, 0], [8, -2.8, 0], [16.5, -2.8, 0], [18, -2.75, 0], [19, -2.3, 0]], 0.05, 'ptfe', 120, 8)),
        part('dilators', ...dil),
      );
    },
  },

  forceps: {
    title: 'Triflange grasping forceps',
    parts: [
      { id: 'jaws', label: 'Triflange jaws', note: 'Need the most space to open. In a narrow calyx an alligator opens in less room.' },
      { id: 'shaft', label: 'Shaft' },
      { id: 'ratchet', label: 'Ratchet' },
      { id: 'handle', label: 'Handle' },
    ],
    build: () => {
      const prongs: Mesh[] = [];
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        prongs.push(path([[12, 0.1 * c, 0.1 * s], [13.2, 0.55 * c, 0.55 * s], [14.2, 0.6 * c, 0.6 * s], [14.6, 0.25 * c, 0.25 * s]], 0.07, 'steel', 40, 10));
        for (const t of [13.6, 14.0]) prongs.push(ball(0.05, [t, 0.52 * c, 0.52 * s], 'steel', [0.6, 1, 1]));
      }
      const teeth: Mesh[] = [];
      for (let i = 0; i < 5; i++) teeth.push(box([0.08, 0.14, 0.1], [-1.9 + i * 0.16, -2.2, 0], 'steel'));
      return assemble(
        part('jaws', ...prongs),
        part('shaft', cyl(0.15, 0.15, 0, 12, 'steel'), lathe([[-0.4, 0.3], [0, 0.15]], 'steel')),
        part('ratchet', box([1, 0.06, 0.1], [-1.6, -2.1, 0], 'steel'), ...teeth),
        part(
          'handle',
          cyl(0.3, 0.3, -2, 1.6, 'steel'),
          stub([-1.5, -0.2, 0], [-3, -2.6, 0], 0.12, 'steel'),
          stub([-0.6, -0.2, 0], [0.4, -2.6, 0], 0.12, 'steel'),
          ring(0.5, 0.1, [-3.2, -3.1, 0], 'steel', [0, 0, 0]),
          ring(0.5, 0.1, [0.6, -3.1, 0], 'steel', [0, 0, 0]),
        ),
      );
    },
  },
  robotXi: {
    title: 'da Vinci Xi patient cart',
    parts: [
      { id: 'cart', label: 'Patient cart', note: 'Carries the four numbered arms over the patient.' },
      { id: 'boom', label: 'Boom', note: 'The overhead arm the four instrument arms hang from.' },
      { id: 'arm1', label: 'Arm 1: Maryland bipolar forceps', note: 'In the cited Xi partial cystectomy. Arm roles vary by operation and surgeon.' },
      { id: 'arm2', label: 'Arm 2: camera', note: 'In the cited Xi partial cystectomy the camera went in arm 2.' },
      { id: 'arm3', label: 'Arm 3: monopolar curved scissors', note: 'In the cited Xi partial cystectomy. Arm roles vary by operation and surgeon.' },
      { id: 'arm4', label: 'Arm 4: large needle driver', note: 'In the cited Xi partial cystectomy. Arm roles vary by operation and surgeon.' },
    ],
    build: () => {
      const wheels: Mesh[] = [];
      for (const x of [-7.6, -4.4]) for (const z of [-1.4, 1.4]) wheels.push(ball(0.3, [x, 0.3, z], 'rubber'));
      return assemble(
        part(
          'cart',
          box([4, 0.9, 3.2], [-6, 0.95, 0], 'plastic'),
          ...wheels,
          stub([-6, 1.4, 0], [-6, 10, 0], 0.6, 'plastic'),
          box([1.4, 2.2, 1.3], [-6, 3.5, 0], 'dark'),
        ),
        part(
          'boom',
          box([10.6, 0.8, 1.2], [-1, 10.3, 0], 'plastic'),
          stub([4, 10.1, 0], [4, 9.5, 0], 1.7, 'dark'),
          ring(1.7, 0.05, [4, 9.5, 0], 'steel', [Math.PI / 2, 0, 0]),
        ),
        // Turned so the four arms fan out across the view instead of hiding behind each other.
        part('arm1', ...turnY(xiArm(-2.7, 'bipolar'), 4, Math.PI / 2)),
        part('arm2', ...turnY(xiArm(-0.9, 'camera'), 4, Math.PI / 2)),
        part('arm3', ...turnY(xiArm(0.9, 'scissors'), 4, Math.PI / 2)),
        part('arm4', ...turnY(xiArm(2.7, 'driver'), 4, Math.PI / 2)),
      );
    },
  },

  robotEnergy: {
    title: 'EndoWrist energy instruments (8 mm)',
    parts: [
      { id: 'mcs', label: 'Monopolar curved scissors', note: 'Monopolar cautery. 10 uses (part 470179). Shown with the tip cover accessory, sold separately for one procedure.' },
      { id: 'hook', label: 'Permanent cautery hook', note: 'Listed with the monopolar cautery instruments. 10 uses (part 470183).' },
      { id: 'maryland', label: 'Maryland bipolar forceps', note: 'Bipolar cautery. 14 uses (part 471172).' },
      { id: 'fenBipolar', label: 'Fenestrated bipolar forceps', note: 'Bipolar cautery. 14 uses (part 471205).' },
      { id: 'sealer', label: 'Vessel sealer extend', note: 'Single use, box of 6 (part 480422).' },
    ],
    build: () => {
      const blade: JawSpec = { len: 1.15, t0: 0.16, t1: 0.03, curve: 0.3, pitch: 0 };
      const mary: JawSpec = { len: 1.35, t0: 0.16, t1: 0.07, curve: 0.32, pitch: 0.075, tooth: 0.035 };
      const fen: JawSpec = { len: 1.45, t0: 0.14, t1: 0.1, pitch: 0.07, tooth: 0.03 };
      const seal: JawSpec = { len: 2.0, t0: 0.2, t1: 0.15, pitch: 0 };
      return assemble(
        part(
          'mcs',
          ...place(
            [
              ...wrist({ cover: true }),
              ...hinge([prism(jawOutline(blade, 1), 0.05, 'steel', 0.03)], 0.2),
              ...hinge([prism(jawOutline(blade, -1), 0.05, 'steel', -0.03)], 0.02),
            ],
            0,
          ),
        ),
        part(
          'hook',
          ...place(
            [
              cyl(0.3, 0.3, -1.3, 0.95, 'rubber'),
              cyl(0.31, 0.31, -0.4, 0.14, 'steel'),
              lathe([[-0.3, 0.3], [0.1, 0.33], [0.55, 0.28], [0.85, 0.14], [0.9, 0.09]], 'amber'),
              cyl(0.085, 0.075, 0.85, 0.55, 'rubber'),
              path([[1.35, 0, 0], [1.9, 0, 0], [2.08, 0.06, 0], [2.12, 0.24, 0], [2.0, 0.33, 0], [1.88, 0.28, 0]], 0.04, 'steel', 60, 12),
            ],
            -ROW,
            0,
          ),
        ),
        part(
          'maryland',
          ...place(
            [...wrist({ amber: true }), ...hinge(solidJaw(mary, 1, 0.2), 0.3), ...hinge(solidJaw(mary, -1, 0.2), 0.02)],
            -2 * ROW,
          ),
        ),
        part(
          'fenBipolar',
          ...place(
            [
              ...wrist({ amber: true }),
              ...hinge(windowJaw(fen, 1, 0.26, 0.06, [0.18, 0.88]), 0.32),
              ...hinge(windowJaw(fen, -1, 0.26, 0.06, [0.18, 0.88]), -0.06),
            ],
            -3 * ROW,
          ),
        ),
        part(
          'sealer',
          ...place(
            [
              ...wrist({ shaft: 'grey' }),
              // a knife slot runs down the middle of both jaws
              ...hinge([...windowJaw(seal, 1, 0.34, 0.15, [0.08, 0.94], 'grey'), box([1.7, 0.02, 0.26], [1.05, -0.005, 0], 'steel')], 0.16),
              ...hinge([...windowJaw(seal, -1, 0.34, 0.15, [0.08, 0.94], 'grey'), box([1.7, 0.02, 0.26], [1.05, 0.005, 0], 'steel')], -0.04),
            ],
            -4 * ROW,
          ),
        ),
      );
    },
  },

  robotGraspers: {
    title: 'EndoWrist graspers (8 mm)',
    parts: [
      { id: 'prograsp', label: 'ProGrasp forceps', note: 'EndoWrist grasper. 18 uses (part 471093).' },
      { id: 'cadiere', label: 'Cadiere forceps', note: 'EndoWrist grasper. 18 uses (part 471049).' },
      { id: 'cobra', label: 'Cobra grasper', note: 'EndoWrist grasper. 18 uses (part 471190).' },
    ],
    build: () => {
      const pro: JawSpec = { len: 1.7, t0: 0.18, t1: 0.12, pitch: 0.09, tooth: 0.05 };
      const cad: JawSpec = { len: 1.3, t0: 0.16, t1: 0.13, pitch: 0.1, tooth: 0.06 };
      const cob: JawSpec = { len: 1.45, t0: 0.12, t1: 0.1, pitch: 0.2, tooth: 0.17 };
      return assemble(
        part(
          'prograsp',
          ...place(
            [
              ...wrist(),
              ...hinge(windowJaw(pro, 1, 0.36, 0.1, [0.25, 0.8]), 0.38),
              ...hinge(windowJaw(pro, -1, 0.36, 0.1, [0.25, 0.8]), -0.08),
            ],
            0,
          ),
        ),
        part(
          'cadiere',
          ...place(
            [
              ...wrist(),
              ...hinge(windowJaw(cad, 1, 0.34, 0.1, [0.2, 0.78]), 0.22),
              ...hinge(windowJaw(cad, -1, 0.34, 0.1, [0.2, 0.78]), -0.22),
            ],
            -ROW,
          ),
        ),
        part(
          'cobra',
          ...place([...wrist(), ...hinge(solidJaw(cob, 1, 0.22), 0.42), ...hinge(troughJaw(1.4, 0.14), -0.12)], -2 * ROW),
        ),
      );
    },
  },

  robotDrivers: {
    title: 'EndoWrist needle driver, clip applier and stapler',
    parts: [
      { id: 'needleDriver', label: 'Large needle driver', note: 'EndoWrist needle driver. 15 uses (part 471006).' },
      { id: 'clipApplier', label: 'Large clip applier', note: 'Validated only with Weck Hem-o-lok large polymer clips. 100 closures (part 470230).' },
      { id: 'stapler', label: 'SureForm stapler', note: 'Single use. 45 and 60 mm instruments; reloads by staple height, e.g. blue 3.5 mm, green 4.3 mm.' },
    ],
    build: () => {
      const drv: JawSpec = { len: 0.85, t0: 0.2, t1: 0.1, pitch: 0.04, tooth: 0.018 };
      const tine: JawSpec = { len: 1.3, t0: 0.15, t1: 0.09, pitch: 0 };
      const open = 0.34;
      // Hem-o-lok clip in the jaws: two legs joined by a hinge at the heel, a latch at the tip
      const leg = (s: 1 | -1): Mesh[] => {
        const out = [box([1.1, 0.075, 0.13], [0.75, -s * 0.07, 0], 'plastic')];
        // small teeth on the inner face of each leg
        for (let x = 0.35; x < 1.2; x += 0.12) out.push(box([0.04, 0.03, 0.12], [x, -s * 0.115, 0], 'plastic'));
        return out;
      };
      // the latch: a hook on the upper leg's tip, a boss on the lower
      const legU = hinge([...leg(1), path([[1.28, -0.07, 0], [1.38, -0.1, 0], [1.4, -0.19, 0], [1.33, -0.24, 0]], 0.04, 'plastic', 24, 10)], open);
      const legL = hinge([...leg(-1), ball(0.07, [1.32, 0.07, 0], 'plastic', [1.3, 1, 1])], -open);
      const a: V3 = [HX + 0.22 * Math.cos(open) + 0.07 * Math.sin(open), 0.22 * Math.sin(open) - 0.07 * Math.cos(open), 0];
      const b: V3 = [a[0], -a[1], 0];
      const clipHinge = path([a, [HX + 0.1, 0.05, 0], [HX + 0.06, 0, 0], [HX + 0.1, -0.05, 0], b], 0.045, 'plastic', 30, 10);

      const st: Mesh[] = [
        cyl(0.42, 0.42, -1.4, 0.7, 'dark'),
        cyl(0.43, 0.43, -0.7, 0.12, 'steel'),
      ];
      for (let i = 0; i < 4; i++) {
        st.push(cyl(0.4, 0.4, -0.55 + i * 0.22, 0.13, 'steel'), cyl(0.3, 0.3, -0.42 + i * 0.22, 0.09, 'dark'));
      }
      st.push(cyl(0.4, 0.36, 0.33, 0.35, 'steel'));
      const L = 2.9;
      const x0 = 0.68;
      st.push(
        box([L, 0.3, 0.52], [x0 + L / 2, -0.17, 0], 'blue'),
        ball(0.2, [x0 + L, -0.17, 0], 'blue', [1.2, 0.75, 1.3]),
        box([L - 0.1, 0.015, 0.03], [x0 + L / 2, -0.015, 0], 'hole'),
      );
      // the anvil, opened a little so the staple rows show
      st.push(
        ...turnZ(
          [box([L, 0.14, 0.5], [x0 + L / 2, 0.08, 0], 'steel'), ball(0.12, [x0 + L + 0.02, 0.06, 0], 'steel', [1.6, 0.8, 2])],
          [x0, 0.08, 0],
          0.26,
        ),
      );
      for (let i = 0; i < 16; i++) {
        const x = x0 + 0.15 + i * 0.165;
        for (const [k, z] of [-0.2, -0.13, -0.06, 0.06, 0.13, 0.2].entries()) {
          st.push(box([0.09, 0.012, 0.03], [x + (k % 2) * 0.08, -0.016, z], 'hole'));
        }
      }
      return assemble(
        part('needleDriver', ...place([...wrist(), ...hinge(solidJaw(drv, 1, 0.26, 'steel', 0.45), 0.12), ...hinge(solidJaw(drv, -1, 0.26, 'steel', 0.45), -0.12)], 0)),
        part(
          'clipApplier',
          ...place(
            [
              ...wrist(),
              ...hinge(windowJaw(tine, 1, 0.2, 0.06, [0.12, 0.96]), open),
              ...hinge(windowJaw(tine, -1, 0.2, 0.06, [0.12, 0.96]), -open),
              ...legU,
              ...legL,
              clipHinge,
            ],
            -ROW,
          ),
        ),
        part('stapler', ...place(st, -2 * ROW - 0.2, 0.9)),
      );
    },
  },

};
