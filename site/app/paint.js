// The painted objects of the page: the kilometre stone at any size, the tally on it, and the shoulder of the road along the
// bottom. The same strokes as the film's stone: lime wash in uneven passes, an enamel head, rain, mud and knocks.
export const PAINT = { lime: '#e9ede4', limeS: '#b9c4b8', limeD: '#7f8d82', yellow: '#e6c440', yellowD: '#a98422', tar: '#22211d', brick: '#a5452e', brickD: '#6d2c20', amber: '#ff9a0c' };
export const rnd = (i, s = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul((s * 4096) | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t;
/** Size a canvas in CSS pixels and hand back a context that draws in them. */
export function sheet(canvas, w, h, most = 2) { const k = Math.min(most, (window.devicePixelRatio || 1) * (most > 2 ? 1.5 : 1)); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; const c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); return c; }

/** One pull of a flat brush, drawn up to u, dry where the paint ran out. */
export function stroke(c, x0, y0, x1, y1, w, col, u = 1, seed = 1) {
  if (u <= 0) return; const n = Math.max(6, Math.round(w * 1.4)), L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L; c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * w, a = 0.04 * rnd(seed + i, 1), b = (0.88 + 0.15 * rnd(seed * 2 + i, 2)) * Math.min(1, u); if (b <= a) continue; c.lineWidth = (w / n) * (1.4 + rnd(seed + i, 3)); c.globalAlpha = 0.82 + 0.18 * rnd(seed + i, 4); c.beginPath(); for (let k = 0; k <= 6; k++) { const v = mix(a, b, k / 6), j = Math.sin(v * 5 + seed) * w * 0.06; c.lineTo(mix(x0, x1, v) + nx * (o + j), mix(y0, y1, v) + ny * (o + j)); } c.stroke(); }
  c.restore();
}

const head = (c, x, y, w, h, ry) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * 0.006, y + ry); c.bezierCurveTo(x + w * 0.006, y + ry * 0.36, x + w * 0.2, y, x + w / 2, y); c.bezierCurveTo(x + w * 0.8, y, x + w * 0.994, y + ry * 0.36, x + w * 0.994, y + ry); c.lineTo(x + w, y + h); c.closePath(); };
/**
 * A kilometre stone standing at x, y. `cap` is how far down the yellow comes, `side` the thickness we see on the right,
 * `lit` paints the head as a lamp instead of enamel.
 */
