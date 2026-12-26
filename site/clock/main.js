// The clock page. Crash records open the clocks; the contractor and the engineer write in the case file; proof.js decides
// whether a claim may reach the engineer at all. Entries live in this browser and are shared between its open tabs.
import { clocks, isDark, opens, order } from '../../engine/clock.js';
import { WORKS, answersTo, check, codeFor, fingerprint, readPhoto, says, uncalled } from '../../engine/proof.js';
import { accepted, append, broken, missing, receive, recheck, used } from '../../engine/file.js';
import { index } from '../../engine/records.js';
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
  const now = log(); if (now.length && now.at(-1).date > st.today) { say('The case file already has a later entry. Move the day forward, or start again.'); return false; }
  const next = await append(now, { place: placeOf(c), by, kind, date: st.today, data: { km: c.at.km, ...data } });
  st.logs[st.road] = { log: next, last: next.at(-1).print }; keep(); wrote.add(by); try { localStorage.setItem('amber-clock-role-1', JSON.stringify([...wrote])); } catch { /* same */ } return true;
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
let sayT; const say = (t) => { $('#chain').textContent = t; clearTimeout(sayT); sayT = setTimeout(chain, 6000); };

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
  fill($('#reach'), 'Same place:', [250, 500].map((m) => h('button', { type: 'button', 'data-reach': m, 'aria-pressed': String(m === st.reach), title: m === 500 ? 'The distance in the 2026 model contract' : 'Close enough for one repair to matter', onclick: () => { st.reach = m; st.draft = null; draw(); } }, `${m} m`)));
  $('#queue-n').textContent = open.length ? `${plural(open.length, 'clock')} running on ${roadName(r.road).short}` : 'No clock is running on this day.';
  fill($('#queue'), open.slice(0, 60).map((c) => h('li', h('button', { type: 'button', 'data-km': c.at.km, 'aria-current': String(c === current), onclick: () => go({ km: c.at.km }) }, h('span.lamp', { 'data-light': c.light, title: { steady: 'Steady light: very unlikely to be luck', flashing: 'Flashing light: could be luck, go and look', none: 'No light yet' }[c.light] }), h('span', h('b', kmSign(c.at.km)), h('small', plural(c.strikes, 'serious crash', 'serious crashes'), c.deaths ? `, ${c.deaths} killed` : '')), h('em', c.left)))));
  document.body.classList.toggle('is-night', !!current?.crashes.some(isDark));
  drawPlace(); drawContractor(); drawEngineer(); drawFile();
  const q = new URLSearchParams({ road: st.road, date: isoDay(st.today), ...(st.reach === 500 ? { reach: '500' } : {}), ...(st.km != null ? { km: String(st.km) } : {}) }); history.replaceState(null, '', `${location.search}#${q}`);
  document.body.dataset.ready = 'true';
}
function drawPlace() {
  const c = current, box = $('#place');
  if (!c) { box.dataset.light = 'none'; fill(box, h('p.cap', roadName(road().road).short), h('p.km', st.km == null ? '' : kmSign(st.km)), h('p.why', st.km == null ? 'Pick a place from the list.' : 'Nobody on foot or two wheels has been killed or badly hurt here up to this day, so no clock is running.')); return; }
  box.dataset.light = c.light; box.dataset.strikes = c.strikes; box.dataset.left = c.open ? c.left : 0;
  const last = c.crashes.at(-1), key = `${c.id}|${c.strikes}`, hit = struck !== null && struck !== key && c.strikes > 1 && struck.startsWith(c.id); struck = key;
  const work = c.work, before = mine(c).filter((e) => e.kind === 'accepted' && e.data.done < last.date).at(-1);
  fill(box, h('p.cap', roadName(road().road).short, h('small', { steady: 'steady light', flashing: 'flashing light', none: '' }[c.light])), h('p.km', h('small', 'कि.मी.'), kmSign(c.at.km)),
    h(`div.ring${hit ? '.is-hit' : ''}`, { role: 'img', 'aria-label': c.open ? `${c.left} days left` : 'The clock has run out' }, ring(c.open ? c.left : 0), h('p', c.open ? [h('b', c.left), c.left === 1 ? 'day left' : 'days left'] : [h('b', '0'), 'a year without one'])),
    h('div.strikes', { role: 'img', 'aria-label': plural(c.strikes, 'serious crash', 'serious crashes') }, tally(c.strikes)),
    h('p.why', !c.open ? 'A year passed here with nobody on foot or two wheels badly hurt.' : work ? `Work accepted. Now it has to hold for a year from ${date(work.done)}.` : before ? `Work was accepted here in ${date(before.data.done)}, and then someone was hurt again. The clock is back to a full year.` : c.strikes === 1 ? `Someone was ${last.deaths ? 'killed' : 'badly hurt'} here on ${date(last.date)}. The clock started that day.` : `Hurt again on ${date(last.date)}, ${plural(Math.round((last.date - c.crashes.at(-2).date) / DAY), 'day')} after the one before. The clock started again.`));
}
const head = (id, title, key) => h('header', h(`h2#${id}`, title), as ? h('a', { href: `clock.html${location.hash}` }, 'Both sides') : h('a', { href: `clock.html?as=${key}${location.hash}`, target: '_blank', rel: 'noopener' }, 'Open on its own'));

