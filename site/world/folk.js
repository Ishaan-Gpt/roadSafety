// The people who go past the stone. Nobody here is anybody real, and nobody is ever shown hurt.
// Each one is drawn from many small shapes, then baked into a single mesh with a bone per shape, so a walker costs two draw calls.
import { THREE, C, PAINT, clamp, mix, mesh, mat, box, cyl, rnd, tex, v3 } from './lib.js';

const sph = new THREE.SphereGeometry(1, 12, 9);
const cap = (r0, r1, h, n = 9) => {
  // a limb: two radii with rounded ends, hanging down from its joint
  const p = [];
  for (let i = 0; i <= 3; i++) p.push(new THREE.Vector2(Math.sin((i / 3) * 1.57) * r0 + 1e-4, Math.cos((i / 3) * 1.57) * r0));
  for (let i = 0; i <= 3; i++) p.push(new THREE.Vector2(Math.cos((i / 3) * 1.57) * r1 + 1e-4, -h - Math.sin((i / 3) * 1.57) * r1));
  return new THREE.LatheGeometry(p.reverse(), n);
};
const LAMB = mat('#fff', { vertexColors: true });
function bake(G) {
  const parts = [], gs = [], col = new THREE.Color();
  G.updateMatrixWorld(true);
  G.traverse((o) => o.isMesh && !o.userData.keep && parts.push(o));
  parts.forEach((o, i) => {
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    col.copy(o.material.color);
    for (let k = 0; k < n; k++) (c.set([col.r, col.g, col.b], k * 3), (si[k * 4] = i), (sw[k * 4] = 1));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    gs.push(g);
    o.visible = false;
  });
  const m = new THREE.SkinnedMesh(THREE.mergeGeometries(gs), LAMB);
  m.bind(new THREE.Skeleton(parts, parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  G.add(m);
  G.traverse((o) => o.userData.keep && (o.castShadow = o.receiveShadow = true));
  return G;
}

const sandal = (c, sd) => {
  const G = new THREE.Group();
  G.add(mesh(box(0.25, 0.022, 0.085), mat(c), [0.045, 0.012, 0]), mesh(box(0.02, 0.03, 0.08), mat('#2f3531'), [0.075, 0.035, 0]));
  G.scale.z = sd;
  return G;
};
// cloth: 'sari' | 'lungi' | 'trouser'; bag: something carried over the shoulder
export function person({ cloth = 'trouser', c = '#6b6f62', c2 = null, top = '#c9cdbf', shoe = '#3f6c7a', boot = false, bag = false, h = 1 } = {}) {
  const G = new THREE.Group(), hips = new THREE.Group(), sk = mat(C.skin), cl = mat(c);
  G.add(hips);
  hips.position.y = 0.86;
  const legs = [-1, 1].map((sd) => {
    const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(), long = cloth === 'trouser';
    hip.position.z = 0.085 * sd;
    knee.position.y = -0.42;
    foot.position.y = -0.41;
    hip.add(mesh(cap(0.085, 0.062, 0.42), long ? cl : sk), knee);
    knee.add(mesh(long ? cap(0.066, 0.062, 0.34) : cap(0.058, 0.036, 0.38), long ? cl : sk), foot);
    if (boot) foot.add(mesh(cap(0.052, 0.05, 0.05), mat(shoe), [0, 0.09, 0]), mesh(sph, mat(shoe), [0.055, 0.012, 0], null, [0.125, 0.052, 0.052]));
    else {
      const s = sandal(shoe, sd);
      s.position.set(-0.01, -0.044, 0);
      foot.add(mesh(sph, sk, [0.045, 0.004, 0], null, [0.12, 0.034, 0.043]), s);
    }
    hips.add(hip);
    return { hip, knee, foot };
  });
  let skirt = null;
  if (cloth !== 'trouser') {
    const L = cloth === 'sari' ? 0.78 : 0.62, g = new THREE.CylinderGeometry(cloth === 'sari' ? 0.172 : 0.155, cloth === 'sari' ? 0.25 : 0.225, L, 26, 8, true);
    g.translate(0, -L / 2 + 0.04, 0);
    const t = tex(256, 128, (x, w, H) => {
      x.fillStyle = c;
      x.fillRect(0, 0, w, H);
      if (cloth === 'lungi') {
        x.fillStyle = c2 || 'rgba(240,238,222,.55)';
        for (let i = 0; i < 16; i++) x.fillRect(i * 16, 0, 2.5, H);
        for (let i = 0; i < 9; i++) x.fillRect(0, i * 15, w, 2);
      } else {
        x.fillStyle = c2 || C.brick;
        x.fillRect(0, H - 20, w, 20);
        x.fillStyle = C.yellow;
        x.fillRect(0, H - 25, w, 3);
      }
      for (let i = 0; i < 26; i++) {
        x.fillStyle = i % 2 ? 'rgba(30,26,20,.13)' : 'rgba(255,255,240,.1)';
        x.fillRect(rnd(i) * w, 0, 2 + 6 * rnd(i + 3), H);
      }
    });
    skirt = mesh(g, mat('#fff', { map: t, side: THREE.DoubleSide }));
    skirt.userData = { keep: true, p: Float32Array.from(g.attributes.position.array), L };
    hips.add(skirt);
  }
  const up = new THREE.Group();
  hips.add(up);
  up.add(mesh(cap(0.15, 0.125, 0.42, 14), mat(top), [0, 0.46, 0], null, [0.78, 1, 1.12]), mesh(cap(0.045, 0.045, 0.1), sk, [0, 0.67, 0]), mesh(sph, sk, [0.012, 0.762, 0], null, [0.092, 0.118, 0.082]), mesh(sph, mat('#2a2722'), [-0.02, 0.802, 0], null, [0.1, 0.1, 0.092]));
  if (cloth === 'sari') up.add(
    // the end of the cloth goes round the body, over the left shoulder and hangs down the back
    mesh(cap(0.176, 0.168, 0.2, 16), mat(c), [0, 0.2, 0], null, [0.84, 1, 1.06]),
    mesh(new THREE.CapsuleGeometry(0.075, 0.42, 4, 12), mat(c), [-0.085, 0.3, 0.02], [0.52, 0, 0.05], [0.72, 1, 1.5]),
    mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 12), mat(c), [0.085, 0.32, 0.02], [0.5, 0, -0.05], [0.6, 1, 1.4]),
    mesh(box(0.02, 0.62, 0.2), mat(c2 || c), [-0.17, 0.12, -0.1], [0.03, 0, -0.06]),
    mesh(sph, mat('#2a2722'), [-0.105, 0.747, 0], null, [0.052, 0.052, 0.052]));
  if (bag) up.add(mesh(box(0.1, 0.26, 0.24), mat('#7b6a4d'), [-0.15, 0.2, 0.02]));
  const arms = [-1, 1].map((sd) => {
    const a = new THREE.Group(), e = new THREE.Group();
    a.position.set(0, 0.47, 0.185 * sd);
    e.position.y = -0.27;
    a.add(mesh(cap(0.05, 0.042, 0.26), mat(top)), e);
    e.add(mesh(cap(0.038, 0.028, 0.25), sk), mesh(sph, sk, [0, -0.3, 0], null, [0.024, 0.062, 0.04]));
    up.add(a);
    return { a, e };
  });
  const cloths = (ph, amp) => {
    if (!skirt) return;
    const a = skirt.geometry.attributes.position, { p, L } = skirt.userData, s0 = Math.sin(ph) * amp;
    for (let i = 0; i < a.count; i++) {
      const x = p[i * 3], Y = p[i * 3 + 1], z = p[i * 3 + 2], k = clamp((0.04 - Y) / L), an = Math.atan2(z, x), f = 1 + 0.09 * k * Math.sin(an * 7 + 1);
      a.setXYZ(i, x * f * (1 + 0.4 * k * Math.abs(s0)) + 0.2 * k * s0 * (z > 0 ? -1 : 1) * Math.min(1, Math.abs(z) * 9), Y + 0.02 * k * Math.sin(an * 3 + ph), z * f);
    }
    a.needsUpdate = true;
    skirt.geometry.computeVertexNormals();
  };
  G.arms = arms;
  G.up = up;
  // walk: ph = phase in radians (one full stride = 2 pi), amp 0 stands still
  const step = cloth === 'sari' ? 0.27 : cloth === 'lungi' ? 0.33 : 0.44; // a long cloth shortens the stride
  G.walk = (ph, amp = 1) => {
    legs.forEach((l, i) => {
      const p = ph + i * Math.PI, q = Math.sin(p);
      l.hip.rotation.z = step * q * amp + 0.06 * amp;
      l.knee.rotation.z = -amp * (0.12 + 1.93 * step * Math.max(0, Math.cos(p + 0.25)) ** 1.6);
      l.foot.rotation.z = amp * (0.3 * Math.max(0, q) - 0.34 * Math.max(0, -q) + 0.2 * Math.max(0, Math.cos(p)));
    });
    hips.position.set(0, 0.875 - 0.028 * amp * (1 - Math.cos(2 * ph)) * 0.5, 0);
    up.rotation.z = -0.03;
    arms.forEach((a, i) => {
      a.a.rotation.set(0, 0, -0.35 * Math.sin(ph + i * Math.PI) * amp);
      a.e.rotation.z = 0.22 + 0.1 * amp;
    });
    cloths(ph, amp);
  };
  // crouch: 0 standing, 1 down on the heels, looking at something close to the ground
  G.crouch = (u, reach = 0) => {
    G.walk(0, 0);
    hips.position.set(-0.16 * u, mix(0.875, 0.42, u), 0);
    legs.forEach((l, i) => {
      l.hip.rotation.z = (i ? 1.75 : 1.2) * u;
      l.knee.rotation.z = (i ? -2.0 : -2.15) * u;
      l.foot.rotation.z = (i ? 0.25 : 0.6) * u;
    });
    up.rotation.z = -0.03 - 0.42 * u;
    arms[1].a.rotation.z = 0.5 * u;
    arms[1].e.rotation.z = 0.9 * u;
    arms[0].a.rotation.z = mix(0.5 * u, 1.15, reach);
    arms[0].e.rotation.z = mix(0.9 * u, 0.35, reach);
  };
  bake(G);
  G.scale.setScalar(h);
  G.walk(0, 0);
  return G;
}

