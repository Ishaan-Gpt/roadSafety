"""Everybody who passes the stone: walkers in sari, lungi or trousers, a cycle, a motorcycle, a lorry. Made to be seen the way the film shows them:
against light, in mist, or as feet and cloth close to the lens. Every pose is a function of how far the thing has gone, so any frame can be drawn alone."""
import math
import numpy as np
import kit
from kit import Mat, Parts, mesh, tube, lin, fbm, S

ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
rot = lambda ax, a: {'x': np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]), 'y': np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]), 'z': np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])}[ax]


def loft(C, A, B, n, up=False, pw=2.0):
    """rings of points: centres C, half-widths A (side) and B (front), as level superellipses or square to the path"""
    C = np.asarray(C, float)
    a = np.arange(n) / n * 2 * np.pi
    ca, sa = np.cos(a), np.sin(a)
    x, y = np.sign(ca) * np.abs(ca) ** (2 / pw), np.sign(sa) * np.abs(sa) ** (2 / pw)
    V = np.zeros((len(C), n, 3))
    V[..., 0] = C[:, None, 0] + np.asarray(A)[:, None] * x
    V[..., 1] = C[:, None, 1] + np.asarray(B)[:, None] * y
    V[..., 2] = C[:, None, 2]
    return V.reshape(-1, 3), quads(len(C), n)


def quads(m, n):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij')
    q = (j + 1) % n
    return np.stack([i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j], -1).reshape(-1, 4)


def ik(h, f, a, b, bend):
    """two bones from h to f; bend: which way the joint points"""
    d = f - h
    L = min(np.linalg.norm(d), (a + b) * .998)
    d = d / (np.linalg.norm(d) + 1e-9)
    k = (a * a - b * b + L * L) / (2 * L)
    q = bend - d * np.dot(bend, d)
    q /= np.linalg.norm(q) + 1e-9
    return h + d * k + q * math.sqrt(max(0, a * a - k * k))


STRIDE = 1.32                                                       # metres in a full cycle of two steps
UP, FW = np.array([0, 0, 1.0]), np.array([0, 1.0, 0])


def foot(u, lift=.10):
    """where a foot is, in front of the hip and off the ground, and how it tilts: flat on the ground for 62% of the cycle, so it never slides"""
    u = u % 1
    st = .62
    if u < st:
        y = STRIDE * (st / 2 - u)
        k = u / st
        return y, .0, -.30 * float(ss(.10, 0, k)) + .75 * float(ss(.62, 1.0, k)) ** 1.5
    k = (u - st) / (1 - st)
    e = k * k * (3 - 2 * k)
    y = STRIDE * (-st / 2 + st * e)
    return y, lift * math.sin(math.pi * k ** .75) * (1 - .35 * k), .75 * (1 - float(ss(0, .55, k))) - .30 * float(ss(.55, 1, k))


