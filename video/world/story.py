"""What happens in front of the stone, second by second. Everything is a function of the film's time t, so any frame can be made alone and in any order."""
import math
import numpy as np
from clock import at, TL
import plan
from plan import DAWN, APRIL, STORM, RAIN, MARCH, MAY, NEW, DAY, DUSK, EVE, WET, ALONG, LAST, R, L, rows, track
from things import RINGS

END = TL['total']
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(min(1.0, max(0.0, (x - a) / (b - a))))
# ---- the moments, all hung on the voice
RIDE = at('open', 'three')                                          # 5.96
SCR = (RIDE + .15, at('open', 'down') + .15, at('open', 'six') - .05)
S1 = at('open', 'six') + .95                                        # the first stroke, 19 April 2015
NIGHT = at('rule', 'it') - .25                                      # 12.45 monsoon
S2 = at('rule', 'black') + .12                                      # 13.98
MIST = at('rule', 'and') + .05                                      # 14.95
S3, S4 = at('rule', 'time') + .12, at('rule', 'had') + .12          # 15.53, 16.15
S5 = at('rule', 'five', 2) + .22                                    # 16.71
HOT = S5 + .15
PAINT = at('hook', 'give') - .35                                    # 20.24 the brush comes
CLEAN = at('hook', 'to') + .15                                      # 21.97 the stone is new
LIT = at('hook', 'comes') + .12                                     # 26.75
RISE = at('hook', 'four') + 1.05                                    # 28.28
MAP = at('dossier', 'open') - .12                                   # 30.47 the app has taken over
WET0, WET1 = at('lights', 'by') - .30, at('lights', 'test') + .55   # out of the app into a wet July night, and back
ROAD0, ROAD1 = at('after', 'back') - .15, at('after', 'would') + .10    # out again: the same stretch at dusk with every light on
DOWN = at('close', 'no') - 1.15                                     # through the cloud for the last time
HOME = at('close', 'mended') + .75
STOP = at('close', 'stop') + .10
LOOK = at('close', 'look')
SPANS = ((0.0, MAP + .15), (WET0 - .25, WET1 + .30), (ROAD0 - .25, ROAD1 + .30), (DOWN - .2, END))

ROWS1 = [(0, DAWN), (3.6, R(DAWN, el=12)), (S1 - .75, APRIL), (NIGHT - 1.55, APRIL), (NIGHT - .75, STORM), (NIGHT, RAIN), (S2 + .25, RAIN), (MIST - .05, MARCH), (S4 + .08, MARCH), (HOT, MAY), (PAINT + .5, MAY), (PAINT + 1.15, NEW), (CLEAN + .35, NEW),
         ((CLEAN + LIT) / 2 + .1, DAY), (LIT - .75, DUSK), (LIT - .1, EVE), (RISE, EVE), (MAP, R(EVE, density=.010, height=6, ev=2.5))]
ROWS2 = [(WET0, WET)]
ROWS3 = [(ROAD0, ALONG), (ROAD1, R(ALONG, el=1.0))]
ROWS4 = [(DOWN - .2, R(LAST, density=.010, height=6)), (HOME, LAST), (END, R(LAST, el=.9, ev=LAST['ev'] + .1))]

# eye, point looked at, lens, aperture, distance in focus
CAM1 = [(0, (-.70, -2.95, .46), (.44, 0, .58), 33, 1.2, 2.95), (3.4, (-.61, -2.80, .48), (.45, 0, .56), 33, 1.5, 2.80), (SCR[0] - 1.05, (-.55, -2.72, .50), (.46, 0, .54), 34, 2.4, 2.70), (SCR[0] + .30, (-.36, -3.45, 1.50), (1.30, 0, .48), 31, 5.6, 4.3), (S1 - .62, (-.24, -3.10, 1.52), (1.42, .06, .30), 32, 5.6, 3.7),
        (S1 + .22, (-.06, -1.62, .56), (.27, 0, .47), 37, 3.2, 1.55), (NIGHT - 1.3, (-.08, -1.56, .55), (.27, 0, .47), 37, 3.2, 1.50), (NIGHT + .15, (-.52, -2.35, .58), (.62, 0, .60), 33, 2.4, 2.35), (S2, (-.44, -2.2, .56), (.56, 0, .58), 33, 2.4, 2.20),
        (MIST, (-.34, -2.06, .52), (.42, 0, .44), 33, 2.4, 2.05), (S4 + .1, (-.30, -2.0, .53), (.40, 0, .42), 33, 2.8, 2.0), (HOT + .3, (-.34, -2.16, .62), (.36, 0, .33), 33, 3.4, 2.05), (PAINT, (-.50, -2.55, .66), (.38, 0, .38), 33, 3.4, 2.5),
        (CLEAN, (-.60, -2.72, .56), (.42, 0, .58), 33, 2.4, 2.72), (LIT, (-.44, -2.36, .50), (.42, 0, .62), 33, 2.2, 2.35), (RISE, (-.42, -2.42, .52), (.42, 0, .64), 33, 2.4, 2.4),
        (RISE + .8, (-1.1, -4.6, 3.0), (1.6, 7, 1.0), 28, 16, 8), (RISE + 1.6, (-1.4, -6.0, 13), (4.0, 40, 1.0), 25, 22, 40), (MAP, (1.0, -4, 48), (7.0, 74, 0), 25, 22, 80), (MAP + .3, (1.4, -3, 56), (7.0, 74, 0), 25, 22, 90)]
