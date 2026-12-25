"""Film the world.  python world/film.py OUT [--w 480] [--spp 8] [--step 2] [--from s] [--to s] [--at 1.0,2.5] [--part i/n] [--no-blur]
Writes OUT/NNNNN.jpg, numbered by film frame (24 a second), and skips what is already there, so a stopped render carries on."""
import sys, os, time, argparse, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
q = argparse.ArgumentParser()
q.add_argument('out'), q.add_argument('--w', type=int, default=480), q.add_argument('--spp', type=int, default=8), q.add_argument('--step', type=int, default=2)
q.add_argument('--from', dest='a', type=float, default=0), q.add_argument('--to', dest='b', type=float, default=999), q.add_argument('--at', default=''), q.add_argument('--part', default='0/1'), q.add_argument('--no-blur', action='store_true')
q.add_argument('--detail', type=float, default=1.0), q.add_argument('--raw', action='store_true'), q.add_argument('--threads', type=int, default=0)
A = q.parse_args()
t0 = time.time()
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import numpy as np
from mathutils import Vector, Quaternion
import kit, place, render, story, actors, things
from develop import develop, rainfall
from PIL import Image
S, BLUR = bpy.context.scene, not A.no_blur
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
B = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build')
P = place.Place(A.detail)
W = actors.Walker
X = {'sari': W('sari', load='pot', seed=1), 'lungi': W('lungi', c='#e4e0d2', c2='#2f5f8a', seed=2, h=1.66, top='#cfd3cd'), 'boy': W('trouser', c='#33383d', top='#b9c6cf', seed=3, h=1.5, bag=True), 'trouser': W('trouser', c='#4a4236', top='#d9d3c4', seed=4, h=1.68),
     'walk': W('lungi', c='#c9c4b4', c2='#7a4a3a', seed=5, h=1.64, top='#8f928c'), 'last': W('kurta', c='#2c2a28', top='#3c4a56', skin='#2c1c14', seed=6, h=1.66, bag=True)}
X['cycle'] = actors.Bike(seed=7)
X['motor'] = actors.Bike(motor=True, seed=8, c='#3a1512', shirt='#7f8a86', cloth='#2c3236', helmet='#17191b')
X['lorry'] = actors.Lorry(os.path.join(B, 'tail.png'))
ALIAS = {'cycle2': 'cycle', 'lorry2': 'lorry'}
SD = actors.sandals()
LEFT = things.left()
BR = actors.Brush()
from place import light
RED = light('POINT', 'taillamp', energy=0, color=(1, .06, .02), shadow_soft_size=.04)
HEAD = light('SPOT', 'headlamp', energy=0, color=(1, .80, .52), shadow_soft_size=.06, spot_size=math.radians(100), spot_blend=1.0)
SWEEP = [light('SPOT', f'sweep{i}', energy=0, color=(1, .86, .62), shadow_soft_size=.09, spot_size=math.radians(58), spot_blend=.8) for i in range(2)]
HR, HH = actors.Halo('#ff2a10'), actors.Halo('#ffd9a0')
CAP = actors.Halo('#ff9820')
ROAD = [(1.1, y) for y in (95, 180, 330, 560, 880)] + [(16.5, y) for y in (130, 430)]
RH = [actors.Halo('#ff8f1e') for _ in ROAD]
FAR = [(-.10, 10.0), (.15, 22.0), (-.05, 38.0), (.2, 64.0), (.0, 108.0), (.1, 185.0), (.1, 330.0)]   # the same stone again and again down the road, for the one shot where every light is on
FS = []
BLANK = P.mStone.m.copy()                                          # they carry no number: only this stone is 497.75
_no = bpy.data.images.new('nothing', 4, 4)
_no.pixels = [0, 0, 0, 1] * 16
for q in BLANK.node_tree.nodes:
    if q.type == 'TEX_IMAGE' and 'letters' in q.image.name:
        q.image = _no
for i, (x, y) in enumerate(FAR):
    o = P.st.copy()
    o.data = P.st.data.copy()
    o.data.materials[0] = BLANK
    S.collection.objects.link(o)
    o.location = (x, y, float(place.ground(x, y)))
    o.rotation_euler.z += .06 * (i % 3 - 1)
    o.hide_render = True
    l = light('POINT', f'far{i}', shadow_soft_size=.2, color=kit.lin('#ff9226')[:3], energy=0)
    l.location = (x, y - .28, 1.05)
    FS.append((o, l, actors.Halo('#ff9820')))
