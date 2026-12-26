// Opens the page that runs every step and looks at what comes out. Usage: node scripts/check-pipeline.mjs [port] [folder for pictures]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), port = process.argv[2] || 4173, dir = process.argv[3], b = await chromium.launch(); let bad = 0; const ok = (x, t) => { console.log(x ? '  ok  ' : '  FAIL', t); if (!x) bad++; };
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(`http://localhost:${port}/pipeline.html`); const got = (i) => p.locator('#steps .got').nth(i).innerText();
  await p.waitForSelector('#steps[data-done=day]', { timeout: 40000 }); ok(/9\spm/.test(await got(4)) && /2:10\spm/.test(await got(4)), `${w}: the afternoon photo is stopped`); ok(/right code/.test(await got(5)), `${w}: the AI reads the board`);
  await p.click('[data-photo=night]'); await p.waitForSelector('#steps[data-done=night]', { timeout: 40000 }); ok(/Nothing wrong/.test(await got(4)) && /up to the engineer/.test(await got(7)), `${w}: the evening photo goes to a person`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}: nothing sticks out`); ok(!errors.length, `${w}: no errors ${errors.join(' ')}`); if (dir) await p.screenshot({ path: `${dir}/pipe-${w}.png`, fullPage: true }); await p.close();
}
await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
