// The benchmark. Usage: node bench/run.mjs            (Indian highways, data in the repo)
//                       node bench/run.mjs uk         (UK rural hold-out, needs scripts/prepare_uk.mjs first)
//                       node bench/run.mjs uk-urban   (UK urban hold-out for amendment 1, prepare_uk.mjs ... urban)
// Every number in the README, the site, the deck and the video comes from the JSON this writes.
import fs from 'node:fs';
import { index, isSerious, gap, YEAR, DAY, iso } from '../engine/records.js';
import { meetsOfficial } from '../engine/blackspot.js';
import { AMBER, isExposed, judge, replay, amberTest, listOn, stretches } from '../engine/amber.js';
import { median } from '../engine/stats.js';

const urban = process.argv[2] === 'uk-urban', uk = urban || process.argv[2] === 'uk';
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url)));
const target = (r) => isExposed(r) && isSerious(r); // what we try to prevent: someone on foot or two wheels killed or badly hurt
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
const round = (x, k = 2) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10 ** k) / 10 ** k);

const inWindow = (road, i, t, f) => { let n = 0; for (const j of road.near[i]) { const r = road.list[j]; if (r.date > t) break; if (r.date > t - AMBER.years * YEAR && f(r)) n++; } return n; };
const cache = new Map();
const averageOn = (road, t) => { const k = `${road.road}|${t}`; if (!cache.has(k)) { let n = 0; for (const r of road.list) { if (r.date > t) break; if (r.date > t - AMBER.years * YEAR && isExposed(r)) n++; } cache.set(k, n / stretches(road, t)); } return cache.get(k); };
const LISTS = {
  amber: (road, i, t) => { const j = judge(road, i, t, AMBER, averageOn(road, t)); return j.lit ? j.hits.length + 1 - j.chance : null; },
  official: (road, i, t) => { const m = meetsOfficial(road, i, t); return m ? m.crashes + m.deaths / 10 : null; },
  'most serious crashes': (road, i, t) => inWindow(road, i, t, isSerious) || null,
  'most crashes of any kind': (road, i, t) => inWindow(road, i, t, () => true) || null,
  'most walker and rider crashes': (road, i, t) => inWindow(road, i, t, isExposed) || null,
};
const nextYear = (s, t) => s.road.near[s.i].filter((j) => { const r = s.road.list[j]; return r.date > t && r.date <= t + YEAR && target(r); }).map((j) => s.road.list[j]);

function evaluate(name, roads, dates) {
  let black = 0, first = 0, sameDay = 0, lit = 0, litYears = 0, litAfter = 0, average = 0, blackAfter = 0;
  const leads = [], litTotal = new Set(), blackTotal = new Set(), events = roads.flatMap((r) => r.list.filter(target));
  const perRoad = [];
  for (const road of roads) {
    const end = road.end, amber = replay(road, amberTest()), official = replay(road, (r, i, t) => meetsOfficial(r, i, t));
    lit += amber.length; black += official.length;
    const span = (end - road.start) / YEAR, base = road.list.filter(target).length / stretches(road, end) / span;
    for (const s of amber) {
      const after = road.near[s.i].filter((j) => road.list[j].date > s.t && target(road.list[j]));
      after.forEach((j) => litTotal.add(road.list[j]));
      litAfter += after.length; litYears += (end - s.t) / YEAR; average += (base * (end - s.t)) / YEAR;
    }
    for (const b of official) {
      road.near[b.i].forEach((j) => { if (road.list[j].date > b.t && target(road.list[j])) blackTotal.add(road.list[j]); });
      const a = amber.filter((s) => gap(road.list[s.i], road.list[b.i]) <= AMBER.stretch).sort((p, q) => p.t - q.t)[0];
      if (a && a.t < b.t) { first++; leads.push((b.t - a.t) / DAY); } else if (a && a.t === b.t) sameDay++;
    }
    perRoad.push({ road: road.road, lit: amber.map((s) => ({ km: road.list[s.i].km, on: iso(s.t), crashes: s.hits.length, serious: s.serious, chance: round(s.chance, 4) })), black: official.map((s) => ({ km: road.list[s.i].km, on: iso(s.t) })) });
  }
  // Same number of stretches, chosen on the same day with the same records: who catches more of the next year's victims?
  const budget = [];
  for (const day of dates) {
    const t = Date.parse(day) - 1, live = roads.filter((r) => r.list[0].date <= t);
    const lists = Object.fromEntries(Object.entries(LISTS).map(([k, f]) => [k, live.flatMap((r) => listOn(r, t, f)).sort((p, q) => q.score - p.score)]));
    const all = roads.flatMap((r) => r.list.filter((c) => c.date > t && c.date <= t + YEAR && target(c))).length;
    for (const size of [...new Set([lists.official.length, lists.amber.length])].filter(Boolean)) {
      const row = { day, stretches: size, serious_next_year: all, caught: {} };
      for (const [k, l] of Object.entries(lists)) { const top = l.slice(0, size); row.caught[k] = { listed: top.length, crashes: new Set(top.flatMap((s) => nextYear(s, t))).size }; row.caught[k].share = pct(row.caught[k].crashes, all); }
      budget.push(row);
    }
  }
  return {
    name, crashes: roads.reduce((s, r) => s + r.list.length, 0), roads: roads.length, serious_exposed: events.length,
    amber: { lit, serious_after: litTotal.size, share_after: pct(litTotal.size, events.length), per_stretch_year: round(litAfter / litYears, 3), times_road_average: round(litAfter / average) },
    official: { listed: black, serious_after: blackTotal.size, share_after: pct(blackTotal.size, events.length) },
    earlier: { black_spots: black, amber_first: first, same_day: sameDay, share: pct(first, black), median_days: leads.length ? Math.round(median(leads)) : null },
    budget, perRoad,
  };
}

