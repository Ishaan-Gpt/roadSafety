"""The final film's own score, made from video/audio/score.py with softer passages. Music and effects from film.json, on a 120 bpm grid that every line start already sits on.

Music: each line's "mood" picks the arrangement, and "key" shifts it in semitones so two films never share a tune.
Effects: "cues" name a sound and the word it lands on; every shot cut in build/cuts.json gets a quiet whip.
A cue plays sfx/<name>.wav if that file exists (record or download your own, or make one with earshot), else a built-in synth.
For a film that should win, write its own passages below: copy examples/telltale/score.py for how far this goes.
"""
import json, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

SR = 48000
J = json.load(open('film.json', encoding='utf8'))
TL = json.load(open('build/timeline.json', encoding='utf8'))
LN = {l['k']: l for l in TL['lines']}
TOT = TL['total'] + 0.4
N = int(TOT * SR)
R = np.random.default_rng(7)
KEY = J.get('key', 0)


def at(ref):
    """'line' = its start, 'line:word' = first match, 'line:word:2' = second match, 'line:end' = its end"""
    k, *r = ref.split(':')
    l = LN[k]
    if not r:
        return l['t']
    if r[0] == 'end':
        return l['t'] + l['d']
    n = int(r[1]) if len(r) > 1 else 1
    hit = [x[0] for x in l['w'] if x[2].lower().startswith(r[0].lower())]
    if len(hit) < n:
        raise SystemExit(f'cue "{ref}": no such word; line says: ' + ' '.join(x[2] for x in l['w']))
    return hit[n - 1]


lp = lambda x, f, o=2: sosfilt(butter(o, min(f, SR * .45), 'lp', fs=SR, output='sos'), x, axis=0)
hp = lambda x, f, o=2: sosfilt(butter(o, f, 'hp', fs=SR, output='sos'), x, axis=0)
T = lambda d: np.arange(int(d * SR)) / SR
mt = lambda m: 440 * 2 ** ((m + KEY - 69) / 12)
noise = lambda n: R.standard_normal(n)


def put(b, t, x, g=1., p=0.):
    i = int(t * SR)
    if i < 0:
        x, i = x[-i:], 0
    x = x[:max(0, N - i)]
    if x.ndim == 1:
        x = np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)], 1) * 1.2
    b[i:i + len(x)] += x * g


# ---- instruments
def kick():
    t = T(.42)
    return np.sin(2 * np.pi * (46 * t + 104 / 38 * (1 - np.exp(-38 * t)))) * np.exp(-t * 8.5) + .25 * noise(len(t)) * np.exp(-t * 420)
def clap():
    t = T(.26)
    e = np.exp(-t * 24) + .7 * np.exp(-np.maximum(0, t - .011) * 200) * (t > .011) + .7 * np.exp(-np.maximum(0, t - .022) * 160) * (t > .022)
    return hp(lp(noise(len(t)) * e, 6500), 900) * .55
def hat(d):
    t = T(d * 4)
    return hp(noise(len(t)) * np.exp(-t / d * 2.2), 7200) * .3
def wood(m):
    t = T(.09)
    return (np.sin(2 * np.pi * mt(m) * t) + .4 * np.sin(2 * np.pi * mt(m) * 2.71 * t)) * np.exp(-t * 62) * .4
def pluck(m, d=.7):
    t, f, x = T(d), mt(m), 0
    for k in range(1, 9):
        x = x + np.sin(2 * np.pi * f * k * t * (1 + .0004 * k * k)) * np.exp(-t * (3.6 + k * 2.4)) / k ** 1.25
    return x * .32 * np.minimum(1, t / .003)
def bell(m, d=2.4):
    t, f = T(d), mt(m)
    return np.sin(2 * np.pi * f * t + 1.7 * np.sin(4 * np.pi * f * t) * np.exp(-t * 7)) * np.exp(-t * 2.2) * .26 * np.minimum(1, t / .004)
def bass(m, d):
    t, f = T(d), mt(m)
    x = np.tanh(1.7 * (np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) + .2 * np.sin(6 * np.pi * f * t)))
    return x * np.minimum(1, t / .006) * np.minimum(1, (d - t) / .03) * np.exp(-t * 1.1) * .42
def pad(ms, d, cut, a=.35, r=.6):
    t = T(d + r)
    o = np.zeros((len(t), 2))
    for m in ms:
        for c in (0, 1):
            for dt in (-.07, .05, 0.):
                o[:, c] += 2 * ((mt(m + dt * (1 if c else -1)) * t + R.random()) % 1) - 1
    return lp(o, cut) * (np.minimum(1, t / a) * np.clip((d + r - t) / r, 0, 1))[:, None] * .034


MINOR = J.get('minor', [[50, 57, 62, 65], [46, 58, 62, 65], [53, 57, 60, 65], [48, 55, 60, 64]])
MAJOR = J.get('major', [[53, 57, 60, 69], [48, 60, 64, 67], [50, 57, 62, 69], [46, 58, 62, 70]])
bus = {k: np.zeros((N, 2)) for k in ('kick', 'perc', 'bass', 'pad', 'pl', 'lead')}


