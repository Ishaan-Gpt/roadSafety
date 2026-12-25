// The benchmark. Usage: node bench/run.mjs            (Indian highways, data in the repo)
//                       node bench/run.mjs uk         (UK rural hold-out, needs scripts/prepare_uk.mjs first)
//                       node bench/run.mjs uk-urban   (UK urban hold-out for amendment 1, prepare_uk.mjs ... urban)
//                       node bench/run.mjs uk-b       (UK B-road hold-out for amendment 2, prepare_uk.mjs ... b)
// Every number in the README, the site, the deck and the video comes from the JSON this writes.
import fs from 'node:fs';
import { index, isSerious, gap, YEAR, DAY, iso } from '../engine/records.js';
import { meetsOfficial } from '../engine/blackspot.js';
import { AMBER, isExposed, judge, replay, amberTest, steadyTest, listOn, stretches } from '../engine/amber.js';
import { median } from '../engine/stats.js';

const set = process.argv[2], uk = ['uk', 'uk-urban', 'uk-b'].includes(set);
const DELAYS = [0, 90, 180]; // days from the light to finished work
const NAME = { uk: 'UK rural A roads', 'uk-urban': 'UK urban A roads', 'uk-b': 'UK B roads' };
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

/** What happened after each light came on, against the same road's average for the same length of time. */
function aftermath(roads, lights) {
  let places = 0, years = 0, crashes = 0, average = 0, full = 0, again = 0;
  const seen = new Set();
  for (const road of roads) {
    const base = road.list.filter(target).length / stretches(road, road.end) / ((road.end - road.start) / YEAR);
    for (const s of lights.get(road)) {
      const after = road.near[s.i].map((j) => road.list[j]).filter((r) => r.date > s.t && target(r));
      after.forEach((r) => seen.add(r));
      places++; crashes += after.length; years += (road.end - s.t) / YEAR; average += (base * (road.end - s.t)) / YEAR;
      if (s.t <= road.end - YEAR) { full++; if (after.some((r) => r.date <= s.t + YEAR)) again++; }
    }
  }
  const all = roads.reduce((n, r) => n + r.list.filter(target).length, 0);
  return { places, serious_after: seen.size, share_after: pct(seen.size, all), per_place_year: round(crashes / years, 3), times_road_average: round(crashes / average), again_within_a_year: again, with_a_full_year: full };
}

function evaluate(name, roads, dates) {
  const each = (test) => new Map(roads.map((r) => [r, replay(r, test)]));
  const flashing = each(amberTest()), steady = each(steadyTest()), black = each((r, i, t) => meetsOfficial(r, i, t));
  const lead = (lights) => {
    let first = 0; const days = [];
    for (const road of roads) for (const b of black.get(road)) {
      const a = lights.get(road).filter((s) => gap(road.list[s.i], road.list[b.i]) <= AMBER.stretch).sort((p, q) => p.t - q.t)[0];
      if (a && a.t < b.t) { first++; days.push((b.t - a.t) / DAY); }
    }
    const n = [...black.values()].reduce((s, l) => s + l.length, 0);
    return { black_spots: n, amber_first: first, share: pct(first, n), median_days: days.length ? Math.round(median(days)) : null };
  };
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
  // What was still ahead of these places when the light came on, if the work took this many days to finish.
  const stake = DELAYS.map((d) => {
    const left = new Set(roads.flatMap((road) => flashing.get(road).flatMap((s) => road.near[s.i].map((j) => road.list[j]).filter((r) => r.date > s.t + d * DAY && target(r)))));
    return { days_to_fix: d, serious_crashes: left.size, deaths: [...left].reduce((n, r) => n + (r.deaths || 0), 0) };
  });
  return {
    name, crashes: roads.reduce((s, r) => s + r.list.length, 0), roads: roads.length, serious_exposed: roads.reduce((n, r) => n + r.list.filter(target).length, 0),
    flashing: aftermath(roads, flashing), steady: aftermath(roads, steady), official: aftermath(roads, black), earlier: lead(flashing), earlier_steady: lead(steady), stake, budget,
    perRoad: roads.map((road) => ({ road: road.road, flashing: flashing.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t), crashes: s.hits.length, serious: s.serious, chance: round(s.chance, 5) })), steady: steady.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t) })), black: black.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t) })) })),
  };
}

const started = performance.now();
let out;
if (uk) {
  const { records } = read(`../data/local/${set}.json`);
  const roads = index(records, AMBER.stretch / 2);
  for (const r of roads) { r.start = Date.UTC(2021, 0, 1); r.end = Date.UTC(2026, 0, 1); }
  out = evaluate(`${NAME[set]}, 2021 to 2025`, roads, ['2024-01-01', '2025-01-01']);
  delete out.perRoad;
} else {
  const { records } = read('../data/nhai.json');
  const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
  const roads = index(records.filter((r) => r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]), AMBER.stretch / 2);
  for (const r of roads) { r.km = LIMITS[r.road]; r.start = r.list[0].date; r.end = r.list.at(-1).date; }
  const pick = (k) => roads.filter((r) => r.road.startsWith(k));
  out = { nh2: evaluate('NH-2 Barwa-Adda–Panagarh, 2015 to 2017', pick('NH-2'), ['2016-01-01', '2017-01-01']), nh9: evaluate('NH-9 Pune–Solapur, 2013 to 2018', pick('NH-9'), ['2014-01-01', '2015-01-01', '2018-01-01']) };
}
fs.writeFileSync(new URL(uk ? `./results-${set}.json` : './results-india.json', import.meta.url), JSON.stringify(out, null, 1));
for (const r of uk ? [out] : Object.values(out)) {
  console.log(`\n${r.name}\n  ${r.crashes} crashes, ${r.serious_exposed} killed or badly hurt a walker, cyclist or rider`);
  for (const k of ['flashing', 'steady', 'official']) console.log(`  ${k.padEnd(9)} ${r[k].places} places, then ${r[k].serious_after} more serious (${r[k].share_after}%), ${r[k].per_place_year} per place a year, ${r[k].times_road_average}x the road average, hit again within a year ${r[k].again_within_a_year} of ${r[k].with_a_full_year}`);
  console.log(`  flashing came first on ${r.earlier.amber_first} of ${r.earlier.black_spots} black spots (${r.earlier.share}%), median ${r.earlier.median_days} days ahead; steady on ${r.earlier_steady.amber_first}, ${r.earlier_steady.median_days} days`);
  console.log('  still ahead when the light came on: ' + r.stake.map((k) => `${k.serious_crashes} serious crashes and ${k.deaths} deaths if work takes ${k.days_to_fix} days`).join(' · '));
  for (const b of r.budget) console.log(`  ${b.day} · ${b.stretches} stretches each · ${b.serious_next_year} in the next year · ` + Object.entries(b.caught).map(([k, v]) => `${k} ${v.crashes} (${v.share}%${v.listed < b.stretches ? `, only ${v.listed} listed` : ''})`).join(' · '));
}
console.log(`\n${Math.round(performance.now() - started)} ms`);
