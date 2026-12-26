// The one-year clock. When someone walking, cycling or on a two-wheeler is killed or badly hurt, a clock starts at that
// place. Another such crash within 250 m restarts every clock running there and adds a strike. A year without one lets it run out. Work the
// engineer accepts restarts it too, from the day the work was finished, so "fixed" has to survive a year.
// Only crash records open a clock. Nobody can open, edit or delete one by hand.
import { AMBER, isExposed, judge } from './amber.js';
import { DAY, YEAR, gap, isSerious } from './records.js';
export { isDark } from './sun.js';

export const CLOCK = { reach: 250, year: 365 * DAY, looks: [[3, 91 * DAY], [12, 365 * DAY]] };
export const opens = (r) => isExposed(r) && isSerious(r);

/** Two entries a day or less apart, same hour, same place: maybe one crash typed twice. Shown, never counted as a strike. */
export const maybeTwin = (p, q) => p !== q && Math.abs(p.date - q.date) <= DAY && p.hour != null && p.hour === q.hour && p.severity === q.severity && (p.deaths || 0) === (q.deaths || 0) && gap(p, q) <= CLOCK.reach;

/**
 * Every clock on the road as it stood on date t. Nothing dated after t is read.
 * accepted: [{ km, done }] work the engineer has accepted. reach: how near counts as the same place, 250 m unless the
 * contract says otherwise (the 2026 model contract says 500 m).
 */
export function clocks(road, t, accepted = [], reach = CLOCK.reach) {
  const out = [];
  road.list.forEach((r, i) => {
    if (r.date > t || !opens(r)) return;
    const homes = out.filter((c) => gap(c.at, r) <= reach + 0.01 && r.date <= c.due);
    if (!homes.length) { out.push(settle({ id: `${road.road}|${r.id ?? i}`, i, at: r, opened: r.date, reach, crashes: [r], doubts: [], work: null }, accepted, t)); return; }
    for (const c of homes) { if (c.crashes.some((q) => maybeTwin(q, r))) c.doubts.push(r); else { c.crashes.push(r); settle(c, accepted, t); } }
  });
  for (const c of out) {
    // A light, once earned, stays for as long as the clock runs: a place does not get safer because another crash came late.
    const js = [...new Set([...c.crashes.map((r) => r.date), t])].map((d) => judge(road, c.i, d));
    c.light = js.some((j) => j.steady) ? 'steady' : js.some((j) => j.lit) ? 'flashing' : 'none';
    c.deaths = c.crashes.reduce((n, r) => n + (r.deaths || 0), 0);
    c.strikes = c.crashes.length;
    c.open = t <= c.due;
    c.left = Math.ceil((c.due - t) / DAY);
  }
  return out;
}
function settle(c, accepted, t) {
  const last = c.crashes.at(-1).date;
  const w = accepted.filter((a) => Math.abs(a.km - c.at.km) * 1000 <= c.reach + 0.01 && a.done >= last && a.done <= t).sort((p, q) => q.done - p.done)[0];
  c.work = w || null; c.from = w ? w.done : last; c.due = c.from + CLOCK.year;
  c.looks = w ? CLOCK.looks.map(([months, after]) => ({ months, due: w.done + after })) : [];  // go back and look again
  return c;
}

/** Which place first: the luck-tested lights lead, then deaths, then strikes, then the newest crash. */
const RANK = { steady: 2, flashing: 1, none: 0 };
export const order = (list) => [...list].sort((p, q) => RANK[q.light] - RANK[p.light] || q.deaths - p.deaths || q.strikes - p.strikes || q.crashes.at(-1).date - p.crashes.at(-1).date);

/** How often a serious walker or rider crash came within a year and 250 m of an earlier one, on a later day. */
export function repeats(list, reach = CLOCK.reach) {
  const s = list.filter(opens).sort((p, q) => p.date - q.date);
  const again = s.filter((r, i) => s.slice(0, i).some((q) => r.date > q.date && r.date - q.date <= CLOCK.year && gap(q, r) <= reach + 0.01));
  return { serious: s.length, again: again.length, deaths: again.reduce((n, r) => n + (r.deaths || 0), 0) };
}
export { AMBER, YEAR };
