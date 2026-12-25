// The six chapters: how long each one lasts, what day it shows, and what it says. Numbers come from road.json, never from here.
export const D = { start: 59, one: 65, two: 66, light: 108, july: 199, march13: 437, march14: 438, rule: 510, end: 1095, serious: [108, 199, 437, 438, 510] };
// chapter lengths in screens. The reference gives every chapter 1.75; the last one is longer because three years pass over 123 km.
export const LONG = [1.75, 1.75, 1.75, 2.1, 1.75, 3.4], LONG_PHONE = [1.4, 1.4, 1.4, 1.8, 1.4, 3];
// which day the page shows at chapter position c (0 to 6)
const DAYS = [[0, D.start], [0.95, 64], [1.12, 64], [1.16, D.one], [1.36, D.one], [1.44, D.two], [1.56, D.two], [1.8, D.light], [3.04, D.light], [3.3, D.july], [3.42, D.july], [3.86, D.march13 - 1], [3.88, D.march13], [3.94, D.march13], [3.96, D.march14], [4.04, D.march14], [4.2, D.rule], [4.86, D.rule], [5.08, 0], [5.24, 0], [5.86, D.end], [6, D.end]];
export const dayAt = (c) => {
  for (let i = 1; i < DAYS.length; i++) if (c < DAYS[i][0]) return DAYS[i - 1][1] + ((DAYS[i][1] - DAYS[i - 1][1]) * (c - DAYS[i - 1][0])) / (DAYS[i][0] - DAYS[i - 1][0]);
  return D.end;
};
// when each chapter's words arrive and leave, inside the chapter. Between chapters the picture is alone.
export const WORDS = [[-2, -1, 0.5, 0.68], [-0.05, 0.12, 0.56, 0.74], [-0.04, 0.14, 0.56, 0.74], [-0.02, 0.14, 0.5, 0.68], [0.04, 0.2, 0.54, 0.72], [-0.02, 0.12, 9, 10]];
// the last chapter counts first and says its numbers when the counting is done
export const LAST = [0.74, 0.86];
// where the marker stands on the rail at c, from the first mark (0) to the whole road (1)
export const STOPS = [['7 Mar', D.one], ['19 Apr', D.light], ['19 Jul', D.july], ['14 Mar', D.march14], ['25 May', D.rule], ['All 123 km', D.end]];
const along = (d) => (d - D.start) / (D.end - D.start);
export const STOP_AT = STOPS.map(([, d]) => along(d));
export const railAt = (c) => (c < 4.86 ? along(dayAt(c)) : along(D.rule) + (1 - along(D.rule)) * Math.min(1, (c - 4.86) / 1));
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DATE = (day) => { const d = new Date(Date.UTC(2015, 0, 1) + day * 864e5); return `${d.getUTCDate()} ${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
