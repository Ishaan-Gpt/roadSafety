// The phone page and the tool with no signal, in a real browser. npm start, then node scripts/check-phone.mjs [port]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), base = `http://localhost:${process.argv[2] || 4173}/`; let bad = 0; const ok = (v, t) => { console.log(v ? '  ok  ' : '  FAIL', t); if (!v) bad++; };
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(base + 'phone.html'); await p.click('.hour [data-hour=night]'); ok(await p.locator('.hour [data-hour=night]').getAttribute('aria-pressed') === 'true', 'the hour can be changed');
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on a phone');
await p.waitForFunction(() => document.querySelector('#ready').textContent.includes('without a signal'), null, { timeout: 20000 }); ok(true, 'the tool is saved on the phone');
const m = await (await c.request.get(base + 'manifest.webmanifest')).json(); ok(m.start_url === 'clock.html' && m.icons.length === 3, 'it can be put on the home screen');
await c.setOffline(true); await p.goto(base + 'clock.html#km=497.75&date=2015-07-24'); await p.waitForSelector('body[data-ready]', { timeout: 20000 });
await p.check('#contractor input[value=road]'); await p.click('[data-site=demo]'); await p.click('#put-finding'); await p.fill('#date', '2015-08-14'); await p.dispatchEvent('#date', 'change'); for (const w of ['light', 'surface', 'speed']) await p.check(`[value=${w}]`); await p.click('[data-photo=day]'); await p.click('#fixed');
ok((await p.locator('#verdict').innerText()).includes('2:10'), 'with no signal it still refuses the afternoon photo'); ok(!errs.length, `no errors ${errs.join(' ')}`);
await b.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
