// NH-2 in Bengal, seen from the height of a kilometre stone. The stone stands at 0,0,0 and looks along +x; the road lies on
// the -z side and the fields on the +z side. Everything here is within a few hundred metres of it.
import { THREE, C, clamp, mix, mesh, mat, box, cyl, rnd, tex, v3, inst, fuse, vary, place } from './lib.js';
import { sprig, card, leafy, crown, cards, bough, THRU } from './leaf.js';

const WIND = { value: 0 };
const sway = (m, k) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.wt = WIND;
    s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=position.y*position.y*${k.toFixed(3)}*(sin(wt*1.7+wp.x*.35+wp.z*.2)+.5*sin(wt*3.9+wp.x*1.3+wp.z));`);
  };
  m.customProgramCacheKey = () => 'sway' + k;
  return m;
};
// a tuft: a few bent blades as flat triangles
const blade = (blades) => {
  const p = [], n = [];
  for (let i = 0; i < blades; i++) {
    const a = (i * 6.3) / blades + rnd(i), r = 0.12 + 0.12 * rnd(i + 4), h = 0.7 + 0.3 * rnd(i + 8), w = 0.05, cx = Math.cos(a), cz = Math.sin(a);
    const A = [-cz * w, 0, cx * w], B = [cz * w, 0, -cx * w], M1 = [cx * r * 0.4 - cz * w * 0.7, h * 0.6, cz * r * 0.4 + cx * w * 0.7], M2 = [cx * r * 0.4 + cz * w * 0.7, h * 0.6, cz * r * 0.4 - cx * w * 0.7], T = [cx * r * 1.5, h, cz * r * 1.5];
    p.push(...A, ...B, ...M1, ...B, ...M2, ...M1, ...M1, ...M2, ...T);
    for (let k = 0; k < 9; k++) n.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
};
export const lump = (seed, d, j) => {
  let g = new THREE.IcosahedronGeometry(1, d);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = THREE.mergeVertices(g);
  const p = g.attributes.position, q = v3(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const k = 1 + j * (Math.sin(q.x * 4.1 + seed) * Math.sin(q.y * 3.7 + seed * 2) * Math.sin(q.z * 4.3 + seed * 3) + 0.4 * Math.sin(q.x * 9 + q.y * 7 + seed));
    p.setXYZ(i, q.x * k, q.y * k, q.z * k);
  }
  g.computeVertexNormals();
  return g;
};
// a palmyra leaf: a stiff pleated fan
const fan = () => {
  const p = [], n = 11;
  for (let i = 0; i < n; i++) {
    const a = -1.75 + (3.5 * i) / n, b = -1.75 + (3.5 * (i + 1)) / n, m = (a + b) / 2, r = 0.62, y = i % 2 ? 0.05 : -0.05;
    p.push(0, 0, 0, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, -y, Math.sin(b) * r);
    p.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(m), 0, Math.sin(m), Math.cos(b) * r, -y, Math.sin(b) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
};
const repeat = (t, x, y) => ((t.wrapS = t.wrapT = THREE.RepeatWrapping), t.repeat.set(x, y), t);

// lite: a phone. The same place with fewer of everything. rest(): give the page a breath between two heavy steps
export async function bengal(lite, rest) {
  const s = new THREE.Group(), few = (n) => Math.round(n * (lite ? 0.45 : 1)), D2 = { side: THREE.DoubleSide }, flat = [-Math.PI / 2, 0, 0];

  // laterite shoulder: broken ground with the red of brick dust
  const soil = repeat(tex(lite ? 512 : 1024, lite ? 512 : 1024, (g, w) => {
    const k0 = w / 1024;
    g.fillStyle = '#b8795e';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) {
      const k = rnd(i * 3);
      g.fillStyle = k > 0.66 ? 'rgba(232,180,140,.28)' : k > 0.33 ? 'rgba(130,62,40,.22)' : 'rgba(196,130,92,.35)';
      g.beginPath();
      g.ellipse(rnd(i) * w, rnd(i + 7) * w, (2 + rnd(i + 1) * 16) * k0, (1 + rnd(i + 2) * 6) * k0, rnd(i) * 3, 0, 7);
      g.fill();
    }
  }), 40, 2);
  const sg = new THREE.PlaneGeometry(240, 5.2, 300, 10), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i);
    sp.setZ(i, 0.05 * Math.sin(x * 1.9 + y * 2.3) * Math.sin(x * 0.7 - y) + 0.03 * rnd(i) - (y < -1.4 ? (-1.4 - y) * 0.22 : 0));
  }
  sg.computeVertexNormals();
  const soilM = mat('#fff', { map: soil }), shoulder = mesh(sg, soilM, [-60, -0.03, 0.75], flat);
  shoulder.receiveShadow = true;
  s.add(shoulder);
  await rest();

  // tar: a ragged edge where the road breaks into the shoulder
  const tar = repeat(tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#58564f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = rnd(i) > 0.5 ? 'rgba(150,146,132,.2)' : 'rgba(24,24,20,.24)';
      g.fillRect(rnd(i + 3) * w, rnd(i + 9) * h, 1 + rnd(i + 4) * 4, 1 + rnd(i + 5) * 3);
    }
    for (const y of [0.24, 0.42, 0.62, 0.8]) {
      g.fillStyle = 'rgba(30,29,25,.16)';
      g.fillRect(0, y * h, w, 34);
    }
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = 'rgba(28,27,23,.55)';
      g.lineWidth = 2;
      g.beginPath();
      let x = rnd(i) * w, y = rnd(i + 60) * h;
      for (let k = 0; k < 7; k++) g.lineTo((x += 40 * rnd(i + k)), (y += 34 * (rnd(i * 3 + k) - 0.5)));
      g.stroke();
    }
  }), 24, 1);
  const tarM = mat('#fff', { map: tar }), carriage = (z0, z1, near) => {
    const g = new THREE.PlaneGeometry(240, Math.abs(z1 - z0), 480, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (near ? p.getY(i) < 0 : p.getY(i) > 0) p.setY(i, p.getY(i) + 0.22 * (rnd(Math.floor(i / 2) + z0) - 0.5) + 0.12 * Math.sin(p.getX(i) * 1.1));
    const o = mesh(g, tarM, [-60, 0.03, (z0 + z1) / 2], flat);
    o.receiveShadow = true;
    return o;
  };
  s.add(carriage(-1.55, -9.4, true), carriage(-12, -19.8, false));
  const dash = [];
  for (let x = -178; x < 58; x += 7.5) for (const z of [-5.7, -15.9]) dash.push({ p: [x, 0.045, z], s: [3, 0.01, 0.13] });
  for (const z of [-2.05, -9.05, -12.35, -19.4]) for (let x = -178; x < 58; x += 4) if (rnd(x + z) > 0.07) dash.push({ p: [x, 0.044, z], s: [3.96, 0.01, 0.12 - 0.03 * rnd(x)] });
  s.add(inst(box(1, 1, 1), mat('#d9d8c8'), dash));
  await rest();

  // the median: painted kerbs and dusty oleander
  const kerb = [], ole = [], LUMP0 = lump(4, 0, 0.3), LUMP1 = lump(4, 1, 0.34);
  for (let i = 0; i < 330; i++) for (const z of [-9.5, -11.9]) kerb.push({ p: [i * 0.72 - 178, 0.13, z], s: [0.7, 0.26, 0.18], c: i % 2 ? '#d5d6ca' : '#33322d' });
  for (let i = 0; i < few(230); i++) {
    const q = 0.34 + rnd(i) * 0.4;
    crown(ole, [rnd(i + 11) * 236 - 178, 0.38, -10.7 + rnd(i + 5) - 0.5], [q * 1.0, q * 0.95, q * 0.9], lite ? 5 : 8, q * 0.62, i % 6 ? '#64864a' : '#c25a70', i, 0.14, 0.4);
  }
  s.add(inst(box(1, 1, 1), mat('#fff'), [...kerb, { p: [-60, 0.07, -10.7], s: [240, 0.2, 2.3], c: '#a7694d' }]), cards(card(), leafy(sprig('far')), ole));

  // paddy: thick rows close to the lens and raised bunds behind (the land itself is painted in land.js)
  const bund = [], rows = [];
  for (let k = 0; k < 9; k++) bund.push({ p: [-60, -0.36, 3 + k * k * 0.9 + k * 6], s: [240, 0.24, 0.5] });
  for (let i = 0; i < 60; i++) bund.push({ p: [-172 + i * 6.7 + rnd(i) * 4, -0.36, 3 + rnd(i + 3) * 60], s: [0.45, 0.24, 7 + rnd(i) * 9] });
  s.add(inst(box(1, 1, 1), mat('#9c7350'), bund));
  for (let i = 0; i < 5200; i++) {
    if (lite && i % 5 > 1) continue;
    const d = rnd(i + 1) ** 1.9, x = 6 - d * 70 - rnd(i) * 6 + (rnd(i + 2) - 0.5) * 8, z = (i % 9 ? 3.55 : 3.32) + rnd(i + 3) ** 1.35 * 34 * (0.3 + d);
    if (Math.abs(z - 9.9) < 0.4) continue;
    const q = (0.42 + rnd(i + 4) * 0.2) * (lite ? 1.25 : 1);
    rows.push({ p: [x, -0.42, z], s: [q * (1 + d), q * 1.15, q * (1 + d)], r: [0, rnd(i) * 6, 0], c: vary('#ffffff', i, 0.1) });
  }
  const crop = inst(blade(5), sway(mat('#fff', D2), 0.16), rows);
  s.add(crop);
  await rest();

  // grass around the stone and along the shoulder, pebbles and brick chips
  const gr = [], peb = [];
  for (let i = 0; i < 1500; i++) {
    const near = i < 420;
    if (lite && !near && i % 3) continue;
    const x = near ? (rnd(i) - 0.5) * 7 : 16 - rnd(i) * 90, z = near ? 0.35 + rnd(i + 2) * 2.8 : 0.9 + rnd(i + 2) * 2.4, q = 0.1 + rnd(i + 4) * 0.2;
    if (Math.hypot(x, z) < 0.3) continue;
    gr.push({ p: [x, z > 2.2 ? -0.05 - (z - 2.2) * 0.2 : 0, z], s: [q, q * 1.1, q], r: [0, rnd(i) * 6, 0], c: vary(rnd(i + 9) > 0.35 ? '#87a04c' : '#b7a55c', i, 0.2) });
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 0.9, r = 0.17 + rnd(i) * 0.2;
    gr.push({ p: [Math.cos(a) * r * 0.9 - 0.06, 0, Math.sin(a) * r * 1.5], s: [0.12, 0.08 + 0.07 * rnd(i), 0.12], r: [0, a, 0], c: vary('#8da24e', i, 0.2) });
  }
  const grass = inst(blade(5), sway(mat('#fff', D2), 0.22), gr);
  s.add(grass);
  for (let i = 0; i < few(560); i++) {
    const x = i < 260 ? (rnd(i) - 0.5) * 6 : 14 - rnd(i) * 60, z = -1.5 + rnd(i + 3) * 2.9;
    if (x > 1.1 && x < 4.5 && z > -0.4) continue; // nothing lies right under the lens
    peb.push({ p: [x, 0, z], s: 0.01 + 0.028 * rnd(i + 5) ** 2, r: [rnd(i) * 3, rnd(i) * 5, 0], c: vary(rnd(i + 1) > 0.6 ? '#9a5a45' : '#8d8373', i, 0.2) });
  }
  s.add(inst(new THREE.DodecahedronGeometry(1, 0), mat('#fff'), peb));

  // kash: the tall white grass of the weeks before Durga Puja
  const kp = [], kg = [];
  for (let i = 0; i < few(260); i++) {
    const x = 1.4 - rnd(i) ** 1.3 * 46, z = 2.3 + rnd(i + 6) * 1.6 + (i % 4 ? 0 : 6), h = 0.75 + rnd(i + 1) * 0.6;
    kg.push({ p: [x, -0.1, z], s: [0.2, h, 0.2], r: [0, i, 0], c: vary('#9cab5a', i, 0.15) });
    for (let k = 0; k < 4; k++) kp.push({ p: [x + 0.05 * k + (rnd(i + k) - 0.5) * 0.3, h - 0.02 + 0.09 * k * (1 - 0.1 * k), z + (rnd(i * 3 + k) - 0.5) * 0.3 * (k ? 0.4 : 1)], s: [0.028, 0.15, 0.028], r: [0.2 * (rnd(i) - 0.5), 0, -0.3 - 0.16 * k], c: vary(C.kash, i, 0.05) });
  }
  const kash = [inst(blade(4), mat('#fff', D2), kg), inst(LUMP0, mat('#fff', { emissive: '#8d8d82' }), kp)];
  s.add(...kash);
  await rest();

  // palmyras, the skyline of rural Bengal
  const tr = [], lv = [];
  [[-15, 8.6, 9], [-19, 10.4, 11], [-27, 7.5, 10], [-34, 13, 12], [-46, 9, 11], [-52, 24, 13], [-70, 12, 12], [-24, 27, 12], [-38, 40, 13], [-88, 30, 13], [-60, -26, 12], [-41, -24, 10], [-84, -25, 13], [-104, 10, 12], [-30, -27, 11], [-120, -27, 12]].forEach(([x, z, h], i) => {
    const lean = (rnd(i) - 0.5) * 0.9;
    for (let k = 0; k < 5; k++) {
      const u = k / 5;
      tr.push({ p: [x + lean * u * u, h * (u + 0.1) - 0.3, z], s: [0.24 - 0.09 * u, h / 4.8, 0.24 - 0.09 * u], r: [0, 0, -lean * 0.12 * u], c: vary('#6b5a49', i * 9 + k, 0.12) });
    }
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4, e = 1.25 - 2.15 * (k / 26) ** 0.85, r = 0.5;
      lv.push({ p: [x + lean + Math.cos(a) * Math.cos(e) * r, h + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r], s: 1.3 + 0.4 * rnd(k + i), r: [0.25 * (rnd(k) - 0.5), -a, e * 0.95], c: vary(k > 20 ? '#8a7f4c' : '#56753c', i * 40 + k, 0.2) });
    }
  });
  s.add(inst(cyl(1, 1.12, 1, 12), mat('#fff'), tr), inst(fan(), mat('#fff', D2), lv));

  // round trees and the hazy band behind them
  const cr = [], st = [], band = [], CARD = card(), farM = leafy(sprig('far'));
  for (let i = 0; i < 46; i++) {
    const far = i > 15, x = far ? -170 + rnd(i) * 220 : -110 + rnd(i) * 90, sd = rnd(i + 70) > 0.42 ? 1 : -1, z = sd > 0 ? 34 + rnd(i + 9) * 60 : -27 - rnd(i + 9) * 40, h = 5 + rnd(i + 3) * 5;
    st.push({ p: [x, h * 0.2, z], s: [0.22, h * 0.5, 0.22] });
    for (let k = 0; k < 4; k++) crown(cr, [x + (rnd(i * 5 + k) - 0.5) * h * 0.55, h * (0.52 + 0.3 * rnd(i + k * 3)), z + (rnd(i + k * 7) - 0.5) * h * 0.5], [h * 0.26, h * 0.2, h * 0.26], lite ? 9 : 15, h * 0.12, i % 4 ? '#628a44' : '#7d9348', i * 5 + k, 0.16, 0.45);
  }
  for (let i = 0; i < 170; i++) crown(band, [-230 + rnd(i) * 330, 1.6 + rnd(i + 1) * 2, i % 2 ? 105 + rnd(i + 60) ** 1.6 * 150 : -84 - rnd(i + 60) ** 1.6 * 130], [7 + rnd(i + 2) * 6, 3.8 + rnd(i + 4) * 4, 5], lite ? 7 : 13, 3.1, '#6d8f56', i, 0.12, 0.4);
  s.add(cards(CARD, farM, cr), cards(CARD, farM, band), inst(cyl(1, 1.3, 1, 8), mat('#6a5546'), st));
  await rest();

  // the palash by the stone: bare in winter, red for a few weeks in March
  const br = [], bl = [], lv2 = [], pt = [], TX = -4.8, TZ = 3.0, bark = (n) => vary('#75604f', n, 0.16), PX0 = lite ? 0.55 : 1;
  br.push([bough([[TX - 0.04, -0.5, TZ], [TX + 0.16, 0.9, TZ + 0.06], [TX - 0.14, 2.2, TZ - 0.1], [TX + 0.1, 3.4, TZ + 0.1]], 0.21, 0.09, 12, 2), bark(1)]);
  for (let i = 0; i < 16; i++) {
    const h = 1.65 + (i / 16) * 1.75, a = i * 2.4, L = 1.1 + rnd(i) * 1.5, A = [TX, h, TZ], B = [TX + Math.cos(a) * L, h + 0.5 + rnd(i + 4) * 0.9, TZ + Math.sin(a) * L], D = [B[0] + Math.cos(a + 0.7) * 0.8, B[1] + 0.55, B[2] + Math.sin(a + 0.7) * 0.8], E = [B[0] + Math.cos(a - 0.9) * 0.6, B[1] + 0.35, B[2] + Math.sin(a - 0.9) * 0.6], mid = [mix(A[0], B[0], 0.5), mix(A[1], B[1], 0.5) - 0.12, mix(A[2], B[2], 0.5)];
    br.push([bough([A, mid, B, D], 0.075, 0.016, 7, i), bark(i + 3)], [bough([[mix(mid[0], B[0], 0.7), mix(mid[1], B[1], 0.7), mix(mid[2], B[2], 0.7)], B.map((v, j) => mix(v, E[j], 0.4)), E], 0.035, 0.012, 5, i + 9), bark(i + 20)]);
    // flowers sit in bunches along the bare twigs, thickest at the ends
    for (let k = 0; k < 44 * PX0; k++) {
      const u = 0.32 + 0.75 * Math.sqrt(rnd(i * 60 + k)), q = [D, E, B][k % 3], from = k % 3 === 2 ? A : B, at = from.map((v, j) => mix(v, q[j], k % 3 === 2 ? u : u * 1.05) + (rnd(k * 3 + i + j * 17) - 0.5) * 0.3), out = [at[0] - TX, at[1] - 2.7, at[2] - TZ];
      bl.push({ p: at, s: 0.1 + 0.09 * rnd(k + i * 7), out, roll: rnd(k + i) * 6, c: vary(rnd(k + i * 3) > 0.28 ? '#d8431b' : '#f07a2a', i * 13 + k, 0.12), o: rnd(i * 31 + k * 7) });
    }
    for (let k = 0; k < 30 * PX0; k++) {
      const u = 0.25 + 0.85 * rnd(i * 50 + k), q = k % 2 ? D : E, at = B.map((v, j) => mix(mix(A[j], v, 0.55), q[j], u) + (rnd(k * 5 + i + j * 13) - 0.5) * 0.62);
      lv2.push({ p: at, s: 0.24 + 0.16 * rnd(k + i * 9), out: [at[0] - TX, at[1] - 2.5, at[2] - TZ], roll: rnd(k + i * 2) * 6, c: vary(k % 5 ? '#6f9440' : '#93a84c', i * 17 + k, 0.14), o: rnd(i * 19 + k * 5) });
    }
  }
  for (const l of [bl, lv2]) l.sort((p, q) => p.o - q.o); // a random order, so the tree thins out evenly when it sheds
  for (let i = 0; i < 420 * PX0; i++) pt.push({ p: [-0.6 - rnd(i) * 7 + (i % 5 ? 0 : 2.6), 0.035, 0.1 + rnd(i + 2) * 3.4 - (i % 5 ? 0 : 1)], s: [0.026, 0.006, 0.011], r: [0, i, 0], c: vary('#d2491f', i, 0.2) });
  const wood = fuse(br, mat('#fff', { vertexColors: true }), true);
  s.add(wood);
  const leaf = cards(CARD, leafy(sprig('leaf'), WIND, 0.012), lv2, true), bloom = cards(CARD, leafy(sprig('bloom'), WIND, 0.01), bl, true), petals = inst(LUMP0, mat('#fff'), pt);
  s.add(leaf, bloom, petals);

  // brick kilns, whose dust reddens everything, huts under thatch, and the poles
  const still = [];
  for (const [x, z, h] of [[-92, 58, 26], [-122, 74, 30], [-150, -64, 28]]) still.push([cyl(0.9, 1.7, h, 12), '#a9543b', [x, h / 2 - 1, z]], [cyl(1.02, 1.02, 1.1, 12), '#e2dfd0', [x, h - 3, z]], [box(18, 2.4, 9), '#b4694c', [x + 7, 0.6, z + 3]]);
  const lamps = [], thatch = new THREE.CylinderGeometry(0.4, 3.7, 1.9, 4, 1).rotateY(Math.PI / 4);
  for (const [x, z, r] of [[-33, 19, 0.3], [-39, 23.5, -0.35], [-58, 17, 0.1]]) {
    const at = (a, b, c) => [x + a * Math.cos(r) + c * Math.sin(r), b - 0.2, z - a * Math.sin(r) + c * Math.cos(r)];
    still.push([box(5.2, 2.3, 3.6), '#c79a74', at(0, 0.8, 0), [0, r, 0]], [thatch, '#a68b58', at(0, 2.8, 0), [0, r, 0], [1.25, 1, 0.92]], [box(0.9, 1.6, 0.1), '#4a3b30', at(0.4, 0.5, -1.82), [0, r, 0]]);
    lamps.push({ p: at(2.62, 0.95, 0.2), s: [0.06, 0.6, 0.7], r: [0, r, 0] });
  }
  const wire = [];
  for (let i = 0; i < 7; i++) {
    const x = 9 - i * 24;
    still.push([box(0.1, 7.4, 0.1), '#8b8a7f', [x, 3.2, 4.7]], [box(0.08, 0.1, 1.5), '#8b8a7f', [x, 6.5, 4.7]]);
    if (i < 6) for (const dz of [-0.65, 0, 0.65]) for (let k = 0; k < 8; k++) {
      const f = (u) => 6.62 - 0.75 * 4 * u * (1 - u), u = k / 8, v = (k + 1) / 8;
      wire.push(x - 24 * u, f(u), 4.7 + dz, x - 24 * v, f(v), 4.7 + dz);
    }
  }
  const glowers = inst(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#e8b36a' }), lamps), wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  s.add(fuse(still), glowers, new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#4c4a42' })));
  const smoke = inst(LUMP1, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.5 }), Array.from({ length: 26 }, () => ({ p: [0, 0, 0] })));
  s.add(smoke);
  await rest();

  // rain falls as thin streaks; the vertex shader does the falling
  const rg = new THREE.BufferGeometry(), rp = [], ru = [];
  for (let i = 0; i < few(2200); i++) for (const k of [0, 1]) (rp.push((rnd(i) - 0.62) * 34, 0, (rnd(i + 5000) - 0.5) * 24), ru.push(rnd(i + 900), k));
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute('q', new THREE.Float32BufferAttribute(ru, 2));
  const rm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 }, eye: { value: new THREE.Vector3() }, c: { value: new THREE.Color('#c9d6cb') } },
    vertexShader: 'attribute vec2 q;uniform float t;uniform vec3 eye;varying float k;void main(){float y=mod(q.x*9.-t*(8.5+q.x*3.),9.);vec3 p=position;p.xz+=eye.xz;p.y=y+q.y*.42;p.x+=(y+q.y*.42)*.1;k=q.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float a;uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c,a*(.12+.45*k));}',
  }), rain = new THREE.LineSegments(rg, rm), NS = few(140), splash = inst(new THREE.RingGeometry(0.6, 1, 10), new THREE.MeshBasicMaterial({ color: '#dfe8dd', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), Array.from({ length: NS }, () => ({ p: [0, 0, 0], s: 0.001 })));
  rain.frustumCulled = false;
  s.add(rain, splash);

  const white = new THREE.Color('#fff'), wetT = new THREE.Color('#6f7a72'), wetS = new THREE.Color('#8f7d70'), strawG = new THREE.Color('#e7cf95');
  // everything here that answers to the weather. k: the sky's numbers, t: seconds
  s.set = (k, t, eye) => {
    rm.uniforms.eye.value.copy(eye);
    THRU.value.copy(k.sun).multiplyScalar(0.085 * k.si * (eye.y > 60 ? 0.25 : 1));
    WIND.value = t * (1 + 0.6 * k.rain);
    crop.material.color.copy(k.crop);
    crop.scale.y = Math.max(0.05, k.cropH);
    crop.position.y = -0.42 + 0.42 * crop.scale.y;
    grass.material.color.copy(white).lerp(strawG, 0.55 * k.straw);
    bloom.visible = petals.visible = k.palash > 0.03;
    bloom.count = Math.round(bl.length * clamp(k.palash));
    petals.count = Math.round(pt.length * clamp(k.palash));
    const green = clamp(1 - k.palash) * clamp(1 - k.straw * 1.1);
    leaf.visible = green > 0.02;
    leaf.count = Math.round(lv2.length * green);
    for (const o of kash) {
      o.visible = k.kash > 0.03;
      o.scale.y = clamp(k.kash);
    }
    tarM.color.copy(white).lerp(wetT, k.wet);
    soilM.color.copy(white).lerp(wetS, k.wet);
    glowers.visible = k.night > 0.3;
    rain.visible = splash.visible = k.rain > 0.02;
    rm.uniforms.t.value = t;
    rm.uniforms.a.value = k.rain;
    if (k.rain > 0.02) {
      for (let i = 0; i < NS; i++) {
        const c0 = t * 2.6 + rnd(i), n = Math.floor(c0), a = c0 - n;
        splash.setMatrixAt(i, place([(rnd(i * 7 + n) - 0.65) * 16, 0.05, -1.6 - rnd(i * 3 + n * 5) * 7], flat, 0.015 + 0.09 * a));
      }
      splash.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < 26; i++) {
      const c0 = i < 13 ? [-92, 25, 58] : [-122, 29, 74], a = (((i % 13) + t * 0.35) % 13) / 13, z = (0.7 + 4.5 * a) * clamp((1 - a) * 5);
      smoke.setMatrixAt(i, place([c0[0] + 24 * a, c0[1] + 9 * a ** 0.8, c0[2] - 7 * a], null, [z, z * 0.8, z]));
    }
    smoke.instanceMatrix.needsUpdate = true;
    smoke.material.color.copy(k.bot).lerp(k.cs, 0.55);
  };
  return s;
}
