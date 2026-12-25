// "Use your own register": a CSV goes in, stays in the browser, and comes out as lights. Every guess can be corrected and
// every row we could not use is counted with its reason.
import { h, num, plural, date } from './util.js';
import { icon } from './icons.js';
import { run } from './client.js';
import { parseCsv, guessColumns } from '../../engine/import.js';

export const SAMPLE = new URL('../../data/sample-register.csv', import.meta.url);
const FIELDS = [['road', 'Road'], ['km', 'Kilometre or chainage'], ['lat', 'Latitude'], ['lon', 'Longitude'], ['date', 'Date'], ['time', 'Time'], ['severity', 'How badly hurt'], ['deaths', 'People killed'], ['users', 'Who was involved'], ['how', 'Type of crash'], ['cause', 'Cause'], ['id', 'Record number']];
const WHY = { 'no usable position': 'no kilometre or map position we could read', 'no usable date': 'no date we could read, or a date that does not exist', 'no usable severity': 'no word for how badly anyone was hurt', 'no road name': 'no road name' };

export async function readFile(app, file) { return readText(app, await file.text(), file.name); }
export async function readSample(app) { const r = await fetch(SAMPLE); if (!r.ok) throw new Error('The sample could not be loaded.'); return readText(app, await r.text(), 'sample-register.csv', true); }
async function readText(app, text, name, sample = false) {
  const table = parseCsv(text); if (!table.columns.length || !table.rows.length) throw new Error('There are no rows in that file. It should be a CSV with one crash on each line and names on the first.');
  app.register = { table, map: guessColumns(table.columns), name, sample, result: null }; return count(app);
}
async function count(app) {
  const g = app.register, map = Object.fromEntries(Object.entries(g.map).filter(([, v]) => v != null && v !== ''));
  // The reader finds the "who" columns by their names, so a column picked by hand is given a name it knows.
  const columns = g.table.columns.map((c, i) => (i === map.users ? `Vehicle involved: ${c}` : c)); g.job?.stop(); g.job = run('register', { table: { columns, rows: g.table.rows }, map, name: 'Your road' }); g.result = await g.job; g.roads = g.result.roads.filter((r) => r.list.length > 1).sort((a, b) => b.list.length - a.list.length); app.useRegister(g.roads); return g;
}

export function registerPanel(app) {
  const g = app.register, file = h('input#register-file', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', class: 'sr', 'data-control': 'register-file' }), oops = h('p.oops#register-error', { role: 'alert', hidden: !app.registerError }, app.registerError || '');
  const take = async (job) => { app.registerError = null; try { await job; } catch (e) { if (e.message !== 'stopped') { app.registerError = e.message; } } app.refresh(true); };
  file.addEventListener('change', () => file.files[0] && take(readFile(app, file.files[0])));
  const pick = h('label.btn.btn--main', { for: 'register-file' }, g ? 'Choose another file' : 'Choose a CSV file'), sample = h('button.btn#try-sample', { type: 'button', 'data-action': 'sample', onclick: () => take(readSample(app)) }, 'Try the sample register'), dl = h('a.link#download-sample', { href: SAMPLE.href, download: 'sample-register.csv' }, 'Download the sample');
  if (!g?.result) return { key: 'register0', state: 'dark', sign: 'Yours', word: true, title: 'Use your own register', body: [h('p.lede', 'Bring the crash register as it is, with its own column names, its Indian dates and its chainage typed as 495+900, and it will be read here on your machine. Nothing is sent anywhere.'), h('div.acts', pick, file, sample), oops, dl, h('p.small', 'The register needs a road, a kilometre or a map position, a date, how badly anyone was hurt, and who was involved. Anything we guess wrong can be corrected in the next step.')] };
  const r = g.result, refused = Object.entries(r.refused), first = g.table.rows[0];
  const opts = (f) => h('select', { 'data-field': f, 'aria-label': `Column for ${f}`, onchange: (e) => { g.map[f] = e.target.value === '' ? null : +e.target.value; take(count(app)); } }, h('option', { value: '' }, 'not in this file'), g.table.columns.map((c, i) => h('option', { value: String(i), selected: g.map[f] === i }, c || `column ${i + 1}`)));
  return { key: `register|${g.name}|${JSON.stringify(g.map)}|${app.road?.road}`, state: 'dark', sign: 'Yours', word: true, title: g.sample ? 'The sample register' : g.name, body: [
    h('p.lede#register-read', `${plural(r.rows, 'row')} read, ${num(r.records.length)} of them usable.`, g.sample ? ' It is a cut of the real NH-2 records with a few mistakes typed in on purpose.' : ''), oops,
    h('ul.refused#refused', refused.map(([k, n]) => h('li', { 'data-reason': k, 'data-count': n }, h('b', num(n)), ` refused: ${WHY[k] || k}`)), r.repeats > 0 && h('li', { 'data-reason': 'repeats', 'data-count': r.repeats }, h('b', num(r.repeats)), ` left out because the same crash was typed twice`), !refused.length && !r.repeats && h('li', 'No row was refused and none was a repeat.')),
    g.roads.length ? h('section', h('h3', g.roads.length > 1 ? 'Roads in this register' : 'The road in this register'), h('ul.roads#register-roads', g.roads.slice(0, 40).map((x, i) => h('li', h('button', { type: 'button', 'data-road': `own:${i}`, 'aria-pressed': String(app.road === x), onclick: () => app.go({ road: `own:${i}`, panel: 'road' }) }, h('b', x.road), h('span', `${plural(x.list.length, 'crash', 'crashes')}, ${x.totals.amber} flashing, ${x.totals.steady} steady`), icon('go', 20)))))) : h('p.lede', 'No road could be drawn from this file yet. Check the columns below.'),
    h('section', h('h3', 'Which column is which'), h('p.small', 'These are our guesses. Change any of them and the road is counted again.'), h('div.map#column-map', FIELDS.map(([f, label]) => h('label', h('span', label), opts(f), h('em', g.map[f] != null ? first[g.map[f]] || 'empty in the first row' : ''))))),
    h('div.acts', pick, file, !g.sample && sample), dl] };
}
