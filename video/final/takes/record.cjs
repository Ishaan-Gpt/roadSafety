// Films the real site as it runs. Each take is a folder of JPEG frames at 2560x1440 with the time of every frame, and the time of each thing we pressed.
// node takes/record.cjs <take> ; needs `node scripts/serve.mjs 4173` running in the repo.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = 'http://localhost:4173/', OUT = path.join(__dirname, '..', 'rec');
const take = process.argv[2], W = +(process.env.VW || 1440), H = +(process.env.VH || W * 9 / 16), D = 2560 / W;
const TAKES = {
  clock: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'clock.html'); await wait(1500);
    await rec(); await wait(600);
    const next = async (n) => { await p.evaluate(() => document.querySelector('#guide-go').click()); mark('s' + n); };
    await p.click('#demo'); mark('s1'); await wait(3500);
    for (let n = 2; n <= 6; n++) { await next(n); await p.waitForFunction((k) => document.body.dataset.guide == k, n, { timeout: 20000 }); mark('done' + n); await box('after' + n); await wait(n === 4 ? 3500 : 2600); }
  },
  dash: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'dashboard.html'); await p.waitForSelector('body[data-ready]'); await wait(1500);
    await rec(); await wait(500); await box('overview'); await p.selectOption('#speed', '8'); await p.click('#play'); mark('play'); await wait(6000);
    await p.click('#links a[data-to=cases]'); mark('cases'); await wait(700); await box('cases'); await wait(4500);
    await p.click('#links a[data-to=agents]'); mark('agents'); await wait(500); await box('agents'); await wait(9000);
    mark('end-agents');
  },
  send: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'dashboard.html#agents'); await p.waitForSelector('body[data-ready]'); await p.selectOption('#speed', '8'); await p.click('#play'); await wait(5000); await p.click('#play'); await wait(2500);
    await p.evaluate(() => document.querySelector('.try').scrollIntoView({ block: 'center' })); await wait(700);
    await rec(); await wait(1200); await box('form'); await p.click('.try button.main'); mark('send'); await wait(900); await box('sent'); await wait(4500);
  },
  case: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'dashboard.html'); await p.waitForSelector('body[data-ready]'); await p.uncheck('#people'); await p.selectOption('#speed', '8'); await p.click('#play');
    await p.waitForFunction(() => /2[3-9] July|August/.test(document.querySelector('#day').textContent), null, { timeout: 40000 }); await p.click('#play'); await wait(800);
    console.log(await p.evaluate(() => document.querySelector('#day').textContent + ' | ' + [...document.querySelectorAll('.two table tr')].map((x) => x.textContent).join(' / ')));
    await p.click('#links a[data-to=cases]'); await wait(600); await rec(); await wait(700);
    await p.evaluate(() => [...document.querySelectorAll('.board button')].find((b) => /497\.75/.test(b.textContent)).click()); mark('open'); await wait(1500); await box('open');
    const act = async (k, ms) => { await p.waitForSelector(`#case [data-act=${k}]:not([disabled])`, { timeout: 15000 }); await box('b-' + k); await p.click(`#case [data-act=${k}]`); mark(k); await wait(ms); };
    await act('noon', 3200); await box('stopped');
    await act('night', 1000); await p.waitForSelector('#case [data-act=accept]', { timeout: 20000 }); mark('engineer'); await wait(1600); await box('engineer');
    const n = await p.locator('#case .ask input').count(); for (let i = 0; i < n; i++) { await p.locator('#case .ask input').nth(i).click(); mark('tick' + i); await wait(280); }
    await wait(400); await act('accept', 2500); await box('accepted');
    console.log(await p.evaluate(() => document.querySelector('#case').innerText.slice(0, 1500)));
  },
  phonedash: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'dashboard.html'); await p.waitForSelector('body[data-ready]'); await wait(1200); await rec(); await wait(300); await p.selectOption('#speed', '8'); await p.click('#play'); mark('play'); await wait(2500); await p.evaluate(() => scrollTo({ top: 420, behavior: 'smooth' })); await wait(2500);
  },
  camera: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'camera.html?demo'); await wait(2000); await rec(); await wait(700); await p.click('#shoot'); mark('shoot'); await p.waitForSelector('body[data-sealed]', { timeout: 20000 }); mark('sealed'); await wait(1600);
    await p.click('#send'); mark('send'); await wait(1800); await p.click('#change'); mark('change'); await wait(2600);
  },
  phone: async ({ p, mark, wait, rec }) => {
    await p.goto(BASE + 'clock.html?demo'); await wait(1800); await rec(); await wait(600);
    for (let n = 2; n <= 5; n++) { await p.evaluate(() => document.querySelector('#guide-go').click()); mark('s' + n); await p.waitForFunction((k) => document.body.dataset.guide == k, n, { timeout: 20000 }); await wait(1600); }
  },
};
let box;
(async () => {
  const dir = path.join(OUT, take); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const phone = take.startsWith('phone'), b = await chromium.launch({ args: [`--force-device-scale-factor=${phone ? 2 : D}`, `--window-size=${phone ? '390,780' : W + ',' + H}`] });
  const c = await b.newContext(phone ? { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: null });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  const frames = [], marks = {}, boxes = {}; let t0 = null, n = 0;
  const cdp = await c.newCDPSession(p), wait = (ms) => p.waitForTimeout(ms);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); t0 ??= metadata.timestamp; const f = String(n++).padStart(5, '0') + '.jpg'; fs.writeFileSync(path.join(dir, f), Buffer.from(data, 'base64')); frames.push(+(metadata.timestamp - t0).toFixed(3)); });
  const mark = (k) => { marks[k] = +(Date.now() / 1000 - t0).toFixed(3); };
  box = async (k) => { boxes[k] = await p.evaluate(() => { const o = {}; for (const q of ['#place', '#contractor', '#engineer', '#queue', '#verdict', '#log', '#guide', '#case', '#case img', '#case .ask', '#case .ask .acts', '.nums', '.strip', '.two', '.board', '.canvas', '.graph', '.try', '.try button.main', '.node-info', '#engineer img', ...[...document.querySelectorAll('[data-node]')].map((x) => `[data-node=${x.dataset.node}]`)]) { const e = document.querySelector(q); if (!e) continue; const r = e.getBoundingClientRect(); if (r.width) o[q] = [r.x, r.y, r.width, r.height].map((v) => +(v).toFixed(1)); } return o; }); };
  const rec = async () => { await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 2560, maxHeight: 2000, everyNthFrame: 1 }); while (t0 == null) await wait(20); };
  await TAKES[take]({ p, mark, wait, rec });
  await cdp.send('Page.stopScreencast'); await wait(200);
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ vw: phone ? 390 : W, vh: phone ? 780 : H, frames, marks, boxes })); await b.close();
  console.log(take, n, 'frames', frames.at(-1), 's', JSON.stringify(marks));
})();
