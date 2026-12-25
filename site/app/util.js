// Small shared helpers: dates in words, Indian digit grouping, safe DOM building.
export const DAY = 86400000;
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const group = new Intl.NumberFormat('en-IN');
export const date = (t) => long.format(t);
export const dateShort = (t) => short.format(t);
export const num = (n) => group.format(n);
export const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
export const parseDay = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? Date.parse(s) : NaN);
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const kmText = (km) => String(Math.round(km * 1000) / 1000);
export const kmSign = (km) => (Math.round(km * 100) / 100).toFixed(2);

/** h('p.note', {onclick}, 'text', node). Text always goes in as text, because names can come from someone's CSV. */
export function h(spec, ...rest) {
  const parts = spec.split(/(?=[.#])/), el = document.createElement(parts[0]);
  for (const p of parts.slice(1)) p[0] === '#' ? (el.id = p.slice(1)) : el.classList.add(p.slice(1));
  for (const r of rest.flat(Infinity)) {
    if (r == null || r === false) continue;
    if (r instanceof Node) el.append(r);
    else if (typeof r === 'object') for (const [k, v] of Object.entries(r)) { if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style') el.style.cssText = v; else if (k in el && !k.includes('-') && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
    else el.append(String(r));
  }
  return el;
}
/** replaceChildren that ignores the false and null left behind by a && b. */
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false && k !== true));
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kids) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v); el.append(...kids.filter(Boolean)); return el; }

export const WHO = { pedestrian: 'someone on foot', cyclist: 'a cyclist', 'two-wheeler': 'a two-wheeler rider', car: 'a car', truck: 'a truck', bus: 'a bus', 'three-wheeler': 'a three-wheeler', tractor: 'a tractor' };
export const HARM = { fatal: 'death', serious: 'grievous injury', minor: 'minor injury', none: 'no injury' };
const HOW = { 'head-on': 'head-on', 'rear-end': 'rear-end', 'side-swipe': 'side-swipe', 'right-turn': 'right turn', skidding: 'skidding', overturning: 'overturning', 'hit pedestrian': 'pedestrian hit', 'hit cyclist': 'cyclist hit', other: null };
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const who = (r) => list((r.users || []).map((u) => WHO[u] || u)) || 'road user not recorded';
export const how = (r) => HOW[r.how] ?? (r.how && r.how !== 'other' ? r.how : null);
export const hour = (r) => (r.hour == null ? null : `about ${String(r.hour).padStart(2, '0')}:00`);
export const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** "NH-2 Barwa-Adda–Panagarh" -> { short: 'NH-2', from: 'Barwa-Adda', to: 'Panagarh' } */
export function roadName(name) { const m = /^(\S+)\s+(.+)–(.+)$/.exec(name); return m ? { short: m[1], from: m[2], to: m[3], full: `${m[1]}, ${m[2]} to ${m[3]}` } : { short: name, from: null, to: null, full: name }; }
