// Act 1. The stone is painted, three riders come down, and the official count goes up by one stroke at a time.
import { THREE, C, E, S, LN, at, clamp, kf, look, mix, seg, v3, rnd, wob, H, W } from '../engine/lib.js';
import { U, big, cam, cap, g, label, shot, tag, proj } from '../engine/film.js';
import { stroke } from '../kit/stone.js';
import { SKY, blend, chalk, drawChalk, face, folk, home, note, roll, scene, stone, stroll, world } from './stage.js';

const REC = 'Reconstruction from the highway’s crash records';
const T = {
  white: 0.98,
  days: at('open', 'so') - 0.1,
  road: at('open', 'when') - 0.02,
  five: at('rule', "India's") - 0.2,
  rain: at('rule', 'before') - 0.1,
  moon: at('rule', 'and') - 0.12,
  bar: at('rule', 'five', 2) - 0.1,
  wide: at('rule', 'killed') - 0.05,
  end: at('hook', 'Give') - 0.15,
};

// 1. the lens is the stone, and somebody is whitewashing it
shot(
  0,
  T.white,
  'Being painted',
  (t) => {
    scene(SKY.march, t, { who: [folk.brush], focus: v3(-8, 0, 0) });
    stone.visible = false;
    look(cam, v3(-7.2, 0.86, 0), v3(-12, 1.0, -0.7), 58);
    const K = [
      [0.0, 0.34, 1],
      [0.36, 0.62, -1],
      [0.64, 0.93, 1],
    ];
    const i = K.findIndex(([, b]) => t < b + 0.02),
      [a, b, dir] = K[i < 0 ? 2 : i],
      u = clamp((t - a) / (b - a)),
      near = Math.sin(Math.PI * clamp(u * 1.05)) ** 0.5;
    folk.brush.position.set(mix(-8.35, -7.62, near), 0.93 + 0.13 * (1 - 2 * u) * 1.4, dir * 0.24 * (1 - 2 * u));
    folk.brush.rotation.set(-0.35 * dir, Math.PI, 0.35 - 0.3 * near);
    // wet lime on the lens, one pass at a time
    const Y = [
      [-60, 210, 1980, 330],
      [1980, 600, -60, 520],
      [-60, 860, 1980, 900],
    ];
    K.forEach(([p, q], n) => stroke(g, ...Y[n], 470, n % 2 ? '#e3e8dd' : C.lime, clamp((t - p - 0.06) / (q - p - 0.08)), 31 + n * 13));
    U.fl = 0.95 * seg(t, T.white - 0.12, T.white - 0.02);
    U.vig = 0.15;
  },
  { t: 0.5, cam: 'We are the stone; the brush comes straight at the lens', snd: 'Three wet slaps of a brush' },
);

// 2. fresh paint, and everyone has somewhere else to be
shot(
  T.white,
  T.days,
  'Nobody looks',
  (t, u, d) => {
    scene(SKY.march, t, { s: { age: 0.05 }, who: [folk.sari, folk.boy, folk.lungi, folk.bucket] });
    stroll(folk.sari, 2.2, -0.62, -1.25, d);
    stroll(folk.boy, 0.2, -1.1, -1.5, d, 0.76);
    stroll(folk.lungi, -4.6, -1.0, 1.3, d);
    folk.bucket.position.set(0.32, 0, 0.62);
    home(0.02 + 0.06 * u);
    U.fl = 1 - seg(d, 0, 0.22);
    note(REC);
  },
  { cam: 'Low, at the height of the stone; it is the only still thing', snd: 'Feet on gravel, a palash bird, a lorry far off' },
);

