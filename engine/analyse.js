// The one call the app, the site and the self-test all make. Same code as the benchmark, so the screen cannot disagree
// with the numbers in the README.
import { AMBER, amberTest, steadyTest, isExposed, replay, stretches } from './amber.js';
import { meetsOfficial } from './blackspot.js';
import { recommend } from './fixes.js';
import { DAY, gap, index, iso, isSerious } from './records.js';
import { median } from './stats.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** records -> [{ road, km:[from,to], start, end, list, near, spots, black, totals }] with spots in the order they lit. */
export function analyse(records, limits = {}) {
  return index(records, AMBER.stretch / 2).map((road) => {
    if (limits[road.road]) road.km = limits[road.road];
    else if (Number.isFinite(road.list[0].km)) { const k = road.list.map((r) => r.km); road.km = [Math.min(...k), Math.max(...k)]; }
    road.start = road.list[0].date; road.end = road.list.at(-1).date;
    const official = replay(road, (r, i, t) => meetsOfficial(r, i, t));
    const pieces = Math.round(stretches(road, road.end));
    const strict = replay(road, steadyTest());
    const spots = replay(road, amberTest()).map((s, n) => {
      const at = road.list[s.i], hits = s.hits.map((j) => road.list[j]);
      const later = road.near[s.i].filter((j) => road.list[j].date > s.t).map((j) => road.list[j]);
      const exposed = later.filter(isExposed), b = official.filter((o) => gap(road.list[o.i], at) <= AMBER.stretch).sort((p, q) => p.t - q.t)[0];
      return {
        id: n, i: s.i, at, lit: s.t, hits, serious: s.serious, expected: s.expected, chance: s.chance, later: exposed, laterSerious: exposed.filter(isSerious), laterDeaths: exposed.reduce((k, r) => k + (r.deaths || 0), 0),
        steady: null, black: b ? b.t : null, lead: b && b.t > s.t ? Math.round((b.t - s.t) / DAY) : null, fixes: recommend([...hits, ...exposed]),
        summary: `${plural(hits.length, 'crash', 'crashes')} here in three years involved people on foot or two wheels, ${s.serious} of them serious. An average stretch of this road had seen ${s.expected.toFixed(1)}.`,
      };
    });
    // Each strict light belongs to the nearest flashing place, which came on the same day or earlier.
    for (const s of strict) { const at = road.list[s.i], home = spots.filter((p) => p.lit <= s.t).sort((p, q) => gap(p.at, at) - gap(q.at, at))[0]; if (home && !(home.steady && home.steady.t <= s.t)) home.steady = { t: s.t, at, crashes: s.hits.length, serious: s.serious, expected: s.expected, chance: s.chance }; }
    for (const s of spots) s.meaning = s.steady ? `Steady since ${iso(s.steady.t)}: ${s.steady.crashes} crashes against ${s.steady.expected.toFixed(1)} on an average stretch. That holds up even after allowing for all ${pieces} stretches on this road, so it is worth spending on.` : `Flashing: worth a visit, not yet worth a budget. On a road of ${pieces} stretches, luck alone can light many like this.`;
    road.strict = strict.map((s) => ({ i: s.i, at: road.list[s.i], t: s.t })); road.pieces = pieces;
    const black = official.map((o) => ({ i: o.i, at: road.list[o.i], t: o.t, crashes: o.crashes, deaths: o.deaths }));
    const saved = new Set(spots.flatMap((s) => s.laterSerious)), leads = spots.filter((s) => s.lead);
    const beaten = black.filter((b) => spots.some((s) => s.lit < b.t && gap(s.at, b.at) <= AMBER.stretch));
    const ahead = beaten.map((b) => (b.t - Math.min(...spots.filter((s) => s.lit < b.t && gap(s.at, b.at) <= AMBER.stretch).map((s) => s.lit))) / DAY);
    road.spots = spots; road.black = black;
    road.totals = { crashes: road.list.length, exposed: road.list.filter(isExposed).length, serious: road.list.filter((r) => isExposed(r) && isSerious(r)).length, amber: spots.length, steady: strict.length, black: black.length, seriousAfterAmber: saved.size, first: beaten.length, medianLead: ahead.length ? Math.round(median(ahead)) : null, leads: leads.length };
    return road;
  });
}

/** The recommendation sheet a District Road Safety Committee can sign: plain text, printable, every line traceable. */
export function sheet(road, spot) {
  const place = Number.isFinite(spot.at.km) ? `km ${(spot.at.km - 0.25).toFixed(2)} to km ${(spot.at.km + 0.25).toFixed(2)}` : `within 250 m of ${(spot.at.y / 110574).toFixed(5)} N`;
  return [
    `ACCIDENT-PRONE SPOT: RECOMMENDATION FOR SHORT-TERM WORK`, ``, `Road: ${road.road}`, `Place: ${place}`, `Flashing amber since: ${iso(spot.lit)}`, ...(spot.steady ? [`Steady amber since: ${iso(spot.steady.t)}`] : []), ``, `Why this stretch`, spot.summary, spot.meaning, ``,
    `Evidence on the day it lit`, ...spot.hits.map((r, n) => `${n + 1}. ${iso(r.date)}${r.hour != null ? `, about ${String(r.hour).padStart(2, '0')}:00` : ''}, km ${r.km ?? 'by map position'}, ${r.how}, ${(r.users || []).join(' and ')}, ${{ fatal: 'death', serious: 'grievous injury', minor: 'minor injury', none: 'no injury' }[r.severity]}${r.id != null ? ` (record ${r.id})` : ''}`), ``,
    ...(spot.later.length ? [`Since then`, `${plural(spot.later.length, 'more crash', 'more crashes')} here involved people on foot or two wheels, ${spot.laterSerious.length} of them serious. The work below is chosen from all ${spot.hits.length + spot.later.length}.`, ``] : []),
    `Recommended work`, ...spot.fixes.map((f, n) => `${n + 1}. ${f.title}. ${f.what} Reason: ${f.why}. Standard: ${f.standard}.${f.effect ? ` Known effect: ${f.effect} (${f.source}).` : ' No reliable figure for the effect, so measure it here.'}`), ``,
    `Approval`, `Up to ₹10 lakh: NHAI Project Director. Up to ₹25 lakh: NHAI Regional Officer.`, ``, `Site inspected by: ____________________   Date: ____________`, `Work completed on: ____________________`, ``, `The crash records point to the place. An engineer must visit before any work is ordered.`,
  ].join('\n');
}

/** Scatter this road's own crashes at random and count the lights. Shows a visitor, on their own data, what luck looks like. */
export function shuffled(road, rounds, seed = 7) {
  let s = seed; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, [lo, hi] = road.km, out = { flashing: 0, steady: 0, official: 0, rounds };
  for (let k = 0; k < rounds; k++) {
    const [fake] = index(road.list.map((r) => ({ ...r, km: lo + rnd() * (hi - lo) })), AMBER.stretch / 2); fake.km = road.km;
    out.flashing += replay(fake, amberTest()).length / rounds; out.steady += replay(fake, steadyTest()).length / rounds; out.official += replay(fake, (r, i, t) => meetsOfficial(r, i, t)).length / rounds;
  }
  return out;
}
