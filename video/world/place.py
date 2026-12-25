"""Kilometre 497.75, NH-2, Bengal: the stone, the earth it stands in, the tar beside it, the fields, trees and sky. Metres; z is up.
We look along +y, roughly east-south-east as the real road runs. The stone is at 0,0,0 with its face towards -y; tar to the right, paddy to the left."""
import math, os
import numpy as np
import bpy
from mathutils import Vector
import kit
from kit import S, Mat, Tree, lin, mesh, grid, fbm, scatter, kinds, Parts, airlight, set_air
import plants
from things import RINGS

BUILD = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build')
RNG = np.random.default_rng
TAR0, TAR1, FIELD = 2.15, 10.7, -3.0                               # the tar's edges, and where the bank meets the paddy
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


def edge(y):
    """the broken edge of the tar"""
    return TAR0 + .16 * fbm(y, 3.1, .35, 3, 4) + .10 * fbm(y, 9.1, 1.9, 4, 5)


def ground(x, y):
    """height of the earth anywhere: shoulder, wheel ruts, bank, field"""
    x, y = np.asarray(x, float), np.asarray(y, float)
    z = .030 * fbm(x, y, .55, 4, 1) + .012 * fbm(x, y, 3.2, 4, 2) + .005 * fbm(x, y, 14, 3, 3)
    z = z - .045 * np.exp(-((x - 1.25 - .15 * np.sin(y * .21)) / .22) ** 2) * (1 + .4 * fbm(x, y, .4, 2, 8))          # where lorries drop a wheel off the tar
    z = z + .055 * np.exp(-((np.hypot(x, y) - .22) / .16) ** 2)                                                      # earth heaped round the stone's foot
    z = z - ss(-1.25, FIELD, x) * .40
    return z


def light(kind, name, **k):
    d = bpy.data.lights.new(name, kind)
    for a, v in k.items():
        setattr(d, a, v)
    o = bpy.data.objects.new(name, d)
    S.collection.objects.link(o)
    return o


