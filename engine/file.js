// The case file. Every entry carries the fingerprint of the one before it, so nothing can be changed or quietly removed
// from the middle without the chain breaking. "Rider's fault" may be written; it cannot be unwritten.
import { fingerprint } from './proof.js';
const START = '0'.repeat(64);
const mark = (e) => fingerprint(new TextEncoder().encode(JSON.stringify([e.n, e.prev, e.place, e.by, e.kind, e.date, e.data])));

export async function append(log, { place, by, kind, date, data = {} }) {
  const e = { n: log.length + 1, prev: log.at(-1)?.print ?? START, place, by, kind, date, data };
  e.print = await mark(e);
  return [...log, e];
}
/** null when the chain holds, otherwise the number of the first entry that does not. A cut tail needs `last` to be seen. */
export async function broken(log, last = null) {
  let prev = START;
  for (const [k, e] of log.entries()) { if (e.n !== k + 1 || e.prev !== prev || (await mark(e)) !== e.print) return k + 1; prev = e.print; }
  return last && prev !== last ? log.length + 1 : null;
}
/** Work the engineer has accepted, in the shape clock.js reads. */
export const accepted = (log) => log.filter((e) => e.kind === 'accepted').map((e) => ({ km: e.data.km, done: e.data.done }));

/** Crashes the police list has and the contractor's list does not: same 250 m, same day or one either side. */
export function missing(police, contractor) {
  const left = [...contractor];
  return police.filter((r) => { const k = left.findIndex((q) => Math.abs(q.km - r.km) <= 0.25 && Math.abs(q.date - r.date) <= 86400000); if (k < 0) return true; left.splice(k, 1); return false; });
}
