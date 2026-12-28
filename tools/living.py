"""Builds the living room: geometry, colliders, moving parts. Usage: python living.py
Route: front door (left) > footstool > sofa > trolley > mirrors > record player > bookshelf > mobile > mantelpiece > slide > vacuum > exit (front right)."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bl
reset(); pi = math.pi; SEAT = 5.6; BEN = 6.2; TOP = 13.7; MAN = 13.5
OUT = os.path.join(HERE, '..', '.cache', 'build'); os.makedirs(OUT, exist_ok=True)
def solid(x0, x1, y0, y1, z0, z1, **k): collide(type='box', pos=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half=((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), **k)
def solidc(x, y0, y1, z, r, **k): collide(type='cyl', pos=(x, (y0 + y1) / 2, z), half=[r, (y1 - y0) / 2, r], r=r, **k)
R = random.Random(11)

# ---- materials -----------------------------------------------------------
wall = mat('wall', (.80, .765, .715), .88, tex='white_plaster_02', size=16, flat=True, normal=.12)
clayw = mat('claywall', (.56, .36, .27), .88, tex='white_plaster_02', size=16, flat=True, normal=.14)
ceil = mat('ceil', (.86, .85, .83), .9); floor = mat('floor', tex='laminate_floor_02', size=30, tint=(.80, .68, .56))
oak = mat('oak', tex='oak_veneer_01', size=14, tint=(.9, .78, .64)); walnut = mat('walnut', tex='oak_veneer_01', size=14, tint=(.42, .27, .18))
marble = mat('marble', tex='white_marble', size=24, rough=.14, rough_mul=1, normal=0)
white = mat('white', (.82, .81, .79), .35); black = mat('black', (.018, .018, .02), .38, .2); gloss = mat('gloss', (.012, .012, .014), .06, coat=1)
steel = mat('steel', (.62, .61, .6), .27, 1); silver = mat('silver', (.88, .87, .85), .12, 1); brass = mat('brass', (.78, .56, .27), .22, 1)
glass = mat('glass', (.94, .98, .97), .03, alpha=.14); rubber = mat('rubber', (.05, .05, .055), .8)
led = mat('led', (1, .9, .75), .5, emit=(1, .74, .46), power=9); lampglow = mat('lampglow', (1, .95, .85), .5, emit=(1, .74, .48), power=12)
boucle = mat('boucle', tex='curly_teddy_natural', size=4, tint=(.98, .92, .84)); teddy = mat('teddy', tex='curly_teddy_natural', size=6, tint=(.95, .55, .36)); jersey = mat('jersey', tex='rough_linen', size=5, tint=(.52, .62, .55)); rust = mat('rust', tex='rough_linen', size=5, tint=(.86, .46, .30))
rug = mat('shag', tex='curly_teddy_natural', size=9, tint=(.92, .84, .74)); drape = mat('drape', (.73, .68, .59), .93)
ceramic = mat('ceramic', (.86, .84, .8), .18, coat=.4); sage = mat('sage', (.42, .5, .42), .3, coat=.3); terra = mat('terra', (.70, .33, .22), .6)
paper = mat('paper', (.86, .81, .70), .85); vinyl = mat('vinyl', (.012, .012, .013), .26, coat=.7); label = mat('label', (.80, .35, .20), .5)
covers = [mat('cover%d' % i, c, .62) for i, c in enumerate(((.60, .22, .15), (.16, .28, .30), (.78, .60, .32), (.32, .40, .30), (.80, .74, .64), (.20, .16, .22), (.70, .42, .34), (.38, .46, .52)))]

def cushion(name, x0, x1, y0, y1, z0, z1, m, puff=.12, group='room', col=True, tag='soft', n=14, round_=.42):
    """A padded block: soft edges and a gently domed top."""
    c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); h = ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); r = min(round_, min(h) * .95)
    def f(bm):
        bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True)
        for v in bm.verts:
            u = Vector(v.co); p = Vector((u.x * h[0], u.y * h[2], u.z * h[1])); q = Vector([max(-(e - r), min(e - r, a)) for a, e in zip(p, (h[0], h[2], h[1]))]); d = p - q
            if d.length > 1e-6: p = q + d.normalized() * min(r, max(abs(d.x), abs(d.y), abs(d.z)))
            k = [(1 - abs(a) ** 4) for a in u]; p.z += math.copysign(puff * k[0] * k[1], u.z) if abs(u.z) > .99 else 0; p.x += math.copysign(puff * .6 * k[1] * k[2], u.x) if abs(u.x) > .99 else 0; p.y += math.copysign(puff * .6 * k[0] * k[2], u.y) if abs(u.y) > .99 else 0
            v.co = p
    o = finish(bl._mesh(name, f, c), m, group, smooth=True)
    if col: collide(type='box', pos=c, half=h, tag=tag)
    return o

# ---- room shell ----------------------------------------------------------
box('floor', -28, 28, -1, 0, -20, 26, floor, bevel=0); box('ceiling', -28, 28, 27, 28, -20, 20, ceil, bevel=0)
box('wall_back', -29, 29, -1, 28, -21, -20, clayw, bevel=0); box('wall_right', 28, 29, -1, 28, -20, 20, wall, bevel=0)
for a, b in ((-28, -25), (-18.6, 16.4), (21.6, 28)): box('wall_f', a, b, -1, 28, 20, 21, wall, bevel=0)
for a, b in ((-25, -18.6), (16.4, 21.6)): box('wall_ft', a, b, 21, 28, 20, 21, wall, bevel=0)
box('wall_ll', -29, -28, -1, .5, -20, 20, wall, bevel=0); box('wall_lt', -29, -28, 25.5, 28, -20, 20, wall, bevel=0); collide(type='box', pos=(-28.5, 13, 0), half=(.6, 14, 20))
for z in (-19.9, -13.2, -6.6, 0, 6.6, 13.2, 19.9): box('mull', -28.6, -27.9, .5, 25.5, z - .2, z + .2, black, bevel=.02, col=False)
for y in (.5, 25.3): box('rail', -28.6, -27.9, y - .2, y + .2, -20, 20, black, bevel=.02, col=False)
for a, b in ((-25, -18.6), (16.4, 21.6)):
    for x in (a, b): box('dframe', x - .22, x + .22, 0, 21.2, 19.6, 20.2, black)
    box('dtop', a - .2, b + .2, 20.8, 21.3, 19.6, 20.2, black, col=False)
for a, b in ((-27.8, -25.3), (-18.3, 16.1), (21.9, 28)): box('skirt', a, b, 0, 1, 19.85, 20, white)
box('skirtr', 27.85, 28, 0, 1, 4, 19.8, white); box('skirtr2', 27.85, 28, 0, 1, -13.2, -8.2, white)
for z in (-9, 9): box('slot', -24, 24, 26.93, 26.99, z - .22, z + .22, led, bevel=0, col=False)
# the glass door we came in by, closed behind us
box('dgi', -24.7, -18.9, .4, 20.6, 19.85, 19.93, glass, group='glass', bevel=0, col=False); collide(type='box', pos=(-21.8, 10.4, 19.9), half=(3.2, 10.4, .15))
for q in ((-24.9, -24.6, 0, 20.8), (-19.0, -18.7, 0, 20.8), (-24.9, -18.7, 0, .5), (-24.9, -18.7, 20.4, 20.8)): box('df', q[0], q[1], q[2], q[3], 19.75, 20.03, black, bevel=.02, col=False)
s0 = len(STATICS); box('ex', 16.7, 21.3, .5, 20.4, 19.86, 19.94, glass, group='m', bevel=0, col=False)
for q in ((16.6, 16.9, 0, 20.8), (21.1, 21.4, 0, 20.8), (16.6, 21.4, 0, .5), (16.6, 21.4, 20.4, 20.8)): box('df', q[0], q[1], q[2], q[3], 19.75, 20.03, black, group='m', bevel=.02, col=False)
solid(16.6, 21.4, 0, 20.8, 19.72, 20.05); mover('m', 'exit_door', (19, 10.4, 19.9), s0)
box('hall_l', 15.7, 16.2, 0, 21.2, 21, 25.5, wall, bevel=0); box('hall_r', 21.8, 22.3, 0, 21.2, 21, 25.5, wall, bevel=0); box('hall_e', 15.7, 22.3, 0, 21.2, 25.3, 25.9, clayw, bevel=0); box('hall_c', 15.7, 22.3, 21, 21.4, 21, 25.9, ceil, bevel=0); box('hall_s', 17, 21, 20.93, 20.98, 23, 23.4, led, bevel=0, col=False)
box('hall_b', -25.5, -18.1, 0, 21.2, 20.9, 21.2, wall, bevel=0, col=False)
# the shaggy rug the trolley gets stuck in
box('rug', -26.6, 8, 0, .1, -9.4, 1.4, rug, bevel=.05)

# ---- 1. springy footstool, sofa, blanket ------------------------------------
box('ott', -17.05, -13.05, .35, 1.2, 4.7, 11.3, walnut, bevel=.12, tag='soft')
for x in (-16.55, -13.55):
    for z in (5.2, 10.8): cyl('ottl', x, 0, .4, z, .16, brass, bevel=.02)
solid(-16.95, -13.0, 0, .4, 4.8, 11.2)
solid(-13.1, -12.9, 0, 1.2, 4.7, 11.3)
for i, z in enumerate((6.4, 9.6)):
    s0 = len(STATICS); lathe('cu', [(0, 0), (1.42, 0), (1.5, .08), (1.5, .24), (1.4, .36), (1.1, .42), (0, .44)], (-15.05, 1.2, z), teddy, group='m'); lathe('cub', [(0, .43), (.13, .45), (.1, .5), (0, .51)], (-15.05, 1.2, z), brass, group='m'); solidc(-15.05, 1.2, 1.62, z, 1.45, tag='soft', friction=.9); mover('m', f'cush{i}', (-15.05, 1.2, z), s0)
box('sfb', -12.9, 7.9, .5, 2.6, 5.15, 13.1, boucle, bevel=.25, col=False); box('sfp', -12.4, 7.4, 0, .55, 5.7, 12.6, black, bevel=.02, col=False); solid(-13, 8, 0, 2.7, 5, 13.2)
for i in range(3): a = -13 + i * 6.47; cushion('sfs', a + .03, a + 6.42, 2.5, SEAT, 5, 11, boucle, .1, col=False)
solid(-13, 6.4, 2.6, SEAT, 5, 11, tag='soft', friction=.8)
for i in range(3): a = -13 + i * 6.47; cushion('sbk', a + .05, a + 6.4, SEAT - .1, 9.7, 10.95, 13.2, boucle, .1, col=False)
solid(-13, 8, 2.6, 9.7, 10.95, 13.2, tag='soft', friction=.8); cushion('sar', 6.42, 8, 2.4, 7.4, 5, 11.2, boucle, .06, col=False); solid(6.4, 8, 2.6, 7.4, 5, 11, tag='soft')
cushion('pil', -4.6, -2.0, SEAT + .02, 7.9, 9.55, 10.95, rust, .22, round_=.55, n=10); solid(-4.2, -2.4, SEAT, 8.08, 9.75, 10.75, tag='soft'); solid(4.1, 5.9, SEAT, 7.88, 9.8, 10.75, tag='soft'); cushion('pil2', 3.7, 6.3, SEAT + .02, 7.7, 9.6, 10.95, jersey, .22, round_=.55, n=10)
# the television remote, as big as a footbridge to a salt shaker
box('rem', -9.6, -6.8, SEAT, SEAT + .3, 5.4, 10.6, gloss, bevel=.12, tag='soft', friction=.9); cyl('remp', -8.2, SEAT + .28, SEAT + .315, 7.3, 1.25, rubber, bevel=.02, col=False)
for i in range(6): cyl('remb', -9.0 + (i % 3) * .8, SEAT + .28, SEAT + .33, 9.25 + (i // 3) * .7, .22, [terra, silver, silver, sage, silver, silver][i], bevel=.02, col=False, seg=24)
aa = math.atan2(SEAT, 8.6); L = math.hypot(SEAT, 8.6) + .1
MOVERS['blanket'] = dict(name='blanket', pos=[-12.0, SEAT / 2 - .1 * math.cos(aa) + .02, .7 - .1 * math.sin(aa)], quat=[math.sin(-aa / 2), 0, 0, math.cos(aa / 2)], tag='ramp', colliders=[dict(type='box', pos=[0, 0, 0], half=[.9, .1, L / 2], friction=.95)])

# ---- 2. trolley, and what it has to be steered round ------------------------------
s0 = len(STATICS); X, Z = 2, 3.6
box('trt', X - 1.5, X + 1.5, 5.2, 5.5, Z - 1.2, Z + 1.2, walnut, group='m', bevel=.08, tag='soft', friction=.95); box('trs', X - 1.35, X + 1.35, 1.0, 5.2, Z - 1.05, Z + 1.05, oak, group='m', bevel=.04)
for i in range(2): box('trd', X - 1.2, X + 1.2, 1.3 + i * 1.95, 3.05 + i * 1.95, Z + 1.04, Z + 1.12, walnut, group='m', bevel=.03, col=False); box('trh', X - .5, X + .5, 2.5 + i * 1.95, 2.62 + i * 1.95, Z + 1.12, Z + 1.24, brass, group='m', bevel=.03, col=False)
for sx in (-1, 1):
    for sz in (-1, 1): cyl('trw', X + sx * 1.1, .42 - .13, .42 + .13, Z + sz * .85, .42, rubber, group='m', axis='x', col=False, bevel=.05); box('trf', X + sx * 1.1 - .2, X + sx * 1.1 + .2, .42, 1.05, Z + sz * .85 - .08, Z + sz * .85 + .08, brass, group='m', bevel=.02, col=False)
solid(X - 1.4, X + 1.4, .1, 1.0, Z - 1.1, Z + 1.1); mover('m', 'trolley', (X, 0, Z), s0)
box('ctb', -5.6, 4.2, .1, 2.5, -3.7, -.1, walnut, bevel=.1, tag='soft', col=False); box('ctg', -6.4, 5, 2.5, 2.8, -4.4, .6, marble, bevel=.08, tag='soft', col=False); solid(-6.4, 5, 0, 2.8, -4.4, .6, tag='soft')
box('mag', -4.8, -2.4, 2.8, 3.0, -3.2, -1.5, covers[4], bevel=.02, col=False); box('mag2', -4.6, -2.3, 3.0, 3.18, -3.3, -1.7, covers[0], bevel=.02, col=False); solid(-4.8, -2.3, 2.8, 3.18, -3.3, -1.5)
lathe('bowl', [(0, 0), (.6, 0), (1.3, .5), (1.45, .85), (1.36, .85), (1.2, .52), (.55, .12), (0, .12)], (2.6, 2.8, -1.9), sage); solidc(2.6, 2.8, 3.6, -1.9, 1.4)
box('stool', -8, 9, .9, 1.5, -12.2, -9.4, oak, bevel=.1, tag='soft', col=False); solid(-8, 9, 0, 1.5, -12.2, -9.4, tag='soft')
for x in (-7.2, .5, 8.2): box('stl', x - .2, x + .2, 0, .95, -12.0, -9.6, black, bevel=.03, col=False)
cushion('pouf', -13.6, -10.4, 0, 1.9, -12.4, -9.4, rust, .2, round_=.9); solid(-13, -11, 0, 2.06, -11.9, -9.9, tag='soft')
o = model('modern_arm_chair_01', 11.6, 0, -5.3, height=8.2, col=None, ry=pi * .5, group='decor'); c, h = bounds(o); print('ARMCHAIR', c, h); solid(c[0] - h[0], c[0] + h[0], 0, 4.42, c[2] - h[2], c[2] + h[2], tag='soft'); solid(7.7, 10.2, 3.9, 8.1, -7.9, -2.7); solid(8.6, 15.2, 3.9, 5.7, -8.55, -7.8); solid(8.6, 15.2, 3.9, 5.7, -2.8, -2.05); solid(10.2, 10.8, 4.4, 5.35, -7.8, -2.8, tag='soft')
model('potted_plant_04', 11.4, 0, -10.8, height=4.6, col=None, ry=.4); solidc(11.4, 0, 3.2, -10.8, 1.1)

# ---- 3. media bench, television, mirrors ----------------------------------------------
box('bn', -27.8, 22, .8, BEN - .3, -20, -13.6, walnut, bevel=.03, col=False); box('bnk', -27.5, 21.8, 0, .85, -20, -14.1, black, bevel=0, col=False); box('bnt', -27.9, 22.05, BEN - .32, BEN, -20, -13.4, walnut, bevel=.05, col=False); solid(-28, 22.05, 0, BEN, -20, -13.4, tag='soft', friction=.8)
for i in range(10): a = -27.7 + i * 4.97; box('bnf', a + .04, a + 4.93, .95, BEN - .42, -13.62, -13.52, walnut, bevel=.03, col=False)
box('tv', -22, -5.6, 11.6, 20.6, -19.95, -19.6, gloss, bevel=.05, col=False); box('tvb', -22.1, -5.5, 11.5, 20.7, -20, -19.75, black, bevel=.03, col=False); solid(-22.1, -5.5, 11.5, 20.7, -20, -19.6)
cyl('prb', -26.3, BEN, BEN + .5, -17.5, .55, brass); 
def prism(bm): v = [bm.verts.new((r * math.cos(a), r * math.sin(a), y)) for y, r in ((0, .3), (.75, .55), (1.5, .12)) for a in [2 * pi * i / 6 for i in range(6)]]; [bm.faces.new([v[k * 6 + i], v[k * 6 + (i + 1) % 6], v[k * 6 + 6 + (i + 1) % 6], v[k * 6 + 6 + i]]) for k in range(2) for i in range(6)]; bm.faces.new(v[:6]); bm.faces.new(v[12:])
finish(bl._mesh('prism', prism, (-26.3, BEN + .5, -17.5)), glass, 'glass'); solidc(-26.3, BEN + .5, BEN + 2, -17.5, .5)
for i, (x, z) in enumerate(((-21, -17.5), (-11, -14.9))): # round table mirrors that turn on their stands; +z is the shiny side
    s0 = len(STATICS); lathe('mrb', [(0, 0), (.62, 0), (.64, .06), (.2, .14), (.07, .22), (.07, .5), (0, .5)], (x, BEN, z), brass, group='m')
    bpy.ops.mesh.primitive_torus_add(major_radius=.78, minor_radius=.07, major_segments=56, minor_segments=12, location=P(x, BEN + 1.25, z), rotation=(pi / 2, 0, 0)); finish(bpy.context.object, brass, 'm', smooth=True)
    cyl('mrg', x, BEN + 1.22, BEN + 1.28, z, .76, silver, group='m', axis='z', col=False, bevel=0); 
    o = GROUP['m'][-1]; solidc(x, BEN, BEN + .2, z, .6); solidc(x, BEN, BEN + 2, z, .42); mover('m', f'mir{i}', (x, BEN, z), s0)
lathe('vase', [(0, 0), (.6, 0), (.7, .08), (.98, .9), (.92, 1.7), (.45, 2.5), (.38, 2.9), (.48, 3.1), (.4, 3.08), (.3, 2.9), (0, 2.6)], (-14, BEN, -18.15), terra, col=1)
lathe('sens', [(0, 0), (.4, 0), (.42, .06), (.12, .16), (.1, .75), (0, .75)], (-7.1, BEN, -18.8), brass); cyl('sens2', -7.1, BEN + 1.15 - .12, BEN + 1.15 + .12, -18.8, .5, black, axis='z', bevel=.04, col=False); solidc(-7.1, BEN, BEN + 1.7, -18.8, .5)
lathe('ped', [(0, 0), (.85, 0), (.87, .1), (.5, .3), (.42, 3.0), (.9, 3.4), (.92, 3.6), (0, 3.6)], (-25.0, BEN, -14.8), oak); solidc(-25.0, BEN, BEN + .3, -14.8, .8); solidc(-25, BEN, BEN + 3.4, -14.8, .5); solidc(-25, BEN + 3.3, BEN + 3.6, -14.8, .9, tag='soft')

# ---- 4. record player under a glass lid, speaker with a way through ---------------------
DK = BEN + .7; C = (-1.4, -16.6)
box('dk', -6, 3.4, BEN + .1, DK, -19.7, -13.6, walnut, bevel=.08, tag='soft', col=False); box('dkf', -5.7, 3.1, BEN, BEN + .12, -19.4, -13.9, black, bevel=0, col=False); box('dkt', -5.85, 3.25, DK - .02, DK + .012, -19.55, -13.75, silver, bevel=0, col=False); solid(-6, 3.4, BEN, DK, -19.7, -13.6, tag='soft', friction=.8)
s0 = len(STATICS); lathe('pl', [(0, .02), (2.68, .02), (2.72, .08), (2.72, .12), (2.66, .16), (0, .16)], (C[0], DK, C[1]), silver, group='m')
prof = [(0, .16), (.95, .16)] + [(.95 + (1.66 * i / 40), .185 + (.006 if i % 2 else 0)) for i in range(41)] + [(2.63, .17)]
lathe('rec', prof, (C[0], DK, C[1]), vinyl, group='m', seg=96); lathe('recl', [(0, .19), (.93, .19), (.95, .17)], (C[0], DK, C[1]), label, group='m'); lathe('puck', [(0, .19), (.62, .19), (.66, .25), (.66, .58), (.58, .66), (0, .68)], (C[0], DK, C[1]), brass, group='m')
for k in range(3): a = k * 2.1 + .4; box('recd', C[0] + .8 * math.cos(a) - .05, C[0] + .8 * math.cos(a) + .05, DK + .188, DK + .2, C[1] + .8 * math.sin(a) - .05, C[1] + .8 * math.sin(a) + .05, paper, group='m', bevel=0, col=False)
solidc(C[0], DK, DK + .19, C[1], 2.7, friction=.95, tag='record'); solidc(C[0], DK + .15, DK + .68, C[1], .66); mover('m', 'platter', (C[0], DK, C[1]), s0)
s0 = len(STATICS); PV = (2.3, -18.9); cyl('armb', PV[0], DK, DK + .75, PV[1], .5, silver, group='m'); an = math.atan2(C[1] - PV[1], C[0] - PV[0]); AL = math.hypot(C[1] - PV[1], C[0] - PV[0]) - 1.05
def al(d, y, o=0): return (PV[0] + math.cos(an) * d - math.sin(an) * o, y, PV[1] + math.sin(an) * d + math.cos(an) * o)
tube('armt', [al(-.8, DK + .62), al(.4, DK + .62), al(AL * .6, DK + .6), al(AL - .1, DK + .5)], .075, silver, group='m'); 
o = box('armh', -.38, .38, -.12, .12, -.17, .17, terra, group='m', bevel=.04, col=False); o.matrix_world = Matrix.Translation(P(*al(AL - .2, DK + .42))) @ Matrix.Rotation(-an, 4, 'Z'); cyl('armw', al(-.9, 0)[0], DK + .42, DK + .82, al(-.9, 0)[2], .28, silver, group='m', col=False)
collide(type='box', pos=al(AL / 2, DK + .47), half=(AL / 2, .2, .1), quat=[0, math.sin(-an / 2), 0, math.cos(an / 2)], tag='arm'); mover('m', 'arm', (PV[0], DK, PV[1]), s0)
# speed slider: a slot with a brass knob that the rules move along
box('slt', -5.72, -4.62, DK + .005, DK + .03, -14.3, -14.05, rubber, bevel=0, col=False); s0 = len(STATICS); box('sld', -5.4, -5.0, DK + .02, DK + .5, -14.4, -13.95, brass, group='m', bevel=.08); mover('m', 'slider', (-5.2, DK, -14.18), s0)
s0 = len(STATICS); LH = 3.3
for q in ((-6, 3.4, DK + LH - .12, DK + LH, -19.7, -13.6), (-6, -5.88, DK + .02, DK + LH, -19.7, -13.6), (3.28, 3.4, DK + .02, DK + LH, -19.7, -13.6), (-6, 3.4, DK + .02, DK + LH, -13.72, -13.6)): box('lid', *q, glass, group='m', bevel=0)
for q in ((-6.03, 3.43, DK + .02, DK + .14, -13.76, -13.56), (-6.04, -5.84, DK + .02, DK + .14, -19.7, -13.6), (3.24, 3.44, DK + .02, DK + .14, -19.7, -13.6)): box('lidb', *q, brass, group='m', bevel=.02, col=False)
mover('m', 'lid', (-1.3, DK, -19.7), s0)
for x in (-5.3, 2.7): cyl('lidr', x, DK, 16.5, -19.82, .07, brass, col=False, seg=16)
SP0, SP1, SPT = 4.6, 8.0, BEN + 6.0
for q in ((BEN, SPT, -20, -17.7), (BEN, SPT, -15.5, -13.35), (BEN + 2.5, SPT, -17.7, -15.5)): box('sp', SP0, SP1, *q, walnut, bevel=.05, tag='soft')
for x, sx in ((SP0, -1), (SP1, 1)):
    for y, r in ((BEN + 4.25, 1.15),): cyl('spc', x + sx * .03, y - .06, y + .06, -16.6, r, black, axis='x', bevel=.03, col=False); lathe('spd', [(0, .1), (.35, .14), (.4, .06), (.95, .16), (1.0, .1)], (0, 0, 0), rubber); o = GROUP['room'][-1]; o.matrix_world = Matrix.Translation(P(x + sx * .06, y, -16.6)) @ Matrix.Rotation(sx * pi / 2, 4, 'Y')
    cyl('spt', x + sx * .03, BEN + 4.2, BEN + 4.3, -14.3, .45, black, axis='x', bevel=.03, col=False); cyl('spt', x + sx * .03, BEN + 4.2, BEN + 4.3, -18.9, .45, black, axis='x', bevel=.03, col=False)
s0 = len(STATICS); box('gr', SP0 + .5, SP0 + .75, BEN + .02, BEN + 2.5, -17.7, -15.5, black, group='m', bevel=.03)
for i in range(7): box('grb', SP0 + .44, SP0 + .5, BEN + .25 + i * .32, BEN + .35 + i * .32, -17.55, -15.65, brass, group='m', bevel=.01, col=False)
mover('m', 'grill', (SP0 + .6, BEN, -16.6), s0)

# ---- 5. bookshelf: a tall room divider, climbed on both sides at once ------------------
X0, X1 = 14.0, 15.9; Z0, Z1 = -20, -13.3
box('bs_top', X0 - .05, X1 + .05, TOP - .25, TOP, Z0, Z1 + .05, oak, bevel=.04, tag='soft', friction=.9)
for z in (Z0, -18.0, -15.6 + .0, Z1 - .2): box('bs_u', X0, X1, BEN, TOP - .2, z, z + .2, oak, bevel=.03, col=False)
for y in (8.7, 10.2, 11.7): box('bs_h', X0, X1, y, y + .15, Z0 + .1, Z1 - .1, oak, bevel=.02, col=False)
solid(X0, X1, 8.7, TOP - .2, Z0, Z1); solid(X0, X1, BEN, 8.7, Z0, -17.8); solid(X0, X1, BEN, 8.7, -15.6, Z1)
STEPS = [(7.7, -14.4), (9.2, -16.6), (10.7, -14.4), (12.2, -16.6)]; HB = [(BEN, -19.0)] + STEPS[:3]
keep = [] # openings for the steps and the books you pull: (y0, y1, z0, z1)
for y, z in STEPS: keep.append((y - .35, y + .05, z - .9, z + .9))
for y, z in HB: keep.append((y + .3, y + 1.35, z - .3, z + .3))
rows = [(BEN, 8.7, Z0 + .2, -18.0), (BEN, 8.7, -15.4, Z1 - .2), (8.85, 10.2, Z0 + .2, Z1 - .2), (10.35, 11.7, Z0 + .2, Z1 - .2), (11.85, TOP - .25, Z0 + .2, Z1 - .2)]
for side, x, d in ((0, X0, 1), (1, X1, -1)): # a wall of books on each side
    box('bs_b', min(x + d * .45, x + d * .5), max(x + d * .45, x + d * .5), BEN, TOP - .2, Z0, Z1, walnut, bevel=0, col=False) if 0 else None
    for y0, y1, za, zb in rows:
        z = za
        while z < zb - .12:
            w = min(R.uniform(.16, .34), zb - z); h = (y1 - y0) * R.uniform(.80, .97); yb = y0
            for k in keep:
                if z + w > k[2] and z < k[3]:
                    if k[0] < yb + .3 and k[1] > yb: yb = max(yb, k[1]); h = min(h, y1 - yb - .02)
                    elif k[0] < yb + h: h = k[0] - yb - .02
            if h > .25: a = R.uniform(.02, .07); c_ = R.choice(covers); xa, xb = sorted((x + d * a, x + d * .85)); box('bk', xa, xb, yb, yb + h, z + .008, z + w - .008, c_, bevel=.025, col=False); 
            z += w
for i in range(8): # step i: even ones come out on the right, odd ones on the left
    right = i % 2 == 0; lv = i // 2; y, z = STEPS[lv]; s0 = len(STATICS); a, b = (X1 - 1.55, X1 + .03) if right else (X0 - .03, X0 + 1.55)
    box('stp', a, b, y - .3, y, z - .85, z + .85, covers[(i * 3) % 8], group='m', bevel=.05, col=False); box('stpp', a + (.0 if right else .08), b - (.08 if right else 0), y - .25, y - .06, z - .87, z + .87, paper, group='m', bevel=.01, col=False); solid(a, b, y - .3, y, z - .85, z + .85, tag='soft', friction=.9); mover('m', f'step{i}', ((a + b) / 2, y - .22, z), s0)
    left = right; y, z = HB[lv] if left else STEPS[lv]; s0 = len(STATICS); a, b = (X0 - .1, X0 + .9) if left else (X1 - .9, X1 + .1)
    box('hb', a, b, y + .34, y + 1.3, z - .24, z + .24, terra, group='m', bevel=.04, col=False); e = X0 - .1 if left else X1 + .1; sg = -1 if left else 1
    for yy in (y + .55, y + 1.08): box('hbl', min(e, e + sg * .01), max(e, e + sg * .012), yy, yy + .06, z - .23, z + .23, brass, group='m', bevel=0, col=False)
    tube('hbt', [(e, y + .95, z), (e + sg * .22, y + .82, z), (e + sg * .2, y + .45, z)], .05, brass, group='m'); solid(a, b, y + .34, y + 1.3, z - .24, z + .24); mover('m', f'book{i}', ((a + b) / 2, y + .8, z), s0)
lathe('vase3', [(0, 0), (.4, 0), (.55, .5), (.4, 1.0), (.16, 1.4), (.2, 1.6), (0, 1.5)], (14.95, TOP, -19.2), sage, col=1)
model('pachira_aquatica_01', 0, 0, 0, height=1, col=None) if 0 else None
model('potted_plant_04', 20.85, BEN, -18.85, height=4.2, col=None, ry=2); solidc(20.85, BEN, BEN + 2.6, -18.85, 1.15)
lathe('vase4', [(0, 0), (.6, 0), (.9, .6), (.8, 1.5), (.35, 2.0), (.42, 2.3), (0, 2.1)], (10.4, BEN, -19.0), ceramic, col=1)

# ---- 6. the hanging mobile, balancing on one thread ----------------------------------------
PX, PZ, ML, MY = 15.54, -5.39, 6.47, TOP - .1
s0 = len(STATICS)
def leafy(bm): # one long curved leaf of wood with a round place to stand at each end and in the middle
    n = 96; top = []; bot = []
    for i in range(n + 1):
        x = -ML - 1.35 + (2 * ML + 2.7) * i / n; w = .75
        for c, r in ((-ML, 1.35), (0, 1.6), (ML, 1.35)):
            d = abs(x - c)
            if d < r: w = max(w, math.sqrt(r * r - d * d))
        if abs(x) > ML: w = math.sqrt(max(0, 1.35 ** 2 - (abs(x) - ML) ** 2))
        top.append((bm.verts.new((x, -w, 0)), bm.verts.new((x, w, 0)))); bot.append((bm.verts.new((x, -w, -.22)), bm.verts.new((x, w, -.22))))
    for i in range(n): bm.faces.new([top[i][0], top[i + 1][0], top[i + 1][1], top[i][1]]); bm.faces.new([bot[i][0], bot[i][1], bot[i + 1][1], bot[i + 1][0]]); bm.faces.new([top[i][0], bot[i][0], bot[i + 1][0], top[i + 1][0]]); bm.faces.new([top[i][1], top[i + 1][1], bot[i + 1][1], bot[i][1]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
finish(bl._mesh('mob', leafy, (0, 0, 0)), oak, 'm', .03, smooth=True, rot=False)
for x in (-ML, ML): cyl('mobd', x, 0, .02, 0, .95, brass, group='m', col=False, bevel=0); cyl('mobe', x, .02, .03, 0, .82, oak, group='m', col=False, bevel=0); solidc(x, -.22, 0, 0, 1.3, tag='ramp', friction=.95)
collide(type='box', pos=(0, -.11, 0), half=(ML, .11, .75), tag='ramp', friction=.95); solidc(0, -.22, 0, 0, 1.56, tag='ramp', friction=.95)
for x, y, r, m1 in ((-3.3, -1.7, .75, terra), (-1.6, -2.6, .5, sage), (2.1, -2.0, .9, covers[2]), (3.9, -1.5, .5, covers[1])): # coloured discs that dangle underneath
    cyl('mobt', x, y, -.2, 0, .02, black, group='m', col=False, seg=8, bevel=0); cyl('mobx', x, y - .05 - r, y + .05 - r, 0, r, m1, group='m', axis='z', col=False, bevel=.02) if 0 else None
    o = cyl('mobx', x, y - r - .05, y - r + .05, 0, r, m1, group='m', axis='z', col=False, bevel=.02)
cyl('mobs', 0, 0, .5, 0, .16, brass, group='m', col=False, bevel=.03); solidc(0, 0, .5, 0, .16); mover('m', 'mobile', (0, 0, 0), s0)
MOVERS['mobile']['pos'] = [PX, MY, PZ]; bpy.data.objects['mobile'].location = P(PX, MY, PZ)
cyl('mobl', PX, MY + .3, 26.9, PZ, .045, black, col=False, seg=12); solidc(PX, MY + .5, 26.9, PZ, .06); cyl('mobr', PX, 26.6, 27, PZ, .5, brass, col=False)

# ---- fireplace, mantelpiece, slide --------------------------------------------------------
box('fpm', 23.4, 28, MAN - .5, MAN, -7, 3, marble, bevel=.05, col=False); solid(23.4, 28, MAN - .5, MAN, -7, 3, tag='soft', friction=.8)
for q in ((0, 3.2, -6.4, 2.4), (6.2, MAN - .5, -6.4, 2.4), (3.2, 6.2, -6.4, -5.4), (3.2, 6.2, 1.4, 2.4)): box('fp', 24, 28, *q, black, bevel=.04, col=False)
box('fpi', 26.6, 26.8, 3.2, 6.2, -5.4, 1.4, rubber, bevel=0, col=False); box('fpl', 24.3, 26.6, 3.2, 3.32, -5.3, 1.3, rubber, bevel=0, col=False); solid(24, 28, 0, MAN - .5, -6.4, 2.4)
box('fpg', 24.02, 24.1, 3.2, 6.2, -5.4, 1.4, glass, group='glass', bevel=0, col=False)
for i in range(46): r = R.uniform(.12, .27); o = cyl('peb', 0, -r * .6, r * .6, 0, r, [steel, black, covers[4]][i % 3], bevel=.08, col=False, seg=14); o.matrix_world = Matrix.Translation(P(R.uniform(24.6, 26.3), 3.32 + r * .5, R.uniform(-5.1, 1.1))) @ Matrix.Rotation(R.uniform(0, 3), 4, 'Z') @ Matrix.Rotation(R.uniform(-.4, .4), 4, 'X')
box('wsh', 26.0, 28, MAN + 3.45, MAN + 3.7, -6.2, -3.2, oak, bevel=.04, tag='soft'); solid(27.9, 28, MAN, MAN + 3.5, -6, -3.4)
lathe('vase5', [(0, 0), (.45, 0), (.7, .7), (.55, 1.4), (.2, 1.9), (.26, 2.2), (0, 2.1)], (27.0, MAN, 2.1), terra, col=1)
SX0, SX1, SZ = 23.4, 6.0, 1.0; th = math.atan2(MAN, SX0 - SX1); SL = math.hypot(MAN, SX0 - SX1) + .2; n = (-math.sin(th), math.cos(th))
MOVERS['slide'] = dict(name='slide', pos=[(SX0 + SX1) / 2 - .15 * n[0], MAN / 2 - .15 * n[1], SZ], quat=[0, 0, math.sin(th / 2), math.cos(th / 2)], tag='slip', colliders=[dict(type='box', pos=[0, 0, 0], half=[SL / 2, .15, 1.75], friction=.1)] + [dict(type='box', pos=[0, .55, sz * 1.8], half=[SL / 2, .6, .12], tag='rail', friction=.05) for sz in (-1, 1)])

# ---- 7. robot vacuum -------------------------------------------------------------------------
s0 = len(STATICS)
lathe('vb', [(0, .12), (1.45, .12), (1.62, .2), (1.68, .36), (1.68, .62), (1.6, .8), (1.42, .87), (0, .87)], (0, 0, 0), white, group='m', seg=72); lathe('vr', [(1.60, .3), (1.70, .34), (1.70, .5), (1.6, .54)], (0, 0, 0), rubber, group='m', seg=72); lathe('vt', [(0, .87), (1.05, .87), (1.05, .9), (0, .9)], (0, 0, 0), gloss, group='m', seg=64)
for sz in (-1, 1): cyl('vw', sz * 1.0, .28 - .15, .28 + .15, 0, .28, rubber, group='m', axis='x', col=False)
cyl('ve0', 0, .6 - .12, .6 + .12, 1.6, .33, black, group='m', axis='z', col=False, bevel=.03)
for i in range(5): a = i * 2 * pi / 5; tube('br', [(1.1 , .1, 1.1), (1.1 + .55 * math.cos(a), .05, 1.1 + .55 * math.sin(a))], .025, black, group='m', res=4)
solidc(0, .1, .88, 0, 1.68, tag='soft', friction=.8); mover('m', 'vacuum', (0, 0, 0), s0); MOVERS['vacuum']['pos'] = [19, 0, 17.6]; bpy.data.objects['vacuum'].location = P(19, 0, 17.6)
s0 = len(STATICS); lathe('vbt', [(0, 0), (.5, 0), (.5, .24), (.42, .32), (0, .34)], (0, 0, 0), terra, group='m'); solidc(0, 0, .32, 0, .5, tag='soft'); mover('m', 'offbtn', (0, 0, 0), s0); MOVERS['offbtn']['pos'] = [19, .6, 17.6]; bpy.data.objects['offbtn'].location = P(19, .6, 17.6)

# ---- decor -----------------------------------------------------------------------------------
model('potted_plant_04', 25.4, 0, 15.6, height=13, col=None, ry=1.1); solidc(25.4, 0, 4, 15.6, 2); model('potted_plant_04', -25.6, 0, 8.6, height=10, col=None, ry=2.4); solidc(-25.6, 0, 3.2, 8.6, 1.6)
# arc floor lamp over the sofa's end
cyl('alb', 9.75, 0, .35, 12.4, 1.2, marble, bevel=.05); tube('alt', [(9.75, .3, 12.4), (9.6, 12, 12.3), (7.8, 17.5, 11.5), (4.2, 17.4, 10.2), (3.0, 15.8, 9.6)], .09, brass); solidc(9.68, .3, 13, 12.35, .14); lathe('als', [(.1, 1.3), (.6, 1.25), (1.5, .3), (1.6, 0), (1.52, 0), (1.4, .3), (.55, 1.15), (0, 1.2)], (3.0, 14.6, 9.6), brass); cyl('alg', 3.0, 14.75, 14.85, 9.6, 1.2, lampglow, bevel=0, col=False)
for a, n, h in (('Ukulele_01', 'art_ukulele', 1.5), ('cassette_player', 'art_cassette', .95), ('mantel_clock_01', 'art_clock', .75)):
    o = model(a, 0, 0, 0, height=h, group='f', col=None); o.name = n; GROUP['f'].remove(o); c, _ = bounds(o); o.data.transform(Matrix.Translation(-(P(*c)))); o.location = P(0, -30, 0); o['kind'] = 'art'
# a calm abstract picture on the right-hand wall: shapes only
box('art0', 27.72, 27.9, 11, 19, 6.4, 15.4, paper, bevel=.02, col=False)
for q in ((10.85, 19.15, 6.25, 6.4), (10.85, 19.15, 15.4, 15.55), (10.85, 11, 6.25, 15.55), (19, 19.15, 6.25, 15.55)): box('artf', 27.62, 27.92, *q, brass, bevel=.02, col=False)
def disc(z, y, r, m1, d, a0=0, a1=2 * pi):
    def go(bm): v = [bm.verts.new((0, 0, 0))] + [bm.verts.new((0, r * math.cos(a0 + (a1 - a0) * i / 48), r * math.sin(a0 + (a1 - a0) * i / 48))) for i in range(49)]; [bm.faces.new([v[0], v[i + 1], v[i]]) for i in range(1, 49)]
    o = bl._mesh('disc', go, (27.72 - d, y, z)); 
    if o.data.polygons[0].normal.x > 0: o.data.flip_normals()
    finish(o, m1, 'room')
disc(10.9, 12.6, 3.0, terra, .01, 0, pi); disc(10.9, 12.6, 2.1, paper, .015, 0, pi); disc(10.9, 12.6, 1.3, covers[2], .02, 0, pi); disc(13.4, 17.2, .9, covers[2], .012); box('artl', 27.69, 27.71, 12.48, 12.6, 7.3, 14.5, covers[1], bevel=0, col=False)
def curtain(z0, z1):
    def go(bm):
        n = 80; top = []; bot = []
        for i in range(n + 1): u = i / n; w = .32 * math.sin(u * 44) + .1 * math.sin(u * 19); z = z0 + (z1 - z0) * u; top.append(bm.verts.new((-27.2 + w * .8, -z, 26.4))); bot.append(bm.verts.new((-27.2 + w * 1.15, -z, .12)))
        for i in range(n): bm.faces.new([top[i], top[i + 1], bot[i + 1], bot[i]])
    o = bl._mesh('curt', go)
    if sum(f.normal.x for f in o.data.polygons) < 0: o.data.flip_normals()
    finish(o, drape, 'room', smooth=True)
curtain(15.6, 19.4); solid(-28, -26.8, 0, 26, 15.5, 19.5); cyl('crod', -27.2, 26.5 - 19.5, 26.5 + 19.5, 0, .09, brass, axis='z', col=False)
write_geo(os.path.join(HERE, '..', 'src', 'levels', 'house', 'living.geo.json'))
print('GEO', len(STATICS), 'statics', len(MOVERS), 'movers', len(PROPS), 'props', {k: len(v) for k, v in GROUP.items()})
for g in ('room', 'decor'): join_group(g)
o = join_group('glass'); o.name = 'glass'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'living.blend'))
for o in bpy.data.objects: print(o.name, o.type, len(o.data.polygons) if o.type == 'MESH' else '')
