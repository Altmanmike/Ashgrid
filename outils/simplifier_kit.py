# Simplifie un kit de façade Poly Haven (gltf) avant de l'empaqueter pour le jeu.
# Les murs percés du kit immeuble font 3 000 à 6 700 triangles pour une surface presque plate :
# une dissolution planaire (1°, en gardant coutures d'UV, matières et arêtes vives) les divise par 4 à 5
# sans changer leur forme. --collapse : réduction à 35 % (escalier de secours, pièces fines).
# usage : blender -b --factory-startup -P outils/simplifier_kit.py -- entree.gltf sortie.gltf [--collapse]
import bpy, sys, math
argv = sys.argv[sys.argv.index('--') + 1:]
src, dst, collapse = argv[0], argv[1], '--collapse' in argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
before = after = 0
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': continue
    n0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
    before += n0
    if n0 > 200:
        m = o.modifiers.new('dec', 'DECIMATE')
        if collapse:
            m.decimate_type = 'COLLAPSE'; m.ratio = 0.35
        else:
            m.decimate_type = 'DISSOLVE'; m.angle_limit = math.radians(1.0); m.delimit = {'UV', 'MATERIAL', 'SEAM', 'SHARP'}
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='dec')
        o.select_set(False)
    after += sum(len(p.vertices) - 2 for p in o.data.polygons)
print('triangles', before, '->', after)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLTF_SEPARATE', export_image_format='JPEG', export_yup=True)
