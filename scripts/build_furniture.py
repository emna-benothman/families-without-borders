import bpy, bmesh, numpy as np, os, math
from mathutils import Vector, Matrix
proj = r"C:\Users\moonm\Downloads\ccca3"
ref = os.path.join(proj, "references")

def load(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]; bpy.data.images.remove(im); return a
def sample(a, X, Y):
    h, w = a.shape[:2]; X = np.clip(X, 0, w - 1.001); Y = np.clip(Y, 0, h - 1.001)
    x0 = X.astype(int); y0 = Y.astype(int); fx = (X - x0)[..., None]; fy = (Y - y0)[..., None]
    return (a[y0, x0] * (1-fx) * (1-fy) + a[y0, x0+1] * fx * (1-fy) + a[y0+1, x0] * (1-fx) * fy + a[y0+1, x0+1] * fx * fy)
def resize(a, x0, y0, x1, y1, W, H):
    X, Y = np.meshgrid(x0 + (np.arange(W)+0.5)/W*(x1-x0) - 0.5, y0 + (np.arange(H)+0.5)/H*(y1-y0) - 0.5); return sample(a, X, Y)
def mirror_tile(p, size):
    q = np.concatenate([p, p[:, ::-1]], 1); q = np.concatenate([q, q[::-1]], 0)
    return resize(q, 0, 0, q.shape[1], q.shape[0], size, size)
def grade(a, contrast=1.0, sat=1.0, gain=1.0):
    rgb = a[..., :3]; m = rgb.reshape(-1, 3).mean(0)
    rgb = (rgb - m) * contrast + m
    l = rgb.mean(-1, keepdims=True); a[..., :3] = np.clip((l + (rgb - l) * sat) * gain, 0, 1); return a
def sharpen(a, r, k):
    rgb = a[..., :3]; blur = rgb.copy()
    for ax in (0, 1):
        blur = sum(np.roll(blur, i, ax) for i in range(-r, r+1)) / (2*r+1)
    a[..., :3] = np.clip(rgb + (rgb - blur) * k, 0, 1); return a
def packed(name, a):
    if name in bpy.data.images: bpy.data.images.remove(bpy.data.images[name])
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.clip(a[::-1], 0, 1).astype(np.float32).ravel(); im.pack(); return im

# wipe previous build of these two items
for cn in ("Chair", "Table"):
    c = bpy.data.collections.get(cn)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
for d in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for x in list(d):
        if x.users == 0: d.remove(x)

s = load(os.path.join(ref, "869475c1-8e46-44ff-a2af-fcbd9848e30b.png"))
rng = np.random.default_rng(7)
apron = s[205:219, 896:972].copy()
wood = mirror_tile(apron, 256)
wood[..., :3] *= (1 + rng.normal(0, 0.035, (64, 64, 1)).repeat(4, 0).repeat(4, 1)); wood[..., 3] = 1
grade(wood, 1.3, 1.15, 1.04)
leather = mirror_tile(s[178:195, 900:968].copy(), 128); leather[..., 3] = 1; flat = leather[..., :3].mean((0, 1))
def _blur(c, r):
    for ax in (0, 1): c = sum(np.roll(c, i, ax) for i in range(-r, r+1)) / (2*r+1)
    return c
leather[..., :3] = np.clip(flat + (leather[..., :3] - _blur(leather[..., :3], 10)) * 0.8
                           + rng.normal(0, 0.025, (32, 32, 1)).repeat(4, 0).repeat(4, 1), 0, 1)
grade(leather, 1.0, 1.15, 0.95)
lat = resize(s, 900.5, 57, 966, 143, 192, 256).copy()
alpha = (((lat[..., 0] - lat[..., 2]) > 0.085) | (lat[..., :3].mean(-1) < 0.42)).astype(np.float32)
alpha[:6] = alpha[-6:] = 1; alpha[:, :5] = alpha[:, -5:] = 1
lat[..., :3][alpha < 0.5] = (0.25, 0.17, 0.11); lat[..., 3] = alpha
grade(lat, 1.1, 1.15, 1.05)
panel = resize(s, 129, 160, 149, 251, 64, 256).copy(); panel[..., 3] = 1; grade(panel, 1.35, 1.1, 1.05)
# table top: carved motif painted with the sheet's wood colours (the sheet only shows it at a steep angle)
N = 512; g = (np.arange(N)+0.5)/N*2-1; U, V = np.meshgrid(g, g)
R = np.sqrt(U*U + V*V); A = np.arctan2(V, U)
grain = grade(mirror_tile(apron, N), 1.2, 1.1, 1.0)[..., :3]
grain = grain * (1 + rng.normal(0, 0.05, (128, 128, 1)).repeat(4, 0).repeat(4, 1))
light = grain*1.28; mid = grain*0.98; dark = grain*0.58; line = grain*0.40
col = light.copy()
def put(mask, c): col[mask] = c[mask]
def sq_d(ang):
    x = U*np.cos(ang)+V*np.sin(ang); y = -U*np.sin(ang)+V*np.cos(ang); return np.maximum(abs(x), abs(y))
