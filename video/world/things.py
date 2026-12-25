"""What a crash leaves at the edge of a road, and nothing more: a cracked indicator, a mirror, a helmet on its side.
The police paint a ring round each. place.py paints the rings; RINGS says where they are."""
import math
import numpy as np

RINGS = ((2.70, .42, .36), (3.22, 1.78, .44), (2.16, -.50, .37))      # x, y, radius: 7 March, 8 March, 19 April 2015
Z = .062


def _place(o, at, r, s=1.0):
    o.location, o.rotation_euler, o.scale = at, r, (s,) * 3
    return o


def indicator():
    """a motorcycle's indicator: black cup, orange lens with a bite out of it, and the bits beside it"""
    from kit import Mat, Parts
    L = Mat('lens', color='#b8541c', rough=.22, spec=.7, trans=('#d8691f', .35))
    K = Mat('cup', color='#191816', rough=.6)
    p, n = Parts(), 28
    a = np.arange(n) / n * 2 * np.pi
    V = np.concatenate([np.c_[np.cos(a) * .052 * math.sin(q * 1.5), np.sin(a) * .038 * math.sin(q * 1.5), np.full(n, .046 * math.cos(q * 1.5))] for q in np.linspace(0, 1, 9)])
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(8) for j in range(n) if not (2 < j < 9 and i > 2 + abs(j - 6) % 3)]
    p.add(V, F, 0)
    p.add(np.concatenate([np.c_[np.cos(a) * .056 * k, np.sin(a) * .042 * k, np.full(n, z)] for k, z in ((1, .004), (1.04, -.010), (.6, -.034), (.0, -.036))]), [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(3) for j in range(n)], 1)
    p.tube(np.array([[.05, 0, -.02], [.12, .01, -.022], [.19, .035, -.026]]), .011, 8, 1)
    r = np.random.default_rng(4)
    for i in range(16):
        c = np.array([r.normal(-.12, .07), r.normal(-.05, .06), -.030])
        q = r.uniform(.008, .024) * np.array([[1, 0, 0], [-.3, .9, .1], [-.7, -.6, .25]]) @ np.array([[math.cos(i), math.sin(i), 0], [-math.sin(i), math.cos(i), 0], [0, 0, 1]])
        p.add(np.r_[q + c, q + c + [0, 0, .003]], [[0, 1, 2, 2], [3, 4, 5, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]], 0)
    return p.build('indicator', [L, K])


def mirror():
    """a handlebar mirror lying on its back, the glass cracked across"""
    from kit import Mat, Parts
    G = Mat('glass')
    ck = G.ss(.035, .012, G.voro(G.vec('ADD', G.P, (.013, .004, 0)), 19, feature='DISTANCE_TO_EDGE'))
    G.surf(G.mix(ck, '#c9d2d4', '#23272a'), G.mix(ck, .03, .7), metal=1.0, spec=.8)
    K = Mat('mirrorback', color='#1b1b1a', rough=.45)
    p, n = Parts(), 40
    a = np.arange(n) / n * 2 * np.pi
    sh = np.c_[np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .8 * .085, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .8 * .056]
    p.add(np.concatenate([np.c_[sh * k, np.full(n, z)] for k, z in ((.93, .020), (1.0, .024), (1.04, .012), (.8, -.018), (.05, -.026))]), [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(4) for j in range(n)], 1)
    p.add(np.r_[np.c_[sh * .93, np.full(n, .020)], [[0, 0, .021]]], [[j, (j + 1) % n, n, n] for j in range(n)], 0)
    p.tube(np.array([[-.06, -.02, -.004], [-.13, -.05, .004], [-.20, -.04, .012], [-.27, .02, .000]]), .0062, 8, 1)
    return p.build('mirror', [G, K])


def helmet():
    """a plain red helmet on its side, the shell scraped to grey where it slid"""
    from kit import Mat, Parts
    H = Mat('shell')
    x, y, z = H.xyz(H.P)
    sc = H.mul(H.ss(.50, .60, H.noise(H.vec('MULTIPLY', H.P, (9, 60, 9)), 1, 5, .7)), H.ss(.02, .10, z))
    H.surf(H.mix(sc, '#7d1f1a', '#b3aca2'), H.mix(sc, .20, .85), H.mul(sc, .5), .002, spec=.6)
    I = Mat('lining', color='#2b2a29', rough=1.0)
    T = Mat('trim', color='#0f0f0f', rough=.5)
    p, n, m = Parts(), 44, 26
    # a head-shaped shell round the origin; the face is towards -y before it is laid down
    th, ph = np.linspace(0, np.pi * .80, m), np.arange(n) / n * 2 * np.pi
    P, Q = np.meshgrid(th, ph, indexing='ij')

    def shell(k):
        return np.stack([np.sin(P) * np.cos(Q) * .118 * k, np.sin(P) * np.sin(Q) * .148 * k + .012 * np.cos(P), np.cos(P) * .128 * k + .01], -1).reshape(-1, 3)
    face = lambda i, j: th[i] > 1.32 and abs((ph[j] + np.pi / 2 + np.pi) % (2 * np.pi) - np.pi) < 1.08 - .25 * max(0, th[i] - 1.9)
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n) if not face(i, j)]
    p.add(shell(1.0), F, 0), p.add(shell(.86), [f[::-1] for f in F], 1)
    e = {}                                                          # the rim between the two
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]):
            k = (min(a, b), max(a, b))
            e[k] = e.get(k, 0) + 1
    A, B = shell(1.012), shell(.85)
    N = len(A)
    p.add(np.r_[A, B], [[a, b, N + b, N + a] for (a, b), v in e.items() if v == 1 and a >= n], 2)
    p.tube(np.array([[-.10, .02, -.085], [-.09, -.06, -.14], [-.02, -.12, -.17], [.05, -.16, -.165]]), .006, 6, 2)
    return p.build('helmet', [H, I, T])


def left():
    """the three, each lying in its ring"""
    (x0, y0, _), (x1, y1, _), (x2, y2, _) = RINGS
    return [_place(indicator(), (x0 - .03, y0 - .03, Z + .075), (.25, .1, .5), 1.5), _place(mirror(), (x1 - .02, y1 - .05, Z + .085), (.42, -.10, .35), 1.6), _place(helmet(), (x2 - .02, y2 + .02, Z + .125), (.35, 1.75, .55), 1.12)]
