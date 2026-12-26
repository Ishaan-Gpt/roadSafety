// Amber Spot, the working tool.
//
// Every state has an address, so a judge, a colleague or a camera can open it exactly. In the part after #:
//   road=nh2 | nh9 | sample      which road (sample loads the sample register)
//   date=2015-04-19              the day shown; nothing dated later is on the page. Left out: the last day on record
//   km=497.75                    the stretch picked (the light within 250 m of it, or the unlit stretch itself)
//   panel=road | place | sheet | work | register | luck | check
//   workdone=2016-06-01          with panel=work: the day the work was finished
//   speed=week | month | quarter how fast play runs
//   play=1                       start playing at once
//   run=1                        with panel=luck: start scattering at once
// Example: app.html#road=nh2&date=2015-04-19&km=497.75
import { h, num, date, dateShort, kmSign, plural, isoDay, parseDay, roadName, clamp, cap } from './util.js';
import { icon } from './icons.js';
import { sheet as canvasSheet, stone as paintStone } from './paint.js';
import { Ribbon } from './ribbon.js';
import { Timeline } from './timeline.js';
import { placePanel, workPanel, sheetText, sheetView } from './place.js';
import { luckPanel } from './luck.js';
import { checkPanel } from './check.js';
import { registerPanel, readSample, readFile } from './register.js';
import { run } from './client.js';
import { isExposed } from '../../engine/amber.js';

const $ = (q) => document.querySelector(q), SPEED = ['week', 'month', 'quarter'], BUILTIN = { nh2: 'NH-2', nh9: 'NH-9' };
const NOTE = {
  nh2: 'From Barwa-Adda in Jharkhand to Panagarh in West Bengal, 1,846 crashes were written down in three years. Press play and they arrive in the order they happened.',
  nh9: 'Crashes on this road hardly come back to the same places. 41 places flashed here and later saw 30 of its 185 serious walker and rider crashes, but only 3 turned steady. So the honest advice is to repair the whole road instead of single spots. The file also has nothing for 2016.',
};
const app = {
  road: null, roadKey: 'nh2', t: null, spot: null, km: null, panel: 'road', workDone: null, own: false, roads: {}, register: null,
  go(next) { apply(next); }, pick(spot) { apply({ spot, panel: 'place' }); }, pause() { line.pause(); }, toEnd() { if (app.t < line.to) line.go(line.to); }, refresh(force) { render(force); },
  setWork(t) { app.workDone = t; address(); },
  useRegister(roads) { app.roads = Object.fromEntries(Object.entries(app.roads).filter(([k]) => !k.startsWith('own'))); roads.forEach((r, i) => { app.roads[`own:${i}`] = r; }); roadButtons(); if (roads.length) setRoad('own:0'); },
  showFake(fake) { const on = !!fake; document.body.classList.toggle('is-scattered', on); $('#scatter-note').hidden = !on; ribbon.select(null); if (on) { if (ribbon.road === app.road) ribbon.set(app.road, { keep: true }); ribbon.set(fake, { keep: true }); } else if (ribbon.road !== app.road) ribbon.set(app.road, { keep: true }); ribbon.show(app.t, { force: true }); counters(fake || app.road); },
};
const ribbon = new Ribbon($('#ribbon'), { onPick: (km) => { if (document.body.classList.contains('is-scattered')) return; const near = litNear(km); apply(near ? { spot: near, panel: 'place' } : { km, panel: 'place' }); }, onLight: (p) => { if (!document.body.classList.contains('is-scattered')) app.pick(p); } });
const line = new Timeline($('#timeline'), { onDate: (t, { playing }) => { app.t = t; ribbon.show(t, { land: playing }); counters(); render(!playing); address(playing); }, onPlay: (on) => { document.body.classList.toggle('is-playing', on); if (!on) { render(true); address(); } } });

const litNear = (km, t = app.t) => app.road.spots.filter((p) => p.lit <= t && Math.abs(p.at.km - km) <= 0.2505).sort((a, b) => Math.abs(a.at.km - km) - Math.abs(b.at.km - km))[0] || null;
const anyNear = (km) => app.road.spots.filter((p) => Math.abs(p.at.km - km) <= 0.2505).sort((a, b) => Math.abs(a.at.km - km) - Math.abs(b.at.km - km))[0] || null;

