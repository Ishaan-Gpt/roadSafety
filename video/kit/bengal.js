// NH-2 in Bengal, seen from the height of a kilometre stone. One place whose hour, season and weather are numbers, so a year
// can pass around the stone in a few seconds. The stone stands at 0,0,0 and looks along +x; the road lies on the -z side.
import { THREE, C, F, E, clamp, mix, mesh, mat, glow, box, cyl, rnd, tex, v3, inst, vary, cmix } from '../engine/lib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { halo } from './stone.js';

// ---- weather and light. az: where the sun stands (0 = down the road behind the stone, positive = field side), el: its height
const day = {
  az: 0.9, el: 0.8, sun: '#fff0cf', si: 2.7, hs: '#dfe9dc', hg: '#b08a68', hi: 1.55, top: '#9dbaa8', mid: '#cfdcc9', bot: '#e6e6d6',
  cloud: 0.35, cc: '#f3f3ea', cs: '#c3cdbf', fog: '#dde2d2', fn: 26, ff: 190, crop: '#86ad48', cropH: 1, water: 0, straw: 0, palash: 0, kash: 0, wet: 0, rain: 0, night: 0, disc: 0.6, dc: '#fff6dc', road: 1,
};
export const SKY = {
  march: { ...day, palash: 1 },
  april: { ...day, el: 1.15, az: 0.5, crop: '#94b04a', top: '#a9bba4', sun: '#fff6df', palash: 0.35 },
  dusk: { ...day, az: 0.32, el: 0.13, sun: '#ff9a62', si: 2.3, hs: '#c9a99a', hg: '#7d5a48', hi: 1.15, top: '#7f9a8d', mid: '#d9a58c', bot: '#efc2a0', cc: '#f0b79c', cs: '#a9766a', fog: '#dcae95', disc: 1, dc: '#ffd9b0', cloud: 0.5 },
  storm: { ...day, si: 0.7, hs: '#93a79a', hg: '#6e6250', hi: 1.35, top: '#4c5f56', mid: '#75887b', bot: '#a9b5a2', cloud: 0.95, cc: '#6f8276', cs: '#43544c', fog: '#8f9d8f', fn: 14, ff: 120, water: 0.8, crop: '#6f9d46', cropH: 0.55, wet: 1, rain: 1, disc: 0 },
  rainNight: { ...day, az: -0.6, el: 0.7, sun: '#9fc0ac', si: 0.55, hs: '#6f9080', hg: '#3a4038', hi: 0.95, top: '#101b17', mid: '#1d2f28', bot: '#33493e', cloud: 0.9, cc: '#2b3f36', cs: '#15221d', fog: '#263a32', fn: 8, ff: 85, water: 0.8, crop: '#5e8a45', cropH: 0.55, wet: 1, rain: 1, night: 1, disc: 0 },
  kash: { ...day, az: 1.1, el: 0.55, top: '#94b8ac', cloud: 0.62, cc: '#fbfbf5', crop: '#a9b24a', cropH: 1.15, kash: 1 },
  mist: { ...day, az: 0.4, el: 0.28, sun: '#f6e6c6', si: 1.1, hs: '#dbe0d8', hg: '#a89a86', hi: 1.5, top: '#c6cfc6', mid: '#d8ddd3', bot: '#e2e4da', cloud: 0.1, fog: '#dbe0d6', fn: 3, ff: 42, crop: '#c2a95c', cropH: 0.35, straw: 1, disc: 0.35 },
  moon: { ...day, az: 1.25, el: 0.75, sun: '#cfe3d2', si: 1.5, hs: '#7f9f8f', hg: '#3d4238', hi: 0.85, top: '#0e1815', mid: '#1c2d27', bot: '#34483d', cloud: 0.25, cc: '#3a4d43', cs: '#1c2a24', fog: '#24352d', fn: 12, ff: 120, crop: '#6f9a4a', palash: 1, night: 1, disc: 0.8, dc: '#eef3e4' },
  may: { ...day, az: 0.62, el: 0.2, sun: '#ffd9a6', si: 1.9, hs: '#d9d8c6', hg: '#a3785c', hi: 1.3, top: '#a4b3a0', mid: '#dccdb0', bot: '#ecd8b8', fog: '#e0cfae', fn: 16, ff: 130, crop: '#c9ae62', cropH: 0.3, straw: 1, cloud: 0.4, cc: '#efe0c4', cs: '#c0ae92', disc: 0.9, dc: '#ffe9c0' },
};
const NUM = Object.keys(day).filter((k) => typeof day[k] === 'number');
export const blend = (a, b, u) => {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const o = {};
  for (const k in day) o[k] = NUM.includes(k) ? mix(a[k], b[k], u) : cmix(a[k], b[k], u);
  return o;
};

