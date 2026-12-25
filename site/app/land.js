// The land, painted once and then left alone: paddy, ponds, a river, palms, a few hamlets and the road through them, as a
// signboard painter might have seen them from the air. Nothing here is a survey. Only distances along the road are to scale.
// The same seed always paints the same plots, so the five seasons can fade into one another without anything moving.
// Pure drawing: it runs in a worker (land-worker.js) and never touches the page.

export const SEASONS = ['winter', 'spring', 'summer', 'monsoon', 'autumn'];
const TAU = Math.PI * 2;
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), f), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), f), g); };
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = ([r, g, b], a = 1) => (a >= 1 ? `rgb(${r | 0} ${g | 0} ${b | 0})` : `rgb(${r | 0} ${g | 0} ${b | 0} / ${a})`);
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const shade = (c, k) => (k < 0 ? lerp(c, [22, 32, 28], -k) : lerp(c, [244, 236, 206], k));

// a: the main crop, b: the second, c: bare earth, d: vegetables and scrub. rows: colour of the planted lines.
const LOOK = {
  spring: { ground: '#80703f', a: ['#6f8f3f', '#87a04a', '#5f8238'], b: ['#a5964f', '#978a4a', '#b0a25a'], c: ['#a06a4a', '#925d41', '#ad7853'], d: ['#4d7034', '#43642f', '#587a3a'], row: '#b6c56a', dark: '#46622c', water: ['#5d7f78', '#8fb0a4'], bank: '#9a7450', tree: ['#26431f', '#41672c', '#6f8f3e'], grass: '#7c9a42', river: 0.8, wash: null, forest: ['#1f3a22', '#2f5229', '#4c7034'] },
  summer: { ground: '#8f7644', a: ['#b0934c', '#bd9f55', '#a18543'], b: ['#8e8743', '#7f7c3f', '#99904b'], c: ['#a87350', '#9a6645', '#b7825a'], d: ['#747539', '#676a34', '#80803f'], row: '#d3bb74', dark: '#7a6330', water: ['#6d8076', '#9cae9c'], bank: '#b58a60', tree: ['#2e4322', '#4f662f', '#7c8940'], grass: '#a3934a', river: 0.45, wash: ['#e0b064', 0.1], forest: ['#2b3c22', '#43572b', '#667139'] },
  monsoon: { ground: '#5c6a3c', a: ['#6d9181', '#7d9f8e', '#5f8474'], b: ['#5c9340', '#6c9f47', '#4e8438'], c: ['#7f8268', '#73785c', '#8a8d74'], d: ['#3c6e36', '#33612f', '#477a3c'], row: '#86b550', dark: '#3a5f38', water: ['#5f7f74', '#a3bdb0'], bank: '#75663f', tree: ['#17381f', '#2b5a2a', '#4f8138'], grass: '#5f9a3e', river: 1.25, wash: ['#5b7d70', 0.12], forest: ['#143020', '#214a28', '#386b33'] },
  autumn: { ground: '#7d7440', a: ['#8c9f43', '#9caa4b', '#7a923d'], b: ['#b09a45', '#a18d40', '#baa652'], c: ['#8d7348', '#80673f', '#998053'], d: ['#4f7536', '#446a30', '#5b803d'], row: '#c6c465', dark: '#566a2c', water: ['#4f7a7a', '#93b8b2'], bank: '#94784e', tree: ['#213f20', '#3b622b', '#688a3c'], grass: '#88994a', river: 1, wash: null, forest: ['#1c3823', '#2c4f2a', '#476c35'] },
  winter: { ground: '#857749', a: ['#ab9a5c', '#9f8e53', '#b8a768'], b: ['#8a9c4a', '#78903f', '#9ba955'], c: ['#9a7049', '#8a6241', '#a87d55'], d: ['#5f8a3f', '#4f7a37', '#6d9748'], row: '#d2c282', dark: '#72642f', water: ['#668a87', '#a9c4bc'], bank: '#9f7c52', tree: ['#294427', '#456638', '#74904a'], grass: '#8f9648', river: 0.8, wash: ['#e4e4d2', 0.055], forest: ['#213a28', '#355335', '#567245'] },
};
const BRICK = ['#a4553a', '#b9694a', '#8c4430', '#c98663'];

