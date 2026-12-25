// Plays the preview like a person would and reports the frame rate. node tools/live.mjs [seconds] [from]   Run it alone, nothing else on the GPU.
import { film, num } from './browser.mjs';
const { p, done } = await film({ q: '', ready: 'WARM', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const sec = num(process.argv[2], 15),
  from = num(process.argv[3], 0);
await p.evaluate((from) => {
  const a = document.getElementById('a');
  a.currentTime = from;
  window.D = [];
  let l = 0;
  const f = (n) => {
    if (l && !a.paused) D.push([a.currentTime, n - l]);
    l = n;
    requestAnimationFrame(f);
  };
  document.getElementById('go').click();
  requestAnimationFrame(f);
}, from);
await new Promise((r) => setTimeout(r, sec * 1000));
console.log(
  await p.evaluate(() => {
    const o = {};
    for (const [t, d] of D) (o[Math.floor(t / 5) * 5] ??= []).push(d);
    return (
      Object.entries(o)
        .map(
          ([k, v]) =>
            `${k}s ${(1000 / (v.reduce((a, b) => a + b) / v.length)).toFixed(0)}fps (worst frame ${Math.max(...v).toFixed(0)}ms)`,
        )
        .join(', ') || 'nothing played'
    );
  }),
);
await done();
