import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gammaP, poissonTail, gammaPrior, posterior, median } from '../engine/stats.js';
import { dedupe, problem, index, gap, DAY, YEAR } from '../engine/records.js';
import { meetsOfficial } from '../engine/blackspot.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const T0 = Date.UTC(2018, 0, 1);
const crash = (km, day, severity = 'serious', more = {}) => ({ road: 'NH-1', km, date: T0 + day * DAY, severity, deaths: severity === 'fatal' ? 1 : 0, tags: {}, ...more });

test('incomplete gamma matches known values', () => { near(gammaP(1, 1), 1 - Math.exp(-1)); near(gammaP(3, 2), 0.3233235838169366); near(gammaP(2, 10), 0.9995006007726127); });
test('Poisson tail matches a direct sum', () => { const mu = 1.7; let s = 0, p = Math.exp(-mu); for (let k = 0; k < 4; k++) { s += p; p *= mu / (k + 1); } near(poissonTail(4, mu), 1 - s); });
test('posterior is pulled towards ordinary stretches', () => { const pr = gammaPrior([0, 1, 0, 2, 1, 0, 4, 0]); const m = posterior(pr, 6).mean; assert.ok(m < 6 && m > pr.mean); });
test('median handles odd, even and empty lists', () => { assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5); assert.equal(median([]), null); });
test('exact repeats collapse to one crash and are counted', () => { const r = crash(10, 0); const d = dedupe([r, { ...r }, crash(10, 1)]); assert.equal(d.kept.length, 2); assert.equal(d.dropped, 1); });
test('unusable rows are refused with a reason', () => { assert.equal(problem(crash(10, 0)), null); assert.equal(problem({ ...crash(10, 0), km: NaN }), 'no usable position'); assert.equal(problem({ ...crash(10, 0), date: NaN }), 'no usable date'); });
test('neighbours are symmetric and inside the radius', () => {
  const [road] = index([crash(1, 0), crash(1.2, 1), crash(1.26, 2), crash(5, 3)], 250);
  road.near.forEach((hits, i) => hits.forEach((j) => { assert.ok(gap(road.list[i], road.list[j]) <= 250); assert.ok(road.near[j].includes(i)); }));
  assert.equal(road.near[3].length, 1);
});
test('official rule: the fifth serious crash makes a black spot, the fourth does not', () => {
  const [road] = index([0, 100, 200, 300, 400].map((d) => crash(12.1, d)), 250);
  assert.equal(meetsOfficial(road, 0, T0 + 399 * DAY), null);
  assert.deepEqual(meetsOfficial(road, 0, T0 + 400 * DAY), { crashes: 5, deaths: 0 });
});
test('official rule: ten deaths in one crash also count, minor crashes never do', () => {
  assert.ok(meetsOfficial(index([crash(3, 0, 'fatal', { deaths: 10 })], 250)[0], 0, T0 + DAY));
  assert.equal(meetsOfficial(index(Array.from({ length: 20 }, (_, i) => crash(3, i, 'minor')), 250)[0], 0, T0 + 30 * DAY), null);
});
test('official rule forgets crashes older than three years', () => {
  const [road] = index([0, 10, 20, 30, 1500].map((d) => crash(7, d)), 250);
  assert.equal(meetsOfficial(road, 4, T0 + 1500 * DAY), null);
  assert.ok(3 * YEAR < 1500 * DAY);
});

import { AMBER, isExposed, judge, replay, amberTest, listOn, stretches } from '../engine/amber.js';
const day = (n) => Date.UTC(2020, 0, 1) + n * DAY;
const hit = (km, n, users, severity = 'minor') => ({ road: 'T', km, date: day(n), severity, deaths: severity === 'fatal' ? 1 : 0, users });
const roadOf = (list) => { const [r] = index(list, 250); r.km = [0, 50]; return r; };

test('amber lights on the second walker or rider crash once one was serious', () => {
  const r = roadOf([hit(10, 0, ['pedestrian']), hit(10.1, 40, ['two-wheeler'], 'serious'), hit(30, 50, ['truck'], 'fatal')]);
  const lit = replay(r, amberTest());
  assert.equal(lit.length, 1);
  assert.equal(lit[0].t, day(40));
  assert.equal(lit[0].hits.length, 2);
});
test('amber never reads a record dated after the day it is judging', () => {
  const base = [hit(10, 0, ['pedestrian']), hit(10.1, 40, ['two-wheeler'], 'serious')];
  const future = [...base, ...Array.from({ length: 40 }, (_, k) => hit(10, 41 + k, ['pedestrian'], 'fatal'))];
  assert.deepEqual(replay(roadOf(base), amberTest())[0], replay(roadOf(future), amberTest())[0]);
});
test('amber refuses with a reason: car-only crashes, one day, nobody hurt badly, ordinary for the road', () => {
  const cars = roadOf([hit(5, 0, ['car'], 'fatal'), hit(5, 9, ['car'], 'fatal')]);
  assert.match(judge(cars, 1, day(9)).reason, /nobody on foot/);
  const once = roadOf([hit(5, 0, ['cyclist'], 'serious'), hit(5, 0, ['cyclist'])]);
  assert.match(judge(once, 1, day(0)).reason, /one day/);
  const soft = roadOf([hit(5, 0, ['cyclist']), hit(5, 9, ['cyclist'])]);
  assert.match(judge(soft, 1, day(9)).reason, /nobody killed/);
  const busy = roadOf(Array.from({ length: 100 }, (_, k) => hit(k / 2, k, ['pedestrian'], 'serious')).concat(hit(5, 200, ['pedestrian'])));
  const i = busy.list.length - 1;
  assert.match(judge(busy, i, day(200)).reason, /average/);
});
test('crashes older than three years no longer count', () => {
  const r = roadOf([hit(10, 0, ['pedestrian'], 'serious'), hit(10, 1200, ['pedestrian'], 'serious')]);
  assert.equal(replay(r, amberTest()).length, 0);
});
test('one bad place is listed once, and stretch count uses the known road length', () => {
  const r = roadOf(Array.from({ length: 6 }, (_, k) => hit(10 + k * 0.05, k * 10, ['pedestrian'], 'serious')));
  assert.equal(replay(r, amberTest()).length, 1);
  assert.equal(stretches(r, day(99)), 100);
  assert.equal(listOn(r, day(99), () => 1).length, 1);
  assert.ok(isExposed({ users: ['truck', 'cyclist'] }) && !isExposed({ users: ['truck'] }) && !isExposed({}));
  assert.equal(AMBER.chance, 0.05);
});
