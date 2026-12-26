// Hands a photo to the reader and gives back what it saw. The reader is only fetched the first time it is needed.
let w = null, n = 0; const wait = new Map(), seen = new Map();
const start = () => { w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { wait.get(data.id)?.(data); wait.delete(data.id); }; w.onerror = () => { for (const f of wait.values()) f({ error: 'The photo reader could not start' }); wait.clear(); w = null; }; };
/** src: a picture address (data: or a file). Resolves to { words, sky, ms } or { error }. */
export function look(src) {
  if (!seen.has(src)) seen.set(src, (async () => { try { const blob = await (await fetch(src)).blob(); if (!w) start(); return await new Promise((ok) => { const id = ++n; wait.set(id, ok); w.postMessage({ id, blob }); }); } catch (e) { return { error: String(e.message || e) }; } })().then((r) => { if (r.error) seen.delete(src); return r; }));
  return seen.get(src);
}