function drawContractor() {
  const c = current, box = $('#contractor'), top = head('con-h', 'Contractor', 'contractor');
  if (!c || !c.open) { fill(box, top, h('p', { style: 'margin-top:14px' }, 'Nothing to answer for here today.')); return; }
  const es = mine(c), since = es.filter((e) => e.date >= c.crashes.at(-1).date), finding = since.filter((e) => e.kind === 'finding' || e.kind === 'rider').at(-1), state = since.filter((e) => ['claimed', 'returned', 'accepted', 'held', 'worn'].includes(e.kind)).at(-1)?.kind;
  if (!st.draft || st.draft.id !== c.id || st.draft.strikes !== c.strikes) st.draft = { id: c.id, strikes: c.strikes, works: new Set(), photo: null, found: null, site: null };
  const d = st.draft, need = [...new Set(c.crashes.flatMap(answersTo))];
  const old = es.find((e) => e.kind === 'rider' && e.date < c.crashes.at(-1).date);
  const rows = [top];
  if (old) rows.push(h('div.told.told--bad', h('b', `${date(old.date)}: you wrote “rider’s fault”.`), h('p.small', `${plural(Math.round((c.crashes.at(-1).date - old.date) / DAY), 'day')} later someone was hurt here again.`)));
  if (!finding) {
    rows.push(h('p.small.due', `If the 2026 model contract applied here, this finding would be due in 15 days, by ${date(c.crashes.at(-1).date + 15 * DAY)}.`), h('h3', 'What did you find on site?'), h('div.pick', { role: 'radiogroup', 'aria-label': 'Finding' }, [['road', 'Something is wrong with the road', need.length ? `Look for: ${need.map((k) => ({ crossing: 'no safe place to cross', light: 'no light after dark', surface: 'a loose or broken surface', speed: 'fast approach', conflict: 'a gap people turn through', audit: 'what a safety audit finds, because the record does not say why' })[k]).join(', ')}` : 'Ask for a safety audit'], ['rider', 'Rider’s or walker’s fault', 'Allowed. It stays on file.']].map(([v, t, sub]) => h('label', h('input', { type: 'radio', name: 'found', value: v, checked: d.found === v, onchange: () => { d.found = v; drawContractor(); } }), h('span', t, h('small', sub))))),
      h('h3', 'Where were you standing?'), h('div.photos.site', h('button', { type: 'button', 'data-site': 'demo', 'aria-pressed': String(d.site?.demo === true), onclick: () => { d.site = { lat: 23.6, lon: 87.2, demo: true }; drawContractor(); } }, h('span', 'Demo position')), h('label.as-photo', { 'aria-pressed': String(!!d.site && !d.site.demo) }, d.site?.none ? 'That photo has no position' : d.site && !d.site.demo ? 'Position kept' : 'Photo from your visit', h('input.sr#site-photo', { type: 'file', accept: 'image/jpeg', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const p = readPhoto(await f.arrayBuffer()); d.site = p.lat == null ? { none: true } : { lat: p.lat, lon: p.lon }; drawContractor(); } }))), h('p.small', 'The proof photo has to come from the same spot.'),
      h('div.go', h('button.btn.btn--main#put-finding', { type: 'button', disabled: !d.found, onclick: async () => { if (await write('Contractor', d.found === 'rider' ? 'rider' : 'finding', c, { need, salt: [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join(''), site: d.site?.lat != null ? { lat: d.site.lat, lon: d.site.lon } : null })) draw(); } }, 'Write it in the file')));
  } else if (state === 'claimed') rows.push(h('div.told', h('b', 'Waiting for the engineer'), h('p.small', 'Nothing ruled your proof out. The engineer looks at the picture and decides.')));
  else if (state === 'accepted' || state === 'held') rows.push(h('div.told', h('b', 'Accepted by the engineer'), h('p.small', `The place now has to go a year without a serious crash. ${c.left} days left.`)), lookList(c, es));
  else {
    if (state === 'worn') rows.push(h('div.told.told--bad', h('b', 'The repair is worn out or gone'), h('p.small', 'The engineer went back and looked. The clock is running from the last crash again.')));
    if (state === 'returned') rows.push(h('div.told.told--bad', h('b', 'The engineer sent it back'), h('p.small', 'Look at the place again and send new proof.')));
    if (finding.kind === 'rider') rows.push(h('div.told', h('b', 'You wrote “rider’s fault”'), h('p.small', 'The clock keeps running. You can still repair the road.')));
    rows.push(h('h3', 'What did you repair?'), h('div.pick', Object.entries(WORKS).map(([k, t]) => h('label', h('input', { type: 'checkbox', value: k, checked: d.works.has(k), onchange: (e) => { e.target.checked ? d.works.add(k) : d.works.delete(k); drawContractor(); } }), h('span', t)))),
      h('h3', 'Photo of the finished work'), h('p.code', h('b', codeOf(c)), h('span', 'Write this code on a board and put it in the photo. It did not exist before the site visit, so an old photo cannot have it.')), h('div.photos', [['day', 'Demo photo, afternoon'], ['night', 'Demo photo, evening']].map(([k, t]) => h('button', { type: 'button', 'data-photo': k, 'aria-pressed': String(d.photo?.key === k), onclick: () => take(k) }, h('img', { src: at(`demo-${k}.jpg`).href, alt: '', 'data-demo': k }), h('span', t))),
        h('label.as-photo', { 'aria-pressed': String(d.photo?.key === 'own') }, d.photo?.key === 'own' ? `Your photo: ${d.photo.name}` : 'Use a photo of your own', h('input.sr#own-photo', { type: 'file', accept: 'image/jpeg', onchange: (e) => e.target.files[0] && take('own', e.target.files[0]) }))),
      h('div.go', h('button.btn.btn--main#fixed', { type: 'button', disabled: !d.photo, onclick: claim }, 'Fixed')));
  }
  fill(box, rows); const code = codeOf(c); if (code) for (const i of box.querySelectorAll('img[data-demo]')) demoPhoto(i.dataset.demo, code).then((u) => { i.src = u; });
}
const lookList = (c, es) => h('ul.looks', c.looks.map((l) => { const done = es.find((e) => e.kind === 'held' && e.data.months === l.months); return h('li', { 'data-due': String(!done && st.today >= l.due) }, h('b', `${l.months} months`), h('span', done ? `Seen in place on ${dateShort(done.date)}` : `Look again on ${dateShort(l.due)}`)); }));
/** A wall, a black frame or a white sheet: almost no difference anywhere in the picture. */
async function isFlat(file) {
  try { const b = await createImageBitmap(file), c = h('canvas', { width: 48, height: 48 }), g = c.getContext('2d'); g.drawImage(b, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); const m = v.reduce((a, x) => a + x, 0) / v.length; return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length) < 3; } catch { return true; }
}
async function take(key, file) {
  const bytes = file ? await file.arrayBuffer() : await (await fetch(at(`demo-${key}.jpg`))).arrayBuffer(), info = readPhoto(bytes);
  // The two demo photos were "taken" on 14 August 2015. On any other day of the replay they are given that day, same time.
  if (key !== 'own' && isoDay(info.taken) !== isoDay(st.today)) info.taken = st.today - (st.today % DAY) + (info.taken % DAY);
  st.draft.photo = { key, name: file?.name, src: file ? await asData(file) : await demoPhoto(key, codeOf(current)), print: await fingerprint(bytes), flat: file ? await isFlat(file) : false, ...info }; drawContractor();
}
async function claim() {
  const c = current, d = st.draft, p = d.photo, seen = used(log()), works = [...d.works], found = mine(c).filter((e) => ['finding', 'rider'].includes(e.kind) && e.date >= c.crashes.at(-1).date).at(-1);
  const out = check({ km: c.at.km, work: works, photo: p }, c, { today: st.today, seen, site: found?.data.site || null, found: found?.date });
  const done = p.taken == null ? st.today : Math.min(st.today, p.taken - (p.taken % DAY)); // the day on the photo: the work was standing by then
  if (!(await write('Contractor', out.pass ? 'claimed' : 'refused', c, { works, done, print: p.print, taken: p.taken, lat: p.lat, lon: p.lon, flat: !!p.flat, demo: p.key !== 'own' ? p.key : null, code: codeOf(c), unplaced: out.checks.some((x) => x.ok === null), why: out.checks.filter((x) => x.ok === false).map((x) => x.text) }))) return;
  if (p.key === 'own') { pics[p.print] = p.src; keepPics(); }
  verdict(out, p); draw();
}
const ORDER = ['blank', 'dark', 'time', 'place', 'position', 'reused', 'work', 'photo'];
function verdict(out, p) {
  const box = $('#verdict'), bad = out.checks.filter((x) => x.ok === false).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  box.dataset.pass = String(out.pass);
  fill(box, h('figure', h('img', { src: p.src, alt: 'The photo sent as proof' }), h('figcaption', p.taken == null ? 'No time' : says.taken(p.taken), h('small', p.taken == null ? 'in this photo' : `${dateShort(p.taken)}, from the photo itself`))),
    h('div.say', h('h2#verdict-h', out.pass ? 'Nothing rules it out' : 'Not accepted'), h('p.lead', out.pass ? 'The time, the place and the work fit how people were hurt here. The tool does not look at the picture itself. The engineer does.' : bad[0].text),
      h('ul.checks', out.checks.filter((x) => x !== bad[0]).map((x) => h('li', { 'data-ok': String(x.ok), 'data-check': x.id }, x.ok === null ? icon('M5 12h14') : x.ok ? tick() : cross(), h('span', x.text)))),
      h('div.go', h('button.btn.btn--main#verdict-close', { type: 'button', onclick: () => box.close() }, out.pass ? 'To the engineer' : 'Send better proof'))));
  box.showModal();
}

