// Films the real app being used: node tools/take.mjs NAME [http://localhost:4173]
// takes/NAME.mjs drives the page with real mouse events. The page's clock is stepped one film frame at a time and photographed at every
// step, so what the app does is the app's own work and no frame is ever dropped, however slow the machine is.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { launch } from './chrome.mjs';
const [, , name, base = process.env.APP || 'http://localhost:4173'] = process.argv;
const take = await import(pathToFileURL(path.resolve(`takes/${name}.mjs`)));
const FPS = 24, DT = 1000 / FPS, SCALE = +(process.env.SCALE || 1), Q = +(process.env.Q || 90), OUT = process.env.OUT || name, DIR = `rec/${OUT}`;
fs.mkdirSync(DIR, { recursive: true });
if (fs.readdirSync(DIR).length) throw Error(DIR + ' already holds a take: give this one another name (OUT=...)');
const b = await launch(), ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE }), p = await ctx.newPage();
p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
await p.clock.install({ time: new Date('2026-12-25T10:00:00+05:30') });
await p.goto(base + take.url);
for (let i = 0; i < 400 && !(await p.$('body[data-ready="true"]')); i++) { await p.clock.runFor(50); await new Promise((r) => setTimeout(r, 30)); }
await p.clock.runFor(1200);
await take.before?.(p);
await p.evaluate(() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:-99px;top:0;z-index:2147483647;pointer-events:none;width:30px;height:42px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
  d.innerHTML = '<svg viewBox="0 0 20 30" width="30" height="45"><path d="M1 1v23l5.6-5.2 4.2 9.4 4.3-1.9-4.2-9.2h7.6z" fill="#1d1e1c" stroke="#fff" stroke-width="1.7"/></svg>';
  d.setAttribute('popover', 'manual'); d.style.margin = 0; d.style.border = 0; d.style.padding = 0; d.style.background = 'none'; d.style.overflow = 'visible';
  document.documentElement.append(d);
  // a dialog sits above everything else, so the pointer has to join it there
  window.__top = () => { try { d.hidePopover(); } catch {} try { d.showPopover(); } catch {} };
  addEventListener('mousemove', (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
  const held = new WeakMap();
  window.__step = (dt) => { for (const a of document.getAnimations()) { if (!held.has(a)) { a.pause(); held.set(a, +a.currentTime || 0); } const t = held.get(a) + dt; held.set(a, t); const end = a.effect?.getComputedTiming().endTime ?? 1e9; if (t >= end) a.finish(); else a.currentTime = t; } };
});
let n = 0, at = [1150, 620];
const events = {}, boxes = {}, move = async (x, y) => { at = [x, y]; await p.mouse.move(x, y); };
await move(...at); await p.evaluate(() => __top());
const each = [];
let rate = 1, owed = 0; // how much of the app's own time passes in a second of film; above 1 only while it plays or scatters
const step = async () => {
  for (const f of each) await f();
  owed += DT * rate; const dt = Math.round(owed); owed -= dt;
  await p.evaluate((dt) => __step(dt), dt);
  await p.clock.runFor(dt);
  fs.writeFileSync(`${DIR}/${String(++n).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: Q, animations: 'allow', caret: 'initial' }));
};
const T0 = take.t0 ?? 0, film = async (t) => { while (T0 + n / FPS < t - 1e-6) await step(); }; // carry on until this second of the film
const wait = async (ms) => { for (let i = 0; i < Math.round(ms / DT); i++) await step(); };
const mark = async (k, sel) => { events[k] = +(n / FPS).toFixed(3); const e = sel && (await p.$(sel)), r = e && (await e.boundingBox()); if (r) boxes[k] = [r.x, r.y, r.width, r.height].map(Math.round); };
const soft = (u) => u * u * (3 - 2 * u);
const point = async (sel) => { const r = await (await p.waitForSelector(sel, { state: 'visible' })).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const hover = async (sel, ms = 700) => { const to = Array.isArray(sel) ? sel : await point(sel), from = at, k = Math.max(2, Math.round(ms / DT)), bow = Math.min(40, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.06); for (let i = 1; i <= k; i++) { const u = soft(i / k); await move(from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - bow * Math.sin(Math.PI * u)); await step(); } };
await mark('start');
await take.run({ page: p, wait, mark, film, rate: (r) => (rate = r), now: () => T0 + n / FPS, hover, step, each,
  click: async (sel, k, ms) => { await hover(sel, ms); await wait(120); if (k) await mark(k, typeof sel === 'string' ? sel : null); await p.mouse.down(); await step(); await p.mouse.up(); await p.evaluate(() => __top()); },
  until: async (sel, k, max = 20000) => { for (let t = 0; t < max; t += DT) { if (await p.$(sel)) break; await step(); await new Promise((r) => setTimeout(r, 15)); } if (k) await mark(k, sel); },
  scroll: async (sel, to, ms = 1200) => { const y0 = await p.evaluate((s) => document.querySelector(s).scrollTop, sel), y1 = typeof to === 'number' ? to : await p.evaluate(([s, t]) => { const a = document.querySelector(s), e = a.querySelector(t); return Math.min(a.scrollHeight - a.clientHeight, a.scrollTop + e.getBoundingClientRect().top - a.getBoundingClientRect().top - 24); }, [sel, to]), k = Math.round(ms / DT); for (let i = 1; i <= k; i++) { await p.evaluate(([s, y]) => (document.querySelector(s).scrollTop = y), [sel, y0 + (y1 - y0) * soft(i / k)]); await step(); } },
});
await mark('end');
await b.close();
fs.writeFileSync(`${DIR}/meta.json`, JSON.stringify({ n, fps: FPS, t0: T0, w: 1920 * SCALE, h: 1080 * SCALE, scale: SCALE, events, boxes }, null, 1));
const all = {};
for (const e of fs.readdirSync('rec', { withFileTypes: true })) if (e.isDirectory() && fs.existsSync(`rec/${e.name}/meta.json`)) all[e.name] = JSON.parse(fs.readFileSync(`rec/${e.name}/meta.json`));
fs.writeFileSync('rec/index.js', `export default ${JSON.stringify(all)};\n`);
console.log(`${name}: ${n} frames, ${(n / FPS).toFixed(1)} s`, JSON.stringify(events));
