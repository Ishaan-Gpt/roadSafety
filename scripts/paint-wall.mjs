// Paints the limewashed wall that the second half of the story is written on, and the shadow of a neem branch that lies across it.
//   node scripts/paint-wall.mjs    writes site/story/wall/*.webp
import { mkdir, writeFile } from 'node:fs/promises';
import { open, bytes } from './story-kit.mjs';

const out = new URL('../site/story/wall/', import.meta.url);
await mkdir(out, { recursive: true });
const { browser, base, close } = await open(), page = await browser.newPage();
await page.goto(base + 'docs/facts.md');
const PAINT = {
  // a tile that repeats without a seam in both directions
  wash: [1600, 1600, 0.62, (g, W, H, R) => {
    const wrap = (x, y, r, f) => { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) if (x + dx + r > 0 && x + dx - r < W && y + dy + r > 0 && y + dy - r < H) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
    g.fillStyle = '#ebe5d6';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const r = 160 + 380 * R(i), c = R(i + 9) > 0.5 ? '255,250,236' : '176,160,132', a = 0.05 + 0.07 * R(i + 4);
      wrap(R(i + 1) * W, R(i + 2) * H, r, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); });
    }
    // the coir brush: each stroke is a bunch of bristle lines, laid mostly up and down and a little crooked
    for (let i = 0; i < 900; i++) {
      const L = 130 + 330 * R(i), w = 34 + 62 * R(i + 5), an = (R(i + 7) > 0.28 ? 1.45 : 0.2) + (R(i + 8) - 0.5) * 0.8, light = R(i + 3) > 0.46;
      wrap(R(i + 21) * W, R(i + 77) * H, L, () => {
        g.rotate(an);
        g.lineCap = 'round';
        for (let k = 0; k < 11; k++) {
          const y = (k / 10 - 0.5) * w, s = R(i * 13 + k), e = R(i * 17 + k);
          g.strokeStyle = light ? `rgba(252,248,236,${0.05 + 0.16 * R(i * 7 + k)})` : `rgba(166,150,122,${0.02 + 0.07 * R(i * 7 + k)})`;
          g.lineWidth = 1.5 + 4 * R(i * 3 + k);
          g.beginPath();
          g.moveTo(-L / 2 + 40 * s, y);
          g.quadraticCurveTo(0, y + 9 * (R(i + k * 5) - 0.5), L / 2 - 60 * e, y + 5 * (s - e));
          g.stroke();
        }
      });
    }
    // old rain
    for (let i = 0; i < 26; i++) {
      const L = 240 + 500 * R(i + 300), w = 3 + 14 * R(i + 301);
      wrap(R(i + 302) * W, R(i + 303) * H, L, () => { const q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, 'rgba(120,104,78,0)'); q.addColorStop(0.2, `rgba(120,104,78,${0.03 + 0.05 * R(i + 305)})`); q.addColorStop(1, 'rgba(120,104,78,0)'); g.fillStyle = q; g.fillRect(-w / 2, 0, w, L); });
    }
    // where the wash has flaked, an older pale blue coat and the plaster under it
    for (let i = 0; i < 20; i++) {
      const r = 3 + 11 * R(i + 400) ** 3;
      wrap(R(i + 401) * W, R(i + 402) * H, 60, () => {
        for (const [c, k] of [['rgba(150,132,104,.34)', 1.22], [R(i + 9) > 0.4 ? '#d3c6ab' : '#cbd1c8', 1]]) {
          g.fillStyle = c;
          g.beginPath();
          for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.283, q = r * k * (0.6 + 0.7 * R(i * 12 + j)); g.lineTo(Math.cos(a) * q * 1.5, Math.sin(a) * q); }
          g.fill();
        }
      });
    }
    for (let i = 0; i < 7; i++) wrap(R(i + 500) * W, R(i + 501) * H, 420, () => {
      g.strokeStyle = 'rgba(112,98,76,.32)';
      g.lineWidth = 1.1;
      g.beginPath();
      let x = 0, y = 0;
      for (let k = 0; k < 13; k++) g.lineTo((x += 26 * (R(i * 30 + k) - 0.35)), (y += 12 + 18 * R(i * 40 + k)));
      g.stroke();
    });
  }],
  // the top of the wall, painted yellow like the head of a kilometre stone
  cap: [1600, 300, 0.8, (g, W, H, R) => {
    const top = (x) => 20 + 6 * Math.sin((x / W) * 6.283 * 2) + 5 * Math.sin((x / W) * 6.283 * 5 + 1), low = (x) => 236 + 7 * Math.sin((x / W) * 6.283 * 3 + 2) + 5 * Math.sin((x / W) * 6.283 * 11);
    g.beginPath();
    for (let x = 0; x <= W; x += 8) g.lineTo(x, top(x));
    for (let x = W; x >= 0; x -= 8) g.lineTo(x, low(x) + 5 * R(x % W));
    g.closePath();
    g.fillStyle = '#e4bf37';
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 230; i++) {
      const L = 90 + 200 * R(i), x = R(i + 2) * W, y = R(i + 3) * H, w = 16 + 26 * R(i + 7), light = R(i + 5) > 0.5, an = (R(i + 8) - 0.5) * 0.5;
      for (const d of [-W, 0, W]) for (let k = 0; k < 9; k++) {
        const v = (k / 8 - 0.5) * w, c = Math.cos(an), n = Math.sin(an), l = L * (0.7 + 0.3 * R(i * 9 + k));
        g.strokeStyle = light ? `rgba(250,222,116,${0.04 + 0.13 * R(i * 5 + k)})` : `rgba(176,122,18,${0.02 + 0.07 * R(i * 5 + k)})`;
        g.lineWidth = 2 + 4 * R(i * 3 + k);
        g.beginPath(); g.moveTo(x + d - n * v, y + c * v); g.quadraticCurveTo(x + d + (l * c) / 2 - n * v, y + (l * n) / 2 + c * v + 8 * (R(i + k) - 0.5), x + d + l * c - n * v, y + l * n + c * v); g.stroke();
      }
    }
    const q = g.createLinearGradient(0, 14, 0, 74);
    q.addColorStop(0, 'rgba(255,240,170,.75)');
    q.addColorStop(0.22, 'rgba(255,236,150,.25)');
    q.addColorStop(1, 'rgba(255,236,150,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.restore();
  }],
  // red oxide along the foot, where the rain splashes
  foot: [1600, 260, 0.75, (g, W, H, R) => {
    const top = (x) => 60 + 5 * Math.sin((x / W) * 6.283 * 3) + 4 * Math.sin((x / W) * 6.283 * 9 + 1);
    for (let i = 0; i < 900; i++) { const y = 62 - 60 * R(i) ** 2.2, r = 0.6 + 3 * R(i + 4) ** 3; g.fillStyle = `rgba(150,82,58,${0.12 + 0.3 * R(i + 5)})`; g.beginPath(); g.ellipse(R(i + 1) * W, y, r, r * 1.3, 0, 0, 7); g.fill(); }
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, top(x) + 4 * R(x % W));
    g.lineTo(W, H);
    g.closePath();
    g.fillStyle = '#8a3b2b';
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 190; i++) {
      const L = 90 + 200 * R(i), x = R(i + 2) * W, y = R(i + 3) * H, w = 16 + 26 * R(i + 7), light = R(i + 5) > 0.5, an = (R(i + 8) - 0.5) * 0.5;
      for (const d of [-W, 0, W]) for (let k = 0; k < 9; k++) {
        const v = (k / 8 - 0.5) * w, c = Math.cos(an), n = Math.sin(an), l = L * (0.7 + 0.3 * R(i * 9 + k));
        g.strokeStyle = light ? `rgba(192,104,74,${0.03 + 0.1 * R(i * 5 + k)})` : `rgba(50,18,14,${0.02 + 0.08 * R(i * 5 + k)})`;
        g.lineWidth = 2 + 4 * R(i * 3 + k);
        g.beginPath(); g.moveTo(x + d - n * v, y + c * v); g.quadraticCurveTo(x + d + (l * c) / 2 - n * v, y + (l * n) / 2 + c * v + 8 * (R(i + k) - 0.5), x + d + l * c - n * v, y + l * n + c * v); g.stroke();
      }
    }
    g.restore();
  }],
  // the evening sun behind a neem branch that hangs in from the top right, the farther twigs softer
  neem: [800, 640, 0.6, (g, W, H, R) => {
    g.scale(0.5, 0.5);
    const twig = (x, y, an, L, s, seed, bend) => {
      // a stalk with pairs of narrow curved leaflets and one at the tip
      const P = [];
      let a = an;
      for (let k = 0; k <= 12; k++) { P.push([x, y, a]); x += (Math.cos(a) * L) / 12; y += (Math.sin(a) * L) / 12; a += bend / 12; }
      g.beginPath();
      P.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
      g.lineWidth = s * 0.11;
      g.stroke();
      const leaf = (u, v, b, l) => { g.save(); g.translate(u, v); g.rotate(b); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -l * 0.2, l * 0.7, -l * 0.17, l, l * 0.06); g.bezierCurveTo(l * 0.65, l * 0.13, l * 0.25, l * 0.12, 0, 0); g.fill(); g.restore(); };
      for (let k = 2; k <= 12; k += 2) for (const d of [-1, 1]) leaf(P[k][0], P[k][1], P[k][2] + d * (1.12 - 0.05 * k) + 0.2 * (R(seed + k * 3 + d) - 0.5), s * (1.42 - 0.045 * k) * (0.85 + 0.3 * R(seed + k + d * 9)));
      leaf(P[12][0], P[12][1], P[12][2], s * 0.95);
      return P;
    };
    const branch = (pts, blur, a, seed, s, n) => {
      g.save();
      g.filter = `blur(${blur}px)`;
      g.fillStyle = g.strokeStyle = `rgb(74 56 40 / ${a})`;
      g.lineCap = 'round';
      const q = (u) => { const [A, B, C] = pts, m = 1 - u; return [m * m * A[0] + 2 * m * u * B[0] + u * u * C[0], m * m * A[1] + 2 * m * u * B[1] + u * u * C[1]]; };
      for (let k = 0; k < 24; k++) { g.beginPath(); g.moveTo(...q(k / 24)); g.lineTo(...q((k + 1) / 24)); g.lineWidth = 15 * (1 - k / 27); g.stroke(); }
      for (let i = 0; i < n; i++) {
        const u = 0.16 + (0.84 * i) / (n - 1), [x, y] = q(u), [x2, y2] = q(Math.min(1, u + 0.02)), along = i === n - 1 ? Math.atan2(y - q(u - 0.02)[1], x - q(u - 0.02)[0]) : Math.atan2(y2 - y, x2 - x), sd = i === n - 1 ? 0 : i % 2 ? 1 : -1;
        twig(x, y, along + sd * (0.75 + 0.3 * R(seed + i)), (270 + 170 * R(seed + i + 40)) * s, 78 * s, seed + i * 31, sd * -0.35 + 0.35);
      }
      g.restore();
    };
    branch([[1640, -30], [1150, 40], [720, 520]], 3.5, 0.62, 3, 1, 8);
    branch([[1640, 330], [1330, 470], [1180, 860]], 6, 0.5, 60, 1, 5);
    branch([[1240, -40], [760, -10], [250, 230]], 13, 0.34, 120, 0.9, 8);
  }],
};
for (const [name, [w, h, q, f]] of Object.entries(PAINT)) {
  const b = await bytes(page, async ([w, h, q, f]) => {
    const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const c = new OffscreenCanvas(w, h);
    new Function('return ' + f)()(c.getContext('2d'), w, h, R);
    const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s);
  }, [w, h, q, f.toString()]);
  await writeFile(new URL(name + '.webp', out), b);
  console.log(name, w + 'x' + h, Math.round(b.length / 1024) + ' KB');
}
await close();
