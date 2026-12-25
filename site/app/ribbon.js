// The painted road map. The land is painted once per season by land.js and never touched again; over it stand the things
// that change with the date: chalk marks for crashes, the lights, the official roundels and the kilometre stones.
import { h, clamp, calm, date, kmSign, who, how, hour, HARM, cap } from './util.js';
import { isExposed } from '../../engine/amber.js';
import { fold } from './path.js';
import { SEASONS, season, paint as paintLand } from './land.js';
import { stone as paintStone, rnd } from './paint.js';

const MOVE = 620, OPEN = 1250, CHALK = '#f0f1e6', TILE = 220, NEAR = 1.55;
const inout = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), px = (v) => `${v.toFixed(1)}px`;

export class Ribbon {
  constructor(root, { onPick, onLight }) {
    this.root = root; this.onPick = onPick; this.onLight = onLight; this.t = -Infinity; this.shown = 0; this.drawn = 0; this.sel = null; this.zoom = 1;
    this.seasons = Object.fromEntries(SEASONS.map((n) => [n, h('canvas.rb-season', { 'aria-hidden': 'true', 'data-season': n })])); this.have = new Set();
    this.bare = h('canvas.rb-bare', { 'aria-hidden': 'true', hidden: true }); this.chalk = h('div.rb-marks', { 'aria-hidden': 'true' }); this.hits = h('div.rb-hits', { 'aria-hidden': 'true' }, Array.from({ length: 24 }, () => h('i'))); this.tiles = new Map(); this.next = 0;
    this.blacks = h('div.rb-blacks', { 'aria-hidden': 'true' }); this.stones = h('div.rb-stones', { 'aria-hidden': 'true' }); this.pools = h('div.rb-pools', { 'aria-hidden': 'true' });
    this.lights = h('div.rb-lights', { role: 'listbox', 'aria-label': 'Lights on this road', 'aria-orientation': 'horizontal' });
    this.probe = h('div.rb-probe', { hidden: true }); this.flagText = h('b'); this.flagArt = h('canvas'); this.flagLamp = h('canvas.rb-flag-lamp'); this.flag = h('div.rb-flag', { hidden: true, 'aria-hidden': 'true' }, this.flagArt, this.flagLamp, this.flagText); this.tip = h('div.rb-tip', { hidden: true, role: 'status' });
    this.world = h('div.rb-world', Object.values(this.seasons), this.bare, this.pools, this.chalk, this.hits, this.blacks, this.lights, this.stones, this.probe, this.flag); root.append(this.world, this.tip);
    this.world.addEventListener('pointermove', (e) => this.hover(e)); this.world.addEventListener('pointerleave', () => { this.tip.hidden = true; });
    this.world.addEventListener('click', (e) => { if (e.target.closest('.light')) return; const k = this.kmAt(e); if (k != null) this.onPick(k); });
    this.lights.addEventListener('keydown', (e) => this.keys(e));
    let wait = 0; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== this.seenW || (!this.tall && innerHeight !== this.seenH)) this.layout(); }, 160); });
    this.stats = { frames: 0, ms: 0, worst: 0 };
  }

  /** `keep` holds the road still, so a shuffled copy of the same crashes can be compared with the real one. */
  set(road, { keep = false } = {}) {
    const old = keep && this.pos ? this.pos : null; this.road = road; this.exposed = road.list.map(isExposed); this.plan = !Number.isFinite(road.list[0]?.km); if (!keep) this.path = null; this.layout(old, keep);
  }

  /** Measure the space the page leaves us, fold the road into it, then place everything that belongs to it. */
  layout(old = null, keep = false) {
    const { road } = this; if (!road) return; const phone = innerWidth < 1000; this.tall = phone; this.seenW = innerWidth; this.seenH = innerHeight;
    const vw = document.documentElement.clientWidth, vh = innerHeight, u = (this.u = phone ? clamp(vw / 460, 0.8, 1.1) : Math.min(vw / 1440, vh / 900)), W = (this.w = vw);
    if (!(keep && this.path)) {
      const stone = document.querySelector('#stone'), foot = phone ? 0 : document.querySelector('#timeline').offsetHeight - 28 * u, right = phone ? W - 30 : W - (stone.offsetWidth + 96 * u), lights = this.plan ? [] : road.spots.map((p) => [p.at.km, 1 + road.spots.filter((q) => Math.abs(q.at.km - p.at.km) < 3).length]);
      const len = this.plan ? 0 : road.km[1] - road.km[0]; let H = vh, box;
      if (phone) { const rows = clamp(Math.round((len * 31) / (W * 1.02)), 3, 26); H = this.plan ? vh : 300 + rows * 122 * u + 300; box = { x0: 32, x1: right, y0: 322, y1: H - 340, rowsFrom: rows, rowsTo: rows, startFrom: W * 0.58, startTo: W * 0.68, wide: 6 }; }
      else { const most = clamp(Math.ceil((len * 56) / 1000), 1, 8); box = { x0: 46 * u, x1: right, y0: 172 * u, y1: H - foot - 104 * u, rowsFrom: Math.max(1, Math.min(4, most)), rowsTo: clamp(most, 1, 5), startFrom: 645 * u, startTo: 770 * u, wide: 21 }; if (box.rowsTo < 3) box.y1 = box.y0 + (box.rowsTo - 1) * 270 * u; if (len > 230) box.rowsTo = clamp(Math.round(len / 40), 5, 7); }
      this.h = H; this.path = this.plan ? null : fold({ W, H, u, km: road.km, busy: lights, ...box });
      if (this.path) { const s = this.path.pitch ? clamp(this.path.pitch / (u * 128), 0.62, 1) : 1; Object.assign(this.path, { half: 13 * u * s, shoulder: 11 * u * s, k: s, dash: { len: 0.25 * this.path.ppk, off: (road.km[0] % 0.5) * this.path.ppk } }); }
      this.calmAt = phone ? { x: W * 0.4, y: 90, rx: W * 0.95, ry: 238 } : { x: 150 * u, y: 84 * u, rx: 575 * u, ry: 262 * u };
      this.world.style.cssText = `width:${W}px;height:${H}px`; this.root.style.height = phone ? `${H}px` : ''; this.root.style.setProperty('--u', px(u * (this.path?.k ?? 1)));
      this.k = devicePixelRatio || 1; this.wipe();
      this.paintLand(); this.drawStones();
    }
    this.place(); if (old && old.length === this.pos.length && !calm.matches) { this.from = old; this.moveAt = performance.now(); } else this.from = null;
    this.buildLights(); this.show(this.t, { force: true }); this.view(true);
  }

  // ---- the land
  paintLand() {
    const { w: W, h: H, u, path: R } = this, dpr = devicePixelRatio || 1, k = Math.min(this.tall ? dpr : dpr * 1.3, 2.2, Math.sqrt(5.4e6 / (W * H))), id = (this.job = (this.job || 0) + 1), first = !this.have.size;
    this.worker?.terminate(); this.have.clear(); const now = season(this.want ?? (Number.isFinite(this.t) ? this.t : this.road.end)), need = [...new Set([SEASONS[now.mix > 0.5 ? now.to : now.from], ...(now.mix > 0.02 && now.mix < 0.98 ? [SEASONS[now.from], SEASONS[now.to]] : [])])], names = [...new Set([...need, ...SEASONS])], opens = first && !calm.matches && !this.opened && R;
    let seen = false; try { seen = sessionStorage.getItem('amber-spot-opened') === '1'; } catch { /* private window */ } const bare = opens && !seen ? names[0] : null; if (!bare) this.opened = true;
    const opts = { W, H, u, k, seed: 11, calm: this.calmAt, road: R && { X: R.X, Y: R.Y, n: R.n, step: R.step, total: R.total, s0: R.s0, half: R.half, shoulder: R.shoulder, dash: R.dash } };
    this.ready = new Promise((ok) => {
      const take = (m) => { if (id !== this.job || m.done) return; const cv = m.bare ? this.bare : this.seasons[m.name]; cv.width = m.bitmap.width; cv.height = m.bitmap.height; cv.getContext('2d').drawImage(m.bitmap, 0, 0); m.bitmap.close?.(); if (m.bare) { cv.hidden = false; return; } this.have.add(m.name); this.tint(); if (need.every((n) => this.have.has(n))) ok(); };
      try { if (typeof OffscreenCanvas === 'undefined') throw 0; const w = (this.worker = new Worker(new URL('./land-worker.js', import.meta.url), { type: 'module' })); w.onmessage = ({ data }) => take(data); w.onerror = () => { w.terminate(); this.byHand(names, bare, opts, take); }; w.postMessage({ names, bare, ...opts }); } catch { this.byHand(names, bare, opts, take); }
    });
  }
  /** Browsers without a canvas in workers paint on the page instead, one season per idle moment. */
  byHand(names, bare, opts, take) { const make = (w, hh) => Object.assign(document.createElement('canvas'), { width: w, height: hh }), o = { ...opts, make }, todo = [...(bare ? [[bare, true]] : []), ...names.map((n) => [n, false])], id = this.job; const go = () => { const j = todo.shift(); if (!j || id !== this.job) return; const b = make(Math.round(o.W * o.k), Math.round(o.H * o.k)); paintLand(b.getContext('2d'), Object.assign(o, { name: j[0], bare: j[1] })); take({ name: j[0], bare: j[1], bitmap: b }); setTimeout(go, 30); }; go(); }
  /** Two seasons over one another, as far between them as the day is. Only opacity moves, so playing costs nothing. */
  tint() {
    if (!this.have.size || !Number.isFinite(this.t)) return; const s = season(this.t); let a = SEASONS[s.from], b = SEASONS[s.to], m = s.mix; if (!this.have.has(a)) { a = this.have.has(b) ? b : [...this.have][0]; m = a === b ? 0 : m; } if (!this.have.has(b)) { b = a; m = 0; }
    for (const n of SEASONS) { const st = this.seasons[n].style, v = n === a ? 1 : n === b ? m : 0, z = n === b && a !== b ? '1' : '0'; if (st.zIndex !== z) st.zIndex = z; const q = (Math.round(v * 28) / 28).toFixed(3); if (this.seasons[n].dataset.v !== q) { this.seasons[n].dataset.v = q; st.opacity = q; st.visibility = v > 0.002 ? 'visible' : 'hidden'; } } this.root.dataset.season = m > 0.5 ? b : a;
  }
  /** Once per visit the road is painted along its length, and the stones and lights come up behind the brush. */
  async open() {
    await this.ready; if (this.opened || this.bare.hidden || !this.path) { this.opened = true; this.bare.hidden = true; return; } this.opened = true; try { sessionStorage.setItem('amber-spot-opened', '1'); } catch { /* private window */ }
    const { path: R, bare, world } = this, c = bare.getContext('2d'), k = bare.width / this.w, wide = (R.half * 2 + R.shoulder + 44 * this.u) * k; for (const el of world.querySelectorAll('[data-s]')) el.style.setProperty('--d', `${Math.round((el.dataset.s / R.total) * OPEN * 0.94)}ms`); world.classList.add('is-opening'); document.body.classList.add('is-opening');
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = wide; let i = 0, over = false; const t0 = performance.now(), end = () => { if (over) return; over = true; bare.hidden = true; bare.width = bare.height = 1; world.classList.remove('is-opening'); document.body.classList.remove('is-opening'); removeEventListener('pointerdown', end, true); removeEventListener('keydown', end, true); };
    addEventListener('pointerdown', end, true); addEventListener('keydown', end, true);
    const step = (now) => { if (over) return; const p = clamp((now - t0) / OPEN, 0, 1), to = Math.min(R.n - 1, Math.round((p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2) * (R.n - 1))); if (to > i) { c.beginPath(); c.moveTo(R.X[Math.max(0, i - 2)] * k, R.Y[Math.max(0, i - 2)] * k); for (let j = i; j <= to; j += 3) c.lineTo(R.X[j] * k, R.Y[j] * k); c.lineTo(R.X[to] * k, R.Y[to] * k); c.stroke(); i = to; } if (p < 1) requestAnimationFrame(step); else { bare.style.opacity = '0'; setTimeout(end, 220); } }; requestAnimationFrame(step);
  }

  // ---- what stands on it
  place() {
    const { road, u } = this, L = road.list, pos = (this.pos = new Float32Array(L.length * 2)), ang = (this.ang = new Float32Array(L.length)); this.pitch = 4.3 * u;
    if (this.plan) { const xs = L.map((r) => r.x), ys = L.map((r) => r.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), left = this.tall ? 30 : 90 * u, right = this.tall ? this.w - 30 : this.w - document.querySelector('#stone').offsetWidth - 110 * u, top = this.tall ? 260 : 270 * u, foot = this.h - (this.tall ? 260 : 170 * u), k = (this.scale = Math.min((right - left) / Math.max(500, b - a), (foot - top) / Math.max(500, d - c))), ox = (left + right - (b - a) * k) / 2, oy = (top + foot + (d - c) * k) / 2; this.spotXY = (r) => [ox + (r.x - a) * k, oy - (r.y - c) * k]; L.forEach((r, i) => { const p = this.spotXY(r); pos[i * 2] = p[0]; pos[i * 2 + 1] = p[1]; }); this.stones.replaceChildren(h('span.scalebar', { style: `width:${Math.max(24, 1000 * k)}px` }, '1 km')); return; }
    // Chalk on the paved shoulder: each crash at its own kilometre, stacked away from the wheels when several share a place.
    const R = this.path, d = 3.6 * u * R.k, lane = new Uint8Array(L.length), bins = new Map(), S = L.map((r) => R.sOf(r.km)), top = new Map();
    L.forEach((r, i) => { if (!this.exposed[i]) return; const b = Math.floor(S[i] / d); let k = 0; for (; ; k++) { let hit = false; for (let q = b - 1; q <= b + 1 && !hit; q++) for (const s of bins.get(q * 64 + k) || []) if (Math.abs(s - S[i]) < d) { hit = true; break; } if (!hit) break; } const key = b * 64 + k; bins.has(key) ? bins.get(key).push(S[i]) : bins.set(key, [S[i]]); lane[i] = k; for (let q = b - 2; q <= b + 2; q++) top.set(q, Math.max(top.get(q) || 0, k + 1)); });
    const band = R.shoulder + 14 * u * R.k; L.forEach((r, i) => { let off; if (this.exposed[i]) { const n = top.get(Math.floor(S[i] / d)) || 1, p = Math.min(4.4 * u * R.k, band / n); off = R.half + 2.4 * u * R.k + lane[i] * p; } else off = (rnd(i, 7) - 0.5) * 1.5 * R.half; const q = R.at(r.km, off); pos[i * 2] = q.x; pos[i * 2 + 1] = q.y; ang[i] = q.a; });
  }

  drawStones() {
    if (this.plan) return; const { path: R, u } = this, step = R.ppk / u > 26 ? 5 : R.ppk / u > 9 ? 10 : 50, els = [], w = Math.round(29 * u * Math.max(0.86, R.k)), hh = Math.round(35 * u * Math.max(0.86, R.k)), art = document.createElement('canvas'), k = 3; art.width = (w + 18) * k; art.height = (hh + 14) * k; const c = art.getContext('2d'); c.scale(k, k); paintStone(c, 4, 4, w, hh, { side: w * 0.13, cap: hh * 0.4 }); const src = `url(${art.toDataURL()})`;
    const marks = []; for (let q = Math.ceil(R.lo / step) * step; q <= R.hi; q += step) marks.push(q); const last = R.at(R.hi), placed = this.names?.from ? [[last.x, last.y - 30 * u], [last.x + (R.rows % 2 ? -60 : 60) * u, last.y - 30 * u]] : [], far = (x, y) => placed.every(([a, b]) => Math.abs(a - x) > w * 1.5 || Math.abs(b - y) > hh * 1.12);
    for (const q of marks.sort((a, b) => (a % (step * 2) ? 1 : 0) - (b % (step * 2) ? 1 : 0) || a - b)) { const p = R.at(q), nx = -p.ty, ny = p.tx, reach = R.half + 15.5 * u * R.k + Math.abs(ny) * hh * 0.5 + Math.abs(nx) * w * 0.5, x = p.x + nx * reach, y = p.y + ny * reach + hh * 0.5; if (!far(x, y) || x < w * 0.7 || x > this.w - w * 0.7 || (!this.tall && (y > this.h - 142 * u || (x < 500 * u && y < 284 * u)))) continue; placed.push([x, y]); els.push(h('div.kmstone', { 'data-s': Math.round(R.sOf(q)), 'data-stone': q, style: `left:${px(x)};top:${px(y)};width:${w}px;height:${hh}px;font-size:${px(12.6 * u * Math.max(0.86, R.k))};--art:${src};--aw:${w + 18}px;--ah:${hh + 14}px` }, h('b', String(q)))); }
    const n = this.names; if (n?.from) { const a = R.along(R.s0 + 8 * u), b = R.at(R.hi), last = R.rows % 2 === 1; els.push(h('span.town', { 'data-s': Math.round(R.s0), style: `left:${px(this.tall ? Math.min(a.x - 8 * u, this.w - (n.from.length * 11.5 + 26) * u) : a.x + 34 * u)};top:${px(a.y - (this.tall ? 64 : 58) * u)}` }, n.from), h('span.town.town--end', { 'data-s': Math.round(R.s1), style: `left:${px(b.x + (last ? 6 : 120) * u)};top:${px(b.y - 62 * u)}` }, n.to)); }
    this.stones.replaceChildren(...els); for (const [f, lit] of [[this.flagArt, false], [this.flagLamp, true]]) { f.width = 86 * 4; f.height = 100 * 4; const g = f.getContext('2d'); g.scale(4, 4); paintStone(g, 6, 6, 66, 82, { side: 7, cap: 32, lit, shadow: !lit }); if (lit) g.clearRect(0, 38.5, 86, 70); }
  }

  box(at) { if (this.plan) { const [x, y] = this.spotXY(at), r = Math.max(9, 250 * this.scale); return { x, y, d: r * 2, a: 0 }; } const R = this.path, p = R.at(at.km), d = clamp(0.5 * R.ppk * 0.97, 11 * this.u, R.half * 2 + 6 * this.u); return { x: p.x, y: p.y, d, a: p.a, s: Math.round(R.sOf(at.km)) }; }
  buildLights() {
    const { road, u } = this; this.items = road.spots.map((p) => { const b = this.box(p.at), st = `left:${px(b.x)};top:${px(b.y)};width:${px(b.d)};height:${px(b.d)};--a:${b.a.toFixed(3)}rad;--w:${-(Math.round((b.s ?? p.id * 90) * 1.7) % 1200)}ms`, pool = h('i.pool', { hidden: true, style: st, 'data-s': b.s }), el = h('button.light', { type: 'button', role: 'option', tabindex: '-1', hidden: true, 'data-spot': p.id, 'data-km': this.plan ? null : kmSign(p.at.km), 'data-s': b.s, style: st, onclick: () => this.onLight(p) }, h('span')); return { p, el, pool, b }; });
    this.lights.replaceChildren(...this.items.map((x) => x.el)); this.pools.replaceChildren(...this.items.map((x) => x.pool));
    this.dots = road.black.map((b) => { let x, y, s; if (this.plan) [x, y] = this.spotXY(b.at); else { const R = this.path, p = R.at(b.at.km, -(R.half + 8.2 * u * R.k)); ({ x, y } = p); s = Math.round(R.sOf(b.at.km)); } return { t: b.t, el: h('i.official', { hidden: true, 'data-s': s, style: `left:${px(x)};top:${px(y)}` }) }; }); this.blacks.replaceChildren(...this.dots.map((d) => d.el));
  }

  /** Show the road as it stood on day t. Nothing dated later is drawn. */
  show(t, { force = false, land = false } = {}) {
    if (!this.road || !this.pos) return; const began = performance.now(); this.t = t; const L = this.road.list; let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m].date <= t) a = m + 1; else b = m; }
    if (land && !calm.matches) for (let i = this.shown, n = 0; i < a && n < 8; i++) if (this.exposed[i]) { this.hit(this.pos[i * 2], this.pos[i * 2 + 1], L[i].severity); n++; }
    if (force || a < this.shown) this.stale = true; this.shown = a; this.tint();
    for (const { p, el, pool } of this.items) { const on = p.lit <= t, state = !on ? 'dark' : p.steady && p.steady.t <= t ? 'steady' : 'flashing'; if (el.dataset.state !== state) { pool.dataset.state = el.dataset.state = state; pool.hidden = el.hidden = !on; el.classList.toggle('is-fresh', land && on); pool.classList.toggle('is-fresh', land && on); if (on) el.setAttribute('aria-label', `${this.plan ? `Place ${p.id + 1}` : `Kilometre ${kmSign(p.at.km)}`}, ${state} amber since ${date(state === 'steady' ? p.steady.t : p.lit)}`); } }
    for (const d of this.dots) if (d.el.hidden === d.t <= t) d.el.hidden = d.t > t;
    this.mark(); this.paint(); this.note(performance.now() - began);
  }
  note(ms) { const s = this.stats; s.frames++; s.ms += ms; s.worst = Math.max(s.worst, ms); }

  mark() { // the chosen stretch: a ring of chalk round it, and its own stone grown up beside the road
    const sel = this.sel; for (const { p, el, pool } of this.items) { const on = String(sel?.spot === p); if (el.getAttribute('aria-selected') !== on) { el.setAttribute('aria-selected', on); pool.dataset.on = on; } }
    const live = this.items.filter((x) => !x.el.hidden), cur = live.find((x) => x.p === sel?.spot) || live.find((x) => x.el === document.activeElement) || live[0]; for (const x of this.items) { const i = x === cur ? 0 : -1; if (x.el.tabIndex !== i) x.el.tabIndex = i; }
    const at = sel?.spot && (sel.spot.lit <= this.t || this.plan) ? sel.spot.at : sel && Number.isFinite(sel.km) && !this.plan ? { km: sel.km } : null; if (!at) { this.probe.hidden = this.flag.hidden = true; for (const s of this.stones.children) s.classList.remove('is-hidden'); return; }
    const b = this.box(at), lit = !!(sel.spot && sel.spot.lit <= this.t), state = !lit ? 'dark' : sel.spot.steady && sel.spot.steady.t <= this.t ? 'steady' : 'flashing', key = `${b.x}|${b.y}|${lit}`; this.flag.dataset.state = state; if (this.marked === key && !this.probe.hidden) return; this.marked = key; this.probe.hidden = false; this.probe.dataset.lit = String(lit); this.probe.style.cssText = `left:${px(b.x)};top:${px(b.y)};width:${px(b.d + 13 * this.u)};height:${px(b.d + 13 * this.u)}`;
    this.flag.hidden = this.plan; if (this.plan) return; const R = this.path, p = R.at(at.km), w = 66 * this.u, hh = 82 * this.u, out = p.x - p.ty * (R.half + 58 * this.u), side = out < w * 0.7 || out > this.w - w * 0.7 ? -1 : 1, nx = -p.ty * side, ny = p.tx * side, reach = R.half + 15 * this.u * R.k + Math.abs(ny) * hh * 0.5 + Math.abs(nx) * w * 0.5, x = p.x + nx * reach, y = p.y + ny * reach + hh * 0.5; this.flagText.textContent = kmSign(at.km); this.flag.style.cssText = `left:${px(x)};top:${px(y)};--fu:${px(this.u)}`; this.flag.classList.remove('is-up'); void this.flag.offsetWidth; this.flag.classList.add('is-up');
    for (const s of this.stones.children) if (s.dataset.stone) s.classList.toggle('is-hidden', Math.abs(parseFloat(s.style.left) - x) < 50 * this.u && Math.abs(parseFloat(s.style.top) - y) < 84 * this.u);
  }
  select(sel) { this.sel = sel; this.mark(); this.view(); }
  /** Walk closer to the chosen stretch, or step back until the whole road is in sight. On a phone the page scrolls instead. */
  view(now = false) {
    const { world, sel, tall } = this; let z = 1, x = 0, y = 0; const at = sel && (sel.spot ? sel.spot.at : { km: sel.km });
    if (at && !tall && (this.plan ? sel.spot : true)) { const b = this.box(at), stone = document.querySelector('#stone'); z = NEAR; x = clamp((this.w - stone.offsetWidth) * 0.55 - b.x * z, this.w * (1 - z), 0); y = clamp(this.h * 0.6 - b.y * z, this.h * (1 - z) - 84 * this.u, 0); }
    const sharp = Math.min(3, (devicePixelRatio || 1) * z); if (sharp !== this.k && this.pos) { this.k = sharp; this.wipe(); if (!this.from) for (; this.drawn < this.shown; this.drawn++) this.stamp(this.drawn, this.pos[this.drawn * 2], this.pos[this.drawn * 2 + 1]); }
    for (const s of this.stones.children) if (s.dataset.stone) { const sx = x + parseFloat(s.style.left) * z, sy = y + parseFloat(s.style.top) * z, v = this.u; s.classList.toggle('is-cut', z > 1 && (sy > this.h - 122 * v || (sy < 130 * v && sx > 740 * v) || (sy < 316 * v && sx < 500 * v))); }
    const next = z === 1 ? 'none' : `translate(${px(x)}, ${px(y)}) scale(${z})`; document.body.classList.toggle('is-near', z > 1); if (world.style.transform === next || (!world.style.transform && z === 1)) return; world.classList.toggle('is-still', now); world.style.transform = next; if (now) { void world.offsetWidth; world.classList.remove('is-still'); }
  }
  intoView() { if (!this.tall || !this.sel) return; const at = this.sel.spot?.at || this.sel; const y = this.box(at).y + this.root.getBoundingClientRect().top + scrollY; scrollTo({ top: y - innerHeight * 0.3, behavior: calm.matches ? 'auto' : 'smooth' }); }

  // ---- chalk. The marks lie on small sheets, so a new one only ever touches the few inches of road it falls on.
  wipe() { for (const { cv } of this.tiles.values()) cv.remove(); this.tiles.clear(); this.drawn = 0; }
  stamp(i, x, y) {
    const r = 6 * this.u, a = Math.floor((x - r) / TILE), b = Math.floor((x + r) / TILE), c = Math.floor((y - r) / TILE), d = Math.floor((y + r) / TILE);
    for (let p = a; p <= b; p++) for (let q = c; q <= d; q++) { const key = p * 1000 + q; let t = this.tiles.get(key); if (!t) { const cv = h('canvas', { style: `left:${p * TILE}px;top:${q * TILE}px` }); cv.width = cv.height = Math.round(TILE * this.k); this.tiles.set(key, (t = { cv, c: cv.getContext('2d') })); this.chalk.append(cv); } this.glyph(t.c, i, x - p * TILE, y - q * TILE, this.ang[i]); }
  }
  /** A ring closes round a crash as it lands. */
  hit(x, y, how) { const el = this.hits.children[(this.next = (this.next + 1) % 24)]; el.style.left = px(x); el.style.top = px(y); el.animate([{ opacity: 0, scale: how === 'fatal' ? 3.4 : 2.4 }, { opacity: 1, scale: 1.3, offset: 0.35 }, { opacity: 0, scale: 0.7 }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  paint() {
    if (this.from) { if (!this.raf) { const step = (now) => { this.raf = 0; const m = clamp((now - this.moveAt) / MOVE, 0, 1), e = inout(m), { from, pos } = this; if (!from || m >= 1) { this.from = null; this.stale = true; this.paint(); return; } this.clear(); for (let i = 0; i < this.shown; i++) this.stamp(i, from[i * 2] + (pos[i * 2] - from[i * 2]) * e, from[i * 2 + 1] + (pos[i * 2 + 1] - from[i * 2 + 1]) * e); this.stale = true; this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); } return; }
    if (this.stale) { this.clear(); this.stale = false; } for (; this.drawn < this.shown; this.drawn++) this.stamp(this.drawn, this.pos[this.drawn * 2], this.pos[this.drawn * 2 + 1]);
  }
  clear() { for (const { cv, c } of this.tiles.values()) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); } this.drawn = 0; }
  glyph(c, i, x, y, a) { // a stroke for a crash someone survived, a cross for a death; everyone else is only a scuff on the tar
    const r = this.road.list[i], u = this.u * (this.path?.k ?? 1), f = r.severity === 'fatal', g = r.severity === 'serious', cs = Math.cos(a), sn = Math.sin(a), q = this.k; c.setTransform(q * cs, q * sn, -q * sn, q * cs, q * x, q * y);
    if (this.exposed[i]) { c.strokeStyle = CHALK; if (f) { const s = 2.5 * u; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(-s, -s); c.lineTo(s, s); c.moveTo(s, -s); c.lineTo(-s, s); c.stroke(); } else { const s = (g ? 2 : 1.05) * u; c.lineWidth = (g ? 1.75 : 1.35) * u; c.beginPath(); c.moveTo(-0.3 * u, s); c.lineTo(0.3 * u, -s); c.stroke(); } }
    else { c.fillStyle = f ? 'rgb(12 11 10 / .75)' : g ? 'rgb(12 11 10 / .5)' : 'rgb(170 168 156 / .32)'; const w = (f ? 5 : g ? 4 : 3) * u; c.fillRect(-w / 2, -0.55 * u, w, 1.1 * u); }
  }

  // ---- asking it things
  point(e) { const b = this.world.getBoundingClientRect(), z = b.width / this.w || 1; return [(e.clientX - b.left) / z, (e.clientY - b.top) / z, z, b]; }
  hover(e) {
    if (e.pointerType === 'touch' || this.from) return; const [x, y, z, box] = this.point(e); let best = null, d = (9 / z + 2) ** 2; for (let i = 0; i < this.shown; i++) { if (!this.exposed[i] && !this.plan) continue; const q = (this.pos[i * 2] - x) ** 2 + (this.pos[i * 2 + 1] - y) ** 2; if (q < d) { d = q; best = i; } } if (best == null) { this.tip.hidden = true; return; }
    const r = this.road.list[best]; this.tip.replaceChildren(h('b', `${cap(who(r))}, ${HARM[r.severity]}`), h('span', [date(r.date), hour(r), Number.isFinite(r.km) && `km ${kmSign(r.km)}`, how(r), r.id != null && `record ${r.id}`].filter(Boolean).join(', ')));
    this.tip.hidden = false; const root = this.root.getBoundingClientRect(), tx = clamp(box.left - root.left + this.pos[best * 2] * z, 150, this.w - 150), ty = box.top - root.top + this.pos[best * 2 + 1] * z; this.tip.style.transform = ty < 150 ? `translate(${tx}px,${ty + 16}px) translate(-50%,0)` : `translate(${tx}px,${ty - 14}px) translate(-50%,-100%)`;
  }
  kmAt(e) { if (this.plan) return null; const [x, y] = this.point(e), R = this.path, n = R.near(x, y); return n.inside && n.d < R.half + R.shoulder + 20 * this.u ? n.km : null; }
  keys(e) {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!dir && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); e.stopPropagation(); const live = this.items.filter((x) => !x.el.hidden).sort((a, b) => (a.p.at.km ?? a.p.id) - (b.p.at.km ?? b.p.id)), i = live.findIndex((x) => x.el === document.activeElement), n = e.key === 'Home' ? 0 : e.key === 'End' ? live.length - 1 : (i + dir + live.length) % live.length;
    for (const x of this.items) x.el.tabIndex = -1; live[n].el.tabIndex = 0; live[n].el.focus();
  }
}
