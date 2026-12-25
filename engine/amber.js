// The Amber Spot rule. India's official rule waits for five serious crashes of any kind in 500 m. This one watches the
// people with no metal around them (walking, cycling, on a two-wheeler) and counts their minor crashes too. It has two
// lights, like a real signal:
//   flashing: the crashes repeat, one was serious, and it is more than this road's average. Go and look. Luck can still do this.
//   steady:   the pattern holds even after allowing for every stretch on the road we could have picked. Spend money here.
import { YEAR, DAY, isSerious, gap } from './records.js';
import { poissonTail } from './stats.js';

export const AMBER = { stretch: 500, years: 3, crashes: 2, serious: 1, days: 2, chance: 0.05, proof: 0.05 };
const EXPOSED = new Set(['pedestrian', 'cyclist', 'two-wheeler']);
/** Did this crash involve someone walking, cycling or riding a two-wheeler? */
export const isExposed = (r) => (r.users || []).some((u) => EXPOSED.has(u));

/** How many separate 500 m stretches the road has. Known length when we have chainage; otherwise the 500 m squares that
 *  have ever had a crash, which overstates the average per stretch and so makes the rule stricter, never looser. */
export function stretches(road, t) {
  if (road.km) return Math.max(1, ((road.km[1] - road.km[0]) * 1000) / AMBER.stretch);
  if (Number.isFinite(road.list[0].km)) {
    let lo = Infinity, hi = -Infinity;
    for (const r of road.list) { lo = Math.min(lo, r.km); hi = Math.max(hi, r.km); }
    return Math.max(1, ((hi - lo) * 1000) / AMBER.stretch);
  }
  const cells = new Set();
  for (const r of road.list) { if (r.date > t) break; cells.add(`${Math.floor(r.x / AMBER.stretch)},${Math.floor(r.y / AMBER.stretch)}`); }
  return Math.max(1, cells.size);
}

/** Crashes with an exposed person on the whole road in the window: the road's own background, as known on date t. */
export function background(road, t, rule = AMBER) {
  let n = 0;
  for (const r of road.list) { if (r.date > t) break; if (r.date > t - rule.years * YEAR && isExposed(r)) n++; }
  return n / stretches(road, t);
}

/**
 * Judge the stretch centred on record i with only what was known on date t.
 * Always returns the evidence and, when it is not lit, the plain reason why. `steady` is the strict light: the chance times
 * the number of stretches on the road (Bonferroni), because a rare thing somewhere on a long road is not rare at all.
 */
export function judge(road, i, t, rule = AMBER, average = null) {
  const hits = [];
  for (const j of road.near[i]) {
    const r = road.list[j];
    if (r.date > t) break;
    if (r.date > t - rule.years * YEAR && isExposed(r)) hits.push(j);
  }
  const serious = hits.filter((j) => isSerious(road.list[j])).length;
  const days = new Set(hits.map((j) => Math.floor(road.list[j].date / DAY))).size;
  const out = { lit: false, steady: false, hits, serious, days, expected: null, chance: null, reason: null };
  if (hits.length < rule.crashes || days < rule.days) return { ...out, reason: hits.length ? 'only one day on record: not a pattern yet' : 'nobody on foot or two wheels hurt here' };
  if (serious < rule.serious) return { ...out, reason: 'repeats, but nobody killed or badly hurt yet' };
  out.expected = average ?? background(road, t, rule);
  out.chance = poissonTail(hits.length, out.expected);
  if (out.chance >= rule.chance) return { ...out, reason: `no worse than this road's average (${out.expected.toFixed(1)} expected, ${hits.length} seen)` };
  return { ...out, lit: true, steady: out.chance * stretches(road, t) < rule.proof };
}

/**
 * Walk a road's records in time order and light each stretch the first day the rule is met. Nothing dated later is ever
 * read. Stretches closer than 500 m count once, so one bad place cannot be reported five times.
 */
export function replay(road, test) {
  const lit = [];
  for (let e = 0; e < road.list.length; e++) {
    const t = road.list[e].date;
    for (const i of road.near[e]) {
      if (i > e) break;
      if (lit.some((s) => gap(road.list[s.i], road.list[i]) <= AMBER.stretch)) continue;
      const found = test(road, i, t);
      if (found) { lit.push({ i, t, ...(typeof found === 'object' ? found : {}) }); break; }
    }
  }
  return lit;
}
export const amberTest = (rule = AMBER) => (road, i, t) => { const j = judge(road, i, t, rule); return j.lit ? j : null; };
export const steadyTest = (rule = AMBER) => (road, i, t) => { const j = judge(road, i, t, rule); return j.steady ? j : null; };

/** The list an engineer would hold on date t: every place that qualifies, strongest first, 500 m apart. */
export function listOn(road, t, score) {
  const all = [];
  for (let i = 0; i < road.list.length; i++) {
    if (road.list[i].date > t) break;
    const s = score(road, i, t);
    if (s != null) all.push({ i, score: s });
  }
  all.sort((p, q) => q.score - p.score || q.i - p.i);
  const out = [];
  for (const c of all) if (!out.some((s) => gap(road.list[s.i], road.list[c.i]) <= AMBER.stretch)) out.push({ ...c, road });
  return out;
}
