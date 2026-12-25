// Runs every sixth of a second of the film and reports exceptions; draws some frames twice to prove same time = same picture.
// Split a long film: node tools/sweep.mjs 0 80   and   node tools/sweep.mjs 80 160   at the same time.
import { film, num } from './browser.mjs';
const { p, done } = await film({ w: 640, h: 360, q: 'cap=1&rs=0.25' });
const r = await p.evaluate(
  (a, z) => {
    z = Math.min(z, TL.total);
    const e = {},
      c = document.createElement('canvas'),
      x = c.getContext('2d', { willReadFrequently: true });
    c.width = 160;
    c.height = 90;
    const pix = (t) => (
      F.frame(t),
      x.drawImage(document.getElementById('gl'), 0, 0, 160, 90),
      x.drawImage(document.getElementById('hud'), 0, 0, 160, 90),
      x.getImageData(0, 0, 160, 90).data
    );
    let n = 0;
    for (let t = a; t < z; t += 1 / 6)
      try {
        F.frame(t);
        n++;
      } catch (y) {
        (e[y.message] ??= []).push(+t.toFixed(2));
      }
    // each shot, three moments, drawn twice with another part of the film in between: the difference should be exactly 0
    const drift = [];
    let most = 0,
      pairs = 0;
    for (const s of F.SH.filter((s) => s.b > a && s.a < z)) {
      let worst = 0;
      for (const f of [0.2, 0.5, 0.8]) {
        const t = s.a + (s.b - s.a) * f;
        let A, B;
        try {
          A = pix(t);
          F.frame((t + TL.total / 3) % TL.total);
          B = pix(t);
        } catch (y) {
          (e[y.message] ??= []).push(+t.toFixed(2));
          continue;
        }
        let d = 0;
        for (let i = 0; i < A.length; i++) d += Math.abs(A[i] - B[i]);
        worst = Math.max(worst, d / A.length);
        pairs++;
      }
      most = Math.max(most, worst);
      if (worst > 0.05) drift.push(`${s.name} (${worst.toFixed(2)})`);
    }
    return { n, e, drift, most, pairs, a, z };
  },
  num(process.argv[2], 0),
  num(process.argv[3], 1e9),
);
await done();
console.log(
  `${r.a}-${r.z} s: ${r.n} frames, errors ${JSON.stringify(r.e).slice(0, 400)}, ${r.drift.length ? 'NOT REPEATABLE: ' + r.drift.join(', ') : `repeatable (${r.pairs} pairs, largest difference ${r.most.toFixed(3)})`}`,
);
process.exit(Object.keys(r.e).length || r.drift.length ? 1 : 0);