def outline(d, r, w=0.012): put(abs(d-r) < w, line)
# carved outer band with alternating lozenges
band = (R > 0.73) & (R < 0.86); put(band, dark)
saw = np.abs(((A*28/(2*np.pi)) % 1) - 0.5)*2
put(band & (np.abs(R-0.795) < 0.045*(1-saw)), mid)
for r in (0.73, 0.86, 0.90): outline(R, r, 0.009)
# eight-point star (two squares)
s1 = sq_d(0.0); s2 = sq_d(np.pi/4); star = ((s1 < 0.49) | (s2 < 0.49))
put((R < 0.71) & ~star & (np.abs(((A*8/(2*np.pi)) + 0.5) % 1 - 0.5) < 0.2) & (R > 0.55), dark)
put(star, mid)
put(star & ~((s1 < 0.42) | (s2 < 0.42)), dark)
inner = (s1 < 0.30) & (s2 < 0.30); put(inner, light)
petal = 0.13 + 0.12*np.abs(np.cos(4*A))
put(R < petal, dark); put(R < petal*0.62, light); put(R < 0.055, dark)
for d, r in ((s1, 0.49), (s2, 0.49), (s1, 0.42), (s2, 0.42)):
    put((np.abs(d-r) < 0.009) & (s1 <= 0.50) | ((np.abs(d-r) < 0.009) & (s2 <= 0.50)), line)
outline(np.maximum(s1, s2), 0.30, 0.009); outline(R - petal, 0.0, 0.009)
spoke = (np.abs(((A*8/(2*np.pi)) % 1) - 0.5) < 0.012/np.maximum(R, 0.05)) & (R > 0.26) & (R < 0.42); put(spoke, line)
put(R > 0.905, grain*1.12)
top = np.dstack([np.clip(col, 0, 1), np.ones((N, N))]).astype(np.float32)

def mat(name, img, rough=0.75, cut=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; t.location = (-500, 200)
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = 0.25
    if cut:
        gt = nt.nodes.new("ShaderNodeMath"); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5; gt.location = (-220, 0)
        nt.links.new(t.outputs["Alpha"], gt.inputs[0]); nt.links.new(gt.outputs[0], b.inputs["Alpha"])
        m.use_backface_culling = False
    else:
        m.use_backface_culling = True
    return m
MATS = [mat("M_Wood", packed("tex_wood", wood)), mat("M_Leather", packed("tex_leather", leather), 0.65),
        mat("M_ChairLattice", packed("tex_chair_lattice", lat), cut=True),
        mat("M_TableTop", packed("tex_table_top", top), 0.65), mat("M_TablePanel", packed("tex_table_panel", panel))]

class Builder:
    def __init__(s):
        s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UVMap"); s.n = 0
    def boxuv(s, faces, mi, scale=0.45):
        s.n += 1; off = Vector(((s.n*0.37) % 1, (s.n*0.61) % 1))
        for f in faces:
            f.material_index = mi; f.normal_update(); n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                p = l.vert.co
                uv = (p.y, p.z) if ax == 0 else ((p.x, p.z) if ax == 1 else (p.x, p.y))
                if ax != 2: uv = (uv[1], uv[0])   # grain runs along uprights
                l[s.uv].uv = (uv[0]/scale + off.x, uv[1]/scale + off.y)
    def loft(s, rings, mi, bevel=0.0):
        before = set(s.bm.faces)
        vs = [[s.bm.verts.new(p) for p in r] for r in rings]; fs = []; n = len(vs[0])
        for a, b in zip(vs, vs[1:]):
            for i in range(n): fs.append(s.bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i])))
        fs.append(s.bm.faces.new(vs[0][::-1])); fs.append(s.bm.faces.new(vs[-1]))
        bmesh.ops.recalc_face_normals(s.bm, faces=fs)
        if bevel:
            edges = list({e for f in fs for e in f.edges if e.calc_face_angle(0) > 0.5})
            bmesh.ops.bevel(s.bm, geom=edges, offset=bevel, segments=1, affect='EDGES', profile=0.5)
        fs = [f for f in s.bm.faces if f not in before]
        s.boxuv(fs, mi); return fs
    def box(s, x0, x1, y0, y1, z0, z1, mi=0, bevel=0.004):
        return s.loft([[(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)] for z in (z0, z1)], mi, bevel)
    def finish(s, name, coll):
        bmesh.ops.triangulate(s.bm, faces=[f for f in s.bm.faces if len(f.verts) > 4])
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        used = sorted({p.material_index for p in me.polygons})
        idx = [used.index(p.material_index) for p in me.polygons]
        for i in used: me.materials.append(MATS[i])
        me.polygons.foreach_set("material_index", idx)
        c = bpy.data.collections.new(coll); bpy.context.scene.collection.children.link(c)
        o = bpy.data.objects.new(name, me); c.objects.link(o)
        return o

