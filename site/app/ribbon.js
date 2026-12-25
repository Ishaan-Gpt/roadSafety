// The road, folded like a strip map and drawn to scale. Every crash is one mark stacked on the verge where it happened:
// people on foot or two wheels above the road, everyone else below it. Lights sit on the 500 m they stand for.
import { h, s, clamp, calm, date, dateShort, kmSign, who, how, hour, HARM, cap, DAY } from './util.js';
import { isExposed } from '../../engine/amber.js';

const LAND = 420, MOVE = 620, STONE = 34;
const out = (x) => 1 - (1 - x) ** 3, inout = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

export class Ribbon {
  constructor(root, { onPick, onLight }) {
    this.root = root; this.onPick = onPick; this.onLight = onLight; this.t = -Infinity; this.shown = 0; this.born = null; this.sel = null;
    this.svg = s('svg', { class: 'rb-road', 'aria-hidden': 'true' }); this.canvas = h('canvas.rb-marks', { 'aria-hidden': 'true' });
    this.blacks = h('div.rb-blacks', { 'aria-hidden': 'true' }); this.stones = h('div.rb-stones', { 'aria-hidden': 'true' });
    this.lights = h('div.rb-lights', { role: 'listbox', 'aria-label': 'Lights on this road', 'aria-orientation': 'horizontal' });
    this.probe = h('div.rb-probe', { hidden: true }); this.flag = h('div.rb-flag', { hidden: true, 'aria-hidden': 'true' }); this.tip = h('div.rb-tip', { hidden: true, role: 'status' });
    this.sheet = h('div.rb-sheet', this.svg, this.lights, this.blacks, this.canvas, this.stones, this.probe, this.flag, this.tip); root.append(this.sheet);
    this.ctx = this.canvas.getContext('2d');
    this.sheet.addEventListener('pointermove', (e) => this.hover(e)); this.sheet.addEventListener('pointerleave', () => { this.tip.hidden = true; });
    this.sheet.addEventListener('click', (e) => { if (e.target.closest('.light')) return; const k = this.kmAt(e); if (k != null) this.onPick(k); });
    this.lights.addEventListener('keydown', (e) => this.keys(e));
    new ResizeObserver(() => { const w = root.clientWidth, hh = root.clientHeight; if (w && (w !== this.w || (!this.tall && Math.abs(hh - this.h) > 2))) this.layout(); }).observe(root);
  }

  /** `keep` holds the row heights still, so a shuffled copy of the same road can be compared with the real one. */
  set(road, { keep = false } = {}) {
    this.road = road; this.exposed = road.list.map(isExposed); this.plan = !Number.isFinite(road.list[0]?.km); this.keep = keep;
    if (!keep) this.born = null;
    const old = keep && this.pos ? this.pos : null; this.layout(old);
  }

  layout(old = null) {
    const { root, road } = this; if (!road || !root.clientWidth) return;
    const W = (this.w = root.clientWidth), phone = innerWidth < 760; this.tall = phone; this.h = root.clientHeight;
    const avail = phone ? Infinity : Math.max(420, this.h);
    if (this.plan) this.layoutPlan(W, phone ? 520 : avail); else this.layoutRows(W, avail, phone);
    this.sheet.style.height = `${this.height}px`;
    const dpr = Math.min(2, devicePixelRatio || 1); this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(this.height * dpr); this.canvas.style.width = `${W}px`; this.canvas.style.height = `${this.height}px`; this.dpr = dpr;
    if (old && old.length === this.pos.length && !calm.matches) { this.from = old; this.moveAt = performance.now(); } else this.from = null;
    this.buildLights(); this.show(this.t, { force: true });
  }

