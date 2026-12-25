// Time is the shoulder of the road along the foot of the page. The centre line fills as the days go by, a kilometre stone
// is the handle, and ahead of it there is only bare tar, because the page never shows anything dated later.
import { h, clamp, date, dateShort, isoDay, DAY } from './util.js';
import { icon } from './icons.js';
import { isExposed } from '../../engine/amber.js';
import { sheet, shoulder, stone, rnd } from './paint.js';

export const SPEEDS = [{ days: 7, label: 'a week every second' }, { days: 30.44, label: 'a month every second' }, { days: 91.3, label: 'three months every second' }];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export class Timeline {
  constructor(root, { onDate, onPlay }) {
    this.root = root; this.onDate = onDate; this.onPlay = onPlay; this.speed = 1; this.playing = false;
    this.earth = h('canvas.tl-earth', { 'aria-hidden': 'true' }); this.btn = h('button.tl-play#play', { type: 'button', 'data-action': 'play', 'aria-label': 'Play the records', onclick: () => this.toggle() }, icon('play', 34));
    this.when = h('output.tl-date#shown-date', { 'data-date': '' }); this.pace = h('button.tl-speed#speed', { type: 'button', 'data-action': 'speed', title: 'Change the speed', onclick: () => this.setSpeed((this.speed + 1) % SPEEDS.length) });
    this.canvas = h('canvas.tl-marks', { 'aria-hidden': 'true' }); this.names = h('div.tl-months', { 'aria-hidden': 'true' }); this.knob = h('canvas.tl-knob', { 'aria-hidden': 'true' }); this.range = h('input#scrub', { type: 'range', step: String(DAY), 'data-control': 'date', 'aria-label': 'Date shown', oninput: () => { this.pause(); this.go(+this.range.value); } });
    this.track = h('div.tl-track', this.canvas, this.names, this.range, this.knob); root.append(this.earth, this.btn, h('div.tl-now', this.when, this.pace), this.track); this.setSpeed(1);
    this.range.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); this.pause(); this.go(this.t + step * (e.shiftKey ? 30 : 1) * DAY); });
    new ResizeObserver(() => { this.ground(); this.letter(); this.stat = null; if (this.t != null) { this.setSpeed(this.speed); this.go(this.t, true); } }).observe(root); this.stats = { frames: 0, ms: 0, worst: 0 };
  }
  ground() { const w = this.root.clientWidth, hh = this.root.offsetHeight, over = 34; if (!w || (w === this.gw && hh === this.gh)) return; this.gw = w; this.gh = hh; shoulder(sheet(this.earth, w, hh + over), w, hh + over, over + 2); stone(sheet(this.knob, 46, 58, 3), 6, 5, 30, 42, { side: 4, cap: 17 }); }
  set(road) { this.road = road; this.from = Math.floor(road.start / DAY) * DAY; this.to = Math.floor(road.end / DAY) * DAY; this.range.min = this.from; this.range.max = this.to; this.stat = null; this.letter(); }
  /** Months where there is room, first letters where there is less, and only the years on a phone. */
  letter() {
    const W = this.track.clientWidth; if (!this.road || !W) return; const span = this.to - this.from || 1, y0 = new Date(this.from).getUTCFullYear(), y1 = new Date(this.to).getUTCFullYear(), many = y1 - y0 > 11 ? Math.ceil((y1 - y0) / 8) : 1, each = (W * 30.4 * DAY) / span, kids = []; this.months = [];
    for (let y = y0; y <= y1; y++) for (let m = 0; m < 12; m++) { const a = Date.UTC(y, m, 1), b = Date.UTC(y, m + 1, 1); if (b <= this.from || a > this.to) continue; const p = clamp((a - this.from) / span, 0, 1), first = m === 0 || (y === y0 && !kids.length); if (first && (y - y0) % many === 0) { kids.push(h('b', { style: `left:${p * 100}%` }, String(y))); if (each < 58) continue; } if (each >= 24 && !first && (m > 1 || each > 60)) { const el = h('span', { style: `left:${(p + ((b - a) / span) * 0.5) * 100}%` }, each >= 31 ? MONTHS[m] : MONTHS[m][0]); kids.push(el); this.months.push([a, el]); } }
    this.names.replaceChildren(...kids);
  }
  go(t, quiet) { this.t = clamp(t, this.from, this.to); this.range.value = this.t; const said = (innerWidth < 600 ? dateShort : date)(this.t); if (this.when.textContent !== said) { this.range.setAttribute('aria-valuetext', said); this.when.textContent = said; this.when.dataset.date = isoDay(this.t); } this.paint(); if (!quiet) this.onDate(this.t, { playing: this.playing }); }
  setSpeed(i) { this.speed = clamp(i, 0, 2); this.pace.textContent = SPEEDS[this.speed].label.replace(innerWidth < 600 ? 'every' : ' ', innerWidth < 600 ? 'a' : ' '); this.pace.dataset.speed = this.speed; }
  toggle() { this.playing ? this.pause() : this.play(); }
  play() { if (this.t >= this.to) this.go(this.from); this.playing = true; this.face(); let last = performance.now(), exact = this.t; const step = (now) => { if (!this.playing) return; const dt = Math.min(0.1, Math.max(0, now - last) / 1000); last = now; exact += dt * SPEEDS[this.speed].days * DAY; const day = Math.floor(exact / DAY) * DAY; if (day !== this.t) this.go(day); if (exact >= this.to) return this.pause(); this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); this.onPlay?.(true); }
  pause() { if (!this.playing) return; this.playing = false; cancelAnimationFrame(this.raf); this.face(); this.onPlay?.(false); }
  face() { this.btn.replaceChildren(icon(this.playing ? 'pause' : 'play', 34)); this.btn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play the records'); this.btn.dataset.playing = this.playing; }
  /** Two painted strips, one bare and one as it looks with every day behind it. Playing only moves the join between them. */
  strips(W, H) {
    const { road } = this, dpr = Math.min(2, devicePixelRatio || 1), make = () => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; }, span = this.to - this.from || 1, x = (t) => ((t - this.from) / span) * W, y = Math.round(H * 0.56), [full, f] = make(), [plain, p] = make();
    const dash = 22; for (let q = 0; q < W; q += dash * 2) { p.fillStyle = `rgb(229 232 220 / ${0.34 + 0.16 * rnd(q, 1)})`; p.fillRect(q, y - 1.5, Math.min(dash, W - q), 3); }
    const bins = Math.max(12, Math.min(260, Math.floor(W / 5))), step = span / bins, a = new Uint16Array(bins + 1), b = new Uint16Array(bins + 1); let was = road.start; for (const r of road.list) { const k = Math.floor((r.date - this.from) / step); (isExposed(r) ? a : b)[k]++; if (r.date - was > 120 * DAY) { const w = x(r.date) - x(was); if (w > 84) { f.fillStyle = 'rgb(229 232 220 / .7)'; f.font = '500 14px Anek, sans-serif'; f.textAlign = 'center'; f.fillText('no records', x(was) + w / 2, y - 12); } } was = r.date; }
    const top = Math.max(1, ...a.map((v, i) => v + b[i] * 0.5)), room = y - 13; for (let i = 0; i <= bins; i++) { const xx = (i / bins) * W + 0.8, w = Math.max(1.4, W / bins - 1.8), ha = (a[i] / top) * room, hb = (b[i] / top) * room * 0.5; f.fillStyle = 'rgb(240 241 230 / .62)'; f.fillRect(xx, y - 6 - ha, w, ha); f.fillStyle = 'rgb(240 241 230 / .2)'; f.fillRect(xx, y - 6 - ha - hb, w, hb); }
    for (let q = 0; q < W; q += 5) { f.fillStyle = `rgb(240 241 230 / ${0.88 + 0.12 * rnd(q, 2)})`; f.fillRect(q, y - 2 + (rnd(q, 3) - 0.5) * 0.7, 5.4, 4); }
    for (const s of road.spots) { const X = x(s.lit), g = f.createRadialGradient(X, y, 0, X, y, 7); g.addColorStop(0, 'rgb(255 190 70 / .95)'); g.addColorStop(0.4, 'rgb(255 154 12 / .75)'); g.addColorStop(1, 'rgb(255 154 12 / 0)'); f.fillStyle = g; f.fillRect(X - 7, y - 7, 14, 14); f.fillStyle = '#ffd98a'; f.fillRect(X - 1.2, y - 3.4, 2.4, 6.8); }
    return (this.stat = { W, H, full, plain, y, x, dpr });
  }
  paint() {
    const { road, canvas } = this, W = this.track.clientWidth, H = this.track.clientHeight; if (!road || !W || this.t == null) return; const began = performance.now(), s = this.stat?.W === W && this.stat.H === H ? this.stat : this.strips(W, H), { dpr } = s; if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }
    const c = canvas.getContext('2d'), now = s.x(this.t), cut = Math.round(now * dpr); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); if (cut > 0) c.drawImage(s.full, 0, 0, cut, canvas.height, 0, 0, cut, canvas.height); if (cut < canvas.width) c.drawImage(s.plain, cut, 0, canvas.width - cut, canvas.height, cut, 0, canvas.width - cut, canvas.height);
    this.knob.style.transform = `translate(${(now - 21).toFixed(1)}px, ${(s.y - 40).toFixed(1)}px)`; if (this.months) for (const [t, el] of this.months) { const on = t <= this.t && t > this.t - 32 * DAY; if (el.classList.contains('is-now') !== on) el.classList.toggle('is-now', on); }
    const ms = performance.now() - began; this.stats.frames++; this.stats.ms += ms; this.stats.worst = Math.max(this.stats.worst, ms);
  }
}
