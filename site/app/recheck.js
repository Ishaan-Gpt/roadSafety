// The same sums as bench/run.mjs, written again for the browser on top of the same engine, so a judge can re-run the
// Indian results here and hold them against the file we committed. bench/run.mjs itself needs Node's file system.
import { index, isSerious, gap, YEAR, DAY, iso } from '../../engine/records.js';
import { meetsOfficial } from '../../engine/blackspot.js';
import { AMBER, isExposed, judge, replay, amberTest, steadyTest, listOn, stretches } from '../../engine/amber.js';
import { median } from '../../engine/stats.js';

const DELAYS = [0, 90, 180], target = (r) => isExposed(r) && isSerious(r);
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null), round = (x, k = 2) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10 ** k) / 10 ** k);
const inWindow = (road, i, t, f) => { let n = 0; for (const j of road.near[i]) { const r = road.list[j]; if (r.date > t) break; if (r.date > t - AMBER.years * YEAR && f(r)) n++; } return n; };

function evaluate(name, roads, dates, step) {
  const cache = new Map(), averageOn = (road, t) => { const k = `${road.road}|${t}`; if (!cache.has(k)) { let n = 0; for (const r of road.list) { if (r.date > t) break; if (r.date > t - AMBER.years * YEAR && isExposed(r)) n++; } cache.set(k, n / stretches(road, t)); } return cache.get(k); };
  const LISTS = {
    amber: (road, i, t) => { const j = judge(road, i, t, AMBER, averageOn(road, t)); return j.lit ? j.hits.length + 1 - j.chance : null; },
    official: (road, i, t) => { const m = meetsOfficial(road, i, t); return m ? m.crashes + m.deaths / 10 : null; },
    'most serious crashes': (road, i, t) => inWindow(road, i, t, isSerious) || null,
    'most crashes of any kind': (road, i, t) => inWindow(road, i, t, () => true) || null,
    'most walker and rider crashes': (road, i, t) => inWindow(road, i, t, isExposed) || null,
  };
  const nextYear = (s, t) => s.road.near[s.i].filter((j) => { const r = s.road.list[j]; return r.date > t && r.date <= t + YEAR && target(r); }).map((j) => s.road.list[j]);
  const aftermath = (lights) => {
    let places = 0, years = 0, crashes = 0, average = 0, full = 0, again = 0; const seen = new Set();
    for (const road of roads) {
      const base = road.list.filter(target).length / stretches(road, road.end) / ((road.end - road.start) / YEAR);
      for (const s of lights.get(road)) {
        const after = road.near[s.i].map((j) => road.list[j]).filter((r) => r.date > s.t && target(r));
        after.forEach((r) => seen.add(r)); places++; crashes += after.length; years += (road.end - s.t) / YEAR; average += (base * (road.end - s.t)) / YEAR;
        if (s.t <= road.end - YEAR) { full++; if (after.some((r) => r.date <= s.t + YEAR)) again++; }
      }
    }
    const all = roads.reduce((n, r) => n + r.list.filter(target).length, 0);
    return { places, serious_after: seen.size, share_after: pct(seen.size, all), per_place_year: round(crashes / years, 3), times_road_average: round(crashes / average), again_within_a_year: again, with_a_full_year: full };
  };
  const each = (test) => new Map(roads.map((r) => [r, replay(r, test)]));
  const flashing = each(amberTest()), steady = each(steadyTest()), black = each((r, i, t) => meetsOfficial(r, i, t)); step('Lights replayed');
  const lead = (lights) => {
    let first = 0; const days = [];
    for (const road of roads) for (const b of black.get(road)) { const a = lights.get(road).filter((s) => gap(road.list[s.i], road.list[b.i]) <= AMBER.stretch).sort((p, q) => p.t - q.t)[0]; if (a && a.t < b.t) { first++; days.push((b.t - a.t) / DAY); } }
    const n = [...black.values()].reduce((s, l) => s + l.length, 0);
    return { black_spots: n, amber_first: first, share: pct(first, n), median_days: days.length ? Math.round(median(days)) : null };
  };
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
    step(`Next year's crashes counted from ${day}`);
  }
  const stake = DELAYS.map((d) => { const left = new Set(roads.flatMap((road) => flashing.get(road).flatMap((s) => road.near[s.i].map((j) => road.list[j]).filter((r) => r.date > s.t + d * DAY && target(r))))); return { days_to_fix: d, serious_crashes: left.size, deaths: [...left].reduce((n, r) => n + (r.deaths || 0), 0) }; });
  return {
    name, crashes: roads.reduce((s, r) => s + r.list.length, 0), roads: roads.length, serious_exposed: roads.reduce((n, r) => n + r.list.filter(target).length, 0),
    flashing: aftermath(flashing), steady: aftermath(steady), official: aftermath(black), earlier: lead(flashing), earlier_steady: lead(steady), stake, budget,
    perRoad: roads.map((road) => ({ road: road.road, flashing: flashing.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t), crashes: s.hits.length, serious: s.serious, chance: round(s.chance, 5) })), steady: steady.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t) })), black: black.get(road).map((s) => ({ km: road.list[s.i].km, on: iso(s.t) })) })),
  };
}

export function recheckIndia(records, limits, step = () => {}) {
  const roads = index(records.filter((r) => r.km >= limits[r.road][0] && r.km <= limits[r.road][1]), AMBER.stretch / 2);
  for (const r of roads) { r.km = limits[r.road]; r.start = r.list[0].date; r.end = r.list.at(-1).date; }
  const pick = (k) => roads.filter((r) => r.road.startsWith(k));
  return { nh2: evaluate('NH-2 Barwa-Adda–Panagarh, 2015 to 2017', pick('NH-2'), ['2016-01-01', '2017-01-01'], step), nh9: evaluate('NH-9 Pune–Solapur, 2013 to 2018', pick('NH-9'), ['2014-01-01', '2015-01-01', '2018-01-01'], step) };
}

/** Every single value in both files, side by side. A value present on one side only counts as a mismatch. */
export function compare(ours, theirs, path = [], out = []) {
  const keys = (v) => (v && typeof v === 'object' ? Object.keys(v) : null), a = keys(ours), b = keys(theirs);
  if (a || b) for (const k of new Set([...(a || []), ...(b || [])])) compare(ours?.[k], theirs?.[k], [...path, k], out);
  else out.push({ path, ours, theirs, same: Object.is(ours, theirs) });
  return out;
}
