"""Builds the dining room: geometry, colliders, moving parts, loose props. Usage: python dining.py
Route: start door (right) > chair > table > cake stand > flower door > lamp > bar > glide > sideboard > lantern > cabinet > slide > exit."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bl
reset(); pi = math.pi; T = 7.2; BAR = 9.35; SIDE = 6.5; CAB = 15.5
OUT = os.path.join(HERE, '..', '.cache', 'build'); os.makedirs(OUT, exist_ok=True)
def solid(x0, x1, y0, y1, z0, z1, **k): collide(type='box', pos=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half=((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), **k)
def solidc(x, y0, y1, z, r, **k): collide(type='cyl', pos=(x, (y0 + y1) / 2, z), half=[r, (y1 - y0) / 2, r], r=r, **k)

# ---- materials -----------------------------------------------------------
wall = mat('wall', (.80, .775, .735), .85, tex='white_plaster_02', size=16, flat=True, normal=.12)
blue = mat('bluewall', (.30, .40, .42), .85, tex='white_plaster_02', size=16, flat=True, normal=.12)
ceil = mat('ceil', (.86, .85, .83), .9)
floor = mat('floor', tex='herringbone_parquet', size=26, tint=(.92, .82, .72))
oak = mat('oak', tex='oak_veneer_01', size=14, tint=(.9, .78, .64)); walnut = mat('walnut', tex='oak_veneer_01', size=14, tint=(.42, .27, .18))
marble = mat('marble', tex='white_marble', size=24, rough=.14, rough_mul=1, normal=0)
white = mat('white', (.82, .81, .79), .35); black = mat('black', (.018, .018, .02), .38, .2)
steel = mat('steel', (.62, .61, .6), .27, 1); silver = mat('silver', (.88, .87, .85), .12, 1); brass = mat('brass', (.78, .56, .27), .22, 1)
glass = mat('glass', (.94, .98, .97), .03, alpha=.14)
led = mat('led', (1, .9, .75), .5, emit=(1, .78, .52), power=14); lampglow = mat('lampglow', (1, .95, .85), .5, emit=(1, .8, .56), power=18)
linen = mat('linen', (.72, .67, .58), .95); drape = mat('drape', (.73, .68, .59), .93); cloth = mat('cloth', (.84, .81, .75), .95); terra = mat('terra', (.70, .33, .22), .95); paper = mat('paper', (.9, .88, .83), .8)
ceramic = mat('ceramic', (.86, .84, .8), .18, coat=.4); sage = mat('sage', (.42, .5, .42), .3, coat=.3); clay = mat('clay', (.62, .34, .23), .6); rose = mat('rose', (.75, .42, .38), .35)
icing = mat('icing', (.93, .88, .82), .5, coat=.2); berry = mat('berry', (.55, .04, .07), .22, coat=.6); sponge = mat('cake', (.80, .58, .30), .95); leaf = mat('leaf', (.13, .26, .09), .6); moss = mat('moss', (.07, .13, .045), .95)
petals = [mat('petal%d' % i, c, .7) for i, c in enumerate(((.86, .52, .50), (.90, .80, .66), (.88, .86, .82), (.72, .28, .30), (.85, .60, .30)))]
rubber = mat('rubber', (.05, .05, .055), .8)

# ---- room shell ----------------------------------------------------------
box('floor', -28, 28, -1, 0, -20, 26, floor, bevel=0); box('ceiling', -28, 28, 27, 28, -20, 20, ceil, bevel=0)
box('wall_back', -29, 29, -1, 28, -21, -20, blue, bevel=0); box('wall_left', -29, -28, -1, 28, -20, 20, wall, bevel=0)
for a, b in ((-28, 10), (17, 21.6), (27, 28)): box('wall_f', a, b, -1, 28, 20, 21, wall, bevel=0)
for a, b in ((10, 17), (21.6, 27)): box('wall_ft', a, b, 21, 28, 20, 21, wall, bevel=0)
box('wall_rb', 28, 29, -1, 28, -20, -12, wall, bevel=0); box('wall_rf', 28, 29, -1, 28, 17, 20, wall, bevel=0)
box('wall_rl', 28, 29, -1, .5, -12, 17, wall, bevel=0); box('wall_rt', 28, 29, 24.5, 28, -12, 17, wall, bevel=0)
collide(type='box', pos=(28.5, 12, 2.5), half=(.6, 13, 15))
for z in (-12, -4.75, 2.5, 9.75, 17): box('mull', 27.9, 28.6, .5, 24.5, z - .22, z + .22, black, bevel=.02, col=False)
for y in (.5, 24.3): box('rail', 27.9, 28.6, y - .2, y + .2, -12, 17, black, bevel=.02, col=False)
for a, b in ((10, 17), (21.6, 27)):
    for x in (a, b): box('dframe', x - .22, x + .22, 0, 21.2, 19.6, 20.2, black)
    box('dtop', a - .2, b + .2, 20.8, 21.3, 19.6, 20.2, black, col=False)
box('skirt1', -28, 9.8, 0, 1, 19.85, 20, white); box('skirt2', 17.2, 21.4, 0, 1, 19.85, 20, white); box('skirt3', -28, -27.85, 0, 1, 4.5, 20, white); box('skirt4', -24, 19.8, 0, 1, -20, -19.85, white)
for z in (-10, 11): box('slot', -24, 24, 26.93, 26.99, z - .25, z + .25, led, bevel=0, col=False)
for x in (-24, -15, -6, 3, 12, 21): box('batten', x - .1, x + .1, 0, 27, -20, -19.9, blue, bevel=.03, col=False) # panelled feature wall
# the glass door we came in by, closed behind us
box('dgi', 10.3, 16.7, .4, 20.6, 19.85, 19.93, glass, group='glass', bevel=0, col=False); collide(type='box', pos=(13.5, 10.4, 19.9), half=(3.5, 10.4, .15))
for q in ((10.1, 10.4, 0, 20.8), (16.6, 16.9, 0, 20.8), (13.3, 13.7, 0, 20.8), (10.1, 16.9, 0, .5), (10.1, 16.9, 20.4, 20.8)): box('df', q[0], q[1], q[2], q[3], 19.75, 20.03, black, bevel=.02, col=False)
s0 = len(STATICS); box('ex', 21.9, 26.7, .5, 20.4, 19.86, 19.94, glass, group='m', bevel=0, col=False)
for q in ((21.8, 22.1, 0, 20.8), (26.5, 26.8, 0, 20.8), (21.8, 26.8, 0, .5), (21.8, 26.8, 20.4, 20.8), (24.15, 24.45, 0, 20.8)): box('df', q[0], q[1], q[2], q[3], 19.75, 20.03, black, group='m', bevel=.02, col=False)
solid(21.8, 26.8, 0, 20.8, 19.72, 20.05); mover('m', 'exit_door', (24.3, 10.4, 19.9), s0)
# a few steps of hallway beyond the exit, so you walk out into light and never off the edge
box('hall_l', 20.9, 21.4, 0, 21.2, 21, 25.5, wall, bevel=0); box('hall_r', 27.2, 27.7, 0, 21.2, 21, 25.5, wall, bevel=0); box('hall_e', 20.9, 27.7, 0, 21.2, 25.3, 25.9, blue, bevel=0); box('hall_c', 20.9, 27.7, 21, 21.4, 21, 25.9, ceil, bevel=0); box('hall_s', 22.3, 26.3, 20.93, 20.98, 23, 23.4, led, bevel=0, col=False)
box('rug', -18, 18.5, 0, .1, -8.4, 8.4, linen, bevel=.05)

# ---- table ----------------------------------------------------------------
box('tabletop', -14, 14, T - .55, T - .06, -4.5, 4.5, oak, bevel=.06, col=False); solid(-14, 14, T - .55, T, -4.5, 4.5, tag='soft', friction=.8)
box('cloth', -13.7, 13.7, T - .07, T, -4.2, 4.2, cloth, bevel=.02, col=False); box('runner', -13.7, 13.7, T, T + .012, -1.5, 1.5, terra, bevel=0, col=False)
for x in (-14.02, 14.02): pass
for x in (-11, 11): box('leg', x - .35, x + .35, 0, T - .5, -3.6, 3.6, oak, bevel=.1)
box('stretch', -10.6, 10.6, 1.4, 1.9, -.25, .25, oak, bevel=.05)

# ---- 1. the heavy chair -----------------------------------------------------
def seat(x0, m='m', face=1, z=0, seatm=terra):
    """A chair whose back is on its +x side (face=1). x0: front edge of the seat."""
    X = lambda v: x0 + v if face > 0 else x0 + 4.5 - v
    def b(n, a, c, *r, **k): box(n, min(X(a), X(c)), max(X(a), X(c)), *r, group=m, **k)
    b('seat', 0, 4.05, 3.15, 3.5, z - 2.2, z + 2.2, walnut, bevel=.1, tag='soft'); b('pad', .1, 3.95, 3.45, 3.6, z - 2.1, z + 2.1, seatm, bevel=.07, tag='soft')
    b('back', 4.05, 4.5, 3.2, 10.2, z - 2.2, z + 2.2, walnut, bevel=.12); b('bpad', 3.93, 4.08, 5.2, 9.9, z - 1.9, z + 1.9, seatm, bevel=.06, col=False)
    for u in (.3, 4.25):
        for v in (-1.95, 1.95): b('cl', u - .2, u + .2, 0, 3.2, z + v - .2, z + v + .2, walnut, bevel=.05)
    b('cr', 4.12, 4.38, .5, .8, z - 1.9, z + 1.9, walnut, bevel=.05)
s0 = len(STATICS); seat(11)
for z in (-1.6, 1.6): tube('loop', [(15.42, .95, z - .35), (15.61, .95, z - .3), (15.61, .95, z + .3), (15.42, .95, z + .35)], .07, brass, group='m'); solid(15.4, 15.66, .87, 1.03, z - .4, z + .4)
mover('m', 'chair', (13.25, 0, 0), s0)
box('st1', 17, 19.4, 0, 1.2, 4, 5.4, oak, bevel=.06, friction=.9); box('st2', 17, 19.4, 0, 2.35, 2.6, 4, oak, bevel=.06, friction=.9); box('st3', 17.1, 19.3, 1.2, 1.24, 4.1, 5.35, rubber, bevel=0, col=False); box('st4', 17.1, 19.3, 2.35, 2.39, 2.7, 3.95, rubber, bevel=0, col=False)
for x in (-7.5, .2, 6.6): # chairs along the window side stay pushed in; their backs stand clear of the table
    for sz in (-1, 1):
        g = GROUP.pop('room', []); n0 = len(STATICS); seat(0, 'room', 1, 0, sage if (x + sz) % 2 > 1 else linen); new = GROUP.pop('room'); GROUP['room'] = g
        for o in new:
            o.matrix_world = Matrix.Translation(P(x, 0, sz * 5.2)) @ Matrix.Rotation(-sz * pi / 2, 4, 'Z') @ Matrix.Translation(P(-2.25, 0, 0)) @ o.matrix_world; g.append(o)
        for c in STATICS[n0:]:
            px, py, pz = c['pos']; hx, hy, hz = c['half']; c['pos'] = [x - pz * sz, py, sz * 5.2 + (px - 2.25) * sz]; c['half'] = [hz, hy, hx]; c.pop('tag', None)
# the napkin that rolls out into a ramp (off until it is unrolled)
ang = math.atan2(3.6, 4.7); L = math.hypot(3.6, 4.7) + .1
q = [0, 0, -math.sin(ang / 2), math.cos(ang / 2)]
MOVERS['ramp'] = dict(name='ramp', pos=[16.3 - .1 * math.sin(ang), 5.4 - .1 * math.cos(ang) + .02, -1.4], quat=q, tag='ramp', colliders=[dict(type='box', pos=[0, 0, 0], half=[L / 2, .1, .95], friction=.9)])

# ---- 2. plates, cake knife, cake stand, menu card -----------------------------
def plates(x, z, r, n, dy, m1=ceramic, m2=sage):
    for i in range(n): lathe('pl', [(0, .02), (r * .55, .02), (r * .6, .0), (r, .12 + dy * .4), (r, .16 + dy * .4), (r * .62, .07), (0, .06)], (x, T + i * dy, z), m1 if i % 3 else m2)
    cyl('plt', x, T + n * dy - .02, T + n * dy + .03, z, r * .97, m1, bevel=.02, col=False); solidc(x, T, T + n * dy + .03, z, r, tag='soft', friction=.9)
plates(12.4, .1, 1.05, 14, .15); plates(10.5, .1, .85, 8, .13, ceramic, rose)
s0 = len(STATICS); box('kb', 6.2, 10.9, T + .54, T + .66, 1.95, 3.25, silver, group='m', bevel=.05, col=False); box('kh', 10.9, 13.2, T + .5, T + .7, 2.05, 3.15, walnut, group='m', bevel=.09, col=False)
for x in (11.4, 12.7): cyl('riv', x, T + .69, T + .72, 2.6, .1, brass, group='m', bevel=.01, col=False)
solid(6.2, 13.2, T + .52, T + .68, 1.95, 3.25, friction=.9); mover('m', 'knife', (9.7, T + .6, 2.6), s0)
bpy.ops.mesh.primitive_torus_add(major_radius=.36, minor_radius=.1, major_segments=48, minor_segments=14, location=P(9.7, T + .27, 2.6), rotation=(pi / 2, 0, 0)); o = bpy.context.object; o.scale = (1, .58, 5.2); finish(o, brass, 'room', smooth=True) # napkin ring
solid(9.45, 9.95, T, T + .4, 2.1, 3.1)
CS = (7.4, -2.1)
lathe('stand', [(0, 0), (.82, 0), (.82, .08), (.5, .22), (.2, .6), (.16, 1.2), (.3, 1.5), (.16, 1.8), (.16, 4.2), (.5, 4.72), (1.9, 4.86), (2.0, 5.02), (1.9, 5.0), (0, 4.98)], (CS[0], T, CS[1]), ceramic); solidc(CS[0], T, T + .2, CS[1], .8); solidc(CS[0], T, T + 4.7, CS[1], .3); solidc(CS[0], T + 4.72, T + 5, CS[1], 2.0, tag='soft', friction=.9)
for i in range(7): # a border of strawberries, open where you land
    a = pi * (.5 + (i + .5) / 7) ; x, z = CS[0] + 1.68 * math.cos(a + pi / 2), CS[1] - 1.68 * abs(math.sin(a + pi / 2)) if 0 else CS[1] + 1.68 * math.sin(a + pi / 2)
    if z < CS[1] - .1: lathe('berry', [(0, 0), (.1, .04), (.21, .22), (.2, .36), (.1, .43), (0, .44)], (x, T + 5, z), berry, seg=20); solidc(x, T + 5, T + 5.38, z, .17)
for i in range(4): # menu card: four panels that fold up like a fan
    s0 = len(STATICS); a = [-5.4, -2.7, 0, 2.7][i]; box('mc', 4.34, 4.46, T, T + 7, a, a + 2.7, paper, group='m', bevel=.02); box('mcl', 4.3, 4.34, T + .5, T + 6.5, a + .3, a + 2.4, rose if i % 2 else sage, group='m', bevel=0, col=False); box('mcr', 4.27, 4.31, T + .7, T + 6.3, a + .5, a + 2.2, paper, group='m', bevel=0, col=False)
    box('mcb', 4.46, 4.49, T + .5, T + 6.5, a + .3, a + 2.4, rose if i % 2 else sage, group='m', bevel=0, col=False); mover('m', f'card{i}', (4.4, T, a), s0)

# ---- 3. flower door ----------------------------------------------------------
import random; R = random.Random(4)
s0 = len(STATICS); cyl('tray', 0, T + .005, T + .12, 0, 3.45, walnut, group='m', bevel=.04, tag='tray'); cyl('trayi', 0, T + .115, T + .128, 0, 3.2, silver, group='m', bevel=0, col=False); cyl('post', 0, T + .1, T + 5.7, 0, .2, brass, group='m', bevel=.05)
for k in range(4):
    a = pi / 4 + k * pi / 2; c, s = math.cos(a), math.sin(a)
    for nm, r0, r1, y0, y1, h, m1 in (('sail', .25, 3.3, .35, 5.4, .035, cloth), ('sailb', .2, 3.36, 5.4, 5.5, .06, brass), ('saila', .2, 3.36, .25, .35, .06, brass), ('sailc', 3.3, 3.38, .1, 5.55, .06, brass)):
        o = box(nm, r0, r1, T + y0, T + y1, -h, h, m1, group='m', bevel=.02, col=False); o.matrix_world = Matrix.Rotation(a, 4, 'Z') @ o.matrix_world
    collide(type='box', pos=(1.75 * c, T + 2.8, -1.75 * s), half=(1.63, 2.75, .07), quat=[0, math.sin(a / 2), 0, math.cos(a / 2)])
mover('m', 'tray', (0, T, 0), s0)
def flower(at, out, r, m1):
    """A little ruffled rose at `at`, facing `out` (game axes)."""
    q = Vector((0, 0, 1)).rotation_difference(P(*out)); spin = R.uniform(0, 6)
    def go(bm):
        for n, w, tilt, lift in ((6, .62, .35, 0), (5, .5, .85, .03), (4, .36, 1.25, .06)):
            for k in range(n):
                a = spin + n * .7 + k * 2 * pi / n; c, s_ = math.cos(a), math.sin(a); rows = []
                for t, wid in ((.08, .25), (.6, 1), (1, .62)):
                    d = r * t * math.cos(tilt * t) * (1 if n == 6 else .8); h = r * (t * math.sin(tilt * t) + lift - (.12 if t == 1 and n == 6 else 0)); hw = r * w * wid
                    rows.append([bm.verts.new(q @ Vector((c * d - s_ * hw * u, s_ * d + c * hw * u, h + r * .1 * u * u))) for u in (-1, 0, 1)])
                for x, y in zip(rows, rows[1:]):
                    for u in range(2): bm.faces.new([x[u], y[u], y[u + 1], x[u + 1]])
    finish(bl._mesh('fl', go, at), m1, 'flora', smooth=True)
def leaves(sz):
    def go(bm):
        for _ in range(4200):
            a = math.radians(R.uniform(39.5, 140.5)); c, s_ = math.cos(a), math.sin(a) * sz; k = R.random()
            if k < .4: at, out = (3.6 * c, R.uniform(.05, 5.6), 3.6 * s_), Vector((-c, .3, -s_))
            elif k < .6: rr = R.uniform(3.6, 5.05); at, out = (rr * c, 5.6, rr * s_), Vector((0, 1, 0))
            elif k < .86: at, out = (5.06 * c, R.uniform(.05, 5.6), 5.06 * s_), Vector((c, .3, s_))
            else: e = R.choice((40, 140)); a = math.radians(e); rr = R.uniform(3.6, 5.08); at, out = (rr * math.cos(a), R.uniform(.05, 5.6), rr * math.sin(a) * sz), Vector((1 if e == 40 else -1, .25, -.7 * sz))
            o = P(*(out + Vector([R.uniform(-.7, .7) for _ in range(3)]))).normalized(); u = o.orthogonal().normalized(); u = (Matrix.Rotation(R.uniform(0, 6.3), 3, o) @ u); v = o.cross(u); L = R.uniform(.16, .3); b = P(*at)
            q = [bm.verts.new(b + x) for x in (u * -L * .5, v * L * .34 + o * .05, u * L * .7 + o * .1, v * -L * .34 + o * .05)]; bm.faces.new(q)
    finish(bl._mesh('lv', go, (0, T, 0)), leaf, 'flora')
for sz in (-1, 1): # clipped hedges round the turntable, out past the table edge
    for k in range(5):
        a = math.radians(50 + 20 * k); c, s = math.cos(a), math.sin(a) * sz; collide(type='box', pos=(4.32 * c, T + 2.8, 4.32 * s), half=(.72, 2.8, .82), quat=[0, math.sin(-a * sz / 2), 0, math.cos(-a * sz / 2)])
    solid(-3.3, 3.3, T, T + 5.6, sz * 4.4 - (0 if sz > 0 else .75), sz * 4.4 + (.75 if sz > 0 else 0))
    def hedge(bm, sz=sz):
        N = 26; H = 16; ins, out = [], []
        for i in range(N + 1):
            a = math.radians(40 + 100 * i / N); c, s = math.cos(a), math.sin(a) * sz
            for lst, r in ((ins, 3.62), (out, 5.05)): lst.append([bm.verts.new((r * c + R.uniform(-.05, .05), -(r * s) + R.uniform(-.05, .05), 5.6 * j / H + R.uniform(-.04, .04))) for j in range(H + 1)])
        for i in range(N):
            for j in range(H): bm.faces.new([ins[i][j], ins[i + 1][j], ins[i + 1][j + 1], ins[i][j + 1]]); bm.faces.new([out[i][j], out[i][j + 1], out[i + 1][j + 1], out[i + 1][j]])
            bm.faces.new([ins[i][H], ins[i + 1][H], out[i + 1][H], out[i][H]]); bm.faces.new([ins[i][0], out[i][0], out[i + 1][0], ins[i + 1][0]])
        for i in (0, N):
            for j in range(H): bm.faces.new([ins[i][j], ins[i][j + 1], out[i][j + 1], out[i][j]])
    finish(bl._mesh('hedge', hedge, (0, T, 0)), moss, 'decor', smooth=True)
    leaves(sz)
    for i in range(130):
        a = math.radians(R.uniform(39, 141)); c, s = math.cos(a), math.sin(a) * sz; k = R.random()
        if k < .38: x, z, y, o = 3.6 * c, 3.6 * s, T + R.uniform(.3, 5.4), (-c, .25, -s)
        elif k < .52: rr = R.uniform(3.7, 5); x, z, y, o = rr * c, rr * s, T + 5.62, (R.uniform(-.3, .3), 1, R.uniform(-.3, .3))
        elif k < .68: e = R.choice((40, 140)); a = math.radians(e); rr = R.uniform(3.8, 4.95); x, z, y, o = rr * math.cos(a), rr * math.sin(a) * sz, T + R.uniform(.3, 5.4), (.8 if e == 40 else -.8, .2, -.6 * sz)
        else: x, z, y, o = 5.08 * c, 5.08 * s, T + R.uniform(.3, 5.4), (c, .25, s)
        flower((x, y, z), o, R.uniform(.26, .5), R.choice(petals))

# ---- settings and food along the edges ------------------------------------------
def goblet(x, z, h=2.2): lathe('gob', [(0, 0), (.42, 0), (.42, .04), (.07, .12), (.05, h * .45), (.16, h * .5), (.42, h * .68), (.44, h * .85), (.37, h), (.34, h), (.4, h * .84), (.38, h * .7), (.1, h * .53), (0, h * .52)], (x, T, z), glass, group='glass'); solidc(x, T, T + h, z, .42)
for x, sz in ((-8.0, 1), (-11.4, -1), (-7.2, -1)):
    z = sz * 3.35; lathe('dish', [(0, .02), (.6, .02), (.65, 0), (.95, .12), (.96, .16), (.66, .06), (0, .05)], (x, T, z), ceramic); solidc(x, T, T + .1, z, .9); goblet(x + 1.5, z + sz * .3)
    for dx in (-1.3, -1.6): box('cut', x + dx - .05, x + dx + .05, T, T + .05, z - .8, z + .8, silver, bevel=.02, col=False)
# tall pedestal with a dish on top: the first treasure
lathe('ped', [(0, 0), (.7, 0), (.72, .1), (.3, .4), (.18, 1.4), (.26, 1.7), (.18, 2.1), (.3, 3.1), (.95, 3.35), (1, 3.5), (.9, 3.44), (0, 3.4)], (-10.6, T, 3.3), silver); solidc(-10.6, T, T + .3, 3.3, .65); solidc(-10.6, T, T + 3.2, 3.3, .3); solidc(-10.6, T + 3.15, T + 3.45, 3.3, 1.0, tag='soft')
model('wine_bottles_01', 2.2, 0, -30, height=3, col=None) if 0 else None
model('croissant', 11.6, T, 0, height=.8, col=None) if 0 else None
lathe('bread', [(0, 0), (.9, 0), (1.15, .3), (1.05, .75), (.6, 1.05), (0, 1.12)], (9.2, T, -3.6), sponge) if 0 else None

# ---- 4. lamp that swings, bar, drawbridge -----------------------------------------
s0 = len(STATICS); LY = 8.3; lathe('lampd', [(0, .02), (1.28, .02), (1.3, -.04), (1.28, -.12), (1.1, -.14), (1.06, -.09), (0, -.09)], (-16.8, LY, 0), brass, group='m'); cyl('lampg', -16.8, LY - .13, LY - .09, 0, 1.05, lampglow, group='m', bevel=0, col=False)
solidc(-16.8, LY - .14, LY + .02, 0, 1.3, friction=.95, tag='lamp'); cyl('lampr', -16.8, LY, 26.6, 0, .045, black, group='m', bevel=0, col=False, seg=12); solidc(-16.8, LY, 26, 0, .06)
mover('m', 'lamp', (-16.8, LY, 0), s0); cyl('rose', -16.8, 26.4, 27, 0, .5, brass, col=False)
for x, y, r in ((-6.5, 16.6, 1.7), (7.5, 17.4, 1.7)): lathe('lampx', [(0, .02), (r, .02), (r + .02, -.05), (r, -.14), (r * .8, -.16), (r * .78, -.1), (0, -.1)], (x, y, 0), brass, col=1); cyl('lxg', x, y - .15, y - .1, 0, r * .77, lampglow, bevel=0, col=False); cyl('lxr', x, y, 27, 0, .04, black, bevel=0, col=False, seg=12); solidc(x, y, 26, 0, .06); cyl('lxt', x, 26.5, 27, 0, .45, brass, col=False)
box('bar', -28, -23.25, .7, BAR - .25, -4.3, 4.3, walnut, bevel=.05, col=False); box('bark', -28, -23.6, 0, .7, -4.1, 4.1, black, bevel=0, col=False); box('bart', -28, -23.1, BAR - .28, BAR, -4.5, 4.5, marble, bevel=.05, col=False); solid(-28, -23.15, 0, BAR, -4.45, 4.45, tag='soft')
for i in range(4): box('bf', -23.28, -23.18, .95, BAR - .45, -4.2 + i * 2.1 + .04, -2.1 + i * 2.1 - .04, walnut, bevel=.03, col=False); box('bh', -23.18, -23.08, 5.2, 7.2, -2.35 + i * 2.1 - .3 * (i % 2 * 2 - 1) - .04, -2.35 + i * 2.1 - .3 * (i % 2 * 2 - 1) + .04, brass, bevel=.03, col=False)
box('barm', -27.98, -27.85, 11, 20, -4, 4, silver, bevel=.02, col=False); box('barmf', -28, -27.88, 10.9, 20.1, -4.1, 4.1, brass, bevel=.03, col=False)
def bottle(x, z, h, m1): lathe('btl', [(0, 0), (.42, 0), (.45, .06), (.45, h * .55), (.36, h * .66), (.15, h * .76), (.14, h * .95), (.18, h * .96), (.18, h), (0, h)], (x, BAR, z), m1); solidc(x, BAR, BAR + h, z, .45)
gl_g = mat('bottleg', (.05, .16, .09), .08, coat=.6); gl_a = mat('bottlea', (.42, .19, .05), .08, coat=.6)
bottle(-27.3, 3.4, 3.4, gl_g); bottle(-27.35, 2.3, 2.8, gl_a); bottle(-27.3, -.6, 3.1, sage)
s0 = len(STATICS); LB = math.hypot(23.15 - 13.6, BAR - T); box('dr', 0, LB, -.16, 0, -.95, .95, oak, group='m', bevel=.05, tag='ramp', friction=.95)
for i in range(9): box('drs', .7 + i * 1.1, .85 + i * 1.1, 0, .03, -.8, .8, brass, group='m', bevel=.01, col=False)
mover('m', 'draw', (0, 0, 0), s0); MOVERS['draw']['pos'] = [-23.15, BAR, 3]; bpy.data.objects['draw'].location = P(-23.15, BAR, 3)

# ---- 5/6. sideboard, record player, lantern, cabinet ------------------------------
box('sbt', -8, 15.7, SIDE - .3, SIDE, -20, -16.2, walnut, bevel=.06, col=False); box('sbb', -7.8, 15.5, 1.6, SIDE - .3, -20, -16.35, walnut, bevel=.03, col=False); solid(-8, 15.7, 1.5, SIDE, -20, -16.2, tag='soft')
for i in range(6): box('sbf', -7.75 + i * 3.88 + .03, -7.75 + (i + 1) * 3.88 - .03, 1.7, SIDE - .4, -16.4, -16.28, walnut, bevel=.03, col=False, rot=True); 
for x in (-7, 3.85, 14.7):
    for z in (-19.3, -17): box('sbl', x - .12, x + .12, 0, 1.6, z - .12, z + .12, brass, bevel=.02)
box('spk', 9.5, 11.3, SIDE, SIDE + 3.55, -19.7, -18.1, walnut, bevel=.08, tag='soft'); cyl('spk1', 10.4, SIDE + 1.1, SIDE + 1.1 + .06, -18.08, .62, black, axis='z', bevel=.02, col=False); cyl('spk2', 10.4, SIDE + 2.5, SIDE + 2.56, -18.08, .34, black, axis='z', bevel=.02, col=False)
box('rec', 4.6, 8.4, SIDE, SIDE + .75, -19.6, -18.0, walnut, bevel=.08, tag='soft') if 0 else None
lathe('vase', [(0, 0), (.62, 0), (.7, .08), (.95, .9), (.9, 1.7), (.42, 2.5), (.36, 2.9), (.46, 3.15), (.38, 3.12), (.29, 2.9), (0, 2.6)], (-6.6, SIDE, -19.0), sage, col=1); lathe('vase2', [(0, 0), (.5, 0), (.8, .5), (.7, 1.1), (.3, 1.5), (.35, 1.7), (.25, 1.68), (0, 1.3)], (-5.0, SIDE, -19.2), clay, col=1)
s0 = len(STATICS); LX, LZ = 17.9, -17.6
cyl('gon', LX, SIDE - .25, SIDE, LZ, 1.8, walnut, group='m', bevel=.06, col=False); solidc(LX, SIDE - .25, SIDE, LZ, 1.8, friction=.95, tag='lantern'); cyl('bur', LX, SIDE, SIDE + .55, LZ, .3, brass, group='m', bevel=.06)
for k in range(4): a = pi / 4 + k * pi / 2; tube('lr', [(LX + 1.7 * math.cos(a), SIDE, LZ + 1.7 * math.sin(a)), (LX + 1.75 * math.cos(a), SIDE + 2, LZ + 1.75 * math.sin(a)), (LX + 1.5 * math.cos(a), SIDE + 3.9, LZ + 1.5 * math.sin(a))], .04, brass, group='m'); solidc(LX + 1.72 * math.cos(a), SIDE, SIDE + 3.9, LZ + 1.72 * math.sin(a), .07)
bpy.ops.mesh.primitive_torus_add(major_radius=1.5, minor_radius=.05, major_segments=56, minor_segments=8, location=P(LX, SIDE + 3.9, LZ)); finish(bpy.context.object, brass, 'm', smooth=True); solidc(LX, SIDE + 3.9, SIDE + 8, LZ, 1.7)
mover('m', 'lantern', (LX, SIDE, LZ), s0)
box('cab', 20.05, 27.98, .7, CAB - .25, -20, -14.15, blue, bevel=.03, col=False); box('cabk', 20.3, 28, 0, .7, -20, -14.5, black, bevel=0, col=False); box('cabt', 20, 28, CAB - .28, CAB, -20, -14, oak, bevel=.05, col=False); solid(20, 28, 0, CAB, -20, -14, tag='soft')
for i in range(2):
    a = 20.1 + i * 3.95; box('cg', a + .08, a + 3.87, .95, CAB - .5, -14.12, -14.04, blue, bevel=.03, col=False); box('cgi', a + .5, a + 3.45, 6.4, CAB - .95, -14.05, -14.02, black, bevel=0, col=False); box('ch', a + (3.45 if i == 0 else .22), a + (3.65 if i == 0 else .42), 4.6, 5.9, -14.02, -13.9, brass, bevel=.03, col=False)
box('hat', 25.9, 27.7, CAB, CAB + 3.5, -19.8, -18, terra, bevel=.08, tag='soft'); box('hatl', 25.82, 27.78, CAB + 3.05, CAB + 3.52, -19.88, -17.92, rose, bevel=.05, col=False); box('hatr', 26.7, 26.9, CAB + .02, CAB + 3.54, -19.9, -17.9, linen, bevel=.02, col=False)
# ---- 7. the runner down to the floor ------------------------------------------------
th = math.atan2(CAB, 22); SL = math.hypot(CAB, 22) + .2; n = (0, math.cos(th), math.sin(th)); q = [math.sin(th / 2), 0, 0, math.cos(th / 2)]
MOVERS['slide'] = dict(name='slide', pos=[24, CAB / 2 - .15 * n[1], -3 - .15 * n[2]], quat=q, tag='slip', colliders=[dict(type='box', pos=[0, 0, 0], half=[2.05, .15, SL / 2], friction=.1)] + [dict(type='box', pos=[sx * 2.1, .55, 0], half=[.12, .6, SL / 2], tag='rail', friction=.05) for sx in (-1, 1)])
for i in range(5):
    s0 = len(STATICS); bpy.ops.mesh.primitive_torus_add(major_radius=.42, minor_radius=.15, major_segments=40, minor_segments=14, location=P(0, .55, 0), rotation=(0, pi / 2, 0)); finish(bpy.context.object, [brass, silver][i % 2], 'm', smooth=True); collide(type='cyl', pos=(0, .5, 0), half=[.5, .5, .5], r=.5); mover('m', f'ring{i}', (0, 0, 0), s0); MOVERS[f'ring{i}']['pos'] = [24, -20, -10 + i]; bpy.data.objects[f'ring{i}'].location = P(24, -20, 0)

# ---- loose things to push about ----------------------------------------------------
def fruit(a, n, x, z, h, mass, **k): prop(model(a, x, T + .02, z, height=h, group='f', col=None), n, mass, **k)
fruit('lemon', 'lemon1', 11.0, 3.9 - .1, .62, 1.1); fruit('food_lime_01', 'lime1', -6.0, 1.9, .52, .7); fruit('food_lime_01', 'lime2', -9.0, -1.8, .5, .7)
# ---- decor ---------------------------------------------------------------------------
model('potted_plant_04', 24.6, 0, 12.4, height=13, col=None) if 0 else None
model('potted_plant_04', -24.5, 0, 14.5, height=13, col=None, ry=1.7); solidc(-24.5, 0, 4, 14.5, 2)
model('potted_plant_04', -23.5, 0, -15.8, height=15, col=None, ry=.4); solidc(-23.5, 0, 4, -15.8, 2)
for a, n, h in (('seadogs_compass', 'art_compass', .8), ('lambis_shell', 'art_shell', .8), ('Camera_01', 'art_camera', .95)):
    if not os.path.isdir(f'{PH}/models/{a}'): print('MISSING', a); continue
    o = model(a, 0, 0, 0, height=h, group='f', col=None); o.name = n; GROUP['f'].remove(o); c, _ = bounds(o); o.data.transform(Matrix.Translation(-(P(*c)))); o.location = P(0, -30, 0); o['kind'] = 'art'

# a big calm abstract picture over the sideboard: shapes only
box('art0', -4.2, 6.2, 11.2, 18.8, -19.9, -19.72, paper, bevel=.02, col=False)
for q in ((-4.35, -4.2, 11.05, 18.95), (6.2, 6.35, 11.05, 18.95), (-4.35, 6.35, 11.05, 11.2), (-4.35, 6.35, 18.8, 18.95)): box('artf', q[0], q[1], q[2], q[3], -19.92, -19.62, brass, bevel=.02, col=False)
def disc(x, y, r, m1, d, a0=0, a1=2 * pi):
    def go(bm): v = [bm.verts.new((0, 0, 0))] + [bm.verts.new((r * math.cos(a0 + (a1 - a0) * i / 48), 0, r * math.sin(a0 + (a1 - a0) * i / 48))) for i in range(49)]; [bm.faces.new([v[0], v[i], v[i + 1]]) for i in range(1, 49)]
    finish(bl._mesh('disc', go, (x, y, -19.72 + d)), m1, 'room')
disc(-.4, 12.4, 3.1, terra, .01, 0, pi); disc(-.4, 12.4, 2.3, paper, .015, 0, pi); disc(-.4, 12.4, 1.6, rose, .02, 0, pi); disc(3.2, 16.2, 1.5, petals[4], .012); disc(-2.3, 16.6, .7, sage, .012); box('artl', -3.3, 5.3, 12.28, 12.4, -19.71, -19.69, blue, bevel=0, col=False)
# linen curtains gathered at both ends of the garden windows
def curtain(z0, z1):
    def go(bm):
        n = 90; top = []; bot = []
        for i in range(n + 1): u = i / n; w = .32 * math.sin(u * 44) + .1 * math.sin(u * 19); z = z0 + (z1 - z0) * u; top.append(bm.verts.new((27.3 + w * .8, -z, 25.6))); bot.append(bm.verts.new((27.3 + w * 1.15, -z, .12)))
        for i in range(n): bm.faces.new([top[i], bot[i], bot[i + 1], top[i + 1]])
    o = bl._mesh('curt', go)
    if sum(f.normal.x for f in o.data.polygons) > 0: o.data.flip_normals()
    finish(o, drape, 'room', smooth=True)
for a, b in ((-13.9, -10.2), (14.2, 18.4)): solid(26.95, 28, 0, 25, a, b)
curtain(-13.9, -10.2); curtain(14.2, 18.4); cyl('crod', 27.3, 25.75 - 16.4, 25.75 + 16.4, 2.4, .09, brass, axis='z', col=False)
write_geo(os.path.join(HERE, '..', 'src', 'levels', 'house', 'dining.geo.json'))
print('GEO', len(STATICS), 'statics', len(MOVERS), 'movers', len(PROPS), 'props', {k: len(v) for k, v in GROUP.items()})
for g in ('room', 'decor', 'flora'): join_group(g)
o = join_group('glass'); o.name = 'glass'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'dining.blend'))
for o in bpy.data.objects: print(o.name, o.type, len(o.data.polygons) if o.type == 'MESH' else '')
