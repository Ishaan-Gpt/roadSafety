// Opens the film in headless Chrome with the GPU on. Starts the server itself if it isn't running.
import fs from 'fs';
import pp from 'puppeteer-core';
import { serve } from './serve.mjs';
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && fs.existsSync(p));
export async function launch(viewport, args = []) {
  if (!chrome) throw Error('Chrome not found; set CHROME to its path');
  // no graphics card (a cloud machine): Chrome's software renderer draws the same picture, only slower
  const gpu =
    process.platform === 'win32'
      ? ['--use-angle=d3d11']
      : process.env.GPU
        ? []
        : process.platform === 'linux'
          ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]
          : [];
  return pp.launch({
    executablePath: chrome,
    headless: true,
    protocolTimeout: 3600000,
    defaultViewport: viewport,
    args: [
      ...gpu,
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--hide-scrollbars',
      '--disable-background-timer-throttling',
      ...args,
    ],
  });
}
export async function film({ w = 1280, h = 720, q = 'cap=1', ready = 'READY', args = [] } = {}) {
  const srv = await serve();
  const b = await launch({ width: w, height: h }, args),
    p = await b.newPage();
  let first;
  p.on('pageerror', (e) => ((first ??= e), console.log('ERROR', (e.stack || e.message || String(e)).slice(0, 500))));
  await p.goto(`${srv.url}/preview.html?${q}`);
  await p.waitForFunction(`window.${ready}`, { timeout: 300000 }).catch(async () => {
    console.log(
      'the page never became ready:',
      first?.message || (await p.evaluate(() => document.getElementById('go')?.textContent)),
    );
    await b.close();
    process.exit(1);
  });
  return { b, p, done: async () => (await b.close(), srv.close()) };
}
export const num = (v, d) => (v === undefined ? d : +v);
