"""Things that grow beside a highway in Bengal: paddy, shoulder grass, weeds, taal and date palms, road trees. Each kind is made once and set down many times."""
import numpy as np
from kit import Parts, Mat, lin

RNG = np.random.default_rng
R_ = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])


def blade(r, base, az, h, lean, w, n=4, droop=1.0):
    """one blade of grass: a narrow strip that bends under its own weight"""
    u = np.linspace(0, 1, n + 1)
    d = np.array([np.cos(az), np.sin(az)])
    out = lean * h * (u ** (1.6 * droop))
    z = h * (u - .32 * lean * u ** 2.6)
    tw = az + np.pi / 2 + .5 * r.normal() * u
    ww = w * (1 - u ** 2.2) * .5 + w * .02
    c = np.c_[base[0] + d[0] * out, base[1] + d[1] * out, base[2] + z]
    s = np.c_[np.cos(tw), np.sin(tw), np.zeros(n + 1)] * ww[:, None]
    V = np.stack([c - s, c + s], 1).reshape(-1, 3)
    F = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(n)]
    U = np.stack([np.c_[np.zeros(n + 1), u], np.c_[np.ones(n + 1), u]], 1).reshape(-1, 2)
    return V, F, U


def paddy_patch(seed, mats, side=1.0, step=.2, blades=17, h=.55):
    r, p = RNG(seed), Parts()
    for i in range(int(side / step)):
        for j in range(int(side / step)):
            c = np.array([(i + .5) * step - side / 2 + r.normal() * .02, (j + .5) * step - side / 2 + r.normal() * .02, 0])
            k = r.uniform(.8, 1.15)
            for _ in range(blades):
                a = r.uniform(0, 6.283)
                p.add(*_bl(blade(r, c + np.array([np.cos(a), np.sin(a), 0]) * r.uniform(0, .035), a, h * k * r.uniform(.6, 1.1), r.uniform(.12, .75), r.uniform(.008, .013), 4)))
    return p.build('paddy', mats, link=False)


def _bl(q, m=0):
    return q[0], q[1], m, q[2]


def tuft(seed, mats, n=34, h=.09, spread=.05, w=.0032, lean=(.3, 1.3)):
    r, p = RNG(seed), Parts()
    for _ in range(n):
        a, b = r.uniform(0, 6.283), r.uniform(0, 6.283)
        c = np.array([np.cos(b), np.sin(b), 0]) * spread * r.uniform(0, 1) ** .7
        p.add(*_bl(blade(r, c, a, h * r.uniform(.45, 1.25), r.uniform(*lean), w * r.uniform(.7, 1.4), 4)))
    return p.build('tuft', mats, link=False)


def leaf_quad(c, d, up, L, W, fold=.25, curl=.25, n=3):
    """a leaf with a middle fold: two strips of quads"""
    d, up = d / np.linalg.norm(d), up / (np.linalg.norm(up) + 1e-9)
    s = np.cross(d, up)
    s /= np.linalg.norm(s) + 1e-9
    up = np.cross(s, d)
    u = np.linspace(0, 1, n + 1)
    w = W * np.sin(np.pi * np.clip(u * .92 + .05, 0, 1)) ** .8 * .5
    mid = c + d * (u * L)[:, None] - up * (curl * L * u ** 2)[:, None]
    V = np.stack([mid - s * w[:, None] + up * (fold * w)[:, None], mid, mid + s * w[:, None] + up * (fold * w)[:, None]], 1).reshape(-1, 3)
    F = [[3 * i + k, 3 * i + k + 1, 3 * i + k + 4, 3 * i + k + 3] for i in range(n) for k in (0, 1)]
    U = np.stack([np.c_[np.zeros(n + 1), u], np.c_[np.full(n + 1, .5), u], np.c_[np.ones(n + 1), u]], 1).reshape(-1, 2)
    return V, F, U


