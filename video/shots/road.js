// The app itself, in one take, under a camera that never stops. Boxes come from the take, so a light always sits on the thing it names.
import { at, S, seg, C, W, H, clamp, E, TL } from '../engine/lib.js';
import { app, clip, layer, over, sign, spot, type, g, veil } from '../engine/film.js';
import { M } from '../build/story.js';
import REC from '../rec/index.js';
const R = REC[TL.take], c = clip(TL.take, [[R.t0, 0], [R.t0 + R.n / 24, R.n / 24]]), A = at, B = R.boxes;
const a0 = M.MAP - 0.35, a1 = M.DOWN + 0.55;
const mid = (k, w, dx = 0, dy = 0) => [B[k][0] + B[k][2] / 2 + dx, B[k][1] + B[k][3] / 2 + dy, w];
const view = over([
  [a0, ...mid('open', 460)], [A('dossier', 'open') + 0.3, ...mid('open', 560)], [A('dossier', 'you'), 760, 520, 1500], [A('dossier', 'three') + 0.1, 1560, 560, 860], [A('dossier', 'on') - 0.3, 1570, 600, 820], [A('dossier', 'one') + 0.8, 960, 420, 1180], [A('dossier', 'print') + 0.3, 960, 330, 1000],
  [A('lights', 'means') + 0.35, 1590, 500, 820], [A('lights', 'look') - 0.1, 1590, 490, 800], [A('lights', 'few') + 0.2, 960, 540, 1900], [A('lights', 'but') - 0.3, 900, 560, 1760], [A('lights', 'has') + 0.1, 1590, 500, 820], [A('lights', 'stricter') + 0.3, 1580, 500, 800], [A('lights', 'money') + 0.1, 620, 660, 1160], [A('lights', 'go') + 0.4, 700, 620, 1300],
  [A('luck', 'scatter') + 0.6, 1060, 540, 1700], [A('luck', 'random') + 0.6, 960, 540, 1880], [A('luck', 'gives'), 1300, 600, 1240], [A('luck', 'ninety') - 0.2, 1600, 650, 640], [A('luck', 'once'), 1600, 610, 620],
  [A('own', 'drop') + 0.5, 1360, 480, 1120], [A('own', 'register') + 0.4, 1240, 540, 1360], [A('own', 'reads') + 0.2, 1000, 540, 1800], [A('own', 'tells'), 1560, 600, 760], [A('own', 'away'), 1580, 620, 720],
  [A('check', 'button') - 0.1, 1480, 360, 880], [A('check', 'out') + 0.2, 1580, 600, 720], [A('check', 'thirty') - 0.3, ...mid('first', 660, 0, 0)], [A('check', 'days'), ...mid('first', 620, 0, 0)],
  [A('uk', 'then') + 0.8, 1100, 560, 1600], [A('uk', 'spots'), 900, 540, 1840],
  [A('after', 'road'), 760, 600, 1500], [A('after', 'killed'), 640, 660, 1240],
  [A('limit', 'every'), 900, 540, 1800], [A('limit', 'because') + 0.1, 760, 420, 1300], [A('limit', 'the') + 0.4, 960, 540, 1920], [A('limit', 'hardly') + 0.6, 1500, 620, 860], [A('limit', 'one'), 1560, 700, 700], [A('limit', 'whole') + 0.3, 1300, 620, 1240], [M.DOWN + 0.3, 900, 560, 1700], [a1 + 0.2, 860, 580, 1500],
]);
const pulse = (t, a, b, f = 0.35) => seg(t, a, a + f) * (1 - seg(t, b - f, b));
layer(a0, a1, 'app', (t) => {
  app(c, t, view, S(t, M.MAP - 0.2, M.MAP + 0.1) * (1 - S(t, M.DOWN + 0.15, M.DOWN + 0.5)));
  spot(B['key-flashing'], pulse(t, A('lights', 'means') + 0.35, A('lights', 'since') + 0.1), { dim: 0.25, pad: 7 });
  spot(B['key-steady'], pulse(t, A('lights', 'steady') + 0.3, A('lights', 'that') + 0.1), { dim: 0.25, pad: 7 });
  spot(B['row-official'], pulse(t, A('luck', 'ninety') - 0.1, A('luck', 'our')), { dim: 0.3, pad: 6 });
  spot(B['row-steady'], pulse(t, A('luck', 'our') + 0.1, A('own', 'drop') + 0.1), { dim: 0.3, pad: 6 });
  spot(B.first, pulse(t, A('check', 'thirty') - 0.1, A('check', 'by') + 0.2), { dim: 0.3, pad: 5 });
  spot(B.median, pulse(t, A('check', 'median') - 0.1, A('uk', 'then') + 0.3), { dim: 0.3, pad: 5 });
}, (t) => c.src(t));
// the British roads are too many records for a browser, so their number is type, with where it comes from under it
layer(A('uk', 'then'), A('after', 'back') + 0.5, 'uk', (t) => {
  const u = 1 - S(t, A('after', 'back') - 0.35, A('after', 'back') + 0.25);
  g.save(); g.globalAlpha = 0.80 * S(t, A('uk', 'then') + 0.1, A('uk', 'then') + 0.8) * u; g.fillStyle = C.tar; g.fillRect(0, 0, W, H); g.restore();
  const a = S(t, A('uk', 'two'), A('uk', 'two') + 0.5) * u, b = S(t, A('uk', 'seventy') - 0.05, A('uk', 'seventy') + 0.4) * u;
  type('2,90,255 British crashes', 960, 300, 84, { al: 'center', w: 700, a }); type('Great Britain, 2021 to 2025. The rule was fixed before it saw any of them.', 960, 372, 42, { al: 'center', w: 450, a });
  // every black spot there, one dot each: amber where our light was first
  if (b > 0) for (let i = 0, n = 1394, k = Math.floor(1016 * E.soft(seg(t, A('uk', 'seventy') - 0.05, A('uk', 'spots') + 0.2))); i < n; i++) { const x = 132 + Math.floor(i / 14) * 16.6, y = 470 + (i % 14) * 16.6; g.globalAlpha = b * (i < k ? 0.34 : 0.17); g.fillStyle = i < k ? C.amber : C.lime; g.beginPath(); g.arc(x, y, 5.2, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  type('73%', 960, 690, 300, { f: '"Yatra One"', al: 'center', c: C.amber, a: b }); type('first at 1,016 of the 1,394 black spots there', 960, 780, 52, { al: 'center', w: 600, a: b });
  type('Records: UK Department for Transport, Open Government Licence v3.0', 960, 872, 32, { al: 'center', w: 450, a: a * 0.85 });
});
layer(A('after', 'back'), A('limit', 'it') + 0.6, 'after', (t) => {
  const a = seg(t, A('after', 'see') - 0.1, A('after', 'see') + 0.4) * (1 - S(t, A('limit', 'it'), A('limit', 'it') + 0.45));
  sign('43 people killed after the light', ['in 242 serious crashes, at the 48 places it lit', 'on this road, 2015 to 2017'], 1010, 180, a, { lit: true, sz: 50 });
});
layer(M.DOWN - 0.45, M.DOWN + 1.2, 'cloud', (t) => veil(t, clamp(Math.min(seg(t, M.DOWN - 0.45, M.DOWN + 0.2), 1 - seg(t, M.DOWN + 0.45, M.DOWN + 1.15))), '#8c7a63', '#f0dcb8', { speed: 1.5, edge: 0.1 }));
