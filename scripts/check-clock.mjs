// The clock page in a real browser: refusal, code, handing the file to a second computer, tampering, the later look, phone width.
// npm start, then node scripts/check-clock.mjs [port]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), url = `http://localhost:${process.argv[2] || 4173}/clock.html`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clock-')); let bad = 0; const ok = (v, t) => { console.log(v ? '  ok  ' : '  FAIL', t); if (!v) bad++; };
const b = await chromium.launch(), errs = [];
const open = async (opts = {}, hash = '') => { const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opts })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.goto(url + hash); await p.waitForSelector('body[data-ready]'); return p; };
const text = (p, q) => p.locator(q).innerText(), day = async (p, d) => { await p.fill('#date', d); await p.dispatchEvent('#date', 'change'); };
const send = async (p, name) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); const f = path.join(dir, name); await d.saveAs(f); return f; };

const con = await open(); // the contractor's computer
await con.check('#contractor input[value=road]'); await con.click('[data-site=demo]'); await con.click('#put-finding'); const code = await text(con, '.code b'); ok(/^[A-Z0-9]{4}$/.test(code), `a code appears once the finding is written (${code})`);
await day(con, '2015-08-14'); await con.check('[value=light]'); await con.check('[value=speed]'); await con.click('[data-photo=day]'); await con.click('#fixed');
ok((await text(con, '#verdict')).includes('Someone was killed here at about 9\u00a0pm. This photo was taken at 2:10\u00a0pm.'), 'the afternoon photo is refused, with the reason'); await con.click('#verdict-close');
await con.setInputFiles('#own-photo', 'site/clock/demo-night.jpg'); await con.waitForFunction(() => document.querySelector('.as-photo').textContent.includes('demo-night')); await con.click('#fixed'); ok((await con.getAttribute('#verdict', 'data-pass')) === 'true', 'a photo of your own, taken after dark, goes through'); await con.click('#verdict-close');
const from = async (lat, lon, km, date, works, img = 'site/clock/demo-night.jpg') => { // the judge's own tries, in a new browser
  const p = await open({}, `#km=${km}&date=${date}`); await p.check('#contractor input[value=road]'); await p.click('#put-finding'); for (const w of works) await p.check(`[value=${w}]`);
  const out = path.join(dir, 'try.jpg'); execFileSync('python3', ['-I', '-c', `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]);e=Image.Exif();e.get_ifd(0x8769)[0x9003]=sys.argv[3]\nif sys.argv[4]!='-':\n g=e.get_ifd(0x8825);d=lambda v:(float(int(v)),float(int(v%1*60)),0.0);g[1],g[2],g[3],g[4]='N',d(float(sys.argv[4])),'E',d(float(sys.argv[5]))\nim.save(sys.argv[2],exif=e)`, img, out, `${date.replaceAll('-', ':')} 21:00:00`, String(lat ?? '-'), String(lon ?? '-')]);
  await p.setInputFiles('#own-photo', out); await p.waitForFunction(() => document.querySelector('.as-photo[aria-pressed=true]')); await p.click('#fixed'); return p; };
const delhi = await from(28.61, 77.21, 497.75, '2015-08-14', ['light', 'speed']); ok(/km from this road/.test(await text(delhi, '#verdict .lead')), 'a photo taken in Delhi is refused');
const blind = await from(null, null, 497.75, '2015-08-14', ['light', 'speed']); ok((await blind.getAttribute('[data-check=position]', 'data-ok')) === 'null', 'a photo with no position is not ticked'); await blind.click('#verdict-close'); await blind.check('[data-tick=code]'); await blind.check('[data-tick=work]'); ok(await blind.isDisabled('#accept'), 'and the engineer has to vouch for the place'); await blind.check('[data-tick=place]'); ok(await blind.isEnabled('#accept'), 'which they can');
const odd = await from(null, null, 458.9, '2015-06-20', ['crossing']); ok(/safety audit is needed/.test(await text(odd, '#verdict')), 'work that has nothing to do with the crash is refused');
await odd.click('#verdict-close'); await odd.click('[data-reach="500"]'); ok(/reach=500/.test(odd.url()) && (await odd.getAttribute('[data-reach="500"]', 'aria-pressed')) === 'true', 'the contract distance can be chosen');
const alone = await open(); ok(await alone.isVisible('#clear'), 'start again is there for the demo'); await alone.goto(url + '?as=contractor'); await alone.waitForSelector('body[data-ready]'); ok(!(await alone.isVisible('#clear')), 'and not on the contractor’s own page');
const f1 = await send(con, 'one.json'), raw = fs.readFileSync(f1, 'utf8');