function setRoad(key) {
  const road = app.roads[key]; if (!road || app.road === road) return; line.pause(); document.body.classList.remove('is-scattered'); $('#scatter-note').hidden = true; view?.leave?.(); view = null;
  Object.assign(app, { road, roadKey: key, own: key.startsWith('own'), spot: null, km: null, workDone: null, t: Math.floor(road.end / 864e5) * 864e5 }); ribbon.names = roadName(road.road); ribbon.sel = null; ribbon.set(road); line.set(road); line.go(app.t, true); ribbon.show(app.t); counters(); roadButtons();
}
function roadButtons() {
  const own = Object.keys(app.roads).filter((k) => k.startsWith('own')), keys = [...Object.keys(BUILTIN), ...own.slice(0, 1)];
  $('#roads').replaceChildren(...keys.map((k) => h('button', { type: 'button', 'data-road': k === 'own:0' ? 'own' : k, 'aria-pressed': String(app.roadKey === k || (k === 'own:0' && app.own)), onclick: () => apply({ road: k, panel: k.startsWith('own') ? 'register' : app.panel === 'luck' ? 'luck' : 'road' }) }, BUILTIN[k] || 'Yours')));
}

/** Change any part of the state, then draw it and write it into the address. */
function apply(next) {
  if (next.road && next.road !== app.roadKey) setRoad(next.road);
  if (Number.isFinite(next.date)) { line.pause(); line.go(next.date, true); app.t = line.t; ribbon.show(app.t); counters(); }
  if (next.spot) { app.spot = next.spot; app.km = next.spot.at.km ?? null; app.workDone = null; } else if (Number.isFinite(next.km)) { app.km = clamp(next.km, ...(app.road.km || [-Infinity, Infinity])); app.spot = anyNear(app.km); app.workDone = null; }
  if ('workDone' in next) app.workDone = next.workDone;
  if (next.panel) app.panel = next.panel; if (['place', 'sheet', 'work'].includes(app.panel) && !app.spot && app.km == null) app.panel = 'road'; if ((app.panel === 'sheet' || app.panel === 'work') && !(app.spot && app.spot.lit <= app.t)) app.panel = 'place';
  const placed = ['place', 'sheet', 'work'].includes(app.panel); ribbon.select(placed ? { spot: app.spot, km: app.km } : null); if (placed && next.panel !== 'sheet') ribbon.intoView();
  render(true, !!next.panel); address(); dialog(); if (next.panel) { raise(['register', 'luck', 'check', 'work'].includes(app.panel)); menu(false); }
}

function counters(road = app.road) {
  const t = app.t; let n = 0, e = 0; for (const r of road.list) { if (r.date > t) break; n++; if (isExposed(r)) e++; }
  const set = (id, v) => { const el = $(`#count-${id} b`); if (el.dataset.value === String(v)) return; el.dataset.value = v; el.textContent = num(v); const w = el.nextElementSibling; if (w) w.textContent = v === 1 ? w.dataset.one : w.dataset.many; };
  set('crashes', n); set('exposed', e); set('flashed', road.spots.filter((p) => p.lit <= t).length); set('steady', road.strict.filter((p) => p.t <= t).length); set('official', road.black.filter((p) => p.t <= t).length);
}

