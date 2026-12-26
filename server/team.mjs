// The agents on the server. Each open dashboard gets its own replay, so visitors do not disturb each other, and it stops
// when they leave. The browser listens on one stream and sends its clicks back with the id it was given.
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { session } from '../agents/session.js';
import { readDemo } from './reader.mjs';
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url), 'utf8')), DO = new Set(['open', 'play', 'pause', 'speed', 'day', 'people', 'visit', 'night', 'accept', 'return', 'looked', 'noon', 'wrong', 'test']);
export function teams({ most = 12, idle = 30 * 60000 } = {}) {
  const open = new Map();
  return {
    open,
    watch(req, res) {
      if (open.size >= most) { res.writeHead(503, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'The server is full. Try again in a minute.' })); return; }
      const id = randomBytes(16).toString('base64url'); res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
      const put = (x) => { if (res.writableLength < 5e6) res.write(`data: ${JSON.stringify(x)}\n\n`); }, s = session({ records, read: readDemo, send: put }), me = { s, at: Date.now() }; open.set(id, me); put({ hello: id });
      const beat = setInterval(() => { if (Date.now() - me.at > idle) res.end(); else res.write(': here\n\n'); }, 20000); res.on('close', () => { clearInterval(beat); s.stop(); open.delete(id); });
    },
    async tell({ id, ...m }) { const me = open.get(id); if (!me) throw Object.assign(new Error('This dashboard is no longer open here.'), { code: 404 }); if (!DO.has(m.do)) throw Object.assign(new Error('Not something the agents can do.'), { code: 400 }); me.at = Date.now(); me.s.do(m).catch(console.error); return { ok: true }; },
  };
}
