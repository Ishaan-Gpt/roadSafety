// Leaves and blossom. A canopy is a few hundred small cards, each a cluster of cut-out leaves painted on a canvas, lit as if it
// were part of one round crown. It costs less to draw than a solid ball and looks like a tree.
import { THREE, rnd, mix, inst, vary } from './lib.js';

// kind: 'leaf' broad leaves, 'bloom' the small curved petals of the palash, 'far' the massed look of a tree a long way off
export function sprig(kind) {
  const c = document.createElement('canvas'), S = kind === 'far' ? 128 : 256;
  c.width = c.height = S;
  const g = c.getContext('2d'), k = S / 256, n = { leaf: 46, bloom: 74, far: 90 }[kind];
  g.scale(k, k);
  for (let i = 0; i < n; i++) {
    const a = rnd(i + 3) * 6.283, r = 104 * Math.sqrt(rnd(i + 41)), x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.92, tone = Math.round(mix(118, 255, rnd(i + 77) * 0.75 + 0.25 * (1 - y / 256)));
    g.save();
    g.translate(x, y);
    g.rotate(kind === 'bloom' ? a + 1.2 * (rnd(i) - 0.5) : rnd(i + 9) * 6.283);
    g.fillStyle = `rgb(${tone},${tone},${tone})`;
    g.beginPath();
    if (kind === 'bloom') {
      // a parrot's beak: thick at the calyx, curving to a point
      const l = 15 + 13 * rnd(i + 5), w = 4.4 + 3 * rnd(i + 6);
      g.moveTo(-l * 0.5, 0);
      g.quadraticCurveTo(0, -w * 1.7, l, -w * 0.5);
      g.quadraticCurveTo(l * 0.1, w * 0.9, -l * 0.5, 0);
    } else if (kind === 'leaf') {
      const l = 19 + 12 * rnd(i + 5), w = l * 0.6;
      g.moveTo(-l, 0);
      g.bezierCurveTo(-l * 0.4, -w, l * 0.7, -w, l, 0);
      g.bezierCurveTo(l * 0.7, w, -l * 0.4, w, -l, 0);
    } else g.ellipse(0, 0, 9 + 10 * rnd(i + 5), 6 + 7 * rnd(i + 6), 0, 0, 7);
    g.fill();
    if (kind === 'leaf') {
      g.strokeStyle = `rgba(60,60,60,.35)`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-20, 0);
      g.lineTo(20, 0);
      g.stroke();
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
// three crossed cards that all answer to the light as one patch of the crown, facing along +z
export const card = () => {
  const gs = [0, 1.05, -1.05].map((a) => new THREE.PlaneGeometry(2, 2).rotateX(a ? 0.35 : 0).rotateY(a)), g = THREE.mergeGeometries(gs), n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1);
  return g;
};
export const THRU = { value: new THREE.Color(0, 0, 0) }; // the sun coming through thin leaves
export function leafy(map, wt, amp = 0) {
  const m = new THREE.MeshLambertMaterial({ color: '#fff', map, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.thru = THRU;
    if (wt) s.uniforms.wt = wt;
    if (amp) s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed+=${amp.toFixed(3)}*vec3(sin(wt*1.6+wp.x*1.7+position.y),sin(wt*2.3+wp.z*2.1),cos(wt*1.9+wp.y*1.9));`);
    s.fragmentShader = 'uniform vec3 thru;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 lf=texture2D(map,vMapUv);diffuseColor.a*=lf.a;diffuseColor.rgb*=.52+.62*lf.r/max(lf.a,.02);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*thru;');
  };
  m.customProgramCacheKey = () => 'leafy' + amp;
  return m;
}
// n cards spread over a round crown at x,y,z with half-sizes rx,ry,rz; every card looks outward from the middle
export function crown(list, [x, y, z], [rx, ry, rz], n, size, colour, seed, spread = 0.2, dark = 0.35) {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, yy = 1 - 1.75 * u, r = Math.sqrt(Math.max(0, 1 - yy * yy)), a = i * 2.39996 + seed, d = 0.72 + 0.34 * rnd(seed * 7 + i), nx = Math.cos(a) * r, nz = Math.sin(a) * r;
    // turn +z to the outward direction, then roll the card about it
    list.push({ p: [x + nx * rx * d, y + yy * ry * d, z + nz * rz * d], s: size * (0.75 + 0.5 * rnd(seed + i * 3)), out: [nx, yy * 0.9 + 0.25, nz], roll: rnd(seed + i * 5) * 6.283, c: vary(colour, seed * 11 + i, spread, 1 - dark * u) });
  }
  return list;
}
const Z = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(), CO = new THREE.Color();
export function cards(geo, m, list, shadow = false) {
  const o = inst(geo, m, [], shadow);
  const q = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
  list.forEach((l, i) => {
    Q.setFromUnitVectors(Z, V.set(...l.out).normalize()).multiply(R.setFromAxisAngle(Z, l.roll));
    q.setMatrixAt(i, M.compose(P.set(...l.p), Q, S.setScalar(l.s)));
    q.setColorAt(i, CO.set(l.c));
  });
  q.castShadow = o.castShadow;
  q.receiveShadow = false;
  q.frustumCulled = false;
  o.dispose();
  return q;
}
// a limb that tapers and bends, for trunks that were not turned on a lathe
export function bough(pts, r0, r1, sides = 9, seed = 1) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(3, pts.length * 3), g = new THREE.TubeGeometry(curve, n, 1, sides, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c);
    const r = mix(r0, r1, i / n) * (1 + 0.35 * Math.max(0, 1 - (i / n) * 9) * (r0 > 0.12 ? 1 : 0));
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j, a = (j % sides) * 1.7 + seed;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r * (1 + 0.1 * Math.sin(a * 2.3 + i * 0.9))).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