function roadPanel() {
  const { road, t } = app, n = roadName(road.road), events = [...road.spots.filter((p) => p.lit <= t).map((p) => ({ p, t: p.lit, what: 'began flashing' })), ...road.spots.filter((p) => p.steady && p.steady.t <= t).map((p) => ({ p, t: p.steady.t, what: 'went steady', steady: true }))].sort((a, b) => b.t - a.t || (b.steady ? 1 : -1));
  const long = road.km ? `${Math.round(road.km[1] - road.km[0])} km` : n.short;
  return { key: `road|${road.road}|${events.length}`, state: 'dark', sign: long, title: n.from ? `${n.from} to ${n.to}` : road.road, body: [
    h('ul.key#key', KEY.map(([cls, lead, rest]) => h('li', h(`i.${cls}`), h('p', h('b', lead), ` ${rest}`)))),
    h('p#road-note', app.own ? `${plural(road.list.length, 'crash', 'crashes')} from ${date(road.start)} to ${date(road.end)}. The average comes from this road alone, so with a short list the answer stays careful.` : NOTE[app.roadKey]),
    h('section', h('h3', events.length ? 'Latest lights' : 'No lights yet'), events.length ? h('ul.feed#feed', events.slice(0, 40).map((e) => h('li', h('button', { type: 'button', 'data-spot': e.p.id, onclick: () => app.pick(e.p) }, h(`i.lamp.lamp--${e.steady ? 'steady' : 'flashing'}`), h('b', Number.isFinite(e.p.at.km) ? kmSign(e.p.at.km) : `No. ${e.p.id + 1}`), h('span', e.what), h('time', { datetime: isoDay(e.t) }, dateShort(e.t)))))) : h('p.small', 'The first one comes on when people walking or on two wheels have been in two crashes at one place on different days, one of them serious, and that is more than normal for this road.')),
    h('p.small.keys', 'Space plays and pauses, the arrow keys move a day at a time (a month with Shift), and the square brackets step from light to light.'),
    h('p.small', road.km ? 'The land is only a painting. Distances along the road are to scale, and one dash with its gap makes 500 m.' : 'The land is only a painting. The places come from the map positions in your list.'),
  ] };
}
const KEY = [['lamp.lamp--flashing', 'Flashing', 'means it may be dangerous, so go and look.'], ['lamp.lamp--steady', 'Steady', 'means check here first.'], ['roundel', 'Black', 'is an official black spot, a 500\u00a0m stretch the government lists as dangerous because of past crashes.'], ['chalks', 'White marks', 'are crashes with someone walking or on two wheels, and a cross means someone was killed.']];

const PANELS = { road: roadPanel, place: () => placePanel(app), sheet: () => placePanel(app), work: () => workPanel(app), register: () => registerPanel(app), luck: () => luckPanel(app), check: () => checkPanel(app) };
let view = null, last = 0, wait = 0;
function render(force = false, moved = false) {
  if (!app.road) return; const now = performance.now(); clearTimeout(wait); if (!force && now - last < 260) { wait = setTimeout(() => render(), 270); return; } last = now;
  if (!moved && ['luck', 'check', 'register', 'work'].includes(app.panel) && view?.panel === app.panel && !(force && app.panel === 'register') && !(app.panel === 'work' && force && !line.playing)) return;
  const v = PANELS[app.panel](); if (!force && view?.key === v.key && app.panel !== 'place') return; if (view && view.panel !== app.panel) view.leave?.();
  const body = $('#stone-body'), same = view?.panel === app.panel && !moved, y = same ? body.scrollTop : 0, open = same ? [...body.querySelectorAll('details')].map((d) => d.open) : [];
  view = { ...v, panel: app.panel }; const st = $('#stone'); st.dataset.state = v.state; st.dataset.panel = app.panel; $('#stone-sign').textContent = v.sign; $('#stone-sign').classList.toggle('is-word', !!v.word || !/^[\d.]+$/.test(v.sign)); st.classList.toggle('is-said', ['luck', 'check'].includes(app.panel)); st.classList.toggle('has-km', !v.word && /^[\d.]+$/.test(v.sign)); $('#stone-title').textContent = v.title; $('#stone-road').textContent = roadName(app.road.road).short;
  $('#stone-close').hidden = app.panel === 'road'; body.replaceChildren(...v.body.flat().filter(Boolean)); body.scrollTop = y; body.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
  for (const b of document.querySelectorAll('#tools [data-panel]')) b.setAttribute('aria-pressed', String(b.dataset.panel === app.panel)); document.body.dataset.panel = app.panel;
  if (moved) { st.classList.remove('is-new'); void st.offsetWidth; st.classList.add('is-new'); clearTimeout(render.settle); render.settle = setTimeout(() => st.classList.remove('is-new'), 760); $('#say').textContent = `${v.word || !/^[\d.]+$/.test(v.sign) ? '' : `Kilometre ${v.sign}. `}${v.title}`; }
}

