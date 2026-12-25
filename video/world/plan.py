"""The hour, season and weather of every moment, as numbers, and the one path the camera takes through them."""
import math
from kit import lin

L = lambda h, k=1.0: tuple(c * k for c in lin(h)[:3])
BASE = dict(az=-105, el=9, sun=3.2, sunc=L('#ffc58a'), soft=.02, dust=2.0, day=.5, zen=(0, 0, 0), hor=(0, 0, 0), cover=0, drift=0, cloudlit=L('#ffffff'), clouddark=L('#8a8f92'),
            density=.012, height=3.2, cool=L('#9fb0b4', .8), warm=L('#ffd9a8', 1.5), glow=.6, wet=0, flood=0, pa=L('#4f7f22'), pb=L('#86a83a'), ga=L('#5f7d2c'), gb=L('#93a04a'), ph=1.0,
            fresh=0, front=9, age=1, lit=0, litk=1.0, lampk=3.0, halo=1.0, n=0, ev=0, sat=1.1, tint=(1, 1, 1), rain=0, scr=(0, 0, 0))
R = lambda b=BASE, **k: {**b, **k}
DAWN = R(az=-103, el=7, sun=7.6, sunc=L('#ffa050'), soft=.03, day=.085, dust=3.5, density=.046, height=2.5, cool=L('#b3ab98', .40), warm=L('#ffc083', .95), glow=.6, ev=.92, wet=.1, sat=1.06)
# mid April, noon: the harvest is near and the air is full of dust
APRIL = R(az=-62, el=44, sun=4.6, sunc=L('#ffe9cc'), day=.13, density=.010, height=6, cool=L('#c3c6bb', .62), warm=L('#ffe4bd', .9), glow=.2, ev=.72, wet=0, pa=L('#7d8a34'), pb=L('#b5a14a'), ga=L('#8a8743'), gb=L('#b7a061'), scr=(1, 1, 1), n=1)
# the storm: the light goes grey-green before the rain
STORM = R(az=-10, el=24, sun=.22, sunc=L('#cdd6cf'), day=.02, zen=L('#59676b', .22), hor=L('#8d988f', .30), cover=1, cloudlit=L('#7d8a8a', .30), clouddark=L('#2b3336', .26), density=.012, height=20, cool=L('#7c8a86', .20), warm=L('#8c968c', .20), glow=0, ev=1.2, wet=.45,
          pa=L('#4f8a2a'), pb=L('#7fae44'), ga=L('#4f7a2a'), gb=L('#7c9a40'), ph=.6, rain=.5, scr=(.5, .5, .5), n=1, flood=1)
RAIN = R(az=-60, el=40, sun=.10, sunc=L('#9fb6d8'), soft=.5, day=0, zen=L('#2b3a46', .17), hor=L('#435460', .20), cover=1, cloudlit=L('#3a4852', .10), clouddark=L('#182026', .08), density=.013, height=30, cool=L('#33434d', .075), warm=L('#33434d', .075),
         glow=0, wet=1, flood=1, pa=L('#3f7a22'), pb=L('#6ea03a'), ga=L('#4f7a2a'), gb=L('#7c9a40'), ph=.55, ev=2.9, rain=1, n=1, sat=.98)
# two nights in March: a moon, a ground mist, nobody about
MARCH = R(az=-140, el=30, sun=.30, sunc=L('#a9c0e6'), day=0, zen=L('#22334f', .045), hor=L('#50688a', .075), cover=.12, cloudlit=L('#6b7f9c', .05), clouddark=L('#22304a', .04), density=.075, height=1.5, cool=L('#5b7391', .085), warm=L('#8fa8c8', .10),
          glow=.2, wet=.12, pa=L('#4f7f22'), pb=L('#86a83a'), ev=3.0, n=2, sat=.95)
