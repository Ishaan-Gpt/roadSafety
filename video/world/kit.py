"""Small tools for building a world in Blender from numbers: node materials, meshes from numpy, scattering, and air that is part of every surface."""
import math
import numpy as np
import bpy

S = bpy.context.scene


def lin(h):
    if not isinstance(h, str):
        return tuple(h[:3]) + (1.0,)
    v = [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v) + (1.0,)


class Tree:
    """A node tree written like arithmetic. Every method returns an output socket, and a plain number or colour works wherever a socket does."""

    def __init__(s, tree):
        s.t = tree

    def n(s, k, **kw):
        x = s.t.nodes.new(k if k.startswith(('ShaderNode', 'GeometryNode', 'FunctionNode', 'NodeGroup')) else 'ShaderNode' + k)
        for a, v in kw.items():
            setattr(x, a, v)
        return x

    def put(s, node, i, v):
        q = node.inputs[i]
        if hasattr(v, 'is_output'):
            s.t.links.new(v, q)
        elif isinstance(v, (tuple, list, str)):
            if isinstance(v, str):
                v = lin(v)
            n = len(q.default_value)
            q.default_value = (*v, 1.0)[:n] if len(v) < n else v[:n]
        else:
            q.default_value = v if not hasattr(q.default_value, '__len__') else (v,) * len(q.default_value)

    def math(s, op, a, b=0.0, c=None, clamp=False):
        x = s.n('Math', operation=op, use_clamp=clamp)
        s.put(x, 0, a)
        s.put(x, 1, b)
        if c is not None:
            s.put(x, 2, c)
        return x.outputs[0]

    add = lambda s, a, b: s.math('ADD', a, b)
    sub = lambda s, a, b: s.math('SUBTRACT', a, b)
    mul = lambda s, a, b: s.math('MULTIPLY', a, b)
    div = lambda s, a, b: s.math('DIVIDE', a, b)
    pow = lambda s, a, b: s.math('POWER', a, b)
    mx = lambda s, a, b: s.math('MAXIMUM', a, b)
    mn = lambda s, a, b: s.math('MINIMUM', a, b)
    exp = lambda s, a: s.math('EXPONENT', a)

    def ss(s, a, b, x):
        """smoothstep, also with a > b"""
        m = s.n('MapRange', interpolation_type='SMOOTHSTEP')
        s.put(m, 0, x)
        if not hasattr(a, 'is_output') and not hasattr(b, 'is_output') and a > b:
            s.put(m, 1, b), s.put(m, 2, a), s.put(m, 3, 1.0), s.put(m, 4, 0.0)
        else:
            s.put(m, 1, a), s.put(m, 2, b)
        return m.outputs[0]

    def mix(s, f, a, b, mode='MIX'):
        x = s.n('MixRGB', blend_type=mode)
        for i, v in enumerate((f, a, b)):
            s.put(x, i, v)
        return x.outputs[0]

    def vec(s, op, a, b=(0, 0, 0), out=0):
        x = s.n('VectorMath', operation=op)
        s.put(x, 0, a)
        if op == 'SCALE':
            s.put(x, 3, b)
        else:
            s.put(x, 1, b)
        return x.outputs[1 if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else 0]

    def xyz(s, v):
        x = s.n('SeparateXYZ')
        s.put(x, 0, v)
        return x.outputs[0], x.outputs[1], x.outputs[2]

    def join(s, x, y, z):
        o = s.n('CombineXYZ')
        for i, v in enumerate((x, y, z)):
            s.put(o, i, v)
        return o.outputs[0]

    def noise(s, v, sc, det=4, rough=.55, dist=0.0, col=False):
        x = s.n('TexNoise')
        s.put(x, 'Vector', v), s.put(x, 'Scale', sc), s.put(x, 'Detail', det), s.put(x, 'Roughness', rough), s.put(x, 'Distortion', dist)
        return x.outputs[1 if col else 0]

    def voro(s, v, sc, feature='F1', rand=1.0, out=0):
        x = s.n('TexVoronoi', feature=feature)
        s.put(x, 'Vector', v), s.put(x, 'Scale', sc), s.put(x, 'Randomness', rand)
        return x.outputs[out]

    def value(s, name, v=0.0):
        x = s.n('Value')
        x.name = x.label = name
        x.outputs[0].default_value = v
        return x.outputs[0]


