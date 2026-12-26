// Keeps the clock working where there is no signal. The network always comes first, so nobody is left on an old copy;
// the saved copy is only used when the network does not answer. No photo or case file is ever kept here.
const NAME = 'amber-spot-3', READER = ['site/vendor/ort/ort.wasm.min.mjs', 'site/vendor/ort/ort-wasm-simd-threaded.mjs', 'site/vendor/ort/ort-wasm-simd-threaded.wasm', 'site/vendor/ocr/find.onnx', 'site/vendor/ocr/read.onnx', 'site/vendor/ocr/letters.txt']; // the photo reader, 30 MB: kept after its first use
const NEED = ['camera.html', 'site/camera/camera.css', 'site/camera/main.js', 'engine/seal.js', 'agents/board.js', 'agents/letters.json', 'pipeline.html', 'site/pipeline/pipeline.css', 'site/pipeline/main.js', 'engine/look.js', 'site/clock/desk.js', 'site/look/client.js', 'site/look/worker.js', 'agents/read.js', 'clock.html', 'data/nhai.json', 'engine/amber.js', 'engine/clock.js', 'engine/file.js', 'engine/fixes.js', 'engine/import.js', 'engine/proof.js', 'engine/records.js', 'engine/stats.js', 'engine/sun.js', 'site/app/util.js', 'site/clock/clock.css', 'site/clock/demo-day.jpg', 'site/clock/demo-night.jpg', 'site/clock/main.js', 'site/css/base.css', 'site/favicon.svg', 'site/fonts/anek-latin.woff2', 'site/fonts/yatra-deva.woff2', 'site/fonts/yatra-one.woff2', 'site/story/stills/1.webp', 'site/story/stills/4.webp', 'data/demo-contractor-list.csv', 'manifest.webmanifest', 'phone.html', 'site/phone/phone.css', 'site/phone/main.js', 'site/phone/day.webp', 'site/phone/night.webp', 'site/phone/find.webp', 'site/phone/code.webp', 'site/phone/qr.svg', 'site/phone/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(NEED))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== NAME && k.startsWith('amber-spot-')) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const rel = u.pathname.slice(new URL(self.registration.scope).pathname.length); if (READER.includes(rel)) { e.respondWith(caches.open(NAME).then(async (c) => (await c.match(u.href)) || fetch(e.request).then((r) => { if (r.ok && r.status === 200) c.put(u.href, r.clone()); return r; }))); return; }
  if (!NEED.includes(rel)) return;
  e.respondWith((async () => {
    const box = await caches.open(NAME), key = new URL(rel, self.registration.scope).href;
    const saved = box.match(key), late = new Promise((r) => setTimeout(r, 4000)).then(() => saved).then((x) => x || new Promise(() => {}));
    const fresh = fetch(e.request).then((r) => { if (r.ok && r.status === 200) box.put(key, r.clone()); return r; });
    try { return await Promise.race([fresh, late]); } catch { return (await saved) || Response.error(); }
  })());
});
