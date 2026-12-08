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
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type ModelId =
  | 'cystoscope'
  | 'semirigid'
  | 'flexible'
  | 'laserFibre'
  | 'guidewire'
  | 'jjStent'
  | 'accessSheath'
  | 'uretericCatheter'
  | 'balloonDilator'
  | 'basket'
  | 'foley'
  | 'malecot'
  | 'resectoscope'
  | 'pcnlAccess'
  | 'forceps';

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
  | 'stone';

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
function stopcock(base: V3, dir: V3, lever: V3): Mesh[] {
  const a = v(base);
  const d = v(dir).normalize();
  const mid = a.clone().addScaledVector(d, 0.8);
  const end = a.clone().addScaledVector(d, 1.25);
  const tip = mid.clone().add(v(lever));
  return [
    stub(base, arr(mid), 0.12, 'steel'),
    ball(0.2, arr(mid), 'steel'),
    stub(arr(mid), arr(tip), 0.05, 'steel'),
    ball(0.11, arr(tip), 'steel', [1.6, 0.6, 1.6]),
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
      { id: 'tip', label: 'Tip and eyes', note: 'Straight tip here. A coudé tip is bent to ride over an obstructing prostate.' },
      { id: 'balloon', label: 'Balloon', note: 'Deflated, it still adds a French or two that can catch at a stricture.' },
      { id: 'shaft', label: 'Shaft', note: 'Siliconized latex for 2 to 3 weeks; all-silicone up to 6 to 8 weeks.' },
      { id: 'drainage', label: 'Drainage funnel' },
      { id: 'valve', label: 'Balloon valve (orange = 16 Fr)', note: 'The colour at the balloon port gives the French size: 16 Fr orange, 5 to 10 cc balloon.' },
    ],
    build: () =>
      assemble(
        part('tip', ball(0.3, [14, 0, 0], 'latex', [1.8, 1, 1]), ball(0.13, [13.7, 0.26, 0], 'hole', [1.8, 0.3, 1]), ball(0.13, [13.35, -0.26, 0], 'hole', [1.8, 0.3, 1])),
        part('balloon', ball(0.85, [12.2, 0, 0], 'clear', [1.1, 1, 1])),
        part('shaft', cyl(0.3, 0.3, 0, 14, 'latex'), engrave('16 Fr · 5–10 cc', 0.5, 1.6, 0.31, '#4a3a26'), lathe([[-0.9, 0.42], [0, 0.3]], 'latex')),
        part('drainage', lathe([[-3.6, 0.78], [-3.4, 0.8], [-2.6, 0.7], [-1.2, 0.42], [-0.9, 0.42]], 'latex'), disc([-3.6, 0, 0], 0.62, [-1, 0, 0])),
        part(
          'valve',
          path([[-0.4, 0.25, 0], [-1.2, 0.7, 0], [-2.2, 1.35, 0]], 0.14, 'latex'),
          stub([-2.2, 1.35, 0], [-3.1, 1.8, 0], 0.24, 'orange'),
          stub([-3.1, 1.8, 0], [-3.3, 1.9, 0], 0.16, 'plastic'),
        ),
      ),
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
      { id: 'loop', label: 'Cutting loop', note: 'Wears at the convex part and usually breaks in the centre. Never resect with a broken loop.', explode: [-1, -2.4, 0] },
      { id: 'shoulders', label: 'Insulated shoulders', note: 'The loop must never sit at more than a right angle to them, or it will not retract.', explode: [-1, -2.4, 0] },
      { id: 'sheath', label: 'Sheath and beak', note: 'Loop angle, beak angle and telescope window are designed as a set.' },
      { id: 'taps', label: 'Irrigation taps' },
      { id: 'cablePost', label: 'Active electrode connector', note: 'Monopolar circuit: generator, active electrode, patient, return electrode.', explode: [-1, -2.4, 0] },
      { id: 'element', label: 'Working element', note: 'Moves the loop; it should retract less than 1 mm inside the sheath.', explode: [-1, -2.4, 0] },
      { id: 'telescope', label: 'Telescope (red = 30°)', note: 'The loop angle matches the beak angle and the telescope window.', explode: [-2, 2.6, 0] },
      { id: 'lightpost', label: 'Light post', explode: [-2, 2.6, 0] },
      { id: 'eyepiece', label: 'Eyepiece', explode: [-2, 2.6, 0] },
    ],
    build: () =>
      assemble(
        part(
          'loop',
          ring(0.32, 0.035, [21.1, 0, 0], 'wire', [0, Math.PI / 2, Math.PI], Math.PI),
          stub([20.2, 0.04, 0.32], [21.1, 0, 0.32], 0.03, 'wire'),
          stub([20.2, 0.04, -0.32], [21.1, 0, -0.32], 0.03, 'wire'),
        ),
        part(
          'shoulders',
          stub([17.6, 0.1, 0.28], [20.2, 0.04, 0.32], 0.06, 'plastic'),
          stub([17.6, 0.1, -0.28], [20.2, 0.04, -0.32], 0.06, 'plastic'),
          inner(stub([-1.2, 0.12, 0], [17.6, 0.1, 0.28], 0.035, 'steel')),
          inner(stub([-1.2, 0.12, 0], [17.6, 0.1, -0.28], 0.035, 'steel')),
        ),
        part(
          'sheath',
          cyl(0.45, 0.45, 0, 17.6, 'steel'),
          cyl(0.45, 0.4, 17.6, 0.5, 'plastic'),
          lathe([[-1.2, 0.66], [-0.2, 0.58], [0, 0.45]], 'steel'),
          ...knurl(-1.2, 0.35, 0.68, 20, 'steel'),
        ),
        part('taps', ...stopcock([-0.6, 0.5, 0], [0, 1, 0.25], [0.5, 0, 0]), ...stopcock([-0.2, -0.5, 0], [0, -1, 0.25], [0.5, 0, 0])),
        part('cablePost', stub([-3.6, 0.4, 0], [-3.6, 1.3, 0], 0.1, 'gold'), stub([-3.6, 1.3, 0], [-3.6, 1.55, 0], 0.18, 'dark')),
        part(
          'element',
          cyl(0.42, 0.42, -6, 4.8, 'steel'),
          ring(0.55, 0.12, [-5.2, -1.45, 0], 'dark', [0, 0, 0]),
          stub([-5.2, -0.4, 0], [-5.2, -0.9, 0], 0.1, 'steel'),
          box([0.4, 1.6, 0.3], [-2, -1.1, 0], 'dark'),
          cyl(0.05, 0.05, -5.1, 3, 'steel').translateY(-0.8),
          helix(-4.9, -2.3, 0.12, 0.12, 0.022, 'wire', -0.8),
        ),
        part('telescope', cyl(0.24, 0.24, -9, 3, 'steel'), cyl(0.255, 0.255, -8.6, 0.35, 'red'), engrave('30°', -8.15, 0.5, 0.25), inner(cyl(0.17, 0.17, -6, 24.4, 'steel')), disc([18.4, 0, 0], 0.14, [1, 0, 0], 'glass')),
        part('lightpost', ...lightPost([-7.8, 0.2, 0], 1.3)),
        part('eyepiece', ...eyepiece(-9)),
      ),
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
};