/** The stone on the right is painted once for its size, enamel and lamp; showing the light is only a fade between them. */
function paintPanel() {
  const st = $('#stone'), w = st.offsetWidth, hh = st.offsetHeight, m = 60; if (!w || !hh || paintPanel.done === `${w}|${hh}`) return; paintPanel.done = `${w}|${hh}`; const cap = $('.stone-cap').offsetHeight, opt = { side: Math.round(w * 0.045), cap, ry: Math.min(cap * 1.02, w * 0.36), seed: 3 };
  for (const [id, lit] of [['#stone-art', false], ['#stone-lamp', true]]) { const c = canvasSheet($(id), w + m * 2, hh + m * 2, 2); paintStone(c, m, m, w, hh + 24, { ...opt, lit, shadow: !lit }); if (lit) c.clearRect(0, m + cap + 5, w + m * 2, hh + m); }
}
new ResizeObserver(paintPanel).observe($('#stone'));
/** On a phone the stone lies low at the foot of the map and can be raised. */
const small = matchMedia('(max-width: 999px)'), low = () => { $('#stone-body').inert = small.matches && !document.body.classList.contains('is-raised'); }; small.addEventListener('change', low);
const menu = (on) => { document.body.classList.toggle('is-menu', on); $('#menu').setAttribute('aria-expanded', String(on)); }; $('#menu').addEventListener('click', () => menu(!document.body.classList.contains('is-menu')));
const raise = (up) => { document.body.classList.toggle('is-raised', up); low(); $('#stone-grip').setAttribute('aria-expanded', String(up)); $('#stone-grip').setAttribute('aria-label', up ? 'Lower the stone' : 'Raise the stone'); };
{ const st = $('#stone'); let y0 = null, moved = 0; const from = (e) => { if (innerWidth >= 1000 || e.target.closest('#stone-body, #stone-close')) return; y0 = e.clientY; moved = 0; }; st.addEventListener('pointerdown', from); addEventListener('pointermove', (e) => { if (y0 != null) moved = e.clientY - y0; }); addEventListener('pointerup', () => { if (y0 == null) return; y0 = null; if (Math.abs(moved) < 8) raise(!document.body.classList.contains('is-raised')); else raise(moved < 0); }); addEventListener('pointercancel', () => { y0 = null; }); $('#stone-grip').addEventListener('click', (e) => { if (!e.detail) raise(!document.body.classList.contains('is-raised')); }); addEventListener('pointerdown', (e) => { if (!e.target.closest('.bar')) menu(false); }); }

