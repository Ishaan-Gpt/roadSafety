"""python audio/sound.py : build/fx.wav and build/music.wav. Everything is made here from noise, sines and plucked strings; nothing is sampled.
The world is heard as touch: feet on gravel, a freewheel, tyres, rain on tar. The hardest moment has no sound at all. Music starts when the light does."""
import os, sys, wave
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'world'))
import story as Y
from clock import at
SR = 48000
DUR = Y.END
N = int(SR * DUR)
rng = np.random.default_rng(7)
near, wet, mus = (np.zeros((N, 2)) for _ in range(3))
t = np.arange(N) / SR
T_ = lambda L: np.arange(int(L * SR)) / SR
nz = lambda L: rng.standard_normal(int(L * SR))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
env = lambda p: np.interp(t, *zip(*p))


def band(x, lo, hi, p=4):
    k = len(x)
    n = min(2 ** a * m for m in (1, 3, 5, 9, 15) for a in range(4, 25) if 2 ** a * m >= k)
    f = np.fft.rfftfreq(n, 1 / SR)
    w = 1 / (1 + (lo / np.maximum(f, 1)) ** p) / (1 + (f / hi) ** p)
    F = np.fft.rfft(x, n, axis=0)
    return np.fft.irfft(F * (w[:, None] if x.ndim > 1 else w), n, axis=0)[:k]


def put(x, a, g=1.0, pan=0.0, send=.12, bus=None):
    bus = near if bus is None else bus
    i = int(a * SR)
    if i < 0:
        x, i = x[-i:], 0
    x = x[:max(0, N - i)]
    if len(x) < 2:
        return
    p = np.clip(pan, -1, 1) * .8
    y = np.stack([x * np.sqrt(.5 * (1 - p)), x * np.sqrt(.5 * (1 + p))], 1) * g
    bus[i:i + len(x)] += y
    wet[i:i + len(x)] += y * send


def wander(f, seed):
    r = np.random.default_rng(seed)
    return np.interp(t * f, np.arange(int(DUR * f) + 3), r.random(int(DUR * f) + 3))


def bed(lo, hi, pts, g, f=.8, sd=0):
    for c in (0, 1):
        near[:, c] += band(rng.standard_normal(N), lo, hi) * env(pts) * (.55 + .9 * wander(f, sd + c)) * g


sweep = lambda f, L: 2 * np.pi * np.cumsum(np.broadcast_to(f, int(L * SR))) / SR
SCR, NI, S2, MI, S3, S4, S5, PA, CL, LIT, RISE, MAP, DOWN, HOME, STOP = Y.SCR, Y.NIGHT, Y.S2, Y.MIST, Y.S3, Y.S4, Y.S5, Y.PAINT, Y.CLEAN, Y.LIT, Y.RISE, Y.MAP, Y.DOWN, Y.HOME, Y.STOP
# ---- the air of each place
bed(220, 900, [(0, .5), (3, .7), (NI - 1.8, .7), (NI - .9, 2.2), (NI, 1.0), (MI, .25), (S5, .2), (S5 + .5, .32), (PA, .22), (CL, .5), (RISE, .7), (RISE + 1.3, 2.2), (MAP + .4, .4), (MAP + 1.2, 0), (DOWN - .6, 0), (DOWN + .4, 2.2), (HOME, .6), (Y.END, .45)], .012, .9, 1)
bed(900, 8500, [(0, 0), (NI - 1.35, 0), (NI - .5, 1), (S2, 1.15), (S2 + .3, .9), (MI - .1, .12), (MI + .2, 0), (Y.END, 0)], .050, 3.0, 5)                       # rain
bed(120, 520, [(0, 0), (NI - 1.2, 0), (NI - .3, 1), (S2 + .3, 1), (MI, 0), (Y.END, 0)], .045, 1.2, 9)                                                          # rain on the ground


def drops(a, b, n, g):
    for q in rng.uniform(a, b, n):
        L = .03
        x = T_(L)
        put(np.sin(sweep(rng.uniform(900, 3200) * (1 + .5 * x / L), L)) * np.exp(-x * 190), q, g * rng.uniform(.2, 1), rng.uniform(-.9, .9), .2)


