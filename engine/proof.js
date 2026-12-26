// "Fixed" is a claim. This checks it against how people were hurt at that place. It can say no, and it says why.
// It never says yes on its own: when every check passes, the claim goes to the engineer, who decides.
import { CLOCK, isDark } from './clock.js';
import { FIXES } from './fixes.js';
import { DAY } from './records.js';

const clock = (h, m = 0) => `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''}\u00a0${h < 12 ? 'am' : 'pm'}`;
const minutesOf = (t) => Math.floor((t % DAY) / 60000);
export const says = { clock, taken: (t) => clock(Math.floor(minutesOf(t) / 60), minutesOf(t) % 60) };

/** Which kinds of work could answer this crash. A crash nothing fits needs a site audit. */
const ANSWERS = {
  crossing: (r) => (r.users || []).some((u) => u === 'pedestrian' || u === 'cyclist'),
  light: isDark,
  surface: FIXES.find((f) => f.id === 'surface').test,
  speed: FIXES.find((f) => f.id === 'speed').test,
  conflict: FIXES.find((f) => f.id === 'conflict').test,
};
export const WORKS = { crossing: 'Lit crossing', light: 'Street lights', surface: 'Road surface', speed: 'Slower approach', conflict: 'Median gap closed' };
export const answersTo = (r) => Object.keys(ANSWERS).filter((k) => ANSWERS[k](r));

/**
 * claim: { km, work: [ids], done: ms, photo: { taken: ms local or null, print: sha256, lat, lon } }
 * c: a clock from clock.js. seen: fingerprints of photos already used on any place. site: { lat, lon } of the visit photo.
 */
export function check(claim, c, { today, seen = [], site = null } = {}) {
  const out = [], add = (id, ok, text) => out.push({ id, ok, text });
  const last = c.crashes.at(-1), dark = c.crashes.filter(isDark), p = claim.photo;
  if (!p) return { pass: false, checks: [{ id: 'photo', ok: false, text: 'There is no photo. A place is not fixed because somebody says so.' }], unanswered: c.crashes };
  if (p.taken == null) add('time', false, 'This photo does not carry the time it was taken. Send the original from the camera.');
  else if (p.taken > today + DAY) add('time', false, 'This photo is dated in the future.');
  else if (p.taken < last.date + DAY) add('time', false, 'This photo was taken before the last crash here.');
  else add('time', true, 'Taken after the last crash here.');
  const off = Math.abs(claim.km - c.at.km) * 1000;
  add('place', off <= CLOCK.reach, off <= CLOCK.reach ? `Reported at km ${claim.km.toFixed(2)}, inside the stretch.` : `Reported at km ${claim.km.toFixed(2)}, ${Math.round(off)} m from the crashes.`);
  if (site && p.lat != null) { const d = metres(site, p); add('position', d <= CLOCK.reach, d <= CLOCK.reach ? `The camera was ${Math.round(d)} m from where the site visit was made.` : `The camera was ${Math.round(d)} m from where the site visit was made.`); }
  if (dark.length) {
    const h = p.taken == null ? null : Math.floor(minutesOf(p.taken) / 60), ok = h != null && isDark({ hour: h });
    const killed = dark.filter((r) => r.deaths > 0), who = killed.length ? killed : dark, n = who.reduce((k, r) => k + (killed.length ? r.deaths : 1), 0);
    const lead = killed.length ? (n === 1 ? `Someone was killed here at about ${clock(who[0].hour)}.` : `${n} people were killed here after dark.`) : `${n === 1 ? `Someone was badly hurt here at about ${clock(who[0].hour)}` : `${n} serious crashes here came after dark`}.`;
    add('dark', ok, ok ? `Taken at ${says.taken(p.taken)}, in the dark, when people were hurt here.` : p.taken == null ? `${lead} The photo has to be taken after dark.` : `${lead} This photo was taken at ${says.taken(p.taken)}.`);
  }
  const unanswered = c.crashes.filter((r) => { const a = answersTo(r); return a.length && !a.some((k) => claim.work.includes(k)); });
  if (!claim.work.length) add('work', false, 'No work is named.');
  else add('work', !unanswered.length, unanswered.length ? `${unanswered.length} of the ${c.crashes.length} serious crashes here ${unanswered.length === 1 ? 'is' : 'are'} not answered by this work.` : `The work answers how all ${c.crashes.length} were hurt.`);
  if (p.print && seen.includes(p.print)) add('reused', false, 'This exact photo has already been used as proof.');
  return { pass: out.every((x) => x.ok), checks: out, unanswered };
}
/**
 * The one-time code for a proof photo. It comes from the fingerprint of the site finding, so it did not exist before the
 * finding was written: a photo that shows it cannot be older. The engineer reads it off the photo; the tool does not.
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
