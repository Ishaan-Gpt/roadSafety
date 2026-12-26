// Does a clock make sense? How often is someone badly hurt again at the same place within a year, against scattered crashes,
// and how often would a daylight photo have hidden the danger. node bench/clocks.mjs
import fs from 'node:fs';
import { clocks, isDark, maybeTwin, opens, order, repeats } from '../engine/clock.js';
import { judge } from '../engine/amber.js';
import { DAY, index } from '../engine/records.js';
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url)));
const LIMITS = { nh2: ['NH-2 Barwa-Adda–Panagarh', [398.24, 521.12]], nh9: ['NH-9 Pune–Solapur', [144.4, 249]] };
const ROUNDS = 200, out = {};
for (const [k, [name, km]] of Object.entries(LIMITS)) {
  const list = records.filter((r) => r.road === name && r.km >= km[0] && r.km <= km[1]), [road] = index(list, 250); road.km = km;
  const real = repeats(list), s = list.filter(opens).sort((p, q) => p.date - q.date);
  const clean = s.filter((r, i) => !s.slice(0, i).some((q) => maybeTwin(q, r)));
  let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, runs = [];
  for (let n = 0; n < ROUNDS; n++) runs.push(repeats(s.map((r) => ({ ...r, km: km[0] + rnd() * (km[1] - km[0]) }))).again);
  // A harder test: scatter only onto places where some other crash happened, so junctions and towns keep their share.
  const spots = list.filter((r) => !opens(r)).map((r) => r.km), harder = {}, wide = {};
  const spread = (put, reach) => { const x = []; for (let n = 0; n < ROUNDS; n++) x.push(repeats(s.map((r) => ({ ...r, km: put() })), reach).again); return { rounds: ROUNDS, mean: +(x.reduce((a, b) => a + b, 0) / ROUNDS).toFixed(1), highest: Math.max(...x) }; };
  const busy = () => spots[Math.floor(rnd() * spots.length)];
  Object.assign(harder, spread(busy, 250)); Object.assign(wide, { again: repeats(list, 500).again, scattered: spread(() => km[0] + rnd() * (km[1] - km[0]), 500), scattered_where_other_crashes_happened: spread(busy, 500) });
  const end = road.list.at(-1).date, by = { steady: [0, 0], flashing: [0, 0], none: [0, 0] };
  road.list.forEach((r, i) => {
    if (!opens(r) || r.date > end - 365 * DAY) return;
    const j = judge(road, i, r.date), g = j.steady ? 'steady' : j.lit ? 'flashing' : 'none';
    by[g][0]++; if (road.near[i].some((n) => { const q = road.list[n]; return opens(q) && q.date > r.date && q.date <= r.date + 365 * DAY; })) by[g][1]++;
  });
  const all = clocks(road, end), open = order(all.filter((c) => c.open)), repeat = all.filter((c) => c.strikes > 1);
  out[k] = { road: name, ...real, without_possible_double_entries: repeats(clean), scattered: { rounds: ROUNDS, mean: +(runs.reduce((a, b) => a + b, 0) / ROUNDS).toFixed(1), highest: Math.max(...runs) },
    scattered_where_other_crashes_happened: harder, within_500_m: wide,
    hurt_again_within_a_year_by_light_that_day: Object.fromEntries(Object.entries(by).map(([g, [n, a]]) => [g, { crashes: n, again: a }])),
    clocks: { started: all.length, restarted_at_least_once: repeat.length, open_at_the_end: open.length, needing_a_photo_after_dark: all.filter((c) => c.crashes.some(isDark)).length, repeat_places_needing_a_photo_after_dark: repeat.filter((c) => c.crashes.some(isDark)).length } };
}
fs.writeFileSync(new URL('results-clocks.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out, null, 1));