drops(NI - .6, MI, 260, .045)


def cricket(a, b, f, pan, g, every=.62):
    q = a
    while q < b:
        L = .20
        x = T_(L)
        put(np.sin(2 * np.pi * f * x) * (np.sin(2 * np.pi * 27 * x) > 0) * np.sin(np.pi * x / L), q, g, pan, .4)
        q += every * rng.uniform(.93, 1.08)


for f, p, g in ((4300, -.6, .010), (4720, .5, .008), (3900, .1, .006)):
    cricket(MI - .1, S5 - .15, f, p, g * 1.4)
    cricket(LIT - 1.6, RISE + 1.4, f, p, g)
    cricket(DOWN + 1.0, Y.END - .3, f, p, g)
for a, f, p in [(.5, 2600, -.7), (1.35, 3100, .6), (2.9, 2500, -.5), (4.4, 3000, .7), (5.1, 2700, -.2), (22.6, 2900, .5), (23.9, 2500, -.6)]:                     # small birds
    for k in range(int(rng.integers(2, 5))):
        L = .09
        x = T_(L)
        put(np.sin(sweep(f * (1 + .28 * np.sin(np.pi * x / L) - .1 * k), L)) * np.sin(np.pi * x / L) ** 2, a + k * .13, .014, p, .9)


# ---- feet, wheels, tyres
def step(a, g, pan):
    L = .16
    x = T_(L)
    e = np.exp(-x * 34) * np.minimum(1, x / .004) + .5 * np.exp(-((x - .075) / .022) ** 2)
    put(band(nz(L), 350, 5200) * e + band(nz(L), 70, 230) * np.exp(-x * 40) * .9, a, g, pan, .10)
    for q in rng.uniform(0, .13, 5):
        y = T_(.010)
        put(band(nz(.010), 1500, 8000) * np.exp(-y * 420), a + q, g * .5 * rng.uniform(.2, 1), pan + rng.uniform(-.2, .2), .1)


def walk(name, t0, t1, g):
    """one step each time the body has gone two thirds of a metre, as loud as it is near"""
    last, q = None, t0
    while q < t1:
        c = Y.cast(q).get(name)
        if c:
            k = int(np.floor(c['d'] / .66))
            if last is not None and k != last:
                e, *_ = Y.cam(q)
                d = np.hypot(c['x'] - e[0], c['y'] - e[1])
                step(q, g / (0.7 + d) * 1.3 * rng.uniform(.85, 1.1), np.clip((c['x'] - e[0]) / (d + .3), -.8, .8))
            last = k
        q += 1 / 96


walk('sari', 0, SCR[0], .30), walk('lungi', 1.5, SCR[0], .22), walk('trouser', S5, PA + .6, .26), walk('last', HOME, STOP + .3, .42)
step(STOP + .22, .10, .1)
L = 1.1
x = T_(L)
for a, g in ((1.25, .030), (1.50, .024)):                          # the bell of a cycle
    put(sum(k * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, k, d in ((2350, 1, 4), (3710, .7, 6), (5230, .4, 9), (6840, .25, 13))) * np.minimum(1, x / .001), a, g, .5, .5)
for t0, t1, name in ((.6, SCR[0], 'cycle'), (CL, LIT, 'cycle2'), (HOME - 1, HOME + 5, 'cycle')):             # the tick of a freewheel, chain and mudguard
    last, q = None, t0
    while q < t1:
        c = Y.cast(q).get(name)
        if c:
            k = int(np.floor(c['d'] / .115))
            if last is not None and k != last:
                e, *_ = Y.cam(q)
                d = np.hypot(c['x'] - e[0], c['y'] - e[1])
                y = T_(.006)
                put(band(nz(.006), 2200, 9000) * np.exp(-y * 900), q, .11 / (.6 + d), np.clip((c['x'] - e[0]) / (d + .3), -.8, .8), .1)
            last = k
        q += 1 / 400