/** Where everything stands. Worked out once from the seed and the road; the same for every season. */
function plan({ W, H, u, road, seed, calm }) {
  const r = rng(seed), G = 10, gw = Math.ceil(W / G) + 3, gh = Math.ceil(H / G) + 3, far = new Float32Array(gw * gh).fill(1e6);
  // How far every spot on the land is from the road, on a coarse grid.
  if (road) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let d = 1e9; const x = (i - 1) * G, y = (j - 1) * G; for (let k = 0; k < road.n; k += 5) { const q = (road.X[k] - x) ** 2 + (road.Y[k] - y) ** 2; if (q < d) d = q; } far[j * gw + i] = Math.sqrt(d); }
  const off = (x, y) => far[clamp(Math.round(y / G) + 1, 0, gh - 1) * gw + clamp(Math.round(x / G) + 1, 0, gw - 1)];
  // The river comes down from the hills and slips under the road.
  const river = []; for (let y = -60; y <= H + 60; y += 6) { const t = y / H; river.push([W * (0.355 + 0.075 * Math.sin(t * 5.3 + 1.1) + 0.028 * Math.sin(t * 13 + 0.4)) + t * W * 0.06, y, (15 + 5 * Math.sin(t * 9)) * u]); }
  const wet = (x, y) => { const k = clamp(Math.round((y + 60) / 6), 0, river.length - 1); return Math.abs(river[k][0] - x) - river[k][2]; };
  // The west is higher and wooded, and it is where the lettering goes, so the forest stands there.
  const wood = (x, y) => { const a = calm ? 1 - Math.hypot((x - calm.x) / calm.rx, (y - calm.y) / calm.ry) : -1, top = 1 - y / (92 * u); return Math.max(a, top * 0.9) * 1.6 + (noise(x / (70 * u), y / (70 * u), 31) - 0.5) * 0.9; };
  const hamlets = [], ponds = [];
  for (let k = 0; k < 900 && hamlets.length < 13; k++) { const x = r() * W, y = r() * H, d = off(x, y); if (d < 50 * u || d > 92 * u || wet(x, y) < 44 * u || wood(x, y) > 0 || hamlets.some((h) => Math.hypot(h.x - x, h.y - y) < 150 * u)) continue; hamlets.push({ x, y, r: (24 + 13 * r()) * u, s: Math.floor(r() * 1e6) }); }
  for (let k = 0; k < 900 && ponds.length < 17; k++) { const near = k % 2 && hamlets.length ? hamlets[Math.floor(r() * hamlets.length)] : null, a = r() * TAU, x = near ? near.x + Math.cos(a) * 58 * u : r() * W, y = near ? near.y + Math.sin(a) * 40 * u : r() * H, w = (13 + 15 * r()) * u, h = w * (0.55 + 0.25 * r()); if (off(x, y) < 36 * u + h || wet(x, y) < 26 * u || wood(x, y) > 0.05 || ponds.some((p) => Math.hypot(p.x - x, p.y - y) < p.w + w + 16 * u) || hamlets.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + w * 0.8)) continue; ponds.push({ x, y, w, h, a: (r() - 0.5) * 0.7, s: Math.floor(r() * 1e6) }); }
  const things = [], free = (x, y, m) => off(x, y) > m && wet(x, y) > 7 * u && !ponds.some((p) => Math.hypot((x - p.x) / (p.w + 4 * u), (y - p.y) / (p.h + 4 * u)) < 1);
  for (const h of hamlets) {
    const q = rng(h.s), n = 5 + Math.floor(q() * 5), base = q() * 0.5 - 0.25; h.huts = [];
    for (let k = 0; k < 60 && h.huts.length < n; k++) { const a = q() * TAU, d = Math.sqrt(q()) * h.r, x = h.x + Math.cos(a) * d * 1.35, y = h.y + Math.sin(a) * d * 0.85; if (off(x, y) < 40 * u || h.huts.some((o) => Math.abs(o.x - x) < 17 * u && Math.abs(o.y - y) < 13 * u)) continue; const o = { t: 'hut', x, y, w: (12 + 7 * q()) * u, d: (8 + 3 * q()) * u, a: base + (q() > 0.75 ? 1.45 : 0) + (q() - 0.5) * 0.2, kind: q() < 0.56 ? 'thatch' : q() < 0.72 ? 'tin' : 'tile', s: Math.floor(q() * 1e6) }; h.huts.push(o); things.push(o); }
    for (let k = 0; k < 13; k++) { const a = q() * TAU, d = h.r * (0.95 + 0.6 * q()), x = h.x + Math.cos(a) * d * 1.35, y = h.y + Math.sin(a) * d * 0.95; if (!free(x, y, 42 * u) || h.huts.some((o) => Math.hypot(o.x - x, o.y - y) < 11 * u)) continue; things.push({ t: q() < 0.36 ? 'palm' : 'tree', x, y, r: (6 + 5 * q()) * u, s: Math.floor(q() * 1e6), k: q() }); }
  }
  // Trees along the road, along the river and here and there on the bunds.
  if (road) for (let s = 30 * u; s < road.n * road.step; s += (17 + 30 * r()) * u) { const i = Math.min(road.n - 3, Math.round(s / road.step)), dx = road.X[i + 2] - road.X[i], dy = road.Y[i + 2] - road.Y[i], L = Math.hypot(dx, dy) || 1, side = r() < 0.5 ? 1 : -1, o = side * (side > 0 ? 45 + 9 * r() : 48 + 9 * r()) * u, x = road.X[i] + (dy / L) * o, y = road.Y[i] - (dx / L) * o; if (r() < 0.62 && free(x, y, 41 * u)) things.push({ t: r() < 0.3 ? 'palm' : 'tree', x, y, r: (5.5 + 5 * r()) * u, s: Math.floor(r() * 1e6), k: r(), road: 1 }); }
  for (let k = 0; k < 150; k++) { const q = river[Math.floor(r() * river.length)], side = r() < 0.5 ? 1 : -1, x = q[0] + side * (q[2] + (9 + 12 * r()) * u), y = q[1] + r() * 6; if (r() < 0.5 && free(x, y, 42 * u)) things.push({ t: r() < 0.18 ? 'palm' : 'tree', x, y, r: (4 + 5 * r()) * u, s: Math.floor(r() * 1e6), k: r() }); }
  for (let k = 0; k < (W * H) / (5200 * u * u); k++) { const x = r() * W, y = r() * H; if (free(x, y, 44 * u) && wood(x, y) < -0.1 && noise(x / (120 * u), y / (120 * u), 77) > 0.42) things.push({ t: r() < 0.3 ? 'palm' : 'tree', x, y, r: (4 + 5.5 * r()) * u, s: Math.floor(r() * 1e6), k: r() }); }
  const cell = 13.5 * u; for (let j = -1; j < H / cell; j++) for (let i = -1; i < W / cell; i++) { const x = (i + 0.5 + (hash(i, j, 5) - 0.5) * 1.1) * cell, y = (j + 0.5 + (hash(i, j, 6) - 0.5) * 1.1) * cell, w = wood(x, y); if (w > 0.12 * hash(i, j, 8) && off(x, y) > 41 * u && wet(x, y) > 4 * u) things.push({ t: 'wood', x, y, r: (9 + 6 * hash(i, j, 7)) * u, s: (i + 40) * 977 + j * 31, k: hash(i, j, 9), deep: clamp(w, 0, 1) }); }
  things.sort((a, b) => a.y - b.y);
  return { off, wet, wood, river, hamlets, ponds, things };
}

