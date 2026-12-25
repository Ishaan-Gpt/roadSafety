// The kilometre stone: the one thing in the film that never moves. Its face is a painted canvas, so a letter or a tally stroke
// can be brushed on as time passes, and its yellow cap is the lamp.
import { THREE, C, F, E, clamp, mix, seg, mesh, mat, rnd, tex, v3, cmix } from '../engine/lib.js';

export const SW = 0.44,
  SH = 0.98,
  SD = 0.2,
  CAP = 0.64; // width, height, thickness, and where the yellow begins
const PX = 1000; // canvas pixels in a metre
const TH = Math.round(SH * PX) + 40,
  TW = Math.round(SW * PX) + 40;

function body(detail = 1) {
  const s = new THREE.Shape(),
    a = SW / 2,
    h = SH - a * 0.86;
  s.moveTo(-a, -0.25);
  s.lineTo(a, -0.25);
  s.lineTo(a * 0.985, h);
  s.absellipse(0, h, a * 0.985, a * 0.86, 0, Math.PI, false, 0);
  s.lineTo(-a, -0.25);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: SD - 0.05,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.025,
    bevelSegments: detail ? 3 : 1,
    curveSegments: detail ? 28 : 7,
  });
  geo.translate(0, 0, -(SD - 0.05) / 2);
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, clamp((p.getX(i) * PX + TW / 2) / TW, 0.01, 0.99), clamp((p.getY(i) * PX) / TH, 0.002, 0.998));
  geo.rotateY(Math.PI / 2); // the face looks along +x
  return geo;
}
export const stoneGeo = body(1);
export const stoneLow = body(0);

// one stroke of a flat brush from a to b, drawn up to u, with dry streaks where the paint ran out
export function stroke(g, x0, y0, x1, y1, w, c, u, seed) {
  if (u <= 0) return;
  const n = 26,
    L = Math.hypot(x1 - x0, y1 - y0),
    nx = -(y1 - y0) / L,
    ny = (x1 - x0) / L;
  g.save();
  g.strokeStyle = c;
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const o = ((i + 0.5) / n - 0.5) * w,
      a = 0.03 * rnd(seed + i),
      b = (0.9 + 0.13 * rnd(seed * 2 + i)) * clamp(u);
    if (b <= a) continue;
    g.lineWidth = (w / n) * (1.5 + rnd(seed + i * 3));
    g.globalAlpha = 0.86 + 0.14 * rnd(seed + i * 7);
    g.beginPath();
    for (let k = 0; k <= 8; k++) {
      const v = mix(a, b, k / 8),
        j = Math.sin(v * 5 + seed) * w * 0.05;
      g.lineTo(mix(x0, x1, v) + nx * (o + j), mix(y0, y1, v) + ny * (o + j));
    }
    g.stroke();
  }
  g.restore();
}