def lorry(a, g, v=15.0, L=5.0, pan=(.2, .5)):
    """tyres and a big slow engine: far, here, gone"""
    x = T_(L)
    y = (x - L * .4) * v
    d = np.hypot(y, 3.4)
    dop = 1 / (1 + v * y / d / 343)
    e = (3.4 / d) ** 1.15
    eng = sum(np.sin(sweep(43 * dop, L) * k + k) / k ** .8 for k in (1, 2, 3, 4, 6, 8)) * .22
    s = band(nz(L), 60, 900) * e + band(nz(L), 700, 5200) * e ** 1.7 * .55 + eng * e ** .8 * .5
    put(s, a - L * .4, g, pan[1], .25)
    put(band(nz(1.6), 90, 420) * np.exp(-T_(1.6) * 3) * np.minimum(1, T_(1.6) / .05), a, g * .8, 0, .2)


lorry(SCR[0] - .40, .30), lorry(Y.HOT + .85, .10, 16), lorry(S4 - .02, .20, 24)
for i, a in enumerate(SCR):                                         # rubber, then grit, then nothing
    L = .62
    x = T_(L)
    u = x / L
    put(band(nz(L), 500, 2600) * np.minimum(1, x / .02) * (1 - u) ** 1.4 * (1 + .6 * np.sin(2 * np.pi * 31 * x)), a - .02, .13 - .01 * i, .45, .25)
    put(band(nz(L), 90, 300) * np.exp(-x * 9), a + .30, .30, .3, .2)
    for q in a + .25 + rng.exponential(.12, 16):
        y = T_(.014)
        put(band(nz(.014), 1200, 7000) * np.exp(-y * 330), q, .06 * rng.uniform(.2, 1), rng.uniform(0, .8), .2)


def mark(a, g=.20):
    """a stroke of black on limewash"""
    L = .27
    x = T_(L)
    put(band(nz(L), 1100, 5600) * np.sin(np.pi * x / L) ** .7 * (1 + .5 * band(nz(L), 20, 90)), a, g, -.12, .18)
    put(np.sin(sweep(92 * np.exp(-T_(.35) * 3), .35)) * np.exp(-T_(.35) * 13), a, g * 1.5, 0, .3)


for a in (Y.S1, S2, S3, S4, S5):
    mark(a)
# the storm: far thunder, one single-cylinder engine that goes away and is not there any more
L = 3.2
x = T_(L)
put(band(nz(L), 28, 150) * (np.minimum(1, x / .15) * np.exp(-x * 1.1)) * (1 + .7 * band(nz(L), 1, 6) * 8), NI - 1.1, .55, -.3, .5)
a, b = NI - .1, S2 - .06
L = b - a
x = T_(L)
y = -1.2 + (a + x - (NI + .55)) * 8.6
d = np.hypot(y + 2.3, 3.2)
fire = (np.sin(sweep(17.5 / (1 + 8.6 * (y + 2.3) / d / 343), L)) > .55).astype(float)
put((band(fire * rng.standard_normal(len(x)), 60, 700) * 1.3 + band(fire, 35, 260) * 1.6) * (2.6 / d) ** .9 * np.minimum(1, (L - x) / .03), a, .30, .35, .2)
L = 1.0
x = T_(L)
put(band(nz(L), 50, 420) * (x / L) ** 2.4 * np.minimum(1, (L - x) / .012), S3 - L - .02, .36, .3, .2)
# the whitewash brush: three wet strokes
for i, a in enumerate((PA + .10, PA + .62, PA + 1.12)):
    L = .52
    x = T_(L)
    put(band(nz(L), 260, 3400 - 500 * i) * np.sin(np.pi * x / L) ** 1.3 * (1 + .35 * band(nz(L), 30, 120)), a, .22, (-.4, .4, 0)[i], .15)
drops(PA + .3, CL + .3, 14, .10)


# ---- the light, and the small sounds of the app
def bell(m, a, g, pan=0, L=4.5, parts=((.5, .4, .6), (1, 1, 1.0), (2.0, .5, 1.6), (2.99, .28, 2.6), (4.2, .16, 4.5))):
    x = T_(L)
    put(sum(k * np.sin(2 * np.pi * hz(m) * r * x) * np.exp(-x * d) for r, k, d in parts) * np.minimum(1, x / .004), a, g, pan, .8)


