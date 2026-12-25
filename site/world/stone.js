// The kilometre stone: the one thing on the page that never moves. Its face is a painted canvas, so a tally stroke can be
// brushed on as time passes, and its yellow cap is the lamp.
import { THREE, C, PAINT, clamp, mix, seg, mesh, mat, rnd, tex, fuse } from './lib.js';

export const SW = 0.44, SH = 0.98, SD = 0.2, CAP = 0.64; // width, height, thickness, and where the yellow begins, in metres
const PX = 1000, TH = Math.round(SH * PX) + 40, TW = Math.round(SW * PX) + 40;

function body(detail) {
  const s = new THREE.Shape(), a = SW / 2, h = SH - a * 0.86;
  s.moveTo(-a, -0.25);
  s.lineTo(a, -0.25);
  s.lineTo(a * 0.985, h);
  s.absellipse(0, h, a * 0.985, a * 0.86, 0, Math.PI, false, 0);
  s.lineTo(-a, -0.25);
  const geo = new THREE.ExtrudeGeometry(s, { depth: SD - 0.05, bevelEnabled: detail, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 3, curveSegments: detail ? 24 : 6 });
  geo.translate(0, 0, -(SD - 0.05) / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, clamp((p.getX(i) * PX + TW / 2) / TW, 0.01, 0.99), clamp((p.getY(i) * PX) / TH, 0.002, 0.998));
  geo.rotateY(Math.PI / 2); // the face looks along +x
  return geo;
}
// the small stones of the long view: a plain body and a coloured cap in one shape, with `cap` telling the lamp where to shine
export function smallStone(bodyColour, capColour) {
  const low = new THREE.Shape(), a = SW / 2, top = new THREE.Shape(), h = SH - a;
  low.moveTo(-a, -0.1); low.lineTo(a, -0.1); low.lineTo(a, CAP); low.lineTo(-a, CAP);
  top.moveTo(-a, CAP); top.lineTo(a, CAP); top.lineTo(a, h); top.absellipse(0, h, a, a, 0, Math.PI, false, 0);
  const ex = (s) => new THREE.ExtrudeGeometry(s, { depth: SD, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -SD / 2).rotateY(Math.PI / 2);
  const A = ex(low), B = ex(top), g = fuse([[A, bodyColour], [B, capColour]]).geometry, n = g.attributes.position.count, k = new Float32Array(n);
  k.fill(1, A.attributes.position.count);
  g.setAttribute('cap', new THREE.BufferAttribute(k, 1));
  return g;
}

// one stroke of a flat brush from a to b, drawn up to u, with dry streaks where the paint ran out
export function stroke(g, x0, y0, x1, y1, w, c, u, seed) {
  if (u <= 0) return;
  const n = 26, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  g.save();
  g.strokeStyle = c;
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const o = ((i + 0.5) / n - 0.5) * w, a = 0.03 * rnd(seed + i), b = (0.9 + 0.13 * rnd(seed * 2 + i)) * clamp(u);
    if (b <= a) continue;
    g.lineWidth = (w / n) * (1.5 + rnd(seed + i * 3));
    g.globalAlpha = 0.86 + 0.14 * rnd(seed + i * 7);
    g.beginPath();
    for (let k = 0; k <= 8; k++) {
      const v = mix(a, b, k / 8), j = Math.sin(v * 5 + seed) * w * 0.05;
      g.lineTo(mix(x0, x1, v) + nx * (o + j), mix(y0, y1, v) + ny * (o + j));
    }
    g.stroke();
  }
  g.restore();
}