// ---- sky: a gradient, painted clouds and a disc
const cloudTex = tex(1024, 512, (g, w, h) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {
    const x = rnd(i) * w,
      y = h * (0.3 + 0.62 * rnd(i + 500)),
      n = 7 + Math.floor(rnd(i + 3) * 9),
      s = 0.35 + (h - y) / h;
    for (let k = 0; k < n; k++) {
      const r = (10 + 30 * rnd(i * 31 + k)) * s,
        X = x + (k - n / 2) * 22 * s,
        Y = y - 13 * s * Math.sin((k / n) * 3.1) * (0.6 + rnd(k + i));
      for (const dx of [-w, 0, w]) {
        const l = g.createRadialGradient(X + dx, Y, 0, X + dx, Y, r);
        l.addColorStop(0, `rgba(255,255,255,${0.2 + 0.25 * rnd(i + k * 3)})`);
        l.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = l;
        g.fillRect(X + dx - r, Y - r, 2 * r, 2 * r);
      }
    }
  }
});
cloudTex.colorSpace = THREE.NoColorSpace;
cloudTex.wrapS = THREE.RepeatWrapping;
function dome() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, cc: { value: new THREE.Color() }, cs: { value: new THREE.Color() }, dc: { value: new THREE.Color() },
      cloud: { value: 0 }, disc: { value: 0 }, night: { value: 0 }, sd: { value: v3(0, 1, 0) }, drift: { value: 0 }, map: { value: cloudTex },
    },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 top,mid,bot,cc,cs,dc,sd;uniform float cloud,disc,night,drift;uniform sampler2D map;
float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 q=normalize(p);float y=max(q.y,0.);vec3 c=mix(bot,mid,smoothstep(0.,.17,y));c=mix(c,top,smoothstep(.12,.7,y));
float a=max(0.,dot(q,sd));c+=dc*disc*(1.-.55*night)*(.16*pow(a,14.)+.3*pow(a,160.));
if(night>.3&&y>.04){vec2 g=vec2(atan(q.z,q.x)*60.,y*90.),f=fract(g)-.5;float s=h(floor(g));c+=vec3(.75,.8,.7)*step(.93,s)*smoothstep(.16,.0,length(f))*(night-.3)*(1.-cloud);}
c=mix(c,dc,disc*smoothstep(.99925,.9996,a));
vec2 w=vec2(atan(q.z,q.x)/6.2832+.5+drift,clamp(y*1.45+.02,0.,1.));float k=texture2D(map,w).r,k2=texture2D(map,w+vec2(.004,.035)).r;
float e=smoothstep(.95-cloud,1.25-cloud,k+.22);c=mix(c,mix(cs,cc,smoothstep(-.12,.3,k-k2+.12)),e*.92);gl_FragColor=vec4(c,1.);}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), m);
  s.frustumCulled = false;
  s.renderOrder = -10;
  return s;
}