// ---- the brush
const poly = (c, p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); };
/** A closed shape whose sides wander the way a loaded brush does. */
function wobble(p, amp, s) { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 13)); for (let k = 0; k < n; k++) { const t = k / n; out.push([mix(a[0], b[0], t) + (hash(i * 9 + k, s, 1) - 0.5) * amp, mix(a[1], b[1], t) + (hash(i * 9 + k, s, 2) - 0.5) * amp]); } } return out; }
const blob = (x, y, rx, ry, s, n = 9, rough = 0.3, a0 = 0) => { const p = [], ca = Math.cos(a0), sa = Math.sin(a0); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 - rough / 2 + rough * hash(i, s, 3), X = Math.cos(a) * rx * k, Y = Math.sin(a) * ry * k; p.push([x + X * ca - Y * sa, y + X * sa + Y * ca]); } return p; };
/** One dab: blunt where the brush lands, thin where it lifts. */
function dab(c, x, y, len, w, a) { const ca = Math.cos(a), sa = Math.sin(a), h = w / 2; c.beginPath(); c.moveTo(x - sa * h * 0.7, y + ca * h * 0.7); c.lineTo(x + sa * h, y - ca * h); c.lineTo(x + ca * len * 0.6 + sa * h * 0.8, y + sa * len * 0.6 - ca * h * 0.8); c.lineTo(x + ca * len, y + sa * len); c.lineTo(x + ca * len * 0.5 - sa * h, y + sa * len * 0.5 + ca * h); c.closePath(); c.fill(); }

function fields(c, P, L, { W, H, u, name }) {
  c.fillStyle = L.ground; c.fillRect(0, 0, W, H);
  const cw = 62 * u, ch = 37 * u, th = -0.13, co = Math.cos(th), si = Math.sin(th), nx = Math.ceil(W / cw) + 7, ny = Math.ceil((H + W * 0.16) / ch) + 7;
  const V = (i, j) => { const x = (i - 3) * cw + (hash(i, j, 11) - 0.5) * cw * 0.3, y = (j - 4) * ch + (hash(i, j, 12) - 0.5) * ch * 0.34, X = x * co - y * si, Y = x * si + y * co + W * 0.07; return [X + (noise(X / (210 * u), Y / (210 * u), 21) - 0.5) * 78 * u, Y + (noise(X / (230 * u), Y / (230 * u), 22) - 0.5) * 84 * u]; };
  const taken = new Set(); c.lineJoin = 'round';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (taken.has(j * 999 + i)) continue; let wide = 1; if (hash(i, j, 13) < 0.3 && i < nx - 1) { wide = 2; taken.add(j * 999 + i + 1); }
    const q = [V(i, j), V(i + wide, j), V(i + wide, j + 1), V(i, j + 1)], split = hash(i, j, 14) < 0.24 ? 2 : 1;
    for (let z = 0; z < split; z++) {
      const f = z / split, g = (z + 1) / split, A = [mix(q[0][0], q[1][0], f), mix(q[0][1], q[1][1], f)], B = [mix(q[0][0], q[1][0], g), mix(q[0][1], q[1][1], g)], C = [mix(q[3][0], q[2][0], g), mix(q[3][1], q[2][1], g)], D = [mix(q[3][0], q[2][0], f), mix(q[3][1], q[2][1], f)], cx = (A[0] + B[0] + C[0] + D[0]) / 4, cy = (A[1] + B[1] + C[1] + D[1]) / 4;
      if (cx < -80 * u || cx > W + 80 * u || cy < -60 * u || cy > H + 60 * u) continue;
      const s = i * 131 + j * 17 + z * 7, zone = noise(cx / (190 * u), cy / (190 * u), 41), high = clamp(1 - cy / H, 0, 1), v = hash(i, j, 15 + z) * 0.62 + zone * 0.5 - 0.06, kind = v < 0.5 ? 'a' : v < 0.7 ? 'b' : v < 0.7 + 0.1 + high * 0.14 ? 'c' : 'd', set = L[kind], t = hash(i, j, 18 + z);
      let col = lerp(rgb(set[0]), rgb(t < 0.5 ? set[1] : set[2]), Math.abs(t - 0.5) * 2); col = shade(col, (noise(cx / (300 * u), cy / (260 * u), 43) - 0.5) * 0.34);
      const inset = 1.5 * u, p = wobble([A, B, C, D].map(([x, y]) => { const d = Math.hypot(cx - x, cy - y) || 1; return [x + ((cx - x) / d) * inset * 1.5, y + ((cy - y) / d) * inset * 1.5]; }), 2.1 * u, s);
      const flood = name === 'monsoon' && (kind === 'a' || (kind === 'c' && t > 0.5)); poly(c, p); c.fillStyle = css(col); c.fill(); c.save(); c.clip();
      const along = Math.atan2(B[1] - A[1], B[0] - A[0]), wdt = Math.hypot(B[0] - A[0], B[1] - A[1]), hgt = Math.hypot(D[0] - A[0], D[1] - A[1]), dir = wdt >= hgt ? along : Math.atan2(D[1] - A[1], D[0] - A[0]), span = Math.max(wdt, hgt) * 0.62 + 8 * u, deep = Math.min(wdt, hgt) * 0.62 + 6 * u, ca = Math.cos(dir), sa = Math.sin(dir), at = (a, b) => [cx + a * ca - b * sa, cy + a * sa + b * ca];
      // broad wet strokes first
      for (let k = 0; k < 6; k++) { const [x, y] = at((hash(s, k, 1) - 0.75) * span * 1.6, (hash(s, k, 2) - 0.5) * deep * 2); c.fillStyle = css(shade(col, (hash(s, k, 3) - 0.5) * 0.36), 0.5); dab(c, x, y, span * (0.7 + hash(s, k, 4)), (4 + 5 * hash(s, k, 5)) * u, dir + (hash(s, k, 6) - 0.5) * 0.12); }
      if (flood) { // standing water holds the sky, with seedlings in lines
        c.fillStyle = css(rgb(L.water[1]), 0.5); for (let k = 0; k < 3; k++) { const [x, y] = at((hash(s, k, 7) - 0.7) * span, (hash(s, k, 8) - 0.5) * deep * 1.5); dab(c, x, y, span * (0.5 + 0.6 * hash(s, k, 9)), (1.6 + 2.8 * hash(s, k, 10)) * u, dir); }
      }
      const gap = (kind === 'c' ? 3.4 : flood ? 4.3 : 3.7) * u, rowCol = kind === 'c' ? shade(col, -0.3) : rgb(L.row), dark = kind === 'c' ? shade(col, 0.2) : rgb(L.dark);
      for (let b = -deep; b < deep; b += gap) { const n = Math.round(b / gap); for (let a = -span + hash(s, n, 20) * 9 * u; a < span; ) { const len = (5 + 15 * hash(s, n, Math.round(a) + 60)) * u, [x, y] = at(a, b + (hash(s, Math.round(a), 23) - 0.5) * 1.1 * u); c.fillStyle = css(n & 1 ? rowCol : dark, (n & 1 ? 0.34 : 0.3) * (flood ? 1.5 : 1)); dab(c, x, y, len, (1.1 + 0.8 * hash(s, n, 24)) * u, dir + (hash(s, Math.round(a), 25) - 0.5) * 0.08); a += len + (flood ? 3.5 : 1 + 6 * hash(s, n, Math.round(a) + 90)) * u; } }
      if (name === 'winter' && kind === 'a' && t > 0.55) for (let k = 0; k < 7; k++) { const [x, y] = at((hash(s, k, 31) - 0.5) * span * 1.5, (hash(s, k, 32) - 0.5) * deep * 1.4); c.fillStyle = 'rgb(40 38 24 / .3)'; dab(c, x + 1.4 * u, y + 1.2 * u, 4 * u, 3 * u, 0.4); c.fillStyle = css(shade(rgb(L.row), 0.1), 0.95); poly(c, blob(x, y, 2 * u, 1.8 * u, s + k, 6)); c.fill(); } // sheaves
      c.restore();
      // the bund: lit on the side that faces the light, dark in its own shade
      c.lineWidth = 1.5 * u; c.strokeStyle = 'rgb(22 30 20 / .34)'; c.beginPath(); c.moveTo(...p[0]); for (let k = 1; k < p.length * 0.5; k++) c.lineTo(...p[k]); c.stroke(); c.lineWidth = 1.1 * u; c.strokeStyle = css(shade(rgb(L.ground), 0.42), 0.55); c.beginPath(); for (let k = Math.floor(p.length * 0.5); k < p.length; k++) c.lineTo(...p[k]); c.stroke();
    }
  }
}