objs = lambda o: [o.o] if hasattr(o, 'o') else [o.root] + list(o.root.children_recursive)
TREE = {k: objs(v) for k, v in X.items()}
G = lambda x, y: float(place.ground(x, y)) if x < 2.3 else .085


def show(k, on):
    for o in TREE[k]:
        if o.hide_render == on:
            o.hide_render = not on


def key(o, path, f):
    if BLUR:
        o.keyframe_insert(path, frame=f)


def rigid(o, f, loc, turn):
    o.location, o.rotation_euler = loc, (0, 0, turn)
    key(o, 'location', f), key(o, 'rotation_euler', f)


def pose(k, c, f, cl):
    """put one of the cast where it is at scene frame f (0 before, 1 now, 2 after)"""
    x = X[k]
    if isinstance(x, W):
        rigid(x.o, f, (c['x'], c['y'], G(c['x'], c['y'])), c['turn'])
        return
    rigid(x.root, f, (c['x'], c['y'], G(c['x'], c['y'])), c['turn'])
    if isinstance(x, actors.Bike):
        a = x.pose(c['d'])
        for w in x.w:
            key(w, 'rotation_euler', f)
        if not x.motor:
            key(x.crank, 'rotation_euler', f)
            if f == 1:
                kit.move(x.rider, np.concatenate(x.man(a).V))
    else:
        x.pose(c['d'])
        for w in x.w:
            key(w, 'rotation_euler', f)


def shape(k, c, c2):
    """walking bodies bend, so they carry two shapes across the open shutter"""
    x, st = X[k], dict(still=c.get('still', 0.0), nod=c.get('nod', 0.0))
    V = x.shape(c['d'], **st)
    o = x.o
    if not BLUR:
        return kit.move(o, V)
    if o.data.shape_keys is None:
        o.shape_key_add(name='now'), o.shape_key_add(name='next')
        q = o.data.shape_keys.key_blocks['next']
        q.slider_min, q.slider_max = -1, 1
        for f, v in ((0, -1), (1, 0), (2, 1)):
            q.value = v
            q.keyframe_insert('value', frame=f)
    kb = o.data.shape_keys.key_blocks
    kb['now'].data.foreach_set('co', V.astype(np.float32).ravel())
    kb['next'].data.foreach_set('co', x.shape(c2['d'], still=c2.get('still', 0.0), nod=c2.get('nod', 0.0)).astype(np.float32).ravel())
    o.data.vertices.foreach_set('co', V.astype(np.float32).ravel())
    o.data.update_tag(), o.data.update()