// ---- plants
const WIND = { value: 0 };
const sway = (m, k = 0.12) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.wt = WIND;
    s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=position.y*position.y*${k.toFixed(3)}*(sin(wt*1.7+wp.x*.35+wp.z*.2)+.5*sin(wt*3.9+wp.x*1.3+wp.z));`);
  };
  return m;
};
const blade = (() => {
  // a tuft: five bent blades as flat triangles
  const p = [],
    n = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + rnd(i),
      r = 0.12 + 0.12 * rnd(i + 4),
      h = 0.7 + 0.3 * rnd(i + 8),
      w = 0.05,
      cx = Math.cos(a),
      cz = Math.sin(a);
    const A = [-cz * w, 0, cx * w],
      B = [cz * w, 0, -cx * w],
      M1 = [cx * r * 0.4 - cz * w * 0.7, h * 0.6, cz * r * 0.4 + cx * w * 0.7],
      M2 = [cx * r * 0.4 + cz * w * 0.7, h * 0.6, cz * r * 0.4 - cx * w * 0.7],
      T = [cx * r * 1.5, h, cz * r * 1.5];
    p.push(...A, ...B, ...M1, ...B, ...M2, ...M1, ...M1, ...M2, ...T);
    for (let k = 0; k < 9; k++) n.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
})();
const lump = (seed, d = 2, j = 0.28) => {
  let g = new THREE.IcosahedronGeometry(1, d);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.attributes.position,
    q = v3(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const k = 1 + j * (Math.sin(q.x * 4.1 + seed) * Math.sin(q.y * 3.7 + seed * 2) * Math.sin(q.z * 4.3 + seed * 3) + 0.4 * Math.sin(q.x * 9 + q.y * 7 + seed));
    p.setXYZ(i, q.x * k, q.y * k, q.z * k);
  }
  g.computeVertexNormals();
  return g;
};
const LUMP = lump(1, 3, 0.42),
  LUMP1 = lump(4, 1, 0.34);
// a palmyra leaf: a stiff pleated fan
const fan = (() => {
  const p = [],
    n = 13;
  for (let i = 0; i < n; i++) {
    const a = -1.75 + (3.5 * i) / n,
      b = -1.75 + (3.5 * (i + 1)) / n,
      m = (a + b) / 2,
      r = 0.62,
      y = i % 2 ? 0.05 : -0.05;
    p.push(0, 0, 0, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, -y, Math.sin(b) * r);
    p.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(m), 0, Math.sin(m), Math.cos(b) * r, -y, Math.sin(b) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
})();

const plaster = (seed, base = C.lime) =>
  tex(1024, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 3 ? 'rgba(255,255,255,.13)' : 'rgba(120,135,118,.12)';
      g.fillRect(rnd(i + seed) * w - 100, rnd(i + seed + 1) * h, 60 + rnd(i + 5) * 330, 3 + rnd(i + seed + 2) * 15);
    }
    for (let i = 0; i < 60; i++) {
      const x = rnd(i + seed + 40) * w,
        l = g.createLinearGradient(0, 0, 0, 60 + 200 * rnd(i));
      l.addColorStop(0, 'rgba(70,74,58,.32)');
      l.addColorStop(1, 'rgba(70,74,58,0)');
      g.fillStyle = l;
      g.fillRect(x, 0, 3 + rnd(i) * 14, h);
    }
    const l = g.createLinearGradient(0, h * 0.74, 0, h);
    l.addColorStop(0, 'rgba(160,82,54,0)');
    l.addColorStop(1, 'rgba(150,74,48,.75)');
    g.fillStyle = l;
    g.fillRect(0, h * 0.74, w, h);
  });

export function bengal() {
  const s = new THREE.Scene(),
    W = (s.userData = { crops: [], palash: [], kash: [], glowers: [] });
  s.fog = new THREE.Fog('#fff', 20, 200);
  const sky = dome();
  s.add(sky);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1),
    sun = new THREE.DirectionalLight('#fff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -7;
  c.right = c.top = 7;
  c.near = 1;
  c.far = 70;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  s.add(hemi, sun, sun.target);

  // laterite shoulder: broken ground with the red of brick dust
  const soil = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#b8795e';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) {
      const k = rnd(i * 3);
      g.fillStyle = k > 0.66 ? 'rgba(232,180,140,.28)' : k > 0.33 ? 'rgba(130,62,40,.22)' : 'rgba(196,130,92,.35)';
      g.beginPath();
      g.ellipse(rnd(i) * w, rnd(i + 7) * w, 2 + rnd(i + 1) * 16, 1 + rnd(i + 2) * 6, rnd(i) * 3, 0, 7);
      g.fill();
    }
  });
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
  soil.repeat.set(40, 2);
  const sg = new THREE.PlaneGeometry(240, 5.2, 600, 14),
    sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i),
      y = sp.getY(i);
    sp.setZ(i, 0.05 * Math.sin(x * 1.9 + y * 2.3) * Math.sin(x * 0.7 - y) + 0.03 * rnd(i) - (y < -1.4 ? (-1.4 - y) * 0.22 : 0));
  }
  sg.computeVertexNormals();
  const soilM = mat('#ffffff', { map: soil }),
    shoulder = mesh(sg, soilM, [-60, -0.03, 0.75], [-Math.PI / 2, 0, 0]);
  shoulder.castShadow = false;
  s.add(shoulder);

  // tar: a ragged edge where the road breaks into the shoulder
  const tar = tex(1024, 512, (g, w, h) => {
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
      let x = rnd(i) * w,
        y = rnd(i + 60) * h;
      for (let k = 0; k < 7; k++) g.lineTo((x += 40 * rnd(i + k)), (y += 34 * (rnd(i * 3 + k) - 0.5)));
      g.stroke();
    }
  });
  tar.wrapS = tar.wrapT = THREE.RepeatWrapping;
  tar.repeat.set(24, 1);
  const tarM = mat('#ffffff', { map: tar });
  const carriage = (z0, z1, near) => {
    const g = new THREE.PlaneGeometry(240, Math.abs(z1 - z0), 800, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (near ? p.getY(i) < 0 : p.getY(i) > 0) p.setY(i, p.getY(i) + 0.22 * (rnd(Math.floor(i / 2) + z0) - 0.5) + 0.12 * Math.sin(p.getX(i) * 1.1));
    const o = mesh(g, tarM, [-60, 0.03, (z0 + z1) / 2], [-Math.PI / 2, 0, 0]);
    o.castShadow = false;
    return o;
  };
  s.add(carriage(-1.55, -9.4, true), carriage(-12, -19.8, false));
  const dash = [];
  for (let x = -178; x < 58; x += 7.5) for (const z of [-5.7, -15.9]) dash.push({ p: [x, 0.045, z], s: [3, 0.01, 0.13] });
  for (const z of [-2.05, -9.05, -12.35, -19.4]) for (let x = -178; x < 58; x += 4) if (rnd(x + z) > 0.07) dash.push({ p: [x, 0.044, z], s: [3.96, 0.01, 0.12 - 0.03 * rnd(x)] });
  const lines = inst(box(1, 1, 1), mat('#d9d8c8'), dash);
  lines.castShadow = false;
  s.add(lines);
  // the median: painted kerbs and dusty oleander
  const kerb = [],
    ole = [];
  for (let i = 0; i < 330; i++) for (const z of [-9.5, -11.9]) kerb.push({ p: [i * 0.72 - 178, 0.13, z], s: [0.7, 0.26, 0.18], c: i % 2 ? '#d5d6ca' : '#33322d' });
  for (let i = 0; i < 230; i++) {
    const x = rnd(i + 11) * 236 - 178,
      q = 0.34 + rnd(i) * 0.4;
    ole.push({ p: [x, 0.35, -10.7 + rnd(i + 5) - 0.5], s: [q * 1.1, q * 1.25, q], r: [0, rnd(i) * 6, 0], c: vary(i % 7 ? '#5d7d48' : '#b9566a', i, 0.14) });
  }
  s.add(mesh(box(240, 0.2, 2.3), mat('#a7694d'), [-60, 0.07, -10.7]), inst(box(1, 1, 1), mat('#fff'), kerb), inst(LUMP1, mat('#fff'), ole));

  // far verge and tree line
  const verge = mesh(new THREE.PlaneGeometry(500, 160), mat('#8fa45c'), [-60, -0.16, -99.9], [-Math.PI / 2, 0, 0]);
  verge.castShadow = false;
  s.add(verge);
  W.crops.push([verge.material, 0.5]);

  // paddy: flat plots with raised bunds, thick rows close to the lens
  const under = mesh(new THREE.PlaneGeometry(500, 220), mat('#8a9a50'), [-60, -0.42, 112.6], [-Math.PI / 2, 0, 0]);
  under.castShadow = false;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(500, 220), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(-60, -0.4, 112.6);
  s.add(under, water);
  W.crops.push([under.material, 0.75]);
  W.water = water;
  const bund = [];
  for (let k = 0; k < 9; k++) bund.push({ p: [-60, -0.36, 3 + k * k * 0.9 + k * 6], s: [240, 0.24, 0.5] });
  for (let i = 0; i < 60; i++) bund.push({ p: [-172 + i * 6.7 + rnd(i) * 4, -0.36, 3 + rnd(i + 3) * 60], s: [0.45, 0.24, 7 + rnd(i) * 9] });
  s.add(inst(box(1, 1, 1), mat('#9c7350'), bund));
  const rows = [];
  for (let i = 0; i < 5200; i++) {
    const d = rnd(i + 1) ** 1.9,
      x = 6 - d * 70 - rnd(i) * 6 + (rnd(i + 2) - 0.5) * 8,
      z = 3.6 + rnd(i + 3) ** 1.35 * 34 * (0.3 + d);
    if (Math.abs(z - 9.9) < 0.4) continue;
    const q = 0.42 + rnd(i + 4) * 0.2;
    rows.push({ p: [x, -0.42, z], s: [q * (1 + d), q * 1.15, q * (1 + d)], r: [0, rnd(i) * 6, 0], c: vary('#ffffff', i, 0.1) });
  }
  const crop = inst(blade, sway(mat('#fff', { side: THREE.DoubleSide }), 0.16), rows);
  crop.castShadow = false;
  s.add(crop);
  W.crop = crop;
  // grass around the stone and along the shoulder
  const gr = [];
  for (let i = 0; i < 1500; i++) {
    const near = i < 420,
      x = near ? (rnd(i) - 0.5) * 7 : 16 - rnd(i) * 90,
      side = rnd(i + 2);
    const z = near ? 0.35 + side * 2.8 : 0.9 + side * 2.4;
    if (Math.hypot(x, z) < 0.3) continue;
    const q = 0.1 + rnd(i + 4) * 0.2;
    gr.push({ p: [x, z > 2.2 ? -0.05 - (z - 2.2) * 0.2 : 0, z], s: [q, q * 1.1, q], r: [0, rnd(i) * 6, 0], c: vary(rnd(i + 9) > 0.35 ? '#87a04c' : '#b7a55c', i, 0.2) });
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 0.9,
      r = 0.17 + rnd(i) * 0.2;
    gr.push({ p: [Math.cos(a) * r * 0.9 - 0.04, 0, Math.sin(a) * r * 1.5], s: [0.13, 0.12 + 0.1 * rnd(i), 0.13], r: [0, a, 0], c: vary('#8da24e', i, 0.2) });
  }
  const grass = inst(blade, sway(mat('#fff', { side: THREE.DoubleSide }), 0.22), gr);
  s.add(grass);
  // pebbles and brick chips
  const peb = [];
  for (let i = 0; i < 500; i++) {
    const x = i < 240 ? (rnd(i) - 0.5) * 6 : 14 - rnd(i) * 60;
    peb.push({ p: [x, 0.0, -1.5 + rnd(i + 3) * 2.9], s: 0.012 + 0.035 * rnd(i + 5) ** 2, r: [rnd(i) * 3, rnd(i) * 5, 0], c: vary(rnd(i + 1) > 0.5 ? C.brick : '#8d8373', i, 0.2) });
  }
  s.add(inst(new THREE.DodecahedronGeometry(1, 0), mat('#fff'), peb));
  // kash: the tall white grass of the weeks before Durga Puja
  const kp = [],
    kg = [];
  for (let i = 0; i < 260; i++) {
    const x = 1.4 - rnd(i) ** 1.3 * 46,
      z = 2.3 + rnd(i + 6) * 1.6 + (i % 4 ? 0 : 6);
    const h = 0.75 + rnd(i + 1) * 0.6;
    kg.push({ p: [x, -0.1, z], s: [0.2, h, 0.2], r: [0, i, 0], c: vary('#9cab5a', i, 0.15) });
    for (let k = 0; k < 4; k++) kp.push({ p: [x + 0.05 * k + (rnd(i + k) - 0.5) * 0.3, h - 0.02 + 0.09 * k * (1 - 0.1 * k), z + (rnd(i * 3 + k) - 0.5) * 0.3 * (k ? 0.4 : 1)], s: [0.028, 0.15, 0.028], r: [0.2 * (rnd(i) - 0.5), 0, -0.3 - 0.16 * k], c: vary(C.kash, i, 0.05) });
  }
  W.kash.push(inst(blade, mat('#fff', { side: THREE.DoubleSide }), kg), inst(LUMP1, mat('#fff', { emissive: '#8d8d82' }), kp));
  s.add(...W.kash);

  // palmyras, the skyline of rural Bengal
  const tr = [],
    lv = [];
  const PALMS = [[-15, 8.6, 9], [-19, 10.4, 11], [-27, 7.5, 10], [-34, 13, 12], [-46, 9, 11], [-52, 24, 13], [-70, 12, 12], [-24, 27, 12], [-38, 40, 13], [-88, 30, 13], [-60, -26, 12], [-41, -24, 10], [-84, -25, 13], [-104, 10, 12], [-30, -27, 11], [-120, -27, 12]];
  PALMS.forEach(([x, z, h], i) => {
    const lean = (rnd(i) - 0.5) * 0.9;
    for (let k = 0; k < 7; k++) {
      const u = k / 7;
      tr.push({ p: [x + lean * u * u, h * (u + 1 / 14) - 0.3, z], s: [0.24 - 0.09 * u, h / 6.8, 0.24 - 0.09 * u], r: [0, 0, -lean * 0.12 * u], c: vary('#6b5a49', i * 9 + k, 0.12) });
    }
    for (let k = 0; k < 30; k++) {
      const a = k * 2.4,
        e = 1.25 - 2.15 * (k / 30) ** 0.85,
        r = 0.5;
      lv.push({
        p: [x + lean + Math.cos(a) * Math.cos(e) * r, h + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r],
        s: 1.25 + 0.4 * rnd(k + i),
        r: [0.25 * (rnd(k) - 0.5), -a, e * 0.95],
        c: vary(k > 23 ? '#8a7f4c' : '#56753c', i * 40 + k, 0.2),
      });
    }
  });
  s.add(inst(cyl(1, 1.12, 1, 9), mat('#fff'), tr), inst(fan, mat('#fff', { side: THREE.DoubleSide }), lv));

  // round trees and the hazy band behind them
  const cr = [],
    st = [];
  for (let i = 0; i < 46; i++) {
    const far = i > 15,
      x = far ? -170 + rnd(i) * 220 : -110 + rnd(i) * 90,
      sd = rnd(i + 70) > 0.42 ? 1 : -1;
    const z = sd > 0 ? 34 + rnd(i + 9) * 60 : -27 - rnd(i + 9) * 40,
      h = 5 + rnd(i + 3) * 5;
    st.push({ p: [x, h * 0.2, z], s: [0.22, h * 0.5, 0.22] });
    for (let k = 0; k < 5; k++) cr.push({ p: [x + (rnd(i * 5 + k) - 0.5) * h * 0.55, h * (0.5 + 0.35 * rnd(i + k * 3)), z + (rnd(i + k * 7) - 0.5) * h * 0.5], s: h * (0.18 + 0.12 * rnd(i * 2 + k)), r: [k, i, 0], c: vary('#5b7f43', i * 5 + k, 0.2) });
  }
  for (let i = 0; i < 170; i++) {
    const sd = i % 2 ? 1 : -1,
      x = -230 + rnd(i) * 330;
    cr.push({ p: [x, 1.4 + rnd(i + 1) * 2, sd > 0 ? 125 + rnd(i) * 40 : -88 - rnd(i) * 30], s: [7 + rnd(i + 2) * 6, 3.5 + rnd(i + 4) * 4, 5], c: vary('#6d8f56', i, 0.12) });
  }
  s.add(inst(LUMP, mat('#fff'), cr), inst(cyl(1, 1.3, 1, 8), mat('#6a5546'), st));

  // the palash by the stone: bare in winter, red for a few weeks in March
  const br = [],
    fl = [],
    pt = [],
    P0 = [-4.6, 0, 3.0];
  const limb = (a, b, r) => {
    const d = v3(...b).sub(v3(...a)),
      e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()));
    br.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [r, d.length() * 1.05, r], r: [e.x, e.y, e.z], c: vary('#6f5a4b', br.length, 0.12) });
  };
  let a0 = [P0[0], -0.4, P0[2]];
  for (const q of [[-4.45, 1.2, 3.05], [-4.75, 2.3, 2.9], [-4.5, 3.3, 3.1]]) (limb(a0, q, 0.17), (a0 = q));
  for (let i = 0; i < 15; i++) {
    const h = 1.7 + (i / 15) * 1.7,
      a = i * 2.4,
      L = 1.1 + rnd(i) * 1.5,
      A = [-4.6, h, 3],
      B = [-4.6 + Math.cos(a) * L, h + 0.5 + rnd(i + 4) * 0.9, 3 + Math.sin(a) * L],
      D = [B[0] + Math.cos(a + 0.7) * 0.7, B[1] + 0.5, B[2] + Math.sin(a + 0.7) * 0.7];
    limb(A, B, 0.07);
    limb(B, D, 0.04);
    for (let k = 0; k < 46; k++) {
      const u = rnd(i * 60 + k),
        q = k % 2 ? B : D;
      fl.push({ p: [mix(A[0], q[0], 0.45 + u * 0.6) + (rnd(k + i) - 0.5) * 0.55, mix(A[1], q[1], 0.45 + u * 0.6) + (rnd(k * 3 + i) - 0.4) * 0.45, mix(A[2], q[2], 0.45 + u * 0.6) + (rnd(k * 5 + i) - 0.5) * 0.55], s: 0.06 + 0.085 * rnd(k + i * 7), r: [k, i, k], c: vary(rnd(k + i * 3) > 0.3 ? '#c23f22' : '#dc6a35', i * 13 + k, 0.16) });
    }
  }
  for (let i = 0; i < 210; i++) pt.push({ p: [-0.6 - rnd(i) * 7 + (i % 5 ? 0 : 2.6), 0.035, 0.1 + rnd(i + 2) * 3.4 - (i % 5 ? 0 : 1)], s: [0.035, 0.008, 0.022], r: [0, i, 0], c: vary('#c7492a', i, 0.2) });
  s.add(inst(cyl(0.8, 1, 1, 8), mat('#fff'), br));
  const leaf = inst(LUMP1, mat('#fff'), fl.map((f, i) => ({ ...f, s: f.s * 1.7, c: vary('#6d8c42', i, 0.2) })));
  W.palash.push(inst(LUMP1, mat('#fff'), fl), inst(box(1, 1, 1), mat('#fff'), pt));
  W.leaf = leaf;
  s.add(...W.palash, leaf);

  // brick kilns, whose dust reddens everything
  for (const [x, z, h] of [[-92, 58, 26], [-122, 74, 30], [-150, -64, 28]]) {
    s.add(mesh(cyl(0.9, 1.7, h, 14), mat('#a9543b'), [x, h / 2 - 1, z]), mesh(cyl(1.02, 1.02, 1.1, 14), mat('#e2dfd0'), [x, h - 3, z]), mesh(box(18, 2.4, 9), mat('#b4694c'), [x + 7, 0.6, z + 3]));
  }
  const puff = [];
  for (let i = 0; i < 26; i++) puff.push({ p: [0, 0, 0], s: 1 });
  W.smoke = inst(LUMP1, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.5 }), puff);
  W.smoke.castShadow = false;
  s.add(W.smoke);
  // two huts under thatch
  for (const [x, z, r] of [[-33, 19, 0.3], [-39, 23.5, -0.35], [-58, 17, 0.1]]) {
    const G = new THREE.Group();
    G.add(mesh(box(5.2, 2.3, 3.6), mat('#c79a74'), [0, 0.8, 0]));
    const th = new THREE.CylinderGeometry(0.4, 3.7, 1.9, 4, 1);
    th.rotateY(Math.PI / 4);
    G.add(mesh(th, mat('#a68b58'), [0, 2.8, 0], null, [1.25, 1, 0.92]), mesh(box(0.9, 1.6, 0.1), mat('#4a3b30'), [0.4, 0.5, -1.82]));
    G.position.set(x, -0.2, z);
    G.rotation.y = r;
    s.add(G);
    W.glowers.push(mesh(box(0.7, 0.6, 0.06), glow('#e8b36a', 1), [x + 1.8, 0.9, z - 1.85]));
  }
  s.add(...W.glowers);
  // poles and wires on the field side
  const po = [],
    wire = [];
  for (let i = 0; i < 7; i++) {
    const x = 9 - i * 24;
    po.push({ p: [x, 3.2, 4.7], s: [0.1, 7.4, 0.1] }, { p: [x, 6.5, 4.7], s: [0.08, 0.1, 1.5] });
    if (i < 6)
      for (const dz of [-0.65, 0, 0.65])
        for (let k = 0; k < 8; k++) {
          const f = (u) => 6.62 - 0.75 * 4 * u * (1 - u),
            u = k / 8,
            v = (k + 1) / 8;
          wire.push(x - 24 * u, f(u), 4.7 + dz, x - 24 * v, f(v), 4.7 + dz);
        }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  s.add(inst(box(1, 1, 1), mat('#8b8a7f'), po), new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#4c4a42' })));

  // a lime-washed wall by the field, painted the way roadside walls are
  const wallT = plaster(9);
  const wall = mesh(box(11, 2.3, 0.22), [mat('#dfe3d8'), mat('#dfe3d8'), mat('#c9cfc2'), mat('#dfe3d8'), mat('#e6eae0'), mat('#ffffff', { map: wallT })], [0, 0.95, 3.4]);
  W.wall = new THREE.Group();
  W.wall.add(wall);
  W.wall.visible = false;
  // paint(draw): letter the wall; the canvas is 2200 x 460 for 11 x 2.3 m
  const base = plaster(9).image;
  const wt = tex(2200, 460, () => {});
  wall.material[5].map = wt;
  let wk = '';
  W.paint = (key, f) => {
    if (key === wk) return;
    wk = key;
    wt.redraw((g, w, h) => {
      g.drawImage(base, 0, 0, w, h);
      f?.(g, w, h);
    });
  };
  s.add(W.wall);

  // rain falls as thin streaks; the vertex shader does the falling
  const rg = new THREE.BufferGeometry(),
    rp = [],
    ru = [];
  for (let i = 0; i < 2600; i++) {
    const x = (rnd(i) - 0.62) * 34,
      z = (rnd(i + 5000) - 0.5) * 24,
      o = rnd(i + 900);
    for (const k of [0, 1]) (rp.push(x, 0, z), ru.push(o, k));
  }
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute('q', new THREE.Float32BufferAttribute(ru, 2));
  const rm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new THREE.Color('#c9d6cb') } },
    vertexShader: 'attribute vec2 q;uniform float t;varying float k;void main(){float y=mod(q.x*9.-t*(8.5+q.x*3.),9.);vec3 p=position;p.y=y+q.y*.42;p.x+=(y+q.y*.42)*.1;k=q.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float a;uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c,a*(.12+.45*k));}',
  });
  W.rain = new THREE.LineSegments(rg, rm);
  W.rain.frustumCulled = false;
  s.add(W.rain);
  // splashes where it lands
  const spl = [];
  for (let i = 0; i < 160; i++) spl.push({ p: [0, 0, 0], s: 0.001 });
  W.splash = inst(new THREE.RingGeometry(0.6, 1, 12), new THREE.MeshBasicMaterial({ color: '#dfe8dd', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), spl);
  W.splash.castShadow = false;
  s.add(W.splash);

  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
    col = new THREE.Color();
  // everything about the hour, the season and the weather, in one call. focus: where shadows must be sharp
  s.set = (k, t, focus = v3(0, 0, 0)) => {
    const d = v3(-Math.cos(k.az) * Math.cos(k.el), Math.sin(k.el), Math.sin(k.az) * Math.cos(k.el));
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(d, 34);
    sun.color.set(k.sun);
    sun.intensity = k.si;
    hemi.color.set(k.hs);
    hemi.groundColor.set(k.hg);
    hemi.intensity = k.hi;
    const u = sky.material.uniforms;
    for (const n of ['top', 'mid', 'bot', 'cc', 'cs', 'dc']) u[n].value.set(k[n]);
    for (const n of ['cloud', 'disc', 'night']) u[n].value = k[n];
    u.sd.value.copy(d);
    u.drift.value = t * 0.0025;
    WIND.value = t * (1 + 1.2 * k.rain);
    s.fog.color.set(k.fog);
    s.fog.near = k.fn;
    s.fog.far = k.ff;
    crop.material.color.set(k.crop);
    crop.scale.y = Math.max(0.05, k.cropH);
    crop.position.y = -0.42 + 0.42 * crop.scale.y;
    for (const [m, x] of W.crops) m.color.set(k.crop).multiplyScalar(x + 0.2).lerp(col.set('#b98f63'), 0.35 * k.straw);
    grass.material.color.set(cmix('#ffffff', '#e7cf95', 0.55 * k.straw));
    water.material.color.set(k.mid);
    water.material.opacity = 0.85 * k.water;
    water.visible = k.water > 0.02;
    W.palash.forEach((o) => (o.visible = k.palash > 0.03));
    W.palash[0].count = Math.round(fl.length * clamp(k.palash));
    leaf.visible = k.palash < 0.97 && !k.straw;
    leaf.count = Math.round(fl.length * clamp(1 - k.palash));
    W.kash.forEach((o) => (o.visible = k.kash > 0.03));
    W.kash.forEach((o) => (o.scale.y = clamp(k.kash)));
    tarM.color.set(cmix('#ffffff', '#6f7a72', k.wet));
    soilM.color.set(cmix('#ffffff', '#8f7d70', k.wet));
    W.glowers.forEach((o) => (o.visible = k.night > 0.4));
    W.rain.visible = W.splash.visible = k.rain > 0.02;
    rm.uniforms.t.value = t;
    rm.uniforms.a.value = k.rain;
    if (k.rain > 0.02) {
      for (let i = 0; i < 160; i++) {
        const c0 = t * 2.6 + rnd(i),
          n = Math.floor(c0),
          a = c0 - n,
          x = (rnd(i * 7 + n) - 0.65) * 16,
          z = -1.6 - rnd(i * 3 + n * 5) * 7;
        M.compose(v3(x, 0.05, z), flatQ, v3(1, 1, 1).multiplyScalar(0.015 + 0.09 * a));
        W.splash.setMatrixAt(i, M);
      }
      W.splash.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < 26; i++) {
      const c0 = i < 13 ? [-92, 25, 58] : [-122, 29, 74],
        a = (((i % 13) + t * 0.35) % 13) / 13;
      M.compose(v3(c0[0] + 24 * a, c0[1] + 9 * a ** 0.8, c0[2] - 7 * a), Q, v3(1, 0.8, 1).multiplyScalar((0.7 + 4.5 * a) * clamp((1 - a) * 5)));
      W.smoke.setMatrixAt(i, M);
    }
    W.smoke.instanceMatrix.needsUpdate = true;
    W.smoke.material.color.set(cmix(k.bot, k.cs, 0.55));
  };
  s.halo = halo;
  return s;
}
