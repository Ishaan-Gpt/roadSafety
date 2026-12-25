// The dossier: one stretch, seen from the date on the timeline. Everything dated later is left out, including the parts
// the engine already knows (when it went steady, when the official rule was met, what happened next).
import { h, s, fill, DAY, num, date, dateShort, kmSign, plural, who, how, hour, HARM, cap, isoDay, parseDay, clamp } from './util.js';
import { icon, whoIcon } from './icons.js';
import { analyse, sheet } from '../../engine/analyse.js';
import { followUp } from '../../engine/followup.js';
import { judge, isExposed, AMBER } from '../../engine/amber.js';
import { APPROVAL } from '../../engine/fixes.js';
import { gap, isSerious } from '../../engine/records.js';

/** The same spot with nothing in it that came after day t. */
export function asOf(road, spot, t) {
  const steady = spot.steady && spot.steady.t <= t ? spot.steady : null, later = spot.later.filter((r) => r.date <= t), black = spot.black && spot.black <= t ? spot.black : null;
  let meaning = spot.meaning;
  if (spot.steady && !steady) meaning = road.flashingText ||= road.spots.find((p) => !p.steady)?.meaning ?? analyse(road.list.filter((r) => r.date <= spot.lit), { [road.road]: road.km })[0].spots.find((p) => p.at.id === spot.at.id)?.meaning ?? '';
  return { ...spot, steady, black, lead: black && black > spot.lit ? Math.round((black - spot.lit) / DAY) : null, later, laterSerious: later.filter(isSerious), laterDeaths: later.reduce((n, r) => n + (r.deaths || 0), 0), meaning };
}
const words = (text) => text.replace(/\d{4}-\d{2}-\d{2}/g, (d) => date(Date.parse(d)));
const crashLine = (r) => h('li.crash', { 'data-record': r.id }, icon(whoIcon(r), 24), h('div', h('p', h('b', dateShort(r.date)), hour(r) ? `, ${hour(r)}` : ''), h('p.sub', `${cap(who(r))}${how(r) ? `, ${how(r)}` : ''}. ${cap(HARM[r.severity])}${r.deaths > 1 ? `s, ${r.deaths} people` : ''}.`), h('p.ref', [Number.isFinite(r.km) && `km ${kmSign(r.km)}`, r.id != null && `record ${r.id}`].filter(Boolean).join(' · '))));

/** This place on its own line of time: marks for crashes, amber for the light, black for the official rule. */
function strip(road, spot, v, t) {
  const W = 372, H = 74, y = 36, x = (d) => 6 + ((d - road.start) / (road.end - road.start || 1)) * (W - 12), near = road.near[spot.i].map((j) => road.list[j]).filter((r) => r.date <= t), g = [], used = [];
  g.push(s('line', { x1: 6, x2: x(t), y1: y, y2: y, class: 'st-road' }), s('line', { x1: x(t), x2: W - 6, y1: y, y2: y, class: 'st-ahead' }));
  if (v.lead) g.push(s('rect', { x: x(v.lit), y: y - 3, width: Math.max(2, x(v.black) - x(v.lit)), height: 6, class: 'st-lead' }));
  for (const r of near) { const ex = isExposed(r), xx = x(r.date); let k = 0; while (used.some((q) => q.ex === ex && q.k === k && Math.abs(q.x - xx) < 6)) k++; used.push({ ex, k, x: xx }); const yy = ex ? y - 10 - k * 7 : y + 9 + k * 6; g.push(r.severity === 'fatal' ? s('rect', { x: xx - 3, y: yy - 3, width: 6, height: 6, class: ex ? 'mk' : 'mk mk--o' }) : ex ? s('circle', { cx: xx, cy: yy, r: r.severity === 'serious' ? 3 : 1.8, class: 'mk' }) : s('rect', { x: xx - 1, y: yy - (r.severity === 'serious' ? 2.6 : 1.4), width: 2, height: r.severity === 'serious' ? 5.2 : 2.8, class: 'mk mk--o' })); }
  g.push(s('circle', { cx: x(v.lit), cy: y, r: 6, class: 'st-lit' })); if (v.black) g.push(s('circle', { cx: x(v.black), cy: y, r: 6, class: 'st-black' }));
  for (let yr = new Date(road.start).getUTCFullYear(); yr <= new Date(road.end).getUTCFullYear(); yr++) { const tx = s('text', { x: clamp(x(Date.UTC(yr, 0, 1)), 6, W - 30), y: H - 3, class: 'st-year' }); tx.textContent = yr; g.push(tx); }
  const said = `${plural(near.length, 'crash', 'crashes')} within 250 m up to ${date(t)}. Light on ${date(v.lit)}${v.black ? `, official rule met ${date(v.black)}` : ''}.`;
  return h('figure.strip', s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': said }, ...g), h('figcaption', h('span', h('i.k.k--lit'), 'light'), v.black && h('span', h('i.k.k--black'), 'official rule'), h('span', h('i.k.k--dot'), 'on foot or two wheels'), h('span', h('i.k.k--bar'), 'others')));
}
function official(road, v, t) {
  if (v.lead) return [h('strong', `${num(v.lead)} days ahead of the official rule`), `, which was met here on ${date(v.black)}.`];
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
      strip(road, spot, v, t), h('p.ahead#ahead', ...official(road, v, t)), h('p#summary', v.summary), h('p#meaning', words(v.meaning)), v.steady && gap(v.steady.at, spot.at) > 1 && Number.isFinite(v.steady.at.km) && h('p.small', `The steady count is taken over the 500 m around km ${kmSign(v.steady.at.km)}, a few steps from where the light first came on.`),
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

const WORD = { working: 'It is working', worse: 'It got worse', 'cannot tell': 'Cannot tell yet', 'not enough': 'Not enough to go on' };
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
