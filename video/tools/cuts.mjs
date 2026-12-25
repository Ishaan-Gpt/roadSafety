// Writes every shot's start to build/cuts.json (the score puts a whip on each) and checks the shots cover the film.
import fs from 'fs';
import { film } from './browser.mjs';
const { p, done } = await film({ w: 320, h: 180, q: 'cap=1&rs=0.1' });
const { S, total } = await p.evaluate(() => ({ S: F.SH.map((s) => ({ a: s.a, b: s.b, name: s.name })), total: TL.total }));
await done();
fs.writeFileSync('build/cuts.json', JSON.stringify(S.map((s) => +s.a.toFixed(3))));
let bad = 0;
const say = (m) => (bad++, console.log('PROBLEM', m));
if (Math.abs(S[0].a) > 0.01) say(`the first shot starts at ${S[0].a}`);
S.forEach((s, i) => {
  if (s.b <= s.a) say(`"${s.name}" has no length`);
  if (S[i + 1] && Math.abs(S[i + 1].a - s.b) > 0.02)
    say(
      `${S[i + 1].a > s.b ? 'gap' : 'overlap'} between "${s.name}" (${s.b.toFixed(2)}) and "${S[i + 1].name}" (${S[i + 1].a.toFixed(2)})`,
    );
});
if (S.at(-1).b < total - 0.02) say(`the last shot ends at ${S.at(-1).b.toFixed(2)}, the film at ${total}`);
const L = S.map((s) => s.b - s.a),
  long = S.filter((s) => s.b - s.a > 8);
console.log(
  `${S.length} shots in ${total} s, average ${(total / S.length).toFixed(1)} s, longest ${Math.max(...L).toFixed(1)} s${long.length ? '; over 8 s: ' + long.map((s) => s.name).join(', ') : ''}`,
);
process.exit(bad ? 1 : 0);