export function stone(c, x, y, w, h, { cap, ry, side = w * 0.05, lit = false, seed = 3, wear = 1, shadow = true } = {}) {
  const f = w - side, s = w / 392, big = w > 160; ry ??= f * 0.4; cap ??= h * 0.36;
  if (shadow) { c.save(); c.shadowColor = 'rgb(12 20 16 / .55)'; const k = c.getTransform().a; c.shadowBlur = Math.max(5, 34 * s) * k; c.shadowOffsetX = Math.max(3, 20 * s) * k; c.shadowOffsetY = Math.max(2, 10 * s) * k; head(c, x + side, y + side * 0.35, f, h - side * 0.35, ry); c.fillStyle = '#5a5f55'; c.fill(); c.restore(); }
  // the side in shade
  c.save(); head(c, x + side, y + side * 0.3, f, h - side * 0.3, ry); c.clip(); c.fillStyle = '#8b9588'; c.fillRect(x, y, w, h); c.fillStyle = lit ? '#b56508' : '#937419'; c.fillRect(x, y, w, cap + side * 0.2); for (let i = 0; i < (big ? 40 : 6); i++) { c.fillStyle = i % 2 ? 'rgb(40 46 40 / .12)' : 'rgb(220 226 212 / .1)'; c.fillRect(x + f, y + rnd(i, 1) * h, side, (3 + rnd(i, 2) * 16) * s); } c.restore();
  c.save(); head(c, x, y, f, h, ry); c.clip(); c.fillStyle = PAINT.lime; c.fillRect(x, y, f, h);
  // lime wash, brushed on across the face
  const pass = (n, a, b, x0, y0, W, H, sd) => { for (let i = 0; i < n; i++) { const yy = y0 + rnd(i, sd) * H, hh = (4 + rnd(i, sd + 0.1) * 22) * s, l = (0.25 + rnd(i, sd + 0.2) * 0.85) * W, xx = x0 + rnd(i, sd + 0.3) * W - l * 0.3; c.fillStyle = i % 3 ? a : b; c.fillRect(xx, yy, l, hh); if (big) for (let k = 0; k < 5; k++) { c.fillRect(xx - 10 + rnd(i * 7 + k, sd) * 18, yy + (k / 5) * hh, l + rnd(i * 5 + k, sd) * 34, 1.1); } } };
  pass(big ? 80 : 10, 'rgb(255 255 255 / .17)', 'rgb(150 166 150 / .055)', x, y, f, h, seed);
  // the head: enamel, or the lamp
  c.beginPath(); c.moveTo(x, y - 2); c.lineTo(x + f, y - 2); for (let i = 0; i <= 14; i++) c.lineTo(x + f - (f * i) / 14, y + cap + (big ? (rnd(i, seed + 5) - 0.5) * 7 * s : 0)); c.closePath();
  if (lit) { const g = c.createRadialGradient(x + f * 0.42, y + cap * 0.62, 0, x + f / 2, y + cap * 0.6, f * 0.62); g.addColorStop(0, '#fff3b8'); g.addColorStop(0.3, '#ffd257'); g.addColorStop(0.68, '#ffa617'); g.addColorStop(1, '#e97c00'); c.fillStyle = g; } else c.fillStyle = PAINT.yellow; c.fill();
  c.save(); c.clip(); pass(big ? 38 : 5, lit ? 'rgb(255 248 190 / .1)' : 'rgb(255 238 150 / .14)', lit ? 'rgb(206 92 0 / .07)' : 'rgb(120 84 8 / .075)', x, y, f, cap, seed + 2); if (!lit) { const g = c.createLinearGradient(x, 0, x + f, 0); g.addColorStop(0, 'rgb(255 244 180 / .28)'); g.addColorStop(0.35, 'rgb(255 244 180 / 0)'); g.addColorStop(1, 'rgb(90 58 0 / .3)'); c.fillStyle = g; c.fillRect(x, y, f, cap); } c.restore();
  if (big) {
    for (let i = 0; i < 24; i++) { const xx = x + rnd(i, 21) * f, y0 = y + cap + rnd(i, 22) * 60 * s, hh = (120 + rnd(i, 23) * 420) * s, g = c.createLinearGradient(0, y0, 0, y0 + hh); g.addColorStop(0, 'rgb(84 90 72 / 0)'); g.addColorStop(0.3, `rgb(84 90 72 / ${0.055 * wear})`); g.addColorStop(1, 'rgb(84 90 72 / 0)'); c.fillStyle = g; c.fillRect(xx, y0, (2 + rnd(i, 24) * 9) * s, hh); }
    const m = c.createLinearGradient(0, y + h - 90 * s, 0, y + h); m.addColorStop(0, 'rgb(160 84 58 / 0)'); m.addColorStop(1, 'rgb(150 76 50 / .55)'); c.fillStyle = m; c.fillRect(x, y + h - 90 * s, f, 90 * s);
    for (let i = 0; i < 110; i++) { c.fillStyle = `rgb(146 72 46 / ${0.16 + 0.4 * rnd(i, 31)})`; c.beginPath(); c.arc(x + rnd(i, 32) * f, y + h - 74 * s * rnd(i, 33) ** 1.6, (0.8 + rnd(i, 34) * 2.8) * s, 0, 7); c.fill(); }
    for (const [px, py, r] of [[f - 5, cap + (h - cap) * 0.3, 15], [4, cap * 0.86, 12], [f - 8, h * 0.93, 19], [3, h * 0.7, 10]]) { const p = []; for (let k = 0; k < 9; k++) p.push([x + px + Math.cos(k * 0.7) * r * s * (0.5 + rnd(k, r)), y + py + Math.sin(k * 0.7) * r * s * (0.5 + 0.8 * rnd(k, r + 1))]); c.fillStyle = '#9a9484'; c.beginPath(); p.forEach((q) => c.lineTo(...q)); c.fill(); c.fillStyle = 'rgb(70 66 54 / .4)'; c.beginPath(); p.forEach(([a, b], k) => c.lineTo(a + (k % 2 ? 2 : 1) * s, b + 2.4 * s)); c.fill(); }
    const e = c.createLinearGradient(x, 0, x + f, 0); e.addColorStop(0, 'rgb(255 255 250 / .5)'); e.addColorStop(0.03, 'rgb(255 255 250 / 0)'); e.addColorStop(0.9, 'rgb(60 70 58 / 0)'); e.addColorStop(1, 'rgb(60 70 58 / .2)'); c.fillStyle = e; c.fillRect(x, y, f, h);
  } else { c.fillStyle = 'rgb(150 76 50 / .4)'; c.fillRect(x, y + h * 0.93, f, h * 0.07); }
  c.restore();
}

