// A tiny static server for the site. Usage: npm start (or node scripts/serve.mjs [port]). No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(process.argv[2] || process.env.PORT || 4173);
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', csv: 'text/csv; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8', mp4: 'video/mp4' };
export const server = http.createServer((req, res) => {
  let file; try { file = path.normalize(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))); } catch { res.writeHead(400).end(); return; }
  if (!file.startsWith(root) || file.includes(`${path.sep}.git`)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  const ext = path.extname(file).slice(1), body = fs.readFileSync(file), zip = /^(html|js|mjs|css|json|csv|svg|md|txt)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'content-type': TYPE[ext] || 'application/octet-stream', 'cache-control': 'no-cache', ...(zip ? { 'content-encoding': 'gzip' } : {}) }).end(zip ? gzipSync(body) : body);
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(port, () => console.log(`Amber Spot is at http://localhost:${port}`));