  layoutRows(W, avail, phone) {
    const { road } = this, [lo, hi] = road.km, len = Math.max(0.5, hi - lo), bend = phone ? 15 : 38, pad = phone ? 4 : 10, inner = W - 2 * (bend + pad), rw = phone ? 20 : 24;
    let rows = this.keep && this.rows ? this.rows.length : clamp(Math.round(len / (phone ? 9 : 25)) || 1, 1, 60);
    const per = len / rows, ppk = inner / per, x0 = bend + pad;
    this.lo = lo; this.per = per; this.ppk = ppk; this.x0 = x0; this.inner = inner; this.rw = rw;
    const rowOf = (km) => clamp(Math.floor((km - lo) / per), 0, rows - 1), xOf = (km, r) => { const f = (km - lo - r * per) * ppk; return x0 + (r % 2 ? inner - f : f); };
    this.rowOf = rowOf; this.xOf = xOf;
    // Stack marks away from the road in the order they happened, each at its exact kilometre.
    const dodge = (d) => { const lanes = new Map(), lane = new Uint16Array(road.list.length), top = Array.from({ length: rows }, () => [0, 0]); road.list.forEach((r, i) => { const row = rowOf(r.km), x = xOf(r.km, row), e = this.exposed[i] ? 0 : 1, key = row * 2 + e; if (!lanes.has(key)) lanes.set(key, []); const L = lanes.get(key); let k = 0; for (; ; k++) { const q = (L[k] ||= new Map()), c = Math.round(x / d); let hit = false; for (let b = c - 1; b <= c + 1; b++) if ((q.get(b) || []).some((v) => Math.abs(v - x) < d)) { hit = true; break; } if (!hit) { if (!q.has(c)) q.set(c, []); q.get(c).push(x); break; } } lane[i] = k; top[row][e] = Math.max(top[row][e], k + 1); }); return { lane, top }; };
    // Rows sit as close as they can: a tall stack may rise between two stones of the row above it, never through one.
    const BIN = 5, bins = Math.ceil(W / BIN) + 1, step = ppk > 14 ? 5 : ppk > 5 ? 10 : 50, LOW = 0.72, STAND = STONE - 5;
    const pack = (p, D) => {
      const up = Array.from({ length: rows }, () => new Float32Array(bins)), down = Array.from({ length: rows }, () => new Float32Array(bins)), put = (arr, x, v, r) => { for (let b = Math.max(0, Math.floor((x - r) / BIN)); b <= Math.min(bins - 1, Math.floor((x + r) / BIN)); b++) arr[b] = Math.max(arr[b], v); };
      road.list.forEach((r, i) => { const row = rowOf(r.km), x = xOf(r.km, row); if (this.exposed[i]) put(up[row], x, 5 + (D.lane[i] + 1) * p, p); else put(down[row], x, 5 + (D.lane[i] + 1) * p * LOW, p); });
      const ms = []; let mid = 0; for (let i = 0; i < rows; i++) {
        if (i === 0) mid = Math.max(34, 8 + Math.max(...up[0])) + rw / 2; else { let need = 0; for (let b = 0; b < bins; b++) need = Math.max(need, down[i - 1][b] + (up[i][b] || 6) + 8); mid = ms[i - 1].mid + rw + need; }
        const stone = mid + rw / 2 + Math.max(...down[i]) + 5; ms.push({ mid, stone }); for (let k = Math.ceil((lo + i * per) / step) * step; k <= lo + (i + 1) * per; k += step) put(down[i], xOf(k, i), stone - mid - rw / 2 + STAND, 22); for (let b = 0; b < bins; b++) down[i][b] = Math.max(down[i][b], 8);
      }
      return { ms, total: ms.at(-1).stone + STAND + 6 };
    };
    let pitch, D, R;
    if (this.keep && this.pitch) { pitch = this.pitch; D = dodge(pitch * 1.04); R = { ms: this.rows, total: this.height }; }
    else for (pitch = phone ? 5 : 6.4; ; pitch -= 0.2) { D = dodge(pitch * 1.04); R = pack(pitch, D); if (phone || R.total <= avail || pitch <= 3) break; }
    if (!this.keep) this.top = D.top; this.pitch = pitch; this.low = pitch * LOW;
    const slack = !this.keep && Number.isFinite(avail) ? clamp((avail - R.total) / rows, 0, 34) : 0; this.rows = R.ms.map((r, i) => ({ mid: r.mid + slack * (i + 0.5), stone: r.stone + slack * (i + 0.5) + (this.keep ? 0 : Math.min(slack * 0.25, 6)) })); this.height = R.total + slack * rows;
    this.pos = new Float32Array(road.list.length * 2);
    road.list.forEach((r, i) => { const row = rowOf(r.km), e = this.exposed[i], m = this.rows[row].mid; this.pos[i * 2] = xOf(r.km, row); this.pos[i * 2 + 1] = e ? m - rw / 2 - 5 - (D.lane[i] + 0.5) * pitch : m + rw / 2 + 5 + (D.lane[i] + 0.5) * pitch * LOW; });
    this.drawRoad(W, rows, per, bend, phone); this.drawStones(rows, per, phone);
  }