# ---- air. One node group sits at the end of every material, so haze is worked out along each camera ray: no steps, no noise, clean edges.
AIR = bpy.data.node_groups.new('air', 'ShaderNodeTree')


def _air():
    AIR.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader')
    AIR.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
    T = Tree(AIR)
    gi, go = T.n('NodeGroupInput'), T.n('NodeGroupOutput')
    lp, cd, geo = T.n('LightPath'), T.n('CameraData'), T.n('NewGeometry')
    d0, h, cz = T.value('density', .01), T.value('height', 6.0), T.value('camz', .6)
    _, _, z = T.xyz(geo.outputs['Position'])
    e = lambda q: T.exp(T.div(T.mul(T.mx(q, -1.0), -1.0), h))
    mean = T.div(T.add(T.add(e(cz), T.mul(e(T.mul(T.add(cz, z), .5)), 4.0)), e(z)), 6.0)
    tau = T.mul(T.mul(cd.outputs['View Distance'], d0), mean)
    fac = T.mul(T.sub(1.0, T.exp(T.mul(tau, -1.0))), lp.outputs['Is Camera Ray'])
    view = T.vec('SCALE', geo.outputs['Incoming'], -1.0)
    col = airlight(T, view)
    em = T.n('Emission')
    T.put(em, 0, col)
    mx = T.n('MixShader')
    T.put(mx, 0, fac), T.put(mx, 1, gi.outputs[0]), T.put(mx, 2, em.outputs[0])
    AIR.links.new(mx.outputs[0], go.inputs[0])


SHARE = []  # every tree that carries the air's colours, so they change together


def airlight(T, view):
    """colour of the air in a direction: a cool side, a warm side towards the sun, and a tight glow around it"""
    sd = T.n('CombineXYZ')
    sd.name = 'sundir'
    c = T.mx(T.vec('DOT_PRODUCT', view, sd.outputs[0]), 0.0)
    a, b = T.n('RGB'), T.n('RGB')
    a.name, b.name = 'cool', 'warm'
    g = T.value('glow', 1.0)
    SHARE.append(T.t)
    k = T.add(T.mul(T.pow(c, 2.0), .45), T.mul(T.pow(c, 9.0), .55))
    base = T.mix(k, a.outputs[0], b.outputs[0])
    return T.mix(1.0, base, T.vec('SCALE', b.outputs[0], T.mul(T.pow(c, 60.0), g)), 'ADD')


_air()


def set_air(density, height, camz, sundir, cool, warm, glow):
    n = AIR.nodes
    n['density'].outputs[0].default_value, n['height'].outputs[0].default_value, n['camz'].outputs[0].default_value = density, height, camz
    for t in SHARE:
        for i in range(3):
            t.nodes['sundir'].inputs[i].default_value = sundir[i]
        t.nodes['cool'].outputs[0].default_value = (*cool[:3], 1)
        t.nodes['warm'].outputs[0].default_value = (*warm[:3], 1)
        t.nodes['glow'].outputs[0].default_value = glow


