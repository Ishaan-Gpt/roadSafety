// False-alarm check. Keep every crash, its date and its victims, but scatter the places at random along the same road.
// Any stretch that still turns amber is a false alarm by construction. Usage: node bench/shuffle.mjs [rounds]
import fs from 'node:fs';
import { index, gap, DAY } from '../engine/records.js';
import { AMBER, amberTest, steadyTest, isExposed, replay } from '../engine/amber.js';
import { isSerious } from '../engine/records.js';
import { meetsOfficial } from '../engine/blackspot.js';
import { median } from '../engine/stats.js';
const rounds = Number(process.argv[2] || 100), LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url)));
let seed = 20261225; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const out = { rounds };
for (const [road, [lo, hi]] of Object.entries(LIMITS)) {
  const real = records.filter((r) => r.road === road && r.km >= lo && r.km <= hi);
  const TESTS = { flashing: amberTest(), steady: steadyTest(), official: (r, i, t) => meetsOfficial(r, i, t) };
  // how many official black spots had a flashing light first, and by how many days
  const early = (r) => { const amber = replay(r, TESTS.flashing), days = replay(r, TESTS.official).map((b) => (b.t - Math.min(...amber.filter((s) => gap(r.list[s.i], r.list[b.i]) <= AMBER.stretch).map((s) => s.t))) / DAY).filter((d) => d > 0 && Number.isFinite(d)); return [days.length, days.length ? median(days) : 0]; };
  const count = (list) => { const [r] = index(list, AMBER.stretch / 2); r.km = [lo, hi]; return Object.assign({ early: early(r) }, Object.fromEntries(Object.entries(TESTS).map(([k, f]) => { const lit = replay(r, f); return [k, [lit.length, new Set(lit.flatMap((s) => r.near[s.i].filter((j) => r.list[j].date > s.t && isExposed(r.list[j]) && isSerious(r.list[j])))).size]]; }))); };
  const truth = count(real), fake = Array.from({ length: rounds }, () => count(real.map((r) => ({ ...r, km: lo + rnd() * (hi - lo) }))));
  out[road] = Object.fromEntries(Object.keys(TESTS).map((k) => { const mean = (n) => Math.round((10 * fake.reduce((s, f) => s + f[k][n], 0)) / rounds) / 10; return [k, { places: truth[k][0], places_if_random: mean(0), serious_after: truth[k][1], serious_after_if_random: mean(1), rounds_matching_serious_after: fake.filter((f) => f[k][1] >= truth[k][1]).length }]; }));
  const mean = (n) => Math.round(fake.reduce((s, f) => s + f.early[n], 0) / rounds);
  out[road].steady.rounds_with_a_steady_light = fake.filter((f) => f.steady[0] > 0).length;
  out[road].amber_first = { black_spots: truth.early[0], black_spots_if_random: mean(0), median_days: Math.round(truth.early[1]), median_days_if_random: mean(1) };
}
fs.writeFileSync(new URL('./results-shuffle.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
