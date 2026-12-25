// Takes the pictures of the working tool that the story page shows under "Tomorrow". They are the real app, never a drawing of it.
//   node scripts/capture-app.mjs    writes site/story/app/*.webp, once docs/app-map.md says the app is ready to be recorded
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { open, bytes } from './story-kit.mjs';

const map = await readFile(new URL('../docs/app-map.md', import.meta.url), 'utf8');
if (map.split('\n')[0].trim() !== 'RECORDABLE: v2') { console.log('docs/app-map.md does not say RECORDABLE: v2 yet, so nothing was taken.'); process.exit(1); }
const out = new URL('../site/story/app/', import.meta.url);
await mkdir(out, { recursive: true });
const { browser, base, close } = await open();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
await context.addInitScript(() => sessionStorage.setItem('amber-spot-opened', '1'));
const WIDE = { x: 700, y: 72, width: 720, height: 700 }, STONE = { x: 1000, y: 84, width: 410, height: 700 }, PAPER = '#sheet-text';
const SHOTS = {
  register: ['panel=register', WIDE, STONE, async (p) => { await p.click('#try-sample'); await p.waitForSelector('#register-read:has-text("954")'); }],
  visit: ['road=nh2&date=2015-04-19&km=497.75', WIDE, STONE],
  sheet: ['road=nh2&date=2015-04-19&km=497.75&panel=sheet', PAPER, PAPER, null, 760],
  approve: ['road=nh2&km=497.75', WIDE, STONE, async (p) => p.evaluate(() => document.querySelector('#approval').scrollIntoView({ block: 'end' }))],
  work: ['road=nh2&km=497.75&panel=work&workdone=2016-06-01', WIDE, STONE],
};
const lab = await context.newPage();
await lab.goto(base + 'docs/facts.md');
const webp = (png, w) => bytes(lab, async ([b64, w]) => {
  const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), h = Math.round((im.height * w) / im.width), c = new OffscreenCanvas(w, h), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, w, h);
  const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.8 })).arrayBuffer());
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
}, [png.toString('base64'), w]);
for (const [name, [hash, wide, close0, act, narrow]] of Object.entries(SHOTS)) {
  const page = await context.newPage();
  if (narrow) await page.setViewportSize({ width: narrow, height: 900 });
  await page.goto(`${base}app.html#${hash}`);
  await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 });
  await page.waitForTimeout(1600);
  if (act) await act(page);
  await page.waitForTimeout(1600);
  for (const [tag, clip, w] of [['', wide, 1296], ['-close', close0, 760]]) {
    // the sheet is a long page: its first part, in the shape of the frame it goes into
    const box = typeof clip === 'string' ? await page.locator(clip).boundingBox() : clip, part = typeof clip === 'string' ? { ...box, height: Math.min(box.height, tag ? box.width * 1.35 : (box.width * 700) / 720) } : clip, b = await webp(await page.screenshot({ clip: part }), w);
    await writeFile(new URL(`${name}${tag}.webp`, out), b);
    console.log(name + tag, Math.round(b.length / 1024) + ' KB');
  }
  await page.close();
}
await close();
