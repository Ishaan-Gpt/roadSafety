// frame(t) draws the whole film at time t: the shot's 3D scene, a grade, a painter's filter, then the 2D layer.
// Same t, same picture, so the preview and the export can never differ.
import { THREE, TL, C, W, H, F, clamp, mix, E, rnd, rr } from './lib.js';
const q = new URLSearchParams(location.search);
const LIVE = !q.has('cap');
const RS = +(q.get('rs') || (LIVE ? 0.5 : 1));
const HS = +(q.get('hs') || (LIVE ? 0.75 : RS));
export const R = new THREE.WebGLRenderer({
  canvas: document.getElementById('gl'),
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
R.setSize(W * RS, H * RS, false);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NoToneMapping;
export const cam = new THREE.PerspectiveCamera(40, W / H, 0.02, 1600);

// ---- picture: scene (light values) -> grade (screen values) -> paint
const RW = Math.round(W * RS),
  RH = Math.round(H * RS);
const lin = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: LIVE ? 2 : 4 });
const fin = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: false });
const pass = (frag, uniforms) =>
  new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: frag,
  });
const HASH = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}';
const grade = pass(
  `varying vec2 u;uniform sampler2D a;uniform float blur,vig,fl,dk,sat,soft;uniform vec2 cen;uniform vec3 flc,dkc;${HASH}
void main(){vec2 d=u-cen;vec3 c;
if(blur>.001){c=vec3(0.);float j=h(u*991.);for(int i=0;i<12;i++){float k=(float(i)+j)/12.;c+=texture2D(a,u-d*blur*k*smoothstep(.02,.7,length(d))).rgb;}c/=12.;}else c=texture2D(a,u).rgb;
if(soft>.5){vec3 o=max(c-.75,0.);c=min(c,vec3(.75))+.25*o/(o+.25);}
c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);
c*=1.-vig*smoothstep(.35,.95,length((u-.5)*vec2(1.,.8)));c=mix(c,dkc,dk);c=mix(c,flc,fl);gl_FragColor=vec4(c,1.);}`,
  {
    a: { value: lin.texture },
    blur: { value: 0 },
    cen: { value: new THREE.Vector2(0.5, 0.5) },
    vig: { value: 0 },
    fl: { value: 0 },
    flc: { value: new THREE.Color() },
    dk: { value: 0 },
    dkc: { value: new THREE.Color() },
    sat: { value: 1 },
    soft: { value: 1 },
  },
);
// Kuwahara: each point takes the calmest of four neighbouring patches, which leaves flat dabs with clean edges, like gouache.
const paint = pass(
  `varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float t;${HASH}
void main(){vec3 best=vec3(0.);float bv=1e9;for(int k=0;k<4;k++){vec2 s=vec2(k==0||k==3?-1.:1.,k<2?-1.:1.);vec3 m=vec3(0.),q=vec3(0.);
for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=texture2D(a,u+vec2(float(i),float(j))*s*px).rgb;m+=c;q+=c*c;}
m/=16.;q=abs(q/16.-m*m);float v=q.r+q.g+q.b;if(v<bv){bv=v;best=m;}}
vec2 g=floor(u*vec2(960.,540.));best*=1.+.035*(h(vec2(g.x*.13+floor(g.y*.5),g.y))-.5)+.025*(h(g+fract(t)*91.)-.5);gl_FragColor=vec4(best,1.);}`,
  { a: { value: fin.texture }, px: { value: new THREE.Vector2(1.45 / W, 1.45 / H) }, t: { value: 0 } },
);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
  qs = new THREE.Scene(),
  qc = new THREE.Camera();
quad.frustumCulled = false;
qs.add(quad);
const draw = (m, to) => {
  quad.material = m;
  R.setRenderTarget(to);
  R.render(qs, qc);
};
const gu = grade.uniforms;
// what a shot may set; everything resets on every frame. paint: 1 for the painted world, 0 for the app's own pixels
export const U = {};
const reset = () => {
  Object.assign(U, { blur: 0, cx: 0.5, cy: 0.5, vig: 0.3, fl: 0, flc: C.lime, dk: 0, dkc: C.tar, sat: 1, paint: 1 });
  Object.assign(cap, { v: true, k: 1 });
};
const raw = (u, hex) => u.value.setStyle(hex, THREE.LinearSRGBColorSpace);

