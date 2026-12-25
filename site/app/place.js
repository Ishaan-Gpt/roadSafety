// The dossier: one stretch, seen from the date on the timeline. Everything dated later is left out, including the parts
// the engine already knows (when it went steady, when the official rule was met, what happened next).
import { h, s, fill, DAY, num, date, kmSign, plural, who, how, hour, HARM, cap, isoDay, parseDay, clamp, roadName } from './util.js';
import { icon, whoIcon } from './icons.js';
import { sheet as canvasSheet, tally } from './paint.js';
import { analyse, sheet } from '../../engine/analyse.js';
import { followUp } from '../../engine/followup.js';
import { judge, isExposed, AMBER } from '../../engine/amber.js';
import { APPROVAL, recommend } from '../../engine/fixes.js';
import { gap, isSerious } from '../../engine/records.js';

/** The same spot with nothing in it that came after day t. */
export function asOf(road, spot, t) {
  const steady = spot.steady && spot.steady.t <= t ? spot.steady : null, later = spot.later.filter((r) => r.date <= t), black = spot.black && spot.black <= t ? spot.black : null;
  let meaning = spot.meaning;
  if (spot.steady && !steady) meaning = road.flashingText ||= road.spots.find((p) => !p.steady)?.meaning ?? analyse(road.list.filter((r) => r.date <= spot.lit), { [road.road]: road.km })[0].spots.find((p) => p.at.id === spot.at.id)?.meaning ?? '';
  return { ...spot, fixes: recommend([...spot.hits, ...later]), steady, black, lead: black && black > spot.lit ? Math.round((black - spot.lit) / DAY) : null, later, laterSerious: later.filter(isSerious), laterDeaths: later.reduce((n, r) => n + (r.deaths || 0), 0), meaning };
}
const words = (text) => text.replace(/\d{4}-\d{2}-\d{2}/g, (d) => date(Date.parse(d)));
const crashLine = (r) => h('li.crash', { 'data-record': r.id }, icon(whoIcon(r), 24), h('div', h('p', h('b', date(r.date)), hour(r) ? `, ${hour(r)}` : ''), h('p.sub', `${cap(who(r))}${how(r) ? `, ${how(r)}` : ''}. ${cap(HARM[r.severity])}${r.deaths > 1 ? `s, ${r.deaths} people` : ''}.`), h('p.ref', [Number.isFinite(r.km) && `km ${kmSign(r.km)}`, r.id != null && `record ${r.id}`].filter(Boolean).join(', '))));

/** Every crash here that involved someone on foot or two wheels, brushed on the stone as a tally. */
function strokes(v) {
  const n = v.hits.length + v.later.length, show = Math.min(n, 35), H = 44, gap = 11.5, group = gap * 5.3, per = Math.max(1, Math.floor(318 / group)), rows = Math.ceil(Math.ceil(show / 5) / per), w = 330, hh = rows * (H + 14) + 8, c = h('canvas.tally', { role: 'img', 'aria-label': `${plural(n, 'crash', 'crashes')} counted here` }), g = canvasSheet(c, w, hh, 2);
  for (let r = 0; r < rows; r++) tally(g, 9, 5 + r * (H + 14), Math.min(show - r * per * 5, per * 5), { h: H, gap, w: 6 });
  return h('div.tallied', c, h('p#tallied', h('b', num(n)), ` ${n === 1 ? 'crash' : 'crashes'} here involved people on foot or two wheels`));
}

