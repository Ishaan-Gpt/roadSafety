// People, as a stone sees them: from the waist down, or as a shadow, or as a lamp. Nobody here is anybody real.
import { THREE, C, F, clamp, mix, mesh, mat, glow, box, cyl, rnd, tex, v3, inst } from '../engine/lib.js';
import { halo } from './stone.js';

const sph = new THREE.SphereGeometry(1, 16, 12);
const cap = (r0, r1, h, n = 12) => {
  // a limb: two radii with rounded ends, hanging down from its joint
  const p = [];
  for (let i = 0; i <= 5; i++) p.push(new THREE.Vector2(Math.sin((i / 5) * 1.57) * r0 + 1e-4, Math.cos((i / 5) * 1.57) * r0));
  for (let i = 0; i <= 5; i++) p.push(new THREE.Vector2(Math.cos((i / 5) * 1.57) * r1 + 1e-4, -h - Math.sin((i / 5) * 1.57) * r1));
  return new THREE.LatheGeometry(p.reverse(), n);
};
const SOLE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.07, -0.028);
  s.quadraticCurveTo(-0.105, 0, -0.07, 0.03);
  s.quadraticCurveTo(0.03, 0.03, 0.11, 0.05);
  s.quadraticCurveTo(0.2, 0.03, 0.18, -0.012);
  s.quadraticCurveTo(0.14, -0.05, 0.05, -0.036);
  s.lineTo(-0.07, -0.028);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  return g;
})();
// one rubber sandal, toe along +x, standing on y = 0
export function sandal(c = '#3f6c7a', strap = '#2c3d3a', flip = 1) {
  const G = new THREE.Group();
  G.add(mesh(SOLE, mat('#e4dfcf'), [0, 0.004, 0]), mesh(SOLE, mat(c), [0, 0.018, 0]));
  const V = (a, b, h) => {
    const k = new THREE.QuadraticBezierCurve3(v3(...a), v3((a[0] + b[0]) / 2 + 0.01, h, (a[2] + b[2]) / 2), v3(...b));
    return mesh(new THREE.TubeGeometry(k, 10, 0.0075, 6), mat(strap));
  };
  G.add(V([0.135, 0.03, 0.004], [0.02, 0.03, 0.036], 0.1), V([0.135, 0.03, 0.004], [0.02, 0.03, -0.034], 0.1));
  G.scale.z = flip;
  return G;
}

