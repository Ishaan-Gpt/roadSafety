import * as THREE from 'three';
import TL from '../build/timeline.js';
import { C, F } from './palette.js';
export { THREE, TL };
export const W = 1920,
  H = 1080;
export { C, F };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (u) => 1 - Math.pow(1 - u, 4),
  out3: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  io: (u) => (u < 0.5 ? 8 * u ** 4 : 1 - Math.pow(-2 * u + 2, 4) / 2),
  soft: (u) => u * u * (3 - 2 * u),
  back: (u) => {
    const c = 1.5;
    return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
  },
  ramp: (u) => {
    const a = u ** 3.2,
      b = (1 - u) ** 3.2;
    return a / (a + b);
  },
};
export const S = (t, a, b, e = 'out') => E[e](seg(t, a, b));
export const rnd = (n) => {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const wob = (t, s = 0) =>
  Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.17 + s * 2.3) * 0.3 + Math.sin(t * 3.71 + s * 5.1) * 0.2;
const L = Object.fromEntries(TL.lines.map((l) => [l.k, l]));
export const LN = (k) => L[k];
export const at = (k, word, n = 1) => {
  const w = L[k].w;
  const q = word.toLowerCase();
  for (const x of w) {
    if (x[2].toLowerCase().startsWith(q) && --n == 0) return x[0];
  }
  throw Error(`no word "${word}" (${n} left) in line "${k}"; spoken: ${w.map((x) => x[2]).join(' ')}`);
};
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
// matte paint: the whole world is a painted one, and it renders quickly without a graphics card
export const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const glow = (c, i = 1, o = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: true, ...o });
export const mesh = (g, m, p, r, s) => {
  const o = new THREE.Mesh(g, m);
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = (f) => {
    g.clearRect(0, 0, w, h);
    (f || draw)(g, w, h);
    t.needsUpdate = true;
  };
  Object.assign(t, o);
  return t;
}

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
export function look(cam, p, q, fov = 40, roll = 0) {
  cam.position.copy(p);
  cam.up.set(0, 1, 0);
  cam.lookAt(q);
  cam.rotateZ(roll);
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld(true);
}
export const vm = (a, b, u) => v3(mix(a.x, b.x, u), mix(a.y, b.y, u), mix(a.z, b.z, u));
// camera path through keyed points with one smooth speed curve
export function path(cam, u, P, Q, f0 = 40, f1 = f0, roll = 0) {
  const c1 = new THREE.CatmullRomCurve3(P),
    c2 = new THREE.CatmullRomCurve3(Q);
  look(cam, c1.getPoint(clamp(u)), c2.getPoint(clamp(u)), mix(f0, f1, u), roll);
}
export const kf = (t, K, e = 'io') => {
  if (t <= K[0][0]) return K[0].slice(1);
  for (let i = 1; i < K.length; i++)
    if (t < K[i][0]) {
      const u = E[e](seg(t, K[i - 1][0], K[i][0]));
      return K[i].slice(1).map((v, j) => mix(K[i - 1][j + 1], v, u));
    }
  return K[K.length - 1].slice(1);
};
export function wrap(g, s, w) {
  const o = [];
  let l = '';
  for (const k of s.split(' ')) {
    if (l && g.measureText(l + ' ' + k).width > w) {
      o.push(l);
      l = k;
    } else l = l ? l + ' ' + k : k;
  }
  o.push(l);
  return o;
}
// thousands of copies of one shape: list of { p: position, r: rotation, s: scale, c: colour }
export function inst(geo, m, list) {
  const o = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  o.count = list.length;
  list.forEach((l, i) => {
    e.set(...(l.r || [0, 0, 0]));
    M.compose(v3(...l.p), q.setFromEuler(e), Array.isArray(l.s) ? v3(...l.s) : v3(l.s || 1, l.s || 1, l.s || 1));
    o.setMatrixAt(i, M);
    if (l.c) o.setColorAt(i, new THREE.Color(l.c));
  });
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
// colours between two hex colours, and a small natural variation of one
const c1 = new THREE.Color(),
  c2 = new THREE.Color();
export const cmix = (a, b, u) => '#' + c1.set(a).lerp(c2.set(b), clamp(u)).getHexString();
export const vary = (c, n, d = 0.08) => {
  const h = {};
  c1.set(c).getHSL(h);
  return '#' + c1.setHSL(h.h + (rnd(n) - 0.5) * d * 0.25, clamp(h.s * (1 + (rnd(n + 9) - 0.5) * d * 2)), clamp(h.l * (1 + (rnd(n + 5) - 0.5) * d * 2.4))).getHexString();
};
