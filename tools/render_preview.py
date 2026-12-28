"""Quick look at a built scene. python render_preview.py scene outdir"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
from lighting import setup
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, '..', '.cache', 'build', sys.argv[1] + '.blend')); setup(room=sys.argv[1])
s = bpy.context.scene; s.cycles.samples = int(os.environ.get('SPP', 24)); s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 960, 540
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.clip_end = 500
VIEWS = {'laundry': (('bath', (-17, 15, 14), (-29, 4, -9), 18), ('shelf', (-13, 15, 6), (-5, 8, -13), 18), ('laundry', (4, 17, 16), (22, 6, -10), 17), ('machine', (14.2, 9, 8), (14.2, 6, -12), 24), ('drum', (14.2, 6, -10.9), (14.2, 5, -16), 14), ('right', (12, 15, 15), (34, 8, -2), 20)),
  'living': (('wide', (24, 18, 18), (-8, 5, -8), 18), ('left', (-24, 15, 17), (4, 6, -8), 18), ('bench', (-9, 12.5, -3), (-14, 8, -19), 22), ('deck', (-3, 13, -7), (2, 7.5, -17.5), 24), ('shelf', (9, 13, -8), (15, 10, -17), 24), ('right', (-4, 14, 14), (22, 8, -6), 20), ('sofa', (-20, 10, -4), (-6, 5, 8), 24)), 'dining': (('wide', (24, 17, 18), (-10, 6, -8), 20), ('table', (17, 13, 9), (2, 8, -1), 26), ('bar', (-3, 14, 12), (-24, 9, -2), 24), ('side', (-9, 13.5, -9), (14, 9.5, -18), 20), ('door', (-9, 11.5, 2.5), (0, 9.5, 0), 24), ('win', (-10, 13, -8), (26, 11, 4), 20), ('floor', (24, 3, 15), (10, 4, -4), 22)), 'kitchen': (('wide', (-22, 17, 17), (6, 9, -14), 20), ('left', (-9, 14, -4), (-7, 10.5, -18), 24), ('right', (16, 14, -3), (17, 11.5, -18), 22), ('island', (-6, 14.5, 14), (0, 8, 0), 26))}
for n, a, b, l in VIEWS[sys.argv[1]]:
    if len(sys.argv) > 3 and n not in sys.argv[3].split(','): continue
    cam.location = P(*a); cam.data.lens = l; cam.rotation_euler = (P(*b) - P(*a)).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = os.path.join(sys.argv[2], n + '.png'); bpy.ops.render.render(write_still=True)