CAM2 = [(WET0 - .3, (-.62, -2.75, .60), (.62, 0, .60), 33, 2.4, 2.75), (WET1 + .3, (-.46, -2.28, .55), (.56, 0, .60), 33, 2.4, 2.30)]
CAM3 = [(ROAD0 - .3, (1.55, -5.4, 1.35), (1.35, 12, 1.15), 30, 5.6, 7.0), (ROAD1 + .3, (1.35, -4.2, 1.75), (1.35, 13, 1.25), 30, 5.6, 7.0)]
CAM4 = [(DOWN - .4, (1.0, -4, 52), (7.0, 74, 0), 25, 22, 80), (DOWN + .9, (-1.4, -6.4, 12), (3.0, 34, .6), 25, 22, 30), (DOWN + 1.9, (-1.15, -4.4, 2.4), (.9, 4.0, .7), 28, 11, 6), (HOME, (-.92, -3.05, .44), (.52, 0, .76), 33, 2.8, 3.05),
        (STOP - .5, (-.78, -2.90, .43), (.50, 0, .76), 33, 3.6, 3.1), (END, (-.72, -2.82, .42), (.49, 0, .76), 33, 3.6, 3.1)]
PART = [(ROWS1, CAM1), (ROWS2, CAM2), (ROWS3, CAM3), (ROWS4, CAM4)]


def part(t):
    """which of the four stretches of the world this second belongs to"""
    return next((i for i, (a, b) in enumerate(SPANS) if t <= b + .15), 3)


def number(t):
    """strokes on the stone, the one being drawn part of the way"""
    if t > PAINT + .8:
        return 0.0
    return sum(ss(s, s + .30, t) for s in (S1, S2, S3, S4, S5))


def row(t):
    p = part(t)
    k = rows(PART[p][0], t)
    k['n'] = number(t)
    k['clock'] = t
    k['drift'] = track([(0, 0.0), (NIGHT - 1.4, .12), (NIGHT, 1.6), (MIST, 2.3), (HOT, 2.9), (CLEAN, 3.0), (LIT - .6, 4.6), (RISE + 3, 4.7)], t) if p == 0 else 4.7 + (t - 100) * .01
    k['fresh'], k['front'] = 1.0, 9.0
    k['scr'] = (0, 0, 0)
    if p:
        k['lit'] = 1.0                                               # by July it does not flash any more
        return k
    if t < PAINT + .5:
        fade = 1.0 if t < NIGHT - .5 else 0.0                       # the storm takes the paint away
        k['scr'] = tuple(ss(s, s + .42, t) * fade for s in SCR)
    else:
        a, b = CLEAN + .4, LIT - .5
        k['scr'] = tuple(ss(s, s + .3, t) for s in (a + (b - a) * .28, a + (b - a) * .34, b - .25))
        k['front'] = ss(PAINT + .25, PAINT + 1.25, t) * 1.5 - .1
    k['lit'] = pulse(t - LIT)
    if t < PAINT + .24:
        k['fresh'], k['front'], k['age'] = 0.0, 9.0, 1.0
    return k


def pulse(u):
    """flashing: on, and out, and on again, a second and a half a time, with the short fade a real lamp has"""
    if u <= 0:
        return 0.0
    v = (u % 1.5) / 1.5
    return ss(0, .07, v) * (1 - .96 * ss(.56, .74, v))


def cam(t):
    K = PART[part(t)][1]
    g = lambda i: track([(k[0], k[i]) for k in K], t, ease=False)
    e, o = g(1), g(2)
    j = .004 if t < RISE or WET0 - 1 < t < ROAD1 + 1 or t > HOME else 0.0                        # a hand, not a machine
    n = lambda a, b: j * (math.sin(t * a) + .6 * math.sin(t * b + 1.7))
    return (e[0] + n(1.1, 2.3), e[1], e[2] + n(.9, 2.9)), (o[0] + n(1.3, 1.9) * .6, o[1], o[2] + n(1.0, 2.2) * .6), g(3), g(4), g(5)


# ---- who passes. Each: when they are beside the stone, how far to the side, how fast, which way
def line(t, t0, v, y0=0.0):
    return y0 + (t - t0) * v


