import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clocks, isDark, order, opens, repeats } from '../engine/clock.js';
import { darkAt, sun } from '../engine/sun.js';
import { answersTo, check, codeFor, fingerprint, readPhoto } from '../engine/proof.js';
import { accepted, append, broken, missing, receive, recheck } from '../engine/file.js';
import { boardSays, skySays } from '../engine/look.js';
import { index } from '../engine/records.js';
import { parseCsv, guessColumns, toRecords } from '../engine/import.js';

const D = (s) => Date.parse(s), day = 864e5;
const nh2 = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url))).records.filter((r) => r.road.startsWith('NH-2') && r.km >= 398.24 && r.km <= 521.12);
const [road] = index(nh2, 250); road.km = [398.24, 521.12];
const at = (t, ok = []) => clocks(road, D(t), ok).filter((c) => Math.abs(c.at.km - 497.75) <= 0.25 && c.open)[0];
const photo = (f) => { const b = fs.readFileSync(new URL(`../site/clock/demo-${f}.jpg`, import.meta.url)); return { ...readPhoto(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), print: f }; };
const rec = (o) => ({ road: 'R', km: 10, date: D('2020-01-01'), hour: 12, severity: 'serious', deaths: 0, users: ['pedestrian'], how: 'hit pedestrian', cause: 'other', ...o });
const one = (list) => { const [r] = index(list, 250); r.km = [0, 100]; return r; };

