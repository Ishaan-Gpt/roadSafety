// Takes the still pictures of the story page from the live page itself: site/story/stills/*.webp for visitors without WebGL,
// without JavaScript or with reduced motion, and site/og.jpg for links that are shared.
//   node scripts/capture-story.mjs    takes about two minutes on a machine without a graphics card
import { mkdir, writeFile } from 'node:fs/promises';
import { open, bytes } from './story-kit.mjs';

const site = new URL('../site/', import.meta.url), out = new URL('story/stills/', site);
await mkdir(out, { recursive: true });
const { browser, base, close } = await open();
// where in the story each picture is taken
const AT = [0, 1.74, 2.42, 3.5, 4.42, 5.97, 7.2], TALL = [0, 1.5, 2.42, 3.5, 4.42, 5.97, 7.2];
const encode = async (page, png, type, quality) => bytes(page, async ([b64, type, quality]) => {
  const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = new OffscreenCanvas(im.width, im.height);
  c.getContext('2d').drawImage(im, 0, 0);
  const u = new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer());
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
}, [png.toString('base64'), type, quality]);
const lab = await browser.newPage();
await lab.goto(base + 'docs/facts.md');
const only = process.argv[2];
for (const [tag, width, height, scale] of [['', 1600, 900, 1], ['-tall', 390, 844, 2], ['og', 1200, 630, 1]]) {
  if (only && only !== (tag || 'wide')) continue;
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale })).newPage();
  await page.goto(`${base}?fixed`);
  await page.waitForFunction('window.__story?.ready', null, { timeout: 120000 });
  // the picture alone: no words, no frame
  await page.addStyleTag({ content: tag === 'og' ? '.frame,.quiet,.acts,.say .body{visibility:hidden!important}' : 'body>*:not(#world):not(main),main>*:not(.end),.say{visibility:hidden!important}' });
  for (const [i, c] of tag === 'og' ? [[0, 0]] : (tag ? TALL : AT).entries()) {
    await page.evaluate((c) => __story.at(c, 3.1, true), c);
    await page.waitForTimeout(1200);
    const png = await page.screenshot(), b = tag === 'og' ? await encode(lab, png, 'image/jpeg', 0.86) : await encode(lab, png, 'image/webp', 0.78);
    await writeFile(tag === 'og' ? new URL('og.jpg', site) : new URL(`${i + 1}${tag}.webp`, out), b);
    console.log(tag === 'og' ? 'og.jpg' : `${i + 1}${tag}.webp`, Math.round(b.length / 1024) + ' KB');
  }
  await page.context().close();
}
await close();