def setup(t):
    dt = 1 / 24
    k = story.row(t)
    C = [story.cast(t - dt), story.cast(t), story.cast(t + dt)]
    seen = set()
    for n in C[1]:
        if n in ('sandals', 'brush') or n.startswith('sweep'):
            continue
        r = ALIAS.get(n, n)
        c = C[1][n]
        if c is None:
            continue
        seen.add(r)
        for f in (0, 2, 1):
            pose(r, C[f][n] or c, f, None)
        if isinstance(X[r], W):
            shape(r, c, C[2][n] or c)
    for r in X:
        show(r, r in seen)
    for o in SD:
        o.hide_render = not C[1]['sandals']
        o.location.z = G(o.location.x, o.location.y) + .004
    for f in (0, 2, 1):                                             # the camera
        e, to, mm, fs, foc = story.cam(t + (f - 1) * dt)
        P.look(e, to, mm, fs, foc)
        key(P.cam, 'location', f), key(P.cam, 'rotation_quaternion', f)
    P.set(k)
    for q in ('wet', 'fresh', 'front', 'lit', 'age', 'n'):
        BLANK.node_tree.nodes[q].outputs[0].default_value = P.mStone.t.nodes[q].outputs[0].default_value
    for o, v in zip(LEFT, k['scr']):
        o.hide_render = v < .30
    b = C[1]['brush']
    BR.o.hide_render = b is None
    if b:
        for f in (0, 2, 1):
            u = (C[f]['brush'] or b)['u']
            e, to, *_ = story.cam(t + (f - 1) * dt)
            F = (Vector(to) - Vector(e)).normalized()
            Rr = F.cross(Vector((0, 0, 1))).normalized()
            U = Rr.cross(F)
            d = .27 - .11 * math.sin(math.pi * min(1, max(0, u)))
            sx, sy = -.26 + .62 * u + .05 * math.sin(u * 14), .20 - .34 * u - .05 * math.cos(u * 14)
            BR.o.location = Vector(e) + F * d + Rr * sx * d * 1.9 + U * sy * d * 1.7
            BR.o.rotation_euler = (.35, -.5 + .3 * math.sin(u * 14), .2)
            key(BR.o, 'location', f), key(BR.o, 'rotation_euler', f)
    m = C[1]['motor']
    on = m['on'] if m else 0.0
    RED.data.energy, HEAD.data.energy = 1.6 * on, 420 * on
    if m:
        y = m['y']
        RED.location, HEAD.location = (m['x'], y - .92, .93), (m['x'], y + .62, .98)
        HEAD.rotation_euler = (math.radians(84), 0, math.radians(14))
        HR.put((m['x'], y - .96, .92), .15 + .030 * abs(y), .55 * on, P.cam)
    else:
        HR.put((0, 0, -5), .1, 0, P.cam)
    s = 0.0
    for i, l in enumerate(SWEEP):
        c = C[1][f'sweep{i}']
        l.data.energy = 5200 * c['on'] if c else 0
        if c:
            l.location, l.rotation_euler = (c['x'], c['y'], 1.05), (math.radians(87.5), 0, math.radians(7) + c['turn'])
            HH.put((c['x'], c['y'], 1.05), 7.5 if i == 0 else 4.5, (1.5 if i == 0 else .55) * c['on'], P.cam)
            s = 1
    if not s:
        HH.put((0, 0, -5), .1, 0, P.cam)
    q = k['lit'] * k['halo']
    CAP.put((0, -.04, .84), 1.7, .16 * q, P.cam)
    p = story.part(t)
    for i, (h, (x, y)) in enumerate(zip(RH, ROAD)):
        a = {0: story.ss(story.RISE + .5 + .22 * i, story.RISE + .8 + .22 * i, t), 3: 1 - story.ss(story.DOWN + 1.6, story.DOWN + 2.6, t)}.get(p, 0.0)
        h.put((x, y, 1.2), 9 + .035 * y, .8 * a, P.cam, .9)
    for i, (o, l, h) in enumerate(FS):
        o.hide_render = p != 2
        a = story.ss(story.ROAD0 + .35 + .42 * i, story.ROAD0 + .75 + .42 * i, t) if p == 2 else 0.0
        l.data.energy = 9.0 * a
        h.put((o.location.x, o.location.y - .05, .88), 1.5 + .040 * o.location.y, .5 * a, P.cam, .8)
    return k


render.quality(A.w, A.spp, A.threads, BLUR)
S.frame_set(1)
os.makedirs(A.out, exist_ok=True)
if A.at:
    fr = [round(float(v) * 24) for v in A.at.split(',')]
else:
    fr = [f for a, b in story.SPANS for f in range(math.ceil(a * 24), int(b * 24) + 1) if f % A.step == 0 and A.a <= f / 24 <= A.b]
i, n = map(int, A.part.split('/'))
fr = fr[i::n]
print('built', round(time.time() - t0, 1), 's;', len(fr), 'frames', flush=True)
tmp = os.path.join(A.out, f'_{os.getpid()}.exr')
T = []
for f in fr:
    out = os.path.join(A.out, f'{f:05d}.jpg')
    if os.path.exists(out) and not A.at:
        continue
    t = time.time()
    k = setup(f / 24)
    S.frame_set(1)
    bpy.context.view_layer.update()
    s = render.shoot(tmp)
    a = render.read(tmp)
    if A.raw:
        np.save(out[:-4] + '.npy', a.astype(np.float16))
    if k['rain'] > .02:
        a = rainfall(a, f, k['rain'])
    Image.fromarray((develop(a, k['ev'], sat=k['sat'], tint=k['tint']) * 255 + .5).astype('uint8')).save(out, quality=94, subsampling=0)
    T.append(time.time() - t)
    print(f'{f:05d} {f / 24:6.2f}s  render {s:5.1f}  all {T[-1]:5.1f}  mean {np.mean(T):5.1f}  left {np.mean(T[-20:]) * (len(fr) - fr.index(f) - 1) / 60:5.1f} min', flush=True)
if os.path.exists(tmp):
    os.remove(tmp)