def weed(seed, mats, h=.5):
    """akanda: thick grey-green leaves in pairs up a few stems"""
    r, p = RNG(seed), Parts()
    for _ in range(r.integers(3, 6)):
        a, lean = r.uniform(0, 6.283), r.uniform(.1, .5)
        H = h * r.uniform(.6, 1.1)
        u = np.linspace(0, 1, 8)
        P = np.c_[np.cos(a) * lean * H * u ** 1.4, np.sin(a) * lean * H * u ** 1.4, H * u]
        p.tube(P, .008 * (1 - .6 * u), 6, 1, cap=False)
        for k in range(1, 8):
            for q in (0, np.pi):
                b = a + k * 1.45 + q
                d = np.array([np.cos(b), np.sin(b), .55 - .05 * k])
                p.add(*_bl(leaf_quad(P[k], d, np.array([0, 0, 1.0]), .12 * (1.25 - .08 * k) * r.uniform(.8, 1.1), .07 * (1.2 - .07 * k), .3, .2)))
    return p.build('weed', mats, link=False)


def frond_feather(p, r, base, az, el, L, m=0, n=34, far=False):
    """date palm frond: a bending rib with narrow leaflets in two rows"""
    u = np.linspace(0, 1, 12)
    d = np.array([np.cos(az), np.sin(az), 0])
    ang = el - (1.15 + .35 * r.uniform()) * u ** 1.5
    st = np.c_[np.cos(ang)[:, None] * d[None, :2], np.sin(ang)] * L / 11
    P = base + np.r_[np.zeros((1, 3)), np.cumsum(st, 0)[:-1]]
    p.tube(P, .022 * (1 - .85 * u), 5, 1, cap=False)
    for i in range(n):
        v = .16 + .84 * i / n
        q = np.array([np.interp(v, u, P[:, k]) for k in range(3)])
        t = np.array([np.interp(v, u, st[:, k]) for k in range(3)])
        t /= np.linalg.norm(t)
        s = np.cross(t, [0, 0, 1.0])
        s /= np.linalg.norm(s) + 1e-9
        for sg in (-1, 1):
            dr = t * .75 + s * sg * (.8 + .2 * r.uniform()) + np.array([0, 0, .25 * r.normal() + .12])
            ll = L * .17 * np.sin(np.pi * min(1, v * .8 + .15)) ** .6 * r.uniform(.8, 1.1)
            p.add(*_bl(leaf_quad(q, dr, np.array([0, 0, 1.0]), ll, .06 if far else .022, .5, .35, 1 if far else 2), m))


def frond_fan(p, r, base, az, el, L, m=0, dead=False, n=26):
    """taal palm leaf: a stiff stalk and a pleated fan that splits into points"""
    d = np.array([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)])
    u = np.linspace(0, 1, 5)
    P = base + d * (u * L * .95)[:, None] - np.array([0, 0, 1.0]) * (.12 * L * u ** 2)[:, None]
    p.tube(P, .028 * (1 - .4 * u), 5, 1, cap=False)
    c = P[-1]
    t = P[-1] - P[-2]
    t /= np.linalg.norm(t)
    s = np.cross(t, [0, 0, 1.0])
    s /= np.linalg.norm(s) + 1e-9
    nrm = np.cross(s, t)
    R = L * r.uniform(.78, .95)
    A = np.linspace(-2.25, 2.25, n + 1)
    for i in range(n):
        a0, a1 = A[i], A[i + 1]
        f = lambda a, q, z: c + (t * np.cos(a) + s * np.sin(a)) * q + nrm * z - np.array([0, 0, 1.0]) * (.30 if not dead else .7) * q * q / R * (1 + .4 * abs(np.sin(a)))
        am, sp = (a0 + a1) / 2, .62 * R
        tip = R * (1 - .16 * abs(am) / 2.25) * r.uniform(.9, 1.05)
        V = [c, f(a0, sp, 0), f(am, sp, .05 * R), f(a1, sp, 0), f(am, tip, .0)]
        p.add(V, [[0, 1, 2, 2], [0, 2, 3, 3], [1, 4, 2, 2], [2, 4, 3, 3]], m, [[0, 0], [0, .6], [.5, .6], [1, .6], [.5, 1]])


def taal(seed, mats, h=11.0, far=False):
    r, p = RNG(seed), Parts()
    u = np.linspace(0, 1, 8 if far else 30)
    b = r.uniform(-.5, .5, 2)
    P = np.c_[b[0] * u ** 2, b[1] * u ** 2, h * u]
    p.tube(P, .26 - .09 * u ** .5 + .10 * np.exp(-u * 14) + .012 * np.sin(u * 170), 12, 2, cap=False)
    top = P[-1]
    for i in range(34):
        a, q = i * 2.399 + r.uniform(-.2, .2), i / 33
        frond_fan(p, r, top + np.array([0, 0, -.5 + .55 * q]), a, -.75 + 2.1 * q ** .9 + r.uniform(-.1, .1), r.uniform(1.15, 1.45), 0 if q > .14 else 3, q < .14, 10 if far else 26)
    return p.build('taal', mats, link=False)