class Walker:
    """facing +y. walk(d) sets the body d metres along its way; stand(k) shifts weight."""

    def __init__(s, kind='sari', c='#7c2f3a', c2='#d9a441', top='#d8d6cc', skin='#4a2d20', h=1.58, load=None, shoe='#2a2521', seed=0, umbrella=False, bag=False):
        s.kind, s.h, s.load, s.seed, s.umb, s.bag = kind, h, load, seed, umbrella, bag
        k = f'w{seed}{kind}'
        s.skin = Mat(k + 'skin')
        s.skin.surf(s.skin.mix(s.skin.noise(s.skin.P, 12, 3), skin, lin(skin)[0:3]), .55, spec=.35)
        C = Mat(k + 'cloth')
        x, y, z = C.xyz(C.n('TexCoord').outputs['UV'])
        if kind == 'sari':
            col = C.mix(C.ss(.055, .045, y), c, c2)
            col = C.mix(C.mul(C.ss(.075, .07, y), C.ss(.06, .065, y)), col, c2)
        elif kind == 'lungi':
            sq = C.mx(C.ss(.42, .46, C.math('PINGPONG', C.mul(x, 14.0), .5)), C.ss(.42, .46, C.math('PINGPONG', C.mul(y, 12.0), .5)))
            col = C.mix(C.mul(sq, .7), c, c2)
        else:
            col = c
        weave = C.noise(C.P, 90, 2)
        C.surf(C.mix(C.mul(weave, .3), col, C.mix(1.0, col, (.5, .5, .5), 'MULTIPLY')), .88, spec=.15, trans=(col, .28 if kind not in ('trouser', 'kurta') else .05))
        T = Mat(k + 'top')
        T.surf(T.mix(T.noise(T.P, 8, 4), top, T.mix(1.0, lin(top), (.75, .74, .7), 'MULTIPLY')), .9, spec=.1, trans=(top, .15))
        s.mats = [s.skin, C, T, Mat(k + 'shoe', color=shoe, rough=.6), Mat(k + 'hair', color='#0f0d0c', rough=.45), Mat(k + 'load', color='#8b5a34', rough=.8)]
        P = s.parts(0.0)
        s.o = P.build('walker', s.mats)
        s.key = None

    def parts(s, d, still=0.0, crouch=0.0, nod=0.0):
        """still: 0 walking, 1 standing with both feet down; crouch: 0 to 1, down on the heels to look at something low; nod: the head bends, in radians"""
        P, h, k = Parts(), s.h, s.h / 1.62
        u = d / STRIDE + s.seed * .37
        hip_z = (.90 + .018 * math.cos(4 * math.pi * u + .6) * (1 - still)) * k * (1 - .62 * crouch)
        sway = .022 * math.sin(2 * math.pi * u) * (1 - still)
        hips, legs, an = np.array([sway, -.10 * crouch, hip_z]), [], []
        for sd in (0, 1):
            y, z, tl = foot(u + .5 * sd)
            y, z, tl = y * k * (1 - still) + still * (.07 - .13 * sd) * k + .10 * crouch, z * (1 - still), tl * (1 - still) + (.35 if sd else .0) * crouch
            sx = (.085 if sd else -.085) * k * (1 + .5 * crouch)
            H = hips + np.array([sx, 0, 0])
            A = np.array([sx * .9, y, (.085 + .05 * max(0, tl) + .05 * crouch * sd) * k + z])
            K = ik(H, A, .435 * k, .425 * k, FW + UP * .2 * crouch)
            legs.append((H, K, A)), an.append((A, tl))
            q = np.linspace(0, 1, 9)
            th = H + (K - H) * q[:, None]
            sh = K + (A - K) * q[1:, None]
            C = np.r_[th, sh]
            r = np.r_[.082 - .034 * q, np.interp(q[1:], [0, .28, .6, 1], [.047, .056, .040, .032])] * k
            slim = 1.0 if s.kind not in ('trouser', 'kurta') else (1.38 if s.kind == 'trouser' else np.r_[np.full(9, 1.4), np.linspace(1.4, 1.75, 8)])
            P.tube(C, r * slim, 12, 0 if s.kind not in ('trouser', 'kurta') else 1, cap=False)
            # foot: heel, arch, ball, toes, on a sandal
            R = rot('x', -tl)
            L = .245 * k
            fy = np.array([-.062, -.045, -.01, .05, .11, .155, .178]) * L / .245
            fz, fw, fh = np.array([.028, .034, .046, .040, .026, .018, .012]), np.array([.012, .030, .032, .037, .046, .040, .015]), np.array([.018, .034, .046, .036, .024, .016, .008])
            n = 10
            a = np.arange(n) / n * 2 * np.pi
            V = np.stack([np.stack([fw[i] * np.cos(a), np.full(n, fy[i]), fz[i] + fh[i] * np.sin(a) * np.where(np.sin(a) < 0, .7, 1)], -1) for i in range(7)]).reshape(-1, 3)
            base = A - R @ np.array([0, 0, .085 * k])
            P.add(V @ R.T + base, quads(7, n), 0 if s.kind not in ('trouser', 'kurta') else 3)
            sl = np.array([[-.030, -.075], [.030, -.075], [.036, .0], [.047, .10], [.040, .165], [.0, .192], [-.040, .165], [-.047, .10], [-.036, .0]]) * [1, L / .245]
            top, bot = np.c_[sl, np.full(9, .006)], np.c_[sl, np.full(9, -.012)]
            V = np.r_[top, bot] @ R.T + base
            P.add(V, [[i, (i + 1) % 9, 9 + (i + 1) % 9, 9 + i] for i in range(9)] + [[0, i, i + 1, i + 1] for i in range(1, 8)] + [[9, 9 + i + 1, 9 + i, 9 + i] for i in range(1, 8)], 3)
            if s.kind not in ('trouser', 'kurta'):
                st = np.array([[-.045, .045, .008], [-.026, .06, .05], [.0, .075, .062], [.026, .06, .05], [.045, .045, .008]])
                P.tube(st @ R.T + base, .0075, 6, 3, cap=False)
        if s.kind in ('sari', 'lungi'):
            P.add(*s.skirt(u, legs, hips, k, still, crouch))
        if s.kind == 'kurta':
            P.add(*s.skirt(u, legs, hips, k, still, crouch))
        s.upper(P, u, hips, k, still, crouch, nod)
        return P

    def skirt(s, u, legs, hips, k, still, crouch):
        """cloth hangs from the waist, is pushed by the knees, and swings a little late"""
        n, m = 120, 30
        hem = {'sari': .075, 'lungi': .20, 'kurta': .42}[s.kind] * k
        zz = np.linspace(hips[2] + .11 * k, hem, m)
        a = np.arange(n) / n * 2 * np.pi
        D = np.stack([np.cos(a), np.sin(a)], -1)
        V, U = [], []
        lag = u - .045
        for i, z in enumerate(zz):
            t = i / (m - 1)
            pts = []
            for (H, K, A) in legs:
                q = H + (K - H) * np.clip((H[2] - z) / max(H[2] - K[2], .02), 0, 1) if z > K[2] else K + (A - K) * np.clip((K[2] - z) / max(K[2] - A[2], .02), 0, 1)
                pts.append(q[:2])
            p0, p1 = np.array(pts[0]), np.array(pts[1])
            r0 = (.105 + .035 * math.sin(math.pi * min(1, t * 2.2)) - .012 * t) * k
            c = (p0 + p1) / 2
            R = np.zeros(n)
            for w in np.linspace(0, 1, 9):
                q = p0 + (p1 - p0) * w - c
                b = D @ q
                e = q @ q - b * b
                R = np.maximum(R, b + np.sqrt(np.maximum(r0 * r0 - e, 0)) * (e < r0 * r0))
            fold = ss(.12, .75, t) * (1 + .3 * math.sin(2 * math.pi * lag))
            R = np.convolve(np.r_[R[-4:], R, R[:4]], np.ones(9) / 9, 'valid')
            f = np.sin(a * 13 + 1.6 * np.sin(t * 3 + s.seed) + 2.2 * np.sin(a * 2 + s.seed) + .8 * math.sin(2 * math.pi * lag) * t)
            front = np.exp(-((np.angle(np.exp(1j * (a - math.pi / 2)))) / .5) ** 2)
            R = R + k * fold * (.012 * f + .012 * front * np.sin(a * 34)) + .020 * k * t
            sw = np.array([.016 * math.sin(2 * math.pi * lag), -.03 * (1 - still)]) * t * t * k
            q = np.c_[c + sw + D * R[:, None], np.full(n, z + .012 * k * t * math.sin(3 * 1.0 + s.seed) * np.sin(a + s.seed))]
            V.append(q), U.append(np.c_[a / (2 * np.pi), np.full(n, 1 - t)])
        return np.concatenate(V), quads(m, n), 2 if s.kind == 'kurta' else 1, np.concatenate(U)

    def upper(s, P, u, hips, k, still, crouch, nod=0.0):
        lean = .05 + .55 * crouch
        R = rot('x', -lean)
        at = lambda x, y, z: hips + R @ (np.array([x, y, z]) * k)
        tw = .10 * math.sin(2 * math.pi * u) * (1 - still)
        z = np.array([-.10, .0, .10, .20, .32, .42, .49, .54])
        wx, wy = np.array([.165, .172, .150, .148, .172, .182, .130, .062]), np.array([.120, .118, .100, .102, .112, .104, .080, .058])
        if s.kind == 'kurta':                                       # a loose shirt: sloping shoulders, and cloth that falls clear of the back
            wx, wy = np.array([.166, .164, .154, .152, .162, .160, .118, .062]), np.array([.128, .126, .120, .118, .118, .104, .078, .058])
        V, F = loft(np.c_[np.zeros(8), .02 * np.sin(z * 5), z], wx, wy, 26, pw=2.3)
        T = np.array([rot('z', tw * float(q)) for q in np.clip(z / .5, 0, 1)])
        V = V.reshape(8, 26, 3)
        V = np.einsum('kij,knj->kni', T, V).reshape(-1, 3)
        P.add((V * k) @ R.T + hips, F, 2)
        neck = np.array([at(0, .01, .52), at(0, .02, .60), at(0, .03, .66)])
        P.tube(neck, .048 * k, 10, 0, cap=False)
        hc = at(0, .045 + .10 * math.sin(nod), .755 - (.058 if s.kind == 'kurta' else 0) - .10 * (1 - math.cos(nod)) - .02 * math.sin(nod))
        Rn = rot('x', -nod)
        i = np.linspace(0, np.pi, 11)
        V, F = loft(np.c_[np.zeros(11), np.zeros(11), np.cos(i) * .118], np.sin(i) * .078 + .001, np.sin(i) * .096 + .001, 18)
        V[:, 1] += np.where(V[:, 2] < -.03, .016, 0)
        P.add((V * k) @ Rn.T + hc, F, 0)
        V2, F2 = loft(np.c_[np.zeros(11), np.full(11, -.014), np.cos(i) * .124 + .008], np.sin(i) * .086 + .001, np.sin(i) * .100 + .001, 18)
        V2 = np.where((V2[:, 2:] < .0) & (V2[:, 1:2] > .02), V2 * [.6, .2, .5], V2)
        if s.kind == 'kurta':                                       # hair that has been out all day, ears, a nose
            V2 = V2 * (1.02 + .07 * fbm(V2[:, 0] * 30 + V2[:, 1] * 11, V2[:, 2] * 30, 1.0, 3, 5) + .10 * ss(.02, .11, V2[:, 2]))[:, None]
            r = np.random.default_rng(12)
            for q in range(170):
                a, b = r.uniform(-.25, 1.25) * math.pi, r.uniform(-.15, 1.0)
                n = np.array([math.cos(a) * math.cos(b), -math.sin(a) * math.cos(b), math.sin(b)])
                b0 = n * [.082, .098, .120] + [0, -.012, .008]
                e = n * r.uniform(.008, .020) + np.array([r.normal(0, .012), -.010, -.012])
                P.tube((np.array([b0, b0 + e * .6, b0 + e + [0, 0, -.006]]) * k) @ Rn.T + hc, np.array([.0045, .0035, .001]) * k, 3, 4, cap=False)
            i = np.linspace(0, np.pi, 6)
            for sd in (-1, 1):
                e, f = loft(np.c_[np.full(6, sd * .082), np.full(6, -.002), np.cos(i) * .032 - .006], np.sin(i) * .009 + .001, np.sin(i) * .018 + .001, 8)
                P.add((e * k) @ Rn.T + hc, f, 0)
            e, f = loft(np.c_[np.zeros(6), .096 + .012 * np.sin(i * .8), np.cos(i) * .026 - .012], np.sin(i) * .013 + .001, np.sin(i) * .016 + .001, 8)
            P.add((e * k) @ Rn.T + hc, f, 0)
        P.add((V2 * k) @ Rn.T + hc, F2, 4)
        if s.kind == 'sari':                                         # the end of the sari over the head and down the back, or a knot of hair
            a = np.linspace(-.25, 1.25, 26) * np.pi
            Z = np.linspace(0, 1, 22)
            V = []
            for q in Z:
                zc = .885 - .95 * q
                r = np.interp(q, [0, .06, .16, .30, .45, 1], [.02, .085, .118, .175, .205, .185])
                b = np.interp(q, [0, .06, .16, .30, .45, 1], [.02, .095, .128, .125, .130, .150])
                wv = 1 + .05 * np.sin(a * 9 + q * 5 + s.seed) * q
                V.append(np.c_[np.cos(a) * r * wv, -.0 - np.sin(a) * b * wv + .03 * (1 - q) - .10 * q * q * (1 - still) * .6, np.full(26, zc) + .015 * np.sin(a * 2 + q * 7)])
            V = np.concatenate(V)
            ii, jj = np.meshgrid(np.arange(21), np.arange(25), indexing='ij')
            F = np.stack([ii * 26 + jj, ii * 26 + jj + 1, (ii + 1) * 26 + jj + 1, (ii + 1) * 26 + jj], -1).reshape(-1, 4)
            P.add((V * k) @ R.T + hips, F, 1, np.c_[np.tile(np.linspace(0, 1, 26), 22), np.repeat(1 - Z, 26)])
        for sd in (-1, 1):
            sw = .42 * math.sin(2 * math.pi * u + (0 if sd > 0 else math.pi)) * (1 - still)
            sh = at(sd * .185, .0, .455) if s.kind != 'kurta' else at(sd * .148, .0, .425)
            up = s.load is not None and sd > 0
            if up:
                hd = hc + np.array([sd * .10, .03, .17]) * k
                el = ik(sh, hd, .29 * k, .27 * k, np.array([sd * 1.0, .1, -.2]))
            elif s.umb and sd > 0:
                hd = at(.12, .24, .36)
                el = ik(sh, hd, .29 * k, .26 * k, np.array([.4, -.2, -1.0]))
            elif crouch > .2:
                hd = np.array([sd * .10, .36, .42]) * k + np.array([0, hips[1], hips[2] - .16])
                el = ik(sh, hd, .29 * k, .26 * k, np.array([sd * .6, -.2, -.6]))
            elif s.bag and s.kind == 'kurta' and sd > 1:            # one hand on the strap of the bag
                hd = at(.095, .165, .26)
                el = ik(sh, hd, .29 * k, .25 * k, np.array([.35, -.75, -.9]))
            else:
                hd = sh + rot('x', sw) @ np.array([sd * (.05 if s.kind != 'kurta' else .085), .05 + (.05 if s.kind == 'kurta' else 0), -.54 if s.kind != 'kurta' else -.51]) * k
                el = ik(sh, hd, .29 * k, .265 * k, np.array([sd * .3, -1.0, 0]))
            q = np.linspace(0, 1, 6)
            C = np.r_[sh + (el - sh) * q[:, None], el + (hd - el) * q[1:, None]]
            if s.kind == 'kurta':                                   # sleeves to the wrist, loose and creased
                w = np.linspace(0, 1, 26)
                j = np.linspace(0, 1, 11)
                L = np.stack([np.interp(w, j, C[:, i]) for i in range(3)], -1)
                P.tube(L, (np.interp(w, [0, .05, .12, 1], [.030, .054, .062, .054]) + .0055 * np.sin(w * 31 + sd) * ss(.1, .4, w) + .004 * np.sin(w * 57 + 2 * sd)) * k, 14, 2, cap=False)
            else:
                P.tube(C[:4], np.array([.062, .056, .054, .056]) * k, 10, 2, cap=False)
            P.tube(C, np.r_[.047 - .010 * q, .037 - .013 * q[1:]] * k, 9, 0, cap=False)
            dr = (hd - el) / np.linalg.norm(hd - el)
            P.tube(np.array([hd, hd + dr * .05 * k, hd + dr * .10 * k, hd + dr * .16 * k]), np.array([.024, .034, .030, .012]) * k, 8, 0, cap=False)
        if s.load == 'pot':
            V, F = loft(np.c_[np.zeros(12), np.zeros(12), np.linspace(0, .30, 12)], np.array([.06, .12, .155, .17, .17, .155, .125, .085, .062, .060, .070, .085]), np.array([.06, .12, .155, .17, .17, .155, .125, .085, .062, .060, .070, .085]), 22)
            P.add(V * k + hc + np.array([0, -.01, .115]) * k, F, 5)
        if s.load == 'bundle':
            V, F = loft(np.c_[np.zeros(10), np.zeros(10), np.linspace(0, .34, 10)], .33 * np.sin(np.linspace(.35, 2.9, 10)), .22 * np.sin(np.linspace(.35, 2.9, 10)), 24)
            V += .02 * fbm(V[:, 0] * 4 + V[:, 2] * 3, V[:, 1] * 4, 1.5, 3, 3)[:, None]
            P.add(V * k + hc + np.array([0, -.01, .10]) * k, F, 5)
        if s.umb:
            c = at(.10, .20, 1.10)
            P.tube(np.array([at(.12, .24, .30), c]), .007, 6, 4, cap=False)
            n = 40
            a = np.arange(n) / n * 2 * np.pi
            V = [np.c_[np.cos(a) * r, np.sin(a) * r, np.full(n, .0) - .30 * (r / .55) ** 2.2 + .05 * (r / .55) ** 3 * np.abs(np.sin(a * 4))] for r in np.linspace(.005, .55, 9)]
            P.add(np.concatenate(V) @ rot('x', -.22).T + c, quads(9, n), 4)
        if s.bag and s.kind == 'kurta':                              # a cloth bag on a long strap, with books in it
            c, sg = at(-.262, .0, -.17), .010 * math.sin(2 * math.pi * u + 1) * (1 - still)
            z = np.linspace(.17, -.17, 14)
            a = np.interp(z, [-.17, -.15, -.05, .08, .17], [.05, .135, .150, .135, .120])
            b = np.interp(z, [-.17, -.15, -.05, .08, .17], [.02, .055, .068, .050, .022])
            V, F = loft(np.c_[np.full(14, sg), np.zeros(14), z], b, a, 30, pw=2.6)
            V += (.010 * fbm(V[:, 1] * 9, V[:, 2] * 7, 1.0, 3, 9))[:, None] * [1, .4, 0]
            P.add(V * k + c, F, 5)
            for e in (.105, -.105):
                P.tube(np.array([c + np.array([sg, e, .165]) * k, at(-.17, e * 1.05, .20), at(-.03, e * 1.12, .37), at(.105, e * .72, .468), at(.122, 0, .478)]), .0135 * k, 7, 5, cap=False)
        elif s.bag:
            P.box(at(0, -.18, .27), (.28 * k, .15 * k, .36 * k), 5, R)

    def shape(s, d, **k):
        return np.concatenate(s.parts(d, **k).V)


