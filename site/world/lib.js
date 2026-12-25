// Small helpers shared by the live world. A copy of the film kit's library, rewritten for a browser that has to draw 60 of these a second.
import * as THREE from 'three';
export { THREE };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, u) => a + (b - a) * u,
  seg = (t, a, b) => clamp((t - a) / (b - a)),
  soft = (u) => u * u * (3 - 2 * u),
  ss = (t, a, b) => soft(seg(t, a, b)),
  io = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out = (u) => 1 - Math.pow(1 - u, 4);
export const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
// matte paint: the whole world is a painted one, which is also the cheapest thing a small graphics chip can light
export const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const mesh = (g, m, p, r, s) => {
  const o = new THREE.Mesh(g, m);
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  return o;
};
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.redraw = (f) => {
    g.clearRect(0, 0, w, h);
    (f || draw)(g, w, h);
    t.needsUpdate = true;
  };
  return Object.assign(t, o);
}
const c1 = new THREE.Color(),
  c2 = new THREE.Color();
export const cmix = (a, b, u) => '#' + c1.set(a).lerp(c2.set(b), clamp(u)).getHexString();
// a small natural variation of one colour
export const vary = (c, n, d = 0.08, dim = 1) => {
  const h = {};
  c1.set(c).getHSL(h);
  return '#' + c1.setHSL(h.h + (rnd(n) - 0.5) * d * 0.25, clamp(h.s * (1 + (rnd(n + 9) - 0.5) * d * 2)), clamp(h.l * dim * (1 + (rnd(n + 5) - 0.5) * d * 2.4))).getHexString();
};
// thousands of copies of one shape in one draw call: list of { p: position, r: rotation, s: scale, c: colour }
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  EU = new THREE.Euler(),
  P = new THREE.Vector3(),
  SC = new THREE.Vector3(),
  CO = new THREE.Color();
export const place = (p, r, s) => {
  EU.set(...(r || [0, 0, 0]));
  return M.compose(P.set(...p), Q.setFromEuler(EU), Array.isArray(s) ? SC.set(...s) : SC.setScalar(s ?? 1));
};
export function inst(geo, m, list, shadow = false) {
  const o = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
  o.count = list.length;
  list.forEach((l, i) => {
    o.setMatrixAt(i, place(l.p, l.r, l.s));
    if (l.c) o.setColorAt(i, CO.set(l.c));
  });
  o.castShadow = shadow;
  o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
// many different still shapes in one draw call: [geometry, colour, position, rotation, scale]
export function fuse(parts, m = null, shadow = false) {
  const gs = parts.map(([g, c, p = [0, 0, 0], r, s]) => {
    g = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(place(p, r, s));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    CO.set(c);
    for (let i = 0; i < n; i++) a.set([CO.r, CO.g, CO.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  });
  const o = new THREE.Mesh(THREE.mergeGeometries(gs), m || mat('#fff', { vertexColors: true }));
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
}
// The colours come from the place itself: lime wash, tar, the enamel yellow on a highway stone, paddy, brick dust and Bengal
// weather. One rule holds everywhere: amber appears only when Amber Spot has lit something.
export const C = { tar: '#22211d', tarM: '#45433c', lime: '#e9ede4', limeS: '#b9c4b8', yellow: '#e6c440', brick: '#a5452e', brickD: '#6d2c20', kash: '#e6e4da', skin: '#7a4a33', amber: '#ff9a0c', amberL: '#ffc25e' };
export const PAINT = 'Yatra, "Yatra Deva", Anek, sans-serif';
