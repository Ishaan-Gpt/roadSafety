// The Amber Spot server: the site, the shared case file and the tools for AI assistants. No packages to install.
//   npm start                      the replay of 2015 to 2018, with two fresh keys printed here
//   CONTRACTOR_KEY=… ENGINEER_KEY=… AMBER_LIVE=1 AMBER_STORE=/data npm start      a real road
import http from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { files } from '../scripts/serve.mjs';
import { office } from './office.mjs';
import { answer } from './mcp.mjs';
import { teams } from './team.mjs';

export function serve({ dir, live = false, keys, now }) {
  const o = office({ dir, live, now }), hash = (s) => createHash('sha256').update(s).digest(), known = Object.entries(keys).map(([role, k]) => [role, hash(k)]), tries = new Map(), team = teams();
  const who = (req) => { const k = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1]; if (!k) return null; const h = hash(k); return known.find(([, x]) => timingSafeEqual(x, h))?.[0] || null; };
  const send = (res, code, body) => res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(body == null ? '' : JSON.stringify(body));
  const body = (req, max) => new Promise((ok, no) => { let n = 0; const a = []; req.on('data', (d) => { n += d.length; if (n > max) { no(Object.assign(new Error('Too big.'), { code: 413 })); req.destroy(); } else a.push(d); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(a).toString('utf8'))); } catch { no(Object.assign(new Error('That is not JSON.'), { code: 400 })); } }); req.on('error', no); });
  // sixty writes or wrong keys a minute from one address
  const tooMany = (req) => { const ip = req.socket.remoteAddress, t = Math.floor(Date.now() / 60000), x = tries.get(ip); if (tries.size > 5000) tries.clear(); if (!x || x.t !== t) { tries.set(ip, { t, n: 1 }); return false; } return ++x.n > 60; };
  return http.createServer(async (req, res) => {
    const at = new URL(req.url, 'http://x').pathname, road = /^\/api\/case\/(\w+)$/.exec(at)?.[1];
    if (at !== '/mcp' && !at.startsWith('/api/')) { if (['/clock.html', '/dashboard.html'].includes(at)) res.setHeader('set-cookie', 'amber-office=1; SameSite=Strict; Path=/'); return files(req, res); } // the page then knows it may offer sign-in
    try {
      // a page on another site must not be able to use this server through somebody's browser
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(res, 403, { error: 'Not from here.' });
      if (at === '/api/hello') return send(res, 200, { name: 'amber-spot', live });
      if (at === '/api/health') return send(res, 200, { ok: true });
      if (at === '/api/news' && req.method === 'GET') { // only says that a road changed, never what was written
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).write(': open\n\n'); const f = (x) => res.write(`data: ${JSON.stringify(x)}\n\n`), beat = setInterval(() => res.write(': here\n\n'), 25000); o.hears.add(f); req.on('close', () => { clearInterval(beat); o.hears.delete(f); }); return;
      }
      if (at === '/api/team' && !live) return req.method === 'GET' ? team.watch(req, res) : send(res, 200, await team.tell(await body(req, 2000))); // the replay: public records and made-up people
      const role = who(req); if (!role) { if (tooMany(req)) return send(res, 429, { error: 'Too many tries. Wait a minute.' }); return send(res, 401, { error: 'That key is not known here.' }); }
      if (at === '/api/me') return send(res, 200, { role });
      if (at === '/mcp') { if (req.method !== 'POST') return res.writeHead(405, { allow: 'POST' }).end(); const m = answer(o, await body(req, 2e6)); return m ? send(res, 200, m) : res.writeHead(202).end(); }
      if (road && req.method === 'GET') return send(res, 200, o.read(road));
      if (road && req.method === 'POST') { if (tooMany(req)) return send(res, 429, { error: 'Too many writes. Wait a minute.' }); if (!['Contractor', 'Engineer'].includes(role)) return send(res, 403, { error: 'This key can only read.' }); return send(res, 200, await o.write(road, role, await body(req, 25e6))); }
      send(res, 404, { error: 'Nothing here.' });
    } catch (e) { if (!res.headersSent) send(res, Number.isInteger(e.code) ? e.code : 500, { error: Number.isInteger(e.code) ? e.message : 'Something went wrong here.' }); if (!Number.isInteger(e.code)) console.error(e); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const live = process.env.AMBER_LIVE === '1', port = Number(process.argv[2] || process.env.PORT || 4173), made = !process.env.CONTRACTOR_KEY || !process.env.ENGINEER_KEY;
  if (live && made) { console.error('A real road needs CONTRACTOR_KEY and ENGINEER_KEY.'); process.exit(1); }
  const keys = { Contractor: process.env.CONTRACTOR_KEY || randomBytes(9).toString('base64url'), Engineer: process.env.ENGINEER_KEY || randomBytes(9).toString('base64url'), Reader: process.env.READER_KEY || randomBytes(9).toString('base64url') };
  serve({ dir: process.env.AMBER_STORE || fileURLToPath(new URL('../.amber-store', import.meta.url)), live, keys }).listen(port, () => {
    console.log(`Dashboard       http://localhost:${port}/dashboard.html\nAmber Spot      http://localhost:${port}/clock.html`); if (made) console.log(`Contractor key  ${keys.Contractor}\nEngineer key    ${keys.Engineer}\nReader key      ${keys.Reader}   (for AI assistants, at /mcp)`);
  });
}
