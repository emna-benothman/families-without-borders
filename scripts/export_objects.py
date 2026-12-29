# export each non-character collection of famille_2050.blend to models/*.glb (the .blend is not saved)
import bpy, os
P = r"C:\Users\moonm\Downloads\ccca3"; M = os.path.join(P, "models"); os.makedirs(M, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(P, "famille_2050.blend"))
skip = ("father", "mother", "son", "daughter", "grandmother")
print("COLL", [(c.name, [o.name for o in c.all_objects]) for c in bpy.context.scene.collection.children])
for c in bpy.context.scene.collection.children:
    if c.name.lower() in skip or not c.all_objects: continue
    objs = list(c.all_objects); roots = [o for o in objs if o.parent not in objs]
    pts = [o.matrix_world @ v.co for o in objs if o.type == 'MESH' for v in o.data.vertices]
    cx = (min(p.x for p in pts) + max(p.x for p in pts))/2; cy = (min(p.y for p in pts) + max(p.y for p in pts))/2
    for o in roots: o.location.x -= cx; o.location.y -= cy
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.hide_set(False); o.select_set(True)
    f = os.path.join(M, c.name.lower().replace(" ", "_") + ".glb")
    bpy.ops.export_scene.gltf(filepath=f, export_format="GLB", use_selection=True)
    tris = 0
    for o in objs:
        if o.type == 'MESH': o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    zs = [(o.matrix_world @ v.co).z for o in objs if o.type == 'MESH' for v in o.data.vertices]
    print("OUT", os.path.basename(f), tris, round(min(zs), 3), round(max(zs), 3))