// 3. days go round it like a clock
const DAY = [SKY.march, SKY.dusk, SKY.moon, SKY.may];
shot(
  T.days,
  T.road,
  'The spring of 2015',
  (t, u, d) => {
    const x = u * 2.45 + 0.15,
      c = (x % 1) * 4,
      i = Math.floor(c),
      a = DAY[i],
      b = DAY[(i + 1) % 4],
      k = { ...blend(a, b, E.soft(clamp(c - i))), palash: 1, straw: 0, crop: SKY.march.crop, cropH: 1 };
    k.az = mix(-1.1, 1.5, x % 1);
    k.el = 0.12 + 0.95 * Math.abs(Math.sin((x % 1) * Math.PI * 2));
    scene(k, t, { s: { age: 0.05 + 0.2 * u }, who: [folk.cycle, folk.lorry, folk.sari2, folk.bike] });
    roll(folk.cycle, 5.5, -1.15, -9, d);
    roll(folk.lorry, 26, -4.2, -26, d);
    roll(folk.bike, 30, -2.9, -15, d);
    stroll(folk.sari2, -7, -1.0, 4.2, d);
    home(0.08 + 0.05 * u);
    note(REC);
    big('March 2015', null, 1864, 96, seg(d, 0.1, 0.4), { al: 'right', sz: 96 });
  },
  { cam: 'Locked; two days and nights go past in two seconds', snd: 'Traffic smears by, bells, a horn' },
);

// 4. three marks on the tar. No crash is ever shown, only where it was
const M = [at('open', 'three'), at('open', 'down'), at('open', 'six')];
shot(
  T.road,
  T.five,
  'Three riders in six weeks',
  (t, u) => {
    const k = blend(blend(SKY.may, SKY.march, seg(t, M[0], M[0] + 0.5)), SKY.april, S(t, M[2] - 0.3, M[2] + 0.3, 'soft'));
    scene({ ...k, az: mix(0.35, 1.2, u), straw: 0 }, t, { s: { age: 0.3 } });
    drawChalk(M.map((m) => seg(t, m - 0.08, m + 0.62)));
    const x = mix(1.7, -1.0, E.soft(u));
    look(cam, v3(x + 0.4, mix(2.15, 2.4, u), -5.9), v3(x - 0.15, 0.1, -2.6), 44, 0.03);
    note(REC);
  },
  { cam: 'Over the road, sliding from the first mark to the third', snd: 'Three scratches of chalk, each lower' },
);

// 5. what the official rule is waiting for
shot(
  T.five,
  T.rain,
  'The rule waits for five',
  (t, u) => {
    const w = at('rule', 'waits');
    scene({ ...SKY.april, az: 0.75, el: 0.75 }, t, { s: { age: 0.4, ghost: S(t, w - 0.1, w + 0.4), n: 0.999 * S(t, T.five + 0.02, T.five + 0.34, 'soft') } });
    const f = face(0, 0.36);
    look(cam, v3(1.05, 0.4, mix(-0.42, -0.2, u)), v3(f.x, 0.4, f.z + 0.1), 40, -0.02);
    label('The official black-spot rule', '5 crashes with death or grievous injury, or 10 deaths, in 3 years', 1010, 236, seg(t, w, w + 0.5), { sz: 46 });
    tag(face(-0.075, 0.2), '19 April 2015', null, seg(t, T.five + 0.25, T.five + 0.8), { dx: -210, dy: 60, sz: 44 });
    note(REC);
  },
  { cam: 'Macro on the painted face; five empty places', snd: 'Brush stroke, then a clock-like tick' },
);

// 6. monsoon. A lamp goes behind the stone and does not come out
shot(
  T.rain,
  T.moon,
  'The lamp that does not come out',
  (t, u, d) => {
    const gone = S(t, T.rain + 1.25, T.rain + 1.5, 'soft');
    scene(SKY.rainNight, t, { s: { age: 0.5, ghost: 1, n: 1 + 0.999 * S(t, T.moon - 0.62, T.moon - 0.28, 'soft') }, who: [folk.lamp] });
    look(cam, v3(2.55, 0.6, 1.0), v3(-3.2, 0.78, -1.75), 42);
    // aim: the line of sight that passes through the middle of the stone
    const a = seg(t, T.rain - 0.7, T.rain + 1.4),
      z = -14.2,
      k = (z - cam.position.z) / (0 - cam.position.z),
      hide = cam.position.x + (0 - cam.position.x) * k;
    folk.lamp.set(v3(mix(-62, hide, a), 0.95, z), 1 - gone, 10);
    U.sat = 1 - 0.35 * gone;
    note(REC);
    label('19 July 2015', '9 at night', 1300, 200, seg(d, 0.15, 0.5), { sz: 50 });
  },
  { t: T.rain + 1.0, cam: 'Locked; the stone covers the place on the road', snd: 'Rain, an engine coming closer, then only rain' },
);

