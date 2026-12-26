// How often does the photo reader read the code? 80 boards drawn by computer on the two demo pictures, half of them made hard
// on purpose: small, dim, blurred. It also shows each board to the wrong code, to see if it would wrongly say "right".
// These are drawn boards, not handwriting at a real road. Usage: node scripts/check-reader.mjs [port], with the site running.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), port = process.argv[2] || 4173, b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${port}/pipeline.html`);
const out = await p.evaluate(async () => {
  const { boardSays } = await import('/engine/look.js'), { look } = await import('/site/look/client.js'), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 7; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647), word = () => [0, 1, 2, 3].map(() => A[Math.floor(r() * A.length)]).join('');
  const base = {}; for (const k of ['day', 'night']) base[k] = await createImageBitmap(await (await fetch(`/site/clock/demo-${k}.jpg`)).blob()); const n = { plain: {}, hard: {}, wrong: 0 }, times = [];
  for (let i = 0; i < 80; i++) {
    const hard = i % 2 === 1, night = i % 4 > 1, c = document.createElement('canvas'); c.width = 1200; c.height = 900; const g = c.getContext('2d'), code = word(), size = hard ? 20 + r() * 14 : 38 + r() * 40; g.drawImage(base[night ? 'night' : 'day'], 0, 0);
    if (hard) g.filter = `blur(${(0.8 + r() * 1.6).toFixed(1)}px)`; g.translate(220 + r() * 640, 360 + r() * 380); g.rotate((r() - 0.5) * 0.5); g.fillStyle = night ? (hard ? '#55524a' : '#8d8a80') : '#eee'; g.fillRect(-size * 1.8, -size * 0.8, size * 3.6, size * 1.6); g.fillStyle = '#222'; g.font = `${i % 3 ? 600 : 400} ${size}px ${['sans-serif', 'serif', 'cursive', 'monospace'][i % 4]}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(code, 0, 0);
    const d = await look(c.toDataURL('image/jpeg', hard ? 0.5 : 0.85)); if (d.error) return d; times.push(d.ms); const st = boardSays(d.words, code).state, k = n[hard ? 'hard' : 'plain']; k[st] = (k[st] || 0) + 1; if (boardSays(d.words, word()).state === 'read') n.wrong++;
  }
  return { ...n, usual_ms: times.sort((x, y) => x - y)[40] };
});
await b.close(); console.log(JSON.stringify(out, null, 1)); process.exit(out.error || (out.plain.read || 0) < 38 || out.wrong ? 1 : 0);
