// The shared office. One case file for each road, kept on disk, that a contractor and an engineer both work on.
// It runs the same engine as the page (engine/), so a claim is judged again here whatever the page said.
import fs from 'node:fs';
import path from 'node:path';
import { accepted, broken, receive, recheck } from '../engine/file.js';
import { clocks, order } from '../engine/clock.js';
import { DAY, index } from '../engine/records.js';
import { WORKS, answersTo, check, fingerprint, readPhoto } from '../engine/proof.js';

const LIMITS = { nh2: ['NH-2 Barwa-Adda–Panagarh', [398.24, 521.12]], nh9: ['NH-9 Pune–Solapur', [144.4, 249]] };
const MAY = { Contractor: ['finding', 'rider', 'claimed', 'refused'], Engineer: ['accepted', 'returned', 'held', 'worn'] };
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url), 'utf8'));
export const roads = Object.fromEntries(Object.entries(LIMITS).map(([k, [name, km]]) => [k, index(records.filter((r) => r.road === name && r.km >= km[0] && r.km <= km[1]), 250)[0]]));
const no = (code, why) => Object.assign(new Error(why), { code });
const bytesOf = (url) => new Uint8Array(Buffer.from(url.split(',')[1], 'base64'));

/** live: a real road today. No demo photos, and an entry must carry today's date. Otherwise it is the replay of 2015 to 2018. */
export function office({ dir, live = false, now = () => Date.now() }) {
  fs.mkdirSync(dir, { recursive: true });
  const file = (k) => path.join(dir, `${k}.json`), turns = {}, hears = new Set();
  const read = (k) => { if (!roads[k]) throw no(404, 'No such road.'); return fs.existsSync(file(k)) ? JSON.parse(fs.readFileSync(file(k), 'utf8')) : { log: [], last: null, reach: 250, photos: {} }; };
  const save = (k, c) => { fs.writeFileSync(`${file(k)}.new`, JSON.stringify(c)); fs.renameSync(`${file(k)}.new`, file(k)); };

  async function take(k, role, sent) {
    const had = read(k), log = sent?.log; if (!Array.isArray(log) || !log.length || log.length > 5000) throw no(400, 'That is not a case file.');
    const reach = sent.reach === 500 ? 500 : 250; if (had.log.length && reach !== had.reach) throw no(409, `This case file uses ${had.reach} m as the same place.`);
    const r = await receive(had.log, log, sent.last); if (!r.ok) throw no(409, { altered: `Entry ${r.at} was changed after it was written.`, different: 'Somebody else wrote first. Load the newest case file and try again.', older: 'That file is older than the one here.' }[r.why]);
    const fresh = log.slice(had.log.length), photos = { ...had.photos };
    for (const e of fresh) {
      const past = log.slice(0, e.n - 1), d = e.data;
      if (e.by !== role || !MAY[role].includes(e.kind)) throw no(403, `Your key is the ${role.toLowerCase()}’s. It cannot write entry ${e.n}.`);
      if (past.length && e.date < past.at(-1).date) throw no(409, `Entry ${e.n} is dated before the one above it.`);
      if (live && Math.abs(e.date - now()) > DAY) throw no(409, `Entry ${e.n} does not carry today’s date.`);
      if (live && d.demo) throw no(400, 'Demo photos are not proof.');
      if (['accepted', 'returned'].includes(e.kind)) {
        const c = past.filter((x) => x.kind === 'claimed' && Math.abs(x.data.km - d.km) * 1000 <= reach + 0.01).at(-1);
        if (!c || past.some((x) => x.n > c.n && ['accepted', 'returned'].includes(x.kind) && x.data.print === c.data.print) || c.data.print !== d.print || c.data.done !== d.done || JSON.stringify(c.data.works) !== JSON.stringify(d.works)) throw no(409, `Entry ${e.n} does not answer a repair that is waiting.`);
      }
      if (['held', 'worn'].includes(e.kind) && !accepted(past).some((x) => x.km === d.km)) throw no(409, `Entry ${e.n} is about a repair nobody accepted.`);
      if (e.kind === 'claimed' && !d.demo) {
        const u = sent.photos?.[d.print]; if (!/^data:image\/jpeg;base64,/.test(u || '')) throw no(400, `The photo for entry ${e.n} is missing.`);
        const b = bytesOf(u), p = readPhoto(b.buffer); if ((await fingerprint(b)) !== d.print) throw no(409, `The photo for entry ${e.n} was swapped.`);
        if (p.taken !== d.taken || (p.lat ?? null) !== (d.lat ?? null) || (p.lon ?? null) !== (d.lon ?? null)) throw no(409, `The time or place in entry ${e.n} is not what its photo says.`);
        photos[d.print] = u;
      }
    }
    const lie = recheck(log, roads[k], reach); if (lie) throw no(409, `Entry ${lie} says the proof passed, but when we checked it again it did not.`);
    save(k, { log, last: log.at(-1).print, reach, photos }); for (const f of hears) f({ road: k, entries: log.length }); return { entries: log.length };
  }
  return {
    read, hears,
    /** One writer at a time on each road, so two people pressing at once cannot lose an entry. */
    write: (k, role, sent) => { const p = (turns[k] || Promise.resolve()).then(() => take(k, role, sent)); turns[k] = p.catch(() => {}); return p; },
    places(k, date) {
      const c = read(k), t = date ?? (live ? now() : roads[k].list.at(-1).date);
      return order(clocks(roads[k], t, accepted(c.log.filter((e) => e.date <= t)), c.reach).filter((x) => x.open)).map((x) => ({ km: x.at.km, light: x.light, killed: x.deaths, crashes: x.crashes.map((r) => ({ date: new Date(r.date).toISOString().slice(0, 10), hour: r.hour, who: r.users || [], severity: r.severity, record: r.id ?? null })), repairs_that_fit: [...new Set(x.crashes.flatMap(answersTo))].map((w) => ({ id: w, name: WORKS[w] })), last: x.crashes.at(-1).date, raw: x }));
    },
    test(k, km, works, date, taken) {
      const c = this.places(k, date).sort((a, b) => Math.abs(a.km - km) - Math.abs(b.km - km))[0]; if (!c || Math.abs(c.km - km) > 0.25) throw no(404, 'No clock is running at that place on that day.');
      return { km: c.km, ...(({ pass, checks }) => ({ pass, checks }))(check({ km: c.km, work: works, photo: taken == null ? null : { taken, print: 'question', lat: null, lon: null } }, c.raw, { today: date ?? now() })) };
    },
  };
}
export { broken };
