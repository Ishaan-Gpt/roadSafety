// The second half of the page: the proof on the wall, the steps, the film. All of it reads without this file; this only makes it move.
import { DATE } from './script.js';
const $ = (s) => document.getElementById(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !root.classList.contains('live');

// ---- the scattered roads: three of the hundred rounds in bench/shuffle.mjs, drawn where they really fell
const A = 398.24, B = 521.12, NAME = { lights: 'started flashing', steadies: 'went steady', black: 'became an official black spot' };
export async function luck(data) {
  data ||= await (await fetch(new URL('./road.json', import.meta.url))).json();
  const lanes = Object.fromEntries([...document.querySelectorAll('.lane2')].map((e) => [e.dataset.k, e])), left = (km) => `${(((km - A) / (B - A)) * 98 + 1).toFixed(2)}%`;
  const real = { lights: data.lights.map((l) => [l[0], l[1]]), steadies: data.steady, black: data.black.map((l) => [l[0], l[1]]) };
  for (const k in real) {
    const e = lanes[k], list = [...real[k]].sort((a, b) => a[0] - b[0]);
    e.innerHTML = list.map(([km]) => `<i style="left:${left(km)}"></i>`).join('');
    // point at a light to read its kilometre and its day
    const tip = document.createElement('span');
    tip.className = 'tip';
    tip.hidden = true;
    e.append(tip);
    e.addEventListener('pointermove', (ev) => {
      const r = e.getBoundingClientRect(), km = A + (((ev.clientX - r.x) / r.width) * 100 - 1) / 98 * (B - A), best = list.reduce((m, x) => (Math.abs(x[0] - km) < Math.abs(m[0] - km) ? x : m));
      tip.textContent = `km ${best[0].toFixed(2)} ${NAME[k]} on ${DATE(best[1])}`;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(r.width - half, Math.max(half, (parseFloat(left(best[0])) / 100) * r.width))}px`;
    });
    e.addEventListener('pointerleave', () => (tip.hidden = true));
  }
  let round = -1, busy = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  async function scatter() {
    if (busy) return;
    busy = true;
    round = (round + 1) % data.rounds.length;
    const R = data.rounds[round], ks = ['flashing', 'steady', 'official'];
    for (const k of ks) for (const i of lanes[k].children) i.classList.add('up');
    await wait(round || lanes.flashing.children.length ? 620 : 0);
    for (const k of ks) lanes[k].innerHTML = [...R[k]].sort((a, b) => a - b).map((km, j, l) => `<i class="up" style="left:${left(km)};--d:${calm ? 0 : ((j / l.length) * 0.5).toFixed(2)}s"></i>`).join('');
    lanes.steady.offsetWidth;
    for (const k of ks) for (const i of lanes[k].children) i.classList.remove('up');
    $('round').textContent = `Round ${round + 1} of ${data.luck.rounds}: ${R.flashing.length} flashing, ${R.steady.length} steady, ${R.official.length} official.`;
    await wait(1000);
    busy = false;
  }
  $('again').hidden = false;
  $('scatter').addEventListener('click', scatter);
  if (calm) return scatter();
  // the first time they come into view they lift and fall three times by themselves, then wait to be asked
  new IntersectionObserver(async ([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    for (let i = 0; i < 3; i++) { await scatter(); await wait(1300); }
  }, { threshold: 0.45 }).observe($('luck'));
}

// ---- the film, if it is there. When the file is missing the section and the link to it are taken away.
export function film() {
  const box = $('film'), v = $('reel'), gone = () => { box.classList.add('none'); $('to-film').classList.add('none'); };
  const still = new Image();
  still.onload = () => {
    $('play').hidden = false;
    v.controls = false;
    const go = () => { v.controls = true; v.classList.add('on'); box.classList.add('playing'); v.play().catch(() => {}); v.focus({ preventScroll: true }); };
    $('play').firstElementChild.addEventListener('click', go);
    v.addEventListener('ended', () => box.classList.remove('playing'));
    // a browser that cannot play the file gets the file itself
    v.querySelector('source').addEventListener('error', () => { box.classList.remove('playing'); v.classList.remove('on'); v.controls = false; $('play').innerHTML = `<a class="main" href="${v.firstElementChild.getAttribute('src')}">This browser cannot play the film here. Open the file</a>`; });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused) v.pause(); }).observe(v);
  };
  still.onerror = gone;
  still.src = v.poster;
}

// ---- arriving: each thing on the wall comes into focus once
export function arrive() {
  const see = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); see.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  for (const box of document.querySelectorAll('.pf:not(.steps)')) [...box.querySelectorAll('.gauge, h2, .line, .body, .pair, .rows > div')].forEach((e, i) => { e.classList.add('soon'); e.style.setProperty('--w', `${Math.min(0.5, (i % 5) * 0.08)}s`); see.observe(e); });
}

// ---- six steps: one step at a time while the wall stands still, and the colour of the link in the corner
export function steps() {
  const box = $('how-it-works'), li = [...box.querySelectorAll('li')], q = $('quiet');
  let was = -1;
  const look = () => {
    const r = box.getBoundingClientRect(), n = Math.min(li.length - 1, Math.max(0, Math.floor((-r.top / (r.height - innerHeight)) * li.length)));
    if (n !== was) li.forEach((e, i) => (e.classList.toggle('on', i === n), e.classList.toggle('was', i < n)));
    was = n;
    const y = q.offsetTop + 12, w = $('wall').getBoundingClientRect();
    q.classList.toggle('ink', w.top < y && w.bottom - 0.76 * Math.max(170, innerWidth * 0.1625) > y);
    // a phone's wall is all words, and the last scene has the link in it
    q.classList.toggle('away', (innerWidth <= 900 && w.top < y) || $('go-and-look').getBoundingClientRect().top < innerHeight * 0.5);
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();
}