function water(c, P, L, { u, name, H }) {
  const ribbon = (grow, fill) => { c.beginPath(); P.river.forEach(([x, y, w], i) => c.lineTo(x - w - grow - (hash(i, 1, 51) - 0.5) * 5 * u, y)); [...P.river].reverse().forEach(([x, y, w], i) => c.lineTo(x + w + grow + (hash(i, 2, 51) - 0.5) * 5 * u, y)); c.closePath(); c.fillStyle = fill; c.fill(); };
  ribbon(11 * u, css(shade(rgb(L.grass), -0.25))); ribbon(5.5 * u, L.bank); const slim = (L.river - 1) * 12 * u; ribbon(slim, css(rgb(L.water[0])));
  const R = P.river; for (let i = 0; i < R.length * 5; i++) { const [x, y, w] = R[Math.floor(hash(i, 3, 52) * R.length)], k = Math.min(R.length - 1, Math.max(1, Math.round((y + 60) / 6))), a = Math.atan2(12, R[Math.min(R.length - 1, k + 1)][0] - R[k - 1][0]), o = (hash(i, 4, 52) - 0.5) * 1.7 * (w + slim); c.fillStyle = css(o < 0 ? shade(rgb(L.water[0]), -0.28) : rgb(L.water[1]), 0.34); dab(c, x + o, y, (12 + 26 * hash(i, 5, 52)) * u, (1.2 + 2.8 * hash(i, 6, 52)) * u, a + (hash(i, 7, 52) - 0.5) * 0.12); }
  if (name === 'summer' || name === 'winter') for (let i = 0; i < 60; i++) { const [x, y, w] = R[Math.floor(hash(i, 3, 53) * R.length)]; c.fillStyle = css(shade(rgb(L.bank), 0.25), 0.7); dab(c, x + (hash(i, 4, 53) - 0.5) * 1.5 * w, y, (10 + 18 * hash(i, 5, 53)) * u, (2 + 3 * hash(i, 6, 53)) * u, 1.5 + (hash(i, 7, 53) - 0.5) * 0.4); }
  for (const p of P.ponds) {
    const low = name === 'summer' ? 0.74 : name === 'monsoon' ? 1.06 : 0.94, rim = blob(p.x, p.y, p.w + 5 * u, p.h + 5 * u, p.s, 11, 0.16, p.a), bank = blob(p.x, p.y, p.w + 2 * u, p.h + 2 * u, p.s, 11, 0.16, p.a), w = blob(p.x + u, p.y + u, p.w * low, p.h * low, p.s, 11, 0.16, p.a);
    poly(c, rim); c.fillStyle = css(shade(rgb(L.grass), -0.2)); c.fill(); poly(c, bank); c.fillStyle = L.bank; c.fill(); poly(c, w); c.fillStyle = css(shade(rgb(L.water[0]), -0.1)); c.fill(); c.save(); c.clip();
    c.fillStyle = css(shade(rgb(L.water[0]), -0.45), 0.6); for (let k = 0; k < 5; k++) dab(c, p.x - p.w * (1 - 0.2 * k), p.y - p.h * 0.95 + k * 1.6 * u, p.w * 1.5, 3.2 * u, p.a);
    for (let k = 0; k < 9; k++) { c.fillStyle = css(rgb(L.water[1]), 0.3 + 0.35 * hash(k, p.s, 61)); dab(c, p.x + (hash(k, p.s, 62) - 0.6) * p.w * 1.2, p.y + (0.05 + 0.75 * hash(k, p.s, 63)) * p.h, p.w * (0.3 + 0.7 * hash(k, p.s, 64)), (1 + 2.4 * hash(k, p.s, 65)) * u, p.a); }
    c.fillStyle = 'rgb(240 244 228 / .72)'; dab(c, p.x + p.w * 0.12, p.y + p.h * 0.34, p.w * 0.5, 1.5 * u, p.a); dab(c, p.x + p.w * 0.3, p.y + p.h * 0.52, p.w * 0.3, 1.1 * u, p.a);
    if (hash(1, p.s, 66) < 0.55) for (let k = 0; k < 8; k++) { c.fillStyle = css(shade(rgb(L.grass), k % 2 ? 0.1 : -0.15), 0.9); poly(c, blob(p.x - p.w * (0.35 + 0.45 * hash(k, p.s, 67)), p.y + p.h * (hash(k, p.s, 68) - 0.35), 2.6 * u, 1.8 * u, k + p.s, 6)); c.fill(); }
    c.restore();
  }
}