/** Counted the way anyone counts five: four strokes and a bar across. */
export function tally(c, x, y, n, { h = 40, gap = 12, w = 5.4, bar = PAINT.brickD, ink = PAINT.tar } = {}) {
  let X = x; for (let i = 0; i < n; i++) { const k = i % 5; if (k < 4) { stroke(c, X + k * gap + 1, y, X + k * gap - 1, y + h, w, ink, 1, 11 + i * 17); } else { stroke(c, X - gap * 0.7, y + h * 0.82, X + gap * 3.75, y + h * 0.16, w * 0.92, bar, 1, 13 + i * 17); X += gap * 5.3; } } return X - x + (n % 5) * gap;
}

/** The shoulder of a road along the foot of the page: earth, grass, tar and the edge line. `edge` is where the tar begins. */
export function shoulder(c, w, h, edge) {
  const brick = ['#a4553a', '#b9694a', '#8c4430', '#c98663']; c.clearRect(0, 0, w, h); const top = (x) => edge - 21 + 3.4 * Math.sin(x / 47) + 2.6 * Math.sin(x / 19 + 1);
  c.fillStyle = 'rgb(16 26 20 / .28)'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, top(x) - 5); c.lineTo(w + 9, h); c.fill();
  c.fillStyle = brick[0]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, top(x) + rnd(x, 1) * 2); c.lineTo(w + 9, h); c.fill();
  for (let i = 0; i < w * 0.9; i++) { const x = rnd(i, 2) * w; c.fillStyle = brick[Math.floor(rnd(i, 3) * 4)]; c.globalAlpha = 0.55; c.fillRect(x, top(x) + rnd(i, 4) * 23, 8 + rnd(i, 5) * 26, 1.2 + rnd(i, 6) * 2.6); } c.globalAlpha = 1;
  for (let i = 0; i < w * 0.3; i++) { const x = rnd(i, 7) * w; c.fillStyle = rnd(i, 8) < 0.5 ? 'rgb(60 26 18 / .6)' : 'rgb(240 214 190 / .6)'; c.fillRect(x, top(x) + 3 + rnd(i, 9) * 16, 1.6, 1.4); }
  for (let i = 0; i < w / 7; i++) { const x = rnd(i, 10) * w, y = top(x) + 3 + rnd(i, 11) * 6; if (Math.sin(x / 90) + rnd(i, 12) < 0.35) continue; for (let k = 0; k < 6; k++) { c.strokeStyle = ['#5f8238', '#7c9a42', '#46622c'][k % 3]; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + k * 1.5, y); c.lineTo(x + k * 1.5 + (rnd(i * 6 + k, 13) - 0.5) * 9, y - 6 - rnd(i * 6 + k, 14) * 10); c.stroke(); } }
  c.fillStyle = '#2b2a26'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 9; x += 9) c.lineTo(x, edge + rnd(x, 15) * 2.4); c.lineTo(w + 9, h); c.fill();
  for (let i = 0; i < w * 0.8; i++) { const x = rnd(i, 16) * w - 40, y = edge + 3 + rnd(i, 17) * (h - edge); c.fillStyle = rnd(i, 18) < 0.5 ? 'rgb(120 116 104 / .13)' : 'rgb(10 10 8 / .22)'; c.fillRect(x, y, 30 + rnd(i, 19) * 130, 1 + rnd(i, 20) * 2.6); }
  for (let x = 0; x < w; x += 13) { if (rnd(x, 21) < 0.05) continue; c.fillStyle = `rgb(229 232 220 / ${0.55 + 0.35 * rnd(x, 22)})`; c.fillRect(x, edge + 7 + rnd(x, 23) * 0.6, 13.6, 2.2 + rnd(x, 24) * 0.8); }
}