function drawEngineer() {
  const c = current, box = $('#engineer'), top = head('eng-h', 'Authority’s engineer', 'engineer');
  if (!c) { fill(box, top, h('p', { style: 'margin-top:14px' }, 'No case here.')); return; }
  const es = mine(c), last = c.crashes.at(-1).date, claims = es.filter((e) => e.kind === 'claimed' && e.date >= last).at(-1), done = claims && es.some((e) => e.n > claims.n && ['accepted', 'returned'].includes(e.kind)), refused = es.filter((e) => e.kind === 'refused' && e.date >= last), rider = es.filter((e) => e.kind === 'rider').at(-1);
  const rows = [top];
  const look = c.looks.find((l) => !es.some((e) => e.kind === 'held' && e.data.months === l.months)), acc = es.filter((e) => e.kind === 'accepted').at(-1);
  if (claims && !done) {
    const pic = h('img.proof', { src: pics[claims.data.print] || '', alt: 'Photo sent as proof', hidden: !claims.data.demo && !pics[claims.data.print] }); if (claims.data.demo) demoPhoto(claims.data.demo, claims.data.code).then((u) => { pic.src = u; });
    const yes = h('button.btn.btn--main#accept', { type: 'button', disabled: true, onclick: () => decide('accepted', claims) }, 'Accept'), ticks = ['The board says ', 'I can see the finished work', ...(claims.data.unplaced ? [`I am sure this is km ${placeOf(c)}. The tool could not check`] : [])].map((t, i) => h('label', h('input', { type: 'checkbox', 'data-tick': ['code', 'work', 'place'][i], onchange: () => { yes.disabled = [...box.querySelectorAll('[data-tick]')].some((x) => !x.checked); } }), h('span', t, i ? null : h('b', claims.data.code))));
    rows.push(h('h3', 'A claim to decide'), pic, h('p', { style: 'margin-top:8px' }, `${claims.data.works.map((k) => WORKS[k]).join(' and ')}. Photo taken at ${says.taken(claims.data.taken)} on ${dateShort(claims.data.taken)}.`), claims.data.lat != null && !claims.data.demo ? h('p.small', 'The contractor chose the spot for the site visit. ', h('a', { href: `https://www.openstreetmap.org/?mlat=${claims.data.lat}&mlon=${claims.data.lon}#map=16/${claims.data.lat}/${claims.data.lon}`, target: '_blank', rel: 'noopener' }, 'See the camera’s position on a map')) : null, ((x) => x.length ? h('p.small.extra', `Also ticked, though no crash here called for it: ${x.map((k) => WORKS[k].toLowerCase()).join(', ')}. Ask to see ${x.length === 1 ? 'it' : 'each one'}.`) : null)(uncalled(claims.data.works, c.crashes)), h('div.pick', ticks), h('div.go', yes, h('button.btn#return', { type: 'button', onclick: () => decide('returned', claims) }, 'Send back')));
  } else if (c.work && look && st.today >= look.due) rows.push(h('h3', `Go back and look: ${look.months} months on`), h('p', 'Is the repair still there and still working?'), h('div.go', h('button.btn.btn--main#held', { type: 'button', onclick: () => decide('held', acc, { months: look.months }) }, 'Still working'), h('button.btn#worn', { type: 'button', onclick: () => decide('worn', acc, { months: look.months }) }, 'Worn out or gone')));
  else if (c.work) rows.push(h('div.told', h('b', 'You accepted the work'), h('p.small', 'If someone is badly hurt here within the year, this case opens again by itself.')), lookList(c, es), look && look.due <= road().end ? h('div.go', h('button.btn#to-look', { type: 'button', onclick: () => go({ today: look.due }) }, `Go to the ${look.months}-month look`)) : null);
  else if (rider) rows.push(h('div.told.told--bad', h('b', `${date(rider.date)}: the contractor wrote “rider’s fault”.`), h('p.small', rider.date < last ? `Someone was hurt here again ${plural(Math.round((last - rider.date) / DAY), 'day')} later.` : 'No repair is on file. The clock is running.')));
  else rows.push(h('div.told', h('b', refused.length ? `${plural(refused.length, 'claim')} stopped before reaching you` : 'Nothing to decide yet'), h('p.small', refused.length ? refused.at(-1).data.why[0] : 'A claim reaches you only when its proof matches how people were hurt.')));
  rows.push(h('h3', 'How people were hurt here'), h('ul.hurt', [...c.crashes].reverse().map((r) => h('li', isDark(r) ? moon() : sun(), h('span', `${cap(who(r))}, ${HARM[r.severity]}`, h('small', `${date(r.date)}${r.hour != null ? `, about ${says.clock(r.hour)}` : ''}${how(r) ? `, ${how(r)}` : ''}${r.id != null ? `, record ${r.id}` : ''}`))))));
  for (const r of c.doubts) rows.push(h('p.small.doubt', { style: 'margin-top:6px' }, `Record ${r.id} on ${dateShort(r.date)} has the same hour and place a day apart, so it may be one crash typed twice. It is not counted.`));
  fill(box, rows);
}
async function decide(kind, e, more = {}) { if (await write('Engineer', kind, current, { ...(kind === 'worn' ? { km: e.data.km } : {}), works: e.data.works, done: e.data.done, print: e.data.print, ...more })) draw(); }

