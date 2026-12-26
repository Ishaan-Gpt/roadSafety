// The one-year clock on roads it was not built on. The question and the pass mark are in docs/protocol.md, amendment 3.
// node bench/clocks-uk.mjs  (needs data/local, see README)
import fs from 'node:fs';
import { opens } from '../engine/clock.js';
const isDark = (r) => r.hour != null && (r.hour >= 18 || r.hour < 6); // by the clock, as in the run we published; not part of the pass mark
import { DAY } from '../engine/records.js';
const SETS = { 'uk': 'Rural A roads', 'uk-urban': 'Urban A roads', 'uk-b': 'B roads' }, ROUNDS = 100, REACH = 250, out = {};
const again = (s, x, y) => { let n = 0; for (let i = 1; i < s.length; i++) for (let j = i - 1; j >= 0; j--) { const d = s[i].date - s[j].date; if (d > 365 * DAY) break; if (d > 0 && Math.hypot(x[i] - x[j], y[i] - y[j]) <= REACH) { n++; break; } } return n; };
for (const [file, name] of Object.entries(SETS)) {
  const { records } = JSON.parse(fs.readFileSync(new URL(`../data/local/${file}.json`, import.meta.url)));
  const roads = new Map(); for (const r of records) { if (!roads.has(r.road)) roads.set(r.road, { s: [], squares: new Map() }); const q = roads.get(r.road), k = `${Math.floor(r.x / REACH)},${Math.floor(r.y / REACH)}`; if (!q.squares.has(k)) q.squares.set(k, []); q.squares.get(k).push(r); if (opens(r)) q.s.push(r); }
  let seed = 11, serious = 0, real = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, runs = Array(ROUNDS).fill(0);
  for (const q of roads.values()) {
    q.s.sort((a, b) => a.date - b.date); serious += q.s.length; if (q.s.length < 2) continue;
    real += again(q.s, q.s.map((r) => r.x), q.s.map((r) => r.y));
    const sq = [...q.squares.values()];
    for (let n = 0; n < ROUNDS; n++) { const at = q.s.map(() => { const g = sq[Math.floor(rnd() * sq.length)]; return g[Math.floor(rnd() * g.length)]; }); runs[n] += again(q.s, at.map((r) => r.x), at.map((r) => r.y)); }
  }
  const all = [...roads.values()].flatMap((q) => q.s);
  out[file] = { roads: name, crashes: records.length, serious, again: real, scattered: { rounds: ROUNDS, mean: +(runs.reduce((a, b) => a + b, 0) / ROUNDS).toFixed(1), highest: Math.max(...runs) }, after_dark: all.filter(isDark).length, pass: real > Math.max(...runs) };
}
fs.writeFileSync(new URL('results-clocks-uk.json', import.meta.url), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1));
