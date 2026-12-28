"""Bake lightmaps (indirect light plus all lamps; the sun itself stays real-time so characters cast shadows) and a reflection probe.
python bake.py scene [size] [samples]  ->  .cache/build/<scene>_lm_<group>.npy, <scene>_probe.npy, <scene>_baked.blend"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import numpy as np
from lighting import setup
MOVING = {'chair', 'knife', 'card0', 'card1', 'card2', 'card3', 'tray', 'lamp', 'draw', 'lantern', 'exit_door', 'ring0', 'ring1', 'ring2', 'ring3', 'ring4'} | {'cush0', 'cush1', 'trolley', 'mir0', 'mir1', 'lid', 'platter', 'arm', 'slider', 'grill', 'mobile', 'vacuum', 'offbtn'} | {f'{k}{i}' for k in ('step', 'book') for i in range(8)} | {'board', 'boat', 'hot', 'pump', 'towel', 'flap', 'port', 'drum', 'stop'} | {f'{k}{i}' for k in ('toy', 'soap', 'tray', 'wheel', 'crank') for i in range(6)}
PROBE = {'kitchen': (2, 13.5, -7), 'dining': (0, 13, 8), 'living': (3, 13, 2), 'laundry': (-11, 13, 4)}
name = sys.argv[1]; only = sys.argv[2]; size = int(sys.argv[3]); spp = int(sys.argv[4])
B = os.path.join(HERE, '..', '.cache', 'build'); bpy.ops.wm.open_mainfile(filepath=f'{B}/{name}.blend')
s = bpy.context.scene; s.cycles.use_denoising = False
if only == 'uv':
    for o in [o for o in bpy.data.objects if o.name.startswith('static_') and o.name != 'static_flora']: lightmap_uv(o, .0016)
    bpy.ops.wm.save_as_mainfile(filepath=f'{B}/{name}_uv.blend'); sys.exit()
bpy.ops.wm.open_mainfile(filepath=f'{B}/{name}_uv.blend'); s = bpy.context.scene
for o in bpy.data.objects:
    # Moving parts must not leave their shadow baked into the room; only the parked, heavy ones stay
    if o.get('kind') in ('prop', 'art') or o.name in ('vacuum', 'basket', 'sink_board') or name != 'kitchen' and o.name in MOVING: o.hide_render = True
def bake(o, sun, lamps, direct):
    for L in [x for x in bpy.data.objects if x.type == 'LIGHT']: bpy.data.objects.remove(L)
    setup(sun=sun, world=lamps, lamps=lamps, room=name); s.cycles.samples = spp; s.cycles.use_denoising = False
    im = bpy.data.images.new('lm', size, size, float_buffer=True)
    for m in o.data.materials:
        n = m.node_tree.nodes; t = n.get('BAKE') or n.new('ShaderNodeTexImage'); t.name = 'BAKE'; t.image = im; n.active = t
        for x in n: x.select = x == t
    select(o); o.data.uv_layers.active = o.data.uv_layers['Lightmap']
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'} if direct else {'INDIRECT'}, margin=6, uv_layer='Lightmap')
    a = np.empty(size * size * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(size, size, 4)[..., :3].copy()
if only == 'probe':
    setup(room=name); s.render.resolution_x, s.render.resolution_y = 1024, 512; s.cycles.samples = spp; s.cycles.use_denoising = True
    c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('p', c); s.collection.objects.link(o); s.camera = o
    o.location = P(*PROBE[name]); o.rotation_euler = (math.pi / 2, 0, 0)
    s.render.image_settings.file_format = 'HDR'; s.render.filepath = f'{B}/{name}_probe.hdr'; s.view_settings.view_transform = 'Raw' if 0 else 'Standard'; bpy.ops.render.render(write_still=True); sys.exit()
o = bpy.data.objects['static_' + only]; t = time.time()
a = bake(o, False, True, True); b = bake(o, True, False, False)
np.save(f'{B}/{name}_lm_{only}.npy', a + b); print('BAKED', only, round(time.time() - t), 's mean', (a + b).mean(), 'max', (a + b).max())
