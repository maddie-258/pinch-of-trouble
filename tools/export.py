"""Export a baked scene to glTF for the game: python export.py scene"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
B = os.path.join(HERE, '..', '.cache', 'build'); n = sys.argv[1]
bpy.ops.wm.open_mainfile(filepath=f'{B}/{n}_uv.blend')
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name == 'glass': o['kind'] = 'glass'
bpy.ops.export_scene.gltf(filepath=f'{B}/{n}.glb', export_format='GLB', export_apply=False, export_extras=True, export_yup=True, export_image_format='AUTO', export_lights=False, export_cameras=False, export_tangents=False, export_animations=False)
