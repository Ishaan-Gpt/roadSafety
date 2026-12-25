// India's official black-spot rule, replayed over a rolling three years (the protocol counts calendar years): a stretch of about 500 m where, within three years, there were
// five crashes with a death or grievous injury, or ten deaths.
import { YEAR, isSerious } from './records.js';

export const OFFICIAL = { stretch: 500, years: 3, crashes: 5, deaths: 10 };

/** Does the stretch centred on record i meet the official rule on date t? */
export function meetsOfficial(road, i, t, rule = OFFICIAL) {
  let crashes = 0, deaths = 0;
  for (const j of road.near[i]) {
    const r = road.list[j];
    if (r.date > t) break;
    if (r.date <= t - rule.years * YEAR || !isSerious(r)) continue;
    crashes++;
    deaths += r.deaths || 0;
  }
  return crashes >= rule.crashes || deaths >= rule.deaths ? { crashes, deaths } : null;
}