const y = (m) => TH - m * PX;
function ground(g, W, H, age) {
  const cx = W / 2;
  g.fillStyle = C.lime;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,255,255,.16)' : 'rgba(150,166,150,.13)';
    g.fillRect(rnd(i) * W - 80, rnd(i + 3) * H, 120 + rnd(i + 8) * 330, 5 + rnd(i + 5) * 26);
  }
  g.fillStyle = C.yellow;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(W, 0);
  for (let i = 0; i <= 12; i++) g.lineTo(W - (W * i) / 12, y(CAP) + 5 * rnd(i + 70) - 3);
  g.fill();
  for (let i = 0; i < 18; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,236,150,.18)' : 'rgba(130,90,10,.12)';
    g.fillRect(rnd(i + 30) * W - 60, y(CAP) - rnd(i + 31) * H * 0.36, 90 + rnd(i) * 260, 4 + rnd(i + 2) * 18);
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd(i + 100) * W, h = 60 + rnd(i + 101) * 300, l = g.createLinearGradient(0, y(CAP) + rnd(i) * 160, 0, y(CAP) + h + 160);
    l.addColorStop(0, 'rgba(88,92,74,0)');
    l.addColorStop(0.4, `rgba(88,92,74,${0.16 * age})`);
    l.addColorStop(1, 'rgba(88,92,74,0)');
    g.fillStyle = l;
    g.fillRect(x, y(CAP), 3 + rnd(i + 5) * 16, H);
  }
  const m = g.createLinearGradient(0, y(0.2), 0, y(0));
  m.addColorStop(0, 'rgba(165,84,56,0)');
  m.addColorStop(1, `rgba(150,76,50,${0.25 + 0.5 * age})`);
  g.fillStyle = m;
  g.fillRect(0, y(0.2), W, H);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(150,74,48,${(0.2 + 0.5 * rnd(i)) * (0.3 + 0.7 * age)})`;
    g.beginPath();
    g.arc(rnd(i + 200) * W, y(0.26 * rnd(i + 201) ** 1.7), 1.5 + rnd(i + 2) * 5, 0, 7);
    g.fill();
  }
  for (const [x, yy, r] of [[W - 40, 0.5, 26], [44, 0.83, 22], [W - 70, 0.07, 30]]) {
    g.fillStyle = `rgba(120,112,98,${0.75 * age})`;
    g.beginPath();
    for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * 0.7) * r * (0.5 + rnd(k + r)), y(yy) + Math.sin(k * 0.7) * r * (0.4 + 0.7 * rnd(k + r + 4)));
    g.fill();
  }
  g.fillStyle = C.tar;
  g.textAlign = 'center';
  g.font = `400 88px ${PAINT}`;
  g.fillText('NH 2', cx, y(0.71));
  g.font = `400 46px ${PAINT}`;
  g.fillText('कि.मी.', cx, y(0.565));
  g.font = `400 134px ${PAINT}`;
  g.fillText('497.75', cx, y(0.42));
}
// the tally: four strokes and a bar, the way anyone counts five. ghost: how clearly the five empty places show
function tally(g, W, n, ghost) {
  const X = (i) => W / 2 + (i - 1.5) * 66;
  for (let i = 0; i < 5; i++) {
    const q = i < 4 ? [X(i) + 5, y(0.345), X(i) - 5, y(0.13)] : [X(-0.62), y(0.165), X(3.62), y(0.315)];
    if (ghost > 0.01 && n < i + 1) {
      g.save();
      g.globalAlpha = 0.75 * ghost;
      g.strokeStyle = '#6f6a5c';
      g.lineWidth = 4.5;
      g.setLineDash([15, 13]);
      g.beginPath();
      g.moveTo(q[0], q[1]);
      g.lineTo(q[2], q[3]);
      g.stroke();
      g.restore();
    }
    stroke(g, ...q, i < 4 ? 30 : 27, i < 4 ? '#25241f' : C.brickD, clamp(n - i), 11 + i * 17);
  }
}

// a lamp's halo in the air, no post effect needed
const haloTex = () => tex(128, 128, (g, w) => {
  const l = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  for (let i = 0; i <= 16; i++) l.addColorStop(i / 16, `rgba(255,255,255,${(0.92 * (1 - i / 16) ** 2.6).toFixed(4)})`); // no edge anywhere
  g.fillStyle = l;
  g.fillRect(0, 0, w, w);
});

export function makeStone() {
  const G = new THREE.Group(), base = document.createElement('canvas');
  base.width = TW;
  base.height = TH;
  ground(base.getContext('2d'), TW, TH, 0.4);
  let key = '';
  const t = tex(TW, TH, (g) => g.drawImage(base, 0, 0)), lit = { value: 0 };
  const m = new THREE.MeshLambertMaterial({ map: t });
  m.onBeforeCompile = (s) => {
    // lit, the enamel gives way to the lamp behind it: a deep amber, never a brighter yellow, with the lettering still dark
    s.uniforms.lit = lit;
    s.vertexShader = 'varying float vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=smoothstep(.5,.95,abs(normal.z));');
    s.fragmentShader = 'uniform float lit;varying float vE;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      float ink=smoothstep(.02,.3,diffuseColor.r),capv=step(${((CAP * PX) / TH).toFixed(4)},vMapUv.y)*lit;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.09,.0)*ink,capv);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.84,.62),vE*(1.-capv));`) // the sides see mostly red earth, never the sky
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.323,.0037)*.86*ink*capv+diffuseColor.rgb*vec3(1.,.5,.2)*lit*vE*.34*(1.-capv);');
  };
  const b = mesh(body(true), m);
  b.castShadow = b.receiveShadow = true;
  const L = new THREE.PointLight(C.amber, 0, 9, 1.6);
  L.position.set(0.5, 1.05, 0);
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: C.amber, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
  h.scale.setScalar(3.4);
  h.position.set(0.16, 0.82, 0);
  G.add(b, L, h);
  // n: serious crashes so far (0 to 5, the last one part-drawn); light: 0 to 1, the lamp in the cap; k: how bright the world around is
  G.paint = (n, ghost, light, dark = 1) => {
    const q = `${Math.round(n * 60)},${Math.round(ghost * 20)}`;
    if (q !== key) {
      key = q;
      t.redraw((g) => (g.drawImage(base, 0, 0), tally(g, TW, n, ghost)));
    }
    lit.value = light;
    L.intensity = 1.9 * light * G.scale.x;
    L.distance = 9 * G.scale.x;
    h.material.opacity = mix(0.22, 0.5, dark) * light;
    h.visible = light > 0.01;
  };
  G.paint(0, 0, 0);
  return G;
}
// the lamp's rhythm: on and off once every second and a half, soft at both ends like a real signal lamp
export const flash = (t) => {
  const x = (((t / 1.5) % 1) + 1) % 1;
  return clamp(x < 0.55 ? seg(x, 0, 0.1) : 1 - seg(x, 0.55, 0.75));
};
