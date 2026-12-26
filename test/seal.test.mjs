import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSign, generateKeyPairSync } from 'node:crypto';
import { readPhoto } from '../engine/proof.js';
import { browserKey, checkSeal, moveSeal, open, seal, stamp } from '../engine/seal.js';
const jpg = new Uint8Array(fs.readFileSync(new URL('../site/clock/demo-night.jpg', import.meta.url))), taken = Date.UTC(2015, 7, 14, 19, 45), bare = open(jpg).jpeg;
const make = async (sign) => { const p = stamp(bare, { taken, lat: 23.651234, lon: 86.954321 }); return seal(p, { taken, code: 'PYAW' }, sign || await browserKey()); };

test('the time and place are written the way a camera writes them', () => { const p = stamp(bare, { taken, lat: 23.651234, lon: 86.954321 }), r = readPhoto(p.buffer); assert.equal(r.taken, taken); assert.ok(Math.abs(r.lat - 23.651234) < 1e-5 && Math.abs(r.lon - 86.954321) < 1e-5); assert.equal(readPhoto(stamp(bare, { taken }).buffer).lat, null); });
test('an untouched photo has a whole seal, and other tools can still read it', async () => { const s = await make(), r = await checkSeal(s); assert.equal(r.state, 'whole'); assert.equal(r.facts.code, 'PYAW'); assert.equal(readPhoto(s.buffer).taken, taken); });
test('changing any one byte of the picture shows', async () => { const s = await make(); for (const at of [s.length - 3, s.length >> 1, s.length - 5000]) { const x = s.slice(); x[at] ^= 1; assert.notEqual((await checkSeal(x)).state, 'whole'); } });
test('changing the time in the note shows', async () => { const s = await make(), t = Buffer.from(s), at = t.indexOf(String(taken)); assert.ok(at > 0); t[at + 6] ^= 1; assert.equal((await checkSeal(new Uint8Array(t))).state, 'broken'); });
test('a seal moved to another photo shows', async () => { const s = await make(), other = stamp(bare, { taken: taken + 60000 }); assert.equal((await checkSeal(moveSeal(s, other))).state, 'changed'); });
test('a photo with no seal is only called unsealed', async () => { assert.equal((await checkSeal(bare)).state, 'none'); assert.equal((await checkSeal(new Uint8Array([1, 2, 3]))).state, 'none'); });
test('a signature in the form Android gives is accepted', async () => { const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), key = publicKey.export({ type: 'spki', format: 'der' }).toString('base64'); for (let i = 0; i < 40; i++) { const s = await make(async (text) => ({ key, sig: createSign('SHA256').update(text).sign(privateKey).toString('base64') })); assert.equal((await checkSeal(s)).state, 'whole'); } });
