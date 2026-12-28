"""Builds the bathroom and laundry: geometry, colliders, moving parts. Usage: python laundry.py
Route: door (front left) > soapy board > bath > boat > stone shelf with mirror > bubble > hatch > folding table > washing line > warm air > dryer > washing machine > exit (front right)."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bl
reset(); pi = math.pi
OUT = os.path.join(HERE, '..', '.cache', 'build'); os.makedirs(OUT, exist_ok=True)
def solid(x0, x1, y0, y1, z0, z1, **k): collide(type='box', pos=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half=((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), **k)
def solidc(x, y0, y1, z, r, **k): collide(type='cyl', pos=(x, (y0 + y1) / 2, z), half=[r, (y1 - y0) / 2, r], r=r, **k)
def qz(a): return [0, 0, math.sin(a / 2), math.cos(a / 2)]
def qx(a): return [math.sin(a / 2), 0, 0, math.cos(a / 2)]
R = random.Random(5)
RIM, WATER, TOP, SILL, TAB, FAR, HIGH = 6.0, 5.0, 7.2, 10.5, 8.0, 8.8, 12.2

# ---- materials ---------------------------------------------------------------
wall = mat('wall', (.74, .76, .76), .88, tex='white_plaster_02', size=16, flat=True, normal=.12); warmw = mat('warmwall', (.62, .57, .50), .88, tex='white_plaster_02', size=16, flat=True, normal=.12)
ceil = mat('ceil', (.84, .85, .85), .9); tile = mat('tile', tex='long_white_tiles', size=9, tint=(.62, .78, .76), rough=.2, rough_mul=1); floor = mat('floor', tex='white_plaster_02', size=20, tint=(.58, .59, .58), rough=.32, flat=True, normal=.15); grout = mat('grout', (.20, .21, .21), .8); lfloor = mat('lfloor', tex='laminate_floor_02', size=30, tint=(.70, .62, .54))
oak = mat('oak', tex='oak_veneer_01', size=14, tint=(.9, .78, .64)); walnut = mat('walnut', tex='oak_veneer_01', size=14, tint=(.42, .27, .18)); stone = mat('marble', tex='white_marble', size=24, rough=.14, rough_mul=1, normal=0)
white = mat('white', (.84, .84, .83), .3, coat=.3); enamel = mat('enamel', (.88, .88, .87), .1, coat=.8); black = mat('black', (.018, .018, .02), .38, .2); gloss = mat('gloss', (.012, .012, .014), .06, coat=1)
steel = mat('steel', (.62, .62, .62), .27, 1); silver = mat('silver', (.88, .88, .87), .12, 1); brass = mat('brass', (.78, .56, .27), .22, 1); rubber = mat('rubber', (.05, .05, .055), .8); glass = mat('glass', (.94, .98, .97), .03, alpha=.14)
led = mat('led', (1, .9, .75), .5, emit=(1, .74, .46), power=9); lampglow = mat('lampglow', (1, .95, .85), .5, emit=(1, .74, .48), power=12)
terry = mat('terry', tex='curly_teddy_natural', size=5, tint=(.92, .90, .86)); terryb = mat('terryb', tex='curly_teddy_natural', size=5, tint=(.36, .56, .60)); terryr = mat('terryr', tex='curly_teddy_natural', size=5, tint=(.88, .50, .36)); sock = mat('sock', tex='wool_boucle', size=3, tint=(.90, .62, .30)); sock2 = mat('sock2', tex='wool_boucle', size=3, tint=(.42, .60, .66)); sock3 = mat('sock3', tex='wool_boucle', size=3, tint=(.80, .42, .40))
ceramic = mat('ceramic', (.86, .84, .8), .18, coat=.4); sage = mat('sage', (.42, .5, .42), .3, coat=.3); terra = mat('terra', (.70, .33, .22), .5, coat=.2); mint = mat('mint', (.52, .72, .66), .25, coat=.5); butter = mat('butter', (.88, .70, .30), .28, coat=.5); rose = mat('rose', (.80, .46, .42), .28, coat=.5); paper = mat('paper', (.86, .81, .70), .85); bristle = mat('bristle', (.82, .72, .52), .8)
soapy = mat('soapy', (.80, .90, .92), .06, coat=1); drumm = mat('drum', (.70, .71, .72), .3, 1); hole = mat('hole', (.05, .05, .055), .6)

# ---- shell: bathroom on the left, laundry on the right ---------------------------
box('floor', -36, 0, -1, 0, -18, 24, floor, bevel=0); box('floorl', 0, 36, -1, 0, -18, 24, lfloor, group='lroom', bevel=0); box('ceiling', -36, 0, 26, 27, -18, 18, ceil, bevel=0); box('ceilingl', 0, 36, 26, 27, -18, 18, ceil, group='lroom', bevel=0)
box('wb', -37, -16, -1, 27, -19, -16.3, tile, bevel=0); box('wb2', -16, 0, -1, 27, -19, -18, wall, bevel=0); box('wbl', 0, 37, -1, 27, -19, -18, warmw, group='lroom', bevel=0)
box('wl0', -37, -34.3, -1, 27, -16.3, -9.5, tile, bevel=0); box('wl1', -37, -36, -1, 4, -9.5, 18, wall, bevel=0); box('wl2', -37, -36, 22, 27, -9.5, 18, wall, bevel=0); box('wl3', -37, -36, 4, 22, -9.5, -6, wall, bevel=0); box('wl4', -37, -36, 4, 22, 14, 18, wall, bevel=0); collide(type='box', pos=(-36.5, 13, 4), half=(.6, 14, 14))
box('wr1', 36, 37, -1, 5, -18, 18, warmw, group='lroom', bevel=0); box('wr2', 36, 37, 23, 27, -18, 18, warmw, group='lroom', bevel=0); box('wr3', 36, 37, 5, 23, -18, -8, warmw, group='lroom', bevel=0); box('wr4', 36, 37, 5, 23, 15, 18, warmw, group='lroom', bevel=0); collide(type='box', pos=(36.5, 13, 3), half=(.6, 14, 14))
for i in range(1, 6): box('gr', -36 + i * 6 - .03, -36 + i * 6 + .03, 0, .012, -7, 18, grout, bevel=0, col=False) # big modern floor slabs
for i in range(5): box('gr', -36, 0, 0, .012, -6 + i * 6 - .03, -6 + i * 6 + .03, grout, bevel=0, col=False)
def window(x, y0, y1, z0, z1, g):
    n = 3; e = .3
    for i in range(n + 1): z = z0 + (z1 - z0) * i / n; box('mull', x - .35, x + .35, y0, y1, z - .16, z + .16, black, group=g, bevel=.02, col=False)
    for y in (y0, y1): box('rail', x - .35, x + .35, y - .16, y + .16, z0, z1, black, group=g, bevel=.02, col=False)
window(-36.4, 4, 22, -6, 14, 'room'); window(36.4, 5, 23, -8, 15, 'lroom')
box('sill', -36, -35.2, 3.7, 4, -6.4, 14.4, stone, bevel=.05); box('sillr', 35.2, 36, 4.7, 5, -8.4, 15.4, oak, group='lroom', bevel=.05)
for a, b, g in ((-36, -33, 'room'), (-27, 0, 'room'), (0, 13.6, 'lroom'), (18.8, 36, 'lroom')): box('wf', a, b, -1, 27, 18, 19, wall if g == 'room' else warmw, group=g, bevel=0)
box('wft', -33, -27, 21, 27, 18, 19, wall, bevel=0); box('wftl', 13.6, 18.8, 21, 27, 18, 19, warmw, group='lroom', bevel=0)
# the glass door we came in by, closed behind us
def door(x0, x1, g, m='m'):
    box('dg', x0 + .2, x1 - .2, .5, 20.4, 17.86, 17.94, glass, group=m if m == 'm' else 'glass', bevel=0, col=False)
    for q in ((x0, x0 + .3, 0, 20.8), (x1 - .3, x1, 0, 20.8), (x0, x1, 0, .5), (x0, x1, 20.4, 20.8)): box('df', *q, 17.75, 18.03, black, group=m, bevel=.02, col=False)
door(-33, -27, 'room', 'room'); solid(-33, -27, 0, 21, 17.75, 18.1)
box('hall_b', -33.5, -26.5, 0, 21.2, 19.1, 19.4, wall, bevel=0, col=False)
s0 = len(STATICS); door(13.6, 18.8, 'lroom'); solid(13.6, 18.8, 0, 20.8, 17.72, 18.05); mover('m', 'exit_door', (16.2, 10.4, 17.9), s0)
for q in ((12.8, 13.3, 0, 21.2, 19, 23.4), (19.1, 19.6, 0, 21.2, 19, 23.4), (12.8, 19.6, 0, 21.2, 23.2, 23.8)): box('hall', *q, warmw, group='lroom', bevel=0)
box('hall_c', 12.8, 19.6, 21, 21.4, 19, 23.8, ceil, group='lroom', bevel=0); box('hall_s', 14, 18.4, 20.93, 20.98, 21, 21.4, led, group='lroom', bevel=0, col=False)
# wall between the two halves, with a glass door and, high up, the laundry hatch
for y0, y1, z0, z1 in ((-1, 27, -18, 4.9), (-1, SILL, 4.9, 8.1), (14, 27, 4.9, 8.1), (-1, 27, 8.1, 11.5), (20.5, 27, 11.5, 16.5), (-1, 27, 16.5, 18)):
    box('mid', -.5, 0, y0, y1, z0, z1, wall, bevel=0, col=False); box('midl', 0, .5, y0, y1, z0, z1, warmw, group='lroom', bevel=0, col=False); solid(-.5, .5, y0, y1, z0, z1)
for a, b in ((SILL - .2, SILL + .015), (13.97, 14.2)): box('hf', -.62, .62, a, b, 4.7, 8.3, oak, bevel=.03, col=False)
for z in (4.8, 8.2): box('hf', -.62, .62, SILL, 14, *((z - .1, z + .13) if z < 6 else (z - .13, z + .1)), oak, bevel=.03, col=False)
box('mdg', -.04, .04, .4, 20.2, 11.8, 16.2, glass, group='glass', bevel=0, col=False); solid(-.3, .3, 0, 20.5, 11.5, 16.5)
for q in ((0, 20.5, 11.5, 11.8), (0, 20.5, 16.2, 16.5), (0, .4, 11.5, 16.5), (20.1, 20.5, 11.5, 16.5)): box('mdf', -.2, .2, *q, black, bevel=.02, col=False)
for x0, x1, g in ((-32, -4, 'room'), (4, 32, 'lroom')):
    for z in (-9, 9): box('slot', x0, x1, 25.93, 25.99, z - .22, z + .22, led, group=g, bevel=0, col=False)
for a, b in ((-26.8, -.5),): box('skirt', a, b, 0, .8, 17.85, 18, white)
for a, b in ((.5, 13.4), (19, 36)): box('skirtl', a, b, 0, .8, 17.85, 18, white, group='lroom')

# ---- 1. bath and soapy board -------------------------------------------------------
X0, X1, Z0, Z1 = -34.3, -16.0, -16.3, -8.2  # the inside of the bath
box('bf', -36, -14, 0, RIM, Z1, -7.0, enamel, bevel=.12); box('br', X1, -14, 0, RIM, Z0, Z1 + .1, enamel, bevel=.12); box('bb', X0, X1, 0, 1.4, Z0, Z1, enamel, bevel=0); box('bl', -36, X0, 0, RIM, -9.5, -7, enamel, bevel=.05)
box('land', -34.6, -25.6, RIM - .5, RIM, -7.1, -5.6, oak, bevel=.06, tag='soft', col=False); solid(-36, -25.6, 0, RIM, -7.1, -5.6, tag='soft'); box('landf', -36, -25.8, 0, RIM - .5, -7.05, -5.8, oak, bevel=.04, col=False); box('landl', -36, -34.5, RIM - .5, RIM, -7.1, -5.6, oak, bevel=.06, col=False)
box('scr', -25.4, -14.1, RIM, 19, -7.72, -7.58, glass, group='glass', bevel=0); box('scrp', -25.55, -25.35, RIM, 19, -7.8, -7.5, black, bevel=.02); box('scrt', -25.55, -14, 18.9, 19.1, -7.78, -7.52, black, bevel=.02, col=False); solid(-25.55, -14, RIM, 26, -7.8, -7.5)
box('niche', -36, X0, RIM, 9, -9.5, -5.6, tile, bevel=.05); box('nichet', -36, X0 + .1, 8.9, 9.1, -9.5, -5.5, stone, bevel=.04)
ba = math.atan2(RIM, 12.6); BL = math.hypot(RIM, 12.6); N = 7; CB = (-30, RIM / 2, .7); nb = (0, math.cos(ba), math.sin(ba))
MOVERS['board'] = dict(name='board', pos=[CB[0], round(CB[1] - .12 * nb[1], 4), round(CB[2] - .12 * nb[2], 4)], quat=qx(ba), colliders=[dict(type='box', pos=[0, 0, round((N / 2 - .5 - i) * BL / N, 4)], half=[1.7, .12, round(BL / N / 2 + .01, 4)], tag='soap', friction=.1) for i in range(N)])
o = box('board', -1.7, 1.7, -.12, .12, -BL / 2, BL / 2, oak, group='m', bevel=.05, col=False)
for i in range(N): z = (N / 2 - .5 - i) * BL / N; box('boards', -1.55, 1.55, .1, .135, z - BL / N / 2 + .08, z + BL / N / 2 - .08, soapy, group='m', bevel=.02, col=False)
o = take('m', 'board', (0, 0, 0)); o['kind'] = 'mover'; o.location = P(*MOVERS['board']['pos']); o.rotation_mode = 'XYZ'; o.rotation_euler = (ba, 0, 0)

# ---- 2. toy boat and bath toys --------------------------------------------------------
s0 = len(STATICS)
def hullb(bm):
    n = 40; rows = []
    for y, s in ((-.55, .62), (-.2, .9), (.0, 1.0), (.22, 1.04)):
        row = []
        for i in range(n):
            a = 2 * pi * i / n; c, d = math.cos(a), math.sin(a); r = (abs(c) ** 3.2 + abs(d) ** 3.2) ** (-1 / 3.2); row.append(bm.verts.new((c * r * 2.2 * s, d * r * 1.4 * s, y)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]])
    bm.faces.new(rows[0]); bm.faces.new(rows[-1])
finish(bl._mesh('hl', hullb), rose, 'm', smooth=True); box('dkb', -1.75, 1.75, .2, .3, -1.1, 1.1, oak, group='m', bevel=.05, col=False); box('dkr', 1.55, 1.75, .28, .5, -.95, .95, white, group='m', bevel=.04, col=False)
cyl('fun', 1.25, .28, 1.0, 0, .26, white, group='m', bevel=.04, col=False); cyl('fun2', 1.25, .8, 1.02, 0, .28, mint, group='m', bevel=.03, col=False)
solid(-2.1, 2.1, -.5, .3, -1.3, 1.3, tag='soft', friction=.9); solidc(1.25, .3, 1.02, 0, .27); mover('m', 'boat', (0, 0, 0), s0); MOVERS['boat']['pos'] = [-30.4, WATER + .1, -10.1]; bpy.data.objects['boat'].location = P(-30.4, WATER + .1, -10.1)
for i, (m1, m2) in enumerate(((butter, white), (mint, white), (terra, white))): # floating bath toys: striped bobbing buoys
    s0 = len(STATICS); lathe('by', [(0, -.7), (.6, -.62), (.95, -.2), (1.0, .1), (.8, .45), (.45, .7), (.34, 1.25), (0, 1.3)], (0, 0, 0), m1, group='m'); lathe('by2', [(.97, -.12), (1.03, -.05), (1.03, .15), (.94, .24)], (0, 0, 0), m2, group='m'); lathe('by3', [(0, 1.24), (.2, 1.3), (.22, 1.45), (.12, 1.58), (0, 1.6)], (0, 0, 0), m2, group='m'); solidc(0, -.6, 1.5, 0, .97); p = ((-26.4, -10.6), (-23.2, -14.2), (-20.9, -10.4))[i]; mover('m', f'toy{i}', (0, 0, 0), s0); MOVERS[f'toy{i}']['pos'] = [p[0], WATER, p[1]]; bpy.data.objects[f'toy{i}'].location = P(p[0], WATER, p[1])
tube('tap', [(-14.9, RIM, -13.6), (-14.9, 8.2, -13.6), (-15.9, 8.9, -13.6), (-16.8, 8.3, -13.6)], .22, brass); solidc(-14.9, RIM, 8.6, -13.6, .3); cyl('tapb', -14.9, RIM, RIM + .2, -13.6, .5, brass)

# ---- 3. stone shelf, basins, foggy mirror ------------------------------------------------
box('ct', -14, 0, TOP - .35, TOP, -18, -11.5, stone, bevel=.06, col=False); box('ct2', -5, -.5, TOP - .35, TOP, -11.7, 3, stone, bevel=.06, col=False); box('cb', -13.9, -.5, 1.2, TOP - .35, -18, -11.8, oak, bevel=.03, col=False); box('cb2', -4.7, -.5, 1.2, TOP - .35, -11.9, 2.8, oak, bevel=.03, col=False); box('ck', -13.6, -.5, 0, 1.2, -18, -12.2, black, bevel=0, col=False); box('ck2', -4.4, -.5, 0, 1.2, -12.2, 2.5, black, bevel=0, col=False)
solid(-14, -.5, 0, TOP, -18, -11.5, tag='soft', friction=.8); solid(-5, -.5, 0, TOP, -11.6, 3, tag='soft', friction=.8)
for i in range(3): a = -13.8 + i * 2.95; box('cf', a + .04, a + 2.9, 1.4, TOP - .5, -11.82, -11.7, oak, bevel=.03, col=False)
for i in range(4): a = -11.4 + i * 3.55; box('cf2', -4.82, -4.7, 1.4, TOP - .5, a + .04, a + 3.5, oak, bevel=.03, col=False)
box('mirf', -12.2, -1.8, 9.2, 19.4, -17.98, -17.8, brass, bevel=.05, col=False); box('mir', -12.0, -2.0, 9.4, 19.2, -17.82, -17.76, silver, bevel=0, col=False); solid(-12.2, -1.8, 9.2, 19.4, -18, -17.75)
lathe('basin', [(0, 0), (.75, 0), (1.25, .5), (1.38, 1.0), (1.28, 1.02), (1.1, .55), (.65, .14), (0, .12)], (-10.9, TOP, -16.3), ceramic); solidc(-10.9, TOP, TOP + 1.0, -16.3, 1.35)
tube('sp', [(-10.9, TOP, -17.6), (-10.9, 9.5, -17.55), (-10.9, 9.9, -17.0), (-10.9, 9.5, -16.4)], .14, brass); solidc(-10.9, TOP, 9.8, -17.55, .2)
s0 = len(STATICS); cyl('hot', -8.7, TOP, TOP + .7, -16.9, .3, brass, group='m'); cyl('hoth', -8.7, TOP + .7, TOP + .95, -16.9, .16, brass, group='m', col=False); box('hota', -9.35, -8.05, TOP + .9, TOP + 1.08, -17.02, -16.78, brass, group='m', bevel=.06, col=False); box('hotb', -8.82, -8.58, TOP + .9, TOP + 1.08, -17.55, -16.25, brass, group='m', bevel=.06, col=False); lathe('hotc', [(0, 0), (.17, 0), (.15, .06), (0, .07)], (-8.7, TOP + 1.07, -16.9), terra, group='m'); solidc(-8.7, TOP, TOP + 1.1, -16.9, .35); mover('m', 'hot', (-8.7, TOP, -16.9), s0)
for i, (m1, x) in enumerate(((mint, -12.0), (butter, -9.2), (rose, -6.4), (sage, -3.6))): # four round soaps to stand on
    s0 = len(STATICS); lathe('so', [(0, 0), (.86, 0), (.95, .08), (.95, .2), (.84, .3), (0, .32)], (x, TOP, -12.75), m1, group='m'); solidc(x, TOP, TOP + .31, -12.75, .92, tag='soft', friction=.9); mover('m', f'soap{i}', (x, TOP, -12.75), s0)
lathe('pot', [(0, 0), (.42, 0), (.5, .5), (.46, 1.0), (.4, 1.0), (.4, .9), (0, .86)], (-13.2, TOP, -17.3), ceramic, col=1)

# ---- 4. soap pump, brushes, ledge under the hatch --------------------------------------------
s0 = len(STATICS); PX, PZ = -5.6, -16.7
lathe('pb', [(0, 0), (.95, 0), (1.05, .1), (1.05, 2.3), (.9, 2.6), (.32, 2.75), (.32, 3.0), (0, 3.0)], (PX, TOP, PZ), mint, col=1); box('pl', PX - .5, PX + .5, TOP + .8, TOP + 1.9, PZ + 1.0, PZ + 1.07, white, bevel=.02, col=False)
s0 = len(STATICS); cyl('ph', PX, TOP + 3.0, TOP + 3.7, PZ, .14, brass, group='m', col=False); box('ph2', PX - .3, PX + 1.5, TOP + 3.6, TOP + 3.9, PZ - .28, PZ + .28, brass, group='m', bevel=.08, col=False); solid(PX - .3, PX + 1.5, TOP + 3.6, TOP + 3.9, PZ - .28, PZ + .28); mover('m', 'pump', (PX, TOP + 3, PZ), s0)
bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=.09, major_segments=56, minor_segments=12, location=P(-2.7, TOP + .06, -14.8)); finish(bpy.context.object, brass, 'room', smooth=True)
def brush(x, y, z, L, up, m1): # round bath brush; bristles all round
    s = 1 if up else -1; cyl('bh', x, *sorted((y, y + s * L * .35)), z, .16, oak, col=False); a, b = sorted((y + s * L * .35, y + s * L)); cyl('bc', x, a, b, z, .2, m1, col=False, bevel=.05)
    for i in range(130):
        t = (i + .5) / 130; h = a + .1 + (b - a - .2) * t; g = i * 2.4; r = .62 + .06 * math.sin(i); tube('bz', [(x + math.cos(g) * .15, h, z + math.sin(g) * .15), (x + math.cos(g) * r * .6, h, z + math.sin(g) * r * .6), (x + math.cos(g) * r, h, z + math.sin(g) * r)], .022, bristle, res=1)
    solidc(x, min(y, y + s * L), max(y, y + s * L), z, .5)
brush(-1.95, TOP + .3, .5, 3.3, True, rose); lathe('bst', [(0, 0), (.6, 0), (.6, .3), (.25, .42), (0, .42)], (-1.95, TOP, .5), ceramic); solidc(-1.95, TOP, TOP + .4, .5, .6)
brush(-2.75, 17.2, -6.4, 5.2, False, mint); box('rlb', -5.2, -.5, 17.1, 17.3, -6.5, -6.3, brass, bevel=.03, col=False); solid(-5.2, -.5, 17.1, 17.3, -6.5, -6.3)
box('led', -5.0, -.5, SILL - .35, SILL, 4.5, 8.5, stone, bevel=.06, tag='soft', friction=.9); box('ledb', -4.4, -.5, SILL - 1.1, SILL - .35, 5.0, 8.0, oak, bevel=.05)
ta = math.atan2(SILL - TOP, 5.2); TL = math.hypot(SILL - TOP, 5.2) + .1; tn = (0, math.cos(ta), -math.sin(ta)); tc = (-4.0, (SILL + TOP) / 2, 1.9)
MOVERS['towel'] = dict(name='towel', pos=[tc[0], round(tc[1] - .1 * tn[1] + .02, 4), round(tc[2] - .1 * tn[2], 4)], quat=qx(-ta), tag='ramp', colliders=[dict(type='box', pos=[0, 0, 0], half=[.9, .1, round(TL / 2, 4)], friction=.95)])
s0 = len(STATICS); box('fl', -.12, .12, SILL + .05, 13.95, 4.95, 8.05, walnut, group='m', bevel=.04); box('flh', -.26, -.1, SILL + .5, SILL + .65, 5.8, 7.2, brass, group='m', bevel=.04, col=False); mover('m', 'flap', (0, 13.95, 6.5), s0)
box('ssh', -1.7, -.5, 14.4, 14.7, -11.2, -8.4, oak, bevel=.04, tag='soft')

# ---- chute and folding table --------------------------------------------------------------------
ca = math.atan2(SILL - TAB - .06, 5.2); CL = math.hypot(SILL - TAB - .06, 5.2) + .1
collide(type='box', pos=(3.1 - .1 * math.sin(ca), (SILL + TAB + .06) / 2 - .1 * math.cos(ca), 6.5), half=(CL / 2, .1, 1.55), quat=qz(-ca), tag='slip', friction=.1)
o = box('chu', -CL / 2, CL / 2, -.1, .1, -1.55, 1.55, steel, group='lroom', bevel=.03, col=False); o.matrix_world = Matrix.Translation(P(3.1 - .1 * math.sin(ca), (SILL + TAB + .06) / 2 - .1 * math.cos(ca), 6.5)) @ Matrix.Rotation(ca, 4, 'Y')
for z in (4.85, 8.15):
    o = box('chr', -CL / 2, CL / 2, 0, .9, -.08, .08, steel, group='lroom', bevel=.03, col=False); o.matrix_world = Matrix.Translation(P(3.1, (SILL + TAB) / 2, z)) @ Matrix.Rotation(ca, 4, 'Y'); collide(type='box', pos=(3.1, (SILL + TAB) / 2 + .5, z), half=(CL / 2, .6, .1), quat=qz(-ca), tag='rail', friction=.05)
box('tab', 5.0, 9.4, TAB - .4, TAB, 1.6, 13.2, oak, group='lroom', bevel=.08, col=False); solid(5.0, 9.4, TAB - .4, TAB, 1.6, 13.2, tag='soft', friction=.9)
for z in (2.4, 12.4): box('tabl', 5.4, 9.0, 0, TAB - .4, z - .15, z + .15, black, group='lroom', bevel=.04)
for i, m1 in enumerate((terry, terryb, terryr)): box('fold', 5.4, 7.8, TAB + i * .42, TAB + .4 + i * .42, 10.9, 13.0, m1, group='lroom', bevel=.18, col=False)
solid(5.4, 7.8, TAB, TAB + 1.26, 10.9, 13.0, tag='soft')

# ---- 5. washing lines: two loops, trays that hang from them ---------------------------------------
LA, LB, DY = (13.0, 22.0, 5.0), (19.0, 28.0, 12.0), 8.6
for (a, b, z), m1 in ((LA, mint), (LB, terra)):
    for x in (a, b):
        cyl('whp', x, 15.6, 25.9, z, .1, black, group='lroom', col=False, seg=16); solidc(x, 15.4, 25.9, z, .3)
    for s in (-1, 1): cyl('ln', (a + b) / 2, 15.6 - (b - a) / 2, 15.6 + (b - a) / 2, z + s * 2, .035, paper, group='lroom', axis='x', col=False, seg=8, bevel=0)
    bpy.ops.object.select_all(action='DESELECT')
    for x, a0 in ((a, pi / 2), (b, -pi / 2)): tube('lnc', [(x + 2 * math.cos(a0 + pi * k / 10) , 15.6, z - 2 * math.sin(a0 + pi * k / 10)) for k in range(11)], .035, paper, group='lroom', res=3)
for w, (x, z, m1) in enumerate(((13, 5, mint), (22, 5, mint), (19, 12, terra), (28, 12, terra))):
    s0 = len(STATICS); bpy.ops.mesh.primitive_torus_add(major_radius=1.9, minor_radius=.1, major_segments=56, minor_segments=10, location=P(x, 15.6, z)); finish(bpy.context.object, m1, 'm', smooth=True)
    for k in range(3): o = box('spk', -1.9, 1.9, -.05, .05, -.09, .09, brass, group='m', bevel=.02, col=False); o.matrix_world = Matrix.Translation(P(x, 15.6, z)) @ Matrix.Rotation(k * pi / 3, 4, 'Z')
    cyl('hub', x, 15.4, 15.8, z, .3, brass, group='m', col=False); mover('m', f'wheel{w}', (x, 15.6, z), s0)
for i in range(6):
    s0 = len(STATICS); m1 = (terry, terryb, terryr)[i % 3]; cyl('try', 0, -.18, 0, 0, 1.25, oak, group='m', bevel=.05, col=False); cyl('trt', 0, -.02, .06, 0, 1.1, m1, group='m', bevel=.03, col=False); cyl('trp', 0, 0, 7.0, 0, .05, brass, group='m', col=False, seg=12); box('peg', -.14, .14, 6.7, 7.5, -.1, .1, oak, group='m', bevel=.03, col=False); solidc(0, -.18, .06, 0, 1.25, tag='soft', friction=.95); solidc(0, .06, 7.0, 0, .07); lathe('trr', [(1.1, -.02), (1.27, -.02), (1.3, .2), (1.24, .3), (1.14, .3), (1.1, .2), (1.1, -.02)], (0, 0, 0), oak, group='m', col=False)
    for k in range(8): solidc(1.2 * math.cos(k * pi / 4), 0, .3, 1.2 * math.sin(k * pi / 4), .12, tag='soft') # a low rim, so nobody slides off by accident
    mover('m', f'tray{i}', (0, 0, 0), s0); MOVERS[f'tray{i}']['pos'] = [12 + i * 3, DY, 5]; bpy.data.objects[f'tray{i}'].location = P(12 + i * 3, DY, 5)
for w, (x, y, z) in enumerate(((6.6, TAB, 2.7), (34.6, FAR, 12.6))): # the handles that drive them
    cyl('crs', x, y, y + 1.2, z, .22, black, group='lroom'); s0 = len(STATICS); bpy.ops.mesh.primitive_torus_add(major_radius=.62, minor_radius=.08, major_segments=40, minor_segments=10, location=P(x, y + 1.25, z)); finish(bpy.context.object, brass, 'm', smooth=True); box('crb', x - .6, x + .6, y + 1.2, y + 1.3, z - .06, z + .06, brass, group='m', bevel=.02, col=False); cyl('crk', x + .6, y + 1.25, y + 1.75, z, .13, terra, group='m', col=False); mover('m', f'crank{w}', (x, y + 1.25, z), s0); solidc(x, y + 1.1, y + 1.4, z, .55)

# ---- 6. far shelf, warm air duct -------------------------------------------------------------------
box('far', 31.4, 36, FAR - .4, FAR, 6.0, 14.4, oak, group='lroom', bevel=.08, col=False); solid(31.4, 36, FAR - .4, FAR, 6.0, 14.4, tag='soft', friction=.9)
for z in (6.6, 13.8): box('farl', 31.8, 35.9, 0, FAR - .4, z - .15, z + .15, black, group='lroom', bevel=.04)
VENTS = ((33.6, 2.4), (33.6, -1.9), (33.6, -6.1))
box('duct', 31.7, 35.5, 2.2, 5.0, -8.8, 5.4, steel, group='lroom', bevel=.1); box('ductl', 31.9, 35.3, 0, 2.3, -8.6, 5.2, white, group='lroom', bevel=.05)
for x, z in VENTS:
    box('vtf', x - 1.35, x + 1.35, 5.0, 5.12, z - 1.35, z + 1.35, black, group='lroom', bevel=.03, col=False)
    for k in range(7): a = z - 1.05 + k * .35; box('vts', x - 1.2, x + 1.2, 5.1, 5.2, a - .06, a + .06, silver, group='lroom', bevel=.02, col=False)
    solid(x - 1.35, x + 1.35, 5.0, 5.2, z - 1.35, z + 1.35)
box('rad', 34.6, 36, 17.0, 17.3, -3.3, -.5, oak, group='lroom', bevel=.04, tag='soft')

# ---- 7. dryer and the big washing machine -------------------------------------------------------------
box('dry', 22, 35.9, .3, HIGH, -18, -9, enamel, group='lroom', bevel=.25, col=False); solid(22, 36, 0, HIGH, -18, -9, tag='soft', friction=.8); box('dryk', 22.3, 35.7, 0, .35, -17.8, -9.4, black, group='lroom', bevel=0, col=False)
def port(x, y, z, r, m1, g): # a round glass door in its ring
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.32, major_segments=72, minor_segments=14, location=P(x, y, z), rotation=(pi / 2, 0, 0)); finish(bpy.context.object, m1, g, smooth=True)
port(28.9, 5.9, -8.98, 3.3, silver, 'lroom'); cyl('dgl', 28.9, 5.86, 5.94, -8.95, 3.2, gloss, group='lroom', axis='z', col=False, bevel=0, seg=64); box('dpn', 22.8, 35.2, 10.4, 11.6, -9.02, -8.94, gloss, group='lroom', bevel=.02, col=False)
MX, MY, MZ, DR = 14.2, 5.9, -13.3, 4.8; W0, W1 = 8.4, 20.0
for q in ((W0, W0 + .45, 0, HIGH, -18, -9), (W1 - .45, W1, 0, HIGH, -18, -9), (W0, W1, 0, .5, -18, -9)): box('wm', *q, enamel, group='lroom', bevel=.12)
for q in ((W0 - .03, W0 + .62, 0, HIGH - .01), (W1 - .62, W1 + .03, 0, HIGH - .01)): box('wmp', *q, -9.7, -8.96, enamel, group='lroom', bevel=.1, col=False) # front frame, a hair proud of the panels behind it
for q in ((W0 + .5, W1 - .5, .01, .62), (W0 + .5, W1 - .5, HIGH - .62, HIGH - .015)): box('wmp2', *q, -9.7, -8.975, enamel, group='lroom', bevel=.05, col=False)
HX0, HX1, HZ0, HZ1 = MX - 2, MX + 2, -15.6, -11.4
for q in ((W0, HX0, -18, -9), (HX1, W1, -18, -9), (HX0, HX1, -18, HZ0), (HX0, HX1, HZ1, -9)): box('wmt', q[0], q[1], HIGH - .45, HIGH, q[2], q[3], enamel, group='lroom', bevel=.04, tag='soft', friction=.8)
for q in ((HX0 - .1, HX0, HZ0, HZ1), (HX1, HX1 + .1, HZ0, HZ1), (HX0, HX1, HZ0 - .1, HZ0), (HX0, HX1, HZ1, HZ1 + .1)): box('wmc', q[0], q[1], 10.2, HIGH - .4, q[2], q[3], rubber, group='lroom', bevel=0)
def ringsolid(x, y, r, n=16): # the raised ring is solid too
    for i in range(n): collide(type='hull', verts=[c for a in (i, i + 1) for q in (r - .28, r + .28) for z in (-9.1, -8.72) for c in (q * math.cos(2 * pi * a / n), q * math.sin(2 * pi * a / n), z)], pos=(x, y, 0))
ringsolid(28.9, 5.9, 3.3); ringsolid(MX, MY, 3.45)
def plate(z0, z1, r, m1, n=72): # square front with a round opening
    def f(bm):
        for z, fl in ((z0, 0), (z1, 1)):
            inn = [bm.verts.new((MX + r * math.cos(2 * pi * i / n), -z, MY + r * math.sin(2 * pi * i / n))) for i in range(n)]; out = []
            for i in range(n):
                c, s = math.cos(2 * pi * i / n), math.sin(2 * pi * i / n); k = min((W1 - .4 - MX) / max(1e-6, abs(c)), (HIGH - .4 - MY if s > 0 else MY - .4) / max(1e-6, abs(s))); out.append(bm.verts.new((MX + c * k, -z, MY + s * k)))
            for i in range(n): j = (i + 1) % n; bm.faces.new([inn[i], inn[j], out[j], out[i]])
            f.rows = getattr(f, 'rows', []) + [inn]
        a, b = f.rows
        for i in range(n): j = (i + 1) % n; bm.faces.new([a[i], a[j], b[j], b[i]])
    return finish(bl._mesh('plate', f), m1, 'lroom')
plate(-9.35, -9.0, 3.35, enamel); port(MX, MY, -9.0, 3.45, silver, 'lroom'); box('wpn', W0 + .8, W1 - .8, 10.55, 11.6, -9.02, -8.94, gloss, group='lroom', bevel=.02, col=False); cyl('dial', 17.6, 11.05 - .2, 11.05 + .2, -8.85, .42, silver, group='lroom', axis='z', col=False)
plate(-10.5, -10.35, 3.6, rubber); plate(-10.35, -9.35, 3.35, rubber) if 0 else None
PH = 2.4 # half the way out through the front; the glass door carries the walls that fill it
for a, b in ((-9.4, -9.0), (-10.5, -10.1)): solid(W0 + .4, MX - PH, .5, HIGH - .45, a, b); solid(MX + PH, W1 - .4, .5, HIGH - .45, a, b); solid(MX - PH, MX + PH, .5, MY - PH, a, b); solid(MX - PH, MX + PH, MY + PH, HIGH - .45, a, b)
solid(W0 + .4, W1 - .4, .5, HIGH - .45, -17.9, -16.1)
cyl('back', MX, MY - .05, MY + .05, -16.12, DR + .1, drumm, group='lroom', axis='z', col=False, seg=72, bevel=0); cyl('backs', MX, MY + .1, MY + .8, -16.0 + .0, .0001, black, group='lroom', col=False, seg=3, bevel=0) if 0 else None
for r in (1.9, 2.8, 3.7):
    for i in range(int(r * 8)): a = 2 * pi * i / int(r * 8); cyl('bkh', MX + r * math.cos(a), MY + r * math.sin(a) - .02, MY + r * math.sin(a) + .02, -16.06, .1, hole, group='lroom', axis='z', col=False, seg=10, bevel=0)
cyl('shaft', MX, MY - .9, MY + .9, -15.2, .3, silver, group='lroom', axis='z', col=False)
s0 = len(STATICS) # the glass: swings open at the end
lathe('pg', [(0, .9), (1.6, .8), (2.6, .45), (3.1, 0)], (0, 0, 0), glass, group='pg', seg=64); o = GROUP['pg'][0]; o.matrix_world = Matrix.Translation(P(MX, MY, -9.6)) @ Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Rotation(pi, 4, 'X') if 0 else Matrix.Translation(P(MX, MY, -9.6)) @ Matrix.Rotation(-pi / 2, 4, 'X')
GROUP['m'] = GROUP.pop('pg'); port(MX, MY, -9.0, 3.15, black, 'm'); box('phl', MX + 2.95, MX + 3.35, MY - .5, MY + .5, -9.1, -8.6, silver, group='m', bevel=.08, col=False); solid(MX - 3.2, MX + 3.2, MY - 3.2, MY + 3.2, -9.3, -8.7); solid(MX - PH, MX + PH, MY - PH, MY + PH, -10.5, -9.2); mover('m', 'port', (MX - 3.4, MY, -9.0), s0)
s0 = len(STATICS); box('ld', HX0 + .02, HX1 - .02, HIGH - .3, HIGH, HZ0 + .02, HZ1 - .02, white, group='m', bevel=.06, tag='soft'); cyl('ldh', MX, HIGH - .02, HIGH + .06, HZ1 - .7, .35, brass, group='m', col=False); mover('m', 'lid', (HX0, HIGH - .15, (HZ0 + HZ1) / 2), s0)
# the drum: solid staves, drawn from the inside only so that you can look in
ND, HD = 40, 2.75; cols = []
for i in range(ND): a = i / ND * 2 * pi; cols.append(dict(type='box', half=[round(DR * math.tan(pi / ND) + .02, 4), .2, HD], pos=[round(math.sin(a) * (DR + .2), 4), round(-math.cos(a) * (DR + .2), 4), 0], quat=[round(v, 6) for v in qz(a)], tag='drum', friction=.9))
def shell(bm):
    n = 80
    ring = [[bm.verts.new((DR * math.sin(2 * pi * i / n), -z, -DR * math.cos(2 * pi * i / n))) for i in range(n)] for z in (-HD - .1, HD + .1)]
    for i in range(n): bm.faces.new([ring[0][i], ring[0][(i + 1) % n], ring[1][(i + 1) % n], ring[1][i]])
o = bl._mesh('drs', shell); m_ = o.data
if m_.polygons[0].normal.dot(-m_.polygons[0].center) < 0: m_.flip_normals()
finish(o, drumm, 'm', smooth=True)
for z in [-2.3 + .575 * k for k in range(9)]:
    for i in range(36):
        a = 2 * pi * (i + (.5 if round((z + 2.3) / .575) % 2 else 0)) / 36
        def dot_(bm): vs = [bm.verts.new((math.cos(t) * .085, math.sin(t) * .085, 0)) for t in [2 * pi * k / 10 for k in range(10)]]; bm.faces.new(vs)
        o = bl._mesh('hl', dot_); c = Vector((math.sin(a) * (DR - .012), -z, -math.cos(a) * (DR - .012))); o.matrix_world = Matrix.Translation(c) @ (-Vector((c.x, 0, c.z))).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        if (o.matrix_world.to_3x3() @ o.data.polygons[0].normal).dot(Vector((c.x, 0, c.z))) > 0: o.data.flip_normals()
        finish(o, hole, 'm')
FINS = [(.5, 1.45), (2.0, -1.4), (3.65, .0), (5.1, 1.4)] # big buttons wedged upright in the wall of the drum: (angle, z)
for i, (a, z) in enumerate(FINS):
    m1 = (terra, butter, mint, rose)[i]; o = cyl('btn', 0, -.14, .14, 0, .92, m1, group='m', bevel=.07, col=False); q = Matrix.Rotation(-a, 4, 'Y') if 0 else None
    base = Matrix.Translation(P(math.sin(a) * (DR - .15), -math.cos(a) * (DR - .15), z)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Rotation(pi / 2, 4, 'Y'); o.matrix_world = base
    for u, v in ((-.24, -.24), (.24, -.24), (-.24, .24), (.24, .24)):
        h = cyl('bth', 0, -.16, .16, 0, .1, hole, group='m', bevel=0, col=False, seg=14); h.matrix_world = base @ Matrix.Translation((u, v, 0))
    cols.append(dict(type='box', half=[.14, .42, .8], pos=[round(math.sin(a) * (DR - .36), 4), round(-math.cos(a) * (DR - .36), 4), z], quat=[round(v, 6) for v in qz(a)], tag='button', friction=.3))
bpy.context.view_layer.update(); s0 = len(STATICS); mover('m', 'drum', (0, 0, 0), s0); MOVERS['drum'].update(pos=[MX, MY, MZ], colliders=cols); bpy.data.objects['drum'].location = P(MX, MY, MZ)
s0 = len(STATICS); lathe('stp', [(0, 0), (.95, 0), (1.0, .08), (1.0, .3), (.86, .42), (0, .46)], (0, 0, 0), terra, group='m'); o = GROUP['m'][0]; o.matrix_world = Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Rotation(0, 4, 'Z'); mover('m', 'stop', (0, 0, 0), s0); MOVERS['stop']['pos'] = [MX, MY + .2, -14.3]; bpy.data.objects['stop'].location = P(MX, MY + .2, -14.3)
# wet socks: loose, soft and heavy
for i, m1 in enumerate((sock, sock2, sock3)):
    pts = [(-.75, 0, .05), (-.2, 0, 0), (.3, 0, .02), (.55, 0, .3), (.62, 0, .62)]; cu = tube(f'sk{i}', pts, .26, m1, group='pr'); cu.data.transform(Matrix.Diagonal((1, 1, .72, 1))); cu.name = f'sock{i}'; c, h = bounds(cu); cu.data.transform(Matrix.Translation(-P(*c))); cu.location = P(MX - 1 + i, 2.2, MZ - .8 + i * .8); bpy.context.view_layer.update(); prop(cu, f'sock{i}', .5, col='box', friction=1.0, bounce=.05)

# ---- furniture and decoration ---------------------------------------------------------------------------
box('mat', -33.4, -26.6, 0, .12, 7.6, 12.4, terryb, bevel=.05)
for y in (3, 6, 9, 12): cyl('hrl', -22, y - 3.6 - 0, y + 3.6, 17.5, .13, brass, axis='x', col=False) if 0 else None
# heated towel rail on the front wall
for x in (-23.6, -16.4): cyl('hr', x, 2, 14, 17.4, .14, brass); 
for y in (3, 5, 7, 9, 11, 13): cyl('hrb', -20, y - 3.6, y + 3.6, 17.4, .1, brass, axis='x', col=False)
box('htw', -22.6, -19.4, 5.2, 11.1, 17.05, 17.22, terryr, bevel=.07, col=False); box('htw2', -18.9, -16.9, 7.2, 13.1, 17.05, 17.22, terry, bevel=.07, col=False); solid(-23.8, -16.2, 0, 14.2, 17.0, 18)
model('wooden_stool_01', -20.5, 0, 6.2, height=4.4, col=None, ry=.4) if 0 else None
cyl('st', -20.5, 3.6, 4.1, 6.4, 1.7, walnut, bevel=.12, tag='soft')
for k in range(3): a = k * 2.094 + .4; tube('stl', [(-20.5 + math.cos(a) * 1.0, 3.7, 6.4 + math.sin(a) * 1.0), (-20.5 + math.cos(a) * 1.55, 0, 6.4 + math.sin(a) * 1.55)], .16, walnut); solidc(-20.5 + math.cos(a) * 1.3, 0, 3.7, 6.4 + math.sin(a) * 1.3, .3)
for i, m1 in enumerate((terry, terryb)): box('fld', -21.6, -19.4, 4.1 + i * .4, 4.48 + i * .4, 5.6, 7.2, m1, bevel=.17, col=False)
solid(-21.6, -19.4, 4.1, 4.88, 5.6, 7.2, tag='soft')
def basket(x, z, h, ry):  # solid right down to the floor, so nobody gets wedged under its round side
    o = model('wicker_basket_02', x, 0, z, height=h, col=None, ry=ry); v = hull(o, 40); v = [v[k:k + 3] for k in range(0, len(v), 3)]; g = game(o.location); lo = min(a[1] for a in v)
    collide(type='hull', verts=[c for a in v + [[a[0], lo, a[2]] for a in v if a[1] < lo + h * .55] for c in a], pos=g)
basket(-9.4, 8.2, 4.4, 2.2)
model('potted_plant_04', -33.2, 0, 1.6 + 0, height=8.5, col=None, ry=.6) if 0 else None
model('potted_plant_04', -12, 0, 15.7, height=7.6, col=None, ry=.6); solidc(-12, 0, 3.6, 15.7, 2.15)
# toilet
lathe('wcb', [(0, 0), (1.5, 0), (1.3, .8), (1.35, 1.8), (1.9, 3.2), (2.0, 3.9), (0, 3.9)], (-13.6, 0, 0.6), enamel, group='wc'); 
o = GROUP.pop('wc')[0]; bpy.data.objects.remove(o)
# laundry things
basket(4.3, 15.5, 3.4, 0)
box('rugl', 9.5, 24, 0, .1, -5.4, 2.2, terry, group='lroom', bevel=.05)
model('potted_plant_04', 32.6, 0, 16.0, height=4.4, col=None, ry=.7) if 0 else None
def bottle(x, y, z, h, r, m1, m2, g):
    lathe('bo', [(0, 0), (r, 0), (r * 1.06, .1), (r * 1.06, h * .62), (r * .8, h * .74), (r * .36, h * .82), (r * .36, h * .88), (0, h * .88)], (x, y, z), m1, group=g); lathe('boc', [(0, h * .87), (r * .44, h * .87), (r * .44, h), (0, h)], (x, y, z), m2, group=g); solidc(x, y, y + h, z, r)
box('sh', 1.0, 7.4, 16.6, 17.0, -18, -15.4, oak, group='lroom', bevel=.05); box('sh2', 1.0, 7.4, 12.2, 12.6, -18, -15.4, oak, group='lroom', bevel=.05)
for i, (x, h, r, a, b) in enumerate(((2, 3.0, .62, mint, white), (3.5, 2.3, .7, butter, terra), (5.0, 3.2, .55, rose, white), (6.4, 2.0, .66, sage, brass))): bottle(x, 12.6, -16.8, h, r, a, b, 'lroom')
for i, m1 in enumerate((terryb, terry, terryr, terry)): box('fsh', 1.5, 4.4, 17.0 + i * .5, 17.47 + i * .5, -17.7, -15.7, m1, group='lroom', bevel=.2, col=False)
solid(1.5, 4.4, 17, 19, -17.7, -15.7, tag='soft')
box('cab', 1.0, 7.4, 0, 7.4, -18, -12.6, oak, group='lroom', bevel=.05)
for i in range(2): box('cabf', 1.1 + i * 3.15, 4.15 + i * 3.15, .3, 7.2, -12.66, -12.52, white, group='lroom', bevel=.04, col=False)
# ironing board leaning on the wall, folded away
o = box('irb', 23.2, 26.2, .2, 14.4, 17.2, 17.55, terryb, group='lroom', bevel=.17, col=False); solid(23.2, 26.2, 0, 14.4, 17.1, 18)
def sheet(x0, x1, z, y0, y1, m1): # a sheet drying on its own line at the front
    def go(bm):
        n = 60; top = []; bot = []
        for i in range(n + 1): u = i / n; w = .18 * math.sin(u * 19) + .1 * math.sin(u * 41); x = x0 + (x1 - x0) * u; top.append(bm.verts.new((x, -(z + w * .3), y1))); bot.append(bm.verts.new((x, -(z + w * 1.5), y0 + .15 * math.sin(u * 9))))
        for i in range(n): bm.faces.new([top[i], top[i + 1], bot[i + 1], bot[i]])
    o = bl._mesh('sheet', go); o2 = o; finish(o, m1, 'lroom', smooth=True); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .05; apply(o)
linen = mat('jersey', tex='cotton_jersey', size=8, tint=(.86, .84, .80))
# lamps: warm globes over the stone shelf and the folding table
for x, y, z, g in ((-7, 14.2, -10.2, 'room'), (-27, 15.6, 4, 'room'), (7.2, 15.2, 7.4, 'lroom'), (24.5, 17.6, -5.6, 'lroom')):
    cyl('lpc', x, y + 1, 25.95, z, .035, black, group=g, col=False, seg=8, bevel=0); lathe('lpg', [(0 if k in (0, 14) else math.sin(k * pi / 14), -math.cos(k * pi / 14)) for k in range(15)], (x, y, z), lampglow, group=g, seg=40); cyl('lpb', x, y + .9, y + 1.2, z, .16, brass, group=g, col=False); solidc(x, y - .9, y + 1, z, .9); solidc(x, y + 1, 25.95, z, .12)

# ---- artifacts: a rubber duck, a toy sailing boat, an old radio (the last two made here, plain and with nobody aboard) ---------
o = model('rubber_duck_toy', 0, 0, 0, height=1.0, group='f', col=None); o.name = 'art_duck'
def art(name, g):
    global o
    if g != 'f': o = take(g, name, (0, 0, 0))
    else: GROUP['f'].remove(o)
    c, _ = bounds(o); o.data.transform(Matrix.Translation(-(P(*c)) + o.location)); o.location = P(0, -30, 0); o['kind'] = 'art'
art('art_duck', 'f')
def hull2(bm):
    n = 14; L = []; R_ = []; K = []
    for i in range(n + 1): u = i / n; x = -.6 + 1.25 * u; w = .24 * math.sin(pi * min(1, .3 + u * .7)) ** .8 if u < .999 else 0; L.append(bm.verts.new((x, -w, .02 + .1 * u * u))); R_.append(bm.verts.new((x, w, .02 + .1 * u * u))); K.append(bm.verts.new((x * .86, 0, -.24)))
    for i in range(n): bm.faces.new([L[i], L[i + 1], K[i + 1], K[i]]); bm.faces.new([R_[i + 1], R_[i], K[i], K[i + 1]]); bm.faces.new([L[i + 1], L[i], R_[i], R_[i + 1]])
    bm.faces.new([L[0], K[0], R_[0]]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
finish(bl._mesh('h2', hull2), terra, 'as', smooth=True); cyl('ms', .02, 0, 1.15, 0, .022, oak, group='as', col=False, seg=10, bevel=0)
def sail(pts):
    def f(bm): v = [bm.verts.new((x, d, y)) for x, y in pts for d in (0,)]; bm.faces.new(v)
    o = finish(bl._mesh('sl', f), linen, 'as'); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02; apply(o)
sail(((-.04, .2), (-.04, 1.1), (-.55, .2))); sail(((.08, .22), (.08, 1.02), (.55, .16))); art('art_ship', 'as')
box('rb', -.62, .62, 0, .78, -.2, .2, terra, group='ar', bevel=.1, col=False); cyl('rs', -.24, .4 - .03, .4 + .03, .2, .27, bristle, group='ar', axis='z', col=False, bevel=.01); cyl('rk', .33, .5 - .03, .5 + .03, .21, .14, brass, group='ar', axis='z', col=False, bevel=.01); box('rw', .14, .52, .14, .26, .19, .215, paper, group='ar', bevel=.01, col=False); tube('rh', [(-.45, .76, 0), (-.4, .98, 0), (.4, .98, 0), (.45, .76, 0)], .03, brass, group='ar'); tube('ra', [(.5, .76, -.1), (.85, 1.45, -.1)], .012, silver, group='ar'); art('art_radio', 'ar')

for o in list(GROUP.get('decor', [])): # the baskets and the plant are far denser than a 10 cm hero needs
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = .42; apply(o)
write_geo(os.path.join(HERE, '..', 'src', 'levels', 'house', 'laundry.geo.json'))
print('GEO', len(STATICS), 'statics', len(MOVERS), 'movers', len(PROPS), 'props', {k: len(v) for k, v in GROUP.items()})
for g in ('room', 'lroom', 'decor'): join_group(g)
o = join_group('glass'); o.name = 'glass'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'laundry.blend'))
for o in bpy.data.objects: print(o.name, o.type, len(o.data.polygons) if o.type == 'MESH' else '')