const tube = (a, b, r, m) => {
  const d = v3(...b).sub(v3(...a)), o = mesh(cyl(r, r, d.length(), 7), m);
  o.position.copy(v3(...a).addScaledVector(d, 0.5));
  o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
  return o;
};
const wheel = (R, r, m, spokes = 14) => {
  const G = new THREE.Group();
  G.add(mesh(new THREE.TorusGeometry(R, r, 6, 28), m));
  for (let i = 0; i < spokes / 2; i++) G.add(mesh(cyl(0.004, 0.004, 2 * R, 3), mat('#c7c9bd'), [0, 0, 0], [0, 0, (i * 2 * Math.PI) / spokes]));
  G.add(mesh(cyl(0.03, 0.03, 0.08, 8), mat('#8b8d82'), [0, 0, 0], [Math.PI / 2, 0, 0]));
  return G;
};
// a black roadster with two milk cans. It rides toward +x.
export function bicycle({ c = '#23322c', lungi = '#4e7a6a' } = {}) {
  const G = new THREE.Group(), m = mat(c), w = [-0.56, 0.56].map((x) => {
    const o = wheel(0.335, 0.021, mat('#24231f'));
    o.position.set(x, 0.355, 0);
    G.add(o);
    return o;
  });
  for (const [a, b] of [[[-0.56, 0.355, 0], [-0.08, 0.32, 0]], [[-0.56, 0.355, 0], [-0.17, 0.82, 0]], [[-0.08, 0.32, 0], [-0.2, 0.92, 0]], [[-0.17, 0.82, 0], [0.36, 0.86, 0]], [[-0.08, 0.32, 0], [0.38, 0.74, 0]], [[0.34, 0.98, 0], [0.56, 0.355, 0]], [[0.33, 1.02, -0.26], [0.33, 1.02, 0.26]]]) G.add(tube(a, b, 0.016, m));
  G.add(mesh(box(0.24, 0.06, 0.15), mat('#5b3a2c'), [-0.22, 0.95, 0]), mesh(box(0.42, 0.025, 0.16), m, [-0.6, 0.76, 0]));
  for (const z of [-0.21, 0.21]) G.add(mesh(cyl(0.13, 0.15, 0.42), mat('#b9bdb2'), [-0.62, 0.5, z]), mesh(cyl(0.075, 0.1, 0.1), mat('#a4a89c'), [-0.62, 0.75, z]));
  const sk = mat(C.skin), legs = [1, -1].map((sd) => {
    const th = mesh(cap(0.075, 0.055, 0.4), mat(lungi)), sh = mesh(cap(0.052, 0.034, 0.4), sk), ft = sandal('#7c4a38', sd);
    G.add(th, sh, ft);
    return { th, sh, ft, sd };
  });
  G.add(mesh(cap(0.15, 0.13, 0.42, 14), mat('#d8dacd'), [-0.02, 1.44, 0], [0, 0, -0.38], [0.8, 1, 1.1]), mesh(cap(0.045, 0.045, 0.1), sk, [0.07, 1.62, 0], [0, 0, -0.3]), mesh(sph, sk, [0.12, 1.72, 0], null, [0.092, 0.118, 0.082]), mesh(sph, mat('#2a2722'), [0.09, 1.76, 0], null, [0.1, 0.1, 0.092]), mesh(cap(0.16, 0.15, 0.14), mat(lungi), [-0.2, 1.06, 0]));
  for (const z of [-0.19, 0.19]) G.add(tube([0.02, 1.44, z], [0.2, 1.2, z * 1.25], 0.042, mat('#d8dacd')), tube([0.2, 1.2, z * 1.25], [0.34, 1.04, z * 1.15], 0.03, sk));
  // d: metres travelled
  G.roll = (d) => {
    w.forEach((o) => (o.rotation.z = -d / 0.355));
    const a = -d / 0.95;
    for (const l of legs) {
      const px = -0.08 + 0.16 * Math.cos(a) * l.sd, py = 0.32 + 0.16 * Math.sin(a) * l.sd, H = v3(-0.2, 0.98, 0.1 * l.sd), A = v3(px - 0.03, py + 0.07, 0.11 * l.sd), D = A.clone().sub(H),
        L = Math.min(0.8, D.length()), k = Math.sqrt(Math.max(0, 0.41 * 0.41 - (L / 2) ** 2)), n = v3(-D.y, D.x, 0).normalize(), K = H.clone().addScaledVector(D, 0.5).addScaledVector(n, k);
      for (const [o, p, q] of [[l.th, H, K], [l.sh, K, A]]) {
        o.position.copy(p);
        o.quaternion.setFromUnitVectors(v3(0, -1, 0), q.clone().sub(p).normalize());
      }
      l.ft.position.set(px - 0.05, py + 0.01, 0.11 * l.sd);
    }
  };
  G.roll(0);
  return bake(G);
}
// the painted lorry, toward +x: tail boards lettered by hand
export function lorry() {
  const G = new THREE.Group(), side = tex(1024, 420, (g, w, h) => {
    g.fillStyle = '#a5452e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#4d7a55' : '#d9b43c';
      g.fillRect(20 + i * 168, 60, 144, 300);
      g.fillStyle = '#e7e9dc';
      g.fillRect(34 + i * 168, 78, 116, 264);
      g.fillStyle = i % 2 ? '#a5452e' : '#3f6636';
      g.beginPath();
      for (let k = 0; k < 16; k++) g.lineTo(92 + i * 168 + Math.cos(k * 0.393) * (k % 2 ? 24 : 50), 210 + Math.sin(k * 0.393) * (k % 2 ? 24 : 50));
      g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 2 ? '#e6c440' : '#e9ede4';
      g.fillRect(i * 26, 8, 14, 34);
      g.fillRect(i * 26 + 13, h - 42, 14, 34);
    }
  }), back = tex(512, 420, (g, w, h) => {
    g.fillStyle = '#e6c440';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a5452e';
    g.fillRect(0, 0, w, 70);
    g.fillRect(0, h - 90, w, 90);
    g.textAlign = 'center';
    g.fillStyle = '#e9ede4';
    g.font = `400 56px ${PAINT}`;
    g.fillText('GOODS CARRIER', w / 2, 54);
    g.fillStyle = '#22211d';
    g.font = `400 92px ${PAINT}`;
    g.fillText('HORN', w / 2, 170);
    g.fillText('PLEASE', w / 2, 278);
  });
  const S = mesh(new THREE.PlaneGeometry(5, 1.75), mat('#fff', { map: side }), [-1.1, 2.1, 1.19]), S2 = mesh(S.geometry, S.material, [-1.1, 2.1, -1.19], [0, Math.PI, 0]), B = mesh(new THREE.PlaneGeometry(2.35, 1.75), mat('#fff', { map: back }), [-3.62, 2.1, 0], [0, -Math.PI / 2, 0]);
  for (const o of [S, S2, B]) o.userData.keep = true;
  G.add(S, S2, B, mesh(box(5, 1.75, 2.35), mat('#6e5a44'), [-1.1, 2.1, 0]), mesh(box(1.7, 2.1, 2.3), mat('#d9702e'), [2.4, 1.75, 0]), mesh(box(0.05, 0.8, 1.95), mat('#5b6d66'), [3.27, 2.15, 0]), mesh(box(6.9, 0.25, 1.1), mat('#2c2b26'), [-0.1, 0.95, 0]), mesh(box(0.2, 0.36, 2.3), mat('#e6c440'), [3.35, 0.85, 0]), mesh(box(0.12, 0.2, 2.2), mat('#e9ede4'), [-3.62, 0.85, 0]));
  for (const x of [-2.6, -1.5, 2.4]) for (const z of [-1, 1]) G.add(mesh(cyl(0.5, 0.5, 0.36, 16), mat('#24231f'), [x, 0.5, z], [Math.PI / 2, 0, 0]), mesh(cyl(0.24, 0.24, 0.38, 10), mat('#b04a35'), [x, 0.5, z], [Math.PI / 2, 0, 0]));
  return bake(G);
}
