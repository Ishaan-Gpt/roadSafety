"""From light to a picture: glow, lens, exposure, a film's curve. Plain numpy, on the linear frames Cycles writes."""
import numpy as np
from scipy.ndimage import gaussian_filter, zoom


def curve(c):
    """AgX, the public fit: highlights lose colour as they burn, the way film does"""
    A = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]])
    B = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]])
    x = np.clip(c, 1e-10, None) @ A.T
    x = np.clip((np.log2(x) + 12.47393) / (4.026069 + 12.47393), 0, 1)
    x2 = x * x
    x4 = x2 * x2
    x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232
    return x @ B.T


def develop(c, ev=0.0, contrast=1.22, sat=1.12, tint=(1, 1, 1), bloom=.07, vig=.32, lift=.006):
    h, w, _ = c.shape
    c = np.nan_to_num(np.clip(c, 0, 400)) * np.asarray(tint, np.float32)
    # light spilling in the glass: narrow, middle and wide
    g = np.zeros_like(c)
    src = np.minimum(c, 60)
    for div, sg, k in ((2, 2.2, .45), (4, 5, .33), (8, 9, .22)):
        H, W = h // div * div, w // div * div
        s = src[:H, :W].reshape(h // div, div, w // div, div, 3).mean((1, 3))
        s = np.stack([gaussian_filter(s[..., i], sg * w / 1280) for i in range(3)], -1)
        g += k * np.stack([zoom(s[..., i], (h / s.shape[0], w / s.shape[1]), order=1) for i in range(3)], -1)[:h, :w]
    c = c * (1 - bloom) + g * bloom
    y, x = np.mgrid[0:h, 0:w]
    r2 = ((x + .5) / w - .5) ** 2 + (((y + .5) / h - .5) * .75) ** 2
    c = c * (1 - vig * np.clip(r2 * 2.2, 0, 1))[..., None] * 2.0 ** ev
    c = curve(c)
    l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    c = l + (c - l) * sat
    c = np.clip(c, 0, 1) ** 2.2                                       # the fit is meant to be shown as it stands on a 2.2 screen
    c = np.clip(c, 0, 1) ** (1 / 2.2)
    s = np.clip(c, 0, 1)
    c = np.clip(s + (contrast - 1) * 1.6 * (s * s * (3 - 2 * s) - s), 0, 1)                 # a print's toe and shoulder, so nothing clips hard
    return np.clip(c * (1 - lift) + lift, 0, 1)


def rainfall(c, f, k=1.0):
    """falling rain: every drop shows the light that is behind it, smeared by the shutter, so it is brightest near a lamp. f: film frame"""
    h, w, _ = c.shape
    b = zoom(np.stack([gaussian_filter(c[::4, ::4, i], 7 * w / 1280) for i in range(3)], -1), (h / len(c[::4]), w / c[::4, ::4].shape[1], 1), order=1)[:h, :w]
    out = np.zeros((h * w,), np.float32)
    r = np.random.default_rng(f * 7 + 1)
    for n, L, a, wd in ((1500, .035, .11, 1), (520, .085, .16, 1), (90, .22, .10, 3)):
        n = int(n * k)
        x0, y0 = r.uniform(-.05, 1.05, n), r.uniform(-.2, 1.0, n)
        ln = L * r.uniform(.6, 1.3, n)
        s = np.linspace(0, 1, int(L * h * 1.6) + 6)[:, None]
        for d in range(wd * max(1, round(w / 1280))):
            X = ((x0 - .13 * ln * s) * w + d).astype(int)
            Y = ((y0 + ln * s) * h).astype(int)
            m = (X >= 0) & (X < w) & (Y >= 0) & (Y < h)
            np.add.at(out, (Y[m] * w + X[m]), np.broadcast_to(a / wd * np.sin(np.pi * s) * r.uniform(.4, 1.2, n), X.shape)[m] * 1.0)
    out = np.clip(out.reshape(h, w), 0, .8)[..., None]
    return c * (1 - out * .25) + (b * 1.9 + .0035) * out * 1.6
