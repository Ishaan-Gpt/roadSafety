// The road as a line you could walk: it folds back and forth across the page with real bends, and every kilometre takes the
// same length of paint. Everything on the map asks this file where a kilometre is and which way the road is facing there.
import { clamp } from './util.js';

const STEP = 2;

/** One folded centre line. It comes in over the top edge at `start`, runs `rows` rows between x0 and x1, and leaves the page. */
function line({ x0, x1, y0, y1, rows, start, W, H, u, wide }) {
  const pts = [], pitch = rows > 1 ? (y1 - y0) / (rows - 1) : 0, R = pitch / 2, xl = x0 + R, xr = x1 - R, put = (x, y) => pts.push([x, y]);
  start = Math.min(start, xr - 74 * u); // the way in has to end before the first bend begins
  const a = [start - 58 * u, -70 * u], b = [start - 74 * u, y0 * 0.62], c = [start - 46 * u, y0], d = [start + 70 * u, y0];
  for (let i = 0; i <= 60; i++) { const t = i / 60, q = 1 - t; put(q ** 3 * a[0] + 3 * q * q * t * b[0] + 3 * q * t * t * c[0] + t ** 3 * d[0], q ** 3 * a[1] + 3 * q * q * t * b[1] + 3 * q * t * t * c[1] + t ** 3 * d[1]); }
  const sag = (r, x) => { const e = 90 * u, w = Math.min(1, Math.max(0, (x - xl) / e)) * Math.min(1, Math.max(0, (xr - x) / e)), s = w * w * (3 - 2 * w); return s * wide * (Math.sin(x / (118 * u) + r * 2.1) + 0.5 * Math.sin(x / (61 * u) + r * 4.7)); };
  let leadEnd = pts.length - 1, lastAt = 0;
  for (let r = 0; r < rows; r++) {
    const right = r % 2 === 0, y = y0 + r * pitch, from = r === 0 ? d[0] : right ? xl : xr, last = r === rows - 1, to = last ? (right ? W + 80 * u : -80 * u) : right ? xr : xl, n = Math.max(2, Math.ceil(Math.abs(to - from) / 4)), soft = r === 0 ? 60 * u : 0;
    if (last) lastAt = pts.length;
    for (let i = 1; i <= n; i++) { const x = from + ((to - from) * i) / n, k = soft ? clamp(Math.abs(x - from) / soft, 0, 1) : 1; put(x, y + sag(r, x) * k); }
    if (!last) { const cx = right ? xr : xl, cy = y + R, m = Math.ceil((Math.PI * R) / 4); for (let i = 1; i <= m; i++) { const t = (Math.PI * i) / m; put(cx + (right ? 1 : -1) * Math.sin(t) * R * 1.04, cy - Math.cos(t) * R); } }
  }
  return { pts, leadEnd, lastAt, right: rows % 2 === 1 };
}
function measure(l) {
  const S = [0]; for (let i = 1; i < l.pts.length; i++) S.push(S[i - 1] + Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]));
  const total = S.at(-1), n = Math.floor(total / STEP) + 1, X = new Float32Array(n), Y = new Float32Array(n); let j = 0;
  for (let i = 0; i < n; i++) { const s = i * STEP; while (j < S.length - 2 && S[j + 1] < s) j++; const f = (s - S[j]) / (S[j + 1] - S[j] || 1); X[i] = l.pts[j][0] + (l.pts[j + 1][0] - l.pts[j][0]) * f; Y[i] = l.pts[j][1] + (l.pts[j + 1][1] - l.pts[j][1]) * f; }
  return { X, Y, n, total, S };
}

/**
 * Fold a road of `km` kilometres into the box. Several folds are tried, and the one that keeps the most crowded lights on
 * straight road wins, because a light on a bend is harder to read.
 */
export function fold({ W, H, x0, x1, y0, y1, u, km: [lo, hi], busy = [], rowsFrom, rowsTo, startFrom, startTo, wide = 11, most = 62 }) {
  const len = Math.max(0.5, hi - lo); let best = null;
  for (let rows = rowsFrom; rows <= rowsTo; rows++) for (let start = startFrom; start <= startTo; start += 36 * u) {
    const pitch = rows > 1 ? (y1 - y0) / (rows - 1) : 0, l = line({ x0, x1, y0, y1, rows, start, W, H, u, wide: rows > 1 ? Math.min(wide * u, pitch * 0.125) : wide * u }), m = measure(l), s0 = m.S[l.leadEnd] - 46 * u, xl = x0 + pitch / 2, xr = x1 - pitch / 2;
    // The last kilometre may land anywhere on the second half of the last row; the road itself runs on past it.
    for (let e = 1; e >= 0.5; e -= 0.1) {
      let k = l.lastAt; const stop = l.right ? x0 + (x1 - 6 * u - x0) * e : x1 - (x1 - x0 - 90 * u) * e; while (k < l.pts.length - 1 && (l.right ? l.pts[k][0] < stop : l.pts[k][0] > stop)) k++;
      const ppk = Math.min(most * u, (m.S[k] - s0) / len); if (ppk <= 0) continue;
      let straight = 0, sum = 0; for (const [b, w] of busy) { const x = m.X[clamp(Math.round((s0 + (b - lo) * ppk) / STEP), 0, m.n - 1)]; straight += w * clamp(Math.min(x - xl, xr - x) / (60 * u) + 0.4, 0, 1); sum += w; }
      const score = (sum ? straight / sum : 1) + (0.9 * Math.min(ppk / u, 46)) / 46; if (!best || score > best.score) best = { score, rows, m, s0, ppk, pitch };
    }
  }
  const { m, s0, ppk, rows, pitch } = best, end = s0 + len * ppk;
  const at = (s) => { const i = clamp(s / STEP, 0, m.n - 1.001), a = Math.floor(i), f = i - a, x = m.X[a] + (m.X[a + 1] - m.X[a]) * f, y = m.Y[a] + (m.Y[a + 1] - m.Y[a]) * f, p = Math.max(0, a - 2), q = Math.min(m.n - 1, a + 3), dx = m.X[q] - m.X[p], dy = m.Y[q] - m.Y[p], L = Math.hypot(dx, dy) || 1; return { x, y, tx: dx / L, ty: dy / L }; };
  const sOf = (km) => s0 + (km - lo) * ppk;
  return {
    W, H, u, rows, pitch, ppk, s0, s1: end, total: m.total, X: m.X, Y: m.Y, n: m.n, step: STEP, lo, hi, sOf,
    /** Where a kilometre sits: a point, the way the road runs there, and `off` pixels to its left (the chalk side) or right. */
    at: (km, off = 0) => { const p = at(sOf(km)); return { x: p.x + p.ty * off, y: p.y - p.tx * off, a: Math.atan2(p.ty, p.tx), tx: p.tx, ty: p.ty }; },
    along: at,
    /** The kilometre nearest to a point on the page, and how far off the road that point is. */
    near(x, y) { let d = Infinity, k = 0; for (let i = 0; i < m.n; i++) { const q = (m.X[i] - x) ** 2 + (m.Y[i] - y) ** 2; if (q < d) { d = q; k = i; } } const km = lo + (k * STEP - s0) / ppk; return { km: clamp(km, lo, hi), d: Math.sqrt(d), inside: km > lo - 0.3 && km < hi + 0.3 }; },
  };
}
