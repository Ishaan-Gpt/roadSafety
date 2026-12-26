import test from 'node:test';import assert from 'node:assert';import {scoreHotspot,verifyRepair} from '../engine/hotspot.js';
test('hotspot priority rises with corroboration',()=>{assert.ok(scoreHotspot({passages:10,support:8,quality:.9,severity:.8,exposure:.5}).priority>scoreHotspot({passages:10,support:1,quality:.9,severity:.8,exposure:.5}).priority)});
test('repair improvement',()=>assert.equal(verifyRepair(1,.25),.75));