const LINE = { finding: 'Contractor: something is wrong with the road', rider: 'Contractor: rider’s fault', refused: 'Claim refused', claimed: 'Claim reached the engineer', accepted: 'Engineer accepted the work', returned: 'Engineer sent it back', held: 'Engineer looked again: still working', worn: 'Engineer looked again: worn out or gone' };
function drawFile() {
  const c = current; $('#today').textContent = date(st.today); $('#date').value = isoDay(st.today); $('#date').min = isoDay(road().start); $('#date').max = isoDay(road().end);
  const rows = c ? [...c.crashes.map((r) => ({ t: r.date, k: 'crash', a: r.deaths ? 'Someone killed' : 'Someone badly hurt', b: `${cap(who(r))}, from the police list`, o: 0 })), ...mine(c).map((e) => ({ t: e.date, k: e.kind, a: LINE[e.kind], b: e.kind === 'refused' ? e.data.why[0] : e.data.works?.length ? e.data.works.map((k) => WORKS[k]).join(', ') : `Entry ${e.n}`, o: e.n }))].sort((p, q) => p.t - q.t || p.o - q.o) : [];
  fill($('#log'), rows.map((r) => h('li', { 'data-kind': r.k }, h('time', dateShort(r.t)), h('b', { style: 'display:block;font-weight:640' }, r.a), h('span', r.b)))); $('#log').scrollLeft = 1e6;
  $('#next').disabled = !after(); $('#prev').disabled = !before(); $('#clear').disabled = !log().length; $('#save').disabled = !log().length; chain();
}
async function chain() { const L = st.logs[st.road], bad = L ? await broken(L.log, L.last) : null; $('#chain').textContent = !L?.log.length ? 'Nothing written yet.' : bad ? `Entry ${bad} was changed after it was written.` : `${plural(L.log.length, 'entry', 'entries')}, all in order.`; $('#chain').dataset.ok = String(!bad); }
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
  const table = parseCsv(typeof file === 'string' ? file : await file.text()); if (!table.rows.length) throw Error('There are no rows in that file. It should be a CSV with one crash on each line.');
  const out = toRecords(table, guessColumns(table.columns), limits || 'Your road'); if (!out.records.some((r) => Number.isFinite(r.km))) throw Error('No crash in that file has a kilometre we could read.'); return out;
}
function setRoad(k, name, list, km) { const [r] = index(list, 250); r.km = km || [Math.min(...r.list.map((x) => x.km)), Math.max(...r.list.map((x) => x.km))]; r.start = r.list[0].date; r.end = r.list.at(-1).date; roads[k] = r; }
function lists(mode) {
  const box = $('#lists'), out = h('div', { 'aria-live': 'polite' });
  const own = async (job) => { try { const r = await job(); const by = new Map(); for (const x of r.records) if (Number.isFinite(x.km)) by.set(x.road, [...(by.get(x.road) || []), x]); const [name, l] = [...by].sort((p, q) => q[1].length - p[1].length)[0]; setRoad('own', name, l); go({ road: 'own', km: null, today: null }); const refused = Object.values(r.refused).reduce((a, b) => a + b, 0); fill(out, h('p.big#own-n', num(l.length)), h('p', `crashes read on ${name}. ${plural(refused, 'row')} refused, ${plural(r.repeats, 'repeat')} left out. ${plural(all.filter((c) => c.open).length, 'clock')} running on the last day.`)); } catch (e) { fill(out, h('p.oops', e.message)); } };
  const two = async (job) => { try { const l = (await job()).records.filter((r) => Number.isFinite(r.km)), a = new Date(Math.min(...l.map((r) => r.date))), z = new Date(Math.max(...l.map((r) => r.date))), lo = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1), hi = Math.max(+z, Math.min(st.today, Date.UTC(z.getUTCFullYear(), z.getUTCMonth() + 1, 0))), // whole months, or the newest crash could be left off unseen
     police = road().list.filter((r) => r.date >= lo && r.date <= hi), gone = missing(police, l), bad = gone.filter(opens); fill(out, h('p.big#gone-n', { 'data-missing': gone.length, 'data-serious': bad.length }, num(gone.length)), h('p', `crashes are on the police list but not on the contractor’s, out of ${num(police.length)} between ${dateShort(lo)} and ${dateShort(hi)}.${bad.length ? ` In ${bad.length} of them someone on foot or two wheels was killed or badly hurt:` : ''}`), h('ul', bad.map((r) => h('li', `km ${kmSign(r.km)}, ${date(r.date)}: ${who(r)}, ${HARM[r.severity]}`)))); } catch (e) { fill(out, h('p.oops', e.message)); } };
  const get = (p) => async () => readList(await (await fetch(at(p))).text(), road().road), pick = (fn) => h('label.btn.btn--main', 'Choose a CSV', h('input.sr', { type: 'file', accept: '.csv,.txt', onchange: (e) => e.target.files[0] && fn(() => readList(e.target.files[0], mode === 'own' ? undefined : road().road)) }));
  fill(box, h('h2#lists-h', mode === 'own' ? 'Use your own list' : 'Did they leave any out?'), h('p', { style: 'margin-top:8px' }, mode === 'own' ? 'Bring the police crash list for your road as a CSV: road, kilometre, date, time, how badly people were hurt and who was involved. It is read on this computer and sent nowhere.' : 'A contractor could keep a crash off their own list. Give it here and it is held against the police list, crash by crash.'),
    h('div.go', pick(mode === 'own' ? own : two), h('button.btn#lists-try', { type: 'button', onclick: () => (mode === 'own' ? own(get('../../data/sample-register.csv')) : (async () => { if (st.road !== 'nh2') go({ road: 'nh2', km: 497.75, today: Date.UTC(2015, 7, 14) }); await two(get('../../data/demo-contractor-list.csv')); })()) }, mode === 'own' ? 'Try the sample' : 'Try a made-up contractor’s list'), h('button.btn#lists-close', { type: 'button', onclick: () => box.close() }, 'Close')), out);
  box.showModal();
}

