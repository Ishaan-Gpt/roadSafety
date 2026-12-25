// The plain film: act one as it was, then the app, line by line.
import { at, LN, S, seg, C, W, H, clamp, E } from '../engine/lib.js';
import { app, clip, layer, over, sign, spot, type, U, cap, pill, g, total, font } from '../engine/film.js';
const L = (k) => LN(k).t, X = 0.35;
const run = (name, a, b, c, view, more) => layer(a - X, b, name, (t) => { app(c, t, view, S(t, a - X, a)); more?.(t); }, (t) => c.src(t));
const T = { d: at('hook', 'Give') - 0.4, dossier: L('dossier') - 0.3, lights: L('lights') - 0.3, luck: L('luck') - 0.3, own: L('own') - 0.3, check: L('check') - 0.3, uk: L('uk') - 0.3, after: L('after') - 0.2, limit: L('limit') - 0.2, close: L('close') - 0.3 };
const light = clip('dossier', [[T.d, 0], [T.dossier, 0.9]]);
run('hook', T.d, T.dossier + X, light, over([[T.d, 960, 540, 1920], [T.d + 3, 960, 540, 1920], [at('hook', 'light'), 180, 800, 700], [T.dossier, 180, 800, 640]]), (t) => { spot(light.box('open'), seg(t, at('hook', 'light'), at('hook', 'light') + 0.5), { pad: 22 }); sign('402 days before the official rule', 'Lit 19 April 2015. The rule was met on 25 May 2016', 960, 250, seg(t, at('hook', 'four'), at('hook', 'four') + 0.5), { al: 'center', lit: true, sz: 52 }); });
const D = clip('dossier', [[T.dossier, 0.9], [at('dossier', 'Open'), 'open'], [at('dossier', 'three'), 'evidence'], [at('dossier', 'work'), 'fixes', -0.6], [at('dossier', 'officer'), 'approval'], [at('dossier', 'on'), 'sheet'], [T.lights + X, 'end']]);
run('dossier', T.dossier, T.lights + X, D, over([[T.dossier, 200, 800, 700], [at('dossier', 'you'), 1590, 600, 760], [at('dossier', 'officer') + 1, 1590, 700, 760], [at('dossier', 'one') + 0.3, 960, 560, 1000]]));
const P = clip('play', [[T.lights, 'play', -0.4], [at('lights', 'steady') + 0.6, 'done'], [T.luck + X, 'end']]);
run('lights', T.lights, T.luck + X, P, over([[T.lights, 960, 540, 1920], [at('lights', 'come'), 700, 380, 1300], [at('lights', 'steady'), 800, 330, 1100], [T.luck, 900, 380, 1200]]), (t) => { const f = at('lights', 'steady'); spot(P.box('flashed'), seg(t, at('lights', 'come'), at('lights', 'come') + 0.4) * (1 - seg(t, f - 0.3, f)), { dim: 0.25 }); spot(P.box('steady'), seg(t, f, f + 0.4), { dim: 0.25 }); });
const K = clip('luck', [[T.luck, 'open', -0.5], [at('luck', 'random'), 'run'], [at('luck', 'official'), 11], [T.own + X, 'end']]);
run('luck', T.luck, T.own + X, K, over([[T.luck, 960, 540, 1920], [at('luck', 'random') + 0.5, 960, 540, 1920], [at('luck', 'official'), 1500, 620, 840], [T.own, 1500, 640, 800]]), (t) => { const s = at('luck', 'steady'); spot(K.box('row-official'), seg(t, at('luck', 'ninety'), at('luck', 'ninety') + 0.4) * (1 - seg(t, s - 0.3, s))); spot(K.box('row-steady'), seg(t, s, s + 0.4)); });
const O = clip('own', [[T.own, 'open', -0.6], [at('own', 'register'), 'drop'], [at('own', 'reads'), 'refused'], [T.check + X, 'end']]);
run('own', T.own, T.check + X, O, over([[T.own, 1200, 540, 1440], [at('own', 'reads'), 1300, 480, 1100], [at('own', 'why'), 1560, 500, 720]]), (t) => spot(O.box('refused'), seg(t, at('own', 'why'), at('own', 'why') + 0.4)));
const Q = clip('check', [[T.check, 'press', -0.6], [at('check', 'button'), 'press'], [at('check', 'again'), 'match'], [at('check', 'first') - 0.2, 'match', 1.7], [at('check', 'thirty'), 'first'], [T.uk + X, 'end']]);
run('check', T.check, T.uk + X, Q, over([[T.check, 1500, 380, 840], [at('check', 'again'), 1560, 420, 720], [at('check', 'thirty'), 1600, 380, 640]]), (t) => { const m = at('check', 'median'); spot(Q.box('first'), seg(t, at('check', 'thirty'), at('check', 'thirty') + 0.3) * (1 - seg(t, m - 0.2, m)), { pad: 5 }); spot(Q.box('median'), seg(t, m, m + 0.3), { pad: 5 }); });
const Z = clip('play', [[T.uk, 'done'], [T.limit + X, 'end']]);
run('uk', T.uk, T.limit + X, Z, over([[T.uk, 700, 600, 1200], [T.after, 700, 700, 900], [T.limit, 700, 800, 860]]), (t) => {
  const u = 1 - seg(t, T.after - 0.3, T.after);
  g.save(); g.globalAlpha = 0.72 * S(t, T.uk, T.uk + 0.5) * u; g.fillStyle = C.tar; g.fillRect(0, 0, W, H); g.restore();
  type('73%', 960, 470, 300, { f: '"Yatra One"', al: 'center', c: C.amber, a: seg(t, at('uk', 'seventy'), at('uk', 'seventy') + 0.4) * u });
  type('of 1,394 black spots, Amber Spot was first', 960, 580, 56, { al: 'center', a: seg(t, at('uk', 'seventy'), at('uk', 'seventy') + 0.4) * u });
  type('Great Britain 2021 to 2025, 2,90,255 crashes it had never seen', 960, 660, 46, { al: 'center', w: 450, a: seg(t, at('uk', 'two'), at('uk', 'two') + 0.4) * u });
  sign('43 deaths', 'in the crashes that followed at the places that lit', 960, 200, seg(t, at('after', 'forty') - 0.1, at('after', 'forty') + 0.4), { al: 'center', lit: true, sz: 56 });
});
const N = clip('nh9', [[T.limit, 'switch', -0.8], [at('limit', 'NH'), 'say'], [total, 'end']]);
run('limit', T.limit, total, N, over([[T.limit, 960, 540, 1920], [at('limit', 'NH'), 1300, 460, 1200], [at('limit', 'whole'), 1560, 480, 760]]), (t) => {
  const a = S(t, T.close - 0.2, T.close + 0.5); g.save(); g.globalAlpha = 0.9 * a; g.fillStyle = C.tar; g.fillRect(0, 0, W, H); g.restore();
  type('What comes next: one district and its register', 960, 330, 66, { al: 'center', w: 700, a: seg(t, at('close', 'what'), at('close', 'what') + 0.4) });
  type('Up to ₹10 lakh per spot can already be approved by an NHAI Project Director (NHAI guidelines, 2023)', 960, 440, 38, { al: 'center', w: 450, a: seg(t, at('close', 'district'), at('close', 'district') + 0.4) });
  type('No server, no sensors, runs in a browser', 960, 510, 38, { al: 'center', w: 450, a: seg(t, at('close', 'register'), at('close', 'register') + 0.4) });
  const e = seg(t, at('close', 'look') + 0.6, at('close', 'look') + 1.1);
  type('Amber Spot', 960, 690, 120, { f: '"Yatra One"', al: 'center', c: C.amber, a: e }); type('github.com/Ishaan-Gpt/roadSafety  ·  Road Safety Hackathon 2027, Theme 02', 960, 780, 40, { al: 'center', a: e }); type('Crash records: NHAI and IL&FS via Zenodo 7773156 (CC BY 4.0). UK Department for Transport (OGL v3.0)', 960, 840, 32, { al: 'center', w: 450, a: e });
});
layer(0, T.d, 'act one', () => { cap.v = false; U.grain = 0; });
