// The clock page. Crash records open the clocks; the contractor and the engineer write in the case file; proof.js decides
// whether a claim may reach the engineer at all. Entries live in this browser and are shared between its open tabs.
import { checkSeal } from '../../engine/seal.js';
import { clocks, isDark, opens, order } from '../../engine/clock.js';
import { WORKS, answersTo, check, codeFor, fingerprint, readPhoto, says, uncalled } from '../../engine/proof.js';
import { accepted, append, broken, missing, receive, recheck, used } from '../../engine/file.js';
import { index } from '../../engine/records.js';
import { boardSays, skySays } from '../../engine/look.js';
import { darkAt } from '../../engine/sun.js';
import { look } from '../look/client.js';
import { desk } from './desk.js';
import { guessColumns, parseCsv, toRecords } from '../../engine/import.js';
import { DAY, HARM, cap, date, dateShort, fill, h, how, isoDay, kmSign, num, parseDay, plural, roadName, s, who } from '../app/util.js';

const $ = (q) => document.querySelector(q), at = (p) => new URL(p, import.meta.url);
const LIMITS = { nh2: ['NH-2 Barwa-Adda–Panagarh', [398.24, 521.12]], nh9: ['NH-9 Pune–Solapur', [144.4, 249]] };
const KEY = 'amber-clock-1', roads = {};
const st = { road: 'nh2', today: Date.UTC(2015, 6, 24), km: 497.75, reach: 250, logs: {}, draft: null, guide: -1 };
try { st.logs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* a private window keeps nothing */ }
const PICS = 'amber-clock-photos-1'; let pics = {}; try { pics = JSON.parse(localStorage.getItem(PICS)) || {}; } catch { /* same */ }
const keepPics = () => { try { localStorage.setItem(PICS, JSON.stringify(pics)); } catch { /* too big to keep: it stays for this visit */ } };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st.logs)); } catch { /* same */ } };
addEventListener('storage', (e) => { if (e.key === PICS) { try { pics = JSON.parse(e.newValue) || {}; } catch { return; } draw(); } if (e.key === KEY) { try { st.logs = JSON.parse(e.newValue) || {}; } catch { return; } draw(); } });
let wrote = new Set(); try { wrote = new Set(JSON.parse(localStorage.getItem('amber-clock-role-1')) || []); } catch { /* same */ }
const as = new URLSearchParams(location.search).get('as'); if (as) document.body.dataset.as = as;

