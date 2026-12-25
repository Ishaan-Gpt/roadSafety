// The stone's lettering and its five tally strokes, drawn as masks: node tools/lettering.mjs   ->  build/stone-*.png
// Drawn in Chromium because it shapes Devanagari properly. 1600 pixels to the metre; the stone's face is .52 m wide and .98 m tall.
import fs from 'fs';
import { launch } from './chrome.mjs';
import { serve } from './serve.mjs';
const s = await serve(), b = await launch(), p = await b.newPage();
await p.goto(s.url + '/preview.html?cap=1'); await p.waitForFunction('window.READY');
const out = await p.evaluate(async () => {
  await Promise.all([document.fonts.load('400 40px "Yatra One"', 'A9'), document.fonts.load('400 40px "Yatra One"', 'कि')]);
  const PX = 1600, W = Math.round(0.6 * PX), H = Math.round(1.0 * PX), y = (m) => H - m * PX, cx = W / 2, rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return [c, g]; };
  const [L, g] = cv(); g.fillStyle = '#fff'; g.textAlign = 'center';
  // a sign painter never sets two letters quite level
  const word = (s, m, sz, sp = 0) => { g.font = `400 ${sz * PX}px "Yatra One"`; const ch = /[\u0900-\u097f]/.test(s) ? [s] : [...s], w = ch.map((c) => g.measureText(c).width + sp * PX), t = w.reduce((a, b) => a + b, 0); let x = cx - t / 2; ch.forEach((c, i) => { g.save(); g.translate(x + w[i] / 2, y(m) + (rnd(i + sz * 99) - 0.5) * 0.006 * PX); g.rotate((rnd(i * 3 + sz * 77) - 0.5) * 0.035); g.fillText(c, 0, 0); g.restore(); x += w[i]; }); };
  word('NH 2', 0.735, 0.108, 0.002); word('कि.मी.', 0.585, 0.058); word('497.75', 0.432, 0.158, 0.0015);
  // tally: how far along the stroke each point lies, so the shader can paint it on; dry streaks at the end of the brush
  const strokes = []; for (let i = 0; i < 5; i++) { const [c, q] = cv(), X = (k) => cx + (k - 1.5) * 0.083 * PX, [x0, y0, x1, y1] = i < 4 ? [X(i) + 7 * (rnd(i) - 0.3), y(0.352), X(i) - 9 * rnd(i + 4), y(0.155 + 0.008 * rnd(i + 9))] : [X(-0.62), y(0.185), X(3.62), y(0.325)], n = 34, wd = (i < 4 ? 0.031 : 0.029) * PX, LL = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / LL, ny = (x1 - x0) / LL; q.lineCap = 'round';
    for (let k = 0; k < n; k++) { const o = ((k + 0.5) / n - 0.5) * wd, a = 0.02 * rnd(i * 17 + k), e = 0.88 + 0.14 * rnd(i * 31 + k * 2), N = 40; q.lineWidth = (wd / n) * (1.3 + 0.9 * rnd(i + k * 3)); for (let z = 0; z < N; z++) { const f = (v) => { const u = a + (e - a) * v, j = Math.sin(u * 4 + i * 2) * wd * 0.09; return [x0 + (x1 - x0) * u + nx * (o + j), y0 + (y1 - y0) * u + ny * (o + j)]; }; const v = Math.round(40 + 215 * (z / N)); q.strokeStyle = `rgb(${v},${v},${v})`; q.beginPath(); q.moveTo(...f(z / N)); q.lineTo(...f((z + 1.2) / N)); q.stroke(); } }
    strokes.push(c); }
  return [L, ...strokes].map((c) => c.toDataURL('image/png').split(',')[1]);
});
fs.mkdirSync('build', { recursive: true });
out.forEach((d, i) => fs.writeFileSync(`build/stone-${i ? 'tally' + i : 'letters'}.png`, Buffer.from(d, 'base64')));
await b.close(); s.close(); console.log('lettering and 5 strokes');
