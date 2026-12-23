# blender -b --factory-startup -P outils/convertir_facade_fbx.py -- BuildingWall.fbx assets/decor3d/usine_facade.glb 2048 1024
# FBX -> GLB : transformations appliquées, sans couleurs de sommet ni second jeu d UV, émission coupée, textures réduites en JPEG
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]
src, dst, td, tn = a[0], a[1], int(a[2]), int(a[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
for x in bpy.context.scene.objects: x.select_set(x == o)
bpy.context.view_layer.objects.active = o
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.name = o.data.name = 'usine_facade'
for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
for im in bpy.data.images:
    s = tn if 'ormal' in im.name else td
    if im.size[0] > s:
        im.scale(s, s)
    print('IMG', im.name, tuple(im.size))
for m in bpy.data.materials:
    m.name = 'usine_facade'
    if m.use_nodes:
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        for l in list(m.node_tree.links):
            if l.to_node == b and l.to_socket.name.startswith('Emission'): m.node_tree.links.remove(l)
            elif l.to_node == b and l.to_socket.name in ('Roughness', 'Alpha'): m.node_tree.links.remove(l)
        b.inputs['Emission Strength'].default_value = 0
        b.inputs['Emission Color'].default_value = (0, 0, 0, 1)
        b.inputs['Roughness'].default_value = 0.92
    print('MAT', m.name, [n.type for n in m.node_tree.nodes] if m.use_nodes else '-')
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', use_selection=True, export_image_format='JPEG',
                          export_jpeg_quality=82, export_yup=True, export_apply=True)