  drawRoad(W, rows, per, bend, phone) {
    const { rw, x0, inner } = this, xr = x0 + inner; let d = `M${x0} ${this.rows[0].mid}`;
    this.rows.forEach((r, i) => { const right = i % 2 === 0, next = this.rows[i + 1]; d += `H${right ? xr : x0}`; if (next) { const c = Math.min(bend - rw / 2 - 1 + (phone ? 6 : 0), (next.mid - r.mid) / 2), k = right ? 1 : -1, sweep = right ? 1 : 0, x = right ? xr : x0; d += `a${c} ${c} 0 0 ${sweep} ${k * c} ${c}V${next.mid - c}a${c} ${c} 0 0 ${sweep} ${-k * c} ${c}`; } });
    const g = [s('path', { d, class: 'rd-tar', 'stroke-width': rw }), s('path', { d, class: 'rd-edge', 'stroke-width': rw - 4 }), s('path', { d, class: 'rd-tar', 'stroke-width': rw - 6.4 })];
    const dash = 0.25 * this.ppk; // one dash and one gap make 500 m, the length both rules are written in
    this.rows.forEach((r, i) => { const from = i * per, off = (from % 0.5) * this.ppk, a = i % 2 ? xr : x0, b = i % 2 ? x0 : xr; g.push(s('line', { x1: a, x2: b, y1: r.mid, y2: r.mid, class: 'rd-dash', 'stroke-dasharray': `${dash} ${dash}`, 'stroke-dashoffset': off })); });
    this.svg.replaceChildren(...g); this.svg.setAttribute('viewBox', `0 0 ${W} ${this.height}`); this.svg.setAttribute('width', W); this.svg.setAttribute('height', this.height);
  }

