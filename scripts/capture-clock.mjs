// Pictures of the clock page for the homepage, deck and README. node scripts/capture-clock.mjs OUTDIR [port]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [, , out = 'site/clock', port = 4173] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await p.goto(`http://localhost:${port}/clock.html`); await p.click('#demo');
for (let n = 1; n <= 8; n++) {
  await p.waitForSelector(`body[data-guide="${n}"]`); await p.addStyleTag({ content: '.guide{visibility:hidden!important} #verdict .guide{display:none!important} #verdict:has(.guide) .go{display:flex!important}' }); await p.waitForTimeout(1300);
  await p.screenshot({ path: `${out}/step-${n}.png` });
  await p.evaluate(() => document.querySelector('#guide-go').click());
}
await b.close();