class Mat(Tree):
    def __init__(s, name, air=True, **pr):
        s.m = bpy.data.materials.new(name)
        try:
            s.m.use_nodes = True
        except Exception:
            pass
        super().__init__(s.m.node_tree)
        s.t.nodes.clear()
        s.out = s.n('OutputMaterial')
        s.air = air
        s.P = s.n('TexCoord').outputs['Object']
        s.W = s.n('NewGeometry').outputs['Position']
        if pr:
            s.surf(**pr)

    def surf(s, color, rough=.8, bump=None, dist=.01, strength=1.0, metal=0.0, spec=.5, trans=None, emit=None, es=0.0, coat=0.0, alpha=None, far=None):
        b = s.n('BsdfPrincipled')
        s.put(b, 'Base Color', color), s.put(b, 'Roughness', rough), s.put(b, 'Metallic', metal), s.put(b, 'Specular IOR Level', spec)
        if coat:
            s.put(b, 'Coat Weight', coat), s.put(b, 'Coat Roughness', .08)
        if emit is not None:
            s.put(b, 'Emission Color', emit), s.put(b, 'Emission Strength', es)
        nrm = None
        if bump is not None:
            u = s.n('Bump')
            s.put(u, 'Height', bump), s.put(u, 'Distance', dist), s.put(u, 'Strength', strength)
            nrm = u.outputs[0]
            s.put(b, 'Normal', nrm)
        o = b.outputs[0]
        if trans is not None:                                     # thin things let the light through: most of the beauty of a leaf
            tr = s.n('BsdfTranslucent')
            s.put(tr, 0, trans[0])
            mx = s.n('MixShader')
            s.put(mx, 0, trans[1]), s.put(mx, 1, o), s.put(mx, 2, tr.outputs[0])
            o = mx.outputs[0]
        if alpha is not None:
            tp = s.n('BsdfTransparent')
            mx = s.n('MixShader')
            s.put(mx, 0, alpha), s.put(mx, 1, tp.outputs[0]), s.put(mx, 2, o)
            o = mx.outputs[0]
        # light that has bounced only needs the colour of a surface, not its every grain: this is most of the speed
        df = s.n('BsdfDiffuse')
        s.put(df, 0, far if far is not None else color)
        q = df.outputs[0]
        if trans is not None and far is not None:
            tr = s.n('BsdfTranslucent')
            s.put(tr, 0, far)
            mx = s.n('MixShader')
            s.put(mx, 0, trans[1]), s.put(mx, 1, q), s.put(mx, 2, tr.outputs[0])
            q = mx.outputs[0]
        if far is not None:
            mx = s.n('MixShader')
            s.put(mx, 0, s.n('LightPath').outputs['Is Camera Ray']), s.put(mx, 1, q), s.put(mx, 2, o)
            o = mx.outputs[0]
        s.end(o)
        return s

    def end(s, shader):
        if s.air:
            g = s.n('Group')
            g.node_tree = AIR
            s.t.links.new(shader, g.inputs[0])
            shader = g.outputs[0]
        s.t.links.new(shader, s.out.inputs[0])


# ---- meshes
def mesh(name, V, F, mat=None, uv=None, smooth=True, link=True, idx=None):
    V, me = np.asarray(V, np.float32), bpy.data.meshes.new(name)
    if len(F) and np.ndim(F[0]) == 0:
        F = [F]
    F = np.asarray(F, np.int32) if not isinstance(F, list) or len({len(f) for f in F}) == 1 else F
    if isinstance(F, list):
        me.from_pydata(V.tolist(), [], F)
    else:
        F = np.asarray(F)
        k = F.shape[1]
        me.vertices.add(len(V)), me.loops.add(F.size), me.polygons.add(len(F))
        me.vertices.foreach_set('co', V.ravel()), me.loops.foreach_set('vertex_index', F.ravel())
        me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
        me.update(calc_edges=True)
    if uv is not None:
        L = me.uv_layers.new(name='uv')
        li = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', li)
        L.data.foreach_set('uv', np.asarray(uv, np.float32)[li].ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    for m in ([mat] if not isinstance(mat, (list, tuple)) else mat):
        if m is not None:
            me.materials.append(m.m if isinstance(m, Mat) else m)
    if idx is not None:
        me.polygons.foreach_set('material_index', np.asarray(idx, np.int32))
    me.validate()
    o = bpy.data.objects.new(name, me)
    if link:
        S.collection.objects.link(o)
    return o


def move(o, V):
    """new places for the same points"""
    o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel())
    o.data.update()