const SHADE = 'rgb(18 30 26 / .36)';
function yard(c, P, L, u) {
  for (const h of P.hamlets) {
    poly(c, blob(h.x, h.y, h.r * 1.75, h.r * 1.15, h.s, 13, 0.4)); c.fillStyle = css(shade(rgb(L.grass), -0.12)); c.fill(); poly(c, blob(h.x, h.y, h.r * 1.4, h.r * 0.88, h.s + 3, 13, 0.36)); c.fillStyle = css(lerp(rgb('#b98d63'), rgb(L.ground), 0.3)); c.fill();
    for (let k = 0; k < 16; k++) { c.fillStyle = css(shade(rgb('#b98d63'), (hash(k, h.s, 71) - 0.5) * 0.4), 0.45); dab(c, h.x + (hash(k, h.s, 72) - 0.6) * h.r * 2, h.y + (hash(k, h.s, 73) - 0.5) * h.r * 1.4, 16 * u, 3.4 * u, (hash(k, h.s, 74) - 0.5) * 0.7); }
  }
}
function hut(c, o, u) {
  const q = rng(o.s), ca = Math.cos(o.a), sa = Math.sin(o.a), W = o.w / 2 + 1.6 * u, D = o.d / 2 + 1.4 * u, up = 5.5 * u, at = (x, y, z = 0) => [o.x + x * ca - y * sa, o.y + x * sa + y * ca - z], roof = [at(-W, -D, up), at(W, -D, up), at(W, D, up), at(-W, D, up)];
  c.fillStyle = SHADE; poly(c, [...roof.map(([x, y]) => [x + 8 * u, y + 10 * u])]); c.fill();
  const wall = [at(-o.w / 2, -o.d / 2), at(o.w / 2, -o.d / 2), at(o.w / 2, o.d / 2), at(-o.w / 2, o.d / 2)]; c.fillStyle = '#8a5f42'; poly(c, [...wall]); c.fill(); poly(c, [roof[3], roof[2], wall[2], wall[3]]); c.fillStyle = q() < 0.4 ? '#c9b893' : '#9f6f4c'; c.fill(); { const [x, y] = at(o.w * 0.1, o.d / 2); c.fillStyle = '#2c241c'; c.fillRect(x - u, y - 3.4 * u, 2.4 * u, 3.4 * u); }
  const hip = o.kind === 'thatch' ? 0.45 : 0, a = at(-W * (1 - hip), 0, up + 4.4 * u), b = at(W * (1 - hip), 0, up + 4.4 * u), base = o.kind === 'thatch' ? rgb(q() < 0.5 ? '#a98a55' : '#96794a') : o.kind === 'tin' ? rgb(q() < 0.6 ? '#94a29d' : '#7f8f8c') : rgb('#a55c40');
  const lit = (nx, ny) => (nx * ca - ny * sa) * -0.5 + (nx * sa + ny * ca) * -0.86, facet = (p, k) => { poly(c, p); c.fillStyle = css(shade(base, k > 0 ? k * 0.32 : k * 0.46)); c.fill(); };
  facet([roof[0], roof[1], b, a], lit(0, -1)); facet([roof[2], roof[3], a, b], lit(0, 1)); if (hip) { facet([roof[1], roof[2], b], lit(1, 0)); facet([roof[3], roof[0], a], lit(-1, 0)); }
  c.lineWidth = 0.7 * u; const n = o.kind === 'tin' ? 7 : 9; for (let k = 1; k < n; k++) { const t = k / n; for (const [e, f] of [[roof[0], roof[1]], [roof[3], roof[2]]]) { c.strokeStyle = k % 2 ? 'rgb(30 24 14 / .26)' : 'rgb(255 240 200 / .24)'; c.beginPath(); c.moveTo(mix(a[0], b[0], t), mix(a[1], b[1], t)); c.lineTo(mix(e[0], f[0], t), mix(e[1], f[1], t)); c.stroke(); } }
  if (o.kind === 'tin' && q() < 0.7) { c.fillStyle = 'rgb(140 74 44 / .55)'; const t = q(); dab(c, mix(a[0], roof[1][0], t), mix(a[1], roof[1][1], 0.6), 6 * u, 3 * u, o.a + 1.2); }
  c.lineWidth = 1.1 * u; c.strokeStyle = o.kind === 'thatch' ? '#6f5530' : 'rgb(40 36 30 / .5)'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
}
function tree(c, o, L, name, u) {
  const wood = o.t === 'wood', r = o.r, s = o.s, bloom = name === 'spring' && !wood && o.k < 0.34, bare = name === 'winter' && !wood && o.k < 0.14; let T = (wood ? L.forest : L.tree).map(rgb);
  if (bloom) T = ['#6f2418', '#a83a22', '#cb5a38'].map(rgb); else if (!wood) { const k = (o.k - 0.5) * 0.3; T = T.map((t) => shade(t, k)); } else T = T.map((t) => shade(t, -0.1 - 0.2 * o.deep + (o.k - 0.5) * 0.12));
  if (bare) { c.strokeStyle = 'rgb(52 42 34 / .75)'; for (let k = 0; k < 9; k++) { const a = -2.9 + k * 0.33, l = r * (0.7 + 0.4 * hash(k, s, 81)); c.lineWidth = 0.9 * u; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + Math.cos(a) * l * 0.5, o.y + Math.sin(a) * l * 0.5 - 2 * u); c.lineTo(o.x + Math.cos(a + 0.2) * l, o.y + Math.sin(a) * l - 3 * u); c.stroke(); } return; }
  const y = o.y - r * 0.55; if (!wood) { c.fillStyle = '#3a2c20'; c.fillRect(o.x - 0.9 * u, o.y - r * 0.4, 1.8 * u, r * 0.55); }
  poly(c, blob(o.x + r * 0.06, y + r * 0.08, r, r * 0.86, s, 10, 0.34)); c.fillStyle = css(T[0]); c.fill(); c.fillStyle = css(T[1]);
  for (let k = 0; k < 6; k++) { const a = hash(k, s, 82) * TAU, d = r * 0.42; poly(c, blob(o.x - r * 0.14 + Math.cos(a) * d, y - r * 0.16 + Math.sin(a) * d * 0.8, r * (0.32 + 0.16 * hash(k, s, 83)), r * 0.32, s + k, 6, 0.4)); c.fill(); }
  c.fillStyle = css(T[2], wood ? 0.62 : 0.95); for (let k = 0; k < 5; k++) { poly(c, blob(o.x - r * (0.5 - 0.62 * hash(k, s, 84)), y - r * (0.52 - 0.5 * hash(k, s, 85)), r * (0.14 + 0.13 * hash(k, s, 86)), r * 0.15, s + k * 3, 5, 0.5)); c.fill(); }
}
function palm(c, o, L, u) {
  const h = o.r * 2 + 5 * u, bend = (hash(1, o.s, 91) - 0.5) * 7 * u, x = o.x + bend, y = o.y - h, R = o.r * 0.95 + 2.4 * u, T = L.tree.map((t) => lerp(rgb(t), [118, 122, 84], 0.25));
  c.strokeStyle = '#4a3a2b'; c.lineWidth = 1.9 * u; c.beginPath(); c.moveTo(o.x, o.y); c.quadraticCurveTo(o.x, o.y - h * 0.6, x, y); c.stroke(); c.strokeStyle = 'rgb(214 190 150 / .45)'; c.lineWidth = 0.7 * u; c.beginPath(); c.moveTo(o.x - 0.6 * u, o.y); c.quadraticCurveTo(o.x - 0.6 * u, o.y - h * 0.6, x - 0.6 * u, y); c.stroke();
  for (const [layer, k] of [[0, 1], [1, 0.9], [2, 0.66]]) { const n = 11 - layer * 2; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(i, o.s, 92 + layer) * 0.5, l = R * k * (0.8 + 0.35 * hash(i, o.s, 95)), ex = x + Math.cos(a) * l - layer * 0.9 * u, ey = y + Math.sin(a) * l * 0.82 + 2.4 * u - layer * 1.5 * u, px = -Math.sin(a) * l * 0.2, py = Math.cos(a) * l * 0.2; c.fillStyle = css(T[layer]); c.beginPath(); c.moveTo(x, y); c.lineTo(mix(x, ex, 0.55) + px, mix(y, ey, 0.5) + py - 1.2 * u); c.lineTo(ex, ey); c.lineTo(mix(x, ex, 0.55) - px, mix(y, ey, 0.5) - py - 1.2 * u); c.closePath(); c.fill(); } }
}
function growth(c, P, L, o) {
  const { u, name } = o; c.fillStyle = SHADE; // shadows first, all falling the same way
  for (const t of P.things) { if (t.t === 'hut') continue; if (t.t === 'palm') { const h = t.r * 2 + 5 * u, X = t.x + h * 0.62, Y = t.y + h * 0.4; c.lineWidth = 1.5 * u; c.strokeStyle = SHADE; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(X, Y); c.stroke(); for (let i = 0; i < 9; i++) dab(c, X, Y, t.r * 1.15, 2.6 * u, (i / 9) * TAU); } else { poly(c, blob(t.x + t.r * 0.62, t.y + t.r * 0.3, t.r * 1.05, t.r * 0.72, t.s, 10, 0.34)); c.fill(); } }
  for (const t of P.things) t.t === 'hut' ? hut(c, t, u) : t.t === 'palm' ? palm(c, t, L, u) : tree(c, t, L, name, u);
}
function plumes(c, P, o) { // kash, the white grass of October
  const { u, road } = o, tuft = (x, y, s) => { for (let k = 0; k < 7; k++) { const a = -1.57 + (hash(k, s, 101) - 0.35) * 0.9, l = (8 + 7 * hash(k, s, 102)) * u; c.strokeStyle = 'rgb(120 128 72 / .8)'; c.lineWidth = 0.7 * u; c.beginPath(); c.moveTo(x + (k - 3) * 1.1 * u, y); c.lineTo(x + (k - 3) * 1.1 * u + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); c.fillStyle = k % 2 ? 'rgb(228 226 212 / .92)' : 'rgb(206 204 188 / .9)'; dab(c, x + (k - 3) * 1.1 * u + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, l * 0.75, 2.1 * u, a); } };
  for (let i = 0; i < 520; i++) { const q = P.river[Math.floor(hash(i, 1, 103) * P.river.length)], side = hash(i, 2, 103) < 0.5 ? -1 : 1, x = q[0] + side * (q[2] + (3 + 13 * hash(i, 3, 103) ** 2) * u), y = q[1] + 6 * hash(i, 4, 103); if (P.off(x, y) > 40 * u && noise(x / (40 * u), y / (40 * u), 104) > 0.3) tuft(x, y, i); }
  if (road) for (let i = 0; i < 760; i++) { const k = Math.floor(hash(i, 5, 103) * (road.n - 3)), dx = road.X[k + 2] - road.X[k], dy = road.Y[k + 2] - road.Y[k], l = Math.hypot(dx, dy) || 1, side = hash(i, 6, 103) < 0.5 ? -1 : 1, d = side * (42 + 6 * hash(i, 7, 103)) * u, x = road.X[k] + (dy / l) * d, y = road.Y[k] - (dx / l) * d; if (noise(x / (60 * u), y / (60 * u), 105) > 0.52 && P.off(x, y) > 39 * u && P.wood(x, y) < 0) tuft(x, y, i + 500); }
}

