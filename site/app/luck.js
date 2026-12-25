// "Could this be luck?" Keep every crash and its date, scatter the places, and count the lights again.
import { h, s, fill, num } from './util.js';
import { run } from './client.js';

const ROWS = [['flashing', 'Flashing', 'lamp.lamp--flashing'], ['steady', 'Steady', 'lamp.lamp--steady'], ['official', 'Official black spots', 'roundel']];
const seedsFrom = (n, base) => Array.from({ length: n }, (_, k) => ((base + k) * 7919 + 104729) % 2147483646 + 1);
let committed = null;

export function luckPanel(app) {
  const { road } = app, real = { flashing: road.totals.amber, steady: road.totals.steady, official: road.totals.black }, held = (app.luck?.road === road ? app.luck : (app.luck = { road, rounds: [], fake: null, seen: false }));
  const chart = h('div.luck#luck-chart'), say = h('div#luck-say', { 'aria-live': 'polite' }), count = h('p.small#luck-count'), go = h('button.btn.btn--main#luck-run', { type: 'button', 'data-action': 'luck-run' }), view = h('button.btn#luck-view', { type: 'button', 'data-action': 'luck-view', hidden: true });
  const avg = (k) => held.rounds.reduce((a, r) => a + r[k], 0) / held.rounds.length;
  const face = () => { go.textContent = held.job ? 'Stop' : held.rounds.length ? 'Scatter 20 more times' : 'Scatter them 20 times'; view.hidden = !held.fake || !!held.job; view.textContent = held.seen ? 'Back to the real road' : 'Look at a scattered road'; view.setAttribute('aria-pressed', String(held.seen)); };
  const paint = () => {
    const top = Math.max(20, ...ROWS.flatMap(([k]) => [real[k], ...held.rounds.map((r) => r[k])])), max = Math.ceil(top / 20) * 20, W = 372, x = (v) => 8 + (v / max) * (W - 16);
    fill(chart, ...ROWS.map(([k, name, cls]) => {
      const seen = new Map(), marks = held.rounds.map((r) => { const v = r[k], n = seen.get(v) || 0; seen.set(v, n + 1); return s('circle', { cx: x(v), cy: 46 - 3 - Math.min(n, 6) * 5.4, r: 2.9, class: 'lk-dot' }); });
      const lab = s('text', { x: Math.min(W - 44, Math.max(4, x(real[k]) - 18)), y: 11, class: 'lk-real' }); lab.textContent = `${real[k]} real`;
      return h('div.luck-row', { 'data-row': k, 'data-real': real[k], 'data-random': held.rounds.length ? avg(k).toFixed(1) : '' }, h('p', h(`i.${cls}`), h('b', name), held.rounds.length > 0 && h('span', `${avg(k).toFixed(1)} by luck`)), s('svg', { viewBox: `0 0 ${W} 50`, role: 'img', 'aria-label': `${name}: ${real[k]} on the real road${held.rounds.length ? `, ${avg(k).toFixed(1)} on average when scattered` : ''}` }, s('line', { x1: 8, x2: W - 8, y1: 47, y2: 47, class: 'lk-base' }), ...marks, ...[...seen].map(([v, n]) => { const hit = s('rect', { x: x(v) - 5, y: 12, width: 10, height: 36, class: 'lk-hit' }), tip = s('title'); tip.textContent = `${n} of ${held.rounds.length} scattered roads had ${v}`; hit.append(tip); return hit; }), s('line', { x1: x(real[k]), x2: x(real[k]), y1: 15, y2: 47, class: 'lk-line' }), lab));
    }), h('p.luck-axis', h('span', '0'), h('span', `${max} places`)));
    count.textContent = held.rounds.length ? `Each dot is one scattered road, ${held.rounds.length} so far, counted by the same engine in this browser.` : 'Nothing has been scattered yet. The lines show the real road.';
    if (held.rounds.length < 5) return say.replaceChildren(); const f = avg('flashing') / Math.max(1, real.flashing), st = avg('steady'), o = avg('official');
    fill(say, h('p', f > 0.7 ? `Luck lights about as many flashing places as the real road does, which is why flashing only ever asks for a visit.` : `The real road flashes in more places than luck would light.`), h('p', real.steady > 3 * st && real.steady >= 3 ? `Steady is a different matter: luck gives ${st.toFixed(1)} on average where this road has ${real.steady}, so a steady light is worth spending on.` : `Even steady lights are few here, so read them with care.`), h('p', o > real.official ? `Luck makes ${o.toFixed(0)} official black spots against ${real.official} real ones. With this many crashes the official rule can be met by chance, so meeting it does not by itself show that a place is unusual.` : `The official rule finds ${real.official} places here against ${o.toFixed(1)} by luck.`));
    if (committed && !app.own) { const c = committed[road.road]; if (c) say.append(h('p.small', `Our committed run of ${committed.rounds} rounds gave ${c.flashing.places_if_random} flashing, ${c.steady.places_if_random} steady and ${c.official.places_if_random} official.`)); }
  };
  const stop = () => { held.job?.stop(); held.job = null; };
  const start = async (n = 20) => {
    app.pause(); app.toEnd(); held.fake = null; held.seen = true; const base = held.rounds.length + 1; held.job = run('luck', { road: { road: road.road, km: road.km, list: road.list }, seeds: seedsFrom(n, base) }, (m) => { held.rounds.push(m.counts); if (m.fake) { held.fake = m.fake; if (app.panel === 'luck') app.showFake(m.fake); } if (app.panel === 'luck') paint(); }); face();
    try { await held.job; } catch (e) { if (e.message !== 'stopped') count.textContent = e.message; } held.job = null; held.seen = false; if (app.panel === 'luck') { app.showFake(null); face(); }
  };
  go.addEventListener('click', () => { if (held.job) { stop(); held.seen = false; app.showFake(null); face(); } else start(); });
  view.addEventListener('click', () => { held.seen = !held.seen; app.showFake(held.seen ? held.fake : null); face(); });
  fetch(new URL('../../bench/results-shuffle.json', import.meta.url)).then((r) => r.json()).then((j) => { committed = j; if (held.rounds.length >= 5) paint(); }).catch(() => {});
  paint(); face(); if (app.autorun) { app.autorun = false; queueMicrotask(() => start()); }
  const can = Number.isFinite(road.list[0]?.km);
  return { key: `luck|${road.road}`, state: 'dark', sign: 'Luck?', word: true, title: 'Could this be luck?', leave: () => { stop(); held.seen = false; app.showFake(null); },
    body: can ? [h('p.lede', `Take the same ${num(road.list.length)} crashes with the same dates and the same people, throw them down anywhere along this road, and count the lights again. Whatever still lights up is luck.`), h('div.acts', go, view), chart, count, say] : [h('p.lede', 'This register has map positions instead of kilometres, and the scatter needs a line of kilometres to throw the crashes along.')] };
}
