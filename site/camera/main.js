// The proof camera. Everything happens on this device. In the Android app, window.AmberPhone gives the light sensor, the
// position and a key that lives in the phone's own key store; in a browser the page uses what a browser has.
import { browserKey, checkSeal, moveSeal, seal, stamp } from '../../engine/seal.js';
import { says } from '../../engine/proof.js';
import { boardSays, skySays } from '../../engine/look.js';
import { look } from '../look/client.js';
import { date, fill, h } from '../app/util.js';
const $ = (q) => document.querySelector(q), at = (p) => new URL(`../../${p}`, import.meta.url).href, phone = window.AmberPhone || null, view = $('#view'), g = view.getContext('2d', { willReadFrequently: true });
const st = { mode: 'gate', demo: null, pos: null, shot: null, sign: null, was: null }, DEMO = { code: 'PYAW', taken: Date.UTC(2015, 7, 14, 19, 45), lat: 23.6512, lon: 86.95, within: 6 };
const now = () => (st.demo ? DEMO.taken + ((performance.now() - st.began) | 0) : Date.now() - new Date().getTimezoneOffset() * 60000), hash = (a) => a.slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
const fact = () => { if (st.demo) return DEMO; if (phone) { try { const f = JSON.parse(phone.facts()); return { ...f, drift: f.gpsTime ? Math.abs(f.gpsTime - Date.now()) > 120000 : null }; } catch { return {}; } } return st.pos || {}; };
const bright = () => { const d = g.getImageData(0, 0, view.width, view.height * 0.3 | 0).data; let n = 0, k = 0; for (let i = 0; i < d.length; i += 4 * 97) { n += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; k++; } return Math.round(n / k / 2.55); };
const lightText = (f) => (f.lux != null ? `${f.lux < 10 ? f.lux.toFixed(1) : Math.round(f.lux)} lux` : `${f.sky < 22 ? 'dark' : f.sky < 50 ? 'dim' : 'bright'}, ${f.sky} of 100`), placeText = (f) => (f.lat != null ? `${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}${f.within ? ` (within ${Math.round(f.within)} m)` : ''}` : 'not known yet');

