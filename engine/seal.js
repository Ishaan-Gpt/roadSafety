// The seal on a photo from the proof camera. The photo's fingerprint, the time, the place and the light are signed the moment
// the picture is taken, and the signed note travels inside the JPEG itself. Change one dot and the fingerprint no longer fits.
// It shows that a photo was changed after the camera sealed it. It cannot show that the camera was pointed at the truth.
import { fingerprint } from './proof.js';
const MARK = 'AMBERSEAL1', enc = new TextEncoder(), dec = new TextDecoder(), b64 = (u) => btoa(Array.from(new Uint8Array(u), (x) => String.fromCharCode(x)).join('')), raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const join = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length; } return out; };
const two = (n) => String(n).padStart(2, '0');

/** Writes the time and place into a plain JPEG the way a phone camera does, so every other photo tool can read them. taken: local time as UTC ms. */
export function stamp(jpeg, { taken, lat = null, lon = null }) {
  const d = new Date(taken), when = `${d.getUTCFullYear()}:${two(d.getUTCMonth() + 1)}:${two(d.getUTCDate())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}\0`, gps = lat != null && lon != null, buf = new Uint8Array(gps ? 200 : 76), v = new DataView(buf.buffer);
  const u16 = (o, x) => v.setUint16(o, x), u32 = (o, x) => v.setUint32(o, x), tag = (o, id, type, n, val) => { u16(o, id); u16(o + 2, type); u32(o + 4, n); if (typeof val === 'string') buf.set(enc.encode(val), o + 8); else u32(o + 8, val); };
  u16(0, 0x4d4d); u16(2, 42); u32(4, 8); u16(8, gps ? 2 : 1); tag(10, 0x8769, 4, 1, 38); if (gps) tag(22, 0x8825, 4, 1, 78); // the pointers to the two lists below
  u16(38, 1); tag(40, 0x9003, 2, 20, 56); buf.set(enc.encode(when), 56);
  if (gps) { const dms = (o, x) => { const a = Math.abs(x), deg = Math.floor(a), m = Math.floor((a - deg) * 60), sec = Math.round(((a - deg) * 60 - m) * 60000); [[deg, 1], [m, 1], [sec, 1000]].forEach(([p, q], k) => { u32(o + k * 8, p); u32(o + k * 8 + 4, q); }); }; u16(78, 4); tag(80, 1, 2, 2, lat < 0 ? 'S' : 'N'); tag(92, 2, 5, 3, 136); tag(104, 3, 2, 2, lon < 0 ? 'W' : 'E'); tag(116, 4, 5, 3, 160); dms(136, lat); dms(160, lon); }
  const head = new Uint8Array(10); head.set([0xff, 0xe1]); new DataView(head.buffer).setUint16(2, buf.length + 8); head.set(enc.encode('Exif\0\0'), 4); return join(jpeg.subarray(0, 2), head, buf, jpeg.subarray(2));
}

/** sign(text) gives { key, sig }: the public key (SPKI) and the signature, both base64. In the Android app the key lives in the phone's own key store. */
export async function seal(jpeg, facts, sign) {
  const text = JSON.stringify({ ...facts, photo: await fingerprint(jpeg) }), { key, sig } = await sign(text), note = enc.encode(MARK + JSON.stringify({ text, key, sig })); if (note.length > 65000) throw new Error('The note is too long for a photo.');
  const head = new Uint8Array(4); head.set([0xff, 0xfe]); new DataView(head.buffer).setUint16(2, note.length + 2); return join(jpeg.subarray(0, 2), head, note, jpeg.subarray(2));
}
/** Splits a JPEG into the sealed note and the picture without it. */
export function open(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); if (bytes.length < 4 || v.getUint16(0) !== 0xffd8) return { note: null, jpeg: bytes };
  for (let at = 2; at + 4 < bytes.length;) { const mark = v.getUint16(at), size = v.getUint16(at + 2); if ((mark & 0xff00) !== 0xff00 || mark === 0xffda || size < 2) break; if (mark === 0xfffe) { const t = dec.decode(bytes.subarray(at + 4, at + 2 + size)); if (t.startsWith(MARK)) { let note = null; try { note = JSON.parse(t.slice(MARK.length)); } catch { note = {}; } return { note, jpeg: join(bytes.subarray(0, at), bytes.subarray(at + 2 + size)) }; } } at += 2 + size; }
  return { note: null, jpeg: bytes };
}
// Android signs in the DER form, a browser in the plain 64-byte form. The check takes both.
function plain(sig) { if (sig.length === 64) return sig; const out = new Uint8Array(64); let at = 2; for (const end of [32, 64]) { if (sig[at] !== 2) return new Uint8Array(64); let n = sig[at + 1], p = at + 2; at = p + n; while (n > 32) { p++; n--; } out.set(sig.subarray(p, p + n), end - n); } return out; }
/** state: 'none' (no seal), 'broken' (the note was not signed by this key), 'changed' (the picture is not the one that was sealed) or 'whole'. */
export async function checkSeal(bytes) {
  const { note, jpeg } = open(bytes), now = await fingerprint(jpeg); if (!note) return { state: 'none', now };
  try {
    const key = await crypto.subtle.importKey('spki', raw(note.key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), facts = JSON.parse(note.text), phone = (await fingerprint(raw(note.key))).slice(0, 8).toUpperCase().replace(/(.{4})/, '$1 ');
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, plain(raw(note.sig)), enc.encode(note.text))) return { state: 'broken', now, facts, phone };
    return { state: facts.photo === now ? 'whole' : 'changed', now, facts, phone };
  } catch { return { state: 'broken', now, facts: null, phone: null }; }
}
/** Puts the old seal on another picture: what somebody would try after editing. Used by the demo and the tests. */
export function moveSeal(from, to) { const a = open(from); if (!a.note) return to; const note = enc.encode(MARK + JSON.stringify(a.note)), head = new Uint8Array(4); head.set([0xff, 0xfe]); new DataView(head.buffer).setUint16(2, note.length + 2); return join(to.subarray(0, 2), head, note, to.subarray(2)); }
/** A key made in this browser. It cannot be copied out, but a browser is easier to fool than the key store of a phone. */
export async function browserKey(pair) { pair ||= await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']); const key = b64(await crypto.subtle.exportKey('spki', pair.publicKey)); return async (text) => ({ key, sig: b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, enc.encode(text))) }); }
