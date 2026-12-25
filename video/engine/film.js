// frame(t) puts the whole picture together at time t: the world's plates, the app's recording under a moving camera, the veils
// between them, then type and grain. The same t always gives the same picture, so the preview and the export can't differ.
import { TL, C, F, W, H, FPS, E, clamp, mix, seg, rnd } from './lib.js';
import REC from '../rec/index.js';
import PLATES from '../build/plates.js';
export const cv = document.getElementById('film');
cv.width = W; cv.height = H;
export const g = cv.getContext('2d', { alpha: false });
g.imageSmoothingQuality = 'high';

// ---- pictures, loaded a little ahead of time
const got = new Map(), LIM = 90;
export const image = (src) => {
  let e = got.get(src);
  if (!e) {
    const i = new Image(); e = { i, ok: false };
    e.p = new Promise((r) => { i.onload = () => i.decode().catch(() => {}).then(() => { e.ok = true; r(e); }); i.onerror = () => r(e); });
    i.src = src; got.set(src, e);
    if (got.size > LIM) got.delete(got.keys().next().value);
  }
  return e;
};
// ---- the world: frames already rendered (see world/), numbered by film time
const PL = PLATES.list ?? [];
export const plate = (t) => { const n = Math.round(t * FPS); const p = PL.find((p) => n >= p.a && n < p.b); return p ? `${p.dir}/${String(Math.floor((n - p.a) / (p.step || 1)) * (p.step || 1) + p.a).padStart(5, '0')}.jpg` : null; };
// ---- the app: one recording, played along a list of [film time, moment in the recording]
export const clip = (name, keys) => {
  const r = REC[name];
  if (!r) return null;
  const m = keys.map(([t, k, off = 0]) => { const s = typeof k === 'string' ? r.events[k] : k; if (s === undefined) throw Error(`${name} has no moment "${k}": ${Object.keys(r.events)}`); return [t, s + off]; });
  return { r, name, box: (k) => r.boxes[k], src: (t) => { let i = 0; while (i < m.length - 2 && t > m[i + 1][0]) i++; const [a, p] = m[i], [b, q] = m[i + 1] ?? [a + 1, p]; return `rec/${name}/${String(1 + clamp(Math.round((p + (q - p) * clamp((t - a) / (b - a))) * r.fps), 0, r.n - 1)).padStart(4, '0')}.jpg`; } };
};
// where the camera is over the page: keys of [time, centre x, centre y, visible width]; eases between them and never quite stops
export const over = (keys) => (t) => {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1] ?? a, hold = a[4] ?? 0, u = b === a ? 0 : E.io(seg(t, a[0] + hold, b[0])), z = Math.exp(mix(Math.log(a[3]), Math.log(b[3]), u)) * (1 - 0.0045 * Math.sin(t * 0.7)), dx = Math.sin(t * 0.43) * z * 0.004, dy = Math.sin(t * 0.31 + 1) * z * 0.003;
  const w = Math.min(1920, z), h = (w * 9) / 16;
  return [clamp(mix(a[1], b[1], u) + dx, w / 2, 1920 - w / 2), clamp(mix(a[2], b[2], u) + dy, h / 2, 1080 - h / 2), w];
};
let V = [960, 540, 1920];
export const toScreen = ([x, y, w, h]) => { const k = W / V[2]; return [(x - V[0]) * k + W / 2, (y - V[1]) * k + H / 2, w * k, h * k]; };
export function app(c, t, view, a = 1) {
  if (!c || a <= 0) return;
  const e = image(c.src(t)), s = c.r.scale || 1;
  V = view(t);
  if (!e.ok) return;
  // a quick move is drawn several times inside the frame, which is what a shutter does
  const p = view(t - 0.5 / FPS), q = view(t + 0.5 / FPS), move = (Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.abs(q[2] - p[2]) * 0.5) * (W / V[2]), n = clamp(Math.ceil(move / 7), 1, 7);
  for (let i = 0; i < n; i++) {
    const v = n > 1 ? view(t + ((i + 0.5) / n - 0.5) * 0.5 / FPS) : V, w = v[2], h = (w * 9) / 16;
    g.globalAlpha = a / (i + 1);
    g.drawImage(e.i, (v[0] - w / 2) * s, (v[1] - h / 2) * s, w * s, h * s, 0, 0, W, H);
  }
  g.globalAlpha = 1;
}
// ---- the stuff between two places: layers of cloud that grow towards us (the Dive's veil)
const vc = document.createElement('canvas'); vc.width = 480; vc.height = 270;
const gl = vc.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
const VEIL = (() => {
  const sh = (y, s) => { const o = gl.createShader(y); gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; in vec2 u; out vec4 O; uniform float T,K,G; uniform vec3 A,B;
float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z)*2.-1.; }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.6,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); a*=.52; p=p*2.03+7.3; } return s; }
void main(){ vec2 p=(u-.5)*vec2(1.78,1.); float r=length(p),a=0.; for(int i=0;i<4;i++){ float q=fract(T*.22+float(i)*.25),z=exp2(1.9-3.2*q),d=floor(T*.22+float(i)*.25); vec2 o=vec2(float(i)*7.3+d*3.7,d*5.1),v=p*z; v+=.35*vec2(n3(vec3(v*1.3+o,T*.7)),n3(vec3(v*1.3+o+9.,T*.7))); a+=(fbm(vec3(v*1.25+o,T*.35))+.10)*sin(3.14159*q)*sin(3.14159*q); } a*=.85;
float k=smoothstep(1.-K*1.55,1.55-K*1.55,.5+.55*a+.12*r); vec3 c=mix(A,B,smoothstep(-.55,.6,a)); O=vec4(c*(1.-G*r*.5)*k,k); }`));
  gl.linkProgram(p); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, 480, 270);
  return Object.fromEntries('TKGAB'.split('').map((k) => [k, gl.getUniformLocation(p, k)]));
})();
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export function veil(t, k, dark, light, { speed = 2.2, edge = 0.2 } = {}) {
  if (k <= 0) return;
  gl.uniform1f(VEIL.T, t * speed); gl.uniform1f(VEIL.K, k); gl.uniform1f(VEIL.G, edge); gl.uniform3fv(VEIL.A, rgb(dark)); gl.uniform3fv(VEIL.B, rgb(light));
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  g.drawImage(vc, 0, 0, W, H);
}
// ---- type
export const font = (sz, w = 600, f = F.d) => { g.font = f === F.s ? `400 ${sz}px ${f}` : `${w} ${sz}px ${f}`; };
export function type(s, x, y, sz, { w = 600, c = C.lime, a = 1, al = 'left', f = F.d, sp = 0, sh = 0.55 } = {}) {
  if (a <= 0) return 0;
  g.save(); g.globalAlpha = a; font(sz, w, f); g.letterSpacing = sp + 'px'; g.textAlign = al; g.fillStyle = c;
  if (sh) { g.shadowColor = `rgba(12,12,9,${sh})`; g.shadowBlur = sz * 0.45; g.shadowOffsetY = sz * 0.03; }
  g.fillText(s, x, y); const m = g.measureText(s).width; g.restore(); return m;
}
export const pill = (x, y, w, h, c, a = 1, r = 10) => { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); };
// a small sign: a title and a line under it, on tar. Every word on it is a claim, so it is checked against docs/facts.md
export function sign(ti, su, x, y, a, { sz = 44, al = 'left', lit = false, w = 0 } = {}) {
  if (a <= 0) return;
  const k = E.out(clamp(a));
  g.save(); font(sz, 700); let m = g.measureText(ti).width; font(sz * 0.74, 500); const rows = su ? [].concat(su) : []; for (const r of rows) m = Math.max(m, g.measureText(r).width);
  const B = Math.max(w, m + sz * 1.3), Hh = sz * 1.72 + rows.length * sz * 1.02, X = al === 'right' ? x - B : al === 'center' ? x - B / 2 : x;
  g.globalAlpha = k; pill(X, y, B, Hh, C.tar, 0.86, 12); if (lit) pill(X, y, 8, Hh, C.amber, 1, 4);
  g.fillStyle = lit ? C.amberL : C.lime; font(sz, 700); g.fillText(ti, X + sz * 0.65, y + sz * 1.18); g.fillStyle = C.lime; g.globalAlpha = k * 0.9; font(sz * 0.74, 500); rows.forEach((r, i) => g.fillText(r, X + sz * 0.65, y + sz * (2.12 + i * 1.02))); g.restore();
}
// light one part of the app and let the rest fall back
export function spot(box, a, { dim = 0.42, pad = 12, ring = true } = {}) {
  if (!box || a <= 0) return;
  const [x, y, w, h] = toScreen([box[0] - pad, box[1] - pad, box[2] + 2 * pad, box[3] + 2 * pad]), k = E.soft(clamp(a));
  g.save(); g.fillStyle = `rgba(24,23,20,${dim * k})`; g.beginPath(); g.rect(0, 0, W, H); g.roundRect(x, y, w, h, 14); g.fill('evenodd');
  if (ring) { g.strokeStyle = C.amber; g.globalAlpha = k; g.lineWidth = 6; g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke(); } g.restore();
}
// ---- captions: the script itself, in phrases, each word brightening as it is said
const CH = [];
for (const l of TL.lines) {
  const tk = l.text.split(/\s+/), norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), st = []; let j = 0, cur = null;
  for (const k of tk) { let b = -1; for (let z = j; z < Math.min(l.w.length, j + 4); z++) { const w = norm(l.w[z][2]); if (w && (w.startsWith(norm(k)) || norm(k).startsWith(w))) { b = z; break; } } if (b < 0) st.push(st.length ? st.at(-1) + 0.2 : l.t); else { st.push(l.w[b][0]); j = norm(l.w[b][2]).length > norm(k).length ? b : b + 1; } }
  const push = () => { if (cur) CH.push(cur); cur = null; };
  tk.forEach((k, i) => { const rest = (tk.slice(i).join(' ').match(/^[^.?!,]*[.?!,]?/) || [''])[0]; if (cur && (cur.s + ' ' + k).length > 40 && (cur.s + ' ' + rest).length > 52) push(); cur ??= { t: st[i], s: '', w: [] }; cur.w.push([k, st[i]]); cur.s = (cur.s + ' ' + k).trim(); if ((/[.?!,]$/.test(k) && cur.s.length > 20) || /[.?!]$/.test(k)) push(); });
  push(); CH.at(-1).end = l.t + l.d + 0.35;
}
CH.forEach((c, i) => { c.end ??= CH[i + 1].t - 0.04; });
export { CH as captions };
export const cap = { v: true };
function caption(t) {
  const c = CH.find((c) => t >= c.t - 0.06 && t < c.end);
  if (!c || !cap.v) return;
  g.save(); font(46, 600); const w = g.measureText(c.s).width, y = 1006, u = clamp((t - c.t + 0.06) / 0.12) * clamp((c.end - t) / 0.08);
  g.globalAlpha = u; pill(W / 2 - w / 2 - 28, y - 50, w + 56, 72, C.tar, 0.8, 12);
  let x = W / 2 - w / 2; g.fillStyle = C.lime;
  for (const [k, s] of c.w) { g.globalAlpha = u * mix(0.55, 1, clamp((t - s + 0.06) / 0.12)); g.fillText(k, x, y); x += g.measureText(k + ' ').width; }
  g.restore();
}
// ---- grain, laid over everything at full size so that enlarged plates stay crisp
const GR = Array.from({ length: 5 }, (_, k) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), d = x.createImageData(512, 512); let s = 91 + k * 7717; for (let i = 0; i < d.data.length; i += 4) { let v = 0; for (let j = 0; j < 3; j++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; v += s / 4294967296; } const q = 128 + (v - 1.5) * 118; d.data[i] = d.data[i + 1] = d.data[i + 2] = q; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; });
const grain = (t, a) => { if (a <= 0) return; const n = Math.round(t * FPS), ox = Math.floor(rnd(n) * 512), oy = Math.floor(rnd(n + 77) * 512); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) g.drawImage(GR[n % 5], x, y); g.restore(); };
// ---- the film is a list of layers; each draws itself while it is on
const LAY = [];
export const layer = (a, b, name, fn, need) => LAY.push({ a, b, name, fn, need });
export const U = {};
export const total = TL.total;
const on = (t) => LAY.filter((l) => t >= l.a && t < l.b);
export function frame(t) {
  t = clamp(t, 0, total - 0.001);
  Object.assign(U, { grain: 0.1, cap: true, black: 0 }); cap.v = true;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.tar; g.fillRect(0, 0, W, H);
  const s = plate(t), e = s && image(s);
  if (e?.ok) g.drawImage(e.i, 0, 0, W, H);
  const L = on(t);
  for (const l of L) if (!l.top) l.fn(t, seg(t, l.a, l.b), t - l.a);
  grain(t, U.grain);
  if (U.black > 0) { g.fillStyle = `rgba(10,10,8,${U.black})`; g.fillRect(0, 0, W, H); }
  if (U.after) U.after(t); U.after = null;
  caption(t);
  return L.map((l) => l.name).join(' + ');
}
// everything a frame needs, waited for: the export uses this, and the preview uses it for the seconds just ahead
export const need = (t) => { const o = []; const s = plate(t); if (s) o.push(s); for (const l of on(t)) if (l.need) o.push(...[].concat(l.need(t) ?? [])); return o; };
export const ready = (t) => Promise.all(need(t).map((s) => image(s).p));