class Parts:
    """many shapes gathered into one mesh, each with its own material number"""

    def __init__(s):
        s.V, s.F, s.M, s.U, s.n = [], [], [], [], 0

    def add(s, V, F, m=0, U=None):
        V, F = np.asarray(V, float), np.asarray(F, int)
        if F.shape[1] == 3:
            F = np.c_[F, F[:, 2]]
        s.V.append(V), s.F.append(F + s.n), s.M.append(np.full(len(F), m)), s.U.append(np.zeros((len(V), 2)) if U is None else np.asarray(U, float))
        s.n += len(V)
        return s

    def box(s, c, d, m=0, R=None):
        q = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * np.asarray(d) / 2
        if R is not None:
            q = q @ np.asarray(R).T
        return s.add(q + np.asarray(c), [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], m)

    def tube(s, P, r, n=8, m=0, cap=True):
        P = np.asarray(P, float)
        r = np.broadcast_to(np.asarray(r, float), len(P))
        V, F = tube(P, r, n)
        s.add(V, F, m)
        if cap:
            for k, q in ((0, P[0]), (len(P) - 1, P[-1])):
                b = s.n - len(V) + 0
                ring = [b + k * n + j for j in range(n)]
                s.V.append(q[None]), s.U.append(np.zeros((1, 2)))
                s.F.append(np.array([[ring[j], ring[(j + 1) % n], s.n, s.n] for j in range(n)])), s.M.append(np.full(n, m))
                s.n += 1
                V = np.r_[V, q[None]]
        return s

    def build(s, name, mats, smooth=True, link=True):
        V, F, M, U = np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.M), np.concatenate(s.U)
        tri = F[:, 2] == F[:, 3]
        me = bpy.data.meshes.new(name)
        ln = np.where(tri, 3, 4)
        st = np.r_[0, np.cumsum(ln)[:-1]].astype(np.int32)
        keep = np.ones(F.shape, bool)
        keep[tri, 3] = False
        lv = F[keep].astype(np.int32)
        me.vertices.add(len(V)), me.loops.add(len(lv)), me.polygons.add(len(F))
        me.vertices.foreach_set('co', V.astype(np.float32).ravel()), me.loops.foreach_set('vertex_index', lv), me.polygons.foreach_set('loop_start', st)
        me.update(calc_edges=True)
        L = me.uv_layers.new(name='uv')
        L.data.foreach_set('uv', U[lv].astype(np.float32).ravel())
        for q in mats:
            me.materials.append(q.m if isinstance(q, Mat) else q)
        me.polygons.foreach_set('material_index', M.astype(np.int32))
        if smooth:
            me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        me.validate()
        o = bpy.data.objects.new(name, me)
        if link:
            S.collection.objects.link(o)
        return o


def tube(P, r, n=8):
    """a round skin along a line of points"""
    P = np.asarray(P, float)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    up = np.array([0, 0, 1.0]) if abs(T[0][2]) < .9 else np.array([1.0, 0, 0])
    A = np.cross(T, up)
    A /= np.linalg.norm(A, axis=1)[:, None] + 1e-9
    B = np.cross(T, A)
    a = np.arange(n) / n * 2 * np.pi
    V = (P[:, None] + (A[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * np.asarray(r)[:, None, None]).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(P) - 1), np.arange(n), indexing='ij')
    q = (j + 1) % n
    return V, np.stack([i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j], -1).reshape(-1, 4)


def grid(x, y, z, name, mat, uv=False):
    X, Y = np.meshgrid(x, y, indexing='ij')
    Z = z(X, Y) if callable(z) else np.full_like(X, z)
    nx, ny = X.shape
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing='ij')
    F = np.stack([i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1], -1).reshape(-1, 4)
    return mesh(name, np.stack([X, Y, Z], -1).reshape(-1, 3), F, mat)


