// Contact sheet of exact frames. node tools/grab.mjs out/a.jpg 4 1.2,3.4,...   or "each" (one mid-frame per shot) or "cuts" (0.1 s after each cut)
import fs from 'fs';
import path from 'path';
import { film } from './browser.mjs';
const [, , out = 'out/sheet.jpg', cols = 4, ts = 'each'] = process.argv;
const { b, p, done } = await film({ w: 1920, h: 1080 });
const T =
  ts === 'each' || ts === 'cuts'
    ? await p.evaluate((m) => F.SH.map((s) => (m === 'each' ? (s.a + s.b) / 2 : s.a + 0.1)), ts)
    : ts.split(',').map(Number);
const I = [];
for (const t of T) {
  const r = await p.evaluate((t) => {
    try {
      return F.frame(t);
    } catch (e) {
      return 'ERR ' + e.stack.slice(0, 300);
    }
  }, t);
  if (/^ERR/.test(r)) console.log(t, r);
  I.push({ t, n: r, src: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 88, encoding: 'base64' })) });
}
const w = Math.floor(1920 / cols),
  q = await b.newPage();
await q.setViewport({ width: w * cols, height: 100 });
await q.setContent(
  `<style>*{margin:0}body{display:grid;grid-template-columns:repeat(${cols},1fr);background:#000}div{position:relative}img{width:100%;display:block}b{position:absolute;left:0;top:0;font:600 ${Math.max(15, w / 28)}px sans-serif;color:#fff;background:#000b;padding:2px 6px}</style>${I.map((i) => `<div><img src="${i.src}"><b>${+i.t.toFixed(2)}</b></div>`).join('')}`,
);
fs.mkdirSync(path.dirname(out), { recursive: true });
await q.screenshot({ path: out, type: 'jpeg', quality: 86, fullPage: true });
await done();
console.log(`${T.length} frames in ${out}`);
