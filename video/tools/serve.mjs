// Preview server with byte ranges (without them the sound can't seek): node tools/serve.mjs, then open the address it prints.
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..');
const M = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', jpg: 'image/jpeg', png: 'image/png', m4a: 'audio/mp4', mp4: 'video/mp4', wav: 'audio/wav' };
// port 0 = any free port: every tool gets its own server, so it can never test another film by mistake. post(url, body) receives frames.
export const serve = (port = 0, post) => new Promise((ok, no) => {
  const s = http.createServer((q, r) => {
    if (q.method === 'POST' && post) { const b = []; q.on('data', (d) => b.push(d)); q.on('end', async () => { await post(q.url, Buffer.concat(b)); r.writeHead(204).end(); }); return; }
    const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.writeHead(404).end();
    const n = fs.statSync(p).size, h = { 'content-type': M[path.extname(p).slice(1)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    if (m && a >= n) return r.writeHead(416, { 'content-range': `bytes */${n}` }).end();
    r.writeHead(m ? 206 : 200, { ...h, 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${n}` }) });
    fs.createReadStream(p, { start: a, end: Math.max(a, b) }).pipe(r);
  });
  s.on('error', no);
  s.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => (s.close(), s.closeAllConnections()) }));
});
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const r = await serve(+(process.env.PORT || 4190)).catch(() => null);
  if (!r) (console.log('that port is busy; set PORT to another number'), process.exit(1));
  console.log(`${r.url}/preview.html`);
}
