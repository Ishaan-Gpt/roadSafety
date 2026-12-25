// Storyboard from the film's own frames: out/storyboard-1.png, -2.png... Give each shot its { cam, snd } note.
import fs from 'fs';
import { film } from './browser.mjs';
const { b, p, done } = await film();
const S = await p.evaluate(() =>
  F.SH.map((s) => {
    const t = s.t ?? (s.a + s.b) / 2;
    const l = TL.lines.filter((l) => l.t <= t + 0.6).pop();
    return {
      t,
      name: s.name,
      cam: s.cam || '',
      snd: s.snd || '',
      ch: l.chapter,
      say: l.w
        .filter((w) => w[0] >= s.a - 0.1 && w[0] < s.b)
        .map((w) => w[2])
        .join(' '),
    };
  }),
);
for (const s of S) {
  await p.evaluate((t) => void F.frame(t), s.t);
  s.img = 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 86, encoding: 'base64' }));
}
const { C, TL } = await p.evaluate(async () => ({ C: (await import('/engine/palette.js')).C, TL }));
const mm = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ch = TL.lines.filter((l, i, a) => l.chapter !== a[i - 1]?.chapter),
  hue = [C.brick, C.paddyD, C.tarM, C.yellowD];
const css = `*{box-sizing:border-box;margin:0}body{width:2400px;background:${C.limeS};font-family:"Anek Latin Variable",sans-serif;color:${C.tar};padding:56px}h1{font-size:72px}header p{font-size:30px;margin:6px 0 24px}.r{display:flex;height:70px;border-radius:14px;overflow:hidden;margin-bottom:36px}.r div{color:${C.lime};font:700 23px "Anek Latin Variable";padding:12px 10px;overflow:hidden}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:40px 34px}.c{background:${C.lime};border-radius:18px;overflow:hidden}.c img{width:100%;display:block}.b{padding:18px 26px 26px;font-size:26px;line-height:1.3}.b h2{font-size:32px}.b h2 b{color:${C.brick};margin-right:14px}.b p{margin-top:8px}`;
fs.mkdirSync('out', { recursive: true });
const font =
  '<style>@font-face{font-family:"Anek Latin Variable";src:url(/node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2);font-weight:100 900}</style>';
const q = await b.newPage(),
  pages = Math.ceil(S.length / 12);
await q.setViewport({ width: 2400, height: 1200 });
for (let i = 0; i < pages; i++) {
  fs.writeFileSync(
    'out/board.html',
    '<!doctype html><meta charset="utf-8">' +
      `${font}<style>${css}</style><header><h1>${x(TL.title)}, storyboard ${i + 1} of ${pages}</h1><p>${mm(TL.total)}, ${S.length} shots, every frame from the real scenes</p></header><div class=r>${ch.map((l, j) => `<div style="background:${hue[j % 4]};flex:${(ch[j + 1]?.t ?? TL.total) - (j ? l.t : 0)}">${x(l.chapter)}</div>`).join('')}</div><div class=g>${S.slice(
        i * 12,
        i * 12 + 12,
      )
        .map(
          (s) =>
            `<div class=c><img src="${s.img}"><div class=b><h2><b>${mm(s.t)}</b>${x(s.name)}</h2><p><b>Says</b> ${x(s.say) || 'nothing, sound only'}</p><p><b>Camera</b> ${x(s.cam)}</p><p><b>Sound</b> ${x(s.snd)}</p></div></div>`,
        )
        .join('')}</div>`,
  );
  await q.goto(p.url().replace(/preview.*/, 'out/board.html'));
  await q.evaluate(() => document.fonts.ready);
  await q.screenshot({ path: `out/storyboard-${i + 1}.png`, fullPage: true });
}
fs.unlinkSync('out/board.html');
await done();
console.log(`${S.length} shots on ${pages} board${pages > 1 ? 's' : ''} in out/`);
