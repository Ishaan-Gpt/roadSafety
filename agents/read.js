// The photo reader's core. Two small neural networks: the first finds where there is writing in a picture, the second reads it.
// It works on plain pixels, so the same code runs in a browser worker and on the server. Its word is only ever a warning.
const lerp = (img, x, y, k) => { const { data: d, width: w, height: h } = img; x = Math.min(w - 1.001, Math.max(0, x)); y = Math.min(h - 1.001, Math.max(0, y)); const x0 = x | 0, y0 = y | 0, u = x - x0, v = y - y0, i = (y0 * w + x0) * 4 + k; return (d[i] * (1 - u) + d[i + 4] * u) * (1 - v) + (d[i + w * 4] * (1 - u) + d[i + w * 4 + 4] * u) * v; };
/** A w by h tensor whose every pixel is taken from the picture at `where(x, y)`, averaging n by n points so thin strokes survive shrinking. */
function tensor(ort, img, w, h, where, mean, std, n = 1) {
  const N = w * h, out = new Float32Array(N * 3), s = 1 / (n * n);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { let a = 0, b = 0, c = 0; for (let q = 0; q < n; q++) for (let p = 0; p < n; p++) { const [X, Y] = where(x + (p + 0.5) / n, y + (q + 0.5) / n); a += lerp(img, X - 0.5, Y - 0.5, 2); b += lerp(img, X - 0.5, Y - 0.5, 1); c += lerp(img, X - 0.5, Y - 0.5, 0); } out[i] = (a * s / 255 - mean[0]) / std[0]; out[N + i] = (b * s / 255 - mean[1]) / std[1]; out[2 * N + i] = (c * s / 255 - mean[2]) / std[2]; }
  return new ort.Tensor('float32', out, [1, 3, h, w]);
}
const run = async (net, x) => (await net.run({ [net.inputNames[0]]: x }))[net.outputNames[0]];
/** side: the longest side the first network sees. Smaller needs less memory and misses smaller writing. */
export async function nets(ort, find, read, letters, side = 960) {
  const use = [[0, '']]; letters.replace(/\r/g, '').split('\n').forEach((c, i) => { if (/^[A-Z0-9]$/.test(c)) use.push([i + 1, c]); });
  const small = { enableCpuMemArena: false, enableMemPattern: false }; // give memory back between pictures: a small server has little
  return { ort, use, side, find: await ort.InferenceSession.create(find, small), read: await ort.InferenceSession.create(read, small) };
}
/** Patches of writing, as boxes that may be tilted: centre, width, height, angle, in the picture's own pixels. */
async function patches(n, img) {
  const k = Math.min(1, n.side / Math.max(img.width, img.height)), w = Math.max(32, Math.round(img.width * k / 32) * 32), h = Math.max(32, Math.round(img.height * k / 32) * 32), sx = img.width / w, sy = img.height / h;
  const p = (await run(n.find, tensor(n.ort, img, w, h, (x, y) => [x * sx, y * sy], [0.485, 0.456, 0.406], [0.229, 0.224, 0.225], sx > 1.5 ? 2 : 1))).data, seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || p[s] < 0.3) continue; const pts = [s]; seen[s] = 1; let sum = 0;
    for (let i = 0; i < pts.length; i++) { const q = pts[i], x = q % w; sum += p[q]; for (const m of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (m >= 0 && m < w * h && !seen[m] && p[m] >= 0.3) { seen[m] = 1; pts.push(m); } }
    if (pts.length < 24 || sum / pts.length < 0.5) continue;
    let mx = 0, my = 0; for (const q of pts) { mx += q % w; my += (q / w) | 0; } mx /= pts.length; my /= pts.length;
    let a = 0, b = 0, c = 0; for (const q of pts) { const x = q % w - mx, y = ((q / w) | 0) - my; a += x * x; b += x * y; c += y * y; }
    let t = 0.5 * Math.atan2(2 * b, a - c); if (Math.abs(t) > Math.PI / 4) t -= Math.sign(t) * Math.PI / 2; // writing is never read standing on its side
    const u = Math.cos(t), v = Math.sin(t); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of pts) { const x = q % w - mx, y = ((q / w) | 0) - my, l = x * u + y * v, m = -x * v + y * u; x0 = Math.min(x0, l); x1 = Math.max(x1, l); y0 = Math.min(y0, m); y1 = Math.max(y1, m); }
    const W = x1 - x0 + 1, H = y1 - y0 + 1, grow = (W * H * 1.6) / (2 * (W + H)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    out.push({ x: (mx + cx * u - cy * v) * sx, y: (my + cx * v + cy * u) * sy, w: (W + 2 * grow) * sx, h: (H + 2 * grow) * sy, t });
  }
  return out.sort((m, q) => q.w * q.h - m.w * m.h).slice(0, 14);
}
async function words(n, img, b) {
  const h = 48, w = Math.min(640, Math.max(48, Math.round(b.w / b.h * h))), k = b.h / h, u = Math.cos(b.t), v = Math.sin(b.t);
  const o = await run(n.read, tensor(n.ort, img, w, h, (x, y) => { const X = (x - w / 2) * k, Y = (y - h / 2) * k; return [b.x + X * u - Y * v, b.y + X * v + Y * u]; }, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5], k > 1.5 ? 2 : 1)), [, T, C] = o.dims; let text = '', was = 0, sure = 0, m = 0;
  for (let i = 0; i < T; i++) { let best = 0, top = -1; for (const [c] of n.use) { const z = o.data[i * C + c]; if (z > top) { top = z; best = c; } } if (best && best !== was) { text += n.use.find((x) => x[0] === best)[1]; sure += top; m++; } was = best; }
  return { text, sure: m ? sure / m : 0, x: b.x / img.width, y: b.y / img.height };
}
/** How bright the picture is: the middle value of its top third, where the sky usually is, from 0 to 1. */
function sky({ data: d, width: w, height: h }) { const v = []; for (let y = 0; y < 12; y++) for (let x = 0; x < 48; x++) { const i = (Math.floor((y + 0.5) * h / 36) * w + Math.floor((x + 0.5) * w / 48)) * 4; v.push((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255); } return v.sort((a, b) => a - b)[v.length >> 1]; }
/** img: { data: RGBA bytes, width, height } */
export async function readPicture(n, img) { const list = []; for (const b of await patches(n, img)) { const r = await words(n, img, b); if (r.text) list.push(r); } return { words: list, sky: sky(img) }; }
