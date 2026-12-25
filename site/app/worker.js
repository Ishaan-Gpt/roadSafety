// All the heavy counting happens here so the page never freezes. It runs the same engine files as the benchmark.
import { analyse, shuffled } from '../../engine/analyse.js';
import { toRecords } from '../../engine/import.js';
import { recheckIndia, compare } from './recheck.js';

export const LIMITS = { 'NH-2 Barwa-Adda–Panagarh': [398.24, 521.12], 'NH-9 Pune–Solapur': [144.4, 249] };
const inside = (records) => records.filter((r) => r.km >= LIMITS[r.road][0] && r.km <= LIMITS[r.road][1]);
let held = null;
const nhai = async () => (held ||= (await get('../../data/nhai.json')).records);
async function get(path) { const r = await fetch(new URL(path, import.meta.url)); if (!r.ok) throw new Error(`Could not read ${path.split('/').pop()} (${r.status})`); return r.json(); }

const JOBS = {
  async builtin() { return { roads: analyse(inside(await nhai()), LIMITS) }; },
  async register({ table, map, name }) { const read = toRecords(table, map, name); return { ...read, roads: read.records.length ? analyse(read.records) : [] }; },
  /** One seed, one shuffled road: the engine's own counts, plus where its generator put each crash so the page can draw it. */
  async luck({ road, seeds }, tell) {
    const [lo, hi] = road.km;
    for (const seed of seeds) {
      const counts = shuffled(road, 1, seed);
      let v = seed; const rnd = () => (v = (v * 48271) % 2147483647) / 2147483647, list = road.list.map((r) => ({ ...r, km: lo + rnd() * (hi - lo) }));
      const [fake] = analyse(list, { [road.road]: road.km });
      const drawn = fake.totals.amber === counts.flashing && fake.totals.steady === counts.steady && fake.totals.black === counts.official;
      tell({ seed, counts, fake: drawn ? { road: fake.road, km: fake.km, start: fake.start, end: fake.end, list: fake.list, spots: fake.spots.map((s) => ({ id: s.id, at: s.at, lit: s.lit, steady: s.steady, black: s.black })), black: fake.black, strict: fake.strict } : null });
    }
    return { done: true };
  },
  async recheck(_, tell) {
    const t = performance.now(), committed = await get('../../bench/results-india.json'), ours = recheckIndia(await nhai(), LIMITS, (line) => tell({ line }));
    return { ours, committed, lines: compare(ours, committed), ms: Math.round(performance.now() - t) };
  },
};
self.onmessage = async ({ data }) => {
  const { id, job, args } = data;
  try { const out = await JOBS[job](args || {}, (note) => self.postMessage({ id, note })); self.postMessage({ id, out }); }
  catch (e) { self.postMessage({ id, error: String(e?.message || e) }); }
};
