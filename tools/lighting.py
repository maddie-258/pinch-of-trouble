"""Daylight from the garden windows plus warm ceiling and shelf lights. Shared by previews, light baking and the reflection probe."""
from bl import *
import numpy as np
SUN_DIR = Vector((-0.80, 0.42, -0.36))  # Blender axes: in through the right-hand windows, towards the counter

# Ceiling strips (xs, zs, height) and hanging lamps (x, y, z) of each room
LAMPS = {'kitchen': ((-18, -6, 6, 18), (-9.5, 10), 26.8, ((-7.5, 17.6, 2), (-3, 17.6, 2), (1.5, 17.6, 2))), 'dining': ((-18, -6, 6, 18), (-10, 11), 26.8, ((-6.5, 16.2, 0), (7.5, 17, 0)))}
def setup(sun=True, world=True, lamps=True, room='kitchen'):
    s = bpy.context.scene
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    i = bpy.data.images.load(f'{PH}/hdri/suburban_garden.hdr'); px = np.empty(len(i.pixels), 'f4'); i.pixels.foreach_get(px)
    np.clip(px, 0, 6, out=px); i.pixels.foreach_set(px); i.update(); i.pack()
    e = n.new('ShaderNodeTexEnvironment'); e.image = i; l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = 2.4 if world else 0
    if sun:
        L = bpy.data.lights.new('sun', 'SUN'); L.energy = 11; L.angle = .012; L.color = (1, .9, .76)
        o = bpy.data.objects.new('sun', L); s.collection.objects.link(o); o.rotation_euler = SUN_DIR.to_track_quat('-Z', 'Y').to_euler()
    if lamps:
        xs, zs, top, hang = LAMPS[room]
        for x in xs:
            for z in zs:
                L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = 10; L.size_y = .6; L.energy = 1500; L.color = (1, .84, .66)
                o = bpy.data.objects.new('a', L); s.collection.objects.link(o); o.location = P(x, top, z)
        for q in hang:
            L = bpy.data.lights.new('p', 'POINT'); L.energy = 420; L.shadow_soft_size = .4; L.color = (1, .78, .52)
            o = bpy.data.objects.new('p', L); s.collection.objects.link(o); o.location = P(*q)
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
    s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5; s.cycles.sample_clamp_indirect = 12; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