/** Brick-red earth, tar, and the painter's own white lines. `chalk` is the paved shoulder on the left, where marks are made. */
export function road(c, L, { u, road: R, name, P }) {
  const N = R.n, walk = (off, step, f, from = 0, to = N) => { for (let i = Math.max(2, from); i < Math.min(N - 3, to); i += step) { const dx = R.X[i + 2] - R.X[i - 2], dy = R.Y[i + 2] - R.Y[i - 2], l = Math.hypot(dx, dy) || 1, o = typeof off === 'function' ? off(i) : off; f(R.X[i] + (dy / l) * o, R.Y[i] - (dx / l) * o, Math.atan2(dy, dx), i); } };
  const line = (off, w, col, step = 3) => { c.beginPath(); let first = true; walk(off, step, (x, y) => { first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }, { half, shoulder } = R; c.lineCap = 'butt'; c.lineJoin = 'round';
  const wetTar = name === 'monsoon', brick = BRICK.map(rgb).map((b) => (wetTar ? shade(b, -0.2) : name === 'winter' ? lerp(b, [170, 150, 128], 0.22) : b));
  // grass creeping in, then the earth in loose dabs along the way the carts go
  for (let i = 0; i < N * 1.1; i++) { const k = 2 + Math.floor(hash(i, 1, 111) * (N - 6)), side = hash(i, 2, 111) < 0.5, o = side ? half + shoulder + 13 * u : -half - 15 * u; walk(o + (hash(i, 3, 111) - 0.5) * 9 * u, 1, (x, y, a) => { c.fillStyle = css(shade(rgb(L.grass), (hash(i, 4, 111) - 0.6) * 0.5), 0.9); dab(c, x, y, (5 + 8 * hash(i, 5, 111)) * u, 3.4 * u, a + (hash(i, 6, 111) - 0.5) * 1.2); }, k, k + 1); }
  line(-2 * u + shoulder / 2, (half + 9.5 * u) * 2 + shoulder, css(brick[2])); line(-1.6 * u + shoulder / 2, (half + 8 * u) * 2 + shoulder, css(brick[0]));
  for (let i = 0; i < N * 2.2; i++) { const k = 2 + Math.floor(hash(i, 1, 112) * (N - 6)), side = hash(i, 2, 112) < 0.45, q = hash(i, 3, 112), o = side ? half + shoulder + (1 + 11 * q) * u : -half - (1 + 14 * q) * u; walk(o, 1, (x, y, a) => { c.fillStyle = css(brick[Math.floor(hash(i, 4, 112) * 4)], 0.6); dab(c, x, y, (6 + 16 * hash(i, 5, 112)) * u, (1.6 + 2.6 * hash(i, 6, 112)) * u, a + (hash(i, 7, 112) - 0.5) * 0.25 + (hash(i, 8, 112) < 0.5 ? Math.PI : 0)); }, k, k + 1); }
  for (let i = 0; i < N * 0.5; i++) { const k = 2 + Math.floor(hash(i, 1, 113) * (N - 6)), o = -half - (3 + 11 * hash(i, 3, 113)) * u; walk(o, 1, (x, y) => { c.fillStyle = hash(i, 4, 113) < 0.5 ? 'rgb(60 26 18 / .5)' : 'rgb(236 206 180 / .5)'; c.fillRect(x, y, 1.3 * u, 1.1 * u); }, k, k + 1); }
  // tar, in passes
  const tar = wetTar ? [40, 43, 41] : [52, 51, 46]; line(shoulder / 2 - 1.2 * u, half * 2 + shoulder + 1.2 * u, 'rgb(20 18 15 / .5)'); line(half + shoulder / 2, shoulder + u, css(shade(tar, 0.1))); line(0, half * 2, css(tar));
  for (let i = 0; i < N * 2.4; i++) { const k = 2 + Math.floor(hash(i, 1, 114) * (N - 6)), o = -half + hash(i, 2, 114) * (half * 2 + shoulder - 1.5 * u) + 0.8 * u; walk(o, 1, (x, y, a) => { c.fillStyle = css(shade(tar, hash(i, 3, 114) < 0.5 ? 0.17 : -0.5), 0.34); dab(c, x, y, (9 + 24 * hash(i, 4, 114)) * u, (1 + 2 * hash(i, 5, 114)) * u, a); }, k, k + 1); }
  for (const o of [-0.62, -0.3, 0.3, 0.62]) line(half * o, 1.6 * u, 'rgb(16 15 13 / .26)');
  if (wetTar) for (let i = 0; i < N * 0.22; i++) { const k = 2 + Math.floor(hash(i, 1, 115) * (N - 6)); walk((hash(i, 2, 115) - 0.5) * half * 1.7, 1, (x, y, a) => { c.fillStyle = 'rgb(176 200 190 / .3)'; dab(c, x, y, (8 + 18 * hash(i, 4, 115)) * u, 1.5 * u, a); }, k, k + 1); }
  // bridge walls where the river goes under
  for (let i = 0; i < N; i++) { const w = P.wet(R.X[i], R.Y[i]); if (w > 0) continue; let j = i; while (j < N && P.wet(R.X[j], R.Y[j]) <= 0) j++; const a = Math.max(3, i - Math.round((9 * u) / R.step)), b = Math.min(N - 4, j + Math.round((9 * u) / R.step)); for (const o of [half + shoulder + 3 * u, -half - 3 * u]) { c.lineWidth = 6 * u; c.strokeStyle = 'rgb(18 26 24 / .4)'; c.beginPath(); walk(o - 2 * u, 2, (x, y) => c.lineTo(x + 2 * u, y + 3.4 * u), a, b); c.stroke(); let n = 0; for (let q = a; q < b; q += Math.max(2, Math.round((6 * u) / R.step)), n++) { c.lineWidth = 4.4 * u; c.strokeStyle = n % 2 ? '#2a2925' : '#dfe3d8'; c.beginPath(); walk(o, 1, (x, y) => c.lineTo(x, y), q, q + Math.round((6 * u) / R.step) + 1); c.stroke(); } } i = j; }
  // edge lines, worn thin in places, and a centre line where one dash and one gap make 500 m
  const worn = (o, w, col, from = 0, to = N, d = 5) => { for (let i = from; i < to; i += d) { const k = hash(i, Math.round(o * 10), 116); if (k < 0.05) continue; c.lineWidth = w * (0.75 + 0.4 * k); c.strokeStyle = `rgb(${col} / ${0.6 + 0.35 * k})`; c.beginPath(); walk(o, 1, (x, y) => c.lineTo(x, y), i, i + d + 1); c.stroke(); } };
  worn(half - 1.8 * u, 1.3 * u, '229 232 220'); worn(-half + 1.8 * u, 1.3 * u, '229 232 220');
  if (R.dash) for (let k = 0; ; k++) { const a = R.s0 - R.dash.off + k * R.dash.len * 2, b = a + R.dash.len; if (a > R.total) break; if (b < 6) continue; worn(0, 1.7 * u, '233 235 222', Math.max(2, Math.round(a / R.step)), Math.round(b / R.step), 4); }
}

let bristle = null;
/** A tile of dry-brush streaks laid over everything at the end, so the whole sheet is one painting. */
function brush(make) {
  if (bristle) return bristle; const S = 640, t = make(S, S), c = t.getContext('2d'); c.fillStyle = 'rgb(128 128 128)'; c.fillRect(0, 0, S, S); const r = rng(5);
  for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S, l = 26 + 90 * r(), a = -0.16 + (r() - 0.5) * 0.5, up = r() < 0.5, n = 3 + Math.floor(r() * 4); for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx > S + 120 || x + dx < -120 || y + dy > S + 60 || y + dy < -60) continue; for (let k = 0; k < n; k++) { c.strokeStyle = up ? `rgb(214 214 214 / ${0.1 + 0.13 * hash(i, k, 1)})` : `rgb(48 48 48 / ${0.09 + 0.12 * hash(i, k, 1)})`; c.lineWidth = 0.7 + 1.5 * hash(i, k, 2); c.beginPath(); c.moveTo(x + dx + hash(i, k, 3) * 9, y + dy + k * 2.3); c.lineTo(x + dx + Math.cos(a) * l * (0.8 + 0.3 * hash(i, k, 4)), y + dy + k * 2.3 + Math.sin(a) * l); c.stroke(); } } }
  return (bristle = t);
}

