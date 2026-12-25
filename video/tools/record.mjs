// Records the real app being used, for apps that open without a sign-in (your dev server, a staging build, a public page).
//   node tools/record.mjs demo        runs takes/demo.mjs  ->  rec/demo/0001.jpg... and its moments in rec/index.js
// Signed-in app? Never type a password into a script. Record the owner's own window instead: see references/app-recording.md.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
import { save } from './frames.mjs';
const name = process.argv[2];
if (!name || !fs.existsSync(`takes/${name}.mjs`))
  (console.log('usage: node tools/record.mjs <name>, with takes/<name>.mjs'), process.exit(1));
const take = await import(pathToFileURL(path.resolve(`takes/${name}.mjs`)));
const { width = 1536, height = 730, scale = 1.25, fps = 15 } = take.size || {};
const srv = await serve(),
  b = await launch({ width, height, deviceScaleFactor: scale }),
  p = await b.newPage();
await p.goto(take.url.startsWith('/') ? srv.url + take.url : take.url, { waitUntil: 'networkidle2' });
await take.before?.(p);
// headless Chrome paints no pointer, so draw one exactly where the real mouse events land
await p.evaluate(() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:-99px;top:0;z-index:2147483647;pointer-events:none;width:26px;height:34px';
  d.innerHTML =
    '<svg viewBox="0 0 20 30" width="26" height="34"><path d="M1 1v23l5.6-5.2 4.2 9.4 4.3-1.9-4.2-9.2h7.6z" fill="#1c1019" stroke="#fff" stroke-width="1.8"/></svg>';
  document.documentElement.append(d);
  addEventListener(
    'mousemove',
    (e) => {
      d.style.left = e.clientX + 'px';
      d.style.top = e.clientY + 'px';
    },
    true,
  );
});
const cdp = await p.createCDPSession(),
  shots = [],
  events = {},
  now = () => Date.now() / 1000,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
cdp.on('Page.screencastFrame', (f) => {
  shots.push([f.metadata.timestamp, Buffer.from(f.data, 'base64')]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
let at = [width * 0.6, height * 0.6];
await p.mouse.move(...at);
await cdp.send('Page.startScreencast', {
  format: 'jpeg',
  quality: 92,
  maxWidth: Math.round(width * scale),
  maxHeight: Math.round(height * scale),
  everyNthFrame: 1,
});
await sleep(300);
const t0 = now(),
  boxes = {},
  // a moment, and optionally the element it happens on: clip().box(name) gives its place, so no highlight is ever guessed
  mark = async (k, sel) => {
    events[k] = +(now() - t0).toFixed(3);
    const r = sel && (await (await p.$(sel))?.boundingBox());
    if (r) boxes[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round((v * 1536) / width));
  };
const point = async (sel) => {
  const e = await p.waitForSelector(sel, { visible: true, timeout: 15000 });
  await e.scrollIntoView();
  const r = await e.boundingBox();
  return [r.x + r.width / 2, r.y + r.height / 2];
};
const hover = async (sel, ms = 550) => {
  const to = Array.isArray(sel) ? sel : await point(sel),
    from = at,
    n = Math.max(2, Math.round(ms / 16)),
    s0 = Date.now();
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      k = u * u * (3 - 2 * u);
    await p.mouse.move(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k);
    await sleep(Math.max(0, s0 + ms * u - Date.now()));
  }
  at = to;
};
await mark('start');
await take.run({
  page: p,
  mark,
  wait: sleep,
  hover,
  click: async (sel, m) => {
    await hover(sel);
    await sleep(120);
    if (m) await mark(m, sel);
    await p.mouse.click(...at);
  },
  type: async (sel, text, m) => {
    await hover(sel);
    await p.mouse.click(...at);
    if (m) await mark(m, sel);
    await p.keyboard.type(text, { delay: 55 });
  },
  scroll: async (to, ms = 900) =>
    p.evaluate(
      (to, ms) =>
        new Promise((ok) => {
          const y0 = scrollY,
            y1 = typeof to === 'number' ? to : document.querySelector(to).getBoundingClientRect().top + scrollY - 90,
            s = performance.now();
          const f = (n) => {
            const u = Math.min(1, (n - s) / ms);
            scrollTo(0, y0 + (y1 - y0) * u * u * (3 - 2 * u));
            u < 1 ? requestAnimationFrame(f) : ok();
          };
          requestAnimationFrame(f);
        }),
      to,
      ms,
    ),
  until: async (sel, m) => {
    await p.waitForSelector(sel, { visible: true, timeout: 60000 });
    if (m) await mark(m, sel);
  },
});
await sleep(500);
await mark('end');
await cdp.send('Page.stopScreencast');
await b.close();
srv.close();
if (!shots.length) (console.log('FAILED: Chrome sent no frames'), process.exit(1));
const n = Math.ceil(events.end * fps) + 1,
  F = [];
for (let i = 0, k = 0; i < n; i++) {
  while (k < shots.length - 1 && shots[k + 1][0] <= t0 + i / fps) k++;
  F.push(shots[k][1]);
}
save(name, F, { fps, t0: 0, w: Math.round(width * scale), h: Math.round(height * scale), events, boxes });
