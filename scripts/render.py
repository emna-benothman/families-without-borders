import bpy, numpy as np, os, math
from mathutils import Vector
OUT = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
REF = r"C:\Users\moonm\Downloads\ccca3\references"

def _load(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]; bpy.data.images.remove(im); return a

def shot(objs, azim, elev, H, W=None, lens=None, margin=1.08):
    """Render objs alone in a throwaway scene. azim 0 = front (camera on -Y)."""
    sc = bpy.data.scenes.new("_r")
    copies = []
    for o in objs:
        c = o.copy(); c.location = (0, 0, 0) if len(objs) == 1 else o.location; sc.collection.objects.link(c); copies.append(c)
    sc.view_layers[0].update()
    pts = [c.matrix_world @ Vector(v) for c in copies for v in c.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    ctr = (mn + mx) / 2
    a, e = math.radians(azim), math.radians(elev)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam = bpy.data.cameras.new("_c"); co = bpy.data.objects.new("_c", cam); sc.collection.objects.link(co)
    rot = d.to_track_quat('Z', 'Y'); co.rotation_euler = rot.to_euler()
    inv = rot.inverted(); q = [inv @ (p - ctr) for p in pts]
    w = 2 * max(abs(p.x) for p in q); h = 2 * max(abs(p.y) for p in q)
    if W is None: W = max(64, int(H * w / h))
    sc.render.resolution_x, sc.render.resolution_y = W, H
    if lens:
        cam.lens = lens; dist = max(w, h) * margin * lens / 36
    else:
        cam.type = 'ORTHO'; cam.ortho_scale = max(w * H / W, h) * margin if H >= W else max(w, h * W / H) * margin
        dist = 10
    co.location = ctr + d * dist; sc.camera = co
    wd = bpy.data.worlds.new("_w"); wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.8, 0.8, 0.82, 1); bg.inputs[1].default_value = 0.6; sc.world = wd
    lights = []
    for el, az, s in ((50, -30, 2.2), (25, 60, 0.9), (30, 180, 0.8)):
        L = bpy.data.lights.new("_l", 'SUN'); L.energy = s; L.angle = 0.4; L.use_shadow = False
        lo = bpy.data.objects.new("_l", L); sc.collection.objects.link(lo)
        aa, ee = math.radians(az), math.radians(el)
        lo.rotation_euler = Vector((math.sin(aa) * math.cos(ee), -math.cos(aa) * math.cos(ee), math.sin(ee))).to_track_quat('Z', 'Y').to_euler()
        lights.append(lo)
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'FLAT'; sc.display.shading.show_specular_highlight = False; sc.display.shading.color_type = 'TEXTURE'; sc.display.render_aa = '16'; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    p = os.path.join(OUT, "_shot.png"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True, scene=sc.name)
    a_ = _load(p)
    for o in list(sc.collection.objects):
        data = o.data; bpy.data.objects.remove(o)
        if isinstance(data, bpy.types.Camera): bpy.data.cameras.remove(data)
        elif isinstance(data, bpy.types.Light): bpy.data.lights.remove(data)
    bpy.data.scenes.remove(sc); bpy.data.worlds.remove(wd)
    al = a_[..., 3:4]
    out = a_.copy(); out[..., :3] = a_[..., :3] * al + 0.66 * (1 - al); out[..., 3] = 1
    return out

def ref(name, x0, y0, x1, y1, H):
    a = _load(os.path.join(REF, name))[y0:y1, x0:x1]
    h, w = a.shape[:2]; W = int(H * w / h)
    X = np.clip((np.arange(W) + .5) / W * w - .5, 0, w - 1.001); Y = np.clip((np.arange(H) + .5) / H * h - .5, 0, h - 1.001)
    x = X.astype(int); y = Y.astype(int); fx = (X - x)[None, :, None]; fy = (Y - y)[:, None, None]
    return (a[y][:, x] * (1 - fx) + a[y][:, x + 1] * fx) * (1 - fy) + (a[y + 1][:, x] * (1 - fx) + a[y + 1][:, x + 1] * fx) * fy

def sheet(rows, path):
    """rows: list of lists of images; labels are positional."""
    def pad(a, H, W):
        o = np.full((H, W, 4), 0.66, np.float32); o[..., 3] = 1
        o[:a.shape[0], :a.shape[1]] = a; return o
    built = []
    for r in rows:
        H = max(i.shape[0] for i in r)
        parts = []
        for i in r:
            parts += [pad(i, H, i.shape[1]), pad(np.zeros((0, 0, 4)), H, 12)]
        built.append(np.concatenate(parts, 1))
    W = max(b.shape[1] for b in built)
    full = []
    for b in built:
        full += [pad(b, b.shape[0], W), np.tile(np.array([0.2, 0.2, 0.2, 1], np.float32), (6, W, 1))]
    a = np.concatenate(full, 0)
    h, w = a.shape[:2]
    im = bpy.data.images.new("_s", w, h, alpha=True); im.pixels = a[::-1].ravel()
    im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    return path