const eng = await open({}, '#km=500&date=2015-07-24'); // the engineer's, never seen before
fs.writeFileSync(path.join(dir, 'bad.json'), raw.replace('"kind":"refused"', '"kind":"claimed"')); await eng.setInputFiles('#open', path.join(dir, 'bad.json')); await eng.waitForFunction(() => /Not taken in: entry 2/.test(document.querySelector('#chain').textContent)); ok(true, 'a changed file is not taken in, and the entry is named');
const swap = JSON.parse(raw), k = Object.keys(swap.photos)[0]; swap.photos[k] = 'data:image/jpeg;base64,' + fs.readFileSync('site/clock/demo-day.jpg').toString('base64'); fs.writeFileSync(path.join(dir, 'swap.json'), JSON.stringify(swap)); await eng.setInputFiles('#open', path.join(dir, 'swap.json')); await eng.waitForFunction(() => /photo was swapped/.test(document.querySelector('#chain').textContent)); ok(true, 'a swapped photo is not taken in');
await eng.setInputFiles('#open', f1); await eng.waitForSelector('#accept'); ok(await eng.locator('img.proof').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)), 'the engineer opens the file on another computer and sees the photo');
ok(await eng.isDisabled('#accept'), 'Accept stays shut until the code is read'); await eng.check('[data-tick=code]'); ok(await eng.isDisabled('#accept'), 'and until the work is seen'); await eng.check('[data-tick=work]'); await eng.click('#accept');
const f2 = await send(eng, 'two.json'); await con.setInputFiles('#open', f2); await con.waitForFunction(() => /Accepted by the engineer/.test(document.querySelector('#contractor').textContent)); ok(true, 'the decision goes back to the contractor');
await con.setInputFiles('#open', f1); await con.waitForFunction(() => /older/.test(document.querySelector('#chain').textContent)); ok(true, 'an older file cannot wind it back');
await eng.click('#to-look'); ok((await text(eng, '#engineer')).includes('3 months on'), 'three months later the engineer is asked to look again'); await eng.click('#held'); ok((await text(eng, '#to-look')).includes('12-month'), 'and again at twelve'); await eng.click('#next'); ok((await eng.getAttribute('#place', 'data-strikes')) === '3' && !(await eng.locator('#to-look').count()), 'the next real crash opens the case again before then');
const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on a phone');
const squeezed = () => m.evaluate(() => { const box = (q) => document.querySelector(q).getBoundingClientRect(), parts = [...document.querySelectorAll('main > section')].filter((e) => e.offsetHeight); return [...parts.filter((e) => !e.matches('.queue') && e.scrollHeight > e.clientHeight + 4).map((e) => e.id), ...(Math.max(...parts.map((e) => e.getBoundingClientRect().bottom)) > box('.file').top + 1 ? ['case file overlaps'] : [])]; });
ok((await squeezed()).length === 0, `every card on a phone is fully open ${await squeezed()}`); await m.screenshot({ path: path.join(dir, 'phone.png'), fullPage: true });
const nine = await open({}, '#road=nh9'); ok((await text(nine, '#queue-n')).includes('NH-9'), 'the second road opens');
await nine.click('#compare'); await nine.click('#lists-try'); await nine.waitForSelector('#gone-n'); const gone = await text(nine, '#gone-n'); ok(gone.trim() === '6', 'the six crashes left off the made-up list are found (' + gone.trim() + ')'); await nine.click('#lists-close'); await nine.click('#own'); await nine.click('#lists-try'); await nine.waitForSelector('#own-n'); ok(true, 'a list of your own is read');
ok(!errs.length, `no errors in the console ${errs.slice(0, 3).join(' | ')}`); await b.close(); console.log(dir, bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