const log = () => st.logs[st.road]?.log || [];
const shown = () => log().filter((e) => e.date <= st.today);
const road = () => roads[st.road];
const placeOf = (c) => kmSign(c.at.km);
const mine = (c) => shown().filter((e) => Math.abs(e.data.km - c.at.km) <= st.reach / 1000 + 0.0001 && e.date >= c.opened);
async function write(by, kind, c, data = {}) {
  if (desk.role && by !== desk.role) { say(`You are signed in as the ${desk.role.toLowerCase()}, so you cannot write for the ${by.toLowerCase()}.`); return false; }
  const now = log(); if (now.length && now.at(-1).date > st.today) { say('Something is already written on a later day. Move the day forward, or start again.'); return false; }
  const next = await append(now, { place: placeOf(c), by, kind, date: st.today, data: { km: c.at.km, ...data } });
  const k = st.road, had = st.logs[k]; st.logs[k] = { log: next, last: next.at(-1).print };
  if (desk.role && k !== 'own') { try { const d = next.at(-1).data, u = pics[d.print]; await desk.send(k, { reach: st.reach, ...st.logs[k], photos: u ? { [d.print]: u } : {} }); } catch (e) { if (had) st.logs[k] = had; else delete st.logs[k]; draw(); say(e.message); return false; } }
  keep(); wrote.add(by); try { localStorage.setItem('amber-clock-role-1', JSON.stringify([...wrote])); } catch { /* same */ } return true;
}
// The demo photos have a blank board; the code is written on it here, the way a site crew would with a marker.
const inked = {};
async function demoPhoto(key, code) {
  const id = key + code; if (inked[id]) return inked[id];
  const img = new Image(); img.src = at(`demo-${key}.jpg`).href; await img.decode();
  const c = h('canvas', { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext('2d'); g.drawImage(img, 0, 0);
  await document.fonts.load('60px Yatra'); g.translate(863, 662); g.rotate(-0.075); g.font = `62px ${getComputedStyle(document.documentElement).getPropertyValue('--paint')}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#22211d'; g.fillText(code, 0, 6, 142);
  return (inked[id] = c.toDataURL('image/jpeg', 0.9));
}
const asData = (file) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
const codeOf = (c) => { const f = mine(c).filter((e) => (e.kind === 'finding' || e.kind === 'rider') && e.date >= c.crashes.at(-1).date).at(-1); return f ? codeFor(f.print) : null; };
let sayT = 0; const say = (t) => { $('#chain').textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { sayT = 0; chain(); }, 6000); };

// ---- small drawings
const icon = (d, extra = {}) => s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', ...extra }, ...[].concat(d).map((x) => s('path', { d: x })));
const moon = () => icon('M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z', { fill: 'currentColor' }), sun = () => icon(['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19']);
const tick = () => icon('M4 12.5 9.5 18 20 6.5'), cross = () => icon('M5 5l14 14M19 5 5 19');
function tally(n) {
  const out = []; for (let left = n; left > 0; left -= 5) { const k = Math.min(5, left), g = s('svg', { viewBox: `0 0 ${k === 5 ? 62 : k * 13 + 4} 46`, 'aria-hidden': 'true' }); for (let i = 0; i < Math.min(4, k); i++) g.append(s('path', { d: `M${7 + i * 13} 4 L${5 + i * 13} 42`, stroke: '#22211d', 'stroke-width': 6, 'stroke-linecap': 'round' })); if (k === 5) g.append(s('path', { d: 'M2 36 L58 9', stroke: '#a5452e', 'stroke-width': 6, 'stroke-linecap': 'round' })); out.push(g); }
  return out;
}
function ring(left) {
  const g = s('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }), N = 73, on = Math.ceil((Math.max(0, left) / 365) * N);
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 - Math.PI / 2, x = Math.cos(a), y = Math.sin(a); g.append(s('line', { x1: 100 + x * 82, y1: 100 + y * 82, x2: 100 + x * 96, y2: 100 + y * 96, class: i >= N - on ? 'on' : null })); }
  return g;
}

// ---- what is on screen
let all = [], current = null, struck = null;
function draw() {
  const r = road(); if (!r) return;
  all = clocks(r, st.today, accepted(shown()), st.reach);
  const open = order(all.filter((c) => c.open)), near = all.filter((c) => Math.abs(c.at.km - st.km) <= st.reach / 1000 + 0.0001).sort((p, q) => q.open - p.open || q.opened - p.opened);
  current = near[0] || null;
  fill($('#roads'), Object.entries(roads).map(([k, x]) => h('button', { type: 'button', 'data-road': k, 'aria-pressed': String(k === st.road), onclick: () => go({ road: k, km: null, today: null }) }, k === 'own' ? 'Yours' : roadName(x.road).short)));
  fill($('#reach'), 'Same place:', [250, 500].map((m) => h('button', { type: 'button', 'data-reach': m, 'aria-pressed': String(m === st.reach), title: m === 500 ? 'The distance in the government’s 2026 model (sample) contract' : 'Close enough for one repair to matter', onclick: () => { st.reach = m; st.draft = null; draw(); } }, `${m} m`)));
  $('#queue-n').textContent = open.length ? `${plural(open.length, 'clock')} running on ${roadName(r.road).short}` : 'No clock is running on this day.';
  fill($('#queue'), open.slice(0, 60).map((c) => h('li', h('button', { type: 'button', 'data-km': c.at.km, 'aria-current': String(c === current), onclick: () => go({ km: c.at.km }) }, h('span.lamp', { 'data-light': c.light, title: { steady: 'Steady light: very unlikely to be luck', flashing: 'Flashing light: it may be luck, so go and look', none: 'No light yet' }[c.light] }), h('span', h('b', kmSign(c.at.km)), h('small', plural(c.strikes, 'serious crash', 'serious crashes'), c.deaths ? `, ${c.deaths} killed` : '')), h('em', c.left)))));
  document.body.classList.toggle('is-night', !!current?.crashes.some(isDark));
  drawPlace(); drawContractor(); drawEngineer(); drawFile();
  const q = new URLSearchParams({ road: st.road, date: isoDay(st.today), ...(st.reach === 500 ? { reach: '500' } : {}), ...(st.km != null ? { km: String(st.km) } : {}) }); history.replaceState(null, '', `${location.search}#${q}`);
  document.body.dataset.ready = 'true';
}
function drawPlace() {
  const c = current, box = $('#place');
  if (!c) { box.dataset.light = 'none'; fill(box, h('p.cap', roadName(road().road).short), h('p.km', st.km == null ? '' : kmSign(st.km)), h('p.why', st.km == null ? 'Pick a place from the list.' : 'Up to this day nobody walking or on two wheels has been killed or badly hurt here, so no clock is running.')); return; }
  box.dataset.light = c.light; box.dataset.strikes = c.strikes; box.dataset.left = c.open ? c.left : 0;
  const last = c.crashes.at(-1), key = `${c.id}|${c.strikes}`, hit = struck !== null && struck !== key && c.strikes > 1 && struck.startsWith(c.id); struck = key;
  const work = c.work, before = mine(c).filter((e) => e.kind === 'accepted' && e.data.done < last.date).at(-1);
  fill(box, h('p.cap', roadName(road().road).short, h('small', { steady: 'steady light: hardly luck', flashing: 'flashing light: may be luck', none: '' }[c.light])), h('p.km', h('small', 'कि.मी.'), kmSign(c.at.km)),
    h(`div.ring${hit ? '.is-hit' : ''}`, { role: 'img', 'aria-label': c.open ? `${c.left} days left` : 'The clock has run out' }, ring(c.open ? c.left : 0), h('p', c.open ? [h('b', c.left), c.left === 1 ? 'day left' : 'days left'] : [h('b', '0'), 'days left'])),
    h('div.strikes', { role: 'img', 'aria-label': plural(c.strikes, 'serious crash', 'serious crashes') }, tally(c.strikes)),
    h('p.why', !c.open ? 'A full year passed here with nobody walking or on two wheels badly hurt.' : work ? `The repair was accepted. Now a full year has to pass from ${date(work.done)} with nobody badly hurt.` : before ? `A repair was accepted here, finished on ${date(before.data.done)}, but then someone was hurt again, so the clock is back to a full year.` : c.strikes === 1 ? `Someone was ${last.deaths ? 'killed' : 'badly hurt'} here on ${date(last.date)}. The clock started that day.` : `Someone was ${last.deaths ? 'killed' : 'badly hurt'} here on ${date(last.date)}, ${plural(Math.round((last.date - c.crashes.at(-2).date) / DAY), 'day')} after the crash before it, so the clock started again.`));
}
const head = (id, title, key) => h('header', h(`h2#${id}`, title), as ? h('a', { href: `clock.html${location.hash}` }, 'Both sides') : h('a', { href: `clock.html?as=${key}${location.hash}`, target: '_blank', rel: 'noopener' }, 'Open on its own'));

function drawContractor() {
  const c = current, box = $('#contractor'), top = head('con-h', 'Contractor', 'contractor');
  if (!c || !c.open) { fill(box, top, h('p', { style: 'margin-top:14px' }, 'There is nothing to do here today.')); return; }
  const es = mine(c), since = es.filter((e) => e.date >= c.crashes.at(-1).date), finding = since.filter((e) => e.kind === 'finding' || e.kind === 'rider').at(-1), state = since.filter((e) => ['claimed', 'returned', 'accepted', 'held', 'worn'].includes(e.kind)).at(-1)?.kind;
  if (!st.draft || st.draft.id !== c.id || st.draft.strikes !== c.strikes) st.draft = { id: c.id, strikes: c.strikes, works: new Set(), photo: null, found: null, site: null };
  const d = st.draft, need = [...new Set(c.crashes.flatMap(answersTo))];
  const old = es.find((e) => e.kind === 'rider' && e.date < c.crashes.at(-1).date);
  const rows = [top];
  if (old) rows.push(h('div.told.told--bad', h('b', `${date(old.date)}: you wrote “rider’s fault”.`), h('p.small', `${plural(Math.round((c.crashes.at(-1).date - old.date) / DAY), 'day')} later someone was hurt here again.`)));
  if (!finding) {
    rows.push(h('p.small.due', `The contractor is the company that looks after this road. If the 2026 model contract applied here, it would have to say what was wrong within 15 days, by ${date(c.crashes.at(-1).date + 15 * DAY)}.`), h('h3', 'What did you find there?'), h('div.pick', { role: 'radiogroup', 'aria-label': 'Finding' }, [['road', 'Something is wrong with the road', need.length ? `Look for: ${need.map((k) => ({ crossing: 'no safe place to cross', light: 'no light after dark', surface: 'a loose or broken surface', speed: 'vehicles come too fast', conflict: 'a gap people turn through', audit: 'the cause, with a safety audit (a full check by an expert), because the record does not say why' })[k]).join(', ')}` : 'Ask for a safety audit, a full check by an expert'], ['rider', 'Rider’s or walker’s fault', 'You can say this, but it stays in the file.']].map(([v, t, sub]) => h('label', h('input', { type: 'radio', name: 'found', value: v, checked: d.found === v, onchange: () => { d.found = v; drawContractor(); } }), h('span', t, h('small', sub))))),
      h('h3', 'Where were you standing?'), h('div.photos.site', h('button', { type: 'button', 'data-site': 'demo', 'aria-pressed': String(d.site?.demo === true), onclick: () => { d.site = { lat: 23.6, lon: 87.2, demo: true }; drawContractor(); } }, h('span', 'Use a demo place')), h('label.as-photo', { 'aria-pressed': String(!!d.site && !d.site.demo) }, d.site?.none ? 'That photo does not say where' : d.site && !d.site.demo ? 'Place saved' : 'Photo from your visit', h('input.sr#site-photo', { type: 'file', accept: 'image/jpeg', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const p = readPhoto(await f.arrayBuffer()); d.site = p.lat == null ? { none: true } : { lat: p.lat, lon: p.lon }; drawContractor(); } }))), h('p.small', 'The photo of the repair has to come from the same spot.'),
      h('div.go', h('button.btn.btn--main#put-finding', { type: 'button', disabled: !d.found, onclick: async () => { if (await write('Contractor', d.found === 'rider' ? 'rider' : 'finding', c, { need, salt: [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join(''), site: d.site?.lat != null ? { lat: d.site.lat, lon: d.site.lon } : null })) draw(); } }, 'Write it in the file')));
  } else if (state === 'claimed') rows.push(h('div.told', h('b', 'Waiting for the engineer'), h('p.small', 'The tool found nothing wrong with your proof. Now the engineer looks at the picture and decides.')));
  else if (state === 'accepted' || state === 'held') rows.push(h('div.told', h('b', 'Accepted by the engineer'), h('p.small', `Now a full year has to pass here with nobody badly hurt. ${c.left} days left.`)), lookList(c, es));
  else {
    if (state === 'worn') rows.push(h('div.told.told--bad', h('b', 'The repair is worn out or gone'), h('p.small', 'The engineer went back to look, so the clock counts from the last crash again.')));
    if (state === 'returned') rows.push(h('div.told.told--bad', h('b', 'The engineer sent it back'), h('p.small', 'Look at the place again and send new proof.')));
    if (finding.kind === 'rider') rows.push(h('div.told', h('b', 'You wrote “rider’s fault”'), h('p.small', 'The clock keeps running, but you can still repair the road.')));
    rows.push(h('h3', 'What did you repair?'), h('div.pick', Object.entries(WORKS).map(([k, t]) => h('label', h('input', { type: 'checkbox', value: k, checked: d.works.has(k), onchange: (e) => { e.target.checked ? d.works.add(k) : d.works.delete(k); drawContractor(); } }), h('span', t)))),
      h('h3', 'Photo of the finished work'), h('p.code', h('b', codeOf(c)), h('span', 'Write this code on a board and show it in the photo. It was first made after your visit, so an older photo cannot have it.')), h('div.photos', [['day', 'Demo photo, afternoon'], ['night', 'Demo photo, evening']].map(([k, t]) => h('button', { type: 'button', 'data-photo': k, 'aria-pressed': String(d.photo?.key === k), onclick: () => take(k) }, h('img', { src: at(`demo-${k}.jpg`).href, alt: '', 'data-demo': k }), h('span', t))),
        h('label.as-photo', { 'aria-pressed': String(d.photo?.key === 'own') }, d.photo?.key === 'own' ? `Your photo: ${d.photo.name}${{ whole: '. Sealed by the proof camera, nothing changed', changed: '. Warning: changed after it was sealed', broken: '. Warning: the seal is broken' }[d.photo.seal] || ''}` : 'Use a photo of your own', h('input.sr#own-photo', { type: 'file', accept: 'image/jpeg', onchange: (e) => e.target.files[0] && take('own', e.target.files[0]) }))),
      h('div.go', h('button.btn.btn--main#fixed', { type: 'button', disabled: !d.photo, onclick: claim }, 'Fixed')));
  }
  fill(box, rows); const code = codeOf(c); if (code) for (const i of box.querySelectorAll('img[data-demo]')) demoPhoto(i.dataset.demo, code).then((u) => { i.src = u; });
}
const lookList = (c, es) => h('ul.looks', c.looks.map((l) => { const done = es.find((e) => e.kind === 'held' && e.data.months === l.months); return h('li', { 'data-due': String(!done && st.today >= l.due) }, h('b', `${l.months} months`), h('span', done ? `Still working on ${dateShort(done.date)}` : `Look again on ${dateShort(l.due)}`)); }));
/** A wall, a black frame or a white sheet: almost no difference anywhere in the picture. */
async function isFlat(file) {
  try { const b = await createImageBitmap(file), c = h('canvas', { width: 48, height: 48 }), g = c.getContext('2d'); g.drawImage(b, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); const m = v.reduce((a, x) => a + x, 0) / v.length; return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length) < 3; } catch { return true; }
}
async function take(key, file) {
  const bytes = file ? await file.arrayBuffer() : await (await fetch(at(`demo-${key}.jpg`))).arrayBuffer(), info = readPhoto(bytes);
  // The two demo photos were "taken" on 14 August 2015. On any other day of the replay they are given that day, same time.
  if (key !== 'own' && isoDay(info.taken) !== isoDay(st.today)) info.taken = st.today - (st.today % DAY) + (info.taken % DAY);
  st.draft.photo = { key, name: file?.name, src: file ? await asData(file) : await demoPhoto(key, codeOf(current)), print: await fingerprint(bytes), flat: file ? await isFlat(file) : false, ...info, seal: file ? (await checkSeal(new Uint8Array(bytes))).state : null }; drawContractor();
}
/** What the photo reader saw, for the person who has to decide. Filled in when it answers; it never holds anybody up. */
function readerBox(src, e, c) {
  const box = h('div.reader', { 'data-state': 'busy', 'aria-live': 'polite' }, h('b', 'The photo reader is looking…'));
  Promise.resolve(src).then(look).then((r) => {
    if (r.error) { box.dataset.state = 'none'; fill(box, h('b', 'The photo reader is not available here'), h('p.small', 'Read the board yourself.')); return; }
    const b = boardSays(r.words, e.code), dark = e.taken != null && darkAt(e.taken, road().road), s = skySays(r.sky, dark), stone = placeOf(c).replace('.', ''), line = (good, t) => h('li', { 'data-ok': String(good) }, good ? tick() : icon(['M12 4v10', 'M12 19v.5']), h('span', t));
    box.dataset.state = b.state;
    fill(box, h('b', 'What the photo reader saw'), h('ul', line(b.state === 'read', { read: `The board says ${e.code}, the right code.`, close: `The board seems to say ${b.said}. The code is ${e.code}, so look closely.`, other: `The board says ${b.said}, but the code is ${e.code}.`, none: 'It could not find the code. Read the board yourself.' }[b.state]),
      r.words.some((x) => x.text.replace(/O/g, '0').includes(stone)) ? line(true, `The stone says ${placeOf(c)}.`) : null, e.taken == null ? null : line(s === 'fits', { fits: `The sky fits a photo taken at ${says.taken(e.taken)}.`, bright: `The sky is bright, but the photo says ${says.taken(e.taken)}, after dark.`, dark: `The sky is dark, but the photo says ${says.taken(e.taken)}, in daylight.` }[s])),
      h('p.small', `AI on this device, ${(r.ms / 1000).toFixed(1)} seconds. It can be wrong, so it only tells you what it saw. You decide.`));
  });
  return box;
}
async function claim() {
  if (['changed', 'broken'].includes(st.draft.photo?.seal)) { say('This photo was changed after the proof camera sealed it. Send the original.'); return; }
  const c = current, d = st.draft, p = d.photo, seen = used(log()), works = [...d.works], found = mine(c).filter((e) => ['finding', 'rider'].includes(e.kind) && e.date >= c.crashes.at(-1).date).at(-1);
  const out = check({ km: c.at.km, work: works, photo: p }, c, { today: st.today, seen, site: found?.data.site || null, found: found?.date });
  const done = p.taken == null ? st.today : Math.min(st.today, p.taken - (p.taken % DAY)); // the day on the photo: the work was standing by then
  if (p.key === 'own') { pics[p.print] = p.src; keepPics(); }
  if (!(await write('Contractor', out.pass ? 'claimed' : 'refused', c, { works, done, print: p.print, taken: p.taken, lat: p.lat, lon: p.lon, flat: !!p.flat, demo: p.key !== 'own' ? p.key : null, code: codeOf(c), unplaced: out.checks.some((x) => x.ok === null), why: out.checks.filter((x) => x.ok === false).map((x) => x.text) }))) return;
  verdict(out, p); draw();
}
const ORDER = ['blank', 'dark', 'time', 'place', 'position', 'reused', 'work', 'photo'];
function verdict(out, p) {
  const box = $('#verdict'), bad = out.checks.filter((x) => x.ok === false).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  box.dataset.pass = String(out.pass);
  fill(box, h('figure', h('img', { src: p.src, alt: 'The photo sent as proof' }), h('figcaption', p.taken == null ? 'No time' : says.taken(p.taken), h('small', p.taken == null ? 'in this photo' : `${dateShort(p.taken)}, from the photo itself`))),
    h('div.say', h('h2#verdict-h', out.pass ? 'Sent to the engineer' : 'Not accepted'), h('p.lead', out.pass ? 'The tool found nothing wrong with this proof. Now the engineer looks at the picture and decides.' : bad[0].text),
      h('ul.checks', out.checks.filter((x) => x !== bad[0]).map((x) => h('li', { 'data-ok': String(x.ok), 'data-check': x.id }, x.ok === null ? icon('M5 12h14') : x.ok ? tick() : cross(), h('span', x.text)))),
      h('div.go', h('button.btn.btn--main#verdict-close', { type: 'button', onclick: () => box.close() }, out.pass ? 'Go to the engineer' : 'Send better proof'))));
  box.showModal();
}

function drawEngineer() {
  const c = current, box = $('#engineer'), top = head('eng-h', 'Government engineer', 'engineer');
  if (!c) { fill(box, top, h('p', { style: 'margin-top:14px' }, 'No case here.')); return; }
  const es = mine(c), last = c.crashes.at(-1).date, claims = es.filter((e) => e.kind === 'claimed' && e.date >= last).at(-1), done = claims && es.some((e) => e.n > claims.n && ['accepted', 'returned'].includes(e.kind)), refused = es.filter((e) => e.kind === 'refused' && e.date >= last), rider = es.filter((e) => e.kind === 'rider').at(-1);
  const rows = [top];
  const look = c.looks.find((l) => !es.some((e) => e.kind === 'held' && e.data.months === l.months)), acc = es.filter((e) => e.kind === 'accepted').at(-1);
  if (claims && !done) {
    const pic = h('img.proof', { src: pics[claims.data.print] || '', alt: 'Photo sent as proof', hidden: !claims.data.demo && !pics[claims.data.print] }); if (claims.data.demo) demoPhoto(claims.data.demo, claims.data.code).then((u) => { pic.src = u; });
    const yes = h('button.btn.btn--main#accept', { type: 'button', disabled: true, onclick: () => decide('accepted', claims) }, 'Accept'), ticks = [['code', 'The board says '], ...claims.data.works.map((k) => [`work-${k}`, `I have seen it myself: ${WORKS[k].toLowerCase()}`]), ...(claims.data.unplaced ? [['place', `I am sure this is km ${placeOf(c)}. The tool could not check`]] : [])].map(([id, t], i) => h('label', h('input', { type: 'checkbox', 'data-tick': id, onchange: () => { yes.disabled = [...box.querySelectorAll('[data-tick]')].some((x) => !x.checked); } }), h('span', t, i ? null : h('b', claims.data.code))));
    rows.push(h('h3', 'A repair to check'), pic, pic.hidden ? null : readerBox(claims.data.demo ? demoPhoto(claims.data.demo, claims.data.code) : pics[claims.data.print], claims.data, c), h('p', { style: 'margin-top:8px' }, `${claims.data.works.map((k) => WORKS[k]).join(' and ')}. Photo taken at ${says.taken(claims.data.taken)} on ${dateShort(claims.data.taken)}.`), claims.data.lat != null && !claims.data.demo ? h('p.small', 'The contractor chose the spot for the first visit. ', h('a', { href: `https://www.openstreetmap.org/?mlat=${claims.data.lat}&mlon=${claims.data.lon}#map=16/${claims.data.lat}/${claims.data.lon}`, target: '_blank', rel: 'noopener' }, 'See on a map where the photo was taken')) : null, ((x) => x.length ? h('p.small.extra', `They also ticked work that no crash here asked for: ${x.map((k) => WORKS[k].toLowerCase()).join(', ')}. Ask to see ${x.length === 1 ? 'it' : 'each one'}.`) : null)(uncalled(claims.data.works, c.crashes)), h('div.pick', ticks), h('div.go', yes, h('button.btn#return', { type: 'button', onclick: () => decide('returned', claims) }, 'Send back')));
  } else if (c.work && look && st.today >= look.due) rows.push(h('h3', `Go back and look: ${look.months} months on`), h('p', 'Is the repair still there and still working?'), h('div.go', h('button.btn.btn--main#held', { type: 'button', onclick: () => decide('held', acc, { months: look.months }) }, 'Still working'), h('button.btn#worn', { type: 'button', onclick: () => decide('worn', acc, { months: look.months }) }, 'Worn out or gone')));
  else if (c.work) rows.push(h('div.told', h('b', 'You accepted the work'), h('p.small', 'If someone is badly hurt here within the year, this case opens again by itself.')), lookList(c, es), look && look.due <= road().end ? h('div.go', h('button.btn#to-look', { type: 'button', onclick: () => go({ today: look.due }) }, `Go to the ${look.months}-month check`)) : null);
  else if (rider) rows.push(h('div.told.told--bad', h('b', `${date(rider.date)}: the contractor wrote “rider’s fault”.`), h('p.small', rider.date < last ? `Someone was hurt here again ${plural(Math.round((last - rider.date) / DAY), 'day')} later.` : 'No repair has been sent, and the clock is running.')));
  else rows.push(h('div.told', h('b', refused.length ? `${plural(refused.length, 'try', 'tries')} stopped before reaching you` : 'Nothing to decide yet'), h('p.small', refused.length ? refused.at(-1).data.why[0] : 'You decide for the government. A repair reaches you only when its proof fits how people were hurt.')));
  rows.push(h('h3', 'How people were hurt here'), h('ul.hurt', [...c.crashes].reverse().map((r) => h('li', isDark(r) ? moon() : sun(), h('span', `${cap(who(r))}, ${HARM[r.severity]}`, h('small', `${date(r.date)}${r.hour != null ? `, about ${says.clock(r.hour)}` : ''}${how(r) ? `, ${how(r)}` : ''}${r.id != null ? `, record ${r.id}` : ''}`))))));
  for (const r of c.doubts) rows.push(h('p.small.doubt', { style: 'margin-top:6px' }, `Record ${r.id} on ${dateShort(r.date)} has the same hour and place as one a day apart. It may be the same crash typed twice, so we do not count it.`));
  fill(box, rows);
}
async function decide(kind, e, more = {}) { if (await write('Engineer', kind, current, { ...(kind === 'worn' ? { km: e.data.km } : {}), works: e.data.works, done: e.data.done, print: e.data.print, ...more })) draw(); }

const LINE = { finding: 'Contractor: something is wrong with the road', rider: 'Contractor: rider’s fault', refused: 'Proof not accepted', claimed: 'Proof sent to the engineer', accepted: 'Engineer accepted the repair', returned: 'Engineer sent it back', held: 'Engineer looked again: still working', worn: 'Engineer looked again: worn out or gone' };
function drawFile() {
  const c = current; $('#today').textContent = date(st.today); $('#date').value = isoDay(st.today); $('#date').min = isoDay(road().start); $('#date').max = isoDay(road().end);
  const rows = c ? [...c.crashes.map((r) => ({ t: r.date, k: 'crash', a: r.deaths ? 'Someone killed' : 'Someone badly hurt', b: `${cap(who(r))}, from the police list`, o: 0 })), ...mine(c).map((e) => ({ t: e.date, k: e.kind, a: LINE[e.kind], b: e.kind === 'refused' ? e.data.why[0] : e.data.works?.length ? e.data.works.map((k) => WORKS[k]).join(', ') : `Entry ${e.n}`, o: e.n }))].sort((p, q) => p.t - q.t || p.o - q.o) : [];
  fill($('#log'), rows.map((r) => h('li', { 'data-kind': r.k }, h('time', dateShort(r.t)), h('b', { style: 'display:block;font-weight:640' }, r.a), h('span', r.b)))); $('#log').scrollLeft = 1e6;
  $('#next').disabled = !after(); $('#prev').disabled = !before(); $('#clear').disabled = !log().length; $('#save').disabled = !log().length; chain();
}
async function chain() { const L = st.logs[st.road], bad = L ? await broken(L.log, L.last) : null; if (!sayT) $('#chain').textContent = !L?.log.length ? 'The case file keeps everything both sides write, in order. Nothing is written yet.' : bad ? `Entry ${bad} was changed after it was written.` : `${plural(L.log.length, 'entry', 'entries')}, and no changes found.`; $('#chain').dataset.ok = String(!bad); }
const here = () => road().list.filter((r) => opens(r) && Math.abs(r.km - (current?.at.km ?? st.km ?? -1)) <= st.reach / 1000 + 0.0001);
const after = () => here().find((r) => r.date > st.today), before = () => here().filter((r) => r.date < st.today - DAY).at(-1);

function go({ road: k, km, today } = {}) {
  if (k && roads[k]) { st.road = k; st.draft = null; }
  if (today != null) st.today = Math.min(road().end, Math.max(road().start, today)); else if (today === null) st.today = road().end;
  if (km !== undefined) st.km = km;
  if (st.km == null) { const c = order(clocks(road(), st.today, accepted(shown()), st.reach).filter((x) => x.open))[0]; st.km = c ? c.at.km : null; }
  draw();
}

// ---- a list of your own, and a second list to hold against it
async function readList(file, limits) {
  const table = parseCsv(typeof file === 'string' ? file : await file.text()); if (!table.rows.length) throw Error('There are no rows in that file. It should be a CSV (a simple table file) with one crash on each line.');
  const out = toRecords(table, guessColumns(table.columns), limits || 'Your road'); if (!out.records.some((r) => Number.isFinite(r.km))) throw Error('No crash in that file has a kilometre we could read.'); return out;
}
function setRoad(k, name, list, km) { const [r] = index(list, 250); r.km = km || [Math.min(...r.list.map((x) => x.km)), Math.max(...r.list.map((x) => x.km))]; r.start = r.list[0].date; r.end = r.list.at(-1).date; roads[k] = r; }
function lists(mode) {
  const box = $('#lists'), out = h('div', { 'aria-live': 'polite' });
  const own = async (job) => { try { const r = await job(); const by = new Map(); for (const x of r.records) if (Number.isFinite(x.km)) by.set(x.road, [...(by.get(x.road) || []), x]); const [name, l] = [...by].sort((p, q) => q[1].length - p[1].length)[0]; setRoad('own', name, l); go({ road: 'own', km: null, today: null }); const refused = Object.values(r.refused).reduce((a, b) => a + b, 0); fill(out, h('p.big#own-n', num(l.length)), h('p', `crashes read on ${name}. ${plural(refused, 'row')} could not be used, ${plural(r.repeats, 'repeat')} left out. ${plural(all.filter((c) => c.open).length, 'clock')} running on the last day.`)); } catch (e) { fill(out, h('p.oops', e.message)); } };
  const two = async (job) => { try { const l = (await job()).records.filter((r) => Number.isFinite(r.km)), a = new Date(Math.min(...l.map((r) => r.date))), z = new Date(Math.max(...l.map((r) => r.date))), lo = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1), hi = Math.max(+z, Math.min(st.today, Date.UTC(z.getUTCFullYear(), z.getUTCMonth() + 1, 0))), // whole months, or the newest crash could be left off unseen
     police = road().list.filter((r) => r.date >= lo && r.date <= hi), gone = missing(police, l), bad = gone.filter(opens); fill(out, h('p.big#gone-n', { 'data-missing': gone.length, 'data-serious': bad.length }, num(gone.length)), h('p', `crashes are on the police list but not on the contractor’s, out of ${num(police.length)} between ${dateShort(lo)} and ${dateShort(hi)}.${bad.length ? ` In ${bad.length} of them someone on foot or two wheels was killed or badly hurt:` : ''}`), h('ul', bad.map((r) => h('li', `km ${kmSign(r.km)}, ${date(r.date)}: ${who(r)}, ${HARM[r.severity]}`)))); } catch (e) { fill(out, h('p.oops', e.message)); } };
  const get = (p) => async () => readList(await (await fetch(at(p))).text(), road().road), pick = (fn) => h('label.btn.btn--main', 'Choose a CSV', h('input.sr', { type: 'file', accept: '.csv,.txt', onchange: (e) => e.target.files[0] && fn(() => readList(e.target.files[0], mode === 'own' ? undefined : road().road)) }));
  fill(box, h('h2#lists-h', mode === 'own' ? 'Use your own crash list' : 'Did they leave any out?'), h('p', { style: 'margin-top:8px' }, mode === 'own' ? 'Bring the police crash list for your road as a CSV, a simple table you can save from Excel. It needs the road, kilometre, date, time, how badly people were hurt and who was in the crash. It is read on this computer and sent nowhere.' : 'A contractor could leave a crash off its own list. Open that list here and we check it against the police list, crash by crash.'),
    h('div.go', pick(mode === 'own' ? own : two), h('button.btn#lists-try', { type: 'button', onclick: () => (mode === 'own' ? own(get('../../data/sample-register.csv')) : (async () => { if (st.road !== 'nh2') go({ road: 'nh2', km: 497.75, today: Date.UTC(2015, 7, 14) }); await two(get('../../data/demo-contractor-list.csv')); })()) }, mode === 'own' ? 'Try the sample' : 'Try a made-up contractor’s list'), h('button.btn#lists-close', { type: 'button', onclick: () => box.close() }, 'Close')), out);
  box.showModal();
}

