// Opens the story page in a real browser, four ways, and fails if anything in it is broken. Under a minute.
//   node scripts/check-story.mjs    needs Playwright, here or in the folder named by PLAYWRIGHT
import { readFile, access } from 'node:fs/promises';
import { open } from './story-kit.mjs';

const root = new URL('..', import.meta.url), began = Date.now(), wrong = [], notes = [];
let passed = 0;
const ok = (what, good, seen = '') => { if (good) passed++; else wrong.push(what + (seen === '' ? '' : `: ${seen}`)); };
const there = (f) => access(new URL(f, root)).then(() => true, () => false);

// ---- on paper, before any browser
const html = await readFile(new URL('index.html', root), 'utf8'), facts = await readFile(new URL('docs/facts.md', root), 'utf8'), road = JSON.parse(await readFile(new URL('site/story/road.json', root), 'utf8'));
const words = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
for (const never of ['would have saved', 'prevents', 'predicts deaths', 'first in the world', 'AI-powered', 'AI detects']) ok(`never say "${never}"`, !html.toLowerCase().includes(never.toLowerCase()));
// every figure on the page has to be on the facts sheet; what is left is counting (steps, chapters) and the two counters that start empty
const known = facts.replace(/\s+/g, ' '), counting = new Set(['1', '2', '3', '4', '5', '7', '8', '9', '10', '11', '28', '123', '2027', '3.0', '4.0', '47', '95']);
for (const n of new Set(words.match(/\d[\d,.]*\d|\d/g))) ok(`${n} is on the facts sheet`, known.includes(n) || counting.has(n));
ok('chapter six counts what the engine counted', words.includes(`${road.totals.lights} places`) && words.includes('Another 242 serious crashes') && words.includes('Luck alone would give 72') && words.includes(`${road.totals.first} of ${road.totals.black} black spots`));
ok('the luck figures are the hundred rounds', Math.round(road.luck.flashing) === 47 && road.luck.steady === 0.9 && road.luck.official === 95 && road.luck.rounds === 100, JSON.stringify(road.luck));
for (const f of [...html.matchAll(/(?:href|src|srcset|content|poster)="((?:site|app|docs|bench)[^"#?]*)"/g)].map((m) => m[1])) ok(`${f} is in the repository`, await there(f));
for (let i = 1; i <= 7; i++) for (const t of ['', '-tall']) ok(`still ${i}${t}`, await there(`site/story/stills/${i}${t}.webp`));
const film = await there('video/out/amber-spot-demo.mp4') && await there('video/out/poster.jpg');
if (!film) notes.push('The film is not in video/out yet, so its section and the link to it take themselves away. That is allowed.');

// ---- in the browser
const { browser, base, close } = await open();
async function visit(name, options, query = '') {
  const page = await (await browser.newContext(options)).newPage(), trouble = [];
  // a missing film is reported above, not here
  const fine = (u) => !film && /video\/out\/(poster\.jpg|amber-spot-demo\.mp4)$/.test(u);
  page.on('console', (m) => { if (m.type() === 'error' && !fine(m.location().url)) trouble.push(`console: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => trouble.push(`page: ${e.message}`));
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) trouble.push(`outside request: ${r.url()}`); });
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText) && !fine(r.url())) trouble.push(`failed: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !fine(r.url())) trouble.push(`${r.status()}: ${r.url()}`); });
  await page.goto(base + query);
  return { page, done: async () => { ok(`${name}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(`${name}: quiet`, !trouble.length, trouble.slice(0, 4).join(' | ')); await page.context().close(); } };
}
const BEATS = ['amber-spot', 'three-riders', 'the-light', 'the-wait', '402-days', 'the-road', 'is-it-luck', 'it-holds', 'it-fails', 'tomorrow', 'go-and-look'];
try {
  for (const [name, options] of [['desktop', { viewport: { width: 1000, height: 625 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const { page, done } = await visit(name, options, '?fixed');
    await page.waitForFunction('window.__story?.ready', null, { timeout: 60000 });
    const title = [];
    for (const c of [0, 1.35, 2.4, 3.4, 4.4, 5.95]) title.push(await page.evaluate((c) => { __story.at(c); return [...document.querySelectorAll('.say.on .sr')].map((e) => e.textContent).join(); }, c));
    ok(`${name}: six chapters say their names`, title.join('|') === 'Amber Spot|Three riders|The light|The wait|402 days|The road', title.join('|'));
    const end = await page.evaluate(() => ({ lit: document.querySelector('#g-more .lit')?.textContent, blk: document.querySelector('#g-more .blk')?.textContent, date: document.querySelector('#g-day').textContent + document.querySelector('#g-month').textContent + document.querySelector('#g-year').textContent, draws: __story.info() }));
    ok(`${name}: the counter ends on the engine's totals`, end.lit?.startsWith(`${road.totals.lights} `) && end.blk?.startsWith(`${road.totals.black} `) && end.date === '31Dec2017', JSON.stringify(end));
    ok(`${name}: at most 60 draw calls and 350,000 triangles`, end.draws.calls <= 60 && end.draws.triangles <= 350000, JSON.stringify(end.draws));
    const lanes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.lane2')].map((e) => [e.dataset.k, e.querySelectorAll('i').length])));
    ok(`${name}: the real road has every light on it`, lanes.lights === road.totals.lights && lanes.steadies === road.totals.steady && lanes.black === road.totals.black, JSON.stringify(lanes));
    await done();
  }
  for (const [name, options, query] of [['reduced motion', { viewport: { width: 1000, height: 625 }, reducedMotion: 'reduce' }, ''], ['no JavaScript', { viewport: { width: 390, height: 844 }, javaScriptEnabled: false }, '']]) {
    const { page, done } = await visit(name, options, query);
    await page.waitForLoadState('load');
    const seen = await page.evaluate((ids) => ids.map((id) => { const s = document.getElementById(id), h = s?.querySelector('h1,h2'), b = s?.querySelector('.body'); const up = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0.9; return [id, up(h) && up(b), s?.dataset.still ? /stills/.test(getComputedStyle(s).backgroundImage) : true]; }), BEATS);
    for (const [id, text, still] of seen) { ok(`${name}: ${id} can be read`, text); ok(`${name}: ${id} has its picture`, still); }
    ok(`${name}: no moving canvas`, await page.evaluate(() => getComputedStyle(document.getElementById('world')).display === 'none'));
    ok(`${name}: the tool can be reached from the first screen`, await page.evaluate(() => { const r = document.getElementById('quiet').getBoundingClientRect(); return r.width > 0 && r.bottom < innerHeight; }));
    await done();
  }
} finally { await close(); }
for (const n of notes) console.log(`  note   ${n}`);
for (const w of wrong) console.log(`  WRONG  ${w}`);
console.log(`${passed} checks passed, ${wrong.length} failed, in ${((Date.now() - began) / 1000).toFixed(0)} s.`);
process.exit(wrong.length ? 1 : 0);