// s: { n: serious crashes so far, 0 to 5 with the last one part-drawn; ghost: how clearly the five empty places show;
//      km: how much of the number is lettered; age: 0 fresh paint, 1 years of weather }
function face(g, W, H, s) {
  const y = (m) => H - m * PX,
    cx = W / 2;
  g.fillStyle = C.lime;
  g.fillRect(0, 0, W, H);
  // lime wash goes on in broad uneven passes
  for (let i = 0; i < 46; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,255,255,.16)' : 'rgba(150,166,150,.13)';
    const yy = rnd(i + 3) * H;
    g.fillRect(rnd(i) * W - 80, yy, 120 + rnd(i + 8) * 330, 5 + rnd(i + 5) * 26);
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
  // years of rain, mud and knocks
  const a = s.age ?? 0.5;
  for (let i = 0; i < 26; i++) {
    const x = rnd(i + 100) * W,
      h = 60 + rnd(i + 101) * 300;
    const l = g.createLinearGradient(0, y(CAP) + rnd(i) * 160, 0, y(CAP) + h + 160);
    l.addColorStop(0, 'rgba(88,92,74,0)');
    l.addColorStop(0.4, `rgba(88,92,74,${0.16 * a})`);
    l.addColorStop(1, 'rgba(88,92,74,0)');
    g.fillStyle = l;
    g.fillRect(x, y(CAP), 3 + rnd(i + 5) * 16, H);
  }
  const m = g.createLinearGradient(0, y(0.2), 0, y(0));
  m.addColorStop(0, 'rgba(165,84,56,0)');
  m.addColorStop(1, `rgba(150,76,50,${0.25 + 0.5 * a})`);
  g.fillStyle = m;
  g.fillRect(0, y(0.2), W, H);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(150,74,48,${(0.2 + 0.5 * rnd(i)) * (0.3 + 0.7 * a)})`;
    const r = 1.5 + rnd(i + 2) * 5;
    g.beginPath();
    g.arc(rnd(i + 200) * W, y(0.26 * rnd(i + 201) ** 1.7), r, 0, 7);
    g.fill();
  }
  for (const [x, yy, r] of [
    [W - 40, 0.5, 26],
    [44, 0.83, 22],
    [W - 70, 0.07, 30],
  ]) {
    g.fillStyle = `rgba(120,112,98,${0.75 * a})`;
    g.beginPath();
    for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * 0.7) * r * (0.5 + rnd(k + r)), y(yy) + Math.sin(k * 0.7) * r * (0.4 + 0.7 * rnd(k + r + 4)));
    g.fill();
  }
  // lettering
  g.fillStyle = C.tar;
  g.textAlign = 'center';
  g.font = `400 88px ${F.s}`;
  g.fillText('NH 2', cx, y(0.71));
  g.font = `400 46px ${F.s}`;
  g.fillText('कि.मी.', cx, y(0.565));
  g.save();
  const k = s.km ?? 1;
  g.beginPath();
  g.rect(0, y(0.56), mix(30, W - 14, k), PX * 0.3);
  g.clip();
  g.font = `400 134px ${F.s}`;
  g.fillText('497.75', cx, y(0.42));
  g.restore();
  // the tally: four strokes and a bar, the way anyone counts five
  const ink = '#25241f',
    n = s.n || 0,
    X = (i) => cx + (i - 1.5) * 66;
  for (let i = 0; i < 5; i++) {
    const q = i < 4 ? [X(i) + 5, y(0.345), X(i) - 5, y(0.13)] : [X(-0.62), y(0.165), X(3.62), y(0.315)];
    if (s.ghost && n < i + 1) {
      g.save();
      g.globalAlpha = 0.75 * s.ghost;
      g.strokeStyle = '#6f6a5c';
      g.lineWidth = 4.5;
      g.setLineDash([15, 13]);
      g.beginPath();
      g.moveTo(q[0], q[1]);
      g.lineTo(q[2], q[3]);
      g.stroke();
      g.restore();
    }
    stroke(g, ...q, i < 4 ? 30 : 27, i < 4 ? ink : C.brickD, clamp(n - i), 11 + i * 17);
  }
}

// a halo of light that needs no post effect
const haloTex = tex(256, 256, (g, w) => {
  const l = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  l.addColorStop(0, 'rgba(255,255,255,1)');
  l.addColorStop(0.12, 'rgba(255,255,255,.62)');
  l.addColorStop(0.35, 'rgba(255,255,255,.2)');
  l.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = l;
  g.fillRect(0, 0, w, w);
});
export function halo(c, size, i = 1) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color(c).multiplyScalar(i), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }),
  );
  s.scale.setScalar(size);
  return s;
}

export function makeStone() {
  const G = new THREE.Group();
  let key = '';
  let state = {};
  const t = tex(TW, TH, () => {}),
    capMask = tex(64, 256, (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h - (CAP * PX * h) / TH);
    });
  const m = new THREE.MeshLambertMaterial({ map: t, emissive: C.amber, emissiveMap: capMask, emissiveIntensity: 0 });
  const lit = { value: 0 };
  m.onBeforeCompile = (s) => {
    // lit, the enamel gives way to the lamp behind it: a deep amber, never a brighter yellow, with the lettering still dark
    s.uniforms.lit = lit;
    s.fragmentShader = 'uniform float lit;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      float ink=smoothstep(.02,.3,diffuseColor.r),capv=step(${((CAP * PX) / TH).toFixed(4)},vMapUv.y)*lit;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.09,.0)*ink,capv);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=ink;');
  };
  const b = mesh(stoneGeo, m);
  const L = new THREE.PointLight(C.amber, 0, 9, 1.6),
    h = halo(C.amber, 2.2, 1);
  L.position.set(0.5, 1.05, 0);
  h.position.set(0.16, 0.82, 0);
  G.add(b, L, h);
  G.body = b;
  // light 0..1: the lamp in the cap
  G.set = (s, light = 0) => {
    state = { n: 0, ghost: 0, km: 1, age: 0.45, ...s };
    const k = JSON.stringify(state, (_, v) => (typeof v === 'number' ? Math.round(v * 200) / 200 : v));
    if (k !== key) {
      key = k;
      t.redraw((g, w, h) => face(g, w, h, state));
    }
    lit.value = light;
    m.emissiveIntensity = 0.82 * light;
    L.intensity = 1.7 * light;
    h.material.opacity = 0.42 * light;
    h.visible = light > 0.01;
  };
  G.set({});
  return G;
}
// the lamp's rhythm: on and off once a second when flashing, soft at both ends like a real signal lamp
export const flash = (t, t0 = 0) => {
  const x = (((t - t0) % 1) + 1) % 1;
  return clamp(x < 0.55 ? seg(x, 0, 0.09) : 1 - seg(x, 0.55, 0.72));
};
export { face };
