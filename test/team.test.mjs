import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AGENTS, Team } from '../agents/team.js';
import { index } from '../engine/records.js';
import { broken } from '../engine/file.js';

const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url), 'utf8')), [road] = index(records.filter((r) => r.road.startsWith('NH-2') && r.km >= 398.24 && r.km <= 521.12), 250); road.km = [398.24, 521.12];
const sees = async (key, code) => ({ words: [{ text: code, sure: 0.99 }], sky: key === 'night' ? 0.15 : 0.7, ms: 1 });
const team = async (until, more = {}) => { const t = new Team({ road, read: sees, start: road.list[0].date - 864e5, people: false, ...more }); while (t.today < until) await t.day(); return t; };
const place = (t) => [...t.cases.values()].find((c) => Math.abs(c.km - 497.75) < 0.01);

test('the agents carry a real place from the crash to a person, and stop there', async () => {
  const t = await team(Date.UTC(2015, 7, 14)), c = place(t); assert.equal(c.crashes.length, 2); assert.equal(c.urgency, 'Urgent'); assert.equal(c.stage, 'visit'); assert.equal(c.late, true); assert.equal(c.plan.dark, true);
  await t.visit(c); assert.match(c.code, /^[A-Z0-9]{4}$/);
  await t.prove(c, 'day'); assert.equal(c.stage, 'repair'); assert.equal(c.proofs.at(-1).pass, false); assert.equal(c.proofs.at(-1).reader, null, 'a stopped proof does not reach the photo agent');
  await t.prove(c, 'night'); assert.equal(c.stage, 'engineer'); assert.equal(c.proofs.at(-1).reader.state, 'read');
  for (let i = 0; i < 20; i++) await t.day(); assert.equal(c.stage, 'engineer', 'nobody but a person moves it on');
  await t.decide(c, true); assert.equal(c.stage, 'quiet'); assert.equal(await broken(t.log), null);
});
test('a new crash opens a repaired place again', async () => {
  const t = await team(Date.UTC(2015, 11, 31), { people: true }); const again = [...t.cases.values()].filter((c) => c.history.some((x) => /the case opens again/.test(x.text)));
  assert.ok(again.length > 0); for (const c of again) assert.ok(c.crashes.length > 1); assert.equal(await broken(t.log), null); assert.equal(Object.values(t.runs).reduce((n, r) => n + r.stopped, 0), 0);
});
test('a wrong code is a warning for the engineer, not a decision', async () => {
  const t = await team(Date.UTC(2015, 7, 14), { read: async () => ({ words: [{ text: 'ZZZZ', sure: 0.99 }], sky: 0.9, ms: 1 }) }), c = place(t); await t.visit(c); await t.prove(c, 'night');
  assert.equal(c.stage, 'engineer'); assert.notEqual(c.proofs.at(-1).reader.state, 'read'); assert.equal(c.proofs.at(-1).reader.sky, 'bright');
});
test('a photo taken far away is stopped, and a wrong board reaches a person', async () => {
  const t = await team(Date.UTC(2015, 7, 14)), c = place(t); await t.visit(c); await t.prove(c, 'night', { far: 1900 }); assert.equal(c.stage, 'repair'); assert.equal(c.proofs.at(-1).checks.find((x) => x.id === 'position').ok, false);
  await t.prove(c, 'night', { board: 'K7RP' }); assert.equal(c.stage, 'engineer'); assert.notEqual(c.proofs.at(-1).reader.state, 'read'); await t.decide(c, false); assert.equal(c.stage, 'repair');
});
test('a made-up crash wakes the agents in order, and a wrong one is ignored', async () => {
  const t = await team(Date.UTC(2015, 6, 1)), n = t.cases.size; t.hops.splice(0); await t.test({ km: 450, who: 'pedestrian', severity: 'fatal', hour: 21 });
  assert.equal(t.cases.size, n + 1); assert.deepEqual(t.hops.map((x) => `${x.from}>${x.to}`), ['police>intake', 'intake>clock', 'clock>priority', 'priority>planner', 'planner>contractor']);
  await t.test({ km: 9999, who: 'pedestrian', severity: 'fatal', hour: 21 }); await t.test({ km: 450, who: '<b>', severity: 'fatal', hour: 21 }); assert.equal(t.cases.size, n + 1); const before = t.next; await t.day(); assert.ok(t.next >= before);
});
test('one agent failing does not stop the others or let a repair through', async () => {
  const t = await team(Date.UTC(2015, 7, 14), { read: async () => { throw new Error('no memory'); } }), c = place(t); await t.visit(c); await t.prove(c, 'night');
  assert.equal(t.runs.reader.stopped, 1); assert.equal(c.stage, 'engineer'); assert.match(c.history.at(-1).text, /read the board yourself/); assert.equal(await t.day(), true);
});
test('no agent can write an acceptance', () => { const src = AGENTS.map((a) => Team.prototype[a.id].toString()).join('\n'); assert.doesNotMatch(src, /'accepted',|stage = 'quiet'|decide\(/); });
