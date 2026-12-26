"""Quick look at a built scene. python render_preview.py scene outdir"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
from lighting import setup
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, '..', '.cache', 'build', sys.argv[1] + '.blend')); setup()
s = bpy.context.scene; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 960, 540
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.clip_end = 500
for n, a, b, l in (('wide', (-22, 17, 17), (6, 9, -14), 20), ('left', (-9, 14, -4), (-7, 10.5, -18), 24), ('right', (16, 14, -3), (17, 11.5, -18), 22), ('island', (-6, 14.5, 14), (0, 8, 0), 26)):
    if len(sys.argv) > 3 and n not in sys.argv[3].split(','): continue
    cam.location = P(*a); cam.data.lens = l; cam.rotation_euler = (P(*b) - P(*a)).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = os.path.join(sys.argv[2], n + '.png'); bpy.ops.render.render(write_still=True)
