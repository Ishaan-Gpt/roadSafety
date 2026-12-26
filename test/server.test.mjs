import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve } from '../server/index.mjs';
import { append } from '../engine/file.js';
import { fingerprint, readPhoto } from '../engine/proof.js';

const D = (y, m, d) => Date.UTC(y, m - 1, d), keys = { Contractor: 'c-key', Engineer: 'e-key', Reader: 'r-key' };
async function up(t, more = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amber-')), s = serve({ dir, keys, ...more }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); t.after(() => { s.closeAllConnections(); s.close(); fs.rmSync(dir, { recursive: true }); });
  const base = `http://127.0.0.1:${s.address().port}`;
  const ask = async (key, at, body, headers = {}) => { const r = await fetch(base + at, { method: body ? 'POST' : 'GET', headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), ...headers }, body: body && JSON.stringify(body) }); return { code: r.status, body: await r.json().catch(() => null) }; };
  return { base, dir, ask, post: (key, log, photos = {}) => ask(key, '/api/case/nh2', { log, last: log.at(-1).print, reach: 250, photos }) };
}
const km = 497.75, visit = (log = []) => append(log, { place: '497.750', by: 'Contractor', kind: 'finding', date: D(2015, 7, 24), data: { km } });
const photo = (name) => { const b = fs.readFileSync(new URL(`../site/clock/demo-${name}.jpg`, import.meta.url)); return { b, url: `data:image/jpeg;base64,${b.toString('base64')}`, ...readPhoto(new Uint8Array(b).buffer) }; };
async function claim(log, name, over = {}) { const p = photo(name), print = await fingerprint(new Uint8Array(p.b)); return { print, photos: { [print]: p.url }, log: await append(log, { place: '497.750', by: 'Contractor', kind: 'claimed', date: D(2015, 8, 14), data: { km, works: ['light', 'surface', 'speed'], done: D(2015, 8, 14), print, taken: p.taken, lat: p.lat, lon: p.lon, flat: false, unplaced: true, ...over } }) }; }
const yes = (c, over = {}) => append(c.log, { place: '497.750', by: 'Engineer', kind: 'accepted', date: D(2015, 8, 17), data: { km, works: ['light', 'surface', 'speed'], done: D(2015, 8, 14), print: c.print, ...over } });

test('contractor and engineer share one case file, and each can only write as themselves', async (t) => {
  const s = await up(t), a = await visit();
  assert.equal((await s.post(null, a)).code, 401); assert.equal((await s.post('wrong', a)).code, 401);
  assert.equal((await s.post('e-key', a)).code, 403); assert.equal((await s.post('r-key', a)).code, 403);
  assert.equal((await s.post('c-key', a)).code, 200);
  const c = await claim(a, 'night'); assert.equal((await s.post('c-key', c.log, c.photos)).code, 200);
  const done = await yes(c); assert.equal((await s.post('c-key', done)).code, 403, 'the contractor cannot accept their own repair');
  assert.equal((await s.post('e-key', done)).code, 200);
  const seen = await s.ask('c-key', '/api/case/nh2'); assert.equal(seen.body.log.length, 3); assert.equal(Object.keys(seen.body.photos).length, 1);
  assert.equal((await s.post('e-key', await yes({ log: done, print: c.print }))).code, 409, 'the same repair is not accepted twice');
});
test('the server judges the proof again, whatever the page said', async (t) => {
  const s = await up(t), a = await visit(); await s.post('c-key', a);
  const day = await claim(a, 'day'); assert.equal((await s.post('c-key', day.log, day.photos)).code, 409, 'an afternoon photo for a night crash');
  const night = await claim(a, 'night'); assert.equal((await s.post('c-key', night.log)).code, 400, 'no photo');
  assert.equal((await s.post('c-key', night.log, { [night.print]: photo('day').url })).code, 409, 'another photo');
  const lied = await claim(a, 'day', { taken: photo('night').taken }); assert.equal((await s.post('c-key', lied.log, lied.photos)).code, 409, 'a time that is not in the photo');
  assert.equal((await s.post('e-key', await yes({ log: a, print: 'x' }))).code, 409, 'nothing was claimed');
  assert.equal((await s.ask('c-key', '/api/case/nh2')).body.log.length, 1, 'nothing bad was saved');
});
test('two people writing at once cannot lose an entry', async (t) => {
  const s = await up(t), a = await visit(), b = await append([], { place: '497.750', by: 'Contractor', kind: 'rider', date: D(2015, 7, 24), data: { km } });
  assert.deepEqual((await Promise.all([s.post('c-key', a), s.post('c-key', b)])).map((x) => x.code).sort(), [200, 409]);
});
test('a real road takes no demo photos and no old dates', async (t) => {
  const s = await up(t, { live: true, now: () => D(2015, 8, 14) });
  assert.equal((await s.post('c-key', await visit())).code, 409);
  const b = await append([], { place: '497.750', by: 'Contractor', kind: 'finding', date: D(2015, 8, 14), data: { km } }); assert.equal((await s.post('c-key', b)).code, 200);
  const c = await claim(b, 'night', { demo: 'night' }); assert.equal((await s.post('c-key', c.log, c.photos)).code, 400);
});
test('saved cases, other sites and big bodies are kept out', async (t) => {
  const s = await up(t); assert.equal((await fetch(`${s.base}/.amber-store/nh2.json`)).status, 403); assert.equal((await fetch(`${s.base}/.git/config`)).status, 403);
  assert.equal((await s.ask('c-key', '/api/case/nh2', null, { origin: 'https://elsewhere.example' })).code, 403);
  assert.equal((await s.ask('c-key', '/api/case/nope')).code, 404); assert.equal((await fetch(`${s.base}/clock.html`)).status, 200);
});
test('an AI assistant can look and try, but has no tool that accepts a repair', async (t) => {
  const s = await up(t), call = async (method, params, key = 'r-key') => s.ask(key, '/mcp', { jsonrpc: '2.0', id: 1, method, params }), tool = async (name, args) => { const r = (await call('tools/call', { name, arguments: args })).body.result; return r.isError ? r : JSON.parse(r.content[0].text); };
  assert.equal((await call('tools/list', {}, 'wrong')).code, 401); assert.equal((await call('initialize', { protocolVersion: '2025-06-18' })).body.result.serverInfo.name, 'amber-spot');
  const names = (await call('tools/list')).body.result.tools.map((x) => x.name); assert.deepEqual(names, ['list_places', 'read_case', 'try_proof', 'compare_lists']);
  const p = await tool('list_places', { road: 'nh2', date: '2015-08-14' }); assert.equal(p[0].km, 497.75); assert.equal(p[0].crashes.at(-1).hour, 21);
  const q = { road: 'nh2', km, works: ['light', 'surface', 'speed'], date: '2015-08-14' };
  assert.equal((await tool('try_proof', { ...q, photo_taken: '2015-08-14T14:10' })).pass, false); assert.equal((await tool('try_proof', { ...q, photo_taken: '2015-08-14T19:45' })).pass, true);
  const csv = fs.readFileSync(new URL('../data/sample-register.csv', import.meta.url), 'utf8').split('\n'); assert.equal((await tool('compare_lists', { police_csv: csv.join('\n'), contractor_csv: csv.filter((_, i) => i !== 5).join('\n') })).length, 1);
  assert.ok((await tool('try_proof', { ...q, km: 1, photo_taken: '2015-08-14T19:45' })).isError);
});
