"""Daylight from the garden windows plus warm ceiling and shelf lights. Shared by previews, light baking and the reflection probe."""
from bl import *
import numpy as np
# Per room: which way the sunlight travels (Blender axes), its strength and colour, the sky image and how bright it is. Matches `light` in src/levels/index.js.
DAY = ((-0.80, 0.42, -0.36), 11, (1, .9, .76), 'suburban_garden', 2.4)  # in through the right-hand windows
SUN = {'living': ((0.88, 0.40, -0.25), 10, (1, .62, .32), 'living_sky', 1.5), 'laundry': ((0.72, 0.30, -0.62), 1.6, (.80, .90, 1), 'laundry_sky', 3.2)}  # low through the glass wall on the left

# Ceiling strips (xs, zs, height) and hanging lamps (x, y, z) of each room
LAMPS = {'laundry': ((-27, -12, 12, 27), (-9, 9), 25.8, ((-7, 14.2, -8.9), (-27, 15.6, 5.3), (7.2, 15.2, 8.7), (24.5, 17.6, -4.3), (14.2, 9.4, -11.6, 170))), 'living': ((-15, 0, 15), (-9, 9), 26.8, ((3, 14.4, 9.6),)), 'kitchen': ((-18, -6, 6, 18), (-9.5, 10), 26.8, ((-7.5, 17.6, 2), (-3, 17.6, 2), (1.5, 17.6, 2))), 'dining': ((-18, -6, 6, 18), (-10, 11), 26.8, ((-6.5, 16.2, 0), (7.5, 17, 0)))}
def setup(sun=True, world=True, lamps=True, room='kitchen'):
    s = bpy.context.scene; way, power, tint, sky, bright = SUN.get(room, DAY)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    i = bpy.data.images.load(f'{PH}/hdri/{sky}.hdr'); px = np.empty(len(i.pixels), 'f4'); i.pixels.foreach_get(px)
    np.clip(px, 0, 6, out=px); i.pixels.foreach_set(px); i.update(); i.pack()
    e = n.new('ShaderNodeTexEnvironment'); e.image = i; l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = bright if world else 0
    if sun:
        L = bpy.data.lights.new('sun', 'SUN'); L.energy = power; L.angle = .012; L.color = tint
        o = bpy.data.objects.new('sun', L); s.collection.objects.link(o); o.rotation_euler = Vector(way).to_track_quat('-Z', 'Y').to_euler()
    if lamps:
        xs, zs, top, hang = LAMPS[room]
        for x in xs:
            for z in zs:
                L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = 10; L.size_y = .6; L.energy = {'living': 480, 'laundry': 430}.get(room, 1500); L.color = (1, .92, .82) if room == 'laundry' else (1, .84, .66)
                o = bpy.data.objects.new('a', L); s.collection.objects.link(o); o.location = P(x, top, z)
        for q in hang:
            L = bpy.data.lights.new('p', 'POINT'); L.energy = q[3] if len(q) > 3 else 420; L.shadow_soft_size = .4; L.color = (1, .78, .52)
            o = bpy.data.objects.new('p', L); s.collection.objects.link(o); o.location = P(*q[:3])
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
    s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5; s.cycles.sample_clamp_indirect = 12; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