// cloth: 'sari' | 'lungi' | 'trouser' | 'shorts'; feet: 'sandal' | 'boot' | 'shoe'
export function person({ cloth = 'trouser', c = '#6b6f62', c2 = null, top = '#c9cdbf', skin = C.skin, feet = 'sandal', shoe = '#3f6c7a', h = 1 } = {}) {
  const G = new THREE.Group(),
    hips = new THREE.Group(),
    sk = mat(skin),
    cl = mat(c, { side: THREE.DoubleSide });
  G.add(hips);
  hips.position.y = 0.86;
  const legs = [-1, 1].map((sd) => {
    const hip = new THREE.Group(),
      knee = new THREE.Group(),
      foot = new THREE.Group();
    hip.position.z = 0.085 * sd;
    knee.position.y = -0.42;
    foot.position.y = -0.41;
    const long = cloth === 'trouser';
    hip.add(mesh(cap(0.085, 0.062, 0.42), long || cloth === 'shorts' ? cl : sk), knee);
    knee.add(mesh(long ? cap(0.066, 0.062, 0.34) : cap(0.058, 0.036, 0.38), long ? cl : sk), foot);
    if (feet === 'boot') {
      foot.add(mesh(cap(0.052, 0.05, 0.05), mat(shoe), [0, 0.09, 0]), mesh(sph, mat(shoe), [0.055, 0.012, 0], null, [0.125, 0.052, 0.052]), mesh(box(0.25, 0.03, 0.096), mat('#2b2a25'), [0.05, -0.028, 0]));
    } else {
      foot.add(mesh(sph, sk, [0.045, 0.004, 0], null, [0.12, 0.034, 0.043]), mesh(sph, sk, [-0.03, 0.01, 0], null, [0.045, 0.045, 0.036]));
      const s = feet === 'shoe' ? mesh(sph, mat(shoe), [0.045, 0.0, 0], null, [0.13, 0.044, 0.05]) : sandal(shoe, '#2f3531', sd);
      if (feet !== 'shoe') s.position.set(-0.01, -0.044, 0);
      foot.add(s);
    }
    hips.add(hip);
    return { hip, knee, foot };
  });
  let skirt = null;
  if (cloth === 'sari' || cloth === 'lungi') {
    const L = cloth === 'sari' ? 0.76 : 0.6;
    const g = new THREE.CylinderGeometry(0.15, 0.21, L, 28, 10, true);
    g.translate(0, -L / 2 + 0.04, 0);
    const t = tex(512, 256, (x, w, h) => {
      x.fillStyle = c;
      x.fillRect(0, 0, w, h);
      if (cloth === 'lungi') {
        x.fillStyle = c2 || 'rgba(240,238,222,.55)';
        for (let i = 0; i < 16; i++) x.fillRect(i * 32, 0, 5, h);
        for (let i = 0; i < 9; i++) x.fillRect(0, i * 30, w, 4);
      } else {
        x.fillStyle = c2 || C.brick;
        x.fillRect(0, h - 40, w, 40);
        x.fillStyle = C.yellow;
        x.fillRect(0, h - 50, w, 5);
      }
      for (let i = 0; i < 26; i++) {
        x.fillStyle = i % 2 ? 'rgba(30,26,20,.13)' : 'rgba(255,255,240,.1)';
        x.fillRect(rnd(i) * w, 0, 5 + 12 * rnd(i + 3), h);
      }
    });
    skirt = mesh(g, mat('#fff', { map: t, side: THREE.DoubleSide }));
    skirt.userData = { p: Float32Array.from(g.attributes.position.array), L };
    hips.add(skirt);
  }
  // the rest of the person is only ever a shadow or a shape far off
  const up = new THREE.Group();
  hips.add(up);
  up.add(mesh(cap(0.15, 0.13, 0.42), mat(top), [0, 0.46, 0], null, [0.8, 1, 1.15]), mesh(cap(0.05, 0.05, 0.08), sk, [0, 0.66, 0]), mesh(sph, sk, [0.01, 0.77, 0], null, [0.1, 0.125, 0.09]), mesh(sph, mat('#2a2722'), [-0.02, 0.81, 0], null, [0.105, 0.105, 0.1]));
  const arms = [-1, 1].map((sd) => {
    const a = new THREE.Group(),
      e = new THREE.Group(),
      hand = new THREE.Group();
    a.position.set(0, 0.5, 0.2 * sd);
    e.position.y = -0.28;
    hand.position.y = -0.27;
    a.add(mesh(cap(0.05, 0.042, 0.28), mat(top)), e);
    e.add(mesh(cap(0.04, 0.03, 0.25), sk), hand);
    hand.add(mesh(sph, sk, [0, -0.035, 0], null, [0.022, 0.05, 0.042]));
    for (let i = 0; i < 4; i++) hand.add(mesh(cap(0.0105, 0.009, 0.062, 8), sk, [0.002, -0.075, (i - 1.5) * 0.021], [0, 0, -0.12]));
    hand.add(mesh(cap(0.012, 0.01, 0.045, 8), sk, [0, -0.03, -0.045 * sd], [0.7 * sd, 0, 0]));
    up.add(a);
    return { a, e, hand };
  });
  const cloths = (ph, amp) => {
    if (!skirt) return;
    const a = skirt.geometry.attributes.position,
      { p, L } = skirt.userData,
      s0 = Math.sin(ph) * amp;
    for (let i = 0; i < a.count; i++) {
      const x = p[i * 3],
        y = p[i * 3 + 1],
        z = p[i * 3 + 2],
        k = clamp((0.04 - y) / L),
        an = Math.atan2(z, x);
      const f = 1 + 0.09 * k * Math.sin(an * 7 + 1);
      a.setXYZ(i, x * f * (1 + 0.5 * k * Math.abs(s0)) + 0.24 * k * s0 * (z > 0 ? 1 : -1) * Math.min(1, Math.abs(z) * 9), y + 0.02 * k * Math.sin(an * 3 + ph), z * f);
    }
    a.needsUpdate = true;
    skirt.geometry.computeVertexNormals();
  };
  G.up = up;
  G.arms = arms;
  // walk: ph = phase in radians (one full stride = 2 pi), amp 0 stands still
  G.walk = (ph, amp = 1) => {
    legs.forEach((l, i) => {
      const p = ph + i * Math.PI,
        q = Math.sin(p);
      l.hip.rotation.z = 0.44 * q * amp + 0.06 * amp;
      l.knee.rotation.z = -amp * (0.12 + 0.85 * Math.max(0, Math.cos(p + 0.25)) ** 1.6);
      l.foot.rotation.z = amp * (0.3 * Math.max(0, q) - 0.34 * Math.max(0, -q) + 0.2 * Math.max(0, Math.cos(p)));
    });
    hips.position.y = 0.875 - 0.028 * amp * (1 - Math.cos(2 * ph)) * 0.5;
    hips.position.x = 0;
    up.rotation.z = -0.03;
    arms.forEach((a, i) => {
      a.a.rotation.set(0, 0, -0.35 * Math.sin(ph + i * Math.PI) * amp);
      a.e.rotation.z = 0.25;
      a.hand.rotation.set(0, 0, 0);
    });
    cloths(ph, amp);
    G.rotation.x = 0;
  };
  // crouch: 0 standing, 1 down on the heels
  G.crouch = (u) => {
    G.walk(0, 0);
    hips.position.y = mix(0.875, 0.42, u);
    hips.position.x = -0.16 * u;
    legs.forEach((l, i) => {
      l.hip.rotation.z = (i ? 1.75 : 1.2) * u;
      l.knee.rotation.z = (i ? -2.0 : -2.15) * u;
      l.foot.rotation.z = (i ? 0.25 : 0.6) * u;
    });
    up.rotation.z = -0.03 - 0.5 * u;
  };
  G.scale.setScalar(h);
  G.walk(0, 0);
  return G;
}