x = T_(.05)
put(band(nz(.05), 400, 3000) * np.exp(-x * 120), LIT, .25, -.05, .2)
bell(62, LIT, .10), bell(69, LIT + .02, .07, .2), bell(78, LIT + .04, .03, -.2)
import json
B = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = json.load(open(os.path.join(B, 'rec', Y.TL['take'], 'meta.json')))
E = {k: R['t0'] + v for k, v in R['events'].items()}
for k in ('open', 'sheet', 'sheet-gone', 'stone-gone', 'play', 'luck', 'run', 'register', 'check', 'nh2', 'nh9'):
    if k in E:
        for d, g in ((0, .07), (.085, .045)):
            y = T_(.012)
            put(band(nz(.012), 1500, 7000) * np.exp(-y * 500), E[k] + d, g, 0, .1)
if 'run' in E:                                                      # crashes thrown down anywhere, twenty times
    for q in np.sort(rng.uniform(E['run'] + .1, E.get('scattered', E['run'] + 5), 420)):
        y = T_(.012)
        put(band(nz(.012), 1800, 8000) * np.exp(-y * 460), q, .020 * rng.uniform(.2, 1), rng.uniform(-.9, .9), .3)
for a, m in ((at('check', 'thirty'), 74), (at('check', 'median'), 78), (at('uk', 'seventy'), 81)):
    bell(m, a, .035, 0, 3)
for a, L, g in ((RISE + 1.2, 2.6, .16), (DOWN + .3, 2.8, .16)):       # up through the haze, and down
    x = T_(L)
    u = x / L
    put(band(nz(L), 180, 1700) * np.sin(np.pi * u) ** 1.6, a - L * .45, g, 0, .4)


# ---- music: a drone that is hardly there, then plucked strings from the moment the light comes on
def pluck(m, a, g, pan=0.0, L=2.6, bright=.5):
    n, p = int(L * SR), SR / hz(m)
    k = int(p)
    buf = band(rng.standard_normal(k * 4), 60, 1200 + 6500 * bright)[k:2 * k]
    out = np.empty(n)
    d = .4965 if m > 60 else .4985
    i = 0
    while i < n:                                                     # a string is its own past, slightly duller each time round
        out[i:i + k] = buf[:max(0, min(k, n - i))]
        buf = d * (buf + np.roll(buf, 1))
        i += k
    x = T_(L)
    put(out * np.exp(-x * .9) * np.minimum(1, (L - x) / .2), a, g, pan, .5, mus)


def pad(m, a, b, g, bright=900, att=1.4, rel=1.8, pan=0.0):
    L = b - a + rel
    x = T_(L)
    f = hz(m)
    y = sum(np.sin(2 * np.pi * f * k * (1 + dt) * x + k + dt * 900) / k / (1 + (f * k / bright) ** 2) for k in range(1, 9) for dt in (-.0022, .0019))
    put(y * np.minimum(1, x / att) * np.minimum(1, (L - x) / rel), a, .030 * g, pan, .6, mus)


def drum(a, g, f=96, pan=0.0):
    x = T_(.5)
    put(np.sin(sweep(f * (1 + .55 * np.exp(-x * 38)), .5)) * np.exp(-x * 10) + band(nz(.5), 300, 1600) * np.exp(-x * 60) * .25, a, g, pan, .25, mus)