# ---------- CHAIR (front faces -Y) ----------
b = Builder()
for sx in (-1, 1):
    x = sx*0.177
    def ring(y, z, h=0.023, d=0.022): return [(x-h, y-d, z), (x+h, y-d, z), (x+h, y+d, z), (x-h, y+d, z)]
    b.loft([ring(-0.185, 0, 0.019, 0.019), ring(-0.185, 0.385)], 0, 0.004)
    b.loft([ring(0.228, 0), ring(0.182, 0.30), ring(0.178, 0.50), ring(0.212, 0.92)], 0, 0.004)
b.box(-0.158, 0.158, -0.203, -0.175, 0.318, 0.385)
b.box(-0.158, 0.158, 0.170, 0.196, 0.318, 0.385)
for sx in (-1, 1): b.box(sx*0.177-0.015, sx*0.177+0.015, -0.165, 0.165, 0.318, 0.385)
def sq(hx, yf, yb, z): return [(-hx, yf, z), (hx, yf, z), (hx*0.93, yb, z), (-hx*0.93, yb, z)]
b.loft([sq(0.200, -0.212, 0.160, 0.382), sq(0.205, -0.217, 0.160, 0.405), sq(0.198, -0.210, 0.158, 0.432), sq(0.168, -0.175, 0.140, 0.450)], 1, 0.003)
yl = lambda z: 0.178 + (z-0.50)/0.42*0.034
def rail(x0, x1, z0, z1, t=0.014):
    b.loft([[(x0, yl(z)-t, z), (x1, yl(z)-t, z), (x1, yl(z)+t, z), (x0, yl(z)+t, z)] for z in (z0, z1)], 0, 0.003)
rail(-0.155, 0.155, 0.530, 0.578, 0.016)
rail(-0.155, 0.155, 0.850, 0.898, 0.016)
for sx in (-1, 1): rail(min(sx*0.118, sx*0.136), max(sx*0.118, sx*0.136), 0.578, 0.850, 0.011)
vs = [b.bm.verts.new((x, yl(z), z)) for x, z in ((-0.118, 0.578), (0.118, 0.578), (0.118, 0.850), (-0.118, 0.850))]
f = b.bm.faces.new(vs); f.material_index = 2
for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[b.uv].uv = uv
chair = b.finish("Chair", "Chair")

# ---------- TABLE ----------
b = Builder()
def circ(r, z, n=20, phase=0.0): return [(r*math.cos(2*math.pi*i/n+phase), r*math.sin(2*math.pi*i/n+phase), z) for i in range(n)]
for f in b.loft([circ(0.672, 0.668), circ(0.70, 0.682), circ(0.70, 0.738), circ(0.684, 0.750)], 0):
    f.normal_update()
    if f.normal.z > 0.99 and f.calc_center_median().z > 0.749:
        f.material_index = 3
        for l in f.loops: l[b.uv].uv = (0.5 + l.vert.co.x/1.368, 0.5 + l.vert.co.y/1.368)
b.loft([circ(0.20, 0.625, 8, math.pi/8), circ(0.32, 0.670, 8, math.pi/8)], 0, 0.004)
b.loft([circ(0.09, 0.11, 8, math.pi/8), circ(0.09, 0.65, 8, math.pi/8)], 0, 0.003)
for q in range(4):
    Rm = Matrix.Rotation(math.pi/4 + q*math.pi/2, 3, 'Z')
    before = set(b.bm.verts)
    fin = b.box(0.06, 0.29, -0.042, 0.042, 0.175, 0.665, 0, 0.0)
    for f in [f for f in fin if abs(f.normal.y) > 0.99]:
        n = f.normal.copy()
        r = bmesh.ops.inset_individual(b.bm, faces=[f], thickness=0.038, use_even_offset=True)
        b.boxuv(r['faces'], 0)
        r2 = bmesh.ops.inset_individual(b.bm, faces=[f], thickness=0.008, depth=-0.012)
        b.boxuv(r2['faces'], 0)
        f.material_index = 4
        xs = [l.vert.co.x for l in f.loops]; zs = [l.vert.co.z for l in f.loops]
        for l in f.loops:
            u = (l.vert.co.x - min(xs))/(max(xs)-min(xs))
            l[b.uv].uv = (1-u if n.y > 0 else u, (l.vert.co.z - min(zs))/(max(zs)-min(zs)))
    bmesh.ops.rotate(b.bm, verts=[v for v in b.bm.verts if v not in before], matrix=Rm, cent=(0, 0, 0))
    T = lambda r, t, z: tuple(Rm @ Vector((r, t, z)))
    prof = [(0.06, 0.105), (0.27, 0.105), (0.405, 0.0), (0.485, 0.0), (0.485, 0.042), (0.43, 0.062), (0.30, 0.185), (0.06, 0.185)]
    b.loft([[T(r, t, z) for r, z in prof] for t in (-0.045, 0.045)], 0, 0.005)
table = b.finish("Table", "Table")

chair.location = (1.3, 0, 0)
result = {}
for o in (chair, table):
    o.data.calc_loop_triangles()
    result[o.name] = {"tris": len(o.data.loop_triangles), "dims": [round(v, 3) for v in o.dimensions],
                      "minz": round(min(v.co.z for v in o.data.vertices), 4), "mats": [m.name for m in o.data.materials]}
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(proj, "famille_2050.blend"))