function finish(c, P, L, { W, H, u, name, make, calm }) {
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.62; c.scale(u, u); c.fillStyle = c.createPattern(brush(make), 'repeat'); c.fillRect(0, 0, W / u, H / u); c.restore();
  if (name === 'winter') for (let i = 0; i < 26; i++) { const x = hash(i, 1, 121) * W, y = hash(i, 2, 121) * H, rx = (160 + 260 * hash(i, 3, 121)) * u, ry = rx * 0.17; c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgb(230 234 224 / .17)'); g.addColorStop(1, 'rgb(230 234 224 / 0)'); c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore(); }
  if (L.wash) { c.fillStyle = css(rgb(L.wash[0]), L.wash[1]); c.fillRect(0, 0, W, H); }
  // The light comes from the upper left and the far corners fall away, so that the lamps are the brightest thing on the sheet.
  c.save(); c.globalCompositeOperation = 'multiply'; const v = c.createLinearGradient(0, 0, W * 0.4, H); v.addColorStop(0, 'rgb(250 244 226)'); v.addColorStop(1, 'rgb(196 204 192)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  if (calm) { c.save(); c.translate(calm.x, calm.y); c.scale(calm.rx * 1.12, calm.ry * 1.12); const g = c.createRadialGradient(0, 0, 0.3, 0, 0, 1); g.addColorStop(0, 'rgb(118 132 124)'); g.addColorStop(1, 'rgb(255 255 255)'); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); c.restore(); }
  c.restore();
}

/** Paint one season. `make(w, h)` gives a blank canvas; `bare` is called with the land before the road goes down. */
export function paint(c, opts) {
  const { name, k } = opts, L = LOOK[name], P = (opts.plan ||= plan(opts)), o = { ...opts, P }; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  fields(c, P, L, o); water(c, P, L, o); yard(c, P, L, o.u);
  if (opts.bare) { c.save(); growth(c, P, L, o); if (name === 'autumn') plumes(c, P, o); finish(c, P, L, o); c.restore(); return; }
  if (o.road) road(c, L, o); growth(c, P, L, o); if (name === 'autumn') plumes(c, P, o); finish(c, P, L, o);
}
/** Two seasons and how far between them a day is. */
const YEAR = [[-15, 4 - 4], [15, 0], [78, 1], [138, 2], [205, 3], [250, 3], [292, 4], [350, 0], [380, 0]];
export function season(t) {
  const d = new Date(t), day = (t - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5; for (let i = 1; i < YEAR.length; i++) if (day <= YEAR[i][0]) { const [a, x] = YEAR[i - 1], [b, y] = YEAR[i]; return { from: x, to: y, mix: x === y ? 0 : smooth((day - a) / (b - a)) }; } return { from: 0, to: 0, mix: 0 };
}
