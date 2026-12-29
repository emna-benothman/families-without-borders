# blender -b --python lit.py -- name : lit views of the exported glb (head front, head 3/4, body front, body 3/4, side)
import bpy, sys, os, math, numpy as np
from mathutils import Vector
S = os.path.dirname(os.path.abspath(__file__)); n = sys.argv[sys.argv.index("--")+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"C:\Users\moonm\Downloads\ccca3\models\%s.glb" % n)
sc = bpy.context.scene
o = max((x for x in sc.objects if x.type == 'MESH'), key=lambda x: len(x.data.vertices))
top = max((o.matrix_world @ v.co).z for v in o.data.vertices); X0 = o.matrix_world.translation.x
cam = bpy.data.cameras.new("c"); cam.type = 'ORTHO'
c = bpy.data.objects.new("c", cam); sc.collection.objects.link(c); sc.camera = c
def sun(e, rx, rz):
    l = bpy.data.lights.new("s", 'SUN'); l.energy = e; lo = bpy.data.objects.new("s", l); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(rx), 0, math.radians(rz))
sun(2.2, 55, 20); sun(1.2, 65, -50); sun(1.0, 60, 150)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.35,0.35,0.35,1)
sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'BLENDER_EEVEE'
def shot(az, zc, scale, W, H):
    sc.render.resolution_x, sc.render.resolution_y = W, H; cam.ortho_scale = scale; W = W if abs(az) < 60 else 520; sc.render.resolution_x = W
    a = math.radians(az); d = Vector((math.sin(a), -math.cos(a), 0)); c.location = Vector((X0, -0.02 if abs(az) > 60 else 0, zc)) + d*3
    c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(S, "a.png"); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath); r = np.array(im.pixels[:], np.float32).reshape(H, W, 4); bpy.data.images.remove(im); return r
head = [shot(az, top-0.19, 0.44, 440, 560) for az in (0, -40, -90)]
body = [shot(az, top/2, top*1.03, 240, 560) for az in (0, -40)]
a = np.concatenate(head + body, 1)
im = bpy.data.images.new("o", a.shape[1], a.shape[0], alpha=True); im.pixels = a.ravel()
im.filepath_raw = os.path.join(r"C:\Users\moonm\Downloads\ccca3\previews", n + "_lit.png"); im.file_format = 'PNG'; im.save()
