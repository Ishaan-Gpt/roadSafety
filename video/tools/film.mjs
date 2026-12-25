// Opens the film in Chromium and hands back a page that can draw any frame. post(url, body) gets each frame's JPEG.
import { launch } from './chrome.mjs';
import { serve } from './serve.mjs';
export async function film(post) {
  const s = await serve(0, post), b = await launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  let bad = 0; p.on('pageerror', (e) => (bad++, console.log('ERROR', (e.stack || String(e)).slice(0, 500)))); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 200)));
  await p.goto(s.url + '/preview.html?cap=1');
  await p.waitForFunction('window.READY', null, { timeout: 120000 }).catch(() => { console.log('the page never became ready'); process.exit(1); });
  return { p, bad: () => bad, done: async () => (await b.close(), s.close()) };
}
// one frame, posted as a JPEG so it never crosses the automation channel
export const shoot = (p, t, id, q = 0.95) => p.evaluate(async ([t, id, q]) => { await F.ready(t); F.frame(t); const b = await new Promise((r) => F.cv.toBlob(r, 'image/jpeg', q)); await fetch('/frame/' + id, { method: 'POST', body: b }); }, [t, id, q]);
