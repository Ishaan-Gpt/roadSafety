// The real app as an object in the 3D world. Coordinates are screen pixels on a page 1536 px wide; 100 px = 1 m.
import { THREE, C, W, H, clamp, mix, E, v3, look, mesh, mat, kf } from './lib.js';
import { cam, g, proj } from './film.js';
import REC from '../rec/index.js';
const PW = 1536;

function screen(w, h, ph) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  const G = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
  m.color.setScalar(0.96);
  const face = mesh(new THREE.PlaneGeometry(PW / 100, ph / 100), m, [0, 0, 0.13]);
  face.castShadow = false;
  G.add(face);
  const a = PW / 200 + 0.18,
    b = ph / 200 + 0.18,
    q = 0.3,
    s = new THREE.Shape();
  s.moveTo(-a + q, -b);
  s.lineTo(a - q, -b);
  s.quadraticCurveTo(a, -b, a, -b + q);
  s.lineTo(a, b - q);
  s.quadraticCurveTo(a, b, a - q, b);
  s.lineTo(-a + q, b);
  s.quadraticCurveTo(-a, b, -a, b - q);
  s.lineTo(-a, -b + q);
  s.quadraticCurveTo(-a, -b, -a + q, -b);
  const frame = { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 };
  G.add(mesh(new THREE.ExtrudeGeometry(s, frame), mat(C.tar), [0, 0, -0.1]));
  // a page pixel as a point in the world
  const pt = (px, py, z = 0.14) => {
    G.updateMatrixWorld(true);
    return v3((px - PW / 2) / 100, (ph / 2 - py) / 100, z).applyMatrix4(G.matrixWorld);
  };
  return { G, pt, h: ph, x, t };
}

const load = (src) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('missing ' + src));
    i.src = src;
  });
const wait = (p) => ((window.LOADS ??= []).push(p), p);

// a still capture. Only for a result a recording can't show; say so to the owner.
export function panel(src, { h = 730 } = {}) {
  const P = screen(PW, h, h);
  P.ready = wait(load(src).then((i) => (P.x.drawImage(i, 0, 0, PW, h), (P.t.needsUpdate = true))));
  return P;
}

// a real screen recording from rec/<name>. map = [[film time, moment in the recording], ...]: put each click on its spoken word.
// a moment is seconds, or a name marked in the take ('click'), with an optional offset: [at('app', 'press'), 'click', -0.1]
// call P.at(t) in every shot that shows it.
const FR = {};
export function clip(name, keys) {
  const r = REC[name];
  if (!r) throw Error(`no recording "${name}"; have: ${Object.keys(REC).join(', ') || 'none'}`);
  const map = keys.map(([t, m, off = 0]) => {
    const s = typeof m === 'string' ? r.events[m] : m;
    if (s === undefined) throw Error(`recording "${name}" has no moment "${m}"; have: ${Object.keys(r.events).join(', ')}`);
    return [t, s + off];
  });
  map.forEach(([t], i) => {
    if (i && t <= map[i - 1][0]) throw Error(`recording "${name}": film times must rise, ${t} comes after ${map[i - 1][0]}`);
  });
  const P = screen(r.w, r.h, Math.round((PW * r.h) / r.w));
  const I = (FR[name] ??= Array.from({ length: r.n }, () => null));
  if (!I.asked) {
    I.asked = true;
    I.forEach((_, i) => wait(load(`rec/${name}/${String(i + 1).padStart(4, '0')}.jpg`).then((m) => (I[i] = m))));
  }
  let cur = -1;
  P.box = (m, pad = 0) => {
    const b = r.boxes?.[m];
    if (!b) throw Error(`recording "${name}" has no box for "${m}"; mark it with a selector in the take`);
    return [b[0] - pad, b[1] - pad, b[2] + 2 * pad, b[3] + 2 * pad];
  };
  P.at = (T) => {
    let i = 0;
    while (i < map.length - 2 && T > map[i + 1][0]) i++;
    const [a, p] = map[i],
      [b, q] = map[i + 1] ?? [a + 1, p];
    const k = clamp(Math.round((p + (q - p) * clamp((T - a) / (b - a)) - r.t0) * r.fps), 0, r.n - 1);
    if (k !== cur) {
      cur = k;
      P.x.drawImage(I[k], 0, 0, r.w, r.h);
      P.t.needsUpdate = true;
    }
  };
  return P;
}

// camera on a screen. keys: [film time, px, py, visible width in px, yaw, pitch]
export function pcam(P, t, K, fov = 34, e = 'io', roll = 0) {
  const [x, y, w, yaw, pit] = kf(t, K, e);
  const d = w / 100 / (2 * Math.tan((fov * Math.PI) / 360) * (W / H));
  const q = P.pt(x, y);
  const n = v3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit))
    .multiplyScalar(d)
    .applyQuaternion(P.G.getWorldQuaternion(new THREE.Quaternion()));
  look(cam, q.clone().add(n), q, fov, roll);
}

const quad = (P, [x, y, w, h], p = 8) =>
  [
    [x - p, y - p],
    [x + w + p, y - p],
    [x + w + p, y + h + p],
    [x - p, y + h + p],
  ].map((a) => proj(P.pt(...a)));
const trace = (o) => o.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));

// spotlight on [x, y, w, h]: the rest of the screen falls back, a marker sweeps the part being spoken
export function spot(P, r, u, { dim = 0.27, mark = true } = {}) {
  if (u <= 0) return;
  const k = E.out(clamp(u)),
    o = quad(P, [0, 0, PW, P.h], 2),
    q = quad(P, r, 10);
  g.save();
  g.globalAlpha = dim * k;
  g.fillStyle = C.smoke;
  g.beginPath();
  trace(o);
  g.closePath();
  trace(q.slice().reverse());
  g.closePath();
  g.fill('evenodd');
  g.restore();
  if (!mark) return;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.24;
  g.fillStyle = C.amber;
  g.beginPath();
  trace(quad(P, [r[0], r[1], r[2] * k, r[3]], 10));
  g.fill();
  g.restore();
  g.save();
  g.strokeStyle = C.amber;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.globalAlpha = k;
  g.beginPath();
  trace(q);
  g.closePath();
  g.setLineDash([6000 * k, 6000]);
  g.stroke();
  g.restore();
}

// a ring that spreads from a click, over the recorded pointer
export function ripple(P, x, y, u) {
  if (u <= 0 || u >= 1) return;
  const p = proj(P.pt(x, y));
  g.save();
  g.globalAlpha = 1 - u;
  g.strokeStyle = C.amber;
  g.lineWidth = 9;
  g.beginPath();
  g.arc(p.x, p.y, 20 + 120 * E.out(u), 0, 7);
  g.stroke();
  g.restore();
}
