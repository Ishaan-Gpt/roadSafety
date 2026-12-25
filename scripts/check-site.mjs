// Opens the working app in a real browser and checks what the documents promise: every address in docs/app-map.md, the
// numbers for both roads, the sample register, a phone, and a visitor who asked for less motion.
//   node scripts/check-site.mjs            needs Playwright, here or in the folder named by PLAYWRIGHT
//   node scripts/check-site.mjs --shots d  also saves a picture of each address into d
import { spawn } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null, began = Date.now();
const load = () => { const from = createRequire(import.meta.url); for (const where of [process.env.PLAYWRIGHT, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) try { return from(where); } catch { /* try the next place */ } console.error('Playwright is not installed. Run npm install --no-save playwright, or set PLAYWRIGHT to its folder.'); process.exit(2); };
const { chromium } = load(), port = await new Promise((ok) => { const s = createServer().listen(0, () => { const { port: p } = s.address(); s.close(() => ok(p)); }); });
const server = spawn(process.execPath, ['scripts/serve.mjs', String(port)], { cwd: root, stdio: 'ignore' }), base = `http://localhost:${port}/`;
for (let i = 0; i < 60; i++) { try { await fetch(`${base}app.html`); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }

const wrong = []; let passed = 0;
const ok = (what, good, seen = '') => { if (good) passed++; else { wrong.push(what); console.log(`  WRONG  ${what}${seen === '' ? '' : `: ${seen}`}`); } };
const same = (what, got, want) => ok(what, JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
const browser = await chromium.launch();
async function visit(options) {
  const context = await browser.newContext(options), page = await context.newPage(), troubles = [];
  page.on('console', (m) => { if (m.type() === 'error') troubles.push(`console: ${m.text()}`); }); page.on('pageerror', (e) => troubles.push(`page: ${e.message}`));
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText)) troubles.push(`failed: ${r.url()}`); }); page.on('response', (r) => { if (r.status() >= 400) troubles.push(`${r.status()}: ${r.url()}`); });
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) troubles.push(`outside request: ${r.url()}`); });
  const open = async (hash) => { await page.goto('about:blank'); await page.goto(`${base}app.html${hash}`); await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 }); };
  return { page, context, troubles, open };
}
const counts = (page) => page.evaluate(() => Object.fromEntries(['flashed', 'steady', 'official', 'crashes', 'exposed'].map((k) => [k, +document.querySelector(`#count-${k} b`).dataset.value])));