// ---- the camera
function cover(src, w, hgt, dx = 0, dy = 0, z = 1) { const k = Math.max(view.width / w, view.height / hgt) * z; g.drawImage(src, (view.width - w * k) / 2 + dx, (view.height - hgt * k) / 2 + dy, w * k, hgt * k); }
let drew = 0, told = 0;
function frame(t) {
  if (st.mode !== 'live' && st.mode !== 'gate') return; requestAnimationFrame(frame); if (t - drew < 33) return; drew = t;
  if (st.pic && (st.demo || st.mode === 'gate')) cover(st.pic, st.pic.width, st.pic.height, -235 + Math.sin(t / 1300) * 9 + Math.sin(t / 310) * 2, Math.sin(t / 1700) * 7, 1.04); else if ($('#video').videoWidth) cover($('#video'), $('#video').videoWidth, $('#video').videoHeight);
  if (st.mode === 'live' && t - told > 250) { told = t; const f = { ...fact(), sky: bright() }, n = now(); fill($('#facts'), h('dt', 'Time'), h('dd', `${says.taken(n)}, ${date(n)}`), h('dt', 'Place'), h('dd', placeText(f)), h('dt', 'Light'), h('dd', lightText(f))); }
}
const sorry = (t) => { $('#sorry').textContent = t || ''; $('#sorry').hidden = !t; };
async function picture() { const [{ board }, letters, img] = await Promise.all([import('../../agents/board.js'), fetch(at('agents/letters.json')).then((r) => r.json()), fetch(at('site/clock/demo-night.jpg')).then((r) => r.blob()).then(createImageBitmap)]); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); const b = board(x.getImageData(0, 0, c.width, c.height), DEMO.code, letters); x.putImageData(new ImageData(b.data, b.width, b.height), 0, 0); return c; }
function show(mode) { st.mode = mode; for (const k of ['gate', 'live', 'done']) $(`#${k}`).hidden = k !== mode; document.body.dataset.camera = mode; if (mode === 'live') requestAnimationFrame(frame); }
async function start(demo) {
  sorry(''); st.demo = demo; st.began = performance.now(); if (demo) { $('#want').value = DEMO.code; show('live'); return; }
  try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } } }); $('#video').srcObject = s; await $('#video').play(); } catch { sorry('This phone did not let the app use the camera. Please allow the camera, or try the demo picture.'); return; }
  if (!phone && navigator.geolocation) navigator.geolocation.watchPosition((p) => { st.pos = { lat: p.coords.latitude, lon: p.coords.longitude, within: p.coords.accuracy }; }, () => {}, { enableHighAccuracy: true }); show('live');
}
// the key: in the phone's key store in the app, otherwise made in this browser and kept there, never copied out
async function signer() {
  if (phone) return async (text) => { const r = JSON.parse(phone.sign(text)); if (!r.sig) throw new Error(r.error || 'The phone could not sign the photo.'); return r; };
  const db = await new Promise((ok, no) => { const q = indexedDB.open('amber-camera', 1); q.onupgradeneeded = () => q.result.createObjectStore('keys'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).catch(() => null);
  if (!db) return browserKey(); const ask = (m, f) => new Promise((ok, no) => { const q = f(db.transaction('keys', m).objectStore('keys')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  let pair = await ask('readonly', (s) => s.get('mine')); if (!pair) { pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']); await ask('readwrite', (s) => s.put(pair, 'mine')); } return browserKey(pair);
}
const jpegOf = (c) => new Promise((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', 0.9)), urlOf = (bytes) => URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
async function shoot() {
  if (st.mode !== 'live') return; const taken = now(), f = { ...fact(), sky: bright() }, code = $('#want').value.trim().toUpperCase(); show('done'); $('#phone').classList.add('flash'); setTimeout(() => $('#phone').classList.remove('flash'), 420); $('#done-title').textContent = 'Sealing'; fill($('#seen')); $('#send').disabled = true;
  try {
    st.sign ||= await signer(); const facts = { v: 1, taken, lat: f.lat ?? null, lon: f.lon ?? null, within: f.within ? Math.round(f.within) : null, sky: f.sky, ...(f.lux != null ? { lux: Math.round(f.lux * 10) / 10 } : {}), ...(code ? { code } : {}), ...(f.mock ? { mock: true } : {}), ...(f.drift ? { drift: true } : {}), ...(st.demo ? { demo: true } : {}), by: phone ? 'app' : 'browser' };
    st.shot = await seal(stamp(await jpegOf(view), facts), facts, st.sign); $('#done-title').textContent = 'Sealed'; $('#send').disabled = false;
    const wait = h('li.wait', code ? 'Reading the board' : 'No code was typed in, so the board is not checked.'); fill($('#seen'), h('li', `Taken at ${says.taken(taken)}, ${date(taken)}`), h('li', { class: f.lat == null ? 'warn' : '' }, f.lat != null ? `Place saved${f.within ? `, within ${Math.round(f.within)} m` : ''}` : 'The place is not known'), h('li', `Light: ${lightText(f)}`), wait);
    if (code) { const u = urlOf(st.shot), r = await look(u), b = r.error ? null : boardSays(r.words, code), sky = r.error ? 'fits' : skySays(r.sky, f.sky < 30); wait.className = b?.state === 'read' ? '' : 'warn'; wait.textContent = !b ? 'The photo reader could not start. The engineer reads the board.' : b.state === 'read' ? `AI read the board: ${code}` : b.state === 'none' ? `AI could not find ${code} on the board` : `AI reads ${b.said}, not ${code}`; st.read = b?.state; }
    document.body.dataset.sealed = 'yes';
  } catch (x) { $('#done-title').textContent = 'Not sealed'; fill($('#seen'), h('li.warn', x.message)); }
}

// ---- the desk
const TITLE = { whole: ['Nothing was changed', 'This is exactly the picture the camera took.'], changed: ['This photo was changed', 'The picture is not the one that was sealed.'], broken: ['The seal is broken', 'The note inside this photo was changed.'], none: ['This photo has no seal', 'It did not come from the proof camera, or the seal was removed.'] };
async function desk(bytes, spot = null) {
  const r = await checkSeal(bytes), f = r.facts, url = urlOf(bytes), [a, b] = TITLE[r.state]; let lens = null; if (r.state === 'whole') st.was = bytes;
  if (spot) { lens = h('canvas#lens', { width: 26, height: 26, style: `left:${spot.x * 100}%;top:${spot.y * 100}%` }); lens.getContext('2d').drawImage(spot.from, spot.px - 13, spot.py - 13, 26, 26, 0, 0, 26, 26); }
  fill($('#check'), h('div.result', h('div', { class: `state ${r.state}`, role: 'status' }, h('b', a), b), h('div.body', h('figure', h('img', { src: url, alt: 'The photo being checked' }), lens), h('dl', f ? [h('dt', 'Taken'), h('dd', `${says.taken(f.taken)}, ${date(f.taken)}`), h('dt', 'Place'), h('dd', placeText(f)), h('dt', 'Light'), h('dd', lightText(f)), f.code ? [h('dt', 'Code'), h('dd', f.code)] : null, h('dt', 'Sealed by'), h('dd', `${f.by === 'app' ? 'Phone' : 'Browser'} ${r.phone}`), f.mock ? [h('dt', 'Warning'), h('dd.no', 'The phone was using a made-up place')] : null, f.drift ? [h('dt', 'Warning'), h('dd.no', 'The phone clock did not match GPS time')] : null, h('dt', 'When sealed'), h('dd', hash(f.photo)), h('dt', 'Now'), h('dd', { class: r.state === 'whole' ? '' : 'no' }, hash(r.now)), f.demo ? [h('dt', 'Demo'), h('dd', 'A made-up picture, time and place')] : null] : [h('dt', 'Now'), h('dd', hash(r.now))],
    h('div.row', r.state === 'whole' ? h('button.main#change', { type: 'button', onclick: change }, 'Change one dot') : st.was ? h('button#back', { type: 'button', onclick: () => desk(st.was) }, 'Go back to the real photo') : null, h('button', { type: 'button', onclick: () => save(bytes) }, 'Save the photo'))))));
  document.body.dataset.desk = r.state;
}
/** What a cheat would do: open the photo, change one dot, save it, and put the old seal back on. */
async function change() { const img = await createImageBitmap(new Blob([st.was])), c = h('canvas', { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0); const px = Math.round(img.width * 0.3), py = Math.round(img.height * 0.24); x.fillStyle = '#ff2a1a'; x.fillRect(px, py, 1, 1); const edited = await jpegOf(c); await desk(moveSeal(st.was, stamp(edited, (await checkSeal(st.was)).facts)), { x: 0.3, y: 0.24, px, py, from: c }); }
async function save(bytes) { const name = `amber-spot-${Date.now()}.jpg`; if (phone?.save) { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); phone.save(btoa(s), name); return; } const a = h('a', { href: urlOf(bytes), download: name }); a.click(); }
$('#real').onclick = () => start(null); $('#demo').onclick = () => start(DEMO); $('#shoot').onclick = shoot; $('#again').onclick = () => { delete document.body.dataset.sealed; show('live'); }; $('#send').onclick = async () => { await desk(st.shot); $('#desk').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
$('#file').onchange = async (e) => { const f = e.target.files[0]; if (f && f.size < 4e7) { st.was = null; await desk(new Uint8Array(await f.arrayBuffer())); } e.target.value = ''; };
fill($('#check'), h('p.empty', 'No photo here yet. Take one with the camera and send it, or open a photo.'));
const code = new URLSearchParams(location.hash.slice(1)).get('code'); if (/^[A-Z0-9]{4}$/i.test(code || '')) $('#want').value = code.toUpperCase();
st.pic = await picture(); requestAnimationFrame(frame); if (new URLSearchParams(location.search).has('demo')) start(DEMO); else if (phone) start(null); document.body.dataset.ready = 'yes';
