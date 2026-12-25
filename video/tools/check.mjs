// Gate before showing anyone anything: node tools/check.mjs
import fs from 'fs';
import crypto from 'crypto';
const J = JSON.parse(fs.readFileSync('film.json', 'utf8')),
  no = [],
  warn = [];
const has = fs.existsSync,
  sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f, 'utf8').replace(/\r/g, '')).digest('hex').slice(0, 12);
const age = (f) => fs.statSync(f).mtimeMs;
if (sha('engine/palette.js') === '325c76be4746')
  no.push("engine/palette.js is still the shipped palette and fonts: derive this film's own");
if (/demo\.js/.test(fs.readFileSync('shots/index.js', 'utf8'))) no.push('shots/demo.js is still in the film');
if (J.title === 'Demo of the template') no.push('film.json still has the demo script');
if (!has('build/timeline.json')) no.push('no voice yet: npm run voice');
else {
  const T = JSON.parse(fs.readFileSync('build/timeline.json', 'utf8'));
  if (JSON.stringify(T.lines.map((l) => l.text)) !== JSON.stringify(J.lines.map((l) => l.text)))
    no.push('the script changed after the voice was made: npm run voice, then npm run sound');
  if (T.total > J.maxSeconds) no.push(`the film is ${T.total} s, the event allows ${J.maxSeconds}`);
  else if (T.total > J.maxSeconds - 2) warn.push(`only ${(J.maxSeconds - T.total).toFixed(1)} s under the limit`);
  if (!has('build/mix.m4a')) no.push('no sound yet: npm run sound');
  else if (age('build/mix.m4a') < age('build/timeline.json')) no.push('the sound is older than the voice: npm run sound');
  const fast = T.lines.filter((l) => l.w.length / l.d > 4).map((l) => l.k);
  if (fast.length) warn.push(`spoken fast (over 4 words a second): ${fast.join(', ')}`);
}
for (const l of J.lines)
  if (/[—–]/.test(l.text)) warn.push(`line ${l.k} has a dash; captions read better with a comma or a full stop`);
const src = fs
  .readdirSync('shots')
  .filter((f) => f.endsWith('.js'))
  .map((f) => fs.readFileSync(`shots/${f}`, 'utf8'))
  .join('\n');
if (/\bpanel\(/.test(src)) warn.push('a still capture is shown with panel(): tell the owner which shot, or record it');
if (!/\bclip\(/.test(src)) no.push('no shot shows a real recording of the app');
if (/Math\.random|Date\.now|performance\.now/.test(src))
  no.push("a shot uses Math.random or a clock: use rnd(n) and t, or the export won't match the preview");
warn.forEach((x) => console.log('note  ', x));
no.forEach((x) => console.log('FIX   ', x));
console.log(no.length ? `${no.length} to fix` : 'ready to show');
process.exit(no.length ? 1 : 0);