try {
  const desk = await visit({ viewport: { width: 1440, height: 900 } }), { page } = desk;
  console.log('The addresses in docs/app-map.md'); const links = [...new Set([...(await readFile(new URL('../docs/app-map.md', import.meta.url), 'utf8')).matchAll(/`app\.html(#[^`\s]*)`/g)].map((m) => m[1]))]; ok('there are addresses to open', links.length > 10, links.length); if (shots) await mkdir(shots, { recursive: true });
  // The land takes the longest to paint and its size does not matter here, so two smaller windows share the list.
  const todo = [...links.entries()], walk = async () => {
    const tab = await visit({ viewport: shots ? { width: 1440, height: 900 } : { width: 1000, height: 625 } });
    for (let next = todo.shift(); next; next = todo.shift()) {
      const [i, hash] = next;
      const q = new URLSearchParams(hash.slice(1)), n = tab.troubles.length; await tab.open(hash); const now = await tab.page.evaluate(() => ({ road: document.querySelector('#roads [aria-pressed=true]')?.dataset.road, panel: document.querySelector('#stone').dataset.panel, date: document.querySelector('#shown-date').dataset.date, sign: document.querySelector('#stone-sign').textContent, sheet: document.querySelector('#sheet').open, playing: document.querySelector('#play').dataset.playing }));
      same(`${hash} road`, now.road, q.get('road') === 'sample' ? 'own' : q.get('road') || 'nh2'); same(`${hash} panel`, now.panel, q.get('panel') || (q.get('km') ? 'place' : 'road')); if (q.get('date') && !q.get('play')) same(`${hash} date`, now.date, q.get('date')); if (q.get('km')) ok(`${hash} kilometre`, Math.abs(+now.sign - +q.get('km')) < 0.26, now.sign); if (q.get('panel') === 'sheet') ok(`${hash} sheet is open`, now.sheet); if (q.get('play')) same(`${hash} is playing`, now.playing, 'true');
      ok(`${hash} is quiet`, tab.troubles.length === n, tab.troubles.slice(n).join(' | ')); if (shots) { await tab.page.waitForTimeout(1500); await tab.page.screenshot({ path: `${shots}/${String(i + 1).padStart(2, '0')}.png` }); }
    }
    await tab.context.close();
  };
  await Promise.all([walk(), walk()]);

  console.log('The numbers'); await desk.open('#road=nh2'); same('NH-2', await counts(page), { flashed: 48, steady: 17, official: 62, crashes: 1846, exposed: 869 }); await page.click('#roads [data-road="nh9"]'); const nh9 = await counts(page); same('NH-9', [nh9.flashed, nh9.steady, nh9.official, nh9.crashes], [41, 3, 34, 1383]);
  await desk.open('#road=nh2&date=2016-05-25&km=497.75'); ok('402 days ahead', (await page.textContent('#ahead')).startsWith('402 days ahead of the official rule'), await page.textContent('#ahead')); same('nothing later is lit', await page.evaluate(() => document.querySelectorAll('.light:not([hidden])').length), 36);
  await desk.open('#panel=check'); await page.waitForSelector('#recheck[data-state=match], #recheck[data-state=mismatch], #recheck[data-state=failed]', { timeout: 20000 }); same('the committed results come out the same', await page.evaluate(() => { const d = document.querySelector('#recheck').dataset; return [d.state, d.matched, d.total]; }), ['match', '925', '925']);
  await desk.open('#road=nh2&km=497.75&panel=work&workdone=2016-06-01'); same('did the work help, too early', await page.getAttribute('#verdict', 'data-verdict'), 'cannot tell'); await desk.open('#road=nh2&km=497.20&panel=work&workdone=2017-01-01'); same('did the work help, a quiet stretch', await page.getAttribute('#verdict', 'data-verdict'), 'working');
  await desk.open('#panel=register'); await page.click('#try-sample'); await page.waitForSelector('#register-read:has-text("954")'); ok('the sample register', /^960 rows read, 954 of them usable\./.test(await page.textContent('#register-read')), await page.textContent('#register-read')); same('every refused row has its reason', await page.evaluate(() => [...document.querySelectorAll('#refused [data-reason]')].reduce((a, e) => a + +e.dataset.count, 0)), 6);

  console.log('The controls'); await desk.open('#road=nh2&date=2015-01-01&speed=quarter'); await page.waitForFunction(() => !document.body.classList.contains('is-opening')); await page.evaluate(() => amberSpot.reset()); const first = await page.getAttribute('#shown-date', 'data-date'); await page.click('#play'); await page.waitForTimeout(2500); const draw = await page.evaluate(() => amberSpot.draw()); await page.keyboard.press('Escape'); await page.click('#play'); const later = await page.getAttribute('#shown-date', 'data-date');
  ok('play moves time', later > first, `${first} to ${later}`); const each = draw.map.ms / draw.map.frames + draw.timeline.ms / draw.timeline.frames; ok('drawing stays under 6 ms a frame', each < 6, each.toFixed(2)); await page.focus('#ribbon .light:not([hidden])'); await page.keyboard.press(']'); ok('] picks a light', (await page.getAttribute('#stone', 'data-panel')) === 'place'); await page.click('#open-sheet'); ok('the sheet opens', await page.evaluate(() => document.querySelector('#sheet').open)); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#sheet').open); await page.keyboard.press('Escape'); same('Escape steps back to the road', await page.getAttribute('#stone', 'data-panel'), 'road');
  await page.click('#tools [data-panel="luck"]'); await page.click('#luck-run'); await page.waitForFunction(() => document.querySelector('#luck-chart [data-row=steady]').dataset.random !== '', null, { timeout: 15000 }); ok('scattering counts again', await page.evaluate(() => document.body.classList.contains('is-scattered'))); await page.click('#luck-run'); await page.waitForFunction(() => !document.body.classList.contains('is-scattered')); same('the real road comes back', (await counts(page)).flashed, 48); ok('the controls are quiet', !desk.troubles.length, desk.troubles.join(' | ')); await desk.context.close();

  console.log('A phone, and less motion'); const phone = await visit({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const hash of ['', '#road=nh2&km=497.75', '#road=sample&panel=register', '#panel=luck', '#panel=check', '#road=nh2&km=497.75&panel=sheet', '#road=nh9']) { await phone.open(hash); await phone.page.waitForTimeout(250); const wide = await phone.page.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('#stone-body, #sheet')].map((e) => (e.scrollWidth > e.clientWidth + 1 ? 9999 : 0))) - innerWidth); ok(`390 px ${hash || 'as it opens'} fits`, wide <= 0, `${wide} px too wide`); }
  await phone.open('#road=nh2&km=497.75'); const small = await phone.page.evaluate(() => [...document.querySelectorAll('.bar button, #play, #speed, #stone-close, #stone-grip')].filter((e) => e.offsetParent && e.getClientRects().length).map((e) => [e.id || e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5)).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`)); same('fingers have 44 px', small, []); await phone.page.tap('#stone-grip'); await phone.page.waitForTimeout(700); ok('the stone can be raised', await phone.page.evaluate(() => document.body.classList.contains('is-raised') && document.querySelector('#stone').getBoundingClientRect().top < 140)); await phone.page.tap('#stone-grip'); await phone.page.waitForTimeout(700); await phone.page.evaluate(() => scrollTo(0, 0)); await phone.page.tap('#menu'); await phone.page.tap('#tools [data-panel="luck"]'); same('the menu opens a panel and raises the stone', await phone.page.evaluate(() => [document.querySelector('#stone').dataset.panel, document.body.classList.contains('is-raised'), document.body.classList.contains('is-menu')]), ['luck', true, false]); ok('the phone is quiet', !phone.troubles.length, phone.troubles.join(' | ')); await phone.context.close();
  const calm = await visit({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await calm.open('#road=nh2&date=2015-09-10'); await calm.page.waitForTimeout(400); same('nothing moves when motion is unwelcome', await calm.page.evaluate(() => [document.getAnimations().filter((a) => a.playState === 'running').length, document.body.classList.contains('is-opening')]), [0, false]); ok('flashing lights are hatched instead', await calm.page.evaluate(() => /repeating-linear/.test(getComputedStyle(document.querySelector('.light[data-state=flashing]:not([hidden]) span'), '::after').backgroundImage))); await calm.context.close();
} catch (e) { ok(`the run got to the end (${e.message.split('\n')[0]})`, false); } finally { await browser.close(); server.kill(); }
console.log(`\n${passed} checks passed, ${wrong.length} wrong, in ${((Date.now() - began) / 1000).toFixed(0)} seconds.`); process.exit(wrong.length ? 1 : 0);