# 25 May: no shade anywhere, the grass is straw
MAY = R(az=-124, el=62, sun=9.5, sunc=L('#fff1dc'), day=.10, density=.0065, height=9, cool=L('#dcd6c4', .82), warm=L('#fff0d6', .9), glow=.1, ev=.62, pa=L('#a08a4a'), pb=L('#c9ad6c'), ga=L('#a18f52'), gb=L('#cdb679'), ph=.12, n=5, sat=.95)
NEW = {**DAWN, 'fresh': 1, 'front': 9, 'age': .55}
DAY = {**NEW, 'az': -196, 'el': 56, 'sun': 3.6, 'sunc': L('#ffeacf'), 'day': .13, 'density': .010, 'height': 6, 'cool': L('#c3c6bb', .55), 'warm': L('#ffe4bd', .8), 'glow': .2, 'ev': .60, 'pa': L('#7d8a34'), 'pb': L('#a8a040'), 'scr': (1, 1, 0)}
DUSK = {**NEW, 'az': 47 - 360, 'el': 3.0, 'sun': 1.3, 'sunc': L('#ff9a55'), 'day': .06, 'cover': .42, 'cloudlit': L('#f0b48a', .34), 'clouddark': L('#6a6470', .20), 'density': .020, 'height': 3.0, 'cool': L('#8b8a90', .15), 'warm': L('#ffb27a', .45), 'glow': .55, 'ev': 1.35,
        'litk': .62, 'lampk': 3.4, 'halo': 1.0, 'pa': L('#7d8a34'), 'pb': L('#a8a040'), 'scr': (1, 1, 1)}
# the minutes after sunset, when a lamp first shows
EVE = {**DUSK, 'el': 1.2, 'sun': .30, 'sunc': L('#ff7a45'), 'day': .032, 'cloudlit': L('#d98a72', .14), 'clouddark': L('#4a4a5c', .10), 'density': .030, 'height': 2.6, 'cool': L('#6a7088', .10), 'warm': L('#e08a62', .17), 'ev': 1.55}
# July: the monsoon, and the light holding
WET = {**RAIN, 'fresh': 1, 'front': 9, 'age': .55, 'n': 0, 'rain': .75, 'litk': .30, 'lampk': 4.0, 'halo': .25, 'density': .020, 'ev': 2.7}
ALONG = {**EVE, 'el': 1.6, 'ev': 1.6, 'ph': .8, 'wet': .25, 'pa': L('#4f7f22'), 'pb': L('#86a83a'), 'age': .8, 'scr': (0, 0, 0)}
LAST = {**DUSK, 'az': 58 - 360, 'el': 1.8, 'sun': .8, 'cool': L('#8f8f98', .20), 'warm': L('#ffb888', .60), 'density': .034, 'height': 3.4, 'cover': .10, 'pa': L('#4f7f22'), 'pb': L('#86a83a'), 'age': .8, 'scr': (0, 0, 0), 'lampk': 3.0, 'halo': .7, 'ev': 1.25}


def blend(a, b, u):
    u = min(1.0, max(0.0, u))
    o = {}
    for k in a:
        x, y = a[k], b[k]
        if isinstance(x, (tuple, list)):
            o[k] = tuple(p + (q - p) * u for p, q in zip(x, y))
        elif k in ('sun', 'day', 'density') and x > 1e-4 and y > 1e-4:      # light is felt as a ratio, so it fades as one
            o[k] = x * (y / x) ** u
        else:
            o[k] = x + (y - x) * u
    return o


def rows(keys, t):
    """keys: [(t, row)]; the same row twice holds it"""
    if t <= keys[0][0]:
        return dict(keys[0][1])
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if t <= b:
            u = (t - a) / max(b - a, 1e-6)
            return blend(x, y, u * u * (3 - 2 * u))
    return dict(keys[-1][1])


def track(keys, t, ease=True):
    """a number or a tuple along a smooth line through its keys (monotone, so it never swings past one)"""
    import numpy as np
    T = np.array([k[0] for k in keys], float)
    V = np.array([np.atleast_1d(k[1]) for k in keys], float)
    if t <= T[0] or len(T) == 1:
        v = V[0]
    elif t >= T[-1]:
        v = V[-1]
    else:
        h, d = np.diff(T), np.diff(V, axis=0) / np.diff(T)[:, None]
        m = np.zeros_like(V)
        for i in range(1, len(T) - 1):
            a, b = d[i - 1], d[i]
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            with np.errstate(divide='ignore', invalid='ignore'):
                m[i] = np.where(a * b > 0, (w1 + w2) / (w1 / np.where(a == 0, 1, a) + w2 / np.where(b == 0, 1, b)), 0)
        if not ease:
            m[0], m[-1] = d[0], d[-1]
        i = int(np.searchsorted(T, t) - 1)
        u = (t - T[i]) / h[i]
        v = (2 * u ** 3 - 3 * u * u + 1) * V[i] + (u ** 3 - 2 * u * u + u) * h[i] * m[i] + (-2 * u ** 3 + 3 * u * u) * V[i + 1] + (u ** 3 - u * u) * h[i] * m[i + 1]
    return float(v[0]) if np.ndim(keys[0][1]) == 0 else tuple(float(q) for q in v)