def date(seed, mats, h=6.0, far=False):
    r, p = RNG(seed), Parts()
    u = np.linspace(0, 1, 8 if far else 26)
    b = r.uniform(-.8, .8, 2)
    P = np.c_[b[0] * u ** 1.6, b[1] * u ** 1.6, h * u]
    p.tube(P, .17 + .03 * np.sin(u * 200) + .05 * np.exp(-u * 10), 10, 2, cap=False)
    for i in range(46):
        a, q = i * 2.399 + r.uniform(-.2, .2), i / 45
        frond_feather(p, r, P[-1] + np.array([0, 0, -.4 + .5 * q]), a, -.55 + 1.95 * q + r.uniform(-.1, .1), r.uniform(1.9, 2.5), 0 if q > .1 else 3, 10 if far else 26, far)
    return p.build('date', mats, link=False)


def tree(seed, mats, h=9.0, spread=1.0, leaves=26, size=.11):
    """a road tree: limbs that divide five times, and a loose ball of leaves at the end of every twig"""
    r, p = RNG(seed), Parts()
    ends = []

    def limb(a, d, L, w, k):
        n = 6
        P = [a]
        for i in range(n):
            d = d + r.normal(0, .16, 3) + np.array([0, 0, .05])
            d /= np.linalg.norm(d)
            P.append(P[-1] + d * L / n)
        P = np.array(P)
        p.tube(P, np.linspace(w, w * .62, n + 1), 9 if k < 2 else 5, 2, cap=False)
        if k >= 4:
            ends.append((P[-1], d)), ends.append((P[-3], d))
            return
        for j in range(r.integers(2, 4) if k else 4):
            az, op = r.uniform(0, 6.283), r.uniform(.45, .95) * spread
            s = np.cross(d, [np.cos(az), np.sin(az), .3])
            s /= np.linalg.norm(s) + 1e-9
            limb(P[-1] if j < 2 else P[r.integers(3, 6)], d * np.cos(op) + s * np.sin(op), L * r.uniform(.62, .82), w * .58, k + 1)

    limb(np.zeros(3), np.array([r.normal() * .06, r.normal() * .06, 1.0]), h * .27, h * .026, 0)
    for c, d in ends:
        for _ in range(leaves):
            q = r.normal(0, 1, 3)
            q *= r.uniform(0, 1) ** .5 / np.linalg.norm(q) * h * .062
            dd = q / (np.linalg.norm(q) + 1e-6) + r.normal(0, .5, 3) - np.array([0, 0, .3])
            p.add(*_bl(leaf_quad(c + q, dd, r.normal(0, 1, 3) + np.array([0, 0, 1.6]), size * r.uniform(.7, 1.3), size * .55, .2, .2, 2)))
    return p.build('tree', mats, link=False)


def leafmat(name, a, b, tip=None, trans=.42, rough=.55):
    """green that lets light through; colours can be changed as the seasons pass: nodes 'A' and 'B'"""
    M = Mat(name)
    ca, cb = M.n('RGB'), M.n('RGB')
    ca.name, cb.name = 'A', 'B'
    ca.outputs[0].default_value, cb.outputs[0].default_value = lin(a), lin(b)
    ob = M.n('ObjectInfo').outputs['Random']
    _, v, _ = M.xyz(M.n('TexCoord').outputs['UV'])
    k = M.add(M.mul(ob, .45), M.mul(M.noise(M.W, 1.3, 2), .7))
    c = M.mix(M.ss(.25, .85, k), ca.outputs[0], cb.outputs[0])
    if tip:
        c = M.mix(M.mul(M.ss(.55, 1.0, v), M.ss(.45, .75, M.noise(M.W, 23, 1))), c, tip)
    c = M.mix(M.mul(M.ss(.45, .0, v), .55), c, M.mix(.5, c, '#4d4a24', 'MULTIPLY'))
    M.surf(c, rough, spec=.35, trans=(M.mix(.5, c, '#d6e36a', 'OVERLAY'), trans), far=ca.outputs[0])
    return M
