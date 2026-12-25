// Turn the published NHAI crash file into Amber Spot records. Usage: node scripts/prepare_nhai.mjs
// Source: "Data for Accident Severity Prediction Modelling for Indian Highways Case Study", Zenodo 7773156, CC BY 4.0
// (raw data from NHAI and IL&FS Engineering and Construction). Category codes: F1000Research 12:494, IRC:53 style.
import fs from 'node:fs';
import { dedupe, problem, iso } from '../engine/records.js';

const NATURE = { 1: 'overturning', 2: 'head-on', 3: 'rear-end', 4: 'side-swipe', 5: 'right-turn', 6: 'skidding', '7a': 'hit cyclist', '7b': 'hit pedestrian' };
const VEHICLE = { 1: 'car', 2: 'car', 3: 'bus', 4: 'bus', 5: 'truck', 6: 'two-wheeler', 7: 'three-wheeler', 8: 'cyclist', 9: 'pedestrian', 10: 'tractor', 14: 'truck', 15: 'truck' };
const CAUSE = { 1: 'drink-driving', 2: 'speeding', 3: 'loss of control' };
const JUNCTION = { 1: 'T-junction', 2: 'Y-junction', 3: 'four-arm junction', 4: 'staggered junction', 5: 'multi-arm junction', 6: 'roundabout' };
const WEATHER = { 1: 'clear', 2: 'mist or fog', 3: 'cloudy', 4: 'rain', 5: 'rain' };
const SEVERITY = { 1: 'fatal', 2: 'serious', 3: 'minor', 4: 'none' };

function csv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}
const num = (s) => (s === '' || s == null ? 0 : Number(s) || 0);
/** "423+760" and "423.76" are the same place; 438500 was typed in metres. */
export function chainage(s) {
  const m = /^(\d+)\+(\d+)$/.exec(s);
  const km = m ? Number(m[1]) + Number(m[2].padEnd(3, '0')) / 1000 : s === '' ? NaN : Number(s);
  return km > 10000 ? km / 1000 : km;
}

const raw = csv(fs.readFileSync(new URL('../data/raw/nhai_two_highways.csv', import.meta.url), 'latin1'));
const refused = {}, good = [];
for (const r of raw) {
  const km = chainage(r.Accident_Location_A_Chainage_km);
  const road = km < 300 ? 'NH-9 Pune–Solapur' : 'NH-2 Barwa-Adda–Panagarh';
  const date = Date.UTC(1899, 11, 30) + Number(r.Date) * 86400000;
  const hour = Number(r.Time_of_Accident.split(':')[0]);
  const users = [r.Vehicle_Type_Involved_J_V1, r.Vehicle_Type_Involved_J_V2, r.Vehicle_Type_Involved_J_V3].map((v) => VEHICLE[parseInt(v, 10)]).filter(Boolean);
  const how = NATURE[r.Nature_of_Accident_B1] || 'other';
  if (how === 'hit pedestrian' && !users.includes('pedestrian')) users.push('pedestrian');
  if (how === 'hit cyclist' && !users.includes('cyclist')) users.push('cyclist');
  const rec = {
    id: Number(r.Accident_Index), road, km: Math.round(km * 1000) / 1000, date, hour: Number.isFinite(hour) ? hour : null,
    severity: SEVERITY[r.Accident_Severity_C], deaths: num(r.Number_of_Casualties_Fatel), grievous: num(r.Number_of_Casualties_GrievousInjury), minor: num(r.Number_of_Casualties_MinorInjury),
    side: r.Accident_Location_A_Chainage_km_RoadSide, users: [...new Set(users)], how,
    cause: CAUSE[parseInt(r.Causes_D1, 10)] || 'other', junction: JUNCTION[parseInt(r.Intersection_Type_G, 10)] || null, weather: WEATHER[parseInt(r.Weather_Conditions_H, 10)] || 'other',
  };
  let why = problem(rec);
  if (!why && (date < Date.UTC(2012, 0, 1) || date > Date.UTC(2020, 0, 1))) why = `impossible date ${iso(date)}`;
  if (why) { refused[why] = (refused[why] || 0) + 1; continue; }
  good.push(rec);
}
// The same crash typed under two numbers: every field but the number agrees.
const byContent = dedupe(good.map(({ id, ...r }) => ({ ...r, tags: { h: r.hour, s: r.side, u: r.users.join('+'), n: r.how, c: r.cause, g: r.grievous, m: r.minor } })));
const keep = new Set(byContent.kept.map((r) => JSON.stringify([r.road, r.km, r.date, r.hour, r.severity, r.side, r.how, r.cause, r.users, r.grievous, r.minor])));
const out = [];
for (const r of good) { const k = JSON.stringify([r.road, r.km, r.date, r.hour, r.severity, r.side, r.how, r.cause, r.users, r.grievous, r.minor]); if (keep.delete(k)) out.push(r); }
out.sort((a, b) => a.date - b.date);
fs.writeFileSync(new URL('../data/nhai.json', import.meta.url), JSON.stringify({ source: 'Zenodo 7773156, CC BY 4.0', rows: raw.length, refused, repeats: byContent.dropped, records: out }));
console.log(`${raw.length} rows · ${out.length} crashes kept · ${byContent.dropped} repeats dropped · refused`, refused);
for (const road of new Set(out.map((r) => r.road))) { const l = out.filter((r) => r.road === road); console.log(`  ${road}: ${l.length} crashes, ${l.reduce((s, r) => s + r.deaths, 0)} deaths, ${iso(l[0].date)} to ${iso(l.at(-1).date)}`); }
