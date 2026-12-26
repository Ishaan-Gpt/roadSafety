// "Fixed" is a claim. This checks it against how people were hurt at that place. It can say no, and it says why.
// It never says yes on its own: when every check passes, the claim goes to the engineer, who decides.
import { CLOCK } from './clock.js';
import { ROADS, darkAt, isDark } from './sun.js';
import { FIXES } from './fixes.js';
import { DAY } from './records.js';

const clock = (h, m = 0) => `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''}\u00a0${h < 12 ? 'am' : 'pm'}`;
const minutesOf = (t) => Math.floor((t % DAY) / 60000);
export const says = { clock, taken: (t) => clock(Math.floor(minutesOf(t) / 60), minutesOf(t) % 60) };

/** Which kinds of work could answer this crash. A crash whose record does not say why needs a safety audit first. */
const ANSWERS = {
  crossing: (r) => (r.users || []).some((u) => u === 'pedestrian' || u === 'cyclist'),
  light: isDark,
  surface: FIXES.find((f) => f.id === 'surface').test,
  speed: FIXES.find((f) => f.id === 'speed').test,
  conflict: FIXES.find((f) => f.id === 'conflict').test,
};
export const WORKS = { crossing: 'Crossing with lights', light: 'Street lights', surface: 'Road surface repaired', speed: 'Vehicles made to slow down', conflict: 'Gap in the divider closed', audit: 'Safety expert checked the place' };
export const answersTo = (r) => { const a = Object.keys(ANSWERS).filter((k) => ANSWERS[k](r)); return a.length ? a : ['audit']; };

/** Street lights answer a night crash only when the record names nothing more exact: they do not dry a skidding surface. */
export function answered(r, work) { const a = answersTo(r), exact = a.filter((k) => k !== 'light'); return (exact.length ? exact : a).some((k) => work.includes(k)); }
/** Work that was ticked although no crash here called for it. Not refused: shown to the engineer. */
export const uncalled = (work, crashes) => work.filter((k) => !crashes.some((r) => answersTo(r).includes(k)));
/**
 * claim: { km, work: [ids], done: ms, photo: { taken: ms local or null, print: sha256, lat, lon } }
 * c: a clock from clock.js. seen: fingerprints of photos already used on any place. site: { lat, lon } of the site visit.
 * found: the day the site finding was written, when the code was given out.
 * A check is true, false, or null when the photo cannot tell us. Null never passes silently: the engineer has to vouch for it.
 */
export function check(claim, c, { today, seen = [], site = null, found = null } = {}) {
  const out = [], add = (id, ok, text) => out.push({ id, ok, text });
  const last = c.crashes.at(-1), dark = c.crashes.filter(isDark), p = claim.photo;
  if (!p) return { pass: false, checks: [{ id: 'photo', ok: false, text: 'There is no photo, and a place is not fixed just because somebody says so.' }], unanswered: c.crashes };
  if (p.taken == null) add('time', false, 'This photo does not say when it was taken. Send the original, straight from the camera.');
  else if (p.taken > today + DAY) add('time', false, 'The date on this photo has not come yet.');
  else if (p.taken < last.date + DAY) add('time', false, 'This photo was taken before the last crash here.');
  else if (found != null && p.taken < found) add('time', false, 'This photo was taken before the first visit, so it cannot show the code given out after it.');
  else add('time', true, 'Taken after the last crash here.');
  if (p.flat) add('blank', false, 'There is nothing to see in this picture.');
  const off = Math.abs(claim.km - c.at.km) * 1000, reach = c.reach ?? CLOCK.reach, near = ROADS[c.at.road], gps = p.lat != null && p.lon != null;
  if (off > reach + 0.01) add('place', false, `This repair is at km ${claim.km.toFixed(2)}, which is ${Math.round(off)} m away from the crashes.`);
  if (gps && near && (p.lat < near.box[0] || p.lat > near.box[1] || p.lon < near.box[2] || p.lon > near.box[3])) add('position', false, `The camera was about ${Math.round(metres(near, p) / 1000).toLocaleString('en-IN')} km from this road.`);
  else if (gps && site) { const d = Math.round(metres(site, p)); add('position', d <= reach, `The camera was ${d < 2000 ? `${d} m` : `${Math.round(d / 1000)} km`} from the spot of the first visit.`); }
  else add('position', null, gps ? 'No place was saved at the first visit, so we could not check where this was taken. The engineer has to confirm it.' : 'This photo does not say where it was taken. The engineer has to confirm it.');
  if (dark.length) {
    const ok = p.taken != null && darkAt(p.taken, c.at.road);
    const killed = dark.filter((r) => r.deaths > 0), who = killed.length ? killed : dark, n = who.reduce((k, r) => k + (killed.length ? r.deaths : 1), 0);
    const lead = killed.length ? (n === 1 ? `Someone was killed here at about ${clock(who[0].hour)}.` : `${n} people were killed here after dark.`) : `${n === 1 ? `Someone was badly hurt here at about ${clock(who[0].hour)}` : `${n} serious crashes here came after dark`}.`;
    add('dark', ok, ok ? `Taken at ${says.taken(p.taken)}, after dark, which is when people were hurt here.` : p.taken == null ? `${lead} The photo has to be taken after dark.` : `${lead} This photo was taken at ${says.taken(p.taken)}.`);
  }
  const unanswered = c.crashes.filter((r) => !answered(r, claim.work)), unsaid = unanswered.filter((r) => answersTo(r)[0] === 'audit').length;
  if (!claim.work.length) add('work', false, 'You have not said what was repaired.');
  else add('work', !unanswered.length, unanswered.length ? `This work does not fit ${unanswered.length} of the ${c.crashes.length} serious crashes here.${unsaid ? ` The record does not say why ${unsaid === 1 ? 'one' : unsaid} of them happened, so a safety audit is needed, which is a full check by an expert.` : ''}` : 'The work fits how people were hurt here.');
  if (p.print && seen.includes(p.print)) add('reused', false, 'This exact photo has already been used as proof.');
  return { pass: out.every((x) => x.ok !== false), checks: out, unanswered };
}
/**
 * The one-time code for a proof photo. It comes from the fingerprint of the site finding, which holds a random number drawn
 * when the finding is written. Nobody can work it out earlier, so a photo that shows it cannot be older. The engineer reads it off the photo; the tool does not.
 */
