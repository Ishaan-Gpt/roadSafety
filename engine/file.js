// The case file. Every entry carries the fingerprint of the one before it, so nothing can be changed or quietly removed
// from the middle without the chain breaking. "Rider's fault" may be written; it cannot be unwritten.
import { clocks } from './clock.js';
import { check, fingerprint } from './proof.js';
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

/**
 * A file can be whole and still lie: anybody can write "the claim passed" and work out new fingerprints. So every claim in
 * a file from outside is judged again here, against our own crash list. Returns the first entry that does not hold, or null.
 */
export function recheck(log, road, reach = 250) {
  for (const [i, e] of log.entries()) {
    if (e.kind !== 'claimed') continue;
    const past = log.slice(0, i), d = e.data, near = (x) => Math.abs(x.data.km - d.km) * 1000 <= reach + 0.01;
    const c = clocks(road, e.date, accepted(past), reach).filter((x) => x.open && Math.abs(x.at.km - d.km) * 1000 <= reach + 0.01).sort((p, q) => Math.abs(p.at.km - d.km) - Math.abs(q.at.km - d.km))[0]; if (!c) return e.n;
    const f = past.filter((x) => ['finding', 'rider'].includes(x.kind) && near(x) && x.date >= c.crashes.at(-1).date).at(-1); if (!f) return e.n;
    const out = check({ km: d.km, work: d.works, photo: { taken: d.taken, print: d.print, lat: d.lat, lon: d.lon, flat: d.flat } }, c, { today: e.date, seen: used(past), site: f.data.site, found: f.date });
    if (!out.pass || (out.checks.some((x) => x.ok === null) && !d.unplaced)) return e.n;
  }
  return null;
}
/** Photos already sent as proof, anywhere, whether or not anyone has decided on them. */
export const used = (log) => log.filter((e) => e.kind === 'claimed').map((e) => e.data.print);

/** Crashes the police list has and the contractor's list does not: same 250 m, same day or one either side. */
export function missing(police, contractor) {
  const left = [...contractor];
  return police.filter((r) => { const k = left.findIndex((q) => Math.abs(q.km - r.km) <= 0.25 && Math.abs(q.date - r.date) <= 86400000); if (k < 0) return true; left.splice(k, 1); return false; });
}