test('the clock on kilometre 497.75 follows the records', () => {
  assert.equal(at('2015-04-18'), undefined);
  assert.deepEqual([at('2015-04-19').strikes, at('2015-04-19').left], [1, 365]);
  assert.deepEqual([at('2015-07-19').strikes, at('2015-07-19').left, at('2015-07-19').deaths], [2, 365, 1]);
  assert.equal(order(clocks(road, D('2015-07-19')).filter((c) => c.open))[0].at.km, 497.75);
  assert.equal(at('2016-03-13').strikes, 3);
});
test('a record that may be one crash typed twice is shown and not counted', () => {
  const c = at('2016-03-14'); assert.equal(c.strikes, 3); assert.deepEqual(c.doubts.map((r) => r.id), [639]);
});
test('nothing dated later is read', () => {
  const t = D('2016-01-01'), [past] = index(nh2.filter((r) => r.date <= t), 250); past.km = road.km;
  assert.deepEqual(clocks(past, t).map((c) => [c.id, c.strikes, c.left, c.light]), clocks(road, t).map((c) => [c.id, c.strikes, c.left, c.light]));
});
test('a clock runs out after a quiet year, and only someone unprotected and badly hurt opens one', () => {
  const r = one([rec({ id: 1 })]); assert.equal(clocks(r, D('2020-12-31'))[0].open, true); assert.equal(clocks(r, D('2021-01-01'))[0].open, false);
  assert.equal(clocks(one([rec({ users: ['car'] }), rec({ severity: 'minor' })]), D('2020-02-01')).length, 0);
});
test('accepted work restarts the clock, and the next crash overrides it', () => {
  const ok = [{ km: 497.75, done: D('2015-08-14') }];
  assert.equal(at('2015-08-17', ok).left, 362); assert.equal(at('2016-03-13', ok).work, null); assert.equal(at('2016-03-13', ok).strikes, 3);
  assert.equal(at('2015-08-17', [{ km: 498.4, done: D('2015-08-14') }]).left, 336);
});
test('the demo photos carry their own time, and the afternoon one is refused for the right reason only', () => {
  const c = at('2015-08-14'), claim = { km: 497.75, work: ['light', 'surface', 'speed'], done: D('2015-08-14') }, today = { today: D('2015-08-14') };
  const no = check({ ...claim, photo: photo('day') }, c, today); assert.equal(no.pass, false);
  assert.deepEqual(no.checks.filter((x) => x.ok === false).map((x) => x.text), ['Someone was killed here at about 9\u00a0pm. This photo was taken at 2:10\u00a0pm.']);
  assert.equal(check({ ...claim, photo: photo('night') }, c, today).pass, true);
});
test('every other way to cheat the proof is caught', () => {
  const c = at('2015-08-14'), good = { km: 497.75, work: ['light', 'surface', 'speed'], done: 0, photo: photo('night') }, today = D('2015-08-14');
  const fails = (claim, o = {}) => check(claim, c, { today, ...o }).checks.filter((x) => x.ok === false).map((x) => x.id);
  assert.deepEqual(fails({ ...good, photo: null }), ['photo']);
  assert.deepEqual(fails({ ...good, photo: { ...good.photo, taken: null } }), ['time', 'dark']);
  assert.deepEqual(fails({ ...good, photo: { ...good.photo, taken: D('2015-06-01') + 20 * 36e5 } }), ['time']);
  assert.deepEqual(fails({ ...good, photo: { ...good.photo, taken: D('2015-09-01') + 20 * 36e5 } }), ['time']);
  assert.deepEqual(fails({ ...good, km: 499 }), ['place']);
  assert.deepEqual(fails({ ...good, work: ['light'] }), ['work']); assert.deepEqual(fails({ ...good, work: ['light', 'speed'] }), ['work']); // lights do not answer a skid
  assert.deepEqual(fails(good, { found: D('2015-08-20') }), ['time']); assert.deepEqual(fails({ ...good, photo: { ...good.photo, flat: true } }), ['blank']);
  assert.deepEqual(fails({ ...good, work: [] }), ['work']);
  assert.deepEqual(fails(good, { seen: ['night'] }), ['reused']);
  assert.deepEqual(fails(good, { site: { lat: 23.7, lon: 87.2 } }), ['position']);
});
test('a photo after dark is asked for exactly where somebody was hurt after dark', () => {
  for (const c of clocks(road, D('2017-12-31'))) {
    const out = check({ km: c.at.km, work: ['crossing', 'light', 'surface', 'speed', 'conflict', 'audit'], photo: { taken: D('2017-12-31') + 14 * 36e5 } }, c, { today: D('2017-12-31') });
    assert.equal(out.checks.some((x) => x.id === 'dark' && !x.ok), c.crashes.some(isDark));
  }
});
test('a file that is not a photo is read as having no time, never as an error', () => {
  for (const b of [new ArrayBuffer(0), new ArrayBuffer(3), new Uint8Array([255, 216, 255, 225, 255, 255, 69, 120, 105, 102]).buffer]) assert.equal(readPhoto(b).taken, null);
});
test('the case file shows any change, removal or cut', async () => {
  let log = []; for (const kind of ['rider', 'refused', 'accepted']) log = await append(log, { place: '1', by: 'x', kind, date: 1, data: { km: 1, done: 2 } });
  const last = log.at(-1).print; assert.equal(await broken(log, last), null); assert.deepEqual(accepted(log), [{ km: 1, done: 2 }]);
  assert.equal(await broken(log.map((e, i) => (i ? e : { ...e, kind: 'finding' })), last), 1);
  assert.equal(await broken([log[0], log[2]], last), 2); assert.equal(await broken(log.slice(0, 2), last), 3);
});
test('crashes left off the contractor’s list are found, and no others', () => {
  const t = parseCsv(fs.readFileSync(new URL('../data/demo-contractor-list.csv', import.meta.url), 'utf8')), l = toRecords(t, guessColumns(t.columns)).records, police = nh2.filter((r) => r.date <= D('2015-08-14'));
  const gone = missing(police, l); assert.equal(gone.length, police.length - l.length); assert.ok(gone.some((r) => r.id === 291)); assert.equal(missing(police, police).length, 0);
});
test('the benchmark file matches the code', () => {
  const b = JSON.parse(fs.readFileSync(new URL('../bench/results-clocks.json', import.meta.url))).nh2, r = repeats(nh2);
  assert.deepEqual([b.serious, b.again, b.deaths], [r.serious, r.again, r.deaths]); assert.equal(b.clocks.started, clocks(road, D('2017-12-31')).length);
});
test('each kind of harm has work that answers it', () => {
  assert.deepEqual(answersTo(rec({ hour: 21 })), ['crossing', 'light']); assert.deepEqual(answersTo(rec({ users: ['two-wheeler'], how: 'skidding' })), ['surface']); assert.equal(opens(rec({})), true);
});
test('the code for the photo comes from the site finding, so it cannot be known before it', async () => {
  const at = async (kind, date) => codeFor((await append([], { place: '1', by: 'x', kind, date, data: { km: 1, salt: 'a' } }))[0].print);
  assert.match(await at('finding', 1), /^[A-Z0-9]{4}$/); assert.equal(await at('finding', 1), await at('finding', 1));
  const all = new Set(); for (let d = 0; d < 200; d++) all.add(await at('finding', d)); assert.ok(all.size > 195);
});
test('a case file from the other side is taken in only if it is whole and carries on from ours', async () => {
  const add = (log, kind) => append(log, { place: '1', by: 'x', kind, date: 1, data: { km: 1, done: 2 } });
  const a = await add([], 'finding'), b = await add(a, 'claimed'), c = await add(a, 'refused');
  assert.deepEqual(await receive(a, b, b.at(-1).print), { ok: true, added: 1 }); assert.deepEqual(await receive([], b), { ok: true, added: 2 });
  assert.equal((await receive(b, a)).why, 'older'); assert.deepEqual(await receive(b, c), { ok: false, why: 'different', at: 2 });
  assert.deepEqual(await receive(a, [b[0], { ...b[1], kind: 'accepted' }]), { ok: false, why: 'altered', at: 2 });
});
test('a repair found worn out at the later look stops counting, and the clock goes back to the crash', async () => {
  let log = await append([], { place: '1', by: 'e', kind: 'accepted', date: 1, data: { km: 497.75, done: D('2015-08-14') } });
  const c = at('2015-11-20', accepted(log)); assert.deepEqual(c.looks.map((l) => [l.months, (l.due - D('2015-08-14')) / day]), [[3, 91], [12, 365]]);
  log = await append(log, { place: '1', by: 'e', kind: 'worn', date: 2, data: { km: 497.75 } });
  assert.deepEqual(accepted(log), []); assert.equal(at('2015-11-20', accepted(log)).work, null); assert.equal(at('2015-11-20', accepted(log)).looks.length, 0);
});
test('dark is worked out from the sun, not from six o’clock', () => {
  const kolkata = { lat: 22.57, lon: 88.36 }, near = (t, want) => assert.ok(Math.abs(sun(D(t), kolkata) - want) < 1, `${t}: ${sun(D(t), kolkata)}`);
  near('2015-06-21T18:23:00Z', -0.8); near('2015-12-21T16:57:00Z', -0.8); near('2015-06-21T11:36:00Z', 89); // sunsets and noon from an almanac, India time
  const nh2 = 'NH-2 Barwa-Adda–Panagarh';
  assert.equal(darkAt(D('2015-06-20T18:05:00Z'), nh2), false); assert.equal(darkAt(D('2015-06-20T19:10:00Z'), nh2), true); assert.equal(darkAt(D('2015-12-20T18:05:00Z'), nh2), true);
  assert.equal(isDark(rec({ hour: null })), false);
});
test('a photo from another city is refused, and a photo with no position is never ticked', () => {
  const c = at('2015-08-14'), site = { lat: 23.6, lon: 87.2 }, today = D('2015-08-14'), go = (p, o = {}) => check({ km: 497.75, work: ['light', 'surface', 'speed'], photo: { ...photo('night'), ...p } }, c, { today, site, ...o });
  const delhi = go({ lat: 28.61, lon: 77.21 }); assert.equal(delhi.pass, false); assert.match(delhi.checks.find((x) => !x.ok).text, /km from this road/); assert.equal(go({ lat: 28.61, lon: 77.21 }, { site: null }).pass, false);
  assert.equal(go({ lat: 23.61, lon: 87.2 }).pass, false); assert.equal(go({}).checks.find((x) => x.id === 'position').ok, true);
  for (const out of [go({ lat: null, lon: null }), go({}, { site: null })]) { assert.equal(out.checks.find((x) => x.id === 'position').ok, null); assert.match(out.checks.find((x) => x.id === 'position').text, /engineer has to confirm/); }
});
test('a crash the record does not explain cannot be answered by any repair, only by a safety audit', () => {
  const c = clocks(road, D('2015-06-20')).find((x) => Math.abs(x.at.km - 458.9) < 0.26); assert.ok(c.crashes.some((r) => answersTo(r)[0] === 'audit'));
  const go = (work) => check({ km: c.at.km, work, photo: { taken: D('2015-06-20T21:00:00Z') } }, c, { today: D('2015-06-20') }).checks.find((x) => x.id === 'work');
  assert.equal(go(['crossing']).ok, false); assert.match(go(['crossing']).text, /safety audit is needed/); assert.equal(go(['crossing', 'light', 'surface', 'speed', 'conflict', 'audit']).ok, true);
});
test('at the contract’s 500 m, clocks reach further and never fewer crashes count', () => {
  const near = clocks(road, D('2017-12-31')), far = clocks(road, D('2017-12-31'), [], 500); assert.ok(far.length < near.length);
  assert.ok(repeats(nh2, 500).again > repeats(nh2).again); for (const c of far) for (const r of c.crashes) assert.ok(Math.abs(r.km - c.at.km) <= 0.5001);
});
test('a light once earned stays while the clock runs', () => {
  assert.equal(at('2015-07-24').light, 'steady'); assert.equal(at('2016-03-13').light, 'steady');
});
test('a file that only says a claim passed is judged again, and the entry that does not hold is named', async () => {
  const t = D('2015-08-14'), night = photo('night'), site = { lat: 23.6, lon: 87.2 }, base = { km: 497.75, works: ['light', 'surface', 'speed'], done: t, print: 'night', taken: night.taken, lat: night.lat, lon: night.lon };
  const file = async (data, f = {}) => append(await append([], { place: '1', by: 'c', kind: 'finding', date: D('2015-07-24'), data: { km: 497.75, site, ...f } }), { place: '1', by: 'c', kind: 'claimed', date: t, data });
  assert.equal(recheck(await file(base), road), null);
  assert.equal(recheck(await file({ ...base, taken: photo('day').taken }), road), 2);              // the refused afternoon photo, renamed 'claimed'
  assert.equal(recheck(await file({ ...base, works: ['light'] }), road), 2);
  assert.equal(recheck(await file({ ...base, lat: null, lon: null }), road), 2);                    // not checked, and not said so
  assert.equal(recheck(await file({ ...base, lat: null, lon: null, unplaced: true }), road), null);
  assert.equal(recheck((await file(base)).slice(1), road), 2);                                       // no site finding before it
  const twice = await append(await file(base), { place: '1', by: 'c', kind: 'claimed', date: t, data: base }); assert.equal(recheck(twice, road), 3); // one photo, used again
});
test('the photo reader can warn but its word is never a decision', () => {
  const w = (text, sure = 0.95) => ({ text, sure });
  assert.equal(boardSays([w('49775'), w('VPJL')], 'VPJL').state, 'read');
  assert.equal(boardSays([w('VPJ1')], 'VPJL').state, 'read');        // L and 1 look alike on a board
  assert.equal(boardSays([w('VPKL')], 'VPJL').state, 'close');
  assert.equal(boardSays([w('H7RT')], 'VPJL').state, 'other');
  assert.equal(boardSays([w('H7RT', 0.4)], 'VPJL').state, 'none');   // not sure enough to accuse anybody
  assert.equal(boardSays([], 'VPJL').state, 'none');
  assert.equal(skySays(0.73, true), 'bright'); assert.equal(skySays(0.16, true), 'fits'); assert.equal(skySays(0.05, false), 'dark'); assert.equal(skySays(0.4, true), 'fits');
});
