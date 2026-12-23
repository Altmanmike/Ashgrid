# blender -b --factory-startup -P outils/reduire_tour.py -- cgtrader_optimized_12.fbx assets/decor3d/tour_relais.glb 0.04 apercu.png
# tour lointaine : tout fusionné, transformations appliquées, réduite (collapse), sans matière ni UV
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
src, dst, ratio, png = a[0], a[1], float(a[2]), a[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects: o.select_set(o in ms)
bpy.context.view_layer.objects.active = ms[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.name = o.data.name = 'tour'
for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
o.data.materials.clear()
# fusionne les sommets confondus, puis réduit
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.002); bpy.ops.object.mode_set(mode='OBJECT')
d = o.modifiers.new('d', 'DECIMATE'); d.decimate_type = 'COLLAPSE'; d.ratio = ratio
bpy.ops.object.modifier_apply(modifier='d')
o.data.calc_loop_triangles()
bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
lo = Vector(map(min, *bb)); hi = Vector(map(max, *bb))
print('TOUR tris', len(o.data.loop_triangles), 'min', tuple(round(v, 2) for v in lo), 'max', tuple(round(v, 2) for v in hi))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=False, export_yup=True)
# silhouette sur ciel clair, vue de loin
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'
sc.render.resolution_x = 480; sc.render.resolution_y = 640
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.55, 0.6, 0.7)
sc.display.shading.background_type = 'WORLD'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
ctr = (lo + hi) / 2; R = (hi - lo).length * 1.6
cam.location = ctr + Vector((R * 0.8, -R * 0.6, -ctr.z + 2))
cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = png
bpy.ops.render.render(write_still=True)
