// Films the real clock.html being used: node make/app.mjs [http://localhost:4173]
// Real mouse events. The page's clock is stepped one film frame at a time and photographed at every step, so no frame is dropped.
import fs from 'fs';
import { launch } from '../tools/chrome.mjs';
const base = process.argv[2] || 'http://localhost:4173', FPS = 24, DT = 1000 / FPS, DIR = 'rec/clock', T0 = 25.9, END = 83.6;
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const TL = JSON.parse(fs.readFileSync('build/timeline.json')), said = (k, w) => TL.lines.find((l) => l.k === k).w.find((x) => x[2].toLowerCase().startsWith(w))[0];
const b = await launch(), p = await (await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, locale: 'en-IN' })).newPage();
p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
await p.clock.install({ time: new Date('2026-12-26T10:00:00+05:30') });
await p.goto(base + '/clock.html#road=nh2&date=2015-04-18&km=497.75');
const tick = async (n) => { for (let i = 0; i < n; i++) { await p.clock.runFor(50); await new Promise((r) => setTimeout(r, 25)); } };
for (let i = 0; i < 300 && !(await p.$('body[data-ready="true"]')); i++) await tick(1);
await tick(20);
await p.evaluate(() => {
  const d = document.createElement('div');
  d.innerHTML = '<svg viewBox="0 0 20 30" width="30" height="45"><path d="M1 1v23l5.6-5.2 4.2 9.4 4.3-1.9-4.2-9.2h7.6z" fill="#1d1e1c" stroke="#fff" stroke-width="1.7"/></svg>';
  d.setAttribute('popover', 'manual'); d.style.cssText = 'position:fixed;margin:0;border:0;padding:0;background:none;overflow:visible;pointer-events:none;width:30px;height:42px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
  document.documentElement.append(d);
  window.__top = () => { try { d.hidePopover(); } catch {} try { d.showPopover(); } catch {} };
  addEventListener('mousemove', (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
  const held = new WeakMap();
  window.__step = (dt) => { for (const a of document.getAnimations()) { if (!held.has(a)) { a.pause(); held.set(a, +a.currentTime || 0); } const t = held.get(a) + dt; held.set(a, t); const end = a.effect?.getComputedTiming().endTime ?? 1e9; if (t >= end) a.finish(); else a.currentTime = t; } };
});
let n = 0, at = [900, 700]; const events = {}, boxes = {}, now = () => T0 + n / FPS;
const box = async (k, q) => { const e = await p.$(q), r = e && (await e.boundingBox()); if (r) boxes[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
const step = async () => { await p.evaluate((d) => __step(d), DT); await p.clock.runFor(n % 3 ? 42 : 41); fs.writeFileSync(`${DIR}/${String(n++).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: 88, animations: 'allow', caret: 'initial' })); };
const until = async (t) => { while (now() < t - 1e-6) await step(); };
const soft = (u) => u * u * (3 - 2 * u), top = () => p.evaluate(() => __top());
const move = async (q, t) => { // arrive at this second of the film
  const e = await p.waitForSelector(q); await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox(), to = [r.x + Math.min(r.width / 2, 150), r.y + r.height / 2], from = at, k = Math.max(1, Math.round((t - now()) * FPS)), bow = Math.min(40, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.06);
  for (let i = 1; i <= k; i++) { const u = soft(i / k); at = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - bow * Math.sin(Math.PI * u)]; await p.mouse.move(...at); await step(); }
};
const click = async (q, t, name, lead = 0.55) => { await until(t - lead); await move(q, t); events[name] = now(); await p.mouse.down(); await p.mouse.up(); await new Promise((r) => setTimeout(r, 120)); await top(); await step(); };
const day = async (d) => { await p.evaluate((d) => { location.hash = `road=nh2&date=${d}&km=497.75`; }, d); await tick(3); events['day ' + d] = now(); };
await p.mouse.move(...at); await top();
await box('stone', '#place'); await box('queue', '.queue');
await click('#next', 26.9, 'starts', 0.9); await box('ring', '.ring'); await box('contractor', '#contractor'); await box('engineer', '#engineer');
await click('#next', said('clock', 'police') + 0.4, 'again', 0.5); await box('ring2', '.ring');
await until(said('order', 'which')); await move('#queue li:first-child button', said('order', 'first')); await box('first', '#queue li:first-child');
await until(37.3); await day('2015-07-24'); await until(37.6); await move('#contractor input[value=rider]', said('blame', "rider")); await until(said('blame', 'stays') + 0.6);
await click('#contractor input[value=road]', 41.5, 'road', 0.4); await click('#put-finding', 41.98, 'wrote', 0.35); 
await day('2015-08-14'); await box('contractor2', '#contractor');
await click('#contractor input[value=light]', 42.75, 'light', 0.5); await click('#contractor input[value=speed]', 43.35, 'speed', 0.35); await click('[data-photo=day]', 44.2, 'photo', 0.55); await click('#fixed', said('fixed', 'fixed') + 0.35, 'fixed', 0.9);
await new Promise((r) => setTimeout(r, 200)); await box('verdict', '#verdict'); await box('say', '#verdict .say'); await box('fig', '#verdict figure');
await until(58.6); await click('#verdict-close', 59.1, 'close1', 0.5); await click('[data-photo=night]', said('night', 'after'), 'photo2', 0.7); await click('#fixed', said('night', 'proof') - 0.15, 'fixed2', 0.7);
await click('#verdict-close', said('night', 'opens') + 0.35, 'close2', 0.6); await box('engineer2', '#engineer');
await until(64.6); await day('2015-08-17'); await click('#accept', said('year', 'accepted') + 0.2, 'accept', 0.8);
await until(71.6);
// the other ending, set up while the film is out on the road
await p.evaluate(() => document.querySelector('#clear').click()); await tick(4); await day('2015-07-24');
await p.evaluate(() => document.querySelector('#contractor input[value=rider]').click()); await tick(3); await p.evaluate(() => document.querySelector('#put-finding').click()); await tick(6);
await until(76.5); await click('#next', said('again', 'person') - 0.2, 'next', 0.9); await box('told', '#contractor .told'); await box('told2', '#engineer .told');
await until(said('again', "rider's") - 0.7); await move('#contractor .told', said('again', "rider's")); await until(END);
await b.close();
fs.writeFileSync(`${DIR}/meta.json`, JSON.stringify({ n, fps: FPS, t0: T0, w: 1600, h: 900, events, boxes }, null, 1));
console.log(n, 'frames', JSON.stringify(events), JSON.stringify(boxes));
