"""Shared Blender helpers. Everything is authored in game coordinates (x right, y up, z towards the viewer; 1 unit = 10 cm)."""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(HERE, '..', '.cache', 'ph')
P = lambda x, y, z: Vector((x, -z, y))
MATS, STATICS, MOVERS, PROPS = {}, [], {}, []
GROUP = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    return s

def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i

def mat(name, color=(.8, .8, .8), rough=.5, metal=0, tex=None, size=10, tint=None, emit=None, power=0, alpha=1, coat=0, transmission=0, normal=1.0, rough_mul=None, flat=False):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = power
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if transmission: b.inputs['Transmission Weight'].default_value = transmission
    m['size'] = size
    if tex:
        uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        def t(kind, data):
            p = f'{PH}/tex/{tex}/{kind}.jpg'
            if not os.path.exists(p): return None
            x = n.new('ShaderNodeTexImage'); x.image = img(p, data); l.new(uv.outputs[0], x.inputs[0]); return x
        d, r, nm = (None if flat else t('diffuse', False)), t('rough', True), t('nor_gl', True)
        if d:
            if tint:
                mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
                l.new(d.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); l.new(mx.outputs[2], b.inputs['Base Color'])
            else: l.new(d.outputs[0], b.inputs['Base Color'])
        if r and rough_mul is None and not flat: l.new(r.outputs[0], b.inputs['Roughness'])
        if nm and normal:
            nn = n.new('ShaderNodeNormalMap'); nn.uv_map = 'UVMap'; nn.inputs[0].default_value = normal; l.new(nm.outputs[0], nn.inputs[1]); l.new(nn.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m

def boxuv(o, size=10, rot=False):
    """World-scale box projection, so every texture has a believable real size."""
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    uv = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap'); mw = o.matrix_world
    nm = mw.to_3x3()
    for f in bm.faces:
        n = nm @ f.normal; a = [abs(c) for c in n]; k = a.index(max(a))
        for lp in f.loops:
            c = mw @ lp.vert.co
            u, v = ((c.y, c.z), (c.x, c.z), (c.x, c.y))[k]
            if rot: u, v = v, u
            lp[uv].uv = (u / size, v / size)
    bm.to_mesh(me); bm.free()

def finish(o, m, group, bevel=0, seg=3, smooth=False, rot=False):
    bpy.context.collection.objects.link(o) if o.name not in bpy.context.collection.objects else None
    if m: o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'; md.harden_normals = True
        apply(o); 
    if smooth or bevel:
        for f in o.data.polygons: f.use_smooth = True
        if smooth:
            select(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)); 
    bpy.context.view_layer.update()
    boxuv(o, m['size'] if m and 'size' in m else 10, rot)
    GROUP.setdefault(group, []).append(o); o['group'] = group
    return o

def select(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]

def apply(o):
    select(o)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)

def _mesh(name, fn, loc=(0, 0, 0), rot=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); fn(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = P(*loc)
    if rot: o.rotation_euler = rot
    bpy.context.collection.objects.link(o); return o

def box(name, x0, x1, y0, y1, z0, z1, m, group='room', bevel=0.03, col=True, tag=None, friction=None, rot=False):
    c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); h = ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
    def f(bm):
        bmesh.ops.create_cube(bm, size=2)
        for v in bm.verts: v.co = Vector((v.co.x * h[0], v.co.y * h[2], v.co.z * h[1]))
    o = finish(_mesh(name, f, c), m, group, min(bevel, min(h) * .6), rot=rot)
    if col: collide(type='box', pos=c, half=h, tag=tag, friction=friction)
    return o

def cyl(name, x, y0, y1, z, r, m, group='room', seg=48, bevel=0.03, col=True, r2=None, axis='y', tag=None):
    h = (y1 - y0) / 2; c = (x, (y0 + y1) / 2, z)
    def f(bm): bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=2 * h)
    rot = None if axis == 'y' else (0, math.pi / 2, 0) if axis == 'x' else (math.pi / 2, 0, 0)
    o = finish(_mesh(name, f, c, rot), m, group, bevel, smooth=True)
    if col:
        q = [0, 0, 0, 1] if axis == 'y' else [0, 0, math.sin(math.pi / 4), math.cos(math.pi / 4)] if axis == 'x' else [math.sin(math.pi / 4), 0, 0, math.cos(math.pi / 4)]
        collide(type='cyl', pos=c, half=[r, h, r], r=max(r, r2 or 0), quat=q, tag=tag)
    return o

def lathe(name, prof, loc, m, group='room', seg=56, col=None, smooth=True):
    """Spin a [(radius, height)...] profile. Good for bowls, bottles, pans, taps."""
    def f(bm):
        rings = []
        for r, y in prof:
            rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), y)) for a in (2 * math.pi * i / seg for i in range(seg))] if r > 1e-4 else [bm.verts.new((0, 0, y))])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
                u = [v for k, v in enumerate(q) if v not in q[:k]]
                if len(u) > 2: bm.faces.new(u)
    o = finish(_mesh(name, f, loc), m, group, 0, smooth=smooth)
    if col:
        R = max(p[0] for p in prof); ys = [p[1] for p in prof]
        collide(type='cyl', pos=(loc[0], loc[1] + (min(ys) + max(ys)) / 2, loc[2]), half=[R, (max(ys) - min(ys)) / 2, R], r=R)
    return o

