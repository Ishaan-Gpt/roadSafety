"""Three scrapes from the tar into the earth, as pictures of 'how far along': python world/scrape.py -> build/scrape.png (R, G, B one scrape each)
The picture covers x 0..3.2 m and y -2.6..2.6 m at 300 pixels to the metre."""
import os
import numpy as np
from PIL import Image

PX, X0, Y0, W, H = 300, 0.0, -2.6, 960, 1560
out = np.zeros((H, W, 3), np.float32)
r = np.random.default_rng(4)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
P = [[(2.95, -2.2), (2.35, -1.25), (1.75, -.55), (1.30, .35)], [(2.95, -1.0), (2.55, -.2), (2.05, .55), (1.75, 1.35)], [(3.0, -2.5), (2.0, -1.75), (1.15, -1.25), (.48, -.52)]]
for c, q in enumerate(P):
    q = np.array(q)
    lines = [(0.0, .062, 1.0)] + [(r.uniform(-.10, .10), r.uniform(.006, .020), r.uniform(.4, .9)) for _ in range(9)] + ([(.16, .035, .8)] if c != 1 else [])
    for off, w, k in lines:
        a, b = (0.0, 1.0) if off == 0 else sorted(r.uniform(.05, 1.0, 2))
        u = np.linspace(a, b, 260)[:, None]
        p = (1 - u) ** 3 * q[0] + 3 * u * (1 - u) ** 2 * q[1] + 3 * u * u * (1 - u) * q[2] + u ** 3 * q[3]
        d = np.gradient(p, axis=0)
        n = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]
        p = p + n * (off + .012 * np.sin(u * 19 + c) + .02 * u * np.sin(u * 7))
        for (x, y), v in zip(p, u[:, 0]):
            i, j = int((x - X0) * PX), int((y - Y0) * PX)
            R = int(w * PX * 1.6) + 2
            if not (R < i < W - R and R < j < H - R):
                continue
            s = np.s_[j - R:j + R, i - R:i + R]
            e = np.hypot(xx[s] - (x - X0) * PX, yy[s] - (y - Y0) * PX) / (w * PX * (1 - .45 * v))
            m = np.clip(1.25 - e, 0, 1) > .25
            z = out[s][..., c]
            z[m & (z == 0)] = .06 + .94 * v
            out[s][..., c] = z
Image.fromarray((out[::-1] * 255).astype('uint8')).save(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'scrape.png'))
print('scrapes', [(round(float((out[..., i] > 0).mean()), 4)) for i in range(3)])
