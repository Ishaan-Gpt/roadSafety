// "Check our numbers": run the Indian benchmark again here and hold every value against the file in the repository.
import { h, num, fill } from './util.js';
import { icon } from './icons.js';
import { run } from './client.js';

const ROAD = { nh2: 'NH-2, Barwa-Adda to Panagarh', nh9: 'NH-9, Pune to Solapur' };
const LINES = [
  ['crashes', 'Crashes on the road'], ['serious_exposed', 'That killed or badly hurt someone on foot or two wheels'], ['flashing.places', 'Places that flashed'], ['flashing.serious_after', 'Serious walker and rider crashes there afterwards'], ['flashing.share_after', 'As a share of all on the road, %'],
  ['stake.0.deaths', 'Deaths in those crashes'], ['flashing.again_within_a_year', 'Flashing places hit again within a year'], ['flashing.with_a_full_year', 'Out of those with a full year on record'], ['steady.places', 'Places that went steady'], ['steady.times_road_average', 'Steady places against the road’s average rate, times'],
  ['official.places', 'Official black spots'], ['official.serious_after', 'Serious walker and rider crashes there afterwards'], ['official.times_road_average', 'Official black spots against the average rate, times'], ['earlier.amber_first', 'Black spots where amber came first'], ['earlier.median_days', 'Median days ahead'],
];
const show = (v) => (typeof v === 'number' ? num(v) : v == null ? 'none' : String(v));
const row = (label, l) => h(`tr${l.same ? '' : '.bad'}`, { 'data-path': l.path.join('.'), 'data-same': String(l.same) }, h('th', { scope: 'row' }, label), h('td', show(l.theirs)), h('td', show(l.ours)), h('td', icon(l.same ? 'tick' : 'cross', 18), h('span.sr', l.same ? 'match' : 'differs')));
const head = () => h('thead', h('tr', h('th', { scope: 'col' }, h('span.sr', 'Line')), h('th', { scope: 'col' }, 'In the file'), h('th', { scope: 'col' }, 'Just now'), h('th', { scope: 'col' }, h('span.sr', 'Result'))));

export function checkPanel(app) {
  const out = h('div#recheck', { 'aria-live': 'polite' }), again = h('button.btn.btn--main#recheck-run', { type: 'button', 'data-action': 'recheck' }, 'Run it again');
  const start = async () => {
    app.recheck = null; again.disabled = true; out.dataset.state = 'running'; const log = h('p.small', 'Reading the crash records'); fill(out, h('p.verdict', 'Counting'), log);
    try { app.recheck = await run('recheck', {}, (n) => { log.textContent = n.line; }); paint(); } catch (e) { out.dataset.state = 'failed'; fill(out, h('p.verdict', 'Could not run'), h('p', e.message)); }
    again.disabled = false;
  };
  const paint = () => {
    const { lines, ms } = app.recheck, bad = lines.filter((l) => !l.same), good = lines.length - bad.length, at = new Map(lines.map((l) => [l.path.join('.'), l])); out.dataset.state = bad.length ? 'mismatch' : 'match'; out.dataset.matched = good; out.dataset.total = lines.length;
    fill(out, h('p.verdict', `${num(good)} of ${num(lines.length)}`), h('p', bad.length ? `${num(bad.length)} values differ from the file in the repository. They are listed first.` : `Every value in the committed file came out the same in this browser, in ${num(ms)} milliseconds.`),
      bad.length > 0 && h('table.lines', head(), h('tbody', bad.slice(0, 60).map((l) => row(l.path.join(' '), l)))),
      ...Object.entries(ROAD).map(([k, name]) => h('section', h('h3', name), h('table.lines', head(), h('tbody', LINES.map(([p, label]) => at.has(`${k}.${p}`) && row(label, at.get(`${k}.${p}`))))))),
      h('details', h('summary', `All ${num(lines.length)} values, one by one`), h('table.lines.lines--all', head(), h('tbody', lines.map((l) => row(l.path.join(' ').replaceAll('_', ' '), l))))));
  };
  again.addEventListener('click', start); if (app.recheck) paint(); else queueMicrotask(start);
  return { key: 'check', state: 'dark', sign: 'Check', word: true, title: 'Check our numbers', body: [h('p.lede', 'Both Indian highways are being counted again from the raw records on your own machine, and each result is held against the file we committed.'), out, h('div.acts', again), h('p.small', 'The British results come from 2,90,255 records, too many to send to a browser. The script that repeats them is bench/run.mjs.')] };
}
