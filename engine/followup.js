// Did the fix work? A bad stretch usually has a quieter year next whatever anyone does, so comparing before with after
// flatters every repair. We first pull the "before" rate towards the road's ordinary stretches (empirical Bayes), then ask
// whether what happened after the work is surprising.
import { YEAR, DAY } from './records.js';
import { gammaPrior, poissonTail, posterior } from './stats.js';
import { AMBER, isExposed, stretches } from './amber.js';

export function followUp(road, i, workDone, today) {
  const from = Math.max(road.start ?? road.list[0].date, workDone - AMBER.years * YEAR), years = (workDone - from) / YEAR;
  if (!(years > 0.25) || !(today > workDone)) return { verdict: 'not enough', text: 'Too little history on one side of the work date to judge.' };
  const n = Math.round(stretches(road, workDone)), counts = new Array(n).fill(0), lo = road.km ? road.km[0] : Math.min(...road.list.map((r) => r.km ?? 0));
  for (const r of road.list) if (Number.isFinite(r.km) && r.date > from && r.date <= workDone && isExposed(r)) counts[Math.min(n - 1, Math.max(0, Math.floor((r.km - lo) * 2)))]++;
  const mine = road.near[i].map((j) => road.list[j]).filter(isExposed);
  const before = mine.filter((r) => r.date > from && r.date <= workDone).length, after = mine.filter((r) => r.date > workDone && r.date <= today).length;
  const rate = posterior(gammaPrior(counts), before).mean / years, span = (today - workDone) / YEAR, expected = rate * span;
  const fewer = 1 - poissonTail(after + 1, expected), more = poissonTail(after, expected); // P(X <= after), P(X >= after)
  const verdict = fewer < 0.1 ? 'working' : more < 0.1 && after > expected ? 'worse' : 'cannot tell';
  const quiet = Math.ceil(((Math.log(10) / rate) * 12)); // months without a crash before we would call it working
  const months = Math.round((today - workDone) / DAY / 30.4);
  const text = verdict === 'working' ? `${after} crashes in ${months} months where ${expected.toFixed(1)} were expected. That is fewer than chance explains. An engineer still has to say whether the work did it.`
    : verdict === 'worse' ? `${after} crashes in ${months} months where ${expected.toFixed(1)} were expected. This stretch is getting worse.`
      : `${after} crashes in ${months} months where ${expected.toFixed(1)} were expected. Too close to call; ${quiet} quiet months would settle it.`;
  return { verdict, text, before, after, expected, quiet, months, rate };
}