const LETTERS = 'ACDEFHJKLMNPRTUVWXY3479';
export const codeFor = (print) => [0, 8, 16, 24].map((k) => LETTERS[parseInt(print.slice(k, k + 8), 16) % LETTERS.length]).join('');

export function metres(a, b) {
  const R = 6371000, q = Math.PI / 180, x = (b.lon - a.lon) * q * Math.cos(((a.lat + b.lat) / 2) * q), y = (b.lat - a.lat) * q;
  return Math.hypot(x, y) * R;
}

/** Time taken and position out of a JPEG's own EXIF block. No library, nothing leaves the machine. */
export function readPhoto(buffer) {
  const v = new DataView(buffer), none = { taken: null, lat: null, lon: null };
  try {
    if (v.getUint16(0) !== 0xffd8) return none;
    let at = 2;
    while (at + 4 < v.byteLength) {
      const mark = v.getUint16(at), size = v.getUint16(at + 2);
      if (mark === 0xffe1 && v.getUint32(at + 4) === 0x45786966) return exif(v, at + 10);
      if ((mark & 0xff00) !== 0xff00 || mark === 0xffda) break;
      at += 2 + size;
    }
  } catch { /* a damaged header is the same as none */ }
  return none;
}
function exif(v, base) {
  const le = v.getUint16(base) === 0x4949, u16 = (o) => v.getUint16(base + o, le), u32 = (o) => v.getUint32(base + o, le);
  const read = (o) => { const m = new Map(); if (!o) return m; for (let n = u16(o), k = 0; k < n; k++) { const e = o + 2 + k * 12; m.set(u16(e), { type: u16(e + 2), n: u32(e + 4), e: e + 8 }); } return m; };
  const text = (f) => { const o = f.n > 4 ? u32(f.e) : f.e; let s = ''; for (let k = 0; k < f.n; k++) { const c = v.getUint8(base + o + k); if (c) s += String.fromCharCode(c); } return s; };
  const angle = (f, ref) => { const o = u32(f.e), d = [0, 1, 2].map((k) => u32(o + k * 8) / (u32(o + k * 8 + 4) || 1)); return (d[0] + d[1] / 60 + d[2] / 3600) * (ref === 'S' || ref === 'W' ? -1 : 1); };
  const first = read(u32(4)), sub = first.has(0x8769) ? read(u32(first.get(0x8769).e)) : new Map(), gps = first.has(0x8825) ? read(u32(first.get(0x8825).e)) : new Map();
  const when = sub.get(0x9003), m = when && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(text(when));
  return { taken: m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null, lat: gps.has(2) ? angle(gps.get(2), text(gps.get(1))) : null, lon: gps.has(4) ? angle(gps.get(4), text(gps.get(3))) : null };
}
export async function fingerprint(bytes) {
  const d = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