def fbm(x, y, f=1.0, o=5, seed=0, gain=.5):
    """the same smooth noise everywhere, so that things can be set down on the ground it makes"""
    s = np.zeros(np.broadcast(x, y).shape)
    a = 1.0
    for k in range(o):
        X, Y = np.asarray(x) * f + 17.3 * k + seed * 31.7, np.asarray(y) * f - 9.1 * k + seed * 12.9
        i, j = np.floor(X), np.floor(Y)
        u, v = X - i, Y - j
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        h = lambda p, q: (lambda t: t - np.floor(t))(np.sin(p * 127.1 + q * 311.7 + k * 7.7) * 43758.5453)
        s += a * (h(i, j) * (1 - u) * (1 - v) + h(i + 1, j) * u * (1 - v) + h(i, j + 1) * (1 - u) * v + h(i + 1, j + 1) * u * v - .5)
        a *= gain
        f *= 2.03
    return s


# ---- scattering: points that carry their own turn, size and choice of shape
def _gn():
    t = bpy.data.node_groups.new('scatter', 'GeometryNodeTree')
    t.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    t.interface.new_socket('Kinds', in_out='INPUT', socket_type='NodeSocketCollection')
    t.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = lambda k: t.nodes.new(k)
    gi, go, ci, ip = N('NodeGroupInput'), N('NodeGroupOutput'), N('GeometryNodeCollectionInfo'), N('GeometryNodeInstanceOnPoints')
    ci.inputs['Separate Children'].default_value = True
    ci.inputs['Reset Children'].default_value = True
    ip.inputs['Pick Instance'].default_value = True
    att = {}
    for k, y in (('rot', 'FLOAT_VECTOR'), ('scl', 'FLOAT_VECTOR'), ('pick', 'INT')):
        a = N('GeometryNodeInputNamedAttribute')
        a.data_type = y
        a.inputs['Name'].default_value = k
        att[k] = next(o for o in a.outputs if o.enabled and o.name == 'Attribute')
    L = t.links.new
    L(gi.outputs[0], ip.inputs['Points']), L(gi.outputs[1], ci.inputs['Collection']), L(ci.outputs[0], ip.inputs['Instance'])
    L(att['rot'], ip.inputs['Rotation']), L(att['scl'], ip.inputs['Scale']), L(att['pick'], ip.inputs['Instance Index']), L(ip.outputs[0], go.inputs[0])
    return t


GN = _gn()


def kinds(name, obs):
    c = bpy.data.collections.new(name)
    for i, o in enumerate(obs):
        o.name = f'{name}.{i:03d}'
        c.objects.link(o)
    return c


def scatter(name, P, R, Z, K, coll):
    me = bpy.data.meshes.new(name)
    P = np.asarray(P, np.float32)
    me.vertices.add(len(P))
    me.vertices.foreach_set('co', P.ravel())
    for k, y, v in (('rot', 'FLOAT_VECTOR', R), ('scl', 'FLOAT_VECTOR', np.repeat(np.asarray(Z, np.float32)[:, None], 3, 1) if np.ndim(Z) == 1 else Z)):
        me.attributes.new(k, y, 'POINT').data.foreach_set('vector', np.asarray(v, np.float32).ravel())
    me.attributes.new('pick', 'INT', 'POINT').data.foreach_set('value', np.asarray(K, np.int32))
    o = bpy.data.objects.new(name, me)
    S.collection.objects.link(o)
    m = o.modifiers.new('scatter', 'NODES')
    m.node_group = GN
    sock = [i for i in GN.interface.items_tree if i.name == 'Kinds'][0].identifier
    try:
        getattr(m.properties.inputs, sock).value = coll               # Blender 5.2 and later
    except AttributeError:
        m[sock] = coll
    return o


def turn(o, R):
    o.data.attributes['rot'].data.foreach_set('vector', np.asarray(R, np.float32).ravel())
    o.data.update()