class Bike:
    """a roadster cycle with somebody on it, or a small motorcycle; heading +y, wheels on z = 0"""

    def __init__(s, motor=False, seed=0, c='#1d2a24', load='cans', rider=True, shirt='#c9cdc6', cloth='#4c5a50', helmet=None):
        s.motor, s.rw, s.wb = motor, .29 if motor else .345, 1.24 if motor else 1.14
        k = f'b{seed}'
        s.m = [Mat(k + 'paint', color=c, rough=.3, spec=.6), Mat(k + 'steel', color='#9aa09c', rough=.25, metal=1.0), Mat(k + 'rubber', color='#141312', rough=.85), Mat(k + 'load', color='#aab0ac', rough=.35, metal=.9), Mat(k + 'skin', color='#4a2d20', rough=.55), Mat(k + 'shirt', color=shirt, rough=.9, trans=(shirt, .12)), Mat(k + 'trouser', color=cloth, rough=.9), Mat(k + 'hair', color=helmet or '#100e0d', rough=.25 if helmet else .5), Mat(k + 'seat', color='#241a14', rough=.6)]
        s.root = kit.bpy.data.objects.new(k, None)
        S.collection.objects.link(s.root)
        s.w = [s.wheel(), s.wheel()]
        for i, w in enumerate(s.w):
            w.parent = s.root
            w.location = (0, s.wb * (.5 if i else -.5), s.rw)
        p = Parts()
        (s.motorframe if motor else s.frame)(p, load)
        s.body = p.build(k + 'frame', s.m)
        s.body.parent = s.root
        s.rider = None
        if rider:
            s.rider = s.man(0).build(k + 'rider', s.m)
            s.rider.parent = s.root
        if not motor:
            s.crank = s.pedals().build(k + 'crank', s.m)
            s.crank.parent = s.root
            s.crank.location = (0, -.08, .29)

    def wheel(s):
        p, R = Parts(), s.rw
        n = 56
        a = np.arange(n + 1) / n * 2 * np.pi
        ring = lambda r: np.c_[np.zeros(n + 1), np.cos(a) * r, np.sin(a) * r]
        tw = .042 if s.motor else .019
        p.tube(ring(R - tw), tw, 10, 2, cap=False).tube(ring(R - tw * 2.1), tw * .62, 6, 1, cap=False)
        ns = 10 if s.motor else 32
        for i in range(ns):
            b, sd = i / ns * 2 * np.pi, (-1) ** i
            c = b + (.0 if s.motor else .30 * (-1) ** (i // 2))
            p.tube(np.array([[sd * .028, math.cos(b) * .028, math.sin(b) * .028], [0, math.cos(c) * (R - tw * 2), math.sin(c) * (R - tw * 2)]]), .010 if s.motor else .0014, 5, 1, cap=False)
        p.tube(np.array([[-.05, 0, 0], [.05, 0, 0]]), .055 if s.motor else .022, 10, 1)
        return p.build('wheel', s.m)

    def frame(s, p, load):
        r, h = s.rw, s.wb / 2
        A, B, C, D, E_ = np.array([0, -h, r]), np.array([0, h, r]), np.array([0, -.08, .29]), np.array([0, -.24, .82]), np.array([0, .36, .86])
        t = lambda a, b, w=.014, m=0: p.tube(np.array([a, b]), w, 8, m)
        t(C, D), t(D + [0, 0, -.06], E_ + [0, 0, -.02]), t(C, E_ + [0, 0, -.12]), t(E_ + [0, 0, .10], E_ + [0, .03, -.16], .017)
        for sd in (-.05, .05):
            o = np.array([sd, 0, 0])
            t(C + o * .5, A + o, .009), t(D + [0, 0, -.05] + o * .3, A + o, .007), t(E_ + [0, .04, -.16] + o, B + o, .010)
        t(D, D + [0, -.02, .10], .012, 1)
        p.box(D + [0, -.04, .14], (.15, .25, .05), 8)
        q = np.linspace(0, 1, 9)
        for sd in (-1, 1):
            p.tube(np.c_[sd * (.02 + .27 * np.sin(q * 1.57)), .39 + .06 * np.sin(q * 3.1) - .17 * q ** 2, .98 + .07 * q], .011, 7, 1)
        a = np.linspace(.35, 2.6, 16)
        p.tube(np.c_[np.zeros(16), B[1] + np.cos(a) * (r + .03), B[2] + np.sin(a) * (r + .03)], .022, 6, 0)
        a = np.linspace(.6, 3.3, 18)
        p.tube(np.c_[np.zeros(18), A[1] + np.cos(a) * (r + .03), A[2] + np.sin(a) * (r + .03)], .022, 6, 0)
        for sd in (-.07, .07):
            t([sd, -.26, .74], [sd, -h - .30, .74], .006, 1), t([sd, -h - .28, .74], [sd * .7, -h, r], .005, 1)
        if load == 'cans':
            for sd in (-.24, .24):
                V, F = loft(np.c_[np.full(9, sd), np.full(9, -h - .02), np.array([.28, .29, .50, .58, .64, .67, .70, .72, .725])], np.array([.13, .14, .14, .13, .08, .075, .09, .09, .001]), np.array([.13, .14, .14, .13, .08, .075, .09, .09, .001]), 20)
                p.add(V, F, 3)
        elif load == 'sack':
            V, F = loft(np.c_[np.zeros(9), np.full(9, -h - .04), np.linspace(.75, 1.15, 9)], .30 * np.sin(np.linspace(.4, 2.7, 9)), .22 * np.sin(np.linspace(.4, 2.7, 9)), 20)
            p.add(V, F, 8)

    def pedals(s):
        p = Parts()
        for sd in (-1, 1):
            p.tube(np.array([[sd * .055, 0, 0], [sd * .065, 0, sd * .165]]), .009, 6, 1)
            p.box((sd * .115, 0, sd * .165), (.09, .06, .018), 2)
        a = np.arange(33) / 32 * 2 * np.pi
        p.tube(np.c_[np.full(33, .045), np.cos(a) * .09, np.sin(a) * .09], .004, 4, 1, cap=False)
        return p

    def motorframe(s, p, load):
        h = s.wb / 2
        V, F = loft(np.c_[np.zeros(9), np.linspace(-.06, .36, 9), np.array([.80, .84, .87, .88, .88, .87, .85, .82, .78])], np.array([.05, .11, .135, .145, .145, .14, .125, .10, .03]), np.zeros(9), 14)
        V = np.concatenate([np.c_[np.cos(np.arange(16) / 16 * 6.2832) * w, np.full(16, y), z + np.sin(np.arange(16) / 16 * 6.2832) * hh] for y, z, w, hh in zip(np.linspace(-.06, .38, 9), [.80, .83, .85, .86, .86, .85, .84, .82, .79], [.05, .10, .13, .14, .14, .135, .12, .09, .02], [.05, .08, .10, .11, .11, .10, .09, .07, .02])])
        p.add(V, quads(9, 16), 0)
        V = np.concatenate([np.c_[np.cos(np.arange(14) / 14 * 6.2832) * w, np.full(14, y), z + np.sin(np.arange(14) / 14 * 6.2832) * hh] for y, z, w, hh in zip(np.linspace(-.80, -.02, 9), [.88, .86, .83, .81, .79, .78, .78, .79, .80], [.04, .09, .125, .135, .135, .125, .11, .09, .05], [.03, .05, .06, .06, .06, .06, .06, .05, .03])])
        p.add(V, quads(9, 14), 8)
        p.box((0, .08, .42), (.24, .34, .34), 1).box((0, -.36, .66), (.20, .46, .16), 0)
        for sd in (-1, 1):
            p.tube(np.array([[sd * .07, .44, .92], [sd * .07, h, s.rw]]), .018, 8, 1).tube(np.array([[sd * .10, -.40, .70], [sd * .10, -h, s.rw]]), .022, 8, 1)
            p.tube(np.array([[sd * .02, .40, 1.0], [sd * .18, .38, 1.06], [sd * .36, .26, 1.03]]), .012, 7, 2)
            p.tube(np.array([[sd * .26, .34, 1.05], [sd * .30, .37, 1.22]]), .005, 5, 1)
            p.box((sd * .32, .37, 1.25), (.11, .02, .07), 2)
        p.tube(np.array([[.14, .2, .24], [.15, -.3, .26], [.16, -.78, .34]]), .035, 9, 1)
        a = np.linspace(.3, 2.8, 14)
        p.tube(np.c_[np.zeros(14), h + np.cos(a) * (s.rw + .04), s.rw + np.sin(a) * (s.rw + .04)], .05, 7, 0)
        a = np.linspace(.8, 3.0, 12)
        p.tube(np.c_[np.zeros(12), -h + np.cos(a) * (s.rw + .06), s.rw + np.sin(a) * (s.rw + .06)], .06, 7, 0)
        V = np.concatenate([np.c_[np.cos(np.arange(16) / 16 * 6.2832) * w, np.full(16, y), .93 + np.sin(np.arange(16) / 16 * 6.2832) * w] for y, w in ((.42, .05), (.47, .085), (.52, .092), (.535, .08), (.54, .001))])
        p.add(V, quads(5, 16), 1)

    def man(s, c, look=0):
        """the rider: hands on the bar, feet on the pedals or the pegs, back a little round"""
        p = Parts()
        m = s.motor
        hip = np.array([0, -.30 if not m else -.24, .98 if not m else .93])
        sh = hip + np.array([0, .17 if not m else .08, .47])
        z = np.linspace(0, 1, 8)
        w, dp = np.array([.16, .165, .15, .15, .17, .185, .14, .06]), np.array([.13, .12, .11, .11, .12, .115, .085, .06])
        mid = hip + (sh + [0, 0, .06] - hip) * z[:, None] + np.c_[np.zeros(8), -.05 * np.sin(z * np.pi), np.zeros(8)]
        V, F = loft(mid, w, dp, 24, pw=2.3)
        p.add(V, F, 5)
        hc = sh + np.array([0, .07, .27])
        p.tube(np.array([sh + [0, .01, .04], hc - [0, .02, .05]]), .05, 9, 4, cap=False)
        i = np.linspace(0, np.pi, 11)
        k = 1.28 if s.m[7].m.name.endswith('hair') and m else 1.0
        V, F = loft(np.c_[np.zeros(11), np.zeros(11), np.cos(i) * .118], np.sin(i) * .078 + .001, np.sin(i) * .096 + .001, 18)
        p.add(V + hc, F, 4)
        V, F = loft(np.c_[np.zeros(11), np.full(11, -.012), np.cos(i) * .126 + .012], np.sin(i) * .088 + .001, np.sin(i) * .103 + .001, 18)
        if m:
            V = V * [1.42, 1.32, 1.22]
        else:
            V = np.where((V[:, 2:] < 0) & (V[:, 1:2] > .02), V * [.6, .2, .5], V)
        p.add(V + hc, F, 7)
        for sd in (-1, 1):
            S0 = sh + np.array([sd * .18, 0, 0])
            H = np.array([sd * (.29 if not m else .33), .22 if not m else .27, 1.06])
            E_ = ik(S0, H, .30, .28, np.array([sd * .7, -.3, -1.0]))
            q = np.linspace(0, 1, 6)
            C = np.r_[S0 + (E_ - S0) * q[:, None], E_ + (H - E_) * q[1:, None]]
            p.tube(C[:5], np.array([.066, .06, .058, .056, .058]), 10, 5, cap=False).tube(C, np.r_[.047 - .01 * q, .036 - .012 * q[1:]], 9, 4, cap=False)
            p.tube(np.array([H - [0, .05, -.01], H, H + [0, .05, -.01]]), np.array([.024, .036, .02]), 8, 4)
            a = c + (0 if sd > 0 else math.pi)
            A = np.array([sd * .115, -.08 + .165 * math.sin(a), .29 + .165 * math.cos(a) + .085]) if not m else np.array([sd * .15, .02, .36])
            H2 = hip + np.array([sd * .09, .03, -.02])
            K = ik(H2, A, .44, .43, np.array([sd * .12, 1.0, .5]))
            C = np.r_[H2 + (K - H2) * q[:, None], K + (A - K) * q[1:, None]]
            p.tube(C, np.r_[.090 - .028 * q, .064 - .016 * q[1:]], 11, 6, cap=False)
            p.tube(np.array([A + [0, -.07, -.05], A + [0, 0, -.045], A + [0, .10, -.055], A + [0, .15, -.06]]), np.array([.026, .036, .038, .018]), 8, 2)
        return p

    def pose(s, d):
        """d metres rolled"""
        for w in s.w:
            w.rotation_euler = (-d / s.rw, 0, 0)
        if not s.motor:
            a = d / (s.rw * 2.6)
            s.crank.rotation_euler = (-a, 0, 0)
            return a
        return 0.0


class Lorry:
    """a ten-wheel goods carrier, the painted kind; heading +y. Lettering on the tail is real paint: a texture drawn in tools/lorry.mjs"""

    def __init__(s, tex=None):
        s.root = kit.bpy.data.objects.new('lorry', None)
        S.collection.objects.link(s.root)
        W = Mat('lorrywood')
        x, y, z = W.xyz(W.P)
        rib = W.math('PINGPONG', W.div(y, .62), .5)
        base = W.mix(W.ss(1.55, 1.56, z), '#7a2a1e', '#c98a1c')
        base = W.mix(W.ss(2.55, 2.56, z), base, '#1f5a4c')
        dirt = W.mul(W.ss(.4, .75, W.noise(W.P, 1.6, 6, .65)), .55)
        base = W.mix(W.ss(.20, .23, W.math('PINGPONG', W.mul(W.add(y, z), .8), .5)), base, W.mix(.35, base, '#e8d9a6'))
        W.surf(W.mix(W.add(dirt, W.mul(W.ss(1.6, .9, z), .3)), base, '#6d5140'), .7, W.ss(.10, .14, rib), .03, 1.0, far=base)
        T = Mat('lorrytail')
        if tex:
            im = kit.bpy.data.images.load(tex)
            t = T.n('TexImage')
            t.image = im
            t.extension = 'EXTEND'
            T.put(t, 0, T.n('TexCoord').outputs['UV'])
            T.surf(T.mix(T.mul(T.ss(.45, .75, T.noise(T.P, 2.0, 6, .65)), .5), t.outputs[0], '#6d5140'), .65)
        else:
            T.surf('#c98a1c', .7)
        L = Mat('lorrylamp')
        em = L.value('on')
        L.surf('#d8d8d0', .2, emit='#ffe6b8', es=em)
        s.lamp = L
        B = Mat('lorrytaillamp')
        eb = B.value('on')
        B.surf('#5a0c08', .3, emit='#ff1a08', es=eb)
        s.tail = B
        m = [W, T, Mat('lorrycab', color='#c4551f', rough=.4, coat=.3), Mat('lorryblack', color='#1b1a18', rough=.7), Mat('lorryglass', color='#0d1214', rough=.08), L, B, Mat('lorrychrome', color='#8d8f8c', rough=.3, metal=.9), Mat('lorrytarp', color='#6b6a4e', rough=.95)]
        p = Parts()
        p.box((0, -1.1, 1.02), (2.3, 7.6, .16), 3).box((0, -1.35, 2.10), (2.44, 6.6, 2.05), 0)
        p.box((-.0, 2.75, 1.62), (2.36, 1.75, 1.85), 2).box((0, 3.62, 1.05), (2.30, .22, .62), 2).box((0, 3.76, .72), (2.42, .16, .24), 7)
        p.box((0, 3.64, 2.05), (2.06, .06, .72), 4).box((0, 3.30, 2.72), (2.40, .9, .34), 0).box((0, 2.75, 2.58), (2.3, 1.6, .10), 2)
        for sd in (-1, 1):
            p.box((sd * 1.185, 2.85, 2.02), (.02, .8, .62), 4)
            p.box((sd * 1.30, 3.55, 2.0), (.10, .05, .42), 3)
            p.box((sd * .95, -4.70, .98), (.22, .05, .16), 6)
        V, F = loft(np.c_[np.zeros(4), np.full(4, -1.35), np.array([3.12, 3.30, 3.42, 3.44])], np.array([1.24, 1.15, .7, .01]), np.array([3.32, 3.25, 3.0, .01]), 40, pw=8)
        p.add(V, F, 8)
        for sd in (-1, 1):
            a = np.arange(20) / 20 * 2 * np.pi
            c = np.array([sd * .82, 3.735, 1.02])
            V = np.r_[np.c_[np.cos(a) * .13, np.zeros(20), np.sin(a) * .13] + c, [c + [0, .05, 0]]]
            p.add(V, [[i, (i + 1) % 20, 20, 20] for i in range(20)], 5)
        o = p.build('lorrybody', m, smooth=False)
        o.parent = s.root
        q = np.array([[-1.21, -4.665, 1.10], [1.21, -4.665, 1.10], [1.21, -4.665, 3.10], [-1.21, -4.665, 3.10]])
        tl = mesh('tail', q, [[0, 1, 2, 3]], T, uv=[[0, 0], [1, 0], [1, 1], [0, 1]], smooth=False)
        tl.parent = s.root
        w = Parts()
        for x in (-.13, .13):
            V, F = loft(np.c_[np.zeros(2), np.zeros(2), np.zeros(2)], [1, 1], [1, 1], 4)
        n = 40
        a = np.arange(n + 1) / n * 2 * np.pi
        prof = [(-.15, .30), (-.15, .46), (-.11, .51), (.11, .51), (.15, .46), (.15, .30), (.06, .26), (.05, .10), (.10, .08), (.10, .001)]
        V = np.concatenate([np.c_[np.full(n, x), np.cos(a[:-1]) * r, np.sin(a[:-1]) * r] for x, r in prof])
        w.add(V[:n * 6], quads(6, n), 0).add(V[n * 5:], quads(5, n), 1)
        rim = Mat('lorryrim', color='#8a2a1c', rough=.6)
        s.w = []
        for y, dbl in ((2.62, 0), (-2.35, 1), (-3.62, 1)):
            for sd in (-1, 1):
                for k in range(1 + dbl):
                    ob = w.build('lw', [s_ for s_ in (Mat('lorrytyre', color='#1c1a18', rough=.9), rim)]) if not s.w else kit.bpy.data.objects.new('lw', s.w[0].data)
                    if s.w:
                        S.collection.objects.link(ob)
                    ob.parent = s.root
                    ob.location = (sd * (1.06 - .33 * k), y, .51)
                    ob.rotation_euler = (0, 0, 0 if sd > 0 else math.pi)
                    s.w.append(ob)

    def pose(s, d):
        for w in s.w:
            f = w.rotation_euler[2]
            w.rotation_euler = ((-d / .51) * (1 if abs(f) < 1 else -1), 0, f)


def sandals(at=(.52, -.34), turn_=(.5, -.35), c='#23221f', strap='#1f4f7a'):
    """a pair of rubber chappals, left where they are"""
    m = [Mat('chsole', color=c, rough=.85), Mat('chtop', color='#b9b4a4', rough=.9), Mat('chstrap', color=strap, rough=.55)]
    sl = np.array([[-.030, -.125], [.0, -.135], [.030, -.125], [.036, -.06], [.034, .0], [.044, .06], [.043, .10], [.026, .133], [.0, .140], [-.026, .130], [-.041, .09], [-.040, .04], [-.031, -.02], [-.035, -.07]])
    out = []
    for i, sd in enumerate((-1, 1)):
        p = Parts()
        n = len(sl)
        q = sl * [sd, 1]
        z = .006 * np.cos(q[:, 1] * 16)
        for k, (lo, hi, mm) in enumerate(((0, .014, 0), (.014, .018, 1))):
            V = np.r_[np.c_[q * (1 - .02 * k), z + lo], np.c_[q * (1 - .02 * k), z + hi], [[0, 0, .006 + hi]]]
            p.add(V, [[j, (j + 1) % n, n + (j + 1) % n, n + j] for j in range(n)] + [[n + j, n + (j + 1) % n, 2 * n, 2 * n] for j in range(n)], mm)
        for e in (-1, 1):
            u = np.linspace(0, 1, 9)
            p.tube(np.c_[e * .040 * u ** .8, .075 - .10 * u, .022 + .030 * np.sin(u * 2.7) + .003], np.interp(u, [0, .5, 1], [.004, .007, .005]), 7, 2)
        o = p.build('sandal', m)
        a = turn_[i]
        x, y = at[0] + (.13 if i else -.07), at[1] + (.10 if i else -.03)
        o.location = (x, y, 0)
        o.rotation_euler = (0, 0, a)
        out.append(o)
    return out


class Brush:
    """a coir brush loaded with lime, wide as a hand, seen from so near that it is mostly white"""

    def __init__(s):
        lime = Mat('wetlime')
        lime.surf(lime.mix(lime.noise(lime.P, 30, 4), '#d9dbd0', '#f6f6f0'), .35, lime.noise(lime.vec('MULTIPLY', lime.P, (60, 60, 3)), 1, 4), .01)
        wood = Mat('brushwood', color='#6b4a2e', rough=.7)
        coir = Mat('coir', color='#8a6a44', rough=.9)
        p, r = Parts(), np.random.default_rng(3)
        p.tube(np.array([[0, 0, .10], [0, -.01, .24], [0, -.02, .42]]), np.array([.020, .016, .019]), 12, 1)
        p.box((0, 0, .072), (.17, .045, .05), 0)
        for i in range(900):
            x, y = r.uniform(-.085, .085), r.uniform(-.024, .024)
            L = r.uniform(.075, .11)
            e = np.array([x * 1.25 + r.normal(0, .006), y * 1.8 + r.normal(0, .006), -L + .05])
            b = np.array([x, y, .05])
            p.tube(np.array([b, (b + e) / 2 + [0, r.normal(0, .004), 0], e]), np.array([.0024, .0026, .0014]), 4, 0 if r.random() < .8 else 2, cap=False)
        s.o = p.build('brush', [lime, wood, coir])


class Halo:
    """light seen through wet air: a soft disc that always faces the camera"""

    def __init__(s, c='#ffd9a0', power=3.0):
        m = Mat('halo', air=False)
        x, y, z = m.xyz(m.P)
        r = m.math('SQRT', m.add(m.mul(x, x), m.mul(y, y)))
        g = m.add(m.mul(m.exp(m.mul(r, -9.0)), .55), m.mul(m.exp(m.mul(m.mul(r, r), -260.0)), 3.0))
        g = m.mul(g, m.ss(1.0, .5, r))
        k = m.value('k', power)
        em, tp, ad = m.n('Emission'), m.n('BsdfTransparent'), m.n('AddShader')
        m.put(em, 0, c), m.put(em, 1, m.mul(g, m.mul(k, m.n('LightPath').outputs['Is Camera Ray'])))
        m.t.links.new(em.outputs[0], ad.inputs[0]), m.t.links.new(tp.outputs[0], ad.inputs[1])
        m.t.links.new(ad.outputs[0], m.out.inputs[0])
        try:
            m.m.cycles.emission_sampling = 'NONE'
        except Exception:
            pass
        s.m = m
        s.o = mesh('halo', [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]], [[0, 1, 2, 3]], m, smooth=False)
        s.o.visible_shadow = s.o.visible_diffuse = s.o.visible_glossy = False

    def put(s, at, size, k, cam, pull=0.0):
        from mathutils import Vector
        at = Vector(at) + (cam.location - Vector(at)).normalized() * size * pull    # nearer than the ground it would otherwise be cut by
        s.o.location = at
        s.o.scale = (size,) * 3
        s.o.rotation_euler = (cam.location - Vector(at)).to_track_quat('Z', 'Y').to_euler()
        s.m.t.nodes['k'].outputs[0].default_value = k
        s.o.hide_render = k <= .0005
