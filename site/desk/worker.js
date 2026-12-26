// The agents, running on this device. Used when the page comes from a plain website with no server behind it.
import { session } from '../../agents/session.js';
import { board } from '../../agents/board.js';
const at = (p) => new URL(`../../${p}`, import.meta.url), demo = {}, wait = new Map(); let eye = null, n = 0, letters = null;
async function read(key, code) { // the photo reader has a worker of its own; it gets the picture with the code written on it
  letters ||= await (await fetch(at('agents/letters.json'))).json(); demo[key] ||= await (async () => { const b = await createImageBitmap(await (await fetch(at(`site/clock/demo-${key}.jpg`))).blob()), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); })();
  const p = board(demo[key], code, letters), c = new OffscreenCanvas(p.width, p.height); c.getContext('2d').putImageData(new ImageData(p.data, p.width, p.height), 0, 0); const blob = await c.convertToBlob({ type: 'image/png' });
  if (!eye) { eye = new Worker(at('site/look/worker.js'), { type: 'module' }); eye.onmessage = ({ data }) => { wait.get(data.id)?.(data); wait.delete(data.id); }; eye.onerror = () => { for (const f of wait.values()) f({ error: 'The photo reader could not start' }); wait.clear(); eye = null; }; }
  const r = await new Promise((ok) => { wait.set(++n, ok); eye.postMessage({ id: n, blob }); }); if (r.error) throw new Error(r.error); return r;
}
const ready = fetch(at('data/nhai.json')).then((r) => r.json()).then(({ records }) => session({ records, read, send: (v) => postMessage(v) }));
onmessage = async ({ data }) => (await ready).do(data);
