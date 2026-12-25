// The same captions as a file: node tools/captions.mjs [out/amber-spot-demo.srt]
import fs from 'fs';
import { film } from './film.mjs';
const F = await film(() => {}), C = await F.p.evaluate(() => window.F.captions.map((c) => [c.t, c.end, c.s]));
await F.done();
const ts = (s) => { const ms = Math.round(s * 1000), p = (n, k = 2) => String(n).padStart(k, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const out = process.argv[2] || 'out/amber-spot-demo.srt';
fs.writeFileSync(out, C.map(([a, b, s], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${s}\n`).join('\n') + '\n');
console.log(out, C.length, 'captions, last ends at', C.at(-1)[1].toFixed(2));
