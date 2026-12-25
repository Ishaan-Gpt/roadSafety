// Small maths, the clock of the voice, and the colours. Colours come from the place: lime wash, tar, enamel yellow, laterite dust, paddy.
// One rule for the whole film: `amber` appears only when Amber Spot has lit something.
import TL from '../build/timeline.js';
export { TL };
export const W = 1920, H = 1080, FPS = 24;
export const C = { tar: '#1f1e1b', tarM: '#45433c', lime: '#f1f2ea', limeS: '#b9beb0', yellow: '#efc52a', amber: '#ff9a0c', amberL: '#ffc25e', brick: '#a5452e' };
export const F = { s: '"Yatra One"', d: '"Anek Latin Variable"' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (u) => 1 - Math.pow(1 - u, 4), in: (u) => u * u * u, soft: (u) => u * u * (3 - 2 * u),
  io: (u) => u * u * u * (u * (u * 6 - 15) + 10),
};
export const S = (t, a, b, e = 'soft') => E[e](seg(t, a, b));
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// smooth curve through [time, value] pairs, never overshooting (from the Dive)
export function key(ks) {
  const n = ks.length, X = ks.map((k) => k[0]), Y = ks.map((k) => k[1]), d = [], m = Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]);
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (x) => {
    if (x <= X[0]) return Y[0];
    if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t * (3 - 2 * t);
    return Y[i] * (1 - a) + Y[i + 1] * a + h * (t * (1 - t) * (1 - t) * m[i] - t * t * (1 - t) * m[i + 1]);
  };
}
const L = Object.fromEntries(TL.lines.map((l) => [l.k, l]));
export const LN = (k) => L[k];
// the moment a word is spoken; a later match with n
export const at = (k, word, n = 1) => {
  const q = word.toLowerCase();
  for (const x of L[k].w) if (x[2].toLowerCase().startsWith(q) && --n === 0) return x[0];
  throw Error(`no word "${word}" in line "${k}": ${L[k].w.map((x) => x[2]).join(' ')}`);
};