class Place:
    def __init__(s, detail=1.0):
        s.d = detail
        s.mats()
        s.stone()
        s.earth()
        s.tar()
        s.green()
        s.sky()
        cam = bpy.data.cameras.new('cam')
        s.cam = bpy.data.objects.new('cam', cam)
        S.collection.objects.link(s.cam)
        S.camera = s.cam
        cam.dof.use_dof = True
        cam.dof.aperture_blades = 7
        cam.clip_end = 6000
        cam.clip_start = .02

    # ---- what things are made of
    def mats(s):
        M = Mat('earth')                                           # laterite: brick red dust over darker soil, with grit
        wet = M.value('wet')
        P = M.W
        big, mid = M.noise(P, .7, 5, .6), M.noise(P, 6, 6, .65)
        fine = M.noise(P, 60, 5, .7)
        c = M.mix(M.ss(.3, .7, big), '#7c4a31', '#a56a47')
        c = M.mix(M.ss(.42, .72, mid), c, '#bd8661')
        c = M.mix(M.mul(M.ss(.52, .70, fine), .55), c, '#5d3a2a')
        c = M.mix(M.mul(M.ss(.66, .72, M.noise(P, 140, 2)), .6), c, '#cfae8b')
        x, y, z = M.xyz(P)
        c = M.mix(M.ss(-1.4, -2.9, x), c, '#5a4a30')
        pt, sc = s.scrape(M, x, y)
        c = M.mix(M.mul(sc, .8), c, M.mix(fine, '#331a10', '#5a3220'))
        c = M.mix(M.mul(pt, .92), c, '#dfddd2')
        damp = M.mul(wet, M.add(.55, M.mul(M.ss(.35, .65, mid), .45)))
        c = M.mix(damp, c, M.mix(1.0, c, (.36, .33, .31), 'MULTIPLY'))
        pud = M.mul(wet, M.ss(.52, .44, M.noise(P, 1.15, 4, .5)))
        rough = M.mix(pud, M.mix(wet, .95, .42), .03)
        h = M.add(M.mul(mid, .5), M.add(M.mul(fine, .35), M.mul(M.noise(P, 210, 2), .12)))
        h = M.sub(M.mul(h, M.sub(1.0, M.mul(pud, .97))), M.mul(sc, .9))
        h = M.add(h, M.mul(M.mul(pud, M.value('ripple')), M.mul(s.rings(M, P), .05)))
        M.surf(M.mix(pud, c, '#2a1d15'), rough, h, .035, .85, spec=M.mix(wet, .15, .5), far=M.mix(wet, '#8d5a3c', '#3a261a'))
        s.mEarth = M

        M = Mat('tar')
        wet = M.value('wet')
        P = M.W
        x, y, z = M.xyz(P)
        st = M.voro(P, 95, out=0)                                    # stones in the binder
        stc = M.xyz(M.voro(P, 95, out=1))[0]
        worn = M.ss(.35, .70, M.add(M.noise(P, .5, 5, .6), M.mul(M.math('PINGPONG', M.sub(x, 2.9), 1.0), -.05)))
        c = M.mix(worn, '#3b3a37', '#5b5953')
        c = M.mix(M.mul(M.ss(.55, .15, st), M.mul(worn, .7)), c, M.mix(stc, '#6b665c', '#a39c8e'))
        # patches laid by road gangs, darker and squarer than anything nature does
        pv = M.join(M.mul(x, .42), M.mul(y, .16), 0.0)
        cell = M.xyz(M.voro(pv, 1.0, feature='F1', rand=.75, out=1))[1]
        pe = M.ss(.62, .64, cell)
        c = M.mix(M.mul(pe, .8), c, M.mix(M.noise(P, 40, 3), '#262523', '#36342f'))
        dist = M.voro(M.add(P, M.vec('SCALE', M.noise(P, 1.7, 4, .6, col=True), .55)) if False else M.vec('ADD', P, M.vec('SCALE', M.noise(P, 1.7, 4, .6, col=True), .7)), .55, feature='DISTANCE_TO_EDGE')
        crack = M.mul(M.ss(.012, .002, dist), M.ss(.45, .6, M.noise(P, .33, 3)))
        c = M.mix(crack, c, '#141311')
        # painted line, scuffed by tyres, and the lane marks
        wob = M.mul(M.sub(M.noise(P, 1.3, 2), .5), .03)
        line = lambda x0, w: M.mul(M.ss(x0 - w / 2 - .006, x0 - w / 2 + .006, M.add(x, wob)), M.ss(x0 + w / 2 + .006, x0 + w / 2 - .006, M.add(x, wob)))
        dash = M.ss(.0, .02, M.sub(M.math('FRACT', M.div(M.add(y, 1.0), 9.0)), .667))
        ln = M.mx(line(2.72, .15), M.mx(line(10.2, .15), M.mul(line(6.45, .14), dash)))
        ln = M.mul(ln, M.ss(.30, .56, M.add(M.noise(P, 7, 7, .75), M.mul(M.ss(.6, .1, st), .10))))
        c = M.mix(M.mul(ln, .92), c, M.mix(M.noise(P, 3, 3), '#b9b6a9', '#dedccf'))
        dust = M.mul(M.ss(3.3, 2.1, M.add(x, M.mul(M.sub(M.noise(P, 2.2, 6, .65), .5), 2.2))), .86)
        dust = M.mx(dust, M.mul(M.ss(9.2, 10.9, M.add(x, M.mul(M.sub(M.noise(P, 1.7, 6, .65), .5), 1.6))), .7))
        c = M.mix(M.mul(dust, M.sub(1.0, M.mul(wet, .6))), c, M.mix(M.noise(P, 30, 4), '#8c5a3e', '#b07a55'))
        pt, sc = s.scrape(M, x, y)
        c = M.mix(M.mul(sc, .85), c, '#b3aca0')
        c = M.mix(M.mul(pt, .95), c, '#eceae0')
        low = M.noise(M.vec('MULTIPLY', P, (1, .38, 1)), .62, 4, .55)
        pud = M.mul(M.ss(.10, .55, wet), M.ss(M.math('MULTIPLY_ADD', wet, .23, .30), M.math('MULTIPLY_ADD', wet, .23, .22), low))
        c = M.mix(wet, c, M.mix(1.0, c, (.42, .42, .43), 'MULTIPLY'))
        h = M.add(M.mul(M.ss(.6, .1, st), .55), M.mul(M.noise(P, 38, 4, .7), .45))
        h = M.sub(M.mul(h, M.sub(1.0, M.mul(pud, .985))), M.mul(crack, 1.2))
        h = M.add(h, M.mul(M.mul(M.add(M.mul(pud, .8), .2), M.value('ripple')), M.mul(s.rings(M, P), .5)))
        M.surf(M.mix(pud, c, '#0d0d0d'), M.mix(pud, M.mix(wet, M.mix(ln, .82, .6), .26), .018), h, .0042, .9, spec=M.mix(wet, .35, .5), far=M.mix(wet, '#4a4844', '#161615'))
        s.mTar = M

        s.mPaddy = plants.leafmat('paddy', '#4f7f22', '#86a83a', '#c9b45e', .45)
        s.mGrass = plants.leafmat('grass', '#5f7d2c', '#93a04a', '#b9a663', .4)
        s.mLeaf = plants.leafmat('leaf', '#2f5a1e', '#5d8232', None, .35, .45)
        s.mWeed = plants.leafmat('weed', '#6d8a5c', '#97a97a', None, .2, .7)
        s.mPalm = plants.leafmat('palm', '#3f5f26', '#75863e', None, .25, .5)
        s.mDead = Mat('dead', color='#8a6c45', rough=.9)
        B = Mat('bark')
        B.surf(B.mix(B.noise(B.P, 9, 5), '#3a322a', '#776a5b'), .95, B.noise(B.P, 22, 5), .03, far='#565049')
        s.mBark = B
        s.mStem = Mat('stem', color='#7c8a58', rough=.8)
        G = Mat('grit')
        k = G.n('ObjectInfo').outputs['Random']
        gw = G.value('wet')
        gc = G.mix(k, '#6f5443', '#b7a492')
        G.surf(G.mix(gw, gc, G.mix(1.0, gc, (.4, .4, .4), 'MULTIPLY')), G.mix(gw, .85, .25), G.noise(G.P, 5, 4), .1, far='#7d6552')
        s.mGrit = G

    def scrape(s, M, x, y):
        """police paint: a ring round each place a rider came down, drawn by hand, and the scratches inside it.
        scr0 to scr2 say how much of each is there. Gives (paint, scratches)"""
        paint = gouge = 0.0
        wob = M.noise(M.W, 5, 3)
        for i, (cx, cy, r) in enumerate(RINGS):
            q = M.value(f'scr{i}')
            dx, dy = M.sub(x, cx), M.sub(y, cy)
            d = M.math('SQRT', M.add(M.mul(dx, dx), M.mul(M.mul(dy, dy), .80)))
            d = M.add(d, M.mul(M.sub(wob, .5), .07))
            th = M.math('FRACT', M.add(M.div(M.math('ARCTAN2', dy, dx), 2 * math.pi), .30 + .22 * i))
            on = M.math('LESS_THAN', M.mul(th, .97), M.mul(q, 1.001))
            ring = M.mul(M.ss(r - .034, r - .022, d), M.ss(r + .034, r + .022, d))
            paint = M.mx(paint, M.mul(ring, on))
            a = (.9, 1.25, .55)[i]
            u, v = M.add(M.mul(dx, math.cos(a)), M.mul(dy, math.sin(a))), M.sub(M.mul(dy, math.cos(a)), M.mul(dx, math.sin(a)))
            ln = M.noise(M.join(M.mul(u, 2.2), M.mul(v, 55.0), i * 7.0), 1, 4, .65)
            inside = M.mul(M.ss(r * .92, r * .55, d), M.ss(.15, .05, M.math('ABSOLUTE', v)))
            gouge = M.mx(gouge, M.mul(M.mul(M.ss(.53, .60, ln), inside), M.ss(.02, .3, q)))
        return M.mul(paint, M.ss(.30, .48, M.noise(M.W, 42, 5, .7))), gouge

    def rings(s, M, P):
        """rain on standing water: rings that open and fade, each cell in its own time"""
        o = 0.0
        tm = M.value('rainclock')
        for sc, sh in ((9.0, 0.0), (13.0, 4.7)):
            q = M.n('TexVoronoi')
            M.put(q, 'Vector', M.vec('ADD', P, (sh, sh, 0))), M.put(q, 'Scale', sc), M.put(q, 'Randomness', .9)
            d, rd = q.outputs[0], M.xyz(q.outputs[1])[0]
            a = M.math('FRACT', M.add(M.mul(tm, 1.7), M.mul(rd, 7.0)))
            w = M.sub(d, M.mul(a, .55))
            o = M.add(o, M.mul(M.mul(M.math('SINE', M.mul(w, 60.0)), M.exp(M.mul(M.mul(w, w), -160.0))), M.sub(1.0, a)))
        return o

    # ---- the one thing that never moves
    def stone(s):
        import bmesh
        W, H, D, ARC = .52, .98, .20, .215
        hw, n = W / 2, 40
        pts = [(-hw * 1.02, -.16), (hw * 1.02, -.16)] + [(hw * math.cos(i / n * math.pi), H - ARC + ARC * math.sin(i / n * math.pi) ** .94 if 0 < i < n else H - ARC) for i in range(n + 1)]
        bm = bmesh.new()
        f = bm.faces.new([bm.verts.new((x, -D / 2, z)) for x, z in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, D, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('stone')
        bm.to_mesh(me), bm.free()
        o = bpy.data.objects.new('stone', me)
        S.collection.objects.link(o)
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = .02, 4, 'ANGLE', math.radians(50)
        q = o.modifiers.new('r', 'REMESH')
        q.mode, q.voxel_size, q.use_smooth_shade = 'VOXEL', .006, True
        dg = bpy.context.evaluated_depsgraph_get()
        ev = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.clear()
        V = np.empty(len(ev.vertices) * 3, np.float32)
        ev.vertices.foreach_get('co', V)
        V = V.reshape(-1, 3).astype(float)
        N = np.empty(len(ev.vertices) * 3, np.float32)
        ev.vertex_normals.foreach_get('vector', N)
        N = N.reshape(-1, 3)
        # years of knocks: a slow swell, small dents, and corners gone
        a = V[:, 0] + V[:, 1] * 1.7
        dsp = .0075 * fbm(a, V[:, 2], 5, 3, 1) + .0022 * fbm(a, V[:, 2], 26, 3, 2)
        for c, rr, dep in (((-.26, -.10, .62), .055, .030), ((.26, -.1, .30), .07, .034), ((.23, -.1, .885), .05, .022), ((-.25, -.1, .06), .09, .03), ((.05, .1, .97), .06, .02)):
            q = np.linalg.norm(V - np.array(c), axis=1) / rr
            dsp -= dep * np.exp(-(q * (1 + .5 * fbm(a, V[:, 2], 30, 2, 5))) ** 2.5)
        V += N * dsp[:, None]
        ev.vertices.foreach_set('co', V.astype(np.float32).ravel())
        o.data = ev
        ev.polygons.foreach_set('use_smooth', np.ones(len(ev.polygons), bool))
        o.rotation_euler = (math.radians(-1.2), math.radians(1.6), math.radians(-13))
        o.location = (0, 0, .015)
        s.st = o
        M = Mat('stone')
        wet, fresh, front, lit, age = M.value('wet'), M.value('fresh'), M.value('front', 9.0), M.value('lit'), M.value('age', 1.0)
        P = M.P
        x, y, z = M.xyz(P)
        face = M.ss(-.55, -.8, M.xyz(M.n('TexCoord').outputs['Normal'])[1])
        uv = M.join(M.add(M.div(x, .6), .5), z, 0.0)
        tx = lambda im: (lambda t: (setattr(t, 'image', im), setattr(t, 'extension', 'CLIP'), M.put(t, 0, uv), t.outputs[0])[-1])(M.n('TexImage'))
        cnt = M.value('n')                                          # each stroke is a picture of how far along it every point lies, so a brush can draw it
        tally = 0.0
        for i in range(5):
            im = bpy.data.images.load(os.path.join(BUILD, f'stone-tally{i + 1}.png'))
            im.colorspace_settings.name = 'Non-Color'
            v = tx(im)
            pos = M.div(M.sub(v, 40 / 255), 215 / 255)
            u = M.mn(M.mx(M.sub(cnt, float(i)), 0.0), 1.0)
            tally = M.mx(tally, M.mul(M.ss(.03, .12, v), M.ss(.0, .04, M.sub(M.mul(u, 1.05), M.mx(pos, .001)))))
        letters = bpy.data.images.load(os.path.join(BUILD, 'stone-letters.png'))
        letters.colorspace_settings.name = 'Non-Color'
        str_ = M.noise(M.vec('MULTIPLY', P, (34, 34, 1.5)), 1, 5, .6)
        band = M.ss(.655, .660, M.add(z, M.mul(M.sub(M.noise(P, 14, 4), .5), .014)))
        lime = M.mix(M.noise(P, 5, 7, .65), '#cfd2c8', '#eceee4')
        lime = M.mix(M.mul(M.ss(.50, .80, str_), M.mul(age, .62)), lime, '#8d9184')
        yel = M.mix(M.noise(P, 6, 7, .6), '#dda30a', '#f3c21a')
        yel = M.mix(M.mul(M.ss(.52, .85, str_), M.mul(age, .5)), yel, '#8f6a12')
        paint = M.mix(band, lime, yel)
        # cement under the paint, and an older coat between the two
        cem = M.mix(M.noise(P, 60, 6, .7), '#6c675d', '#a39c8d')
        ed = M.ss(.515, .57, M.n('NewGeometry').outputs['Pointiness'])
        low = M.ss(.36, .0, z)
        k = M.add(M.noise(P, 15, 9, .64), M.add(M.mul(ed, .11), M.add(M.mul(low, .10), M.mul(M.sub(band, .35), .022))))
        k = M.sub(k, M.mul(M.sub(1.0, age), .16))
        chip, chip2 = M.ss(.655, .667, k), M.ss(.632, .644, k)
        ink = M.mul(face, M.mul(tx(letters), M.ss(.30, .42, M.add(M.noise(P, 38, 6, .7), M.mul(M.sub(1.0, age), .2)))))
        mark = M.mul(face, M.mul(tally, M.ss(.26, .40, M.noise(P, 46, 5, .7))))
        c = M.mix(M.mul(ink, .94), paint, '#1c1b18')
        c = M.mix(M.mul(mark, .96), c, '#1a1916')
        c = M.mix(chip2, c, M.mix(band, '#a9a99b', '#c9c5b2'))
        c = M.mix(chip, c, cem)
        # mud thrown up by wheels and rain, moss where water sits
        spl = M.mx(M.ss(.60, .72, M.add(M.noise(P, 34, 5, .7), M.mul(M.ss(.42, .02, z), .17))), M.ss(.20, .0, M.add(z, M.mul(M.sub(M.noise(P, 11, 6, .7), .5), .30))))
        c = M.mix(M.mul(spl, M.mul(age, .80)), c, M.mix(M.noise(P, 20, 3), '#7a4a32', '#a06a49'))
        c = M.mix(M.mul(M.mul(M.ss(.56, .74, M.noise(P, 8, 7, .7)), M.ss(.45, .05, z)), M.mul(age, .5)), c, '#4c5136')
        # a new coat of lime: wet and grey where the brush has just been, then white
        f = M.mul(fresh, M.ss(.0, .02, M.sub(front, M.add(M.mul(M.sub(1.0, z), 1.0), M.mul(M.sub(M.noise(M.vec('MULTIPLY', P, (3, 3, 40)), 1, 3), .5), .16)))))
        c = M.mix(M.mul(f, M.sub(.97, M.mul(M.mx(M.mul(ink, 1.0), band), .97))), c, M.mix(str_, '#dcdfd6', '#f4f5ee'))
        c = M.mix(M.mul(wet, .8), c, M.mix(1.0, c, (.52, .52, .50), 'MULTIPLY'))
        h = M.sub(M.add(M.mul(M.noise(P, 85, 6, .65), .35), M.mul(str_, .3)), M.add(M.mul(chip, .55), M.mul(chip2, .35)))
        glow = M.mul(band, M.mul(M.sub(1.0, M.mul(ink, .96)), M.sub(1.0, M.mul(chip, .75))))
        body = M.mul(glow, M.add(.55, M.mul(M.ss(.66, .98, z), .55)))
        M.surf(c, M.mix(wet, M.mix(ink, .82, .5), .16), h, .004, .7, spec=M.mix(wet, .3, .5), emit=M.mix(M.ss(.62, 1.0, z), '#ff7a00', '#ff9410'), es=M.mul(M.mul(body, lit), 1.0), far=M.mix(M.ss(.655, .66, z), '#c9cbc0', '#dba714'))
        s.mStone = M
        try:
            M.m.cycles.emission_sampling = 'NONE'
        except Exception as e:
            print('emission sampling', e)
        o.data.materials.clear()
        o.data.materials.append(M.m)
        # what the lamp throws on the ground around it
        s.lamp = light('AREA', 'lamp', shape='DISK', size=.34, color=lin('#ff9226')[:3], energy=0)
        s.lamp.location, s.lamp.rotation_euler = (0, -.30, .92), (math.radians(28), 0, 0)
        s.lamp2 = light('POINT', 'lamp2', shadow_soft_size=.16, color=lin('#ff9226')[:3], energy=0)
        s.lamp2.location = (0, -.02, 1.16)
        for q in (s.lamp, s.lamp2):
            q.visible_camera = False

    # ---- earth, tar, fields
    def earth(s):
        yy = np.r_[np.linspace(-6, -1.2, 70), np.linspace(-1.17, 1.6, 150), np.linspace(1.64, 8, 150), np.geomspace(8.1, 420, 90)]
        xx = np.r_[np.linspace(-14, -3.1, 16), np.linspace(-3.0, -1.2, 50), np.linspace(-1.17, 1.4, 130), np.linspace(1.42, 2.75, 50)]
        s.oEarth = grid(xx, yy, ground, 'earth', s.mEarth)
        r = RNG(5)
        V = []
        import bmesh
        gr = []
        for k in range(6):
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
            for v in bm.verts:
                q = np.array(v.co)
                v.co = Vector(q * np.array([1, .8, .62]) * (1 + .5 * fbm(q[0] * 1.3 + k * 3, q[1] * 1.3 + q[2], 1.2, 2, k)))
            me = bpy.data.meshes.new('grit')
            bm.to_mesh(me), bm.free()
            me.materials.append(s.mGrit.m)
            gr.append(bpy.data.objects.new('grit', me))
        n = int(9000 * s.d)
        y = r.uniform(0, 1, n) ** 1.7 * 16 - 3.4
        x = r.uniform(-2.6, 2.3, n) + .5 * ss(.6, 2.2, r.uniform(-1, 3, n))
        x = np.where(r.random(n) < .4, r.normal(2.0, .28, n), x)
        z = r.lognormal(-5.0, .62, n).clip(.0025, .034)
        keep = (np.hypot(x, y) > .33) & (x < 2.45)
        x, y, z = x[keep], y[keep], z[keep]
        s.oGrit = scatter('grit', np.c_[x, y, ground(x, y) + z * .12], r.uniform(0, 6.28, (len(x), 3)) * [.3, .3, 1], z, r.integers(0, 6, len(x)), kinds('grits', gr))
        # the water in the paddy
        W = Mat('water')
        P = W.W
        W.surf('#231f14', .04, W.noise(P, 5, 3), .01, .25)
        s.oWater = mesh('water', [[-200, -6, -.395], [FIELD + .1, -6, -.395], [FIELD + .1, 420, -.395], [-200, 420, -.395]], [[0, 1, 2, 3]], W)
        s.oWater.hide_render = True
        F = Mat('field')
        P = F.W
        F.surf(F.mix(F.noise(P, 2, 5), '#4a3a24', '#7d6b47'), .95, F.noise(P, 9, 5), .05, far='#5f5038')
        mesh('field', [[-900, -6, -.44], [-2.9, -6, -.44], [-2.9, 1600, -.44], [-900, 1600, -.44]], [[0, 1, 2, 3]], F)

    def tar(s):
        yy = np.r_[np.linspace(-7, 14, 170), np.geomspace(14.3, 900, 80)]
        u = np.r_[0, .004, .02, .06, np.linspace(.12, 1, 26)]
        Y, U = np.meshgrid(yy, u, indexing='ij')
        X = edge(Y) + U * (TAR1 - edge(Y))
        Z = .052 + .10 * np.sin(np.pi * U) ** 1.2 * .5 + .004 * fbm(X, Y, .8, 3, 9) - np.where(U == 0, .13, 0) - np.where(U == .004, .010, 0)
        ny, nx = X.shape
        i, j = np.meshgrid(np.arange(ny - 1), np.arange(nx - 1), indexing='ij')
        F = np.stack([i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j], -1).reshape(-1, 4)
        s.oTar = mesh('tar', np.stack([X, Y, Z], -1).reshape(-1, 3), F, s.mTar)
        # median: painted kerb, earth, oleander and bougainvillea; then the other carriageway
        K = Mat('kerb')
        x, y, z = K.xyz(K.W)
        blk = K.ss(-.02, .02, K.sub(K.math('FRACT', K.div(y, 2.4)), .5))
        kc = K.mix(blk, '#d8d6c8', '#24231f')
        kc = K.mix(K.ss(.45, .72, K.noise(K.W, 5, 7, .7)), kc, '#8f7a63')
        K.surf(kc, .85, K.noise(K.W, 30, 4), .01, far='#7b7a70')
        p = Parts()
        for x0 in (TAR1, 15.2):
            p.box((x0 + .12, 440, .14), (.24, 900, .34), 0)
        p.box((13.0, 440, .12), (4.2, 900, .30), 1)
        p.box((19.4, 440, .0), (8.4, 900, .16), 2)
        p.box((29, 440, -.06), (11, 900, .16), 1)
        p.build('median', [K, s.mEarth, s.mTar], smooth=False)

    def green(s):
        r, d = RNG(21), s.d
        g3 = [s.mGrass]
        tf = [plants.tuft(i, g3, n=40, h=.075 + .03 * i, spread=.05 + .012 * i) for i in range(4)] + [plants.tuft(9, g3, n=60, h=.20, spread=.06, w=.004, lean=(.2, .9)), plants.tuft(10, g3, n=26, h=.30, spread=.03, w=.0045, lean=(.15, .8))]
        n = int(6000 * d)
        y = r.uniform(0, 1, n) ** 1.5 * 26 - 3.2
        x = r.uniform(-3.1, 1.6, n)
        den = ss(-.25, .55, fbm(x, y, .9, 4, 11)) * (.12 + ss(-.35, -1.5, x)) + .55 * np.exp(-((np.hypot(x, y) - .30) / .13) ** 2)
        keep = (r.random(n) < den * 1.25) & (np.hypot(x, y) > .24) & ~((np.abs(x) < .34) & (y < -.05) & (y > -1.5))
        x, y = x[keep], y[keep]
        # a few on purpose: at the foot of the stone, where nobody weeds
        fx, fy = np.array([-.29, -.24, .27, .31, -.33, .12, -.1, .29, -.18, .22]), np.array([-.10, -.17, -.12, .03, .05, .15, .16, .12, -.16, -.17])
        x, y = np.r_[x, fx], np.r_[y, fy]
        k = r.integers(0, 4, len(x))
        k = np.where((x < -1.0) & (r.random(len(x)) < .5), r.integers(4, 6, len(x)), k)
        k[-10:] = [4, 1, 5, 2, 4, 1, 2, 4, 0, 1]
        s.gR = np.c_[r.normal(0, .12, (len(x), 2)), r.uniform(0, 6.28, len(x))]
        s.gP = np.c_[x, y, ground(x, y) - .004]
        z = r.uniform(.6, 1.3, len(x))
        z[-10:] *= .8
        s.oGrass = scatter('grass', s.gP, s.gR, z, k, kinds('tufts', tf))
        # what the wind and the lorries leave: dry leaves and paddy straw
        lt = []
        for i in range(4):
            q, a = Parts(), r.uniform(0, 6.28)
            if i < 2:
                q.add(*plants._bl(plants.leaf_quad(np.array([0, 0, .006]), np.array([1.0, 0, .10]), np.array([0, 0, 1.0]), .062 + .02 * i, .026, .5, .5 - .5 * i)))
            else:
                c = np.linspace(0, 1, 5)
                q.tube(np.c_[c * .16, .012 * np.sin(c * 3 + i), .006 + .010 * np.sin(c * 3.1)], .0013, 5, 0, cap=False)
            lt.append(q.build('litter', [s.mDead], link=False))
        n = int(620 * d)
        y = r.uniform(0, 1, n) ** 1.6 * 13 - 3.0
        x = r.uniform(-2.0, 2.3, n)
        s.oLitter = scatter('litter', np.c_[x, y, ground(x, y) + .003], np.c_[r.normal(0, .18, (n, 2)), r.uniform(0, 6.28, n)], r.uniform(.6, 1.25, n), r.choice([0, 1, 2, 3], n, p=[.22, .18, .30, .30]), kinds('litters', lt))
        # a few blades so near the lens that they are only colour
        nx, ny = np.array([-1.02, -.94, -1.10, .02, .14, -.90, .22, -.04]), np.array([-2.28, -2.12, -2.02, -2.30, -2.18, -2.36, -2.02, -2.08])
        s.oNear = scatter('near', np.c_[nx, ny, ground(nx, ny) - .004], np.c_[np.zeros((8, 2)), r.uniform(0, 6.28, 8)], np.array([1.15, .95, 1.3, .62, .55, .8, .7, .5]), [4, 5, 4, 1, 2, 5, 3, 1], kinds('neartufts', [o.copy() for o in tf]))
        # weeds on the bank
        wd = [plants.weed(i, [s.mWeed, s.mStem], .42 + .1 * i) for i in range(3)]
        wx, wy = np.array([-1.7, -2.3, -1.6, -2.6, -2.0, -2.7, -1.8, -2.5]), np.array([1.7, 3.1, 5.6, 6.2, 9.5, 12.0, 14, 18.0])
        s.oWeed = scatter('weeds', np.c_[wx, wy, ground(wx, wy) - .02], np.c_[np.zeros((8, 2)), r.uniform(0, 6, 8)], r.uniform(.8, 1.25, 8), [0, 1, 2, 0, 1, 2, 0, 1], kinds('weed', wd))
        # paddy in square metres
        pt = [plants.paddy_patch(i, [s.mPaddy], step=.2, blades=int(17 * d) + 5) for i in range(3)]
        X, Y = np.meshgrid(np.arange(-32.4, -2.9, 1.0), np.arange(-3, 70, 1.0), indexing='ij')
        x, y = X.ravel(), Y.ravel()
        bund = (np.abs((y + 3) % 24 - 12) < .5) | (np.abs(x + 16.5) < .6)
        x, y = x[~bund], y[~bund]
        h = 1 + .16 * fbm(x, y, .12, 3, 3)
        s.pdP, s.pdR = np.c_[x, y, np.full(len(x), -.435)], np.c_[np.zeros((len(x), 2)), r.integers(0, 4, len(x)) * np.pi / 2]
        s.pdH = h
        s.oPaddy = scatter('paddy', s.pdP, s.pdR, np.c_[np.ones(len(x)), np.ones(len(x)), h], r.integers(0, 3, len(x)), kinds('patches', pt))
        # beyond that a field is only its colour and its nap
        Mf = Mat('nap')
        ca, cb = Mf.n('RGB'), Mf.n('RGB')
        ca.name, cb.name = 'A', 'B'
        q = Mf.W
        plot = Mf.xyz(Mf.voro(Mf.vec('MULTIPLY', q, (.028, .017, 0)), 1.0, rand=.5, out=1))[0]
        cf = Mf.mix(Mf.mix(.5, plot, Mf.noise(q, .4, 4)), ca.outputs[0], cb.outputs[0])
        Mf.surf(Mf.mix(Mf.ss(.35, .65, Mf.noise(q, 9, 3)), cf, Mf.mix(1.0, cf, (.6, .62, .5), 'MULTIPLY')), .9, far=ca.outputs[0])
        s.mNap = Mf
        p = Parts()
        p.box((-430, 800, -.14), (795, 1600, .36), 0).box((-18, 850, -.14), (30, 1560, .36), 0).box((230, 800, -.35), (400, 1610, .36), 0)
        s.oNap = p.build('nap', [Mf], smooth=False)
        # trees
        bark, tm = [s.mPalm, s.mStem, s.mBark, s.mDead], [s.mLeaf, s.mStem, s.mBark, s.mDead]
        kd = [plants.taal(1, bark, 11.5), plants.taal(2, bark, 9.0), plants.date(3, bark, 5.5), plants.date(4, bark, 7.2), plants.tree(5, tm, 9.5, 1.0, int(40 * d), .20), plants.tree(6, tm, 7.5, 1.15, int(40 * d), .18), plants.tree(8, tm, 11.0, .9, int(40 * d), .20)]
        kd += [plants.taal(1, bark, 11.5, far=True), plants.taal(2, bark, 9.0, far=True), plants.date(3, bark, 5.5, far=True), plants.date(4, bark, 7.2, far=True), plants.tree(5, tm, 9.5, 1.0, 7, .52), plants.tree(6, tm, 7.5, 1.15, 7, .46), plants.tree(8, tm, 11.0, .9, 7, .56)]
        T = []
        add = lambda k, x, y, z=1.0: T.append((k + (7 if math.hypot(x, y) > 75 else 0), x, y, z))
        for k, x, y, z in ((0, -9.5, 17, 1.0), (1, -12.2, 21, 1.0), (0, -7.6, 34, .95), (2, -14.5, 26, 1), (0, -21, 40, 1.1), (3, -11, 47, 1), (1, -9, 60, 1.1), (4, -15.5, 57, 1.1), (0, -28, 62, 1), (5, -6.8, 83, 1.1)):
            add(k, x, y, z)
        for i in range(24):                                        # an avenue on the far side, and what is left of one on ours
            add(4 + int(r.integers(0, 3)), 24.5 + r.uniform(-1.2, 1.5), 8 + i * 9.5 + r.uniform(-2, 2), r.uniform(.8, 1.25))
            if i > 7:
                add(int(r.choice([0, 1, 4, 5, 6])), -6.5 + r.uniform(-1, .6), 22 + i * 13 + r.uniform(-4, 4), r.uniform(.8, 1.15))
        for i in range(150):                                       # the village line at the end of the fields
            a = r.uniform(0, 1)
            add(int(r.choice([0, 1, 2, 3, 4, 5, 6, 4, 5, 6])), -150 - 90 * r.random() + 145 * a ** 1.5 * (r.random() < .5), 90 + 330 * a, r.uniform(.8, 1.3))
        for i in range(60):
            add(int(r.choice([0, 4, 5, 6])), r.uniform(-60, 120), r.uniform(430, 640), r.uniform(1.0, 1.6))
        for i in range(40):
            add(int(r.choice([0, 1, 4, 5, 6])), r.uniform(36, 90), r.uniform(20, 330), r.uniform(.9, 1.4))
        T = np.array(T)
        s.trees = T
        s.oTrees = scatter('trees', np.c_[T[:, 1], T[:, 2], np.where(T[:, 1] < -3, -.46, -.05)], np.c_[np.zeros((len(T), 2)), r.uniform(0, 6.28, len(T))], T[:, 3], T[:, 0].astype(int), kinds('treekinds', kd))
        # bushes on the median
        bu = [plants.tree(20 + i, tm, 2.0, 1.5, int(16 * d), .06) for i in range(2)]
        by = np.arange(3, 230, 2.6)
        s.oBush = scatter('bushes', np.c_[13 + r.normal(0, .25, len(by)), by + r.normal(0, .5, len(by)), np.full(len(by), .1)], np.c_[np.zeros((len(by), 2)), r.uniform(0, 6, len(by))], r.uniform(.7, 1.05, len(by)), r.integers(0, 2, len(by)), kinds('bushkinds', bu))
        # electricity poles along our side
        C = Mat('concrete')
        C.surf(C.mix(C.noise(C.P, 3, 5), '#7f7b72', '#aaa59a'), .9)
        p = Parts()
        py = np.arange(11, 330, 46.0)
        for q in py:
            p.box((-3.9, q, 3.6), (.17, .17, 8.4), 0).box((-3.9, q, 7.35), (1.5, .09, .09), 1)
            for dx in (-.65, 0, .65):
                p.box((-3.9 + dx, q, 7.47), (.06, .06, .16), 1)
        w = np.linspace(0, 1, 9)
        for q in py[:-1]:
            for dx in (-.65, 0, .65):
                p.tube(np.c_[np.full(9, -3.9 + dx), q + 46 * w, 7.5 - 3.2 * w * (1 - w)], .008, 4, 1, cap=False)
        p.build('poles', [C, Mat('iron', color='#2b2926', rough=.6)], smooth=False)

    # ---- the sky, and the air in front of it
    def sky(s):
        w = bpy.data.worlds.new('sky')
        S.world = w
        try:
            w.use_nodes = True
        except Exception:
            pass
        T = s.wT = Tree(w.node_tree)
        w.node_tree.nodes.clear()
        out, bg = T.n('OutputWorld'), T.n('Background')
        d = T.n('TexCoord').outputs['Generated']
        sk = T.n('TexSky')
        sk.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in sk.bl_rna.properties['sky_type'].enum_items else 'NISHITA'
        sk.sun_disc = False
        s.sk = sk
        x, y, z = T.xyz(d)
        day, zen, hor = T.value('day', 1.0), T.n('RGB'), T.n('RGB')
        zen.name, hor.name = 'zen', 'hor'
        grad = T.mix(T.pow(T.sub(1.0, T.mx(z, 0.0)), 4.0), zen.outputs[0], hor.outputs[0])
        base = T.vec('ADD', T.vec('SCALE', sk.outputs[0], day), grad)
        # cloud on a flat ceiling, lit from the sun's side
        cov, cc, cd, drift = T.value('cover', .0), T.n('RGB'), T.n('RGB'), T.value('drift')
        cc.name, cd.name = 'cloudlit', 'clouddark'
        zz = T.mx(z, .03)
        pl = T.join(T.add(T.div(x, zz), drift), T.mul(T.div(y, zz), .55), T.mul(drift, .3))
        a, b = T.noise(pl, .34, 8, .58), T.noise(T.vec('ADD', pl, (.25, .15, 0)), .34, 6, .58)
        k = T.mul(T.ss(T.sub(.78, T.mul(cov, .55)), T.sub(1.0, T.mul(cov, .55)), T.add(a, T.mul(cov, .06))), T.ss(.0, .10, z))
        base = T.mix(T.mul(k, .92), base, T.mix(T.ss(.38, .62, T.add(T.sub(a, b), .5)), cd.outputs[0], cc.outputs[0]))
        # the haze layer has a top, so the sky clears as we look up
        dens, hh = T.value('density', .01), T.value('height', 6.0)
        fac = T.sub(1.0, T.exp(T.mul(T.div(T.mul(dens, hh), T.mx(z, .004)), -1.0)))
        fac = T.mul(fac, T.n('LightPath').outputs['Is Camera Ray'])
        T.put(bg, 0, T.mix(fac, base, airlight(T, d)))
        b2, mx = T.n('Background'), T.n('MixShader')                       # the light it gives does not need its clouds, only their average
        plain = T.vec('ADD', T.vec('SCALE', sk.outputs[0], day), grad)
        T.put(b2, 0, T.mix(T.mul(cov, T.ss(.0, .15, z)), plain, T.mix(.5, cd.outputs[0], cc.outputs[0])))
        T.put(mx, 0, T.n('LightPath').outputs['Is Camera Ray']), T.put(mx, 1, b2.outputs[0]), T.put(mx, 2, bg.outputs[0])
        w.node_tree.links.new(mx.outputs[0], out.inputs[0])
        w.cycles.sampling_method, w.cycles.sample_map_resolution = 'MANUAL', 256
        s.sun = light('SUN', 'sun', energy=3, angle=.02)

    # ---- the hour, the season and the weather, all as numbers
    def set(s, k):
        """k: one row of the plan (see plan.py), every value a plain number or a colour"""
        az, el = math.radians(k['az']), math.radians(max(k['el'], .4))                              # az: degrees to the right of where we look
        sd = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
        s.sun.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler()
        s.sun.data.energy, s.sun.data.color, s.sun.data.angle = k['sun'], k['sunc'][:3], k.get('soft', .02)
        s.sk.sun_elevation, s.sk.sun_rotation = el, az
        for q, v in (('air_density', 1.0), ('aerosol_density', k.get('dust', 2.0)), ('dust_density', k.get('dust', 2.0))):
            if hasattr(s.sk, q):
                try:
                    setattr(s.sk, q, v)
                except Exception:
                    pass
        N = s.wT.t.nodes
        for q in ('day', 'cover', 'drift', 'density', 'height'):
            N[q].outputs[0].default_value = k[q]
        for q in ('zen', 'hor', 'cloudlit', 'clouddark'):
            N[q].outputs[0].default_value = (*k[q][:3], 1)
        set_air(k['density'], k['height'], s.cam.location.z, sd, k['cool'], k['warm'], k['glow'])
        for m in (s.mEarth, s.mTar, s.mStone, s.mGrit):
            m.t.nodes['wet'].outputs[0].default_value = k['wet']
        for m in (s.mEarth, s.mTar):
            q = m.t.nodes
            q['ripple'].outputs[0].default_value, q['rainclock'].outputs[0].default_value = k['rain'], k.get('clock', 0.0)
            for i in range(3):
                q[f'scr{i}'].outputs[0].default_value = k.get('scr', (0, 0, 0))[i] * 1.02
        v = s.mStone.t.nodes
        for q in ('fresh', 'front', 'age', 'n'):
            v[q].outputs[0].default_value = k[q]
        v['lit'].outputs[0].default_value = k['lit'] * k.get('litk', 5.0)
        g = k['lit'] * k.get('litk', 5.0) * k.get('lampk', 1.0)
        s.lamp.data.energy, s.lamp2.data.energy = 1.5 * g, 1.1 * g
        for m, a, b in ((s.mPaddy, 'pa', 'pb'), (s.mGrass, 'ga', 'gb'), (s.mNap, 'pa', 'pb')):
            m.t.nodes['A'].outputs[0].default_value, m.t.nodes['B'].outputs[0].default_value = (*k[a][:3], 1), (*k[b][:3], 1)
        ph = round(k['ph'], 3)
        if getattr(s, 'ph', None) != ph:
            s.ph = ph
            n = len(s.pdH)
            s.oPaddy.data.attributes['scl'].data.foreach_set('vector', np.c_[np.ones(n), np.ones(n), s.pdH * max(ph, .05)].astype(np.float32).ravel())
            s.oPaddy.data.update()
            s.oWater.hide_render = k['flood'] < .5

    def look(s, eye, to, mm=35, f=2.8, focus=None, roll=0.0):
        s.cam.location = eye
        d = Vector(to) - Vector(eye)
        e = d.to_track_quat('-Z', 'Y')
        s.cam.rotation_mode = 'QUATERNION'
        from mathutils import Quaternion
        s.cam.rotation_quaternion = e @ Quaternion((0, 0, 1), roll)
        c = s.cam.data
        c.lens, c.dof.aperture_fstop = mm, f
        c.dof.focus_distance = focus if focus else d.length