const started = performance.now();
let out;
if (uk) {
  const { records } = read(urban ? '../data/local/uk-urban.json' : '../data/local/uk.json');
  const roads = index(records, AMBER.stretch / 2);
  for (const r of roads) { r.start = Date.UTC(2021, 0, 1); r.end = Date.UTC(2026, 0, 1); }
  out = evaluate(`UK ${urban ? 'urban' : 'rural'} A roads, 2021 to 2025`, roads, ['2024-01-01', '2025-01-01']);
  delete out.perRoad;
} else {
  const { records } = read('../data/nhai.json');
  const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
  const roads = index(records.filter((r) => r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]), AMBER.stretch / 2);
  for (const r of roads) { r.km = LIMITS[r.road]; r.start = r.list[0].date; r.end = r.list.at(-1).date; }
  const pick = (k) => roads.filter((r) => r.road.startsWith(k));
  out = { nh2: evaluate('NH-2 Barwa-Adda–Panagarh, 2015 to 2017', pick('NH-2'), ['2016-01-01', '2017-01-01']), nh9: evaluate('NH-9 Pune–Solapur, 2013 to 2018', pick('NH-9'), ['2014-01-01', '2015-01-01', '2018-01-01']) };
}
fs.writeFileSync(new URL(uk ? (urban ? './results-uk-urban.json' : './results-uk.json') : './results-india.json', import.meta.url), JSON.stringify(out, null, 1));
for (const r of uk ? [out] : Object.values(out)) {
  console.log(`\n${r.name}\n  ${r.crashes} crashes, ${r.serious_exposed} killed or badly hurt a walker, cyclist or rider`);
  console.log(`  amber: ${r.amber.lit} stretches, then ${r.amber.serious_after} more serious (${r.amber.share_after}%), ${r.amber.times_road_average}x the road average`);
  console.log(`  official: ${r.official.listed} black spots, then ${r.official.serious_after} more (${r.official.share_after}%)`);
  console.log(`  amber lit first on ${r.earlier.amber_first} of ${r.earlier.black_spots} black spots (${r.earlier.share}%), median ${r.earlier.median_days} days ahead`);
  for (const b of r.budget) console.log(`  ${b.day} · ${b.stretches} stretches each · ${b.serious_next_year} in the next year · ` + Object.entries(b.caught).map(([k, v]) => `${k} ${v.crashes} (${v.share}%${v.listed < b.stretches ? `, only ${v.listed} listed` : ''})`).join(' · '));
}
console.log(`\n${Math.round(performance.now() - started)} ms`);
