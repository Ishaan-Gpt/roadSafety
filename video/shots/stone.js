// One stone, and what the road wrote on it. The picture is filmed in world/; here are only the words laid over it.
import { at, S, seg, C, W, H, clamp, E, mix } from '../engine/lib.js';
import { layer, type, sign, g, U, veil } from '../engine/film.js';
import { M, DATES } from '../build/story.js';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const say = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MON[m - 1]} ${y}`; };
const day = (t) => { let i = 0; while (i < DATES.length - 1 && t >= DATES[i + 1][0]) i++; return DATES[i][1]; };
const D0 = 0.35;
const win = (t, a, b, f = 0.35) => S(t, a, a + f) * (1 - S(t, b - f, b));
// the one quiet number: how far along the years we are
layer(0, M.MAP - 0.3, 'date', (t) => {
  const a = S(t, D0, D0 + 0.6) * (1 - S(t, M.RISE + 0.9, M.RISE + 1.5));
  // a little shade in the corner, only as much as white letters need on a bright sky
  g.save(); g.globalAlpha = a; g.translate(1640, 110); g.scale(2.1, 1); const k = g.createRadialGradient(0, 0, 10, 0, 0, 260); k.addColorStop(0, 'rgba(24,22,18,.46)'); k.addColorStop(0.5, 'rgba(24,22,18,.24)'); k.addColorStop(1, 'rgba(24,22,18,0)'); g.fillStyle = k; g.fillRect(-300, -260, 600, 520); g.restore();
  type(say(day(t)), 1836, 124, 66, { w: 700, a, al: 'right' });
  const L = [
    [0.6, M.SCR[0] - 0.35, 'Reconstruction from this highway’s crash records'],
    [M.SCR[0], M.SCR[1], 'A rider comes down'], [M.SCR[1], M.SCR[2], 'Another rider'], [M.SCR[2], M.NIGHT - 1.7, 'A third, badly hurt'],
    [M.S2 - 0.1, M.MIST - 0.25, 'A rider is killed'], [M.S3 - 0.1, M.S4 - 0.25, 'A person on foot is killed'], [M.S4 - 0.1, M.S5 - 0.12, 'Another person on foot'],
    [M.S5 + 0.1, M.PAINT + 0.4, 'Officially a black spot, at last'],
    [M.CLEAN - 0.5, M.LIT, 'The same records, one day at a time'], [M.LIT + 0.1, M.RISE + 0.9, 'Amber'],
  ];
  for (const [p, q, s] of L) type(s, 1836, 182, 42, { al: 'right', w: 550, a: win(t, p, q, 0.22) * a });
});
layer(10.4, M.NIGHT + 0.25, 'the rule', (t) => {
  const a = win(t, at('rule', 'five') - 0.1, M.NIGHT + 0.2, 0.4);
  sign('India’s black spot rule', ['5 crashes with a death or grievous', 'injury, or 10 deaths, in 3 years'], 1836, 290, a, { sz: 56, al: 'right' });
});
layer(M.LIT, M.RISE + 1, '402 days', (t) => {
  const a = S(t, at('hook', 'four') - 0.1, at('hook', 'four') + 0.35) * (1 - S(t, M.RISE + 0.35, M.RISE + 0.8));
  type('402', 1130, 470, 250, { f: '"Yatra One"', c: C.tar, a, sh: 0 }); type('days before the rule was met', 1138, 545, 50, { c: C.tar, a, w: 600, sh: 0 });
});
// up through the evening haze and into the map
layer(M.RISE + 1.0, M.MAP + 0.75, 'cloud', (t) => veil(t, clamp(Math.min(seg(t, M.RISE + 1.0, M.MAP - 0.05), 1 - seg(t, M.MAP + 0.1, M.MAP + 0.7))) * 1.0, '#8c7a63', '#f0dcb8', { speed: 1.5, edge: 0.1 }));
