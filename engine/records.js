// A crash record, whatever system it came from:
// { id, road, km | x,y (metres), date (ms UTC), severity: 'fatal'|'serious'|'minor'|'none', deaths, tags: { who, how, light, place, weather } }
export const DAY = 86400000;
export const YEAR = 365.25 * DAY;
export const iso = (t) => (t == null ? null : new Date(t).toISOString().slice(0, 10));
export const isSerious = (r) => r.severity === 'fatal' || r.severity === 'serious';

const keyOf = (r) => [r.road, r.km ?? `${r.x},${r.y}`, r.date, r.time ?? '', r.severity, r.deaths ?? 0, ...Object.values(r.tags || {})].join('|');

/** Exact repeats are one crash typed twice. Returns the kept records and how many were dropped. */
export function dedupe(records) {
  const seen = new Set(), kept = [];
  for (const r of records) {
    const k = r.id != null ? `id:${r.id}` : keyOf(r);
    if (seen.has(k)) continue;
    seen.add(k);
    kept.push(r);
  }
  return { kept, dropped: records.length - kept.length };
}

/** Why a record cannot be used, or null. Refused rows are reported to the user, never silently skipped. */
export function problem(r) {
  if (!r.road) return 'no road name';
  if (!Number.isFinite(r.km) && !(Number.isFinite(r.x) && Number.isFinite(r.y))) return 'no usable position';
  if (!Number.isFinite(r.date)) return 'no usable date';
  if (!['fatal', 'serious', 'minor', 'none'].includes(r.severity)) return 'no usable severity';
  return null;
}

/** Metres between two records on the same road. */
export const gap = (p, q) => (Number.isFinite(p.km) ? Math.abs(p.km - q.km) * 1000 : Math.hypot(p.x - q.x, p.y - q.y));

/** Group by road, oldest first, with each record's neighbours inside `radius` metres worked out once. */
export function index(records, radius) {
  const roads = new Map();
  for (const r of records) { if (!roads.has(r.road)) roads.set(r.road, []); roads.get(r.road).push(r); }
  const out = [];
  for (const [road, list] of roads) {
    list.sort((p, q) => p.date - q.date);
    const cells = new Map();
    const cell = (r) => (Number.isFinite(r.km) ? [Math.floor((r.km * 1000) / radius), 0] : [Math.floor(r.x / radius), Math.floor(r.y / radius)]);
    list.forEach((r, i) => { const k = cell(r).join(); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); });
    const near = list.map((r) => {
      const [cx, cy] = cell(r), hits = [];
      for (let dx = -1; dx <= 1; dx++) for (let dy = Number.isFinite(r.km) ? 0 : -1; dy <= (Number.isFinite(r.km) ? 0 : 1); dy++) {
        for (const j of cells.get([cx + dx, cy + dy].join()) || []) if (gap(r, list[j]) <= radius) hits.push(j);
      }
      return hits.sort((p, q) => p - q);
    });
    out.push({ road, list, near });
  }
  return out;
}
