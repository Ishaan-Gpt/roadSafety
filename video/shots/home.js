// Back at the stone, at dusk, with its light on. What comes next, and who made the records.
import { at, S, seg, C, W, H, clamp } from '../engine/lib.js';
import { layer, type, g, total } from '../engine/film.js';
import { M } from '../build/story.js';
const A = (w, n) => at('close', w, n), X = 1060;
layer(A('what') - 0.4, total, 'next', (t) => {
  const out = 1 - S(t, A('stop') - 0.9, A('stop') - 0.3), a = (w, d = 0) => S(t, A(w) + d, A(w) + d + 0.45) * out;
  type('What comes next', X, 150, 42, { c: C.brick, w: 700, sh: 0, a: a('what', -0.1) });
  type('One district and its register', X, 222, 60, { c: C.tar, w: 750, sh: 0, a: a('one', -0.1) });
  type('Up to ₹10 lakh a spot can already be approved', X, 300, 40, { c: C.tar, w: 550, sh: 0, a: a('register') });
  type('by an NHAI Project Director (NHAI guidelines, 2023)', X, 348, 36, { c: C.tar, w: 450, sh: 0, a: a('register') });
  type('No server. No sensors. Runs in a browser.', X, 420, 40, { c: C.tar, w: 550, sh: 0, a: a('thing') });
});
layer(A('look') + 0.35, total, 'card', (t) => {
  const a = S(t, A('look') + 0.35, A('look') + 0.9);
  type('Amber Spot', X - 4, 220, 122, { f: '"Yatra One"', c: C.tar, sh: 0, a });
  type('github.com/Ishaan-Gpt/roadSafety', X, 318, 46, { c: C.tar, w: 650, sh: 0, a });
  type('Road Safety Hackathon 2027, Theme 02', X, 370, 38, { c: C.tar, w: 500, sh: 0, a });
  type('Crash records: NHAI and IL&FS, Zenodo 7773156 (CC BY 4.0)', X, 440, 30, { c: C.tar, w: 500, sh: 0, a });
  type('UK Department for Transport (OGL v3.0)', X, 480, 30, { c: C.tar, w: 500, sh: 0, a });
});
