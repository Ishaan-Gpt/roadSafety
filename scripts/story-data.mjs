// The homepage never types a number by hand. This runs the same frozen engine the tool and the benchmark use, and saves the few
// things the story draws: every light, every official black spot, and the first three roads whose crashes were scattered at random.
// Usage: node scripts/story-data.mjs (writes site/story/road.json). With --check it only compares, and fails if anything moved.
import fs from 'node:fs';
import { analyse } from '../engine/analyse.js';
import { AMBER, isExposed, amberTest, steadyTest, replay } from '../engine/amber.js';
import { meetsOfficial } from '../engine/blackspot.js';
import { DAY, gap, index } from '../engine/records.js';

const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), T0 = Date.UTC(2015, 0, 1), day = (t) => Math.round((t - T0) / DAY);
const { records } = read('../data/nhai.json'), bench = read('../bench/results-india.json').nh2, luck = read('../bench/results-shuffle.json');
export function build() {
  const real = records.filter((r) => r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]);
  const nh2 = analyse(real, LIMITS).find((r) => r.road.startsWith('NH-2'));
  const lights = nh2.spots.map((s) => [s.at.km, day(s.lit), s.steady ? day(s.steady.t) : null]);
  const steady = nh2.strict.map((s) => [s.at.km, day(s.t)]).sort((a, b) => a[1] - b[1]);
  // Each official black spot, and how many days earlier a light within 500 m of it had come on (null when no light came first).
  const black = nh2.black.map((b) => {
    const first = nh2.spots.filter((s) => s.lit < b.t && gap(s.at, b.at) <= AMBER.stretch).map((s) => s.lit);
    return [b.at.km, day(b.t), first.length ? day(b.t) - day(Math.min(...first)) : null];
  });
  // The first three rounds of bench/shuffle.mjs, drawn with the same seed in the same order, so these are roads it really tested.
  let seed = 20261225;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, [lo, hi] = LIMITS['NH-2 Barwa-Adda–Panagarh'];
  const list = records.filter((r) => r.road.startsWith('NH-2') && r.km >= lo && r.km <= hi), round = (n) => Math.round(n * 100) / 100;
  const rounds = Array.from({ length: 3 }, () => {
    const [r] = index(list.map((c) => ({ ...c, km: lo + rnd() * (hi - lo) })), AMBER.stretch / 2);
    r.km = [lo, hi];
    const kms = (f) => replay(r, f).map((s) => round(r.list[s.i].km));
    return { flashing: kms(amberTest()), steady: kms(steadyTest()), official: kms((q, i, t) => meetsOfficial(q, i, t)) };
  });
  // The stone in the story: every crash within 250 m of km 497.75 as [day, 0 minor 1 serious 2 fatal, 1 when somebody was on foot
  // or two wheels], and how many crashes the whole road had written down by each day, so the counters are the register's own.
  const here = real.filter((r) => r.road.startsWith('NH-2') && gap(r, { km: 497.75 }) <= AMBER.stretch / 2).map((r) => [day(r.date), { fatal: 2, serious: 1 }[r.severity] || 0, isExposed(r) ? 1 : 0]).sort((a, b) => a[0] - b[0]);
  const daily = Array(1096).fill(0);
  for (const r of real) if (r.road.startsWith('NH-2')) daily[day(r.date)]++;
  const t = nh2.totals, q = luck['NH-2 Barwa-Adda–Panagarh'];
  for (const [a, b] of [[t.amber, bench.flashing.places], [t.steady, bench.steady.places], [steady.length, t.steady], [t.black, bench.official.places], [t.first, bench.earlier.amber_first], [t.medianLead, bench.earlier.median_days], [black.filter((b) => b[2]).length, t.first], [daily.reduce((a, b) => a + b), t.crashes]]) if (a !== b) throw Error(`the engine says ${a}, the benchmark says ${b}`);
  return {
    made: 'node scripts/story-data.mjs, from engine/ and data/nhai.json', from: '2015-01-01', road: LIMITS['NH-2 Barwa-Adda–Panagarh'],
    note: 'lights: [km, day lit, day steady]; steady: [km, day]; black: [km, day official, days a light was ahead]; rounds: the same crashes at random places; here: crashes at km 497.75; daily: crashes on the whole road, day by day',
    totals: { crashes: t.crashes, lights: t.amber, steady: t.steady, black: t.black, first: t.first, median: t.medianLead },
    luck: { rounds: luck.rounds, flashing: q.flashing.places_if_random, steady: q.steady.places_if_random, official: q.official.places_if_random },
    lights, steady, black, rounds, here, daily: daily.join(''),
  };
}
const file = new URL('../site/story/road.json', import.meta.url), text = JSON.stringify(build()) + '\n';
if (process.argv.includes('--check')) { if (fs.readFileSync(file, 'utf8') !== text) { console.error('site/story/road.json is out of date'); process.exit(1); } console.log('road.json agrees with the engine'); }
else { fs.writeFileSync(file, text); console.log(`site/story/road.json, ${text.length} bytes`); }