// ---- the walk through, eight steps on one real place
const D = (y, m, d) => Date.UTC(y, m - 1, d), wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
const fresh = async () => { delete st.logs.nh2; keep(); st.draft = null; };
const press = async (q, ms = 420) => { await wait(ms); const e = document.querySelector(q); e?.focus({ preventScroll: false }); e?.click(); await wait(60); };
const STEPS = [
  ['A rider is badly hurt at kilometre 497.75, so the police list starts a one-year clock there. Nobody can stop it by hand.', async () => { await fresh(); go({ road: 'nh2', km: 497.75, today: D(2015, 4, 19) }); }],
  ['Ninety-one days later another rider is killed here, at about nine at night. The clock starts again, and this place goes to the top of the list.', async () => go({ today: D(2015, 7, 19) })],
  ['The contractor, the company that looks after this road, goes there and says what was wrong.', async () => { go({ today: D(2015, 7, 24) }); await press('#contractor input[value=road]'); await press('[data-site=demo]', 250); await press('#put-finding'); }],
  ['Three weeks later they say it is fixed and send a photo.', async () => { go({ today: D(2015, 8, 14) }); await press('#contractor input[value=light]'); await press('#contractor input[value=surface]', 250); await press('#contractor input[value=speed]', 250); await press('[data-photo=day]'); for (let i = 0; i < 60 && !document.querySelector('[data-photo=day][aria-pressed=true]'); i++) await wait(100); await wait(300); await press('#fixed', 600); }],
  ['So they go back after dark and take another one.', async () => { $('#verdict').close(); await press('[data-photo=night]'); for (let i = 0; i < 60 && !document.querySelector('[data-photo=night][aria-pressed=true]'); i++) await wait(100); await wait(300); await press('#fixed', 700); }],
  ['The engineer reads the code on the board, which an old photo could not have, and says yes. Now a full year has to pass with nobody badly hurt.', async () => { $('#verdict').close(); go({ today: D(2015, 8, 17) }); for (let i = 0; i < 150 && document.querySelector('.reader[data-state=busy]'); i++) await wait(100); await press('[data-tick=code]', 1400); for (const k of ['light', 'surface', 'speed']) await press(`[data-tick=work-${k}]`, 300); await press('#accept', 500); }],
  ['Now see it go the other way. At the same place, the contractor writes “rider’s fault” and repairs nothing.', async () => { await fresh(); go({ road: 'nh2', km: 497.75, today: D(2015, 7, 24) }); await press('#contractor input[value=rider]', 700); await press('#put-finding', 700); }],
  ['Then someone walking is killed here, the next crash on the list. Both sides can see what was written, and when.', async () => go({ today: D(2016, 3, 13) })],
];
let busy = false;
async function guide(n) {
  if (busy) return; if (n >= STEPS.length || n < 0) { st.guide = -1; document.body.append($('#guide')); $('#guide').hidden = true; $('#verdict').open && $('#verdict').close(); return; }
  busy = true; st.guide = n; const g = $('#guide'); document.body.append(g); g.hidden = false; g.dataset.step = n + 1; $('#guide-n').textContent = `${n + 1} of ${STEPS.length}`; $('#guide-say').textContent = STEPS[n][0]; $('#guide-go').textContent = n === STEPS.length - 1 ? 'Finish' : 'Next'; $('#guide-go').disabled = true;
  await STEPS[n][1](); if ($('#verdict').open) $('#verdict .say').append(g); $('#guide-go').disabled = false; $('#guide-go').focus({ preventScroll: true }); busy = false; document.body.dataset.guide = n + 1;
}
$('#demo').onclick = () => { if ($('#lists').open) $('#lists').close(); guide(0); }; $('#guide-go').onclick = () => guide(st.guide + 1); $('#guide-x').onclick = () => { busy = false; guide(-1); };
$('#verdict').addEventListener('close', () => { if (!$('#guide').hidden && !busy) document.body.append($('#guide')); });
$('#next').onclick = () => { const r = after(); if (r) go({ today: r.date }); }; $('#prev').onclick = () => { const r = before(); if (r) go({ today: r.date }); };
$('#date').onchange = (e) => { const t = parseDay(e.target.value); if (Number.isFinite(t)) go({ today: t }); };
$('#own').onclick = () => lists('own'); $('#compare').onclick = () => lists('compare');
$('#clear').onclick = () => { wrote.clear(); localStorage.removeItem('amber-clock-role-1'); delete st.logs[st.road]; keep(); st.draft = null; draw(); };
$('#save').onclick = () => { const L = st.logs[st.road], prints = new Set(L.log.map((e) => e.data.print)), photos = Object.fromEntries(Object.entries(pics).filter(([k]) => prints.has(k))); h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ road: road().road, reach: st.reach, ...L, photos })], { type: 'application/json' })), download: 'amber-spot-case-file.json' }).click(); };
$('#open').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  try {
    const L = JSON.parse(await f.text()), k = Object.keys(roads).find((x) => roads[x].road === L.road); if (!k) { say(`That file is for ${L.road}. Open that road first.`); return; }
    const first = !st.logs[k]?.log.length, r = await receive(st.logs[k]?.log || [], L.log, L.last);
    if (!r.ok) { say({ altered: `File not accepted: entry ${r.at} was changed after it was written.`, different: `File not accepted: entry ${r.at} is not the same as the one here.`, older: 'That file is older than the one here.' }[r.why]); return; }
    const lie = recheck(L.log, roads[k], L.reach === 500 ? 500 : 250); if (lie) { say(`File not accepted: entry ${lie} says the proof passed, but when we checked it again it did not.`); return; }
    const known = new Set((st.logs[k]?.log || []).map((x) => x.print)); if ((as === 'engineer' || wrote.has('Engineer')) && L.log.some((x) => x.by === 'Engineer' && !known.has(x.print))) { say('File not accepted: it has an engineer’s decision that was not made here.'); return; }
    for (const [print, url] of Object.entries(L.photos || {})) { if (!/^data:image\/jpeg;base64,/.test(url) || (await fingerprint(Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0)))) !== print) { say('File not accepted: a photo was swapped after it was sent.'); return; } }
    for (const e of L.log) { const u = L.photos?.[e.data.print]; if (e.kind === 'claimed' && !e.data.demo) { const p = u && readPhoto(Uint8Array.from(atob(u.split(',')[1]), (x) => x.charCodeAt(0)).buffer); if (!p || p.taken !== e.data.taken || (p.lat ?? null) !== (e.data.lat ?? null)) { say(`File not accepted: the photo for entry ${e.n} is missing, or its time and place are not what the entry says.`); return; } } }
    Object.assign(pics, L.photos || {}); keepPics(); st.logs[k] = { log: L.log, last: L.last }; keep(); const newest = L.log.at(-1); go({ road: k, km: newest.data.km, today: newest.date }); say(first ? `Opened ${plural(r.added, 'entry', 'entries')}. This is the first copy here, so from now on any change will show.` : `Opened ${plural(r.added, 'new entry', 'new entries')}. The rest match the copy here.`);
  } catch { say('That is not a case file.'); }
};