  drawStones(rows, per, phone) {
    const { lo } = this, hi = lo + per * rows, step = this.ppk > 14 ? 5 : this.ppk > 5 ? 10 : 50, els = [];
    for (let k = Math.ceil(lo); k <= hi; k++) { const row = this.rowOf(k), x = this.xOf(k, row), y = this.rows[row].stone; if (k % step === 0) els.push(h('div.kmstone', { style: `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }, h('b', String(k)))); else if (this.ppk > 9) els.push(h('i.kmtick', { style: `transform:translate(${x.toFixed(1)}px,${(y + STONE - 7).toFixed(1)}px)` })); }
    const n = this.names, over = (row, x) => { let top = 0; this.road.list.forEach((r, i) => { if (this.exposed[i] && Math.abs(this.pos[i * 2] - x) < 60 && this.rowOf(r.km) === row) top = Math.max(top, this.rows[row].mid - this.pos[i * 2 + 1]); }); return Math.max(this.rw / 2 + 4, top + this.pitch) + 21; };
    if (n?.from) { const last = rows - 1, zx = this.xOf(hi, last), right = rows % 2 === 1, edge = phone ? 8 : 12; els.push(h('span.town', { style: `transform:translate(${this.x0 - edge}px,${Math.max(0, this.rows[0].mid - over(0, this.x0 + 40))}px)` }, n.from), h(`span.town${right ? '.town--end' : ''}`, { style: `transform:translate(${zx + (right ? edge : -edge)}px,${this.rows[last].mid - over(last, zx + (right ? -40 : 40))}px)` }, n.to)); }
    this.stones.replaceChildren(...els);
  }

  layoutPlan(W, avail) { // no kilometres in the file, only map positions: draw the road as seen from above
    const L = this.road.list, xs = L.map((r) => r.x), ys = L.map((r) => r.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), pad = 34, k = Math.min((W - 2 * pad) / Math.max(500, b - a), (avail - 2 * pad) / Math.max(500, d - c));
    this.height = avail; this.scale = k; this.pitch = 6; this.rw = 14; const ox = (W - (b - a) * k) / 2, oy = (avail - (d - c) * k) / 2;
    this.spotXY = (r) => [ox + (r.x - a) * k, avail - oy - (r.y - c) * k]; this.pos = new Float32Array(L.length * 2); L.forEach((r, i) => { const p = this.spotXY(r); this.pos[i * 2] = p[0]; this.pos[i * 2 + 1] = p[1]; });
    this.svg.replaceChildren(); this.stones.replaceChildren(h('span.scalebar', { style: `width:${Math.max(24, 1000 * k)}px` }, '1 km'));
  }

  /** Where the 500 m around a kilometre sits on the folded road. */
  segment(km) { const row = this.rowOf(km), half = 0.25 * this.ppk, x = this.xOf(km, row), a = Math.max(this.x0, x - half), b = Math.min(this.x0 + this.inner, x + half); return { x: a, w: Math.max(9, b - a), y: this.rows[row].mid, row }; }
  box(at) { if (this.plan) { const [x, y] = this.spotXY(at), r = Math.max(9, 250 * this.scale); return { left: x - r, top: y - r, width: r * 2, height: r * 2, round: true }; } const g = this.segment(at.km); return { left: g.x, top: g.y - this.rw / 2 - 1, width: g.w, height: this.rw + 2 }; }

  buildLights() {
    const { road } = this, place = (el, b) => { el.style.cssText = `left:${b.left.toFixed(1)}px;top:${b.top.toFixed(1)}px;width:${b.width.toFixed(1)}px;height:${b.height.toFixed(1)}px${b.round ? ';border-radius:50%' : ''}`; };
    this.items = road.spots.map((p) => { const el = h('button.light', { type: 'button', role: 'option', tabindex: '-1', hidden: true, 'data-spot': p.id, 'data-km': this.plan ? null : kmSign(p.at.km), onclick: () => this.onLight(p) }, h('span')); place(el, this.box(p.at)); return { p, el }; });
    this.lights.replaceChildren(...this.items.map((x) => x.el));
    this.dots = road.black.map((b) => { const q = this.box(b.at), el = h('i.official', { hidden: true, style: `left:${(q.left + q.width / 2).toFixed(1)}px;top:${(q.top + q.height / 2).toFixed(1)}px` }); return { t: b.t, el }; });
    this.blacks.replaceChildren(...this.dots.map((d) => d.el)); this.state = null;
  }

  /** Show the road as it stood on day t. Nothing dated later is drawn. */
  show(t, { force = false, land = false } = {}) {
    if (!this.road || !this.pos) return; this.t = t;
    const L = this.road.list; let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m].date <= t) a = m + 1; else b = m; }
    if (!this.born || this.born.length !== L.length) this.born = new Float64Array(L.length);
    if (land && !calm.matches && a > this.shown) { const now = performance.now(); for (let i = this.shown; i < a; i++) this.born[i] = now + Math.random() * 70; }
    this.shown = a;
    for (const { p, el } of this.items) { const on = p.lit <= t, state = !on ? 'dark' : p.steady && p.steady.t <= t ? 'steady' : 'flashing'; if (el.dataset.state !== state) { el.dataset.state = state; el.hidden = !on; el.firstChild.style.animationDelay = `${-(performance.now() % 1200)}ms`; if (on) el.setAttribute('aria-label', `${this.plan ? `Place ${p.id + 1}` : `Kilometre ${kmSign(p.at.km)}`}, ${state} amber since ${date(state === 'steady' ? p.steady.t : p.lit)}`); } }
    for (const d of this.dots) if (d.el.hidden === d.t <= t) d.el.hidden = d.t > t;
    this.mark(); this.paint();
  }

  mark() { // selection flag, or the bracket round an unlit stretch someone asked about
    const sel = this.sel; for (const { p, el } of this.items) { const on = sel?.spot === p; el.setAttribute('aria-selected', String(on)); }
    const live = this.items.filter((x) => !x.el.hidden), cur = live.find((x) => x.p === sel?.spot) || live.find((x) => x.el === document.activeElement) || live[0]; for (const x of this.items) x.el.tabIndex = x === cur ? 0 : -1;
    const at = sel?.spot && (sel.spot.lit <= this.t || this.plan) ? sel.spot.at : sel && Number.isFinite(sel.km) && !this.plan ? { km: sel.km } : null;
    if (!at) { this.probe.hidden = this.flag.hidden = true; return; }
    const b = this.box(at), lit = sel.spot && sel.spot.lit <= this.t; this.probe.hidden = false; this.probe.dataset.lit = String(!!lit);
    this.probe.style.cssText = `left:${b.left - 3}px;top:${b.top - 4}px;width:${b.width + 6}px;height:${b.height + 8}px${b.round ? ';border-radius:50%' : ''}`;
    this.flag.hidden = this.plan; if (!this.plan) { this.flag.textContent = kmSign(at.km); const x = b.left + b.width / 2; this.flag.style.transform = `translate(${clamp(x, 34, this.w - 34)}px, ${b.top - 8 - this.stackAbove(at.km)}px)`; this.flag.style.setProperty('--stem', `${this.stackAbove(at.km)}px`); }
  }
  stackAbove(km) { const g = this.segment(km); let top = g.y - this.rw / 2; for (let i = 0; i < this.shown; i++) if (this.exposed[i]) { const x = this.pos[i * 2], y = this.pos[i * 2 + 1]; if (Math.abs(x - (g.x + g.w / 2)) < 26 && y < g.y && y > g.y - 260 && this.rowOf(this.road.list[i].km) === g.row) top = Math.min(top, y); } return g.y - this.rw / 2 - top + 7; }
  select(sel) { this.sel = sel; this.mark(); }
  intoView() { if (!this.tall || !this.sel) return; const at = this.sel.spot?.at || this.sel; const y = this.box(at).top + this.sheet.getBoundingClientRect().top + scrollY; scrollTo({ top: y - innerHeight * 0.32, behavior: calm.matches ? 'auto' : 'smooth' }); }

  paint() { if (!this.raf) this.raf = requestAnimationFrame((now) => { this.raf = 0; if (this.frame(now)) this.paint(); }); }
  frame(now) {
    const { ctx, pos, from, road, pitch: p } = this, L = road.list; let busy = false; ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, this.w, this.height);
    const m = from ? clamp((now - this.moveAt) / MOVE, 0, 1) : 1, e = inout(m); if (m < 1) busy = true; else this.from = null;
    for (const pass of [0, 1]) for (let i = 0; i < this.shown; i++) {
      const ex = this.exposed[i]; if (ex !== (pass === 1)) continue;
      const r = L[i], age = now - this.born[i]; let x = pos[i * 2], y = pos[i * 2 + 1], alpha = 1;
      if (from && m < 1) { x = from[i * 2] + (x - from[i * 2]) * e; y = from[i * 2 + 1] + (y - from[i * 2 + 1]) * e; }
      if (age < LAND) { busy = true; const k = out(clamp(age / LAND, 0, 1)); y += (ex ? -1 : 1) * (1 - k) * 22; alpha = clamp(age / 120, 0, 1); }
      ctx.globalAlpha = alpha; const f = r.severity === 'fatal', g = r.severity === 'serious';
      if (ex) { ctx.fillStyle = '#1d1e1c'; if (f) { const q = p * 0.94; ctx.fillRect(x - q / 2, y - q / 2, q, q); } else { ctx.beginPath(); ctx.arc(x, y, g ? p * 0.42 : p * 0.24, 0, 7); ctx.fill(); } }
      else { ctx.fillStyle = f ? '#4d514b' : '#8c918a'; const w = f ? p * 0.66 : g ? p * 0.4 : p * 0.27, hh = f ? p * 0.62 : g ? p * 0.6 : p * 0.34; ctx.fillRect(x - w / 2, y - hh / 2, w, hh); }
    }
    ctx.globalAlpha = 1; return busy;
  }

  hover(e) {
    if (e.pointerType === 'touch' || this.from) return; const b = this.sheet.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = 11 ** 2;
    for (let i = 0; i < this.shown; i++) { const q = (this.pos[i * 2] - x) ** 2 + (this.pos[i * 2 + 1] - y) ** 2; if (q < d) { d = q; best = i; } }
    if (best == null) { this.tip.hidden = true; return; }
    const r = this.road.list[best]; this.tip.replaceChildren(h('b', `${cap(who(r))}, ${HARM[r.severity]}`), h('span', [dateShort(r.date), hour(r), Number.isFinite(r.km) && `km ${kmSign(r.km)}`, how(r), r.id != null && `record ${r.id}`].filter(Boolean).join(' · ')));
    this.tip.hidden = false; const tx = clamp(this.pos[best * 2], 130, this.w - 130), ty = this.pos[best * 2 + 1]; this.tip.style.transform = `translate(${tx}px,${ty - 10}px) translate(-50%,-100%)`; if (ty < 70) this.tip.style.transform = `translate(${tx}px,${ty + 14}px) translate(-50%,0)`;
  }
  kmAt(e) { if (this.plan) return null; const b = this.sheet.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = 0, d = Infinity; this.rows.forEach((r, i) => { const q = Math.abs(r.mid - y); if (q < d) { d = q; best = i; } }); if (d > this.rw * 1.6 && !(y < this.rows[best].mid && d < this.top[best][0] * this.pitch + 16)) return null; const f = clamp((x - this.x0) / this.inner, 0, 1); return this.lo + (best + (best % 2 ? 1 - f : f)) * this.per; }
  keys(e) {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!dir && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); e.stopPropagation(); const live = this.items.filter((x) => !x.el.hidden).sort((a, b) => (a.p.at.km ?? a.p.id) - (b.p.at.km ?? b.p.id)), i = live.findIndex((x) => x.el === document.activeElement), n = e.key === 'Home' ? 0 : e.key === 'End' ? live.length - 1 : (i + dir + live.length) % live.length;
    for (const x of this.items) x.el.tabIndex = -1; live[n].el.tabIndex = 0; live[n].el.focus();
  }
}
