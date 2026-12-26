// The scroll is the reader's own: nothing is hijacked. The picture only follows it, a little late, the way a camera on a rail would.
import { luck, film, arrive, steps } from './wall.js';
import { LONG, LONG_PHONE, WORDS, LAST, STOPS, STOP_AT, D, dayAt, railAt } from './script.js';

const $ = (s) => document.getElementById(s), root = document.documentElement, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
const easeOut = (x) => 1 - (1 - x) ** 3, easeIn = (x) => x ** 3;
const plain = () => { root.className = 'js'; };
film();
if (root.classList.contains('live')) { arrive(); steps(); live().catch((e) => { console.error(e); plain(); luck(); }); } else luck();

async function live() {
  const T0 = performance.now(), Q = new URLSearchParams(location.search), fixed = Q.has('fixed'), phone = () => innerWidth < 700, lite = phone() || (navigator.hardwareConcurrency || 8) < 4;
  if (fixed) root.classList.add('fixed');
  // letters, each able to come and go by itself; a reader still gets the whole word
  const chapters = [...document.querySelectorAll('#story > .ch:not(.end)')].map((el, i) => {
    const say = el.querySelector('.say'), h = say.querySelector('h1, h2'), name = h.textContent;
    h.innerHTML = `<span class="sr">${name}</span><span aria-hidden="true">${name.split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span>${c}</span>`).join('')}</span>`).join(' ')}</span>`;
    return { el, say, name, letters: [...h.querySelectorAll('.w span')], rest: [say.querySelector('.line'), say.querySelector('.body')], at: WORDS[i], was: -1 };
  });
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ORIGIN = Date.UTC(2015, 0, 1);

  // ---- the scroll, measured in chapters
  let starts = [], vh = 1, W = 0, H = 0;
  const measure = () => {
    const L = phone() ? LONG_PHONE : LONG;
    chapters.forEach((c, i) => c.el.style.setProperty('--n', L[i]));
    vh = $('frame').offsetHeight;
    let y = 0;
    starts = L.map((n) => (y += n * vh) - n * vh);
    starts.push(y - vh); // the last chapter ends when its foot reaches the foot of the screen
  };
  const chapterAt = (y) => {
    let i = 0;
    while (i < 5 && y >= starts[i + 1]) i++;
    return i + clamp((y - starts[i]) / (starts[i + 1] - starts[i]));
  };
  const scrollFor = (c) => { const i = Math.min(5, Math.floor(c)); return starts[i] + (starts[i + 1] - starts[i]) * (c - i); };
  measure();

  // ---- the frame
  const roadLine = 'M9 468 C 7 430 15 402 18 366 C 21 330 14 306 17 268 C 20 224 28 204 26 160 C 24 112 17 92 21 52 C 23 30 27 18 26 0';
  const drawRail = () => {
    const h = $('rail').offsetHeight, d = roadLine.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${x} ${((y * h) / 468).toFixed(1)}`);
    $('rail').firstElementChild.setAttribute('viewBox', `0 0 40 ${h}`);
    for (const id of ['r-all', 'r-done']) $(id).setAttribute('d', d);
  };
  drawRail();
  const stops = STOPS.map(([label], i) => {
    const e = document.createElement('span');
    e.className = 'stop' + (i === 1 ? ' light' : i === 4 ? ' rule' : '');
    e.style.bottom = STOP_AT[i] * 100 + '%';
    e.innerHTML = `${label}<i></i>`;
    $('rail').append(e);
    return e;
  });
  const said = {}, put = (id, v) => { if (said[id] !== v) $(id).innerHTML = said[id] = v; };
  let data, crashesBy = [];
  const upTo = (list, day, k) => list.reduce((n, x) => n + (x[k] <= day ? 1 : 0), 0), many = (n, one, more) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : more}`;
  function frame(c) {
    const day = Math.floor(dayAt(c)), d = new Date(ORIGIN + day * 864e5), i = Math.min(5, Math.floor(c)), road = c > 4.9;
    put('g-day', String(d.getUTCDate()).padStart(2, '0'));
    put('g-month', MONTHS[d.getUTCMonth()]);
    put('g-year', String(d.getUTCFullYear()));
    if (data) {
      const here = upTo(data.here, day, 0);
      put('g-count', road ? many(crashesBy[day], 'crash on the road', 'crashes on the road') : here ? many(here, 'crash', 'crashes') + ' at km 497.75' : 'No crash yet at km 497.75');
      if (road) put('g-more', `<b class="lit">${many(upTo(data.lights, day, 1), 'amber light', 'amber lights')}</b><b class="blk">${many(upTo(data.black, day, 1), 'official black spot', 'official black spots')}</b>`);
      else if (c > 2) put('g-more', `<b>${many(day - D.light, 'day', 'days')}</b> since the clock first started`);
      $('g-more').classList.toggle('on', c > 3.02 && !(c > 4.8 && c < 5.2));
    }
    if (said.i !== i) {
      said.i = i;
      const w = document.querySelector('.where');
      w.classList.add('off');
      clearTimeout(frame.t);
      frame.t = setTimeout(() => { put('w-n', String(i + 1)); put('w-name', chapters[i].name); w.classList.remove('off'); }, fixed ? 0 : 320);
    }
    const r = railAt(c);
    $('r-done').style.strokeDasharray = `${r.toFixed(4)} 2`;
    $('r-now').style.bottom = (r * 100).toFixed(2) + '%';
    stops.forEach((s, j) => s.classList.toggle('past', r >= STOP_AT[j] - 0.0005));
    $('prompt').classList.toggle('off', c > 0.16);
    // on the last chapter the two actions stand in the middle; once the wall has come up the quiet link is back in its corner
    const over = c > 5.9;
    $('acts').classList.toggle('on', over);
    $('quiet').classList.toggle('off', over && scrollY < starts[6] + 90);
  }
  // words resolve out of a blur one letter after another, and leave the same way, only as fast as the page is moved
  function words(c, opening) {
    chapters.forEach((ch, i) => {
      const u = c - i, [a, b, d, e] = ch.at, live = u > a - 0.01 && u < e + 0.01;
      if (!live) { if (ch.was !== 0) { ch.was = 0; ch.say.classList.remove('on'); } return; }
      const key = u + opening * 10;
      if (key === ch.was) return;
      if (ch.was <= 0) ch.say.classList.add('on');
      ch.was = key;
      const n = ch.letters.length, pin = i ? seg(u, a, b) : opening, pout = seg(u, d, e);
      ch.letters.forEach((l, j) => {
        const f = j / (n - 1), x = easeOut(clamp(pin * 1.9 - f * 0.9)) * (1 - easeIn(clamp(pout * 1.9 - f * 0.9)));
        l.style.opacity = x.toFixed(3);
        l.style.filter = x > 0.995 ? 'none' : `blur(${((1 - x) * 0.16).toFixed(3)}em)`;
      });
      ch.rest.forEach((p, j) => { p.style.opacity = (easeOut(i === 5 ? seg(u, LAST[0] + j * 0.03, LAST[1] + j * 0.03) : clamp(pin * 1.8 - 0.55 - j * 0.25)) * (1 - easeIn(clamp(pout * 1.5 - 0.3 + j * 0.1)))).toFixed(3); });
    });
  }
  // tell the picture where the lettering is, so it can hold back its brightest paint just there
  const R0 = {}, rect = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  function shades(c) {
    const i = Math.min(5, Math.max(0, chapters.findIndex((ch) => ch.say.classList.contains('on')))), ch = chapters[i], m = phone() ? 0.8 : 1;
    if (R0.key !== W + 'x' + H + i + (c > 2.9)) {
      R0.key = W + 'x' + H + i + (c > 2.9);
      R0.gauge = rect(document.querySelector('.gauge'));
      R0.where = rect(document.querySelector('.where'));
      R0.rail = rect($('rail'));
      R0.quiet = rect($('quiet'));
      R0.prompt = rect($('prompt'));
      R0.title = rect(ch.letters[0].parentNode.parentNode.parentNode);
      R0.title[2] = Math.max(...ch.letters.map((l) => l.getBoundingClientRect().right)) - R0.title[0];
      R0.body = rect(ch.rest[0]);
      const b = rect(ch.rest[1]);
      R0.body[2] = Math.max(b[2], 1);
      R0.body[3] = b[1] + b[3] - R0.body[1];
    }
    const on = (e) => (ch.say.classList.contains('on') ? +e.style.opacity || 0 : 0);
    // the three in the corners reach out past the edge of the screen, so what shows is a soft falling-off of light, never a patch
    const [gx, gy, gw, gh] = R0.gauge, [wx, wy, ww, wh] = R0.where, [rx, ry, rw, rh] = R0.rail;
    world.shade(0, [gx - 400, gy - 400, gw + 380, gh + 380], 1, 330 * m, 0.13);
    world.shade(1, [wx + 20, wy - 400, ww + 400, wh + 392], 1, 260 * m, 0.13);
    world.shade(2, phone() ? [rx + 14, ry - 12, rw + 400, rh + 30] : [rx + 14, ry + 6, rw + 400, rh - 30], 1, phone() ? 74 : 230, phone() ? 0.105 : 0.12);
    world.shade(3, R0.title, Math.max(on(ch.letters[0]), on(ch.letters.at(-1))), 90 * m, 0.2);
    world.shade(4, R0.body, on(ch.rest[1]), 110 * m, 0.125);
    if (c < 0.3) world.shade(5, R0.prompt, 1 - c / 0.3, 60, 0.13);
    else world.shade(5, c > 5.8 ? rect($('acts')) : R0.quiet, 1, 60, 0.13);
  }
  const end = $('go-and-look'), finale = () => end.getBoundingClientRect();
  function shadeEnd() {
    const say = end.querySelector('.say'), h = rect(say.querySelector('h2')), b = rect(say.querySelector('.line')), z = rect(say.lastElementChild), far = [-999, -999, 1, 1];
    for (const i of [0, 1, 2]) world.shade(i, far, 0, 60, 0.13);
    world.shade(3, [h[0], h[1], phone() ? h[2] : W * 0.34, h[3]], 1, 90, 0.2);
    world.shade(4, [b[0], b[1], phone() ? b[2] : W * 0.4, z[1] + z[3] - b[1]], 1, 110, 0.11);
    world.shade(5, R0.quiet || far, 1, 60, 0.13);
  }
  let c = chapterAt(scrollY), opening = 0, opened = 0;
  measure();
  // the chapters have only just got their lengths, so a link to one of them has to be followed again
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  frame(c);

  // ---- the world
  const lane = (p) => $('lane').style.setProperty('--p', p.toFixed(3));
  lane(0.06);
  const [mod, road] = await Promise.all([import('../world/world.js'), fetch(new URL('./road.json', import.meta.url)).then((r) => r.json()), document.fonts.load('400 40px Yatra', 'A9'), document.fonts.load('400 40px "Yatra Deva"', 'कि')]);
  data = road;
  luck(road);
  let sum = 0;
  crashesBy = [...data.daily].map((x) => (sum += +x));
  lane(0.25);
  let step = 0;
  const world = await mod.makeWorld($('world'), data, { lite, fixed: fixed || Q.has('best'), rest: () => (lane(0.25 + 0.5 * Math.min(1, ++step / 12)), new Promise((r) => setTimeout(r))) });
  const size = () => { W = innerWidth; H = $('world').offsetHeight; world.resize(W, H); };
  size();
  await world.ready();
  lane(0.9);
  c = chapterAt(scrollY);
  world.draw(c, 0, 0);
  lane(1);

  let mx = 0, my = 0, tx = 0, ty = 0, last = 0, prev = 0, idle = 0, dead = false, clock = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (0.5 - e.clientY / innerHeight) * 2; } }, { passive: true });
  addEventListener('resize', () => {
    // a phone's address bar comes and goes: only a real change of shape redraws the set
    if (innerWidth === W && Math.abs($('world').offsetHeight - H) < 2) return;
    const keep = c;
    measure();
    size();
    drawRail();
    scrollTo(0, scrollFor(keep));
  });
  $('world').addEventListener('webglcontextlost', () => { dead = true; plain(); });
  function tick(now) {
    if (dead) return;
    requestAnimationFrame(tick);
    if (document.hidden || fixed) return;
    // behind the wall and the film nothing is drawn; the last scene opens when they have gone by
    const e = finale(), past = scrollY > starts[6] + vh * 1.05;
    if (past && e.top > vh) return void (last = 0);
    if (e.bottom < 0) return void (last = 0);
    if (past && c < 7) c = 7;
    if (!past && c >= 7) c = 6;
    const goal = past ? 7 + clamp(1 - e.top / vh, 0, 2) * 0.5 : chapterAt(scrollY), still = Math.abs(goal - c) < 0.0004;
    idle = still ? idle + 1 : 0;
    // at rest the picture only breathes, so every second frame is enough
    if (idle > 30 && opened && idle % 2) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    if (idle < 30) world.pace(now - prev);
    last = now;
    clock += dt;
    c = still ? goal : c + (goal - c) * (1 - Math.exp(-dt * 5.2));
    mx += (tx - mx) * (1 - Math.exp(-dt * 2));
    my += (ty - my) * (1 - Math.exp(-dt * 2));
    if (opened && opening < 1) opening = Math.min(1, opening + dt / 2.1);
    root.classList.toggle('over', c >= 7);
    if (c < 7) { frame(c); words(c, opening); shades(c); } else shadeEnd();
    world.draw(c, clock, dt, mx, my);
    prev = performance.now() - (performance.now() - now);
  }
  // the name is painted once a visit; after that the page opens as soon as the world is ready
  let seen = false;
  try { seen = sessionStorage.getItem('amber-seen'); sessionStorage.setItem('amber-seen', '1'); } catch { /* private window: show it again */ }
  requestAnimationFrame(tick);
  setTimeout(() => {
    $('load').classList.add('gone');
    opened = 1;
    if (c > 0.3) opening = 1;
    setTimeout(() => root.classList.remove('loading'), fixed ? 0 : 1200);
  }, fixed ? 0 : Math.max(0, (seen ? 500 : 2300) - (performance.now() - T0)));
  // for screenshots and checks: jump to a chapter position and hold it there. bare leaves out the shade behind the frame
  window.__story = {
    ready: true, info: world.info, project: world.project,
    at(x, t = 3.1, bare = false) { if (x < 7) { scrollTo(0, scrollFor(x)); c = x; opening = 1; root.classList.remove('over'); frame(x); words(x, 1); shades(x); } else { scrollTo(0, scrollY + end.getBoundingClientRect().top + (x - 7) * 2 * vh); $('quiet').classList.remove('off'); root.classList.add('over'); shadeEnd(); } if (bare) for (const i of [0, 1, 2, 5]) world.shade(i, [0, 0, 1, 1], 0, 60, 0.13); world.draw(x, t, 0); world.draw(x, t, 0); return world.info(); },
    get c() { return c; }, scrollFor, chapterAt,
  };
}
