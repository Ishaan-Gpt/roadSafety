// What the photo reader may say. It gets the writing found in the picture and how bright the sky is, and it can only add
// a warning for the engineer. It never accepts a repair, and it never refuses one, because it can misread.
const SAME = { O: '0', Q: '0', D: '0', I: '1', L: '1', S: '5', B: '8', Z: '2', G: '6' }, plain = (s) => [...s].map((c) => SAME[c] || c).join('');
const off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
/** 'read': the code is on the board. 'close': one letter differs. 'other': a clear four-letter code, but not this one. 'none': nothing like it. */
export function boardSays(words, code) {
  let best = 'none', said = null;
  for (const w of words) for (let i = 0; i + code.length <= w.text.length; i++) {
    const cut = w.text.slice(i, i + code.length), n = off(plain(cut), plain(code));
    if (!n) return { state: 'read', said: cut };
    if (n === 1 && best !== 'close') { best = 'close'; said = cut; }
  }
  if (best === 'none') { const w = words.filter((x) => x.text.length === code.length && x.sure > 0.85 && /[A-Z]/.test(x.text)).sort((a, b) => b.sure - a.sure)[0]; if (w) return { state: 'other', said: w.text }; }
  return { state: best, said };
}
/** The photo's clock says night but its sky is bright, or the other way round. Phone night modes brighten a picture, so the limits are wide apart. */
export const skySays = (sky, dark) => (dark && sky > 0.55 ? 'bright' : !dark && sky < 0.12 ? 'dark' : 'fits');