// 7. two nights running
shot(
  T.moon,
  T.bar,
  'Two nights running',
  (t, u, d) => {
    const two = t > T.moon + 0.95;
    scene({ ...SKY.moon, az: two ? 1.05 : 1.45, el: two ? 0.62 : 0.8 }, t, {
      s: { age: 0.55, ghost: 1, n: two ? 3 + 0.999 * S(t, T.moon + 0.98, T.moon + 1.25, 'soft') : 2 + 0.999 * S(t, T.moon + 0.15, T.moon + 0.45, 'soft') },
      who: [folk.sandals],
    });
    folk.sandals.position.set(0.62, 0.012, -0.5);
    folk.sandals.rotation.y = 2.75;
    look(cam, v3(mix(1.62, 1.52, u), 0.27, mix(-0.83, -0.72, u)), v3(-0.3, 0.3, -0.12), 42);
    U.sat = 0.85;
    note(REC);
    label(two ? '14 March 2016' : '13 March 2016', '2 in the morning', 1300, 200, seg(t, two ? T.moon + 0.95 : T.moon + 0.05, two ? T.moon + 1.15 : T.moon + 0.4), { sz: 50, seed: two ? 8 : 3 });
  },
  { t: T.moon + 1.4, cam: 'On the ground; a pair of sandals nobody has come back for', snd: 'Crickets, one stroke, one more stroke' },
);

// 8. five. Now it is official
shot(
  T.bar,
  T.wide,
  'Five',
  (t, u) => {
    const th = at('rule', 'three');
    scene(SKY.may, t, { s: { age: 0.62, ghost: 1, n: 4 + S(t, T.bar + 0.04, T.bar + 0.26, 'soft') } });
    const f = face(0.02, 0.25);
    look(cam, v3(mix(0.82, 0.92, E.out(u)), 0.3, mix(-0.3, -0.34, u)), v3(f.x, 0.3, f.z), 40, mix(-0.03, 0, E.out(u)));
    label('25 May 2016', 'Now officially a black spot', 1180, 210, seg(t, T.bar + 0.2, T.bar + 0.6), { sz: 50 });
    const k = S(t, th, th + 0.5);
    if (k > 0) {
      const a = proj(face(-0.035, 0.115)),
        b = proj(face(0.105, 0.115));
      g.save();
      g.strokeStyle = C.brick;
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(a.x, a.y + 14);
      g.lineTo(mix(a.x, b.x, k), mix(a.y, b.y, k) + 14);
      g.stroke();
      g.restore();
    }
    note(REC);
  },
  { cam: 'Close, a small recoil as the bar crosses the four', snd: 'The bar lands like a gate; music stops' },
);

// 9. nothing moves but the grass
shot(
  T.wide,
  T.end,
  'And nobody asked',
  (t, u) => {
    scene(SKY.may, t, { s: { age: 0.62, n: 5 } });
    const k = E.soft(u);
    look(cam, v3(mix(2.3, 6.2, k), mix(0.7, 3.3, k), mix(0.2, 2.2, k)), v3(mix(-0.5, -4, k), 0.6, -0.6), mix(38, 46, k));
    U.sat = 0.9;
    note(REC);
  },
  { cam: 'Rises and backs away until the stone is small', snd: 'Near silence, wind in dry paddy' },
);
export const ACT1 = T;