const { records } = await (await fetch(at('../../data/nhai.json'))).json();
for (const [k, [name, km]] of Object.entries(LIMITS)) setRoad(k, name, records.filter((r) => r.road === name && r.km >= km[0] && r.km <= km[1]), km);
const read = () => { const q = new URLSearchParams(location.hash.slice(1)), t = parseDay(q.get('date')); st.reach = q.get('reach') === '500' ? 500 : 250; go({ road: q.get('road') || 'nh2', km: q.get('km') ? +q.get('km') : q.get('road') === 'nh9' ? null : 497.75, today: Number.isFinite(t) ? t : q.get('road') === 'nh9' ? null : D(2015, 7, 24) }); };
addEventListener('hashchange', read); read();
// ---- the shared office, when this page comes from the server and not from a plain website
if (desk.here) {
  const b = $('#office'), pull = async (k, first) => { if (!roads[k] || k === 'own') return; const L = await desk.read(k); Object.assign(pics, L.photos || {}); if (L.log.length) st.logs[k] = { log: L.log, last: L.last }; else delete st.logs[k]; keep(); keepPics(); draw(); if (!first) say('The other side just wrote something. This is the newest case file.'); };
  const inside = async () => { document.body.dataset.as = desk.role.toLowerCase(); b.textContent = `Sign out (${desk.role.toLowerCase()})`; for (const x of ['#clear', '#demo', '.as-btn']) if ($(x)) $(x).hidden = true; for (const k of ['nh2', 'nh9']) await pull(k, true); desk.listen(({ road: k, entries }) => { if ((st.logs[k]?.log.length || 0) !== entries) pull(k); }); };
  b.hidden = false; b.onclick = () => { if (desk.role) { desk.out(); location.reload(); } else $('#sign').showModal(); };
  $('#sign form').onsubmit = async (e) => { e.preventDefault(); const why = await desk.enter($('#key').value.trim()); $('#sign-why').textContent = why || ''; if (!why) { $('#sign').close(); await inside(); } };
  if (await desk.back()) await inside();
} if (/demo/.test(location.search) && !desk.role) guide(0);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // the clock still opens with no signal
