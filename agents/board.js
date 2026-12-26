// Writes the four-letter code on the blank board of a demo photo, on plain pixels, so the server can do it too.
// letters: each one's width and a 64 by 72 mask, four bits a pixel, drawn from the Yatra One font.
const W = 64, H = 72;
export function board(img, code, letters) {
  const data = new Uint8ClampedArray(img.data), cos = Math.cos(-0.075), sin = Math.sin(-0.075), glyphs = [...code].map((c) => ({ w: letters[c][0], m: Uint8Array.from(atob(letters[c][1]), (x) => x.charCodeAt(0)) })), total = glyphs.reduce((n, g) => n + g.w, 0), fit = Math.min(1, 142 / total);
  const mask = (g, x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return 0; const i = y * W + x, b = g.m[i >> 1]; return (i & 1 ? b & 15 : b >> 4) / 15; };
  for (let y = 610; y < 722; y++) for (let x = 780; x < 948; x++) { let hit = 0; for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const dx = x + a - 863, dy = y + b - 662, u = (dx * cos + dy * sin) / fit + total / 2, v = -dx * sin + dy * cos - 6 + 42; let at = 0; for (const g of glyphs) { if (u >= at && u < at + g.w) { hit += mask(g, u - at + 4, v); break; } at += g.w; } } const k = hit / 4, i = (y * img.width + x) * 4; if (k) for (const [c, ink] of [[0, 0x22], [1, 0x21], [2, 0x1d]]) data[i + c] = data[i + c] * (1 - k) + ink * k; }
  return { data, width: img.width, height: img.height };
}
