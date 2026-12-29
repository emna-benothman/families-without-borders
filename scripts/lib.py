import bpy, bmesh, numpy as np, os, math
from mathutils import Vector, Euler
PROJ_DIR = r"C:\Users\moonm\Downloads\ccca3"; REF = os.path.join(PROJ_DIR, "references")
S_DIR = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
SHEETS = {"adults": "9062258c-d970-45b7-800e-eb247002ac73.png", "kids": "5c353c02-c2fd-4ef8-8e5d-26af2c1618d8.png",
          "obj": "869475c1-8e46-44ff-a2af-fcbd9848e30b.png", "drone": "Planche de rendu d’un drone circulaire futuriste.png"}
_cache = {}
def sheet(k):
    if k not in _cache:
        im = bpy.data.images.load(os.path.join(REF, SHEETS[k]), check_existing=False); w, h = im.size
        _cache[k] = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im)
    return _cache[k]
def bil(a, X, Y):
    h, w = a.shape[:2]; X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001); xi = X.astype(int); yi = Y.astype(int)
    fx = (X-xi)[..., None]; fy = (Y-yi)[..., None]
    return (a[yi, xi]*(1-fx)*(1-fy) + a[yi, xi+1]*fx*(1-fy) + a[yi+1, xi]*(1-fx)*fy + a[yi+1, xi+1]*fx*fy).astype(np.float32)
def crop(a, box, W, H):
    x0, y0, x1, y1 = box
    X, Y = np.meshgrid(x0 + (np.arange(W)+.5)/W*(x1-x0) - .5, y0 + (np.arange(H)+.5)/H*(y1-y0) - .5)
    o = bil(a, X, Y); o[..., 3] = 1; return o
def fgmask(a):
    bg = np.median(a[5:15, 5:15, :3].reshape(-1, 3), 0); m = np.abs(a[..., :3] - bg).max(-1) > 0.075
    for ax in (0, 1):   # close pinholes
        m = m | (np.roll(m, 1, ax) & np.roll(m, -1, ax))
    return m
def fill(a, ok):
    a = a.copy(); ok = ok.copy()
    for _ in range(300):
        if ok.all(): break
        acc = np.zeros_like(a[..., :3]); cnt = np.zeros(ok.shape, np.float32)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            m = np.roll(ok, d, ax); acc += np.roll(a[..., :3], d, ax)*m[..., None]; cnt += m
        new = (~ok) & (cnt > 0); a[..., :3][new] = acc[new]/cnt[new][:, None]; ok |= new
    return a
def erode(m, n):
    for _ in range(n): m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m
def packed(name, a):
    if name in bpy.data.images: bpy.data.images.remove(bpy.data.images[name])
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.clip(a[::-1], 0, 1).astype(np.float32).ravel(); im.pack(); return im
def mat(name, a, rough=0.8, metal=0.0, emit=0.0, cull=False):
    if "M_"+name in bpy.data.materials: bpy.data.materials.remove(bpy.data.materials["M_"+name])
    m = bpy.data.materials.new("M_"+name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = packed("tex_"+name, a); t.location = (-450, 200); t.extension = 'EXTEND'
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Specular IOR Level"].default_value = 0.25
    if emit:
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit
    m.use_backface_culling = cull
    return m

class Mesh:
    def __init__(s):
        s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UVMap"); s.mats = []; s.w = []; s.tag = []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def v(s, p, w=None, tag=0):
        s.w.append(w or {}); s.tag.append(tag); return s.bm.verts.new(p)
    def f(s, vs, m, uvs=None, center=None):
        seen = []; u = []
        for i, v in enumerate(vs):
            if v not in seen: seen.append(v); u.append(uvs[i] if uvs else (0.5, 0.5))
        if len(seen) < 3: return None
        if center is not None:
            p = [v.co for v in seen]; n = Vector((0, 0, 0))
            for i in range(len(p)): n += p[i].cross(p[(i+1) % len(p)])
            if n.dot(sum(p, Vector())/len(p) - Vector(center)) < 0: seen.reverse(); u.reverse()
        fc = s.bm.faces.new(seen); fc.material_index = s.mi(m)
        for l, t in zip(fc.loops, u): l[s.uv].uv = t
        return fc
    def loft(s, rings, m, centers, uvf=None, caps=(False, False), closed=True):
        """rings: list of vertex lists. centers: one point per ring, to orient faces outward."""
        out = []; n = len(rings[0])
        for k in range(len(rings)-1):
            a, b = rings[k], rings[k+1]; c = (Vector(centers[k]) + Vector(centers[k+1]))/2
            for i in range(n if closed else n-1):
                j = (i+1) % n; uvs = [uvf(i, k), uvf(i+1, k), uvf(i+1, k+1), uvf(i, k+1)] if uvf else None
                out.append(s.f([a[i], a[j], b[j], b[i]], m, uvs, c))
        for want, ring, other, c in ((caps[0], rings[0], centers[1], centers[0]), (caps[1], rings[-1], centers[-2], centers[-1])):
            if want:
                uvs = [(0.5+0.3*math.cos(i*6.283/n), 0.5+0.3*math.sin(i*6.283/n)) for i in range(n)]
                out.append(s.f(ring, m, uvs, other))
        return [f for f in out if f]
    def build(s, name, coll, loc):
        remove_coll(coll)
        s.bm.verts.index_update()
        loose = [v for v in s.bm.verts if not v.link_faces]
        keep = [v.index for v in s.bm.verts if v.link_faces]
        s.w = [s.w[i] for i in keep]; s.tag = [s.tag[i] for i in keep]
        bmesh.ops.delete(s.bm, geom=loose, context='VERTS')
        bmesh.ops.triangulate(s.bm, faces=s.bm.faces[:])
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        idx = [p.material_index for p in me.polygons]
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set("material_index", idx)
        for p in me.polygons:
            p.use_smooth = me.materials[p.material_index].name.endswith(("_head", "_ear", "_neck", "_hair"))
        c = bpy.data.collections.new(coll); bpy.context.scene.collection.children.link(c)
        o = bpy.data.objects.new(name, me); c.objects.link(o); o.location = loc
        return o
def remove_coll(name):
    c = bpy.data.collections.get(name)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
def tris(o):
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def look(x, z=0.6, dist=2.5, yaw=20):
    for win in bpy.context.window_manager.windows:
        for a in win.screen.areas:
            if a.type == 'VIEW_3D':
                r = a.spaces.active.region_3d; r.view_rotation = Euler((1.3, 0, math.radians(yaw))).to_quaternion()
                r.view_location = Vector((x, 0, z)); r.view_distance = dist; a.tag_redraw()
    try: bpy.ops.wm.redraw_timer(type='DRAW_WIN_SWAP', iterations=1)
    except Exception: pass
def save():
    bpy.ops.wm.save_as_mainfile(filepath=globals().get("OUT") or os.path.join(PROJ_DIR, "famille_2050.blend"))