const tube = (a, b, r, m) => {
  const d = v3(...b).sub(v3(...a)),
    o = mesh(cyl(r, r, d.length(), 8), m);
  o.position.copy(v3(...a).addScaledVector(d, 0.5));
  o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
  return o;
};
const wheel = (R, r, m, spokes = 14) => {
  const G = new THREE.Group();
  G.add(mesh(new THREE.TorusGeometry(R, r, 8, 36), m));
  if (spokes) for (let i = 0; i < spokes / 2; i++) G.add(mesh(cyl(0.0035, 0.0035, 2 * R, 4), mat('#c7c9bd'), [0, 0, 0], [0, 0, (i * 2 * Math.PI) / spokes]));
  G.add(mesh(cyl(0.03, 0.03, 0.08, 10), mat('#8b8d82'), [0, 0, 0], [Math.PI / 2, 0, 0]));
  return G;
};
// the bicycle that carries everything: a black roadster with two milk cans. It rides toward +x.
export function bicycle({ c = '#23322c', lungi = '#4e7a6a' } = {}) {
  const G = new THREE.Group(),
    m = mat(c),
    w = [-0.56, 0.56].map((x) => {
      const o = wheel(0.335, 0.021, mat('#24231f'));
      o.position.set(x, 0.355, 0);
      G.add(o);
      return o;
    });
  for (const [a, b] of [[[-0.56, 0.355, 0], [-0.08, 0.32, 0]], [[-0.56, 0.355, 0], [-0.17, 0.82, 0]], [[-0.08, 0.32, 0], [-0.2, 0.92, 0]], [[-0.17, 0.82, 0], [0.36, 0.86, 0]], [[-0.08, 0.32, 0], [0.38, 0.74, 0]], [[0.34, 0.98, 0], [0.56, 0.355, 0]], [[0.33, 1.02, -0.26], [0.33, 1.02, 0.26]]]) G.add(tube(a, b, 0.016, m));
  G.add(mesh(box(0.24, 0.06, 0.15), mat('#5b3a2c'), [-0.22, 0.95, 0]), mesh(box(0.42, 0.025, 0.16), m, [-0.6, 0.76, 0]));
  for (const z of [-0.21, 0.21]) G.add(mesh(cyl(0.13, 0.15, 0.42, 20), mat('#b9bdb2'), [-0.62, 0.5, z]), mesh(cyl(0.075, 0.1, 0.1, 18), mat('#a4a89c'), [-0.62, 0.75, z]), mesh(cyl(0.085, 0.085, 0.03, 18), mat('#8e9286'), [-0.62, 0.81, z]));
  const crank = new THREE.Group();
  crank.position.set(-0.08, 0.32, 0);
  crank.add(tube([0, 0, 0.07], [0.16, 0, 0.07], 0.01, m), tube([0, 0, -0.07], [-0.16, 0, -0.07], 0.01, m), mesh(new THREE.TorusGeometry(0.085, 0.01, 6, 24), m, [0, 0, 0.05]));
  G.add(crank);
  const sk = mat(C.skin),
    legs = [1, -1].map((sd) => {
      const th = mesh(cap(0.075, 0.055, 0.4), mat(lungi)),
        sh = mesh(cap(0.052, 0.034, 0.4), sk),
        ft = sandal('#7c4a38', '#2f3531', sd);
      G.add(th, sh, ft);
      return { th, sh, ft, sd };
    });
  G.add(mesh(cap(0.15, 0.14, 0.42), mat('#d8dacd'), [-0.1, 1.42, 0], [0, 0, -0.3]), mesh(sph, sk, [0.13, 1.68, 0], null, [0.1, 0.12, 0.09]), mesh(cap(0.16, 0.15, 0.14), mat(lungi), [-0.2, 1.06, 0]));
  for (const z of [-0.2, 0.2]) G.add(tube([0, 1.42, z * 0.9], [0.33, 1.04, z * 1.1], 0.032, sk));
  // d: metres travelled
  G.roll = (d) => {
    w.forEach((o) => (o.rotation.z = -d / 0.355));
    const a = -d / 0.95;
    crank.rotation.z = a;
    for (const l of legs) {
      const px = -0.08 + 0.16 * Math.cos(a) * l.sd,
        py = 0.32 + 0.16 * Math.sin(a) * l.sd,
        H = v3(-0.2, 0.98, 0.1 * l.sd),
        A = v3(px - 0.03, py + 0.07, 0.11 * l.sd),
        D = A.clone().sub(H),
        L = Math.min(0.8, D.length()),
        k = Math.sqrt(Math.max(0, 0.41 * 0.41 - (L / 2) ** 2)),
        n = v3(-D.y, D.x, 0).normalize(),
        K = H.clone().addScaledVector(D, 0.5).addScaledVector(n, k);
      for (const [o, p, q] of [[l.th, H, K], [l.sh, K, A]]) {
        o.position.copy(p);
        o.quaternion.setFromUnitVectors(v3(0, -1, 0), q.clone().sub(p).normalize());
      }
      l.ft.position.set(px - 0.05, py + 0.01, 0.11 * l.sd);
    }
  };
  G.roll(0);
  return G;
}
// a commuter motorcycle and its rider, toward +x
export function motorbike({ c = C.brick, shirt = '#c8cdbf', helmet = '#d9ded2', pillion = false } = {}) {
  const G = new THREE.Group(),
    k = mat('#2a2924'),
    m = mat(c),
    w = [-0.63, 0.63].map((x) => {
      const o = wheel(0.27, 0.045, k, 12);
      o.position.set(x, 0.315, 0);
      G.add(o);
      return o;
    });
  G.add(
    mesh(box(0.34, 0.26, 0.2), mat('#8a8c82'), [0.02, 0.42, 0]),
    mesh(sph, m, [0.13, 0.8, 0], [0, 0, 0.12], [0.27, 0.125, 0.115]),
    mesh(box(0.72, 0.09, 0.22), k, [-0.38, 0.8, 0], [0, 0, 0.04]),
    mesh(sph, m, [-0.5, 0.68, 0], null, [0.3, 0.1, 0.11]),
    tube([0.35, 0.92, 0.07], [0.63, 0.315, 0.07], 0.022, mat('#a9ab9f')),
    tube([0.35, 0.92, -0.07], [0.63, 0.315, -0.07], 0.022, mat('#a9ab9f')),
    tube([0.33, 1.0, -0.33], [0.33, 1.0, 0.33], 0.014, k),
    tube([0.02, 0.27, -0.13], [-0.85, 0.34, -0.15], 0.04, mat('#9fa196')),
    mesh(box(0.3, 0.02, 0.12), m, [0.66, 0.6, 0], [0, 0, -0.15]),
    mesh(box(0.05, 0.1, 0.16), mat(C.brick), [-0.86, 0.72, 0]),
  );
  const lamp = mesh(cyl(0.085, 0.07, 0.09, 18), glow('#fff3cf', 1), [0.47, 0.88, 0], [0, 0, -Math.PI / 2]);
  G.add(lamp);
  const sk = mat(C.skin),
    rider = (x, s, he) => {
      for (const z of [-1, 1]) {
        G.add(tube([x - 0.05, 0.94, 0.09 * z], [x + 0.32, 0.8, 0.17 * z], 0.07, mat('#4b5148')), tube([x + 0.32, 0.8, 0.17 * z], [x + 0.17, 0.42, 0.17 * z], 0.05, mat('#4b5148')), mesh(sph, k, [x + 0.22, 0.36, 0.17 * z], null, [0.12, 0.045, 0.05]));
        G.add(tube([x + 0.05, 1.36, 0.19 * z], [x + 0.42, 1.03, 0.27 * z], 0.04, mat(s)));
      }
      G.add(mesh(cap(0.16, 0.14, 0.4), mat(s), [x + 0.02, 1.38, 0], [0, 0, -0.16], [0.85, 1, 1.15]), mesh(sph, he ? mat(he) : sk, [x + 0.1, 1.68, 0], null, [0.14, 0.15, 0.13]));
    };
  rider(-0.2, shirt, helmet);
  if (pillion) rider(-0.55, '#9b4a55', '#5d6f5a');
  G.lamp = lamp;
  G.roll = (d) => w.forEach((o) => (o.rotation.z = -d / 0.315));
  return G;
}
// the painted lorry: tail boards lettered by hand, toward +x
export function lorry() {
  const G = new THREE.Group(),
    side = tex(1024, 420, (g, w, h) => {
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
    }),
    back = tex(512, 420, (g, w, h) => {
      g.fillStyle = '#e6c440';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#a5452e';
      g.fillRect(0, 0, w, 70);
      g.fillRect(0, h - 90, w, 90);
      g.textAlign = 'center';
      g.fillStyle = '#e9ede4';
      g.font = `400 56px ${F.s}`;
      g.fillText('GOODS CARRIER', w / 2, 54);
      g.fillStyle = '#22211d';
      g.font = `400 92px ${F.s}`;
      g.fillText('HORN', w / 2, 170);
      g.fillText('PLEASE', w / 2, 278);
    });
  const s = mat('#fff', { map: side }),
    b = mat('#fff', { map: back }),
    o = mat('#8d3a28');
  G.add(mesh(box(5, 1.75, 2.35), [o, b, mat('#6e5a44'), o, s, s], [-1.1, 2.1, 0]), mesh(box(1.7, 2.1, 2.3), mat('#d9702e'), [2.4, 1.75, 0]), mesh(box(0.05, 0.8, 1.95), mat('#5b6d66'), [3.27, 2.15, 0]), mesh(box(6.9, 0.25, 1.1), mat('#2c2b26'), [-0.1, 0.95, 0]), mesh(box(0.2, 0.36, 2.3), mat('#e6c440'), [3.35, 0.85, 0]), mesh(box(0.12, 0.2, 2.2), mat('#e9ede4'), [-3.62, 0.85, 0]));
  const w = [];
  for (const x of [-2.6, -1.5, 2.4]) for (const z of [-1, 1]) (w.push(mesh(cyl(0.5, 0.5, 0.36, 20), mat('#24231f'), [x, 0.5, z], [Math.PI / 2, 0, 0])), w.push(mesh(cyl(0.24, 0.24, 0.38, 12), mat('#b04a35'), [x, 0.5, z], [Math.PI / 2, 0, 0])));
  G.add(...w);
  return G;
}
// a headlamp and its shine on a wet road
const beamTex = tex(256, 512, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, 'rgba(255,255,255,.95)');
  l.addColorStop(0.25, 'rgba(255,255,255,.4)');
  l.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  const k = g.createLinearGradient(0, 0, w, 0);
  k.addColorStop(0, 'rgba(0,0,0,0)');
  k.addColorStop(0.5, 'rgba(0,0,0,1)');
  k.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = k;
  g.fillRect(0, 0, w, h);
});
export function headlamp(c = '#fff0c4') {
  const G = new THREE.Group(),
    core = halo(c, 1.6, 2.4),
    wide = halo(c, 7, 0.55),
    sheen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: beamTex, color: new THREE.Color(c).multiplyScalar(1.1), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })),
    L = new THREE.PointLight(c, 0, 26, 1.5);
  sheen.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  sheen.renderOrder = 3;
  G.add(core, wide, L, sheen);
  // p: the lamp; toCam: a point the shine stretches toward; k: how bright
  G.set = (p, k, len = 9) => {
    G.position.set(p.x, p.y, p.z);
    G.visible = k > 0.004;
    for (const o of [core, wide]) o.material.opacity = k;
    L.intensity = 26 * k;
    sheen.position.set(len / 2, 0.06 - p.y, 0);
    sheen.scale.set(1.5, len, 1);
    sheen.material.opacity = 0.75 * k;
  };
  return G;
}
