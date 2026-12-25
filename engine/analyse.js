// The one call the app, the site and the self-test all make. Same code as the benchmark, so the screen cannot disagree
// with the numbers in the README.
import { AMBER, amberTest, isExposed, replay } from './amber.js';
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
    const spots = replay(road, amberTest()).map((s, n) => {
      const at = road.list[s.i], hits = s.hits.map((j) => road.list[j]);
      const later = road.near[s.i].filter((j) => road.list[j].date > s.t).map((j) => road.list[j]);
      const exposed = later.filter(isExposed), b = official.filter((o) => gap(road.list[o.i], at) <= AMBER.stretch).sort((p, q) => p.t - q.t)[0];
      return {
        id: n, i: s.i, at, lit: s.t, hits, serious: s.serious, expected: s.expected, chance: s.chance, later: exposed, laterSerious: exposed.filter(isSerious), laterDeaths: exposed.reduce((k, r) => k + (r.deaths || 0), 0),
        black: b ? b.t : null, lead: b && b.t > s.t ? Math.round((b.t - s.t) / DAY) : null, fixes: recommend(hits),
        summary: `${plural(hits.length, 'crash', 'crashes')} hurt or endangered people on foot or two wheels here in three years, ${s.serious} of them serious. This road's average stretch would see ${s.expected.toFixed(1)}. The odds of that by chance are ${s.chance < 0.001 ? 'under 1 in 1,000' : `1 in ${Math.max(2, Math.round(1 / s.chance))}`}.`,
      };
    });
    const black = official.map((o) => ({ i: o.i, at: road.list[o.i], t: o.t, crashes: o.crashes, deaths: o.deaths }));
    const saved = new Set(spots.flatMap((s) => s.laterSerious)), leads = spots.filter((s) => s.lead);
    const beaten = black.filter((b) => spots.some((s) => s.lit < b.t && gap(s.at, b.at) <= AMBER.stretch));
    const ahead = beaten.map((b) => (b.t - Math.min(...spots.filter((s) => s.lit < b.t && gap(s.at, b.at) <= AMBER.stretch).map((s) => s.lit))) / DAY);
    road.spots = spots; road.black = black;
    road.totals = { crashes: road.list.length, exposed: road.list.filter(isExposed).length, serious: road.list.filter((r) => isExposed(r) && isSerious(r)).length, amber: spots.length, black: black.length, seriousAfterAmber: saved.size, first: beaten.length, medianLead: ahead.length ? Math.round(median(ahead)) : null, leads: leads.length };
    return road;
  });
}

/** The recommendation sheet a District Road Safety Committee can sign: plain text, printable, every line traceable. */
export function sheet(road, spot) {
  const place = Number.isFinite(spot.at.km) ? `km ${(spot.at.km - 0.25).toFixed(2)} to km ${(spot.at.km + 0.25).toFixed(2)}` : `within 250 m of ${(spot.at.y / 110574).toFixed(5)} N`;
  return [
    `ACCIDENT-PRONE SPOT: RECOMMENDATION FOR SHORT-TERM WORK`, ``, `Road: ${road.road}`, `Place: ${place}`, `Amber since: ${iso(spot.lit)}`, ``, `Why this stretch`, spot.summary, ``,
    `Evidence`, ...spot.hits.map((r, n) => `${n + 1}. ${iso(r.date)}${r.hour != null ? `, about ${String(r.hour).padStart(2, '0')}:00` : ''}, km ${r.km ?? 'by map position'}, ${r.how}, ${(r.users || []).join(' and ')}, ${{ fatal: 'death', serious: 'grievous injury', minor: 'minor injury', none: 'no injury' }[r.severity]}${r.id != null ? ` (record ${r.id})` : ''}`), ``,
    `Recommended work`, ...spot.fixes.map((f, n) => `${n + 1}. ${f.title}. ${f.what} Reason: ${f.why}. Standard: ${f.standard}.${f.effect ? ` Known effect: ${f.effect} (${f.source}).` : ' No reliable figure for the effect, so measure it here.'}`), ``,
    `Approval`, `Up to ₹10 lakh: NHAI Project Director. Up to ₹25 lakh: NHAI Regional Officer.`, ``, `Site inspected by: ____________________   Date: ____________`, `Work completed on: ____________________`, ``, `The crash records point to the place. An engineer must visit before any work is ordered.`,
  ].join('\n');
}
