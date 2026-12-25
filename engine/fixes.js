// From evidence to a job an engineer can order. Each fix fires only on what the crash records at that stretch show, names
// the Indian standard it follows, and quotes an effect only when a named source gives one. No figure, no claim.
const night = (r) => r.hour != null && (r.hour >= 18 || r.hour < 6);
const has = (u) => (r) => (r.users || []).includes(u);
const FALL = new Set(['skidding', 'overturning']), CONFLICT = new Set(['head-on', 'right-turn', 'side-swipe']);

export const FIXES = [
  { id: 'crossing', need: 2, test: (r) => has('pedestrian')(r) || has('cyclist')(r), seen: 'people on foot or cycling hit',
    title: 'A lit crossing with a safe place to wait', what: 'Mark the crossing where people already cross, raise a waiting island in the median, and guide people to it with railing.',
    standard: 'IRC:103 (pedestrian facilities), IRC:99-2018 (raised crossings)', effect: '46% fewer pedestrian crashes where a raised median or island serves a marked crossing', source: 'US Federal Highway Administration, Proven Safety Countermeasures' },
  { id: 'light', need: 2, share: 0.5, test: night, seen: 'after dark',
    title: 'Light the stretch', what: 'Put up street lights over the stretch and its approaches, and add reflective studs and edge lines.',
    standard: 'the manual for this road\'s width (IRC:SP:73, 84 or 87), IRC:35 (markings)', effect: '42% fewer night-time crashes that injure pedestrians, and 33 to 38% fewer night crashes overall, measured at junctions, so expect less on open road', source: 'US Federal Highway Administration, Every Day Counts' },
  { id: 'surface', need: 2, test: (r) => has('two-wheeler')(r) && FALL.has(r.how), seen: 'riders skidding or overturning',
    title: 'Give riders a surface they can trust', what: 'Clear sand and gravel, repair potholes and edge drops, seal the shoulder and restore skid resistance.',
    standard: 'IRC:82 (maintenance of bituminous roads)', effect: null, source: null },
  { id: 'speed', need: 2, share: 0.5, test: (r) => r.cause === 'speeding', seen: 'marked as speeding',
    title: 'Bring speeds down before people start crossing', what: 'Bar markings and gateway signs on the approach, a posted lower limit through the settlement, and speed enforcement.',
    standard: 'IRC:99-2018 (traffic calming on highways)', effect: 'Every 1% cut in average speed cuts the risk of a fatal crash by about 4%', source: 'World Health Organization, road traffic injuries fact sheet' },
  { id: 'conflict', need: 2, test: (r) => CONFLICT.has(r.how), seen: 'head-on, turning or side-swipe crashes',
    title: 'Close the gap people turn through', what: 'Close or channel the median opening, and stop wrong-side riding with a service road or a proper U-turn.',
    standard: 'the manual for this road\'s width (IRC:SP:73, 84 or 87)', effect: null, source: null },
];

/** The fixes this stretch's own crashes call for, strongest evidence first. Falls back to a site inspection. */
export function recommend(hits) {
  const out = FIXES.map((f) => ({ ...f, count: hits.filter(f.test).length })).filter((f) => f.count >= f.need && f.count >= (f.share || 0) * hits.length)
    .sort((p, q) => q.count - p.count).map(({ test, need, share, ...f }) => ({ ...f, of: hits.length, why: `${f.count} of ${hits.length} ${f.seen}` }));
  return out.length ? out : [{ id: 'inspect', title: 'Send an engineer to look', what: 'The crashes here do not share one cause yet, so a road safety audit of the 500 m comes before any work.', standard: 'IRC:SP:88 (road safety audit)', effect: null, source: null, count: hits.length, of: hits.length, why: 'no shared cause yet' }];
}

/** Who can already approve the work, without waiting for black-spot status (NHAI guidelines, 2023). */
export const APPROVAL = [
  { upTo: '₹10 lakh', who: 'NHAI Project Director', when: 'accident-prone spot recommended by the District Road Safety Committee or the state police' },
  { upTo: '₹25 lakh', who: 'NHAI Regional Officer', when: 'short-term work above ₹10 lakh' },
];