def cast(t):
    """{name: None if away, else dict(x, y, turn, ...)}"""
    o = {}
    A = lambda k, there, **v: o.__setitem__(k, v if there else None)
    if part(t) in (1, 2):                                            # a wet night, and the road at dusk: nobody there
        return {k: None for k in ('sari', 'motor', 'sweep0', 'sweep1', 'brush')} | {'sandals': False}
    # dawn: three who never look
    x = line(t, 1.95, 1.15, -.66)                                   # so near the lens that she is only red cloth going by
    A('sari', t < 5, x=x, y=-2.02 + .10 * (x + .66), d=x, turn=-math.pi / 2)
    y = line(t, 2.1, 3.6, -.6)
    A('cycle', t < SCR[0], x=1.72 + .02 * (y + 3), y=y, d=y, turn=.0)
    y = line(t, 0, -1.1, 21)
    A('boy', t < SCR[0], x=-.55, y=y, d=-y, turn=math.pi)
    # the lorry that takes the first morning away with it
    t0 = SCR[0] - .42
    y = line(t, t0, 15.0, -2.0)
    A('lorry', abs(y) < 120, x=4.05, y=y, d=y, turn=0.0)
    # the monsoon: one tail lamp, going away, and then not
    y = line(t, NIGHT + .30, 5.4, -.9)
    A('motor', NIGHT - .5 < t < S2 - .04, x=2.85 + .05 * math.sin(y * .5), y=y, d=y, turn=-.02 * math.sin(y * .5), on=1 - ss(S2 - .22, S2 - .06, t))
    # March, two nights: lamps come up the road behind us, and pass
    A('sweep0', NIGHT + 1.7 < t < S3 + .02, x=3.1, y=8.5 + 30 * (1 - ss(MIST - .45, S3 - .02, t)), on=ss(MIST - .55, S3 - .22, t) * (1 - ss(S3 - .09, S3 - .01, t)), turn=math.pi)
    y = line(t, S4 - .20, 24.0, -3)
    A('sweep1', S4 - .50 < t < S4 + .30, x=4.2, y=y - 6, on=1.0, turn=0.0)
    A('walk', MIST - .28 < t < S3 - .04, x=2.32, y=line(t, MIST, 1.15, 4.3), d=t * 1.15, turn=0.0)
    o['sandals'] = S4 - .10 < t < PAINT + .45
    # May: the road goes on as it always has
    y = line(t, HOT + .75, 16.0, -2)
    A('lorry2', HOT < t < PAINT + .4, x=4.3, y=y, d=y, turn=0.0)
    # the brush, and the day that is six weeks long
    u = (t - PAINT) / (CLEAN - PAINT)
    o['brush'] = dict(u=u) if -.05 < u < .92 else None
    y = line(t, (CLEAN + LIT) / 2, 2.6, 0)
    A('cycle2', CLEAN < t < LIT, x=.98, y=y, d=y, turn=0.0)
    # home: somebody walks up the shoulder as everybody has, and stops
    if t > 60:
        v = 1.05
        s = track([(HOME, -v * (STOP - HOME)), (STOP - .55, -v * .55), (STOP, 0.0), (END, 0.0)], t, ease=False)
        A('last', t > HOME - .8, x=-.70 + .035 * s, y=1.55 - s, d=s, turn=math.pi + .52 * ss(STOP - .25, LOOK - .2, t), still=ss(STOP - .35, STOP + .10, t), nod=.12 + .42 * ss(STOP + .25, LOOK + .45, t))
    return o


# ---- the one quiet number
import datetime as D
_d = lambda y, m, d: D.date(y, m, d).toordinal()
DATES = [(0.0, _d(2015, 3, 2)), (SCR[0] - .1, _d(2015, 3, 6)), (SCR[0], _d(2015, 3, 7)), (SCR[1] - .1, _d(2015, 3, 7)), (SCR[1], _d(2015, 3, 8)), (SCR[2] - .45, _d(2015, 3, 8)), (SCR[2], _d(2015, 4, 19)), (NIGHT - 1.7, _d(2015, 4, 19)), (NIGHT + .1, _d(2015, 7, 19)), (S2 + .25, _d(2015, 7, 19)),
         (MIST - .1, _d(2016, 3, 13)), (S3 + .32, _d(2016, 3, 13)), (S3 + .36, _d(2016, 3, 14)), (S4 + .15, _d(2016, 3, 14)), (S5, _d(2016, 5, 25)), (PAINT + .4, _d(2016, 5, 25)), (CLEAN + .1, _d(2015, 3, 1)), (LIT - .1, _d(2015, 4, 19)), (MAP, _d(2015, 4, 19))]


def date(t):
    q = np.interp(t, [a for a, _ in DATES], [b for _, b in DATES])
    return D.date.fromordinal(int(q + 1e-6)).isoformat()


if __name__ == '__main__':                                          # hand the moments to the browser engine
    import json, os
    f = lambda n: [[round(i / 24, 4), date(i / 24)] for i in range(n)]
    out, last = [], None
    for a, d in f(int((MAP + 1) * 24)):
        if d != last:
            out.append([a, d]); last = d
    names = {k: v for k, v in globals().items() if k.isupper() and isinstance(v, (int, float))}
    names['SCR'] = SCR
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'story.js')
    open(p, 'w').write('// written by world/story.py\nexport const M = ' + json.dumps({k: (round(v, 3) if isinstance(v, float) else v) for k, v in names.items()}) + ';\nexport const DATES = ' + json.dumps(out) + ';\n')
    print({k: v for k, v in names.items()})