// ---- 2D layer
export const hud = document.getElementById('hud');
hud.width = W * HS;
hud.height = H * HS;
export const g = hud.getContext('2d');
export const proj = (p) => {
  const q = p.clone().project(cam);
  return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H, ok: q.z < 1 && q.z > -1 };
};
export const font = (sz, w = 700, f = F.d) => {
  g.font = f === F.s ? `400 ${sz}px ${f}` : `${w} condensed ${sz}px ${f}`;
};
// a dab of paint as a plate: straight along the stroke, ragged where the brush was put down and lifted
export function dab(x, y, w, h, c, seed = 1, a = 1) {
  g.save();
  g.globalAlpha *= a;
  g.fillStyle = c;
  g.beginPath();
  const n = 9;
  g.moveTo(x, y + 2 * rnd(seed));
  g.lineTo(x + w, y + 3 * rnd(seed + 1));
  for (let i = 0; i <= n; i++) g.lineTo(x + w + 4 + 13 * rnd(seed * 3 + i), y + (h * i) / n);
  g.lineTo(x, y + h - 3 * rnd(seed + 2));
  for (let i = n; i >= 0; i--) g.lineTo(x - 4 - 11 * rnd(seed * 7 + i), y + (h * i) / n);
  g.closePath();
  g.fill();
  g.restore();
}
export function type(s, x, y, sz, { w = 700, c = C.lime, a = 1, al = 'left', f = F.d, sp = 0, plate = null, seed = 1 } = {}) {
  g.save();
  g.globalAlpha = a;
  font(sz, w, f);
  g.letterSpacing = sp + 'px';
  g.textAlign = al;
  const m = g.measureText(s).width,
    x0 = al === 'center' ? x - m / 2 : al === 'right' ? x - m : x;
  if (plate) dab(x0 - sz * 0.35, y - sz * 0.92, m + sz * 0.7, sz * 1.3, plate, seed);
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.restore();
  return m;
}
// a two-line label on a dab of paint. lit = it is something Amber Spot noticed
export function label(ti, su, x, y, u, { sz = 50, al = 'left', lit = false, seed = 3, f = F.d } = {}) {
  if (u <= 0) return;
  const k = E.out(clamp(u));
  g.save();
  font(sz, 800, f);
  const w1 = g.measureText(ti).width;
  font(sz * 0.68, 550);
  const w = Math.max(w1, su ? g.measureText(su).width : 0) + sz * 0.9,
    h = su ? sz * 2.25 : sz * 1.4,
    X = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x;
  g.beginPath();
  g.rect(X - 30, y - 10, (w + 60) * k, h + 20);
  g.clip();
  dab(X, y, w, h, lit ? C.tar : C.lime, seed, lit ? 0.94 : 0.96);
  g.fillStyle = lit ? C.amber : C.tar;
  font(sz, 800, f);
  g.fillText(ti, X + sz * 0.45, y + sz * 1.02);
  if (su) {
    g.fillStyle = lit ? C.lime : C.tarM;
    font(sz * 0.68, 550);
    g.fillText(su, X + sz * 0.45, y + sz * 1.86);
  }
  g.restore();
}
// a label tied to a point in the world by a painted line
export function tag(p, ti, su, u, { dx = 120, dy = -120, ...o } = {}) {
  if (u <= 0) return;
  const q = p.isVector3 ? proj(p) : p;
  if (q.ok === false) return;
  const k = E.out(clamp(u * 2)),
    sz = o.sz || 50,
    X = q.x + dx,
    Y = q.y + dy;
  g.save();
  g.strokeStyle = g.fillStyle = o.lit ? C.amber : C.lime;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(q.x, q.y, 9 * k, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(q.x, q.y);
  g.lineTo(mix(q.x, X, k), mix(q.y, Y, k));
  g.stroke();
  g.restore();
  label(ti, su, X, Y - sz * (su ? 1.1 : 0.7), clamp(u * 2 - 0.6), { al: dx < 0 ? 'right' : 'left', ...o });
}
// one number, painted large
export function big(n, lab, x, y, u, { sz = 170, al = 'left', lit = false, seed = 5, ls = 46 } = {}) {
  if (u <= 0) return;
  const k = E.out(clamp(u));
  g.save();
  font(sz, 0, F.s);
  const w1 = g.measureText(n).width;
  font(ls, 650);
  const w = Math.max(w1, lab ? g.measureText(lab).width : 0) + 80,
    h = sz * 1.0 + (lab ? ls * 1.55 : 14),
    X = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
  g.globalAlpha = k;
  g.translate(0, (1 - k) * 30);
  dab(X, y, w, h, lit ? C.tar : C.lime, seed, 0.95);
  g.fillStyle = lit ? C.amber : C.tar;
  font(sz, 0, F.s);
  g.fillText(n, X + 38, y + sz * 0.83);
  if (lab) {
    g.fillStyle = lit ? C.lime : C.tarM;
    font(ls, 650);
    g.fillText(lab, X + 41, y + sz * 0.83 + ls * 1.25);
  }
  g.restore();
}
export const count = (n, u) => Math.round(n * E.out(clamp(u))).toLocaleString('en-IN');
// captions: phrases of up to 34 characters from the script itself, words darken as they are said
const CH = [];
for (const l of TL.lines) {
  const tk = l.text.split(/\s+/);
  let wi = 0,
    cur = null;
  const push = () => {
    if (cur) CH.push(cur);
    cur = null;
  };
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const st = [];
  let j = 0;
  for (const k of tk) {
    let best = null;
    for (let z = j; z < Math.min(l.w.length, j + 3); z++) {
      const w = norm(l.w[z][2]);
      if (w.startsWith(norm(k)) || norm(k).startsWith(w)) {
        best = z;
        break;
      }
    }
    if (best === null) st.push(st.length ? st[st.length - 1] + 0.22 : l.t);
    else {
      st.push(l.w[best][0]);
      if (norm(l.w[best][2]) === norm(k) || !norm(l.w[best][2]).startsWith(norm(k))) j = best + 1;
    }
  }
  tk.forEach((k, i) => {
    const rest = (tk
      .slice(i)
      .join(' ')
      .match(/^[^.?!,]*[.?!,]?/) || [''])[0];
    if (cur && (cur.s + ' ' + k).length > 36 && (cur.s + ' ' + rest).length > 50) push();
    cur ??= { t: st[i], s: '', w: [] };
    cur.w.push([k, st[i]]);
    cur.s = (cur.s + ' ' + k).trim();
    if ((/[.?!,]$/.test(k) && cur.s.length > 17) || /[.?!]$/.test(k)) push();
  });
  push();
  CH[CH.length - 1].end = l.t + l.d + 0.25;
}
CH.forEach((c, i) => {
  c.end ??= CH[i + 1].t;
});
// cap.v = false hides the captions for a frame, cap.k dims their plate at night
export const cap = { v: true, k: 1 };
function caption(t) {
  const i = CH.findIndex((c) => t >= c.t - 0.05 && t < c.end);
  if (i < 0 || !cap.v) return;
  const c = CH[i];
  g.save();
  font(48, 650);
  const w = g.measureText(c.s).width,
    u = E.out(clamp((t - c.t + 0.05) / 0.2)),
    y = 1010;
  g.globalAlpha = u;
  dab(W / 2 - w / 2 - 26, y - 49, w + 52, 68, C.lime, i + 2, 0.95 * mix(0.7, 1, cap.k));
  let x = W / 2 - w / 2;
  g.fillStyle = C.tar;
  for (const [k, s] of c.w) {
    g.globalAlpha = u * mix(0.42, 1, clamp((t - s + 0.06) / 0.1));
    g.fillText(k, x, y);
    x += g.measureText(k + ' ').width;
  }
  g.restore();
}
export const SC = {};
export const SH = [];
export const shot = (a, b, name, fn, note = {}) => SH.push({ a, b, name, fn, ...note });
let on = null;
export function use(s) {
  on = s;
}
export function frame(t) {
  t = clamp(t, 0, TL.total - 0.001);
  let k = SH.findIndex((s) => t >= s.a && t < s.b);
  if (k < 0) k = SH.length - 1;
  const s = SH[k];
  reset();
  g.setTransform(HS, 0, 0, HS, 0, 0);
  g.clearRect(0, 0, W, H);
  s.fn(t, (t - s.a) / (s.b - s.a), t - s.a, s);
  R.setRenderTarget(lin);
  R.render(on, cam);
  gu.blur.value = U.blur;
  gu.cen.value.set(U.cx, U.cy);
  gu.vig.value = U.vig;
  gu.fl.value = U.fl;
  gu.dk.value = U.dk;
  gu.sat.value = U.sat;
  gu.soft.value = U.paint;
  raw(gu.flc, U.flc);
  raw(gu.dkc, U.dkc);
  if (U.paint > 0) {
    draw(grade, fin);
    paint.uniforms.t.value = t % 7;
    draw(paint, null);
  } else draw(grade, null);
  caption(t);
  return s.name;
}