pad(38, at('rule', 'India') - .2, S5 - .1, .9, 300, 3, .25), pad(45, NI - .5, S5 - .1, .7, 340, 2.0, .25), pad(39, MI - .3, S5 - .1, .5, 300, 1.2, .2)
BEAT = 60 / 88
SC = [62, 64, 66, 69, 71, 74, 76, 78, 81]                           # D E F# A B: open, and at home here
CH = {'D': (38, 57, 62, 66), 'B': (35, 54, 59, 62), 'G': (31, 55, 59, 66), 'A': (33, 52, 57, 64)}
i, a = 0, LIT + .05
sections = [(LIT, .55), (at('dossier', 'open'), .8), (at('lights', 'flashing'), 1.0), (at('luck', 'scatter'), .45), (at('luck', 'our'), .7), (at('own', 'drop'), .95), (at('check', 'one'), 1.0), (at('uk', 'then'), .8), (at('uk', 'seventy'), 1.1), (at('after', 'back'), .22), (at('limit', 'it'), .45), (at('close', 'no'), .35), (at('close', 'what'), .8), (STOP - .5, .35), (Y.END, .3)]
level = lambda q: [g for s, g in sections if s <= q + .01][-1]
prog = 'DDGGBBAADDBBGGAA'
mel = [0, 2, 3, 5, 3, 2, 4, 3, 0, 3, 5, 7, 5, 4, 3, 1]
while a < Y.END - 1.2:
    bar, b = i // 4, i % 4
    c, v = CH[prog[bar % 16]], level(a)
    if b == 0:
        for m, q in zip(c, (1.0, .5, .5, .38)):
            pad(m, a, a + 4 * BEAT, q * (.55 + .5 * v), 420 if m < 50 else 1000, .9, 1.4, (m % 5 - 2) * .2)
    if v > .3:
        k = mel[(i * 3 + bar) % 16]
        pluck(SC[k % 9], a, .10 * v, -.25 + .5 * (i % 2), 2.4, .4 + .3 * v)
        if v > .5:
            pluck(SC[(k + 2) % 9] - 12, a + BEAT / 2, .075 * v, .3, 2.0, .35)
        if v > .75 and b in (0, 2):
            drum(a, .16 * v, 92 if b == 0 else 118, .1)
        if v > .9:
            drum(a + BEAT * .5, .05, 210, -.3), drum(a + BEAT * .75, .035, 240, .3) if b in (1, 3) else None
    i += 1
    a += BEAT
for m, d in ((50, 0), (57, .06), (62, .12), (66, .18), (69, .24), (74, .32)):           # somebody stops; one chord, let ring
    pluck(m, at('close', 'look') + .12 + d, .13, (m % 7 - 3) * .12, 3.2, .45)
bell(74, at('close', 'look') + .5, .03)
quiet = 1 - (ss(at('rule', 'here') + .1, at('rule', 'here') + .5, t) * (1 - ss(PA - .12, PA + .05, t))) * .94            # after the last word: nothing


def room(x, L, lo, hi, d):
    n = int(L * SR)
    r = np.stack([band(rng.standard_normal(n), lo, hi) * np.exp(-np.arange(n) / SR * d) for _ in 'lr'], 1)
    r[:int(.018 * SR)] = 0
    M = min(2 ** a * m for m in (1, 3, 5, 9, 15) for a in range(4, 25) if 2 ** a * m >= N + n)
    return np.fft.irfft(np.fft.rfft(x, M, axis=0) * np.fft.rfft(r, M, axis=0), M, axis=0)[:N] * .020


fade = np.minimum(1, t / .12) * np.minimum(1, (Y.END - t) / .9)


def save(k, x, pk):
    x = np.tanh(x * 1.0)
    print(k, 'peak', round(float(np.abs(x).max()), 3), 'rms', round(float(np.sqrt((x ** 2).mean())), 4))
    x = np.clip(x * pk, -1, 1)
    with wave.open(os.path.join(B, 'build', k + '.wav'), 'wb') as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR), w.writeframes((x * 32767).astype('<i2').tobytes())


W = room(wet, 1.6, 160, 5200, 3.6)
save('fx', (near + W * .5) * (quiet * fade)[:, None], .95)
swell = 1 + .5 * ss(LIT - .1, LIT + .3, t) * (1 - ss(at('dossier', 'open') - .2, at('dossier', 'open') + .3, t)) + 1.3 * ss(at('close', 'look') + .1, at('close', 'look') + .5, t)      # where nobody is speaking, the strings may
save('music', (mus + room(mus, 2.2, 140, 4200, 2.4) * .5) * (fade * swell)[:, None], .95)