/** This place on its own line of time, drawn as a length of road: chalk for crashes, amber for the light, black for the official rule. */
function strip(road, spot, v, t) {
  const W = 372, H = 78, y = 44, x = (d) => 8 + ((d - road.start) / (road.end - road.start || 1)) * (W - 16), near = road.near[spot.i].map((j) => road.list[j]).filter((r) => r.date <= t), g = [], used = [];
  g.push(s('line', { x1: 8, x2: W - 8, y1: y, y2: y, class: 'st-ahead' }), s('line', { x1: 8, x2: x(t), y1: y, y2: y, class: 'st-road' }));
  if (v.lead) g.push(s('line', { x1: x(v.lit), x2: x(v.black), y1: y, y2: y, class: 'st-lead' }));
  for (const r of near) { if (!isExposed(r)) continue; const xx = x(r.date); let k = 0; while (used.some((q) => q.k === k && Math.abs(q.x - xx) < 5)) k++; used.push({ k, x: xx }); const yy = y - 13 - k * 9; g.push(r.severity === 'fatal' ? s('path', { d: `M${xx - 3} ${yy - 3}l6 6m0-6l-6 6`, class: 'mk' }) : s('line', { x1: xx, x2: xx, y1: yy - (r.severity === 'serious' ? 3.6 : 1.8), y2: yy + (r.severity === 'serious' ? 3.6 : 1.8), class: 'mk' })); }
  g.push(s('circle', { cx: x(v.lit), cy: y, r: 6.5, class: 'st-lit' })); if (v.black) g.push(s('circle', { cx: x(v.black), cy: y, r: 6.5, class: 'st-black' }));
  for (let yr = new Date(road.start).getUTCFullYear(); yr <= new Date(road.end).getUTCFullYear(); yr++) { const tx = s('text', { x: clamp(x(Date.UTC(yr, 0, 1)), 8, W - 34), y: H - 6, class: 'st-year' }); tx.textContent = yr; g.push(tx); }
  const said = `Crashes within 250 m up to ${date(t)}. Light on ${date(v.lit)}${v.black ? `, official rule met ${date(v.black)}` : ''}.`;
  return h('figure.strip', s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': said }, ...g), h('figcaption', h('span', h('i.k.k--lit'), `lit ${date(v.lit)}`), v.black && h('span', h('i.k.k--black'), `official ${date(v.black)}`)));
}
function official(road, v, t) {
  if (v.lead) return [h('strong', h('b', num(v.lead)), ' days ahead of the official rule'), `, which was met here on ${date(v.black)}.`];
  if (v.black) return [`The official rule got here first, on ${date(v.black)}, ${plural(Math.round((v.lit - v.black) / DAY), 'day')} before this light.`];
  return [`Up to ${date(t)} this place had not met the official rule of five serious crashes or ten deaths.`];
}

export function placePanel(app) {
  const { road, t, spot, km } = app; if (!spot || spot.lit > t) return unlit(app);
  const v = asOf(road, spot, t), state = v.steady ? 'steady' : 'flashing', own = app.own;
  const after = v.later.length ? `By ${date(t)}, ${plural(v.later.length, 'more crash', 'more crashes')} here involved people on foot or two wheels. ${v.laterSerious.length ? `${cap(num(v.laterSerious.length))} ${v.laterSerious.length === 1 ? 'was' : 'were'} serious${v.laterDeaths ? ` and ${v.laterDeaths === 1 ? 'one person' : `${num(v.laterDeaths)} people`} died` : ''}.` : 'None of them was serious.'}` : t - v.lit < DAY ? 'This is the day the light came on, so nothing has happened here since. Move the date forward to see what followed.' : `Up to ${date(t)} nobody on foot or two wheels has been in another crash here.`;
  return {
    key: `${road.road}|${spot.id}|${v.later.length}|${state}|${v.black}`, state, sign: Number.isFinite(spot.at.km) ? kmSign(spot.at.km) : `No. ${spot.id + 1}`, title: `${cap(state)} amber since ${date(v.steady ? v.steady.t : v.lit)}`,
    body: [
      !v.lead && strokes(v), h(`p.ahead${v.lead ? '.has-lead' : ''}#ahead`, ...official(road, v, t)), v.lead && strokes(v), strip(road, spot, v, t), h('p#summary', v.summary), h('p#meaning', words(v.meaning)), v.steady && gap(v.steady.at, spot.at) > 1 && Number.isFinite(v.steady.at.km) && h('p.small', `The steady count is taken over the 500 m around km ${kmSign(v.steady.at.km)}, a few steps from where the light first came on.`),
      h('div.acts', h('button.btn.btn--main#open-sheet', { type: 'button', 'data-action': 'sheet', onclick: () => app.go({ panel: 'sheet' }) }, 'Open the work sheet'), h('button.btn#open-work', { type: 'button', 'data-action': 'work', onclick: () => app.go({ panel: 'work' }) }, 'Did the work help?')),
      h('section', h('h3', 'What the light saw'), h('ul.crashes#evidence', v.hits.map(crashLine))),
      h('section', h('h3', 'What happened here afterwards'), h('p#after', after), v.later.length > 0 && h('ul.crashes', v.later.slice(0, 4).map(crashLine)), v.later.length > 4 && h('details', h('summary', `The other ${num(v.later.length - 4)}`), h('ul.crashes', v.later.slice(4).map(crashLine)))),
      h('section', h('h3', 'Work the evidence asks for'), h('ol.fixes#fixes', v.fixes.map((f) => h('li', { 'data-fix': f.id }, h('h4', f.title), h('p', f.what), h('dl', h('dt', 'Because'), h('dd', `${f.why}.`), h('dt', 'Standard'), h('dd', f.standard), h('dt', 'Effect'), f.effect ? h('dd', `${f.effect}.`, h('span.src', f.source)) : h('dd', 'No reliable figure exists for this one, so measure it here.')))))),
      h('section', h('h3', 'Who can approve it'), h('ul.approve#approval', APPROVAL.map((a) => h('li', h('b', `Up to ${a.upTo}`), h('span', `${a.who}. ${cap(a.when)}.`))))),
    ],
  };
}

function unlit(app) {
  const { road, t, km } = app, place = km; let text = `Up to ${date(t)} there is no crash on record within 250 m of here.`, hits = [], more = null;
  let best = -1, d = 250.001; for (let i = 0; i < road.list.length && road.list[i].date <= t; i++) { const q = Math.abs(road.list[i].km - place) * 1000; if (q < d) { d = q; best = i; } }
  if (best >= 0) { const j = judge(road, best, t); hits = j.hits.map((i) => road.list[i]); const next = road.spots.filter((p) => p.lit <= t && Math.abs(p.at.km - road.list[best].km) <= AMBER.stretch / 1000).sort((a, b) => Math.abs(a.at.km - place) - Math.abs(b.at.km - place))[0]; if (j.lit || next) { text = `This stretch overlaps the light at km ${kmSign((next || road.list[best]).at?.km ?? place)}, and one bad place is only ever counted once.`; more = next; } else text = `Not lit on ${date(t)}: ${j.reason}.`; }
  return { key: `${road.road}|u${place}|${text}|${hits.length}`, state: 'dark', sign: kmSign(place), title: 'No light here', body: [h('p.lede#unlit', text), more && h('div.acts', h('button.btn.btn--main', { type: 'button', onclick: () => app.pick(more) }, `Go to km ${kmSign(more.at.km)}`)), hits.length > 0 && h('section', h('h3', 'On record here, on foot or two wheels'), h('ul.crashes', hits.map(crashLine)))] };
}

export function sheetText(app) { return sheet(app.road, asOf(app.road, app.spot, app.t)); }

const PEOPLE = { pedestrian: 'Person on foot', cyclist: 'Cyclist', 'two-wheeler': 'Two-wheeler rider', car: 'Car', truck: 'Truck', bus: 'Bus', 'three-wheeler': 'Three-wheeler', tractor: 'Tractor' };
/** The same sheet, laid out as the paper an office would file: letterhead, evidence table, boxes to sign and room for a stamp. */
export function sheetView(app) {
  const { road } = app, v = asOf(app.road, app.spot, app.t), km = Number.isFinite(v.at.km), row = (k, ...d) => h('div', h('dt', k), h('dd', ...d)), blank = (label, extra = '') => h(`div.sign${extra}`, h('span', label));
  return [
    h('header.paper-head', h('p', h('b', 'Amber Spot'), 'For the District Road Safety Committee'), h('p.paper-no', h('span', 'Sheet drawn up from records to'), date(app.t))),
    h('h2', 'Accident-prone spot: recommendation for short-term work'),
    h('dl.paper-facts', row('Road', roadName(road.road).full), row('Place', km ? `km ${(v.at.km - 0.25).toFixed(2)} to km ${(v.at.km + 0.25).toFixed(2)}` : `within 250 m of ${(v.at.y / 110574).toFixed(5)} N`), row('Flashing amber since', date(v.lit)), v.steady && row('Steady amber since', date(v.steady.t)), v.black && row('Official rule met', date(v.black))),
    h('h3', 'Why this stretch'), h('p', `${v.summary} ${words(v.meaning)}`),
    h('h3', 'Evidence on the day it lit'),
    h('table.paper-table', h('thead', h('tr', ['No.', 'Date', 'Hour', km && 'Kilometre', 'Who was involved', 'How', 'Harm', 'Record'].filter(Boolean).map((c) => h('th', { scope: 'col' }, c)))), h('tbody', v.hits.map((r, i) => h('tr', h('td', String(i + 1)), h('td', date(r.date)), h('td', r.hour != null ? `${String(r.hour).padStart(2, '0')}:00` : 'not noted'), km && h('td', kmSign(r.km)), h('td', (r.users || []).map((q) => PEOPLE[q] || cap(q)).join(', ')), h('td', how(r) ? cap(how(r)) : 'Not noted'), h('td', cap(HARM[r.severity])), h('td', r.id != null ? String(r.id) : ''))))),
    v.later.length > 0 && h('p.paper-since', `Since then, ${plural(v.later.length, 'more crash', 'more crashes')} here involved people on foot or two wheels, ${num(v.laterSerious.length)} of them serious. The work below is chosen from all ${num(v.hits.length + v.later.length)}.`),
    h('h3', 'Recommended work'),
    h('ol.paper-work', v.fixes.map((f) => h('li', h('b', `${f.title}. `), f.what, h('span', `Reason: ${f.why}. Standard: ${f.standard}. ${f.effect ? `Known effect: ${f.effect} (${f.source}).` : 'There is no reliable figure for the effect, so measure it here.'}`)))),
    h('h3', 'Approval'), h('p', 'Up to ₹10 lakh: NHAI Project Director. Up to ₹25 lakh: NHAI Regional Officer.'),
    h('div.paper-sign', blank('Site inspected by'), blank('Date of visit'), blank('Approved by'), blank('Work completed on'), h('div.stamp', h('span', 'Office stamp'))),
    h('p.paper-foot', 'The crash records point to the place. An engineer must visit before any work is ordered.'),
  ].filter(Boolean);
}

const WORD = { working: 'Fewer than expected', worse: 'More than expected', 'cannot tell': 'Cannot tell yet', 'not enough': 'Not enough to go on' };
export function workPanel(app) {
  const { road, spot, t, own } = app, start = clamp(app.workDone ?? spot.lit + 90 * DAY, spot.lit, Math.max(spot.lit, t));
  const out = h('div#verdict', { 'aria-live': 'polite' }), input = h('input#work-date', { type: 'date', min: isoDay(spot.lit), max: isoDay(t), value: isoDay(start), 'data-control': 'work-date' });
  const said = h('span', 'Work finished on');
  const judgeIt = () => {
    const done = parseDay(input.value); said.textContent = Number.isFinite(done) ? `Work finished on ${date(done)}` : 'Work finished on'; if (!Number.isFinite(done)) return fill(out, h('p', 'Pick the day the work was finished.')); app.setWork(done);
    const f = followUp(road, spot.i, done, t), top = Math.max(f.expected || 0, f.after || 0, 1);
    out.dataset.verdict = f.verdict; fill(out, h('p.verdict', WORD[f.verdict]), h('p#verdict-text', f.text), f.expected != null && h('div.bars', h('div', h('span', 'Expected if nothing had changed'), h('i', { style: `--w:${f.expected / top}` }), h('b', f.expected.toFixed(1))), h('div', h('span', `Recorded by ${date(t)}`), h('i.now', { style: `--w:${f.after / top}` }), h('b', num(f.after)))));
  };
  input.addEventListener('input', judgeIt); queueMicrotask(judgeIt);
  return { key: `work|${road.road}|${spot.id}|${t}`, state: spot.steady && spot.steady.t <= t ? 'steady' : 'flashing', sign: Number.isFinite(spot.at.km) ? kmSign(spot.at.km) : `No. ${spot.id + 1}`, title: 'Did the work help?', back: true,
    body: [h('p.lede', own ? 'Enter the day the work was finished, and the records that came after it will be weighed against what this stretch was heading for.' : 'No repair is on record here, so this is a what-if on old records: suppose work had finished on this day, and see how the check would have read.'), h('label.field', { for: 'work-date' }, said, input), out, h('p.small', 'A bad stretch usually has a quieter year next whatever anyone does. So the expected number is first pulled towards the ordinary stretches of this road, and only then compared with what was recorded.')] };
}
