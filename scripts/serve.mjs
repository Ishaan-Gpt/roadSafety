// A tiny static server for the site. Usage: node scripts/serve.mjs [port]. No dependencies.
// For the shared office, with keys and saved cases, use server/index.mjs (npm start).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(process.argv[2] || process.env.PORT || 4173);
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', csv: 'text/csv; charset=utf-8', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8', wasm: 'application/wasm', onnx: 'application/octet-stream', mp4: 'video/mp4' };
export const files = (req, res) => {
  let file; try { file = path.normalize(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))); } catch { res.writeHead(400).end(); return; }
  if (!file.startsWith(root) || path.relative(root, file).split(path.sep).some((x) => x.startsWith('.'))) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  const ext = path.extname(file).slice(1), body = fs.readFileSync(file), zip = /^(html|js|mjs|css|json|csv|svg|md|txt)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '');
  // a part of a file, so the film can be moved through
  const part = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (part && !zip && (part[1] || part[2])) {
    const from = part[1] ? Number(part[1]) : Math.max(0, body.length - Number(part[2])), to = part[1] && part[2] ? Math.min(Number(part[2]), body.length - 1) : body.length - 1;
    if (from > to) { res.writeHead(416, { 'content-range': `bytes */${body.length}` }).end(); return; }
    res.writeHead(206, { 'content-type': TYPE[ext] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${body.length}`, 'content-length': to - from + 1 }).end(body.subarray(from, to + 1)); return;
  }
  res.writeHead(200, { 'content-type': TYPE[ext] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes', ...(zip ? { 'content-encoding': 'gzip' } : {}) }).end(zip ? gzipSync(body) : body);
};
export const server = http.createServer(files);
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(port, () => console.log(`Amber Spot is at http://localhost:${port}`));