def section(a, b, pr, kk=0, cl=0, ht=0, bs=0, pd=0, pl=0, wd=0, cut=1500, ld=0):
    for n in range(int(np.ceil(a * 4 - 1e-6)), int(np.floor(b * 4 + 1e-6))):
        t, s, c = n * .25, n % 8, pr[n // 8 % len(pr)]
        if kk and (s % 2 == 0 if kk == 4 else s in (0, 5) if kk == 2 else s == 0): put(bus['kick'], t, kick(), .85)
        if cl and s in (2, 6): put(bus['perc'], t, clap(), .5 * cl, .1)
        if ht: put(bus['perc'], t, hat(.05 if n % 2 else .028), .5 * ht * (1 if n % 2 else .55), .3)
        if ht > 1: put(bus['perc'], t + .125, hat(.02), .25 * ht, -.3)
        if wd and s in (0, 3, 6): put(bus['perc'], t, wood([84, 79, 86][s // 3]), .55 * wd, -.35 if s == 3 else .35)
        if bs and (bs == 2 or s in (0, 3, 5)): put(bus['bass'], t, bass(c[0] - 12, .23 if bs == 2 else .4), .75)
        if pl:
            q = [0, 2, 3, 1, 2, 3, 2, 1][s]
            put(bus['pl'], t, pluck(c[q] + 12, .8), .42 * pl, [-.5, .5][n % 2])
            if pl > 1: put(bus['pl'], t + .125, pluck(c[(q + 1) % 4] + 24, .4), .2 * pl, [.6, -.6][n % 2])
        if pd and s == 0: put(bus['pad'], t, pad([x + 12 for x in c] + [c[0]], min(2., max(.3, b - t)), cut), pd)
        if ld and s in (0, 3, 6): put(bus['lead'], t, bell(c[[3, 2, 3][s // 3]] + 12), .55 * ld, [-.2, 0, .2][s // 3])


MOOD = {
    'none': None,
    'dusk': dict(pr=MINOR, pd=.9, pl=.25, cut=700),
    'tense': dict(pr=MINOR, kk=1, pd=.7, pl=.35, wd=.6, cut=850),
    'hush': dict(pr=MINOR, pd=.7, cut=600),
    'warm': dict(pr=MAJOR, pd=.8, pl=.75, bs=1, cut=1300),
    'work': dict(pr=MAJOR, kk=2, ht=.6, bs=1, pd=.7, pl=.95, wd=.5, cut=1500),
    'lift': dict(pr=MAJOR, kk=1, ht=.4, bs=1, pd=1.1, pl=1., ld=.7, cut=2100),
}
LEVEL = dict(none=-60, dusk=-6, tense=-6, hush=-9, warm=-5, work=-5, lift=-3)
starts = [0] + [l['t'] for l in TL['lines'][1:]] + [TL['total'] - 1.2]
for l, a, b in zip(TL['lines'], starts, starts[1:]):
    if l['mood'] not in MOOD:
        raise SystemExit(f"line {l['k']}: mood {l['mood']} is not one of {', '.join(MOOD)}")
    if MOOD[l['mood']]: section(a, b, **MOOD[l['mood']])
c, last = (MAJOR if TL['lines'][-1]['mood'] in ('lift', 'warm') else MINOR)[0], starts[-1]
put(bus['pad'], last, pad([x + 12 for x in c] + [c[0]], .8, 2400, .02, .8), 1.8)
put(bus['kick'], last, kick())
put(bus['lead'], last, bell(c[3] + 12), .9)

# sidechain to the kick, one shared room, one echo
s = lp(np.abs(bus['kick']).max(1), 14, 1)
duck = (1 - .55 * np.clip(s / max(s.max(), 1e-6) * 1.4, 0, 1))[:, None]
n = int(1.7 * SR)
ir = hp(lp(noise((n, 2)) * np.exp(-np.arange(n) / SR * 3.6)[:, None], 5200), 260)
ir /= np.sqrt((ir ** 2).sum(0))
send = bus['pl'] * .5 + bus['lead'] * .8 + bus['pad'] * .35 + bus['perc'] * .22
wet = np.stack([fftconvolve(send[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
d = int(.375 * SR)
echo = np.zeros((N, 2))
src = bus['pl'] * .32 + bus['lead'] * .35
echo[d:] += src[:-d][:, ::-1]
M = bus['kick'] * .62 + bus['perc'] * .62 + bus['bass'] * .8 * duck + (bus['pad'] * 1.25 + bus['pl'] * .82 + bus['lead'] * .72 + echo + wet * .42) * duck
pts = [(x, LEVEL[l['mood']]) for l, a, b in zip(TL['lines'], starts, starts[1:]) for x in (a + .15, max(a + .16, b - .15))]
M = np.tanh(M * 1.1) * .82 * (10 ** (np.interp(np.arange(N) / SR, *zip(*pts)) / 20))[:, None]


# ---- effects
def synth(name):
    if name in ('whoosh', 'whip', 'riser'):
        d = dict(whoosh=.9, whip=.32, riser=1.4)[name]
        t = T(d)
        u = t / d
        e = u ** 2.2 if name == 'riser' else np.sin(np.pi * u ** .6) ** 2
        x, lo, hi = noise(len(t)), 0, 0
        lo, hi = lp(x, 900), hp(lp(x, 5200), 1100)
        return (lo * (1 - e) + hi * e) * e
    if name in ('boom', 'stamp', 'hit'):
        f, k, d = dict(boom=(38, 3.2, 1.6), stamp=(72, 16, .35), hit=(54, 7, .8))[name]
        t = T(d)
        return np.sin(2 * np.pi * (f * t + f * 1.6 / 30 * (1 - np.exp(-30 * t)))) * np.exp(-t * k) + lp(noise(len(t)), 3800) * np.exp(-t * 55) * .7
    if name in ('click', 'tick', 'latch'):
        f, k = dict(click=(2300, 190), tick=(3400, 330), latch=(900, 90))[name]
        t = T(.09)
        return (np.sin(2 * np.pi * f * t) * .5 + hp(noise(len(t)), 1500) * .6) * np.exp(-t * k)
    if name == 'pluck': return pluck(72, .8)
    if name == 'powerdown':
        t = T(1.3)
        return np.tanh(2 * np.sin(2 * np.pi * np.cumsum(260 * np.exp(-t * 2.6) + 28) / SR)) * np.exp(-t * 1.6)
    raise SystemExit(f'no sound "{name}": add sfx/{name}.wav, or use whoosh whip riser boom stamp hit click tick latch pluck powerdown')


FX, cache = np.zeros((N, 2)), {}


def fx(name, t, g=.5, rate=1., p=0.):
    if name not in cache:
        f = f'sfx/{name}.wav'
        x, sr = sf.read(f, always_2d=True) if os.path.exists(f) else (synth(name)[:, None], SR)
        if sr != SR: x = resample_poly(x, SR, sr, axis=0)
        x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
        cache[name] = x / max(1e-6, np.abs(x).max())
    x = cache[name]
    if rate != 1:
        i = np.arange(0, len(x) - 1, rate)
        x = np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    if name not in ('riser',): t -= np.abs(x).max(1).argmax() / SR  # the loudest instant lands on the word
    put(FX, t, x * np.array([1 - max(0, p), 1 + min(0, p)]), g)


for i, t in enumerate(json.load(open('build/cuts.json'))[1:] if os.path.exists('build/cuts.json') else []):
    fx("whip", t, .05 if i % 2 else .07, .9 + .25 * R.random())
for c in J.get('cues', []):
    for i in range(c.get('n', 1)):
        fx(c['sfx'], at(c['at']) + c.get('dx', 0) + i * c.get('step', .1), c.get('g', .5), c.get('rate', 1) * 2 ** (i * c.get('rise', 0) / 12), c.get('p', 0))
# the night road: insects, wind, and one motorcycle that comes, passes and stops being there
kill = at('night:end') + .75
t = np.arange(N) / SR
def fade(a, b, x=.05): return np.clip((t - a) / x, 0, 1) * np.clip((b - t) / x, 0, 1)
wind = np.stack([lp(hp(noise(N), 180), 620) for _ in '12'], 1) * (.6 + .4 * np.sin(t * .9))[:, None]
FX += wind * (.05 * fade(0, kill, .8) + .10 * fade(kill + .9, at('before'), .9) + .04 * fade(at('count') - .2, at('luck'), .8))[:, None]
cr = sum(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 27 * t + f) > 0) * np.clip(np.sin(2 * np.pi * r * t + f), 0, 1) for f, r in ((4300, 1.6), (4720, 1.35), (3900, 1.9)))
FX += np.stack([cr, np.roll(cr, 900)], 1) * (.010 * fade(0, kill, .5) + .016 * fade(kill + 1.1, at('before'), .6) + .010 * fade(at('count'), at('luck'), .6))[:, None]
near = np.interp(t, [0, 3.2, 3.4, 5.8, 5.95, kill - 1.4, kill - 1.3, kill - .02, kill], [.05, .22, .62, .62, .55, .60, .25, .95, 0])
rev = np.interp(t, [0, 3.4, 5.9, kill], [58, 66, 72, 78]); ph = 2 * np.pi * np.cumsum(rev) / SR
eng = np.tanh(2.2 * (np.sin(ph) + .6 * np.sin(2 * ph + .4) + .35 * np.sin(3 * ph) + .25 * np.sin(5.02 * ph))) * (.75 + .25 * np.sin(ph / 2)) + .35 * lp(noise(N), 900)
eng = lp(eng, 1500) * near * (t < kill)
FX += np.stack([eng * .9, eng], 1) * .34
sf.write('build/music.wav', M.astype(np.float32), SR, subtype='FLOAT')
sf.write('build/fx.wav', np.tanh(FX * .95).astype(np.float32), SR, subtype='FLOAT')
print(f"music and {len(J.get('cues', []))} cues written, {TOT:.1f} s")
