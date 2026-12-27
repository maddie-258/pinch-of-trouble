"""Builds the kitchen: geometry, colliders, moving parts, loose props. Usage: python kitchen.py [preview|bake|export]"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bl
S = reset(); C = 9; pi = math.pi
OUT = os.path.join(HERE, '..', '.cache', 'build'); os.makedirs(OUT, exist_ok=True)

# ---- materials -----------------------------------------------------------
wall = mat('wall', (.80, .775, .735), .85, tex='white_plaster_02', size=16, flat=True, normal=.12)
ceil = mat('ceil', (.86, .85, .83), .9)
floor = mat('floor', tex='herringbone_parquet', size=26, tint=(.92, .82, .72))
oak = mat('oak', tex='oak_veneer_01', size=14, tint=(.9, .78, .64))
marble = mat("marble", tex="white_marble", size=24, rough=.14, rough_mul=1, normal=0)
quartz = mat('quartz', (.80, .785, .76), .22)
lacquer = mat('lacquer', (.18, .235, .225), .42)
white = mat('white', (.82, .81, .79), .35)
black = mat('black', (.018, .018, .02), .38, .2)
steel = mat('steel', (.62, .61, .6), .27, 1)
chrome = mat('chrome', (.85, .85, .86), .07, 1)
brass = mat('brass', (.78, .56, .27), .22, 1)
copper = mat('copper', (.82, .42, .27), .2, 1)
iron = mat('iron', (.035, .035, .038), .5, .7)
bglass = mat('blackglass', (.008, .008, .01), .05, coat=.5)
glass = mat('glass', (.94, .98, .97), .03, alpha=.14)
concrete = mat('concrete', tex='grey_plaster_03', size=12, tint=(.8, .79, .77))
rubber = mat('rubber', (.05, .05, .055), .8)
led = mat('led', (1, .9, .75), .5, emit=(1, .78, .52), power=14)
lampglow = mat('lampglow', (1, .95, .85), .5, emit=(1, .8, .56), power=18)
sponge_y = mat('spongey', (.93, .72, .16), .95); sponge_g = mat('spongeg', (.12, .36, .2), .98)
linen = mat('linen', (.72, .67, .58), .95); card = mat('card', (.52, .38, .25), .9); paper = mat('paper', (.9, .88, .83), .8)
ceramic = mat('ceramic', (.86, .84, .8), .18, coat=.4); sage = mat('sage', (.42, .5, .42), .3, coat=.3); clay = mat('clay', (.62, .34, .23), .6)
rose = mat('rose', (.75, .42, .38), .35)

# ---- room shell ----------------------------------------------------------
box('floor', -26, 26, -1, 0, -20, 26, floor, bevel=0)
box('ceiling', -26, 26, 27, 28, -20, 20, ceil, bevel=0)
box('wall_back', -27, 27, -1, 28, -21, -20, wall, bevel=0)
box('wall_left', -27, -26, -1, 28, -20, 20, wall, bevel=0)
box('wall_fl', -26, -6.2, -1, 28, 20, 21, wall, bevel=0); box('wall_fr', 6.2, 26, -1, 28, 20, 21, wall, bevel=0); box('wall_ft', -6.2, 6.2, 21, 28, 20, 21, wall, bevel=0)
box('wall_rb', 26, 27, -1, 28, -20, -10.5, wall, bevel=0); box('wall_rf', 26, 27, -1, 28, 18.5, 20, wall, bevel=0)
box('wall_rl', 26, 27, -1, .5, -10.5, 18.5, wall, bevel=0); box('wall_rt', 26, 27, 24.5, 28, -10.5, 18.5, wall, bevel=0)
collide(type='box', pos=(26.5, 12, 4), half=(.6, 13, 15)) # window wall, out to the face of its frame
for z in (-10.5, -3.25, 4, 11.25, 18.5): box('mull', 25.9, 26.6, .5, 24.5, z - .22, z + .22, black, bevel=.02, col=False)
for y in (.5, 24.3): box('rail', 25.9, 26.6, y - .2, y + .2, -10.5, 18.5, black, bevel=.02, col=False)
for x in (-6.2, 6.2): box('dframe', x - .25, x + .25, 0, 21.2, 19.6, 20.2, black)
box('dtrack', -6.4, 6.4, 20.8, 21.3, 19.6, 20.2, black, col=False)
box('skirt1', -26, -6.5, 0, 1, 19.85, 20, white); box('skirt2', 6.5, 26, 0, 1, 19.85, 20, white); box('skirt3', -25.98, -25.85, 0, 1, -13, 20, white)
box('splash', -17, 26, C, 14.6, -20, -19.93, marble, bevel=0, col=False)
box('splash2', -17, 26, 14.6, 27, -20, -19.96, wall, bevel=0, col=False)
# recessed light slots in the ceiling
for z in (-9.5, 10): box('slot', -22, 22, 26.93, 26.99, z - .25, z + .25, led, bevel=0, col=False)

# ---- tall units on the left ----------------------------------------------
for i, x in enumerate((-26, -21.5)):
    box('tall', x + .03, x + 4.47, 1, 24.5, -20, -13.95, lacquer, bevel=.04)
    if i == 0: box('ov', x + .2, x + 4.3, 9.2, 15, -14, -13.85, bglass, col=False); box('ovh', x + .5, x + 4, 14.2, 14.4, -13.85, -13.55, steel, bevel=.06, col=False); box('ov2', x + .2, x + 4.3, 15.3, 19, -14, -13.85, bglass, col=False)
    else: box('fr', x + .2, x + .32, 6, 18, -13.95, -13.55, brass, bevel=.04, col=False); box('frs', x + .06, x + 4.44, 9.6, 9.66, -13.96, -13.94, black, bevel=0, col=False)
box('tallk', -26, -17, 0, 1, -20, -14.8, black, bevel=0); box('tallt', -26, -17, 24.5, 27, -20, -14, wall, bevel=0, col=False)

# ---- counter run ---------------------------------------------------------
def fronts(x0, x1, n, y0=1.1, y1=8.5, m=lacquer, split=None):
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w + .03, x0 + (i + 1) * w - .03
        for u, v in ([(y0, y1)] if not split else [(y0, split - .04), (split + .04, y1)]): box('front', a, b, u, v, -14.0, -13.8, m, bevel=.03, col=False)
box('base1', -17, -4.9, 1, 8.6, -20, -14, lacquer, bevel=0, col=False); box('base2', 3.9, 26, 1, 8.6, -20, -14, lacquer, bevel=0, col=False)
box('basesink', -4.9, 3.9, 1, 6, -20, -14, lacquer, bevel=0, col=False)
box('kick', -17, 26, 0, 1, -20, -14.7, black, bevel=0, col=False)
fronts(-17, -4.9, 2, split=5); fronts(-4.9, 3.9, 2); fronts(3.9, 11, 1, split=5); fronts(11, 20, 2, split=4); fronts(20, 26, 1, split=5)
for a in ((-17, -4.5, -20, -13.4), (3.5, 26, -20, -13.4), (-4.5, 3.5, -20, -18.6), (-4.5, 3.5, -13.9, -13.4)):
    box('top', a[0], a[1], 8.6, C, a[2], a[3], quartz, bevel=.035)
# solid all the way to the floor and out to the face of the fronts
def solid(x0, x1, y0, y1, z0, z1, **k): collide(type='box', pos=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half=((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), **k)
solid(-17, 26, 0, 6.1, -20, -13.8); solid(-17, -4.7, 6.1, 8.7, -20, -13.8); solid(3.7, 26, 6.1, 8.7, -20, -13.8); solid(-4.7, 3.7, 6.1, 8.7, -13.7, -13.4); solid(-4.7, 3.7, 6.1, 8.7, -20, -18.7)
solid(-10.05, -6.15, C, 12.6, -13.7, -13.36) # front board of the bread bin, flush with the worktop edge: no ledge to sneak along
collide(type='cyl', pos=(-.5, C + 1.65, -13.72), half=[.62, 1.65, .62], r=.62) # kitchen roll on the front strip of the sink
collide(type='cyl', pos=(2.3, C + 1.8, -19.3), half=[.6, 1.8, .6], r=.6) # utensil crock on the back strip (all three drawn in kitchen.view.js)
solid(-4.5, -3.35, 6.4, 7.7, -15, -13.9) # a steel caddy in the near corner of the sink: the step you climb out on (drawn in kitchen.view.js)
# sink
box('sinkf', -4.7, 3.7, 6.1, 6.4, -18.8, -13.7, steel, bevel=0)
for a in ((-4.7, -4.5, -18.8, -13.7), (3.5, 3.7, -18.8, -13.7), (-4.7, 3.7, -18.8, -18.6), (-4.7, 3.7, -13.9, -13.7)): box('sinkw', a[0], a[1], 6.3, 8.62, a[2], a[3], steel, bevel=0)
cyl('drain', -.5, 6.4, 6.44, -16.2, .55, chrome, bevel=.02, col=False); cyl('drain2', -.5, 6.43, 6.46, -16.2, .4, black, bevel=0, col=False)
# soap block and tap
box('soapblock', -1.75, .75, C, 13.2, -19.95, -18.55, concrete, bevel=.08)
tube('spout', [(-.5, 12.1, -18.6), (-.5, 12.1, -17.8), (-.5, 11.95, -17.45), (-.5, 11.4, -17.35)], .19, brass); cyl('rose', -.5, 12.1 - .32, 12.1 + .32, -18.58, .4, brass, axis='z', col=False); solid(-.7, .3 - .6, 11.9, 12.3, -18.6, -17.3); solid(-.7, -.3, 11.4, 12.1, -17.55, -17.15); solid(-1.23, -1.07, 12.02, 12.75, -18.55, -18.05)
tube('lever', [(-1.15, 12.1, -18.55), (-1.15, 12.1, -18.2), (-1.15, 12.75, -18.1)], .07, brass)
cyl('padrod', -3.3, 8.98, 9.02, -19.25, .72, brass, col=False)

# ---- start corner: the new electric grinders ------------------------------
box('tray', -16.9, -13.6, C, C + .1, -18.3, -15.2, oak, bevel=.05, friction=.8)
for k, (x, m1) in enumerate(((-16.3, black), (-15.2, steel))):
    cyl('grind', x, C, C + 1.7, -19.2, .38, m1, bevel=.08); cyl('grindw', x, C + .55, C + .95, -19.2, .385, glass if 0 else ceramic, bevel=.01, col=False); cyl('grindt', x, C + 1.72, C + 2.25, -19.2, .36, m1, bevel=.1); cyl('grindl', x, C + 1.7, C + 1.73, -19.2, .37, led, bevel=0, col=False)
box('crate', -16.95, -14.5, C, C + 3.6, -19.98, -19.7, card, bevel=.04)
for i, (w, d, m1) in enumerate(((1.7, 2.3, sage), (1.6, 2.2, rose), (1.45, 2.05, white))): # cookbooks: first jumps
    y = C + i * .38; box('bk', -13.55 + i * .08, -13.55 + w, y, y + .38, -19.8, -19.8 + d, m1, bevel=.04); box('bkp', -13.5 + i * .08, -13.52 + w, y + .05, y + .33, -19.75, -19.76 + d + .0, paper, bevel=0, col=False)
cyl('pin', -12.55, C - .02 + 0, C + .001, -16.7, .01, oak, col=False, bevel=0)
def rolling():
    pr = [(0, -3.05), (.17, -3.0), (.2, -2.6), (.16, -2.25), (.5, -2.2), (.53, -2.1), (.53, 2.1), (.5, 2.2), (.16, 2.25), (.2, 2.6), (.17, 3.0), (0, 3.05)]
    o = lathe('rolling', pr, (-12.4, C + .53, -16.7), oak); o.rotation_euler = (pi / 2, 0, 0); collide(type='cyl', pos=(-12.4, C + .53, -16.7), half=[.53, 3.15, .53], r=.53, quat=[math.sin(pi / 4), 0, 0, math.cos(pi / 4)])
rolling()

# ---- bread bin with its tunnel --------------------------------------------
box('bb1', -10, -6.2, C, 12.36, -19.95, -18.1, oak, bevel=.04, rot=True); box('bb2', -10, -6.2, C, 12.36, -15.7, -13.6, oak, bevel=.04, rot=True)
box('bbt', -10.05, -6.15, 12.34, 12.6, -20, -13.55, white, bevel=.06)
box('bbi', -6.3, -6.22, 12.0, 12.35, -18.1, -15.7, black, col=False, bevel=0); box('bbled', -9.9, -6.3, 12.28, 12.33, -16.95, -16.85, led, bevel=0, col=False)
s0 = len(STATICS); box('bd', -10.14, -9.98, C + .02, 12.34, -18.08, -15.72, steel, group='m', bevel=.03); box('bdh', -10.3, -10.12, 11.6, 11.75, -17.6, -16.2, black, group='m', bevel=.03, col=False)
mover('m', 'bread_door', (-10.06, 10.7, -16.9), s0)
model('croissant', -8.3, C, -18.6, col=None) if 0 else None

# ---- floating shelf (left) ------------------------------------------------
box('shelfL', -13, -5, 13.85, 14.1, -20, -17.7, oak, bevel=.04); box('shelfLled', -12.8, -5.2, 13.82, 13.86, -19.8, -19.7, led, bevel=0, col=False)
lathe('bowl1', [(0, 0), (.5, 0), (.55, .1), (1, .55), (1.05, .75), (.98, .75), (.9, .55), (.45, .18), (0, .15)], (-11.8, 14.1, -18.8), ceramic, col=1)
lathe('bowl2', [(0, .22), (.5, .22), (.55, .3), (1, .75), (1.05, .95), (.98, .95), (.9, .75), (.45, .38), (0, .35)], (-11.8, 14.1, -18.8), sage, col=1)
model('ceramic_vase_01', -7.0, 14.1, -18.9, height=2.6, col='cyl')

# ---- ice machine ----------------------------------------------------------
box('ice1', 6.4, 9.6, C, 14.1, -19.95, -17, black, bevel=.12); box('ice2', 6.7, 9.3, 9.5, 11, -17.02, -16.95, bglass, col=False)
box('ice3', 6.9, 9.1, 13.2, 13.26, -17.03, -16.98, led, bevel=0, col=False)
for i in range(7): box('vent', 6.34, 6.42, 10.8 + i * .2, 10.9 + i * .2, -19.1, -17.7, steel, bevel=.02, col=False)
STATICS_ICE = len(STATICS); collide(type='box', pos=(8.1, 11.7, -15.2), half=(1.0, 2.7, 1.85))
_c = STATICS.pop(); _c['pos'] = [0, 0, 0]; MOVERS['ice'] = dict(name='ice', pos=[8.1, 11.7, -15.2], colliders=[_c])

# ---- hob ------------------------------------------------------------------
box('hob', 11, 20, 8.95, 9.03, -19.85, -13.6, bglass, bevel=.02); box('trivet', 15, 16, 9, 9.22, -19.85, -13.6, steel, bevel=.05)
for x in (12.2, 13.4, 17.4, 18.6): cyl('dot', x, 9.03, 9.034, -13.95, .1, white, bevel=0, col=False)

# ---- right end: sockets, shelves, basket -----------------------------------
def tower(i, x, z, h):
    s0 = len(STATICS); box('tw', x - .75, x + .75, C - h + .06, C + .06, z - .75, z + .75, steel, group='m', bevel=.08)
    for k in range(int(h / 1.5)):
        y = C - .75 - k * 1.5
        for sx in (-1,): cyl('sock', x, y - .42, y + .42, z + .74, .42, black, group='m', axis='z', bevel=.02, col=False) if 0 else box('sk', x - .42, x + .42, y - .42, y + .42, z + .74, z + .77, black, group='m', bevel=.02, col=False)
        box('sk2', x - .42, x + .42, y - .42, y + .42, z - .77, z - .74, black, group='m', bevel=.02, col=False)
        for u in (-.17, .17): box('hole', x + u - .05, x + u + .05, y - .16, y + .16, z + .765, z + .775, brass, group='m', bevel=0, col=False)
    box('twled', x - .5, x + .5, C + .055, C + .068, z - .03, z + .03, led, group='m', bevel=0, col=False)
    mover('m', f'tower{i}', (x, C, z), s0)
tower(0, 22.5, -14.45, 2.6); tower(1, 24.5, -14.45, 4.2); tower(2, 24.5, -16.4, 5.8)
box('shelfR', 20.3, 26, 14.5, 14.7, -20, -17.4, oak, bevel=.04); box('shelfRled', 20.5, 25.8, 14.46, 14.5, -19.8, -19.7, led, bevel=0, col=False)
box('shelfU', 23.4, 26, 18.2, 18.4, -20, -17.9, oak, bevel=.04)
cyl('tin', 21.0, 14.7, 15.7, -18.7, .75, sage, bevel=.06); cyl('tinl', 21.0, 15.55, 15.74, -18.7, .78, brass, bevel=.05, col=False)
s0 = len(STATICS); box('bs', 20.55, 22.45, 14.42, 14.6, -17.3, -15.7, oak, group='m', bevel=.04)
for x in (20.6, 22.4): tube('bw', [(x, 14.5, -17.25), (x, 15.4, -17.25), (x, 15.4, -15.75), (x, 14.5, -15.75)], .035, brass, group='m')
for z in (-17.25, -15.75): tube('bw2', [(20.6, 14.6, z), (20.6, 27, z)], .02, brass, group='m')
solid(20.52, 20.68, 14.6, 15.42, -17.25, -15.75); solid(22.32, 22.48, 14.6, 15.42, -17.25, -15.75) # side rails: get in and out at the front or back
mover('m', 'basket', (21.5, 14.5, -16.5), s0)
# knives on a magnetic strip
box('mag', 11.5, 19.5, 11.6, 12.0, -19.92, -19.78, oak, col=False)
for i, (w, h) in enumerate(((.42, 2.0), (.34, 1.75), (.5, 2.2), (.28, 1.4), (.24, 1.2))):
    x = 12.5 + i * 1.45; y = 11.5
    def blade(bm, w=w, h=h):
        a = [bm.verts.new((dx, 0, dz)) for dx, dz in ((-w / 2, 1.0), (w / 2, 1.0), (w / 2, 1.0 - h * .75), (-w / 2, 1.0 - h))]; f = bm.faces.new(a); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, -.05, 0))
    finish(bl._mesh('blade', blade, (x, y, -19.72)), chrome, 'room'); box('kh', x - .16, x + .16, y + 1, y + 2.1, -19.82, -19.6, black, bevel=.07, col=False)

# ---- hood on its ceiling track ---------------------------------------------
s0 = len(STATICS); box('hd', 11.5, 19.5, 15.75, 17, -20, -14, black, group='m', bevel=.12); box('hdt', 11.7, 19.3, 16.98, 17.03, -19.8, -14.2, steel, group='m', bevel=.02, col=False)
box('hdf', 12.2, 18.8, 15.72, 15.76, -19.3, -14.7, steel, group='m', bevel=0, col=False); box('hdl', 12.2, 18.8, 15.7, 15.74, -14.6, -14.5, led, group='m', bevel=0, col=False)
cyl('hdr', 15.5, 17, 33.2, -17, .32, steel, group='m', bevel=0)
mover('m', 'hood', (15.5, 17, -17), s0)
box('track1', 15.2, 15.8, 26.8, 27, -18, 2.1, black, bevel=0, col=False); box('track2', 8.9, 15.8, 26.8, 27, 1.5, 2.1, black, bevel=0, col=False)
# swinging pans: tall rod, heavy copper bowl
for n, z in (('pan_a', -8.6), ('pan_b', -3.6)):
    lathe('pan', [(0, -.75), (.75, -.72), (.95, -.55), (1.05, .5), (1.12, .55), (1.0, .55), (.92, -.45), (.7, -.62), (0, -.65)], (15.5, 19.1, z), copper, group='m')
    tube('panr', [(15.5, 19.6, z), (15.5, 25.3, z)], .05, iron, group='m'); tube('panb', [(14.45, 19.6, z), (15.5, 20.3, z), (16.55, 19.6, z)], .05, iron, group='m')
    o = take('m', n, (15.5, 19.1, z)); o['kind'] = 'prop'
    PROPS.append(dict(name=n, pos=[15.5, 19.1, z], half=[1.05, .65, 1.05], mass=6, friction=.4, bounce=.3, drag=.02, adrag=.2, colliders=[dict(type='cyl', half=[1.05, .65, 1.05], r=1.05)]))
box('panrail', 11, 20, 25.25, 25.4, -8.67, -8.53, black, col=False); box('panrail2', 11, 20, 25.25, 25.4, -3.67, -3.53, black, col=False)
for z in (-8.6, -3.6):
    for x in (11.2, 19.8): cyl('pr', x, 25.3, 27, z, .05, black, bevel=0, col=False)

# ---- island ---------------------------------------------------------------
box('islw1', -10, -9.6, 0, 9.2, -2, 6, marble, bevel=.04); box('islw2', 13.6, 14, 0, 9.2, -2, 6, marble, bevel=.04); box('islt', -10, 14, 8.8, 9.2, -2, 6, marble, bevel=.04)
box('islb', -9.6, 13.6, .8, 8.8, -1.6, 1.6, oak, bevel=0); box('islb2', 1.3, 13.6, .8, 8.8, 1.6, 5.4, oak, bevel=0); box('islk', -9.4, 13.4, 0, .8, -1.2, 5, black, bevel=0, col=False); solid(-9.6, 13.6, 0, 8.8, -1.6, 5.6) # the drawers slide out of it
for i in range(4): box('ofr', 1.33 + i * 3.07, 1.33 + i * 3.07 + 3.01, .85, 8.72, 5.4, 5.6, oak, bevel=.03, col=False, rot=True)
for i, (x, top) in enumerate(((-8.1, 7.2), (-5.5, 5.2), (-2.9, 3.2), (-.3, 1.5))):
    s0 = len(STATICS); lo = max(.85, top - 1.9)
    box('dr', x - 1.27, x + 1.27, lo, top, 1.75, 5.4, oak, group='m', bevel=.03); box('drf', x - 1.28, x + 1.28, lo, min(8.72, top + .05), 5.4, 5.6, oak, group='m', bevel=.03, rot=True)
    box('dri', x - 1.1, x + 1.1, top, top + .02, 1.9, 5.25, linen, group='m', bevel=0, col=False)
    for k in range(3): box('spoon', x - .75 + k * .6, x - .55 + k * .6, top + .02, top + .07, 2.3, 4.7, steel, group='m', bevel=.02, col=False)
    mover('m', f'drawer{i}', (x, top - .5, 3.6), s0)
for i, (x, y0, y1) in enumerate(((-8.1, 7.27, 8.72), (-8.1, .85, 5.28), (-5.5, 5.27, 8.72), (-5.5, .85, 3.28), (-2.9, 3.27, 8.72), (-2.9, .85, 1.28), (-.3, 1.57, 8.72))): box('ff', x - 1.28, x + 1.28, y0, y1, 5.4, 5.6, oak, bevel=.03, col=False, rot=True)
# digital scale
box('sc', -6.2, -1.8, 9.2, 9.42, -.2, 4.6, white, bevel=.08); box('scp', -6.05, -1.95, 9.42, 9.55, -.05, 4.05, steel, bevel=.05)
for a in ((-6.05, -5.95, -.05, 4.05), (-2.05, -1.95, -.05, 4.05), (-6.05, -1.95, -.05, .05), (-6.05, -1.95, 3.95, 4.05)): box('scr', a[0], a[1], 9.5, 9.75, a[2], a[3], steel, bevel=.03)
# stools, bowl, plants, small life
for x in (4, 8.2, 12.2):
    cyl('seat', x, 6.5, 6.95, 8.4, 1.6, oak, bevel=.14); cyl('foot', x, 0, .16, 8.4, 1.5, black, bevel=.05); cyl('stem', x, .1, 6.5, 8.4, .17, black, bevel=0)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.05, minor_radius=.08, major_segments=48, minor_segments=10, location=P(x, 2.4, 8.4)); finish(bpy.context.object, black, 'room', smooth=True)
model('wooden_bowl_01', 11, 9.2, 2.2, height=1.5, col='cyl')
model('calathea_orbifolia_01', 12.3, 9.2, 4.6, height=3.6, col=None) if 0 else None
lathe('vase', [(0, 0), (.62, 0), (.7, .08), (.95, .9), (.9, 1.7), (.42, 2.5), (.36, 2.9), (.46, 3.15), (.38, 3.12), (.29, 2.9), (0, 2.6)], (1.6, 9.2, -1.0), concrete, col=1)
model('wooden_cutting_board', 3.4, 9.2, 4.6, height=.24, col='box')
model('potted_plant_04', 22, 0, 15.5, height=13, col=None); collide(type='cyl', pos=(22, 2, 15.5), half=[2, 2, 2], r=2)
model('potted_plant_04', -22.5, 0, 16, height=11, col=None, ry=1.7); collide(type='cyl', pos=(-22.5, 2, 16), half=[1.8, 2, 1.8], r=1.8)
model('tea_set_01', 24.4, 14.7, -18.6, height=1.6, col=None) if 0 else None
model('wine_bottles_01', -23.7, 24.5, -16.5, height=3, col=None) if 0 else None
model('ceramic_vase_03', -10.8, C, -19.1, height=2.4, col='cyl') if 0 else None
# framed art on the left wall, rug by the door
box('frame', -25.99, -25.8, 10, 19, -4, 8, oak, col=False); box('art', -25.82, -25.78, 10.4, 18.6, -3.6, 7.6, paper, col=False, bevel=0)
for i, (y, z, r, m1) in enumerate(((14.6, .4, 2.6, clay), (13.2, 3.9, 1.7, sage), (16.4, 4.2, 1.0, black))): cyl('artc', -25.77, y - .01, y + .01, z, r, m1, axis='x', bevel=0, col=False)
box('rug', -14, 14, 0, .12, 9.6, 18.4, linen, bevel=.05)
# island pendants
for x in (-7.5, -3, 1.5):
    lathe('pend', [(0, 1.5), (.12, 1.5), (.14, 1.2), (.5, 1.05), (1.35, .2), (1.4, 0), (1.34, 0), (1.28, .2), (.45, .98), (0, 1.0)], (x, 17.5, 2), black); cyl('pendc', x, 19, 27, 2, .03, black, bevel=0, col=False, seg=8); lathe('bulb', [(0, .15), (.35, .3), (.42, .6), (.2, .9), (0, .95)], (x, 17.5, 2), lampglow)

# ---- glass (not lightmapped) -------------------------------------------------
box('g1', -4.7, 3.7, C, 12.4, -13.62, -13.52, glass, group='glass', bevel=.02)
box('gw', 26.2, 26.26, .5, 24.5, -10.5, 18.5, glass, group='glass', bevel=0, col=False)
for n, a, b, hx in (('door_l', -5.98, .0, -.8), ('door_r', 0, 5.98, .8)):
    s0 = len(STATICS); box('dg', a + .2, b - .2, .4, 20.6, 19.85, 19.93, glass, group='m', bevel=0, col=False); collide(type='box', pos=((a + b) / 2, 10.4, 19.9), half=(2.98, 10.4, .15))
    for q in ((a, a + .25, 0, 20.8), (b - .25, b, 0, 20.8), (a, b, 0, .5), (a, b, 20.4, 20.8)): box('df', q[0], q[1], q[2], q[3], 19.75, 20.03, black, group='m', bevel=.02, col=False)
    tube('dh', [(hx, .35, 19.75), (hx, .35, 19.4), (hx, 1.2, 19.35), (hx, 9, 19.35), (hx, 9.6, 19.4), (hx, 9.6, 19.75)], .1, brass, group='m')
    solid(hx - .1, hx + .1, .35, 9.6, 19.25, 19.75); mover('m', n, ((a + b) / 2, 10.4, 19.9), s0)
box('hallfloor', -20, 20, -1.05, -.01, 20, 48, floor, bevel=0, col=False) if 0 else None

# ---- sliding sink board, vacuum -----------------------------------------------
s0 = len(STATICS); box('sb', 3.7, 11.7, 9.01, 9.2, -16.9, -14.9, oak, group='m', bevel=.05); STATICS.pop()
def board():
    # Parked under the counter lip to the right; it slides left over the basin
    o = take('m', 'sink_board', (7.7, 9.1, -15.9)); o['kind'] = 'mover'
    MOVERS['sink_board'] = dict(name='sink_board', pos=[7.7, 8.9, -15.9], colliders=[dict(type='box', pos=[0, 0, 0], half=[4.05, .1, 1.0])])
    o.location = P(7.7, 8.9, -15.9)
board()
s0 = len(STATICS); cyl('v', 0, 0, .8, 0, 1.75, white, group='m', bevel=.18); cyl('v2', 0, .78, .84, 0, 1.2, bglass, group='m', bevel=.02, col=False); cyl('v3', 0, .8, 1.02, -.75, .42, black, group='m', bevel=.06, col=False); cyl('v4', 0, .1, .3, 0, 1.78, rubber, group='m', bevel=.03, col=False)
mover('m', 'vacuum', (0, .45, 0), s0); 

# ---- loose props -----------------------------------------------------------
box('sp1', -3.9, -1.3, 6.4, 6.85, -16.9, -15.1, sponge_y, group='m', bevel=.1, col=False); box('sp2', -3.9, -1.3, 6.85, 7.0, -16.9, -15.1, sponge_g, group='m', bevel=.05, col=False)
o = take('m', 'sponge', (-2.6, 6.7, -16.0)); GROUP['m'] = [o]; o['group'] = 'm'; prop(o, 'sponge', 2.2, 'box', .95, .05, float=1.0, adrag=.8); GROUP.pop('m', None)
def fruit(a, n, x, z, h, mass, **k): prop(model(a, x, 9.21, z, height=h, group='f', col=None), n, mass, **k)
fruit('food_apple_01', 'apple1', 5, 1.5, .85, 1.8, friction=.55); fruit('food_apple_01', 'apple2', 6.6, 3.6, .9, 1.9, friction=.55); fruit('food_apple_01', 'apple3', 9, 4.4, .82, 1.7, friction=.55)
fruit('lemon', 'lemon1', 2.6, .6, .62, 1.1, friction=.6); fruit('lemon', 'lemon2', 7.8, 1.9, .6, 1.0, friction=.6)
fruit('yellow_onion', 'onion', 4, 3.0, .8, 1.5, friction=.5); fruit('food_lime_01', 'lime', .2, -1, .52, .7, friction=.55)

# ---- curios for the artifact shelf ---------------------------------------------
for a, n, h in (('carved_wooden_elephant', 'art_elephant', 1.0), ('vintage_pocket_watch', 'art_watch', .95), ('brass_goblets', 'art_goblet', 1.1)):
    o = model(a, 0, 0, 0, height=h, group='f', col=None); o.name = n; GROUP['f'].remove(o); c, _ = bounds(o); o.data.transform(Matrix.Translation(-(P(*c)))); o.location = P(0, -30, 0); o['kind'] = 'art'

write_geo(os.path.join(HERE, '..', 'src', 'levels', 'house', 'kitchen.geo.json'))
print('GEO', len(STATICS), 'statics', len(MOVERS), 'movers', len(PROPS), 'props', {k: len(v) for k, v in GROUP.items()})
STATICGROUPS = ['room', 'decor']
for g in STATICGROUPS: join_group(g)
o = join_group('glass'); o.name = 'glass'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'kitchen.blend'))
for o in bpy.data.objects: print(o.name, o.type, len(o.data.polygons) if o.type == 'MESH' else '', len(o.data.materials) if o.type == 'MESH' else '')
