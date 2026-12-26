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
/** Work the engineer has accepted and no later look has found gone, in the shape clock.js reads. */
export const accepted = (log) => log.filter((e) => e.kind === 'accepted' && !log.some((w) => w.kind === 'worn' && w.n > e.n && w.data.km === e.data.km)).map((e) => ({ km: e.data.km, done: e.data.done }));

/**
 * A case file that arrived from the other side. It is taken in only if it is whole and carries on from what is already
 * here. Two files that disagree about the past are never merged: the first entry that differs is named.
 */
export async function receive(mine, theirs, last = null) {
  const bad = await broken(theirs, last); if (bad) return { ok: false, why: 'altered', at: bad };
  const n = Math.min(mine.length, theirs.length), at = mine.slice(0, n).findIndex((e, i) => e.print !== theirs[i].print);
  if (at >= 0) return { ok: false, why: 'different', at: at + 1 };
  return theirs.length < mine.length ? { ok: false, why: 'older', at: theirs.length } : { ok: true, added: theirs.length - mine.length };
}

/** Crashes the police list has and the contractor's list does not: same 250 m, same day or one either side. */
export function missing(police, contractor) {
  const left = [...contractor];
  return police.filter((r) => { const k = left.findIndex((q) => Math.abs(q.km - r.km) <= 0.25 && Math.abs(q.date - r.date) <= 86400000); if (k < 0) return true; left.splice(k, 1); return false; });
}
