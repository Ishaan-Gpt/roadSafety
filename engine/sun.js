// Was it dark? Worked out from the sun for the day and the road, not from a fixed hour: at 6 pm it is night in December and
// broad daylight in June. Dark means the sun is more than 6 degrees below the horizon, when a road needs lamps to be seen.
import { DAY } from './records.js';
/** Rough middle of each road, and a box around all of it, from public town positions. Good for daylight, not for surveying. */
export const ROADS = {
  'NH-2 Barwa-Adda–Panagarh': { lat: 23.65, lon: 86.95, box: [23.2, 24.1, 86.1, 87.8] },
  'NH-9 Pune–Solapur': { lat: 18.1, lon: 74.9, box: [17.4, 18.8, 73.6, 76.2] },
};
const ANY = { lat: 22.5, lon: 82.5 }; // a road we do not know: the middle of India, on the clock's own meridian
/** Height of the sun in degrees. t is local clock time in India, written as if it were UTC, like every date here. */
export function sun(t, { lat, lon } = ANY) {
  const q = Math.PI / 180, u = t - 5.5 * 3600000, d = u / DAY - 10957.5; // days since noon, 1 January 2000
  const g = (357.529 + 0.98560028 * d) * q, L = 280.459 + 0.98564736 * d, l = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * q, e = 23.439 * q;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), H = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * q - ra;
  return Math.asin(Math.sin(lat * q) * Math.sin(dec) + Math.cos(lat * q) * Math.cos(dec) * Math.cos(H)) / q;
}
export const darkAt = (t, road) => sun(t, ROADS[road] || ANY) < -6;
/** A record gives the hour only, so the middle of that hour is used. */
export const isDark = (r) => r.hour != null && darkAt(Math.floor(r.date / DAY) * DAY + (r.hour + 0.5) * 3600000, r.road);
