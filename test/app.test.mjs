import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyse, sheet, shuffled } from '../engine/analyse.js';
import { recommend } from '../engine/fixes.js';
import { followUp } from '../engine/followup.js';
import { parseCsv, guessColumns, readDate, readKm, readSeverity, readUsers, toRecords } from '../engine/import.js';
import { iso } from '../engine/records.js';

const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url)));
const inside = records.filter((r) => r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]);
const nh2 = analyse(inside, LIMITS).find((r) => r.road.startsWith('NH-2'));

test('the app and the benchmark agree to the last stretch', () => {
  const bench = JSON.parse(fs.readFileSync(new URL('../bench/results-india.json', import.meta.url))).nh2;
  assert.equal(nh2.totals.amber, bench.flashing.places);
  assert.equal(nh2.totals.seriousAfterAmber, bench.flashing.serious_after);
  assert.equal(nh2.totals.black, bench.official.places);
  assert.equal(nh2.totals.first, bench.earlier.amber_first);
  assert.equal(nh2.totals.steady, bench.steady.places);
  assert.equal(nh2.totals.medianLead, bench.earlier.median_days);
  assert.deepEqual(nh2.spots.map((s) => [s.at.km, iso(s.lit)]), bench.perRoad[0].flashing.map((l) => [l.km, l.on]));
});
test('every sheet names its evidence, a fix and who can approve it', () => {
  for (const s of nh2.spots) { const t = sheet(nh2, s); assert.match(t, /Evidence on the day it lit\n1\. /); assert.match(t, /Recommended work\n1\. /); assert.match(t, /Project Director/); for (const h of s.hits) assert.ok(t.includes(`record ${h.id}`)); }
});
test('fixes follow the evidence and never invent an effect', () => {
  const walk = recommend([{ users: ['pedestrian', 'truck'], hour: 20, how: 'hit pedestrian' }, { users: ['pedestrian'], hour: 21, how: 'hit pedestrian' }]);
  assert.deepEqual(walk.map((f) => f.id).sort(), ['crossing', 'light']);
  assert.equal(recommend([{ users: ['two-wheeler'], hour: 10, how: 'other' }, { users: ['two-wheeler'], hour: 11, how: 'other' }])[0].id, 'inspect');
  for (const f of recommend([{ users: ['two-wheeler'], hour: 1, how: 'skidding' }, { users: ['two-wheeler'], hour: 2, how: 'skidding' }])) assert.equal(f.effect === null, f.source === null);
});
test('the follow-up check calls a quiet stretch working only when quiet is surprising', () => {
  const s = nh2.spots.find((p) => p.later.length > 20), done = Date.UTC(2016, 5, 1);
  const before = nh2.list.filter((r) => r.date <= done), road = analyse(before, LIMITS)[0], i = road.list.findIndex((r) => r.id === s.at.id);
  assert.equal(followUp(road, i, done, done + 30 * 864e5).verdict, 'cannot tell');
  assert.equal(followUp(road, i, done, done + 900 * 864e5).verdict, 'working');
  assert.equal(followUp(road, i, done, done - 1).verdict, 'not enough');
});
test('reads registers the way people type them', () => {
  assert.equal(iso(readDate('05/11/2023')), '2023-11-05'); assert.equal(iso(readDate('5-1-23')), '2023-01-05'); assert.equal(iso(readDate('2023-02-28')), '2023-02-28'); assert.equal(iso(readDate('41518')), '2013-09-01');
  assert.ok(Number.isNaN(readDate('31/02/2023'))); assert.ok(Number.isNaN(readDate('soon')));
  assert.equal(readKm('423+760'), 423.76); assert.equal(readKm('KM 12/5'), 12.5); assert.equal(readKm('438500'), 438.5); assert.ok(Number.isNaN(readKm('')));
  assert.equal(readSeverity('Fatal'), 'fatal'); assert.equal(readSeverity('Non-Fatal minor'), 'minor'); assert.equal(readSeverity('Grievous Injury'), 'serious'); assert.equal(readSeverity('No Injury'), 'none'); assert.equal(readSeverity('?'), null);
  assert.deepEqual(readUsers('Motorcycle', 'Truck'), ['two-wheeler', 'truck']); assert.deepEqual(readUsers('Pedestrian'), ['pedestrian']); assert.deepEqual(readUsers('Bicycle'), ['cyclist']);
});
test('a messy file still works and every lost row has a reason', () => {
  const csv = '\uFEFFFIR No;Road Name;Chainage (km);Date of Accident;Time;Severity;Vehicles Involved;Nature of Accident\r\n1;NH-44;10+100;01/02/2023;21:10;Grievous;Motorcycle, Truck;Skidding\r\n2;NH-44;10+150;09/03/2023;22:00;Minor;Pedestrian;Hit pedestrian\r\n2;NH-44;10+150;09/03/2023;22:00;Minor;Pedestrian;Hit pedestrian\r\n3;NH-44;;09/03/2023;;Minor;Car;\r\n4;NH-44;11;31/31/2023;;Minor;Car;\r\n5;NH-44;40;01/04/2023;;???;"Car; van";\r\n\r\n6;NH-44;60;01/04/2023;;Fatal;Car;Head on';
  const p = parseCsv(csv), out = toRecords(p, guessColumns(p.columns));
  assert.equal(p.rows.length, 7); assert.equal(out.records.length, 3); assert.equal(out.repeats, 1);
  assert.deepEqual(out.refused, { 'no usable position': 1, 'no usable date': 1, 'no usable severity': 1 });
  const [road] = analyse(out.records);
  assert.equal(road.spots.length, 1); assert.equal(iso(road.spots[0].lit), '2023-03-09');
});
test('latitude and longitude work when there is no chainage', () => {
  const p = parseCsv('road,latitude,longitude,date,severity,vehicle\nMain,23.5,87.3,2023-01-01,serious,bike\nMain,23.5005,87.3,2023-02-01,minor,cyclist\nMain,23.6,87.4,2023-02-01,minor,car\nMain,23.7,87.4,2023-02-01,minor,car\nMain,23.8,87.4,2023-02-01,minor,car\nMain,23.9,87.4,2023-02-01,minor,car\nMain,24,87.4,2023-02-01,minor,car\nMain,24.1,87.4,2023-02-01,minor,car');
  const [road] = analyse(toRecords(p, guessColumns(p.columns)).records);
  assert.equal(road.spots.length, 1); assert.match(sheet(road, road.spots[0]), /23\.50/);
});
test('hostile or broken files never crash the reader', () => {
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, bits = ['"', ',', ';', '\n', '\r\n', 'NaN', '-1', '999999999', '<script>', 'Fatal', '01/01/2020', '=1+1', '\u0000', '😀', 'Pedestrian', '10+5'];
  for (let k = 0; k < 400; k++) { const text = 'road,km,date,severity,vehicle\n' + Array.from({ length: 60 }, () => bits[Math.floor(rnd() * bits.length)]).join(rnd() > 0.5 ? ',' : ''); const p = parseCsv(text), o = toRecords(p, guessColumns(p.columns)); analyse(o.records); assert.equal(o.records.length + o.repeats + Object.values(o.refused).reduce((a, b) => a + b, 0), o.rows); }
  assert.deepEqual(toRecords(parseCsv(''), {}).records, []);
});
test('scattering the crashes at random leaves almost no steady lights', () => {
  const r = shuffled(nh2, 10);
  assert.ok(r.steady < 3, `steady ${r.steady}`); assert.ok(r.official > nh2.totals.black, `official ${r.official}`);
});
test('steady is always a stricter light on the same place, never earlier than flashing', () => {
  const lit = nh2.spots.filter((s) => s.steady); assert.ok(lit.length > 0 && lit.length <= nh2.totals.steady);
  for (const s of lit) assert.ok(s.steady.t >= s.lit);
});
