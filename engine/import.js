// Read a crash register as it really arrives: any column names, Indian dates, chainage typed as 423+760, words or codes for
// severity. Rows we cannot use are counted with the reason, never dropped in silence.
import { dedupe, problem } from './records.js';

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, ''), sep = ((s.split('\n')[0] || '').match(/;|\t|,/g) || [',']).sort((a, b, l = s.split('\n')[0]) => l.split(b).length - l.split(a).length)[0];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows;
  return { columns: head.map((h) => h.trim()), rows: body.filter((r) => r.some((c) => c.trim())).map((r) => head.map((_, i) => (r[i] ?? '').trim())) };
}

const LOOK = {
  id: /^(id|fir|sr|sl|accident.?(id|index|no)|crash.?id|case)/i, road: /road.?(name|no|number)|highway|^nh$|^road$|route/i, km: /chain|^km$|kilomet|\bkm\b/i,
  lat: /^lat/i, lon: /^(lon|lng)/i, date: /date/i, time: /time|hour/i, severity: /sever|injury.?type|classification/i, deaths: /fatal|death|killed|died/i,
  users: /vehicle|victim|road.?user|involved|user/i, how: /nature|collision.?type|manner|type.?of.?(accident|crash|collision)/i, cause: /cause|reason/i,
};
/** Guess which column is which. The person can correct any of it on screen. */
export function guessColumns(columns) {
  const map = {}, used = new Set();
  for (const [field, re] of Object.entries(LOOK)) { const i = columns.findIndex((c, k) => !used.has(k) && re.test(c) && !(field === 'km' && /side/i.test(c))); if (i >= 0) { map[field] = i; used.add(i); } }
  return map;
}

export function readDate(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return check(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/.exec(s); // day first, as Indian registers write it
  if (m) return check(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  if (/^\d{5}(\.\d+)?$/.test(s)) return Date.UTC(1899, 11, 30) + Math.floor(+s) * 86400000; // an Excel day number
  return NaN;
}
const check = (y, m, d) => { const t = Date.UTC(y, m - 1, d), x = new Date(t); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? t : NaN; };
export function readKm(s) {
  const m = /^(?:km\.?\s*)?(\d+)\s*[+/]\s*(\d{1,3})$/i.exec(s);
  if (m) return +m[1] + +m[2].padEnd(3, '0') / 1000;
  const v = parseFloat(String(s).replace(/^km\.?\s*/i, ''));
  return v > 10000 ? v / 1000 : v;
}
export function readSeverity(s) {
  const t = String(s).toLowerCase();
  if (/^1$|fatal(?!.*non)|death|killed|dead/.test(t) && !/non.?fatal/.test(t)) return 'fatal';
  if (/^2$|griev|serious|major/.test(t)) return 'serious';
  if (/^3$|minor|slight|simple/.test(t)) return 'minor';
  if (/^4$|no.?injur|damage|none|property/.test(t)) return 'none';
  return null;
}
const USERS = [['pedestrian', /pedestr|walker|on foot/], ['cyclist', /(^|[^r])cyclist|bi?cycle|\bcycle/], ['two-wheeler', /two.?wheel|2.?w|motor.?cycl|scooter|moped|bike/], ['truck', /truck|lorry|lcv|hcv|mav|trailer|tanker/], ['bus', /bus/], ['three-wheeler', /auto|three.?wheel|3.?w|rickshaw/], ['tractor', /tractor/], ['car', /car|jeep|van|suv|taxi/]];
export function readUsers(...cells) {
  const t = cells.join(' ').toLowerCase().replace(/motor.?cycl\w*/g, 'two-wheeler');
  return USERS.filter(([, re]) => re.test(t)).map(([u]) => u);
}
const HOW = [['hit pedestrian', /pedestr/], ['head-on', /head.?on/], ['rear-end', /rear/], ['side-swipe', /side|brush/], ['right-turn', /right.?turn|turning/], ['skidding', /skid/], ['overturning', /overturn|toppl|fell/]];

/** Rows and a column map in, clean records and an honest account of the rest out. */
export function toRecords({ columns, rows }, map, name = 'Your road') {
  const get = (r, f) => (map[f] == null ? '' : r[map[f]] ?? ''), refused = {}, good = [], all = columns.map((c, i) => (LOOK.users.test(c) ? i : -1)).filter((i) => i >= 0);
  const first = rows.find((r) => parseFloat(get(r, 'lat'))), lat0 = first ? parseFloat(get(first, 'lat')) : 0;
  for (const r of rows) {
    const how = get(r, 'how'), users = readUsers(...all.map((i) => r[i]), how), la = parseFloat(get(r, 'lat')), lo = parseFloat(get(r, 'lon')), km = readKm(get(r, 'km'));
    const rec = { road: get(r, 'road') || name, date: readDate(get(r, 'date')), hour: /^\d{1,2}/.test(get(r, 'time')) ? +/^\d{1,2}/.exec(get(r, 'time'))[0] : null, severity: readSeverity(get(r, 'severity')), deaths: parseInt(get(r, 'deaths'), 10) || 0,
      users, how: (HOW.find(([, re]) => re.test(how.toLowerCase())) || ['other'])[0], cause: /speed/i.test(get(r, 'cause')) ? 'speeding' : /drunk|drink|alcohol/i.test(get(r, 'cause')) ? 'drink-driving' : 'other' };
    if (map.id != null && get(r, 'id')) rec.id = get(r, 'id');
    if (Number.isFinite(km)) rec.km = km; else if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && (la || lo)) { rec.x = lo * 111320 * Math.cos((lat0 * Math.PI) / 180); rec.y = la * 110574; }
    if (!rec.severity && rec.deaths > 0) rec.severity = 'fatal';
    if (rec.severity === 'fatal' && !rec.deaths) rec.deaths = 1;
    const why = problem(rec);
    if (why) refused[why] = (refused[why] || 0) + 1; else good.push(rec);
  }
  const { kept, dropped } = dedupe(good.map((r) => ({ ...r, time: r.hour, tags: { u: r.users.join('+'), h: r.how } })));
  return { records: kept, refused, repeats: dropped, rows: rows.length };
}
