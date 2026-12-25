// Does the light work as well after dark, in rain, and on each kind of road user? Usage: node bench/conditions.mjs
// For every group: of the serious crashes on the road, how many happened at a place that was already flashing.
import fs from 'node:fs';
import { analyse } from '../engine/analyse.js';
import { isExposed } from '../engine/amber.js';
import { isSerious } from '../engine/records.js';
const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url)));
const night = (r) => r.hour != null && (r.hour >= 18 || r.hour < 6), has = (u) => (r) => r.users.includes(u);
const GROUPS = { 'after dark (18:00 to 06:00)': night, daylight: (r) => r.hour != null && !night(r), rain: (r) => r.weather === 'rain', 'on foot': has('pedestrian'), cycling: has('cyclist'), 'two-wheeler': has('two-wheeler'), deaths: (r) => r.severity === 'fatal' };
const out = {};
for (const road of analyse(records.filter((r) => LIMITS[r.road] && r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]), LIMITS)) {
  const all = road.list.filter((r) => isExposed(r) && isSerious(r)), after = new Set(road.spots.flatMap((s) => s.laterSerious));
  out[road.road] = Object.fromEntries(Object.entries(GROUPS).map(([k, f]) => { const g = all.filter(f), hit = g.filter((r) => after.has(r)).length; return [k, { serious: g.length, at_a_flashing_place: hit, share: g.length ? Math.round((100 * hit) / g.length) : null }]; }));
}
fs.writeFileSync(new URL('./results-conditions.json', import.meta.url), JSON.stringify(out, null, 1));
for (const [road, g] of Object.entries(out)) { console.log(road); for (const [k, v] of Object.entries(g)) console.log(`  ${k.padEnd(28)} ${v.at_a_flashing_place} of ${v.serious} (${v.share}%)`); }
