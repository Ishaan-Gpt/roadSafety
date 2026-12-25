// The strip of road along the bottom. Behind the handle it is painted with what has been recorded; ahead of it there is
// only bare tar, because the page never shows anything dated later than the handle.
import { h, clamp, date, isoDay, DAY, num, calm } from './util.js';
import { icon } from './icons.js';
import { isExposed } from '../../engine/amber.js';

export const SPEEDS = [{ days: 7, label: 'a week a second' }, { days: 30.44, label: 'a month a second' }, { days: 91.3, label: 'three months a second' }];
export class Timeline {
  constructor(root, { onDate, onPlay }) {
    this.onDate = onDate; this.onPlay = onPlay; this.speed = 1; this.playing = false;
    this.btn = h('button.tl-play#play', { type: 'button', 'data-action': 'play', 'aria-label': 'Play the records', onclick: () => this.toggle() }, icon('play', 26));
    this.when = h('output.tl-date#shown-date', { 'data-date': '' }); this.pace = h('button.tl-speed#speed', { type: 'button', 'data-action': 'speed', title: 'Change the speed', onclick: () => this.setSpeed((this.speed + 1) % SPEEDS.length) });
    this.canvas = h('canvas', { 'aria-hidden': 'true' }); this.years = h('div.tl-years', { 'aria-hidden': 'true' }); this.range = h('input#scrub', { type: 'range', step: String(DAY), 'data-control': 'date', 'aria-label': 'Date shown', oninput: () => { this.pause(); this.go(+this.range.value); } });
    this.track = h('div.tl-track', this.canvas, this.years, this.range); root.append(this.btn, h('div.tl-now', this.when, this.pace), this.track); this.setSpeed(1);
    this.range.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); this.pause(); this.go(this.t + step * (e.shiftKey ? 30 : 1) * DAY); });
    new ResizeObserver(() => this.paint()).observe(this.track);
  }
  set(road) {
    this.road = road; this.from = Math.floor(road.start / DAY) * DAY; this.to = Math.floor(road.end / DAY) * DAY; this.range.min = this.from; this.range.max = this.to;
    const y0 = new Date(this.from).getUTCFullYear(), y1 = new Date(this.to).getUTCFullYear(), many = y1 - y0 > 11 ? Math.ceil((y1 - y0) / 8) : 1; this.years.replaceChildren(); for (let y = y0; y <= y1; y += many) { const p = clamp((Date.UTC(y, 0, 1) - this.from) / (this.to - this.from || 1), 0, 1); this.years.append(h('span', { style: `left:${p * 100}%` }, String(y))); }
  }
  go(t, quiet) { this.t = clamp(t, this.from, this.to); this.range.value = this.t; this.range.setAttribute('aria-valuetext', date(this.t)); this.when.textContent = date(this.t); this.when.dataset.date = isoDay(this.t); this.range.style.setProperty('--p', (this.t - this.from) / (this.to - this.from || 1)); this.paint(); if (!quiet) this.onDate(this.t, { playing: this.playing }); }
  setSpeed(i) { this.speed = clamp(i, 0, 2); this.pace.textContent = SPEEDS[this.speed].label; this.pace.dataset.speed = this.speed; }
  toggle() { this.playing ? this.pause() : this.play(); }
  play() { if (this.t >= this.to) this.go(this.from); this.playing = true; this.face(); let last = performance.now(), exact = this.t; const step = (now) => { if (!this.playing) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; exact += dt * SPEEDS[this.speed].days * DAY; const day = Math.floor(exact / DAY) * DAY; if (day !== this.t) this.go(day); if (exact >= this.to) return this.pause(); this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); this.onPlay?.(true); }
  pause() { if (!this.playing) return; this.playing = false; cancelAnimationFrame(this.raf); this.face(); this.onPlay?.(false); }
  face() { this.btn.replaceChildren(icon(this.playing ? 'pause' : 'play', 26)); this.btn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play the records'); this.btn.dataset.playing = this.playing; }
  paint() {
    const { road, canvas } = this, W = this.track.clientWidth, H = this.track.clientHeight; if (!road || !W || this.t == null) return; const dpr = Math.min(2, devicePixelRatio || 1); if (canvas.width !== W * dpr || canvas.height !== H * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; } const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const span = this.to - this.from || 1, x = (t) => ((t - this.from) / span) * W, base = H - 21, bins = Math.max(12, Math.min(160, Math.floor(W / 7))), step = span / bins, a = new Uint16Array(bins + 1), b = new Uint16Array(bins + 1); if (!this.peak || this.peakOf !== road || this.peakN !== bins) { const all = new Uint16Array(bins + 1); for (const r of road.list) all[Math.floor((r.date - this.from) / step)]++; this.peak = Math.max(...all); this.peakOf = road; this.peakN = bins; }
    let lastT = road.start; for (const r of road.list) { if (r.date > this.t) break; const k = Math.floor((r.date - this.from) / step); (isExposed(r) ? a : b)[k]++; if (r.date - lastT > 120 * DAY) { c.fillStyle = 'rgb(243 245 242 / .55)'; c.font = '500 12px Anek, sans-serif'; const w = x(r.date) - x(lastT); if (w > 70) { c.textAlign = 'center'; c.fillText('no records', x(lastT) + w / 2, base - 8); } } lastT = r.date; }
    const room = base - 12; for (let i = 0; i <= bins; i++) { const ha = (a[i] / this.peak) * room, hb = (b[i] / this.peak) * room, xx = (i / bins) * W; c.fillStyle = '#f3f5f2'; c.fillRect(xx, base - 3 - ha, W / bins - 1.6, ha); c.fillStyle = '#80857d'; c.fillRect(xx, base - 3 - ha - (ha && hb ? 1 : 0) - hb, W / bins - 1.6, hb); }
    c.fillStyle = '#ff8a00'; for (const s of road.spots) if (s.lit <= this.t) c.fillRect(x(s.lit) - 1, 1, 2, 7);
    const now = x(this.t); c.fillStyle = '#f3f5f2'; c.fillRect(0, base, now, 3); for (let q = 0; q < W; q += 18) if (q > now + 4) c.fillRect(q, base, Math.min(9, W - q), 3), 0;
  }
}