def tube(name, pts, r, m, group='room', res=10):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for bp, p in zip(s.bezier_points, pts): bp.co = P(*p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    s.resolution_u = res
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); select(o); bpy.ops.object.convert(target='MESH')
    o = bpy.context.object; return finish(o, m, group, 0, smooth=True)

def model(a, x, y, z, scale=10, ry=0, group='decor', col='hull', height=None, name=None, tilt=0):
    """Place a Poly Haven model with its lowest point resting at y."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{PH}/models/{a}/{a}.gltf')
    new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH']
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    select(*ms)
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name or a
    select(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vs = [v.co for v in o.data.vertices]; lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
    if height: scale = height / (hi[2] - lo[2])
    T_ = Matrix.Translation(-Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)))
    o.data.transform(Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Scale(scale, 4) @ T_)
    zs = [v.co.z for v in o.data.vertices]; o.location = P(x, y - min(zs), z); bpy.context.view_layer.update()
    o.data.uv_layers[0].name = 'UVMap'
    while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
    GROUP.setdefault(group, []).append(o); o['group'] = group
    if col:
        c, h = bounds(o)
        if col == 'hull': collide(type='hull', verts=hull(o), pos=game(o.location))
        elif col == 'box': collide(type='box', pos=c, half=h)
        elif col == 'cyl': collide(type='cyl', pos=c, half=h, r=max(h[0], h[2]))
    return o

game = lambda v: [v.x, v.z, -v.y]
def bounds(o):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
    return [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2, -(lo[1] + hi[1]) / 2], [(hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2, (hi[1] - lo[1]) / 2]

def hull(o, limit=48):
    bm = bmesh.new(); bm.from_mesh(o.data); r = bmesh.ops.convex_hull(bm, input=bm.verts)
    vs = [v.co.copy() for v in bm.verts if v.is_valid and any(f.is_valid for f in v.link_faces)]
    pts = [v for v in {tuple(round(c, 3) for c in g.co) for g in r['geom'] if isinstance(g, bmesh.types.BMVert)}]; bm.free()
    if len(pts) > limit:  # keep the extreme points in evenly spread directions
        keep = set()
        for i in range(limit):
            y = 1 - 2 * (i + .5) / limit; a = i * 2.399963; s = math.sqrt(1 - y * y); d = (s * math.cos(a), s * math.sin(a), y)
            keep.add(max(pts, key=lambda p: p[0] * d[0] + p[1] * d[1] + p[2] * d[2]))
        pts = list(keep)
    return [round(c, 3) for p in pts for c in (p[0], p[2], -p[1])]

def collide(**k):
    k = {a: ([round(float(x), 4) for x in b] if isinstance(b, (list, tuple, Vector)) else b) for a, b in k.items() if b is not None}
    STATICS.append(k); return k

def take(group, name, origin, friction=None, tag=None):
    """Turn everything made in `group` into one moving object with its origin at `origin`. Colliders added since are moved along."""
    os_ = GROUP.pop(group); select(*os_)
    if len(os_) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.transform(Matrix.Translation(-P(*origin))); o.location = P(*origin); return o

def mover(group, name, origin, start, tag=None):
    cs = STATICS[start:]; del STATICS[start:]
    o = take(group, name, origin)
    for c in cs: c['pos'] = [round(c['pos'][i] - origin[i], 4) for i in range(3)]
    MOVERS[name] = dict(name=name, pos=list(origin), colliders=cs, **({'tag': tag} if tag else {})); o['kind'] = 'mover'; return o

def prop(o, name, mass, col='hull', friction=.6, bounce=.25, **k):
    g = o['group']; GROUP[g].remove(o); o.name = name; o['kind'] = 'prop'; c, h = bounds(o)
    cc = dict(type='hull', verts=hull(o)) if col == 'hull' else dict(type='box', half=h) if col == 'box' else dict(type='ball', r=max(h))
    PROPS.append(dict(name=name, pos=game(o.location), half=[round(x, 3) for x in h], mass=mass, friction=friction, bounce=bounce, colliders=[cc], **k)); return o

def write_geo(path):
    json.dump(dict(statics=STATICS, movers=list(MOVERS.values()), props=PROPS), open(path, 'w'), separators=(',', ':'))

def join_group(g):
    os_ = GROUP[g]; select(*os_)
    if len(os_) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = 'static_' + g; o.data.name = o.name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def lightmap_uv(o, margin=.002, angle=66):
    uv = o.data.uv_layers.new(name='Lightmap'); o.data.uv_layers.active = uv
    o.data.uv_layers['UVMap'].active_render = True
    select(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
