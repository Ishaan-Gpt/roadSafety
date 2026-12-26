// The photo reader. Two small neural networks run on this device: the first finds where there is writing in the picture,
// the second reads it. Nothing is sent anywhere. What comes back can only warn the engineer; it can never accept a repair.
import * as ort from '../vendor/ort/ort.wasm.min.mjs';
const at = (p) => new URL(p, import.meta.url).href;
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { wasm: at('../vendor/ort/ort-wasm-simd-threaded.wasm'), mjs: at('../vendor/ort/ort-wasm-simd-threaded.mjs') };
let nets = null;
const load = () => (nets ||= Promise.all([ort.InferenceSession.create(at('../vendor/ocr/find.onnx')), ort.InferenceSession.create(at('../vendor/ocr/read.onnx')), fetch(at('../vendor/ocr/letters.txt')).then((r) => r.text())]).then(([find, read, t]) => {
  const all = t.replace(/\r/g, '').split('\n'), use = [[0, '']]; all.forEach((c, i) => { if (/^[A-Z0-9]$/.test(c)) use.push([i + 1, c]); }); return { find, read, use }; }));
load().catch(() => {});

const pixels = (src, w, h, draw) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); draw ? draw(g) : g.drawImage(src, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
const tensor = (d, w, h, mean, std) => { const n = w * h, x = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = (d[i * 4 + 2 - k] / 255 - mean[k]) / std[k]; return new ort.Tensor('float32', x, [1, 3, h, w]); };
const run = async (net, x) => (await net.run({ [net.inputNames[0]]: x }))[net.outputNames[0]];

/** Patches of writing, as boxes that may be tilted: centre, width, height, angle, in the picture's own pixels. */
async function patches(img, net) {
  const k = Math.min(1, 960 / Math.max(img.width, img.height)), w = Math.max(32, Math.round(img.width * k / 32) * 32), h = Math.max(32, Math.round(img.height * k / 32) * 32);
  const p = (await run(net, tensor(pixels(img, w, h), w, h, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]))).data, seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || p[s] < 0.3) continue; const pts = [s]; seen[s] = 1; let sum = 0;
    for (let i = 0; i < pts.length; i++) { const q = pts[i], x = q % w; sum += p[q]; for (const n of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (n >= 0 && n < w * h && !seen[n] && p[n] >= 0.3) { seen[n] = 1; pts.push(n); } }
    if (pts.length < 24 || sum / pts.length < 0.5) continue;
    let mx = 0, my = 0; for (const q of pts) { mx += q % w; my += (q / w) | 0; } mx /= pts.length; my /= pts.length;
    let a = 0, b = 0, c = 0; for (const q of pts) { const x = q % w - mx, y = ((q / w) | 0) - my; a += x * x; b += x * y; c += y * y; }
    let t = 0.5 * Math.atan2(2 * b, a - c); if (Math.abs(t) > Math.PI / 4) t -= Math.sign(t) * Math.PI / 2; // writing is never read standing on its side
    const u = Math.cos(t), v = Math.sin(t); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of pts) { const x = q % w - mx, y = ((q / w) | 0) - my, l = x * u + y * v, m = -x * v + y * u; x0 = Math.min(x0, l); x1 = Math.max(x1, l); y0 = Math.min(y0, m); y1 = Math.max(y1, m); }
    const W = x1 - x0 + 1, H = y1 - y0 + 1, grow = (W * H * 1.6) / (2 * (W + H)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    out.push({ x: (mx + cx * u - cy * v) * img.width / w, y: (my + cx * v + cy * u) * img.height / h, w: (W + 2 * grow) * img.width / w, h: (H + 2 * grow) * img.height / h, t });
  }
  return out.sort((m, n) => n.w * n.h - m.w * m.h).slice(0, 14);
}
async function words(img, b, { read, use }) {
  const h = 48, w = Math.min(640, Math.max(48, Math.round(b.w / b.h * h))), k = h / b.h;
  const d = pixels(null, w, h, (g) => { g.translate(w / 2, h / 2); g.scale(k, k); g.rotate(-b.t); g.drawImage(img, -b.x, -b.y); });
  const o = await run(read, tensor(d, w, h, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5])), [, T, C] = o.dims; let text = '', was = 0, sure = 0, n = 0;
  for (let i = 0; i < T; i++) { let best = 0, top = -1; for (const [c] of use) { const v = o.data[i * C + c]; if (v > top) { top = v; best = c; } } if (best && best !== was) { text += use.find((x) => x[0] === best)[1]; sure += top; n++; } was = best; }
  return { text, sure: n ? sure / n : 0, x: b.x / img.width, y: b.y / img.height };
}
/** How bright the picture is: the middle value of its top third, where the sky usually is, from 0 to 1. */
function sky(img) { const d = pixels(img, 48, 36), v = []; for (let i = 0; i < 48 * 12; i++) v.push((0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255); return v.sort((a, b) => a - b)[v.length >> 1]; }

onmessage = async ({ data: { id, blob } }) => {
  const t = performance.now();
  try { const n = await load(), img = await createImageBitmap(blob, { imageOrientation: 'from-image' }), list = []; for (const b of await patches(img, n.find)) { const r = await words(img, b, n); if (r.text) list.push(r); } postMessage({ id, words: list, sky: sky(img), ms: Math.round(performance.now() - t) }); }
  catch (e) { postMessage({ id, error: String(e.message || e) }); }
};