const dlg = $('#sheet');
function dialog() {
  if (app.panel === 'sheet') {
    const text = sheetText(app); $('#sheet-text').replaceChildren(...sheetView(app));
    dlg.dataset.text = text; $('#sheet-said').textContent = ''; if (!dlg.open) dlg.showModal(); $('#sheet-text').focus({ preventScroll: true }); dlg.scrollTop = 0;
  } else if (dlg.open) dlg.close();
}
dlg.addEventListener('close', () => { if (app.panel === 'sheet') apply({ panel: 'place' }); }); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
$('#sheet-print').onclick = () => print(); $('#sheet-close').onclick = () => dlg.close();
$('#sheet-copy').onclick = async () => { try { await navigator.clipboard.writeText(dlg.dataset.text); $('#sheet-said').textContent = 'Copied.'; } catch { const r = document.createRange(); r.selectNodeContents($('#sheet-text')); getSelection().removeAllRanges(); getSelection().addRange(r); $('#sheet-said').textContent = 'The browser did not allow copying, so the text is selected for you.'; } };
$('#sheet-download').onclick = () => { const a = h('a', { href: URL.createObjectURL(new Blob([dlg.dataset.text], { type: 'text/plain;charset=utf-8' })), download: `amber-spot-${roadName(app.road.road).short}-km-${app.spot.at.km ?? app.spot.id}.txt`.replace(/[^\w.-]+/g, '-') }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('#sheet-said').textContent = 'Saved as a text file.'; };

let writeAt = 0, writing = 0, mine = '';
function address(playing = false) {
  clearTimeout(writing); if (playing && performance.now() - writeAt < 500) { writing = setTimeout(() => address(), 520); return; } writeAt = performance.now(); if (!app.road) return;
  const q = new URLSearchParams(), own = app.own; q.set('road', own ? (app.register?.sample ? 'sample' : 'yours') : app.roadKey); if (app.t !== line.to) q.set('date', isoDay(app.t)); if (['place', 'sheet', 'work'].includes(app.panel) && app.km != null) q.set('km', kmSign(app.km)); if (!['road', 'place'].includes(app.panel)) q.set('panel', app.panel); if (app.panel === 'work' && app.workDone) q.set('workdone', isoDay(app.workDone));
  mine = `#${q}`; if (location.hash !== mine) history.replaceState(null, '', mine);
}
async function open() {
  const q = new URLSearchParams(location.hash.slice(1)); let key = q.get('road') || 'nh2';
  if (key === 'sample') { if (!app.register?.sample) try { await readSample(app); } catch (e) { app.registerError = e.message; } key = app.roads['own:0'] ? 'own:0' : 'nh2'; } else if (key === 'yours') key = app.roads['own:0'] ? 'own:0' : 'nh2'; else if (!BUILTIN[key]) key = 'nh2';
  ribbon.want = Number.isFinite(parseDay(q.get('date'))) ? parseDay(q.get('date')) : undefined; setRoad(key); ribbon.want = undefined; const speed = SPEED.indexOf(q.get('speed')); if (speed >= 0) line.setSpeed(speed); app.autorun = q.get('run') === '1'; const km = parseFloat(q.get('km')), d = parseDay(q.get('date')), panel = PANELS[q.get('panel')] ? q.get('panel') : null, play = q.get('play') === '1';
  if (!Number.isFinite(km)) { app.spot = null; app.km = null; }
  apply({ date: Number.isFinite(d) ? d : line.to, ...(Number.isFinite(km) ? { km } : {}), panel: panel || (Number.isFinite(km) ? 'place' : 'road'), workDone: Number.isFinite(parseDay(q.get('workdone'))) ? parseDay(q.get('workdone')) : null }); await ribbon.ready; document.body.dataset.ready = 'true'; ribbon.open(); if (play) line.play();
}
addEventListener('hashchange', () => { if (location.hash !== mine) open(); });

document.querySelectorAll('#tools [data-panel]').forEach((b) => b.addEventListener('click', () => apply({ panel: app.panel === b.dataset.panel ? 'road' : b.dataset.panel })));
$('#stone-close').addEventListener('click', () => apply({ panel: app.panel === 'work' ? 'place' : 'road' }));
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || dlg.open || e.target.closest('input:not([type=range]), select, textarea')) return; const act = e.target.closest('button, a, summary');
  if (e.key === ' ' && !act) { e.preventDefault(); line.toggle(); } else if (e.key === 'Escape' && app.panel !== 'road') apply({ panel: app.panel === 'work' ? 'place' : 'road' });
  else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.id !== 'scrub' && !e.defaultPrevented) { e.preventDefault(); line.pause(); line.go(line.t + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 30 : 1) * 864e5); }
  else if (e.key === '[' || e.key === ']') { const live = app.road.spots.filter((p) => p.lit <= app.t).sort((a, b) => (a.at.km ?? a.id) - (b.at.km ?? b.id)); if (!live.length) return; const i = live.indexOf(app.spot); app.pick(live[(i + (e.key === ']' ? 1 : -1) + live.length) % live.length]); }
});
addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); document.body.classList.add('is-dropping'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('is-dropping'); });
addEventListener('drop', async (e) => { const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); document.body.classList.remove('is-dropping'); app.registerError = null; try { await readFile(app, f); } catch (x) { app.registerError = x.message; } apply({ panel: 'register' }); });

/** For scripts/check-site.mjs: how long each frame of drawing took, painting the land left out. */
globalThis.amberSpot = { draw: () => ({ map: { ...ribbon.stats }, timeline: { ...line.stats } }), reset: () => { for (const s of [ribbon.stats, line.stats]) Object.assign(s, { frames: 0, ms: 0, worst: 0 }); } };
$('#stone-close').append(icon('close', 22)); for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon, 20));
try { const { roads } = await run('builtin'); app.roads.nh2 = roads.find((r) => r.road.startsWith('NH-2')); app.roads.nh9 = roads.find((r) => r.road.startsWith('NH-9')); roadButtons(); await document.fonts?.ready; await open(); }
catch (e) { document.body.dataset.ready = 'failed'; $('#stone-sign').textContent = 'Sorry'; $('#stone-title').textContent = 'The records did not load'; $('#stone-body').replaceChildren(h('p.lede', e.message), h('p', 'This page needs to be opened from a web address. Run npm start in the project folder and open the link it prints.'), h('div.acts', h('button.btn.btn--main', { type: 'button', onclick: () => location.reload() }, 'Try again'))); }