// ---- the walk through, eight steps on one real place
const D = (y, m, d) => Date.UTC(y, m - 1, d), wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
const fresh = async () => { delete st.logs.nh2; keep(); st.draft = null; };
const press = async (q, ms = 420) => { await wait(ms); const e = document.querySelector(q); e?.focus({ preventScroll: false }); e?.click(); await wait(60); };
const STEPS = [
  ['A rider is badly hurt at kilometre 497.75. The police list starts a one-year clock. Nobody can stop it by hand.', async () => { await fresh(); go({ road: 'nh2', km: 497.75, today: D(2015, 4, 19) }); }],
  ['Ninety-one days later another rider is killed here, at about nine at night. The clock starts again, and this place goes to the top of the list.', async () => go({ today: D(2015, 7, 19) })],
  ['The contractor goes to look and says what was wrong.', async () => { go({ today: D(2015, 7, 24) }); await press('#contractor input[value=road]'); await press('[data-site=demo]', 250); await press('#put-finding'); }],
  ['Three weeks on, they say it is fixed, and send a photo.', async () => { go({ today: D(2015, 8, 14) }); await press('#contractor input[value=light]'); await press('#contractor input[value=surface]', 250); await press('#contractor input[value=speed]', 250); await press('[data-photo=day]'); await wait(500); await press('#fixed', 600); }],
  ['So they go back after dark.', async () => { $('#verdict').close(); await press('[data-photo=night]'); await wait(400); await press('#fixed', 700); }],
  ['The engineer reads the code on the board, which an old photo could not have, and accepts. The repair now has to hold for a year.', async () => { $('#verdict').close(); go({ today: D(2015, 8, 17) }); await press('[data-tick=code]', 700); await press('[data-tick=work]', 300); await press('#accept', 500); }],
  ['Now the other ending. Same place, but the contractor writes “rider’s fault” and repairs nothing.', async () => { await fresh(); go({ road: 'nh2', km: 497.75, today: D(2015, 7, 24) }); await press('#contractor input[value=rider]', 700); await press('#put-finding', 700); }],
  ['The next crash on record: someone on foot is killed here. Both sides see what was written, and when.', async () => go({ today: D(2016, 3, 13) })],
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
    if (!r.ok) { say({ altered: `Not taken in: entry ${r.at} was changed after it was written.`, different: `Not taken in: entry ${r.at} is not the same as the one here.`, older: 'That file is older than the one here.' }[r.why]); return; }
    const lie = recheck(L.log, roads[k], L.reach === 500 ? 500 : 250); if (lie) { say(`Not taken in: entry ${lie} says the proof passed, but checked again here it does not.`); return; }
    const known = new Set((st.logs[k]?.log || []).map((x) => x.print)); if ((as === 'engineer' || wrote.has('Engineer')) && L.log.some((x) => x.by === 'Engineer' && !known.has(x.print))) { say('Not taken in: it holds an engineer’s decision that was not made here.'); return; }
    for (const [print, url] of Object.entries(L.photos || {})) { if (!/^data:image\/jpeg;base64,/.test(url) || (await fingerprint(Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0)))) !== print) { say('Not taken in: a photo was swapped after it was sent.'); return; } }
    for (const e of L.log) { const u = L.photos?.[e.data.print]; if (e.kind === 'claimed' && !e.data.demo) { const p = u && readPhoto(Uint8Array.from(atob(u.split(',')[1]), (x) => x.charCodeAt(0)).buffer); if (!p || p.taken !== e.data.taken || (p.lat ?? null) !== (e.data.lat ?? null)) { say(`Not taken in: the photo for entry ${e.n} is missing, or its time and position are not what the entry says.`); return; } } }
    Object.assign(pics, L.photos || {}); keepPics(); st.logs[k] = { log: L.log, last: L.last }; keep(); const newest = L.log.at(-1); go({ road: k, km: newest.data.km, today: newest.date }); say(first ? `Taken in: ${plural(r.added, 'entry', 'entries')}. This is the first copy here, so from now on any change to them will show.` : `Taken in: ${plural(r.added, 'new entry', 'new entries')}. The rest match the copy here.`);
  } catch { say('That is not a case file.'); }
};

const { records } = await (await fetch(at('../../data/nhai.json'))).json();
for (const [k, [name, km]] of Object.entries(LIMITS)) setRoad(k, name, records.filter((r) => r.road === name && r.km >= km[0] && r.km <= km[1]), km);
const read = () => { const q = new URLSearchParams(location.hash.slice(1)), t = parseDay(q.get('date')); st.reach = q.get('reach') === '500' ? 500 : 250; go({ road: q.get('road') || 'nh2', km: q.get('km') ? +q.get('km') : q.get('road') === 'nh9' ? null : 497.75, today: Number.isFinite(t) ? t : q.get('road') === 'nh9' ? null : D(2015, 7, 24) }); };
addEventListener('hashchange', read); read(); if (/demo/.test(location.search)) guide(0);
