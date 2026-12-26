// Opens the pages packed inside the Android app the way the app does (same address, same file types), with a stand-in for the phone.
// node scripts/check-app.mjs <folder with the packed site>. It does not replace trying the app on a phone.
import { createRequire } from 'node:module'; import { readFileSync, existsSync } from 'node:fs'; import { generateKeyPairSync, createSign } from 'node:crypto'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(process.argv[2]), shot = process.argv[3], BASE = 'https://app.amberspot.invalid/';
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', webmanifest: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', wasm: 'application/wasm', txt: 'text/plain' };
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), bad = []; let failed = 0;
const ok = (g, t) => { if (!g) failed++; console.log(g ? '  ok  ' : '  FAIL', t); };
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
await c.route('**/*', (r) => {
  const u = new URL(r.request().url()); if (u.origin + '/' !== BASE) { if (u.protocol.startsWith('http')) bad.push('asked another site: ' + u.host); return r.abort(); }
  if (u.pathname === '/__sign') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ sig: createSign('SHA256').update(r.request().postData()).sign(privateKey, 'base64'), key: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), chip: true }) });
  const f = path.join(root, decodeURIComponent(u.pathname)); if (!f.startsWith(root) || !existsSync(f)) { bad.push('missing ' + u.pathname); return r.fulfill({ status: 404, body: '' }); }
  return r.fulfill({ contentType: T[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) });
});
await c.addInitScript(() => { window.saved = []; window.AmberPhone = { facts: () => JSON.stringify({ lux: 3, lat: 28.61, lon: 77.2, within: 6, gpsTime: Date.now(), mock: false }), sign: (t) => { const x = new XMLHttpRequest(); x.open('POST', '/__sign', false); x.send(t); return x.responseText; }, save: (d, n) => window.saved.push([n, d.length]) }; });
const p = await c.newPage(); p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text().slice(0, 200)));
await p.goto(BASE + 'camera.html'); await p.waitForSelector('body[data-camera=live]', { timeout: 15000 }).then(() => ok(true, 'the camera starts by itself'), () => ok(false, 'the camera starts by itself'));
await p.click('#shoot'); await p.waitForSelector('body[data-sealed]', { timeout: 40000 }).then(() => ok(true, 'the photo is taken and sealed with the phone\'s key'), () => ok(false, 'the photo is sealed'));
if (shot) await p.screenshot({ path: shot });
await p.click('#send').catch((e) => bad.push(e.message.slice(0, 120))); await p.waitForTimeout(2500);
const n = await p.evaluate(() => [window.saved, document.body.dataset.desk]); ok(n[0].length === 1 || n[1] === 'whole', 'sending works: ' + JSON.stringify(n));
for (const f of ['dashboard.html', 'clock.html', 'pipeline.html', 'phone.html']) { await p.goto(BASE + f); await p.waitForTimeout(3500); ok((await p.evaluate(() => document.body.innerText.length)) > 200, f + ' opens'); }
ok(!bad.length, 'no errors, nothing missing, no other site asked' + (bad.length ? ': ' + [...new Set(bad)].slice(0, 8).join(' | ') : '')); await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
