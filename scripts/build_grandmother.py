import bpy, bmesh, numpy as np, os, math, random
from mathutils import Vector, Matrix, Euler
try: STAGE
except NameError: STAGE = 4
proj = r"C:\Users\moonm\Downloads\ccca3"
SHEET = os.path.join(proj, "references", "816aa4d4-4470-405a-9192-b9640cf28379.png")
random.seed(11); rng = np.random.default_rng(11)
NAME = "Grandmother"

# ---------------- images ----------------
im0 = bpy.data.images.load(SHEET, check_existing=False); w0, h0 = im0.size
S = np.array(im0.pixels[:], dtype=np.float32).reshape(h0, w0, 4)[::-1]; bpy.data.images.remove(im0)
def crop(x0, y0, x1, y1, W, H):
    X, Y = np.meshgrid(x0 + (np.arange(W)+.5)/W*(x1-x0) - .5, y0 + (np.arange(H)+.5)/H*(y1-y0) - .5)
    X = np.clip(X, 0, w0-1.001); Y = np.clip(Y, 0, h0-1.001); xi = X.astype(int); yi = Y.astype(int)
    fx = (X-xi)[..., None]; fy = (Y-yi)[..., None]
    a = S[yi, xi]*(1-fx)*(1-fy) + S[yi, xi+1]*fx*(1-fy) + S[yi+1, xi]*(1-fx)*fy + S[yi+1, xi+1]*fx*fy
    a[..., 3] = 1; return a.astype(np.float32)
def mirror(a):
    q = np.concatenate([a, a[:, ::-1]], 1); return np.concatenate([q, q[::-1]], 0)
def packed(name, a):
    if name in bpy.data.images: bpy.data.images.remove(bpy.data.images[name])
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.clip(a[::-1], 0, 1).astype(np.float32).ravel(); im.pack(); return im

# ---------------- wipe previous ----------------
c = bpy.data.collections.get(NAME)
if c:
    for o in list(c.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(c)
for d in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.images):
    for x in list(d):
        if x.users == 0 and x.name.startswith(("gm_", "M_GM_", "Grandmother")): d.remove(x)

# face mappings, in sheet pixels
SF = 0.218/314.0;  FX0, FY0, FX1, FY1 = 1190, 62, 1412, 358     # front close-up
SF2 = 0.218/274.0; GX0, GY0, GX1, GY1 = 1270, 590, 1458, 845    # side close-up
S_body = 1.58/883.0
def uv_front(p): return ((1300 + p.x/SF - FX0)/(FX1-FX0), 1 - (343 - (p.z-1.362)/SF - FY0)/(FY1-FY0))
def uv_side(p):  return ((1452 - (p.y+0.120)/SF2 - GX0)/(GX1-GX0), 1 - (831 - (p.z-1.362)/SF2 - GY0)/(GY1-GY0))

TEX = {
 "face_front": crop(FX0, FY0, FX1, FY1, 256, 340),
 "face_side":  crop(GX0, GY0, GX1, GY1, 188, 256),
 "scarf": mirror(crop(1215, 392, 1385, 462, 170, 70)),
 "dress": mirror(crop(862, 520, 938, 780, 76, 256)),
 "trim":  crop(215, 262, 281, 908, 56, 512),
 "cuff":  crop(531, 410, 592, 456, 122, 92),
 "skin":  mirror(crop(566, 478, 590, 504, 24, 26)),
 "shoe":  mirror(crop(158, 934, 190, 950, 32, 16)),
 "sole":  mirror(crop(150, 962, 186, 968, 36, 6)),
}
def fill(a, ok):
    """spread valid reference pixels over background / other-material pixels"""
    a = a.copy(); ok = ok.copy()
    for _ in range(400):
        if ok.all(): break
        acc = np.zeros_like(a[..., :3]); cnt = np.zeros(ok.shape)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            m = np.roll(ok, d, ax); acc += np.roll(a[..., :3], d, ax)*m[..., None]; cnt += m
        new = (~ok) & (cnt > 0)
        a[..., :3][new] = acc[new]/cnt[new][:, None]; ok |= new
    return a
def erode(m, n):
    for _ in range(n): m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m
def is_scarf(a):
    rb = a[..., 0]-a[..., 2]; l = a[..., :3].mean(-1); return (rb > 0.028) & (rb < 0.22) & (l > 0.36)
def is_dress(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; l = a[..., :3].mean(-1)
    purple = (r - g > 0.06) & (b - g > 0.0) & (l < 0.45)
    thread = (r - b > 0.05) & (r - b < 0.24) & (l > 0.34) & (l < 0.66) & (r - g < 0.14)
    return purple | thread
PROJ = {}   # name: (x0, y0, x1, y1) in sheet pixels
def proj_tex(name, box, W, H, test, shrink=2):
    a = crop(*box, W, H); TEX[name] = fill(a, erode(test(a), shrink)); PROJ[name] = box
proj_tex("scarf_front", (1121, 28, 1503, 505), 382, 477, is_scarf)
proj_tex("scarf_side", (1132, 556, 1452, 989), 320, 433, is_scarf)
proj_tex("scarf_back", (822, 85, 982, 295), 160, 210, is_scarf)
proj_tex("dress_front", (34, 225, 462, 912), 319, 512, is_dress, 1)
proj_tex("shoe_side", (531, 917, 655, 972), 124, 55, lambda a: (a[..., 0]-a[..., 2] > 0.04), 1)
proj_tex("shoe_front", (139, 917, 206, 972), 67, 55, lambda a: (a[..., 0]-a[..., 2] > 0.04), 1)
proj_tex("dress_back", (706, 225, 1096, 912), 291, 512, is_dress, 1)
# one seamless face texture: front close-up in the middle, side close-up toward the ears
#        z     halfwidth  base_y   nose_extra
FACE = [(1.358, 0.022, -0.082, 0.000), (1.366, 0.031, -0.097, 0.000), (1.384, 0.047, -0.094, 0.000), (1.397, 0.054, -0.093, 0.000),
        (1.411, 0.060, -0.098, 0.004), (1.420, 0.062, -0.096, 0.000), (1.434, 0.066, -0.093, 0.004), (1.443, 0.067, -0.092, 0.028),
        (1.455, 0.068, -0.091, 0.022), (1.468, 0.068, -0.089, 0.012), (1.481, 0.068, -0.087, 0.008), (1.495, 0.067, -0.098, 0.003),
        (1.512, 0.063, -0.093, 0.000), (1.530, 0.052, -0.087, 0.000), (1.548, 0.032, -0.078, 0.000)]
def face_bake(W=256, H=320):
    ft = np.array(FACE); z0, z1 = ft[0, 0], ft[-1, 0]
    u, v = np.meshgrid((np.arange(W)+.5)/W, (np.arange(H)+.5)/H)
    tt = u*2.24 - 1.12; z = z1 - v*(z1 - z0)
    hw = np.interp(z, ft[:, 0], ft[:, 1]); by = np.interp(z, ft[:, 0], ft[:, 2]); ns = np.interp(z, ft[:, 0], ft[:, 3])
    nf = np.interp(np.abs(tt), [0, .14, .30, .40], [1.0, .62, .05, 0])
    x = tt*hw; y = by + 0.050*np.abs(tt)**2.3 - ns*nf
    def samp(X, Y):
        X = np.clip(X, 0, w0-1.001); Y = np.clip(Y, 0, h0-1.001); xi = X.astype(int); yi = Y.astype(int)
        fx = (X-xi)[..., None]; fy = (Y-yi)[..., None]
        return S[yi, xi]*(1-fx)*(1-fy) + S[yi, xi+1]*fx*(1-fy) + S[yi+1, xi]*(1-fx)*fy + S[yi+1, xi+1]*fx*fy
    fr = samp(1300 + x/SF - .5, 343 - (z-1.362)/SF - .5); sd = samp(1452 - (y+0.120)/SF2 - .5, 831 - (z-1.362)/SF2 - .5)
    k = np.clip((np.abs(tt) - 0.70)/0.30, 0, 1); k = k*k*(3-2*k)
    out = fr*(1-k)[..., None] + sd*k[..., None]; out[..., 3] = 1
    return out.astype(np.float32)
TEX["face"] = face_bake()
MI = {k: i for i, k in enumerate(TEX)}
MATS = []
_c = crop(1215, 392, 1385, 462, 170, 70)[..., :3].reshape(-1, 3)
_base = np.median(_c, 0)*1.06
_X, _Y = np.meshgrid(np.arange(256)/256, np.arange(128)/128)
_fold = 0.075*np.sin(2*np.pi*(_Y*2 + 0.35*np.sin(2*np.pi*_X*2))) + 0.04*np.sin(2*np.pi*(_Y*3 + _X*3))
_blk = rng.normal(0, 0.038, (32, 64)).repeat(4, 0).repeat(4, 1) + rng.normal(0, 0.022, (16, 32)).repeat(8, 0).repeat(8, 1)
TEX["scarf"] = np.dstack([np.clip(_base*(1 + _fold + _blk)[..., None], 0, 1), np.ones((128, 256))]).astype(np.float32)
for k, a in list(TEX.items()):
    m = bpy.data.materials.new("M_GM_" + k); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = packed("gm_" + k, a); t.location = (-450, 200)
    if k.startswith("face") or k == "trim": t.extension = 'EXTEND'
    if k.startswith(("scarf_", "dress_")): t.extension = 'EXTEND'
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.8; b.inputs["Specular IOR Level"].default_value = 0.2
    m.use_backface_culling = not k.startswith(("dress", "cuff", "scarf", "trim"))
    MATS.append(m)

# ---------------- mesh helpers ----------------
bm = bmesh.new(); UV = bm.loops.layers.uv.new("UVMap")
WEIGHTS = []   # per vertex: dict bone -> weight
def vert(p, w):
    v = bm.verts.new(p); WEIGHTS.append(w); return v
def face(vs, mi, uvs, center=None):
    u = []; seen = []
    for v, t in zip(vs, uvs):
        if v not in seen: seen.append(v); u.append(t)
    if len(seen) < 3: return None
    if center is not None:
        p = [v.co for v in seen]; n = Vector((0, 0, 0))
        for i in range(len(p)): n += p[i].cross(p[(i+1) % len(p)])
        if n.dot(sum(p, Vector())/len(p) - Vector(center)) < 0: seen.reverse(); u.reverse()
    f = bm.faces.new(seen); f.material_index = MI[mi]
    for l, t in zip(f.loops, u): l[UV].uv = t
    return f
def interp(table, z):
    if z <= table[0][0]: return table[0][1:]
    for a, b in zip(table, table[1:]):
        if a[0] <= z <= b[0]:
            t = (z-a[0])/(b[0]-a[0]); return [a[i] + (b[i]-a[i])*t for i in range(1, len(a))]
    return table[-1][1:]
def side_w(x, a, b, s=0.09):
    t = min(1, max(0, (x+s)/(2*s))); return {a: t, b: 1-t} if 0 < t < 1 else ({a: 1} if t >= 1 else {b: 1})
def mix(*pairs):
    out = {}
    for d, k in pairs:
        for n, w in d.items(): out[n] = out.get(n, 0) + w*k
    return out

# ================= DRESS =================
#        z     halfwidth  back_y  front_y
DRESS = [(0.111, 0.256, 0.150, -0.168), (0.30, 0.236, 0.142, -0.162), (0.48, 0.217, 0.133, -0.156),
         (0.63, 0.204, 0.121, -0.149), (0.79, 0.191, 0.108, -0.142), (0.90, 0.170, 0.101, -0.135),
         (0.98, 0.157, 0.097, -0.129), (1.06, 0.147, 0.096, -0.121), (1.13, 0.141, 0.094, -0.116),
         (1.19, 0.152, 0.091, -0.110), (1.235, 0.150, 0.086, -0.102), (1.29, 0.118, 0.072, -0.090),
         (1.335, 0.062, 0.050, -0.072)]
ZS = [0.111, 0.20, 0.30, 0.39, 0.48, 0.555, 0.63, 0.71, 0.79, 0.85, 0.91, 0.98, 1.06, 1.13, 1.19, 1.235, 1.265, 1.29, 1.335]
TW = 0.059   # half width of the embroidered front band
def dress_ring(z):
    hw, yb, yf = interp(DRESS, z); tw = min(TW, hw*0.8); cy = (yb+yf)/2
    half = [(0.0, yf-0.004), (tw*0.12, yf-0.001), (tw, yf+0.004)]
    half += [(tw + (hw-tw)*0.45, yf + (cy-yf)*0.10), (tw + (hw-tw)*0.80, yf + (cy-yf)*0.36), (hw*0.99, yf+(cy-yf)*0.70),
             (hw, cy), (hw*0.95, cy+(yb-cy)*0.45), (hw*0.80, cy+(yb-cy)*0.75), (hw*0.56, cy+(yb-cy)*0.91), (hw*0.28, cy+(yb-cy)*0.98), (0.0, yb)]
    pts = half + [(-x, y) for x, y in half[-2:0:-1]]
    return pts, tw
def dress_weight(x, z):
    if z >= 1.19: return mix(({"chest": 1}, 1))
    if z >= 0.98: t = (z-0.98)/0.21; return {"spine": 1-t, "chest": t}
    if z >= 0.86: t = (z-0.86)/0.12; return {"hips": 1-t, "spine": t}
    if z >= 0.74: t = (z-0.74)/0.12; return mix((side_w(x, "thigh.L", "thigh.R"), 1-t), ({"hips": 1}, t))
    if z >= 0.55: return side_w(x, "thigh.L", "thigh.R")
    if z >= 0.40: t = (z-0.40)/0.15; return mix((side_w(x, "shin.L", "shin.R"), 1-t), (side_w(x, "thigh.L", "thigh.R"), t))
    return side_w(x, "shin.L", "shin.R")
def build_dress():
    rings = []
    for z in ZS:
        pts, tw = dress_ring(z); ring = []; n = len(pts)
        for i, (x, y) in enumerate(pts):
            back = 1 if y > 0 else 0
            fold = 0.006*math.sin(i*2.7)*max(0, (0.9-z)/0.8) if abs(x) > tw*1.3 else 0
            r = Vector((x, y, 0)).normalized()*fold
            ring.append(vert((x + r.x, y + r.y, z), dress_weight(x, z)))
        arc = [0.0]
        for i in range(n):
            a, b = ring[i].co, ring[(i+1) % n].co; arc.append(arc[-1] + math.hypot(b.x-a.x, b.y-a.y))
        rings.append((ring, arc, z, tw))
    z_lo, z_hi = (970-908)*S_body, (970-262)*S_body
    for (ra, aa, za, ta), (rb, ab, zb, tb) in zip(rings, rings[1:]):
        n = len(ra)
        for i in range(n):
            j = (i+1) % n
            vs = [ra[i], ra[j], rb[j], rb[i]]
            is_trim = i in (0, 1, n-1, n-2)
            if is_trim:
                def tuv(v, t): return (0.5 + 0.5*v.co.x/t, (v.co.z - z_lo)/(z_hi - z_lo))
                uvs = [tuv(ra[i], ta), tuv(ra[j], ta), tuv(rb[j], tb), tuv(rb[i], tb)]
                face(vs, "trim", uvs, (0, 0, (za+zb)/2))
            else:
                k = 1/0.286
                uvs = [(aa[i]*k, za/0.93), (aa[i+1]*k, za/0.93), (ab[i+1]*k, zb/0.93), (ab[i]*k, zb/0.93)]
                face(vs, "dress", uvs, (0, 0, (za+zb)/2))

# ================= SLEEVES =================
def tube(path, radii, n, mis, weights, uvk, cap_start=False, squash=1.0):
    rings = []
    for k, (p, r) in enumerate(zip(path, radii)):
        p = Vector(p); d = (Vector(path[min(k+1, len(path)-1)]) - Vector(path[max(k-1, 0)])).normalized()
        a = d.cross(Vector((0, 1, 0))).normalized(); b = d.cross(a).normalized()
        rings.append([vert(p + a*math.cos(2*math.pi*i/n)*r*squash + b*math.sin(2*math.pi*i/n)*r, weights[k]) for i in range(n)])
    for k in range(len(rings)-1):
        for i in range(n):
            j = (i+1) % n; mi = mis[k]
            u0, u1, v0, v1 = uvk(mi, i, n, k)
            face([rings[k][i], rings[k][j], rings[k+1][j], rings[k+1][i]], mi, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], (Vector(path[k]) + Vector(path[k+1]))/2)
    if cap_start:
        face(rings[0][::-1], mis[0], [(0.5+0.1*math.cos(i), 0.5+0.1*math.sin(i)) for i in range(n)], path[1])
    return rings
def build_sleeve(sx):
    s = "L" if sx > 0 else "R"; ua, fa = "upper_arm."+s, "forearm."+s
    path = [(0.085, 0, 1.245), (0.130, 0, 1.215), (0.165, 0.002, 1.155), (0.195, 0.004, 1.100), (0.220, 0.006, 1.055),
            (0.245, 0.008, 1.010), (0.270, 0.010, 0.965), (0.290, 0.012, 0.928), (0.323, 0.014, 0.868)]
    radii = [0.050, 0.060, 0.056, 0.053, 0.052, 0.055, 0.059, 0.063, 0.071]
    w = [{"chest": 0.5, ua: 0.5}, {ua: 0.9, "chest": 0.1}, {ua: 1}, {ua: 1}, {ua: 0.5, fa: 0.5}, {fa: 1}, {fa: 1}, {fa: 1}, {fa: 1}]
    mis = ["dress"]*7 + ["cuff"]
    def uvk(mi, i, n, k):
        if mi == "cuff": return (i/n*2, (i+1)/n*2, 0.99, 0.01)
        return (i/n*1.3, (i+1)/n*1.3, k*0.09, (k+1)*0.09)
    tube([(x*sx, y, z) for x, y, z in path], radii, 14, mis, w, uvk)

# ================= FACE =================
COLS = [-1.12, -1.0, -0.78, -0.52, -0.30, -0.14, 0.0, 0.14, 0.30, 0.52, 0.78, 1.0, 1.12]
NOSE = {0.0: 1.0, 0.14: 0.62, 0.30: 0.05}
def face_y(t, base, nose): return base + 0.050*min(abs(t), 1.12)**2.3 - nose*NOSE.get(abs(t), 0)
def face_uv(p):
    ft = np.array(FACE); hw = float(np.interp(p.z, ft[:, 0], ft[:, 1]))
    return ((p.x/hw + 1.12)/2.24, (p.z - ft[0, 0])/(ft[-1, 0] - ft[0, 0]))
def build_face():
    g = [[vert((t*hw, face_y(t, by, ns), z), {"head": 1}) for t in COLS] for z, hw, by, ns in FACE]
    for a, b in zip(g, g[1:]):
        for i in range(len(COLS)-1):
            q = [a[i], a[i+1], b[i+1], b[i]]
            for tri in ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if i < len(COLS)//2 else ((q[0], q[1], q[3]), (q[1], q[2], q[3])):
                n = (tri[1].co - tri[0].co).cross(tri[2].co - tri[0].co)
                if n.y > 0: tri = tri[::-1]; n = -n
                n.normalize()
                side = False and abs(sum(v.co.x for v in tri)/3) > 0.040
                face(list(tri), "face", [face_uv(v.co) for v in tri])

# ================= SCARF =================
def scarf_uv(p):
    ang = math.atan2(p.x, -p.y)
    return (ang/math.pi*1.0, (p.z - 0.05*abs(math.sin(ang)) + 0.45*max(p.y, -0.02))/0.15)
def stitch(rows, mi="scarf", closed=False):
    for a, b in zip(rows, rows[1:]):
        n = len(a)
        for i in range(n if closed else n-1):
            j = (i+1) % n
            for tri in ((a[i], a[j], b[j]), (a[i], b[j], b[i])):
                if len(set(tri)) < 3: continue
                uvs = [scarf_uv(v.co) for v in tri]
                if max(u for u, _ in uvs) - min(u for u, _ in uvs) > 1.0:
                    uvs = [(u + 2.0 if u < 0 else u, v) for u, v in uvs]
                cz = sum(v.co.z for v in tri)/3
                face(list(tri), mi, uvs, (0, 0.01, min(cz, 1.50)))
def build_scarf():
    #        z      a      back    edge_y  opening
    HOOD = [(1.352, 0.083, 0.090, -0.062, 0.024), (1.368, 0.086, 0.092, -0.056, 0.042), (1.388, 0.087, 0.096, -0.048, 0.057),
            (1.410, 0.089, 0.101, -0.038, 0.066), (1.435, 0.091, 0.108, -0.028, 0.071), (1.460, 0.093, 0.113, -0.026, 0.072),
            (1.485, 0.093, 0.117, -0.033, 0.072), (1.505, 0.092, 0.117, -0.047, 0.069), (1.522, 0.089, 0.115, -0.063, 0.062),
            (1.537, 0.083, 0.111, -0.078, 0.050), (1.548, 0.076, 0.105, -0.089, 0.033), (1.555, 0.068, 0.096, -0.095, 0.000),
            (1.570, 0.048, 0.078, -0.080, 0.000), (1.580, 0.022, 0.050, -0.045, 0.000)]
    rows = []; lip = []
    for k, (z, a, yb, ye, o) in enumerate(HOOD):
        half = [(o, ye), (o + (a-o)*0.30, ye-0.003), (o + (a-o)*0.70, ye+0.006), (a*0.98, ye*0.35), (a, 0.004), (a*0.95, yb*0.40),
                (a*0.80, yb*0.72), (a*0.50, yb*0.93), (0.0, yb)]
        pts = half + [(-x, y) for x, y in half[-2::-1]]
        row = []
        for i, (x, y) in enumerate(pts):
            j = 0.0028*math.sin(i*2.3 + k*1.9) if 1 < i < len(pts)-2 else 0
            w = {"head": 1} if z > 1.40 else {"head": 0.7, "neck": 0.3}
            row.append(vert((x*(1+j*8), y*(1+j*8), z), w))
        if o == 0:  # opening closed: join both ends
            mid = row[0]; WEIGHTS[-len(row):]  # weights stay
            row[-1].co = mid.co.copy()
        else:
            lip.append((row[0], row[-1], vert((o*0.90, ye+0.018, z), {"head": 1}), vert((-o*0.90, ye+0.018, z), {"head": 1})))
        rows.append(row)
    stitch(rows)
    top = rows[-1]
    face(top, "scarf", [scarf_uv(v.co) for v in top], (0, 0, 1.45))
    for a, b in zip(lip, lip[1:]):
        stitch([[a[0], a[2]], [b[0], b[2]]]); stitch([[a[3], a[1]], [b[3], b[1]]])
    # wrap under the chin and drape over the shoulders
    N = 24
    def ring(z, a, f, b, w, wob=0.0, k=0):
        out = []
        for i in range(N):
            t = 2*math.pi*i/N; s, c = math.sin(t), math.cos(t)
            r = 1 + wob*math.sin(i*1.9 + k*2.4)
            out.append(vert((a*s*r, (-f if c > 0 else b)*abs(c)**0.9*(1 if c > 0 else -1)*(-1 if c > 0 else -1)*r, z), w))
        return out
    def ell(z, a, front, back, w, wob=0.0, k=0):
        out = []
        for i in range(N):
            t = 2*math.pi*i/N; s, c = math.sin(t), math.cos(t); r = 1 + wob*math.sin(i*1.9 + k*2.4)
            y = -c*(-front) if False else (front*c if c > 0 else -back*c)
            zz = z(t) if callable(z) else z
            x, y = a*s*r, y*r
            if zz < 1.336:
                pts, _ = dress_ring(zz); d = Vector((x, y)); L = d.length; d /= L; need = 0.0
                for k2 in range(len(pts)):
                    p0 = Vector(pts[k2]); e = Vector(pts[(k2+1) % len(pts)]) - p0
                    den = d.x*e.y - d.y*e.x
                    if abs(den) < 1e-9: continue
                    rr = (p0.x*e.y - p0.y*e.x)/den; ss = (p0.x*d.y - p0.y*d.x)/den
                    if rr > 0 and -1e-6 <= ss <= 1+1e-6: need = max(need, rr)
                if L < need + 0.012: x, y = d.x*(need+0.012), d.y*(need+0.012)
            out.append(vert((x, y, zz), w))
        return out
    #           z      halfw   front_y  back_y
    wraps = [ell(1.364, 0.068, -0.058, 0.086, {"head": 0.4, "neck": 0.6}, 0.02, 0),
             ell(1.352, 0.090, -0.092, 0.097, {"neck": 1}, 0.03, 1),
             ell(1.334, 0.093, -0.092, 0.095, {"neck": 1}, 0.03, 2),
             ell(1.320, 0.099, -0.108, 0.098, {"neck": 0.6, "chest": 0.4}, 0.03, 3),
             ell(1.302, 0.103, -0.104, 0.098, {"neck": 0.3, "chest": 0.7}, 0.03, 4),
             ell(1.288, 0.119, -0.116, 0.104, {"chest": 1}, 0.025, 5)]
    def hem(t):
        s, c = math.sin(t), math.cos(t)
        return 1.296 - (0.050*max(c, 0)**3) - (0.072*max(-c, 0)**3)
    def hem2(t): return hem(t) + 0.45*(1.29 - hem(t))
    wraps.append(ell(hem2, 0.127, -0.119, 0.104, {"chest": 1}, 0.02, 6))
    wraps.append(ell(hem, 0.137, -0.119, 0.106, {"chest": 1}, 0.0, 7))
    stitch(wraps, closed=True)

# ================= HANDS, ANKLES, SHOES =================
def skin_uv(mi, i, n, k): return (i/n, (i+1)/n, k*0.3, (k+1)*0.3)
def build_hand(sx):
    s = "L" if sx > 0 else "R"; hb = {"hand."+s: 1}
    d = Vector((0.34*sx, 0, -0.94)).normalized(); across = Vector((0, -1, 0)); wrist = Vector((0.318*sx, 0.012, 0.892))
    def seg(p, q, r0, r1, n, cap=True, sq=1.0):
        path = [p, p.lerp(q, 0.55), q]
        rg = tube([tuple(v) for v in path], [r0, (r0+r1)/2*1.03, r1], n, ["skin", "skin"], [hb]*3, skin_uv, cap_start=cap, squash=sq)
        face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(n)], p)
    seg(wrist, wrist + d*0.040, 0.027, 0.025, 8, sq=0.85)                 # wrist
    palm0 = wrist + d*0.030; palm1 = wrist + d*0.088
    rg = []
    for p, hwid, th in ((palm0, 0.024, 0.017), (palm0.lerp(palm1, 0.5), 0.037, 0.016), (palm1, 0.037, 0.012)):
        nx = d.cross(across).normalized()
        rg.append([vert(p + across*a*hwid + nx*b*th, hb) for a, b in ((-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6))])
    for a, b in zip(rg, rg[1:]):
        for i in range(8):
            j = (i+1) % 8; face([a[i], a[j], b[j], b[i]], "skin", [(i/8, 0.1), ((i+1)/8, 0.1), ((i+1)/8, 0.6), (i/8, 0.6)], palm0.lerp(palm1, 0.5))
    face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(8)], palm0)
    curl = Vector((-0.45*sx, 0, -0.9)).normalized()
    for off, ln in ((-0.027, 0.058), (-0.009, 0.068), (0.009, 0.065), (0.027, 0.050)):
        base = palm1 + across*off - d*0.006
        mid = base + d*ln*0.55; tip = mid + (d*0.6 + curl*0.4).normalized()*ln*0.45
        seg(base, mid, 0.0098, 0.0090, 6, cap=False); seg(mid, tip, 0.0090, 0.0066, 6, cap=False)
    tb = palm0 + across*0.028 + d*0.008; tm = tb + (d*0.8 + across*0.6).normalized()*0.036; tt = tm + d*0.030
    seg(tb, tm, 0.013, 0.011, 6, cap=False); seg(tm, tt, 0.011, 0.007, 6, cap=False)
def build_foot(sx):
    s = "L" if sx > 0 else "R"; ft = {"foot."+s: 1}; cx = 0.128*sx
    tube([(cx*0.93, 0.022, 0.175), (cx*0.96, 0.022, 0.105), (cx, 0.020, 0.070)], [0.046, 0.033, 0.037], 10, ["skin", "skin"],
         [{"shin."+s: 1}, {"shin."+s: 0.6, "foot."+s: 0.4}, ft], skin_uv)
    #        y      half  top
    sect = [(0.074, 0.030, 0.072), (0.060, 0.044, 0.086), (0.028, 0.050, 0.084), (-0.010, 0.050, 0.066),
            (-0.055, 0.056, 0.072), (-0.095, 0.055, 0.060), (-0.125, 0.045, 0.046), (-0.143, 0.024, 0.036)]
    def rings(prof):
        return [[vert((cx + px*hw*1.0, y, pz), ft) for px, pz in prof(hw, top)] for y, hw, top in sect]
    upper = rings(lambda hw, top: [(-1.0, 0.024), (-0.98, top*0.62), (-0.62, top*0.95), (0, top), (0.62, top*0.95), (0.98, top*0.62), (1.0, 0.024)])
    sole = rings(lambda hw, top: [(-1.06, 0.0), (-1.06, 0.024), (1.06, 0.024), (1.06, 0.0)])
    for name, rr, mi in (("u", upper, "shoe"), ("s", sole, "sole")):
        n = len(rr[0])
        for k, (a, b) in enumerate(zip(rr, rr[1:])):
            for i in range(n):
                j = (i+1) % n
                face([a[i], b[i], b[j], a[j]], mi, [(i/n*2, k*0.5), (i/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5)], (cx, (sect[k][0]+sect[k+1][0])/2, 0.012 if mi == "sole" else 0.04))
        for cap in (rr[0], rr[-1][::-1]):
            face(cap, mi, [(0.5+0.3*math.cos(i), 0.5+0.3*math.sin(i)) for i in range(n)], (cx, -0.035, 0.012 if mi == "sole" else 0.04))

build_dress()
DRESS_F = set(bm.faces)
for sx in (-1, 1): build_sleeve(sx)
SLEEVE_F = set(bm.faces) - DRESS_F
if STAGE >= 2: build_face(); build_scarf()
SHOE_F = set()
if STAGE >= 3:
    for sx in (-1, 1):
        build_hand(sx); _b = set(bm.faces); build_foot(sx)
        SHOE_F |= {f for f in set(bm.faces) - _b if f.material_index in (MI["shoe"], MI["sole"])}

# ---------------- paint from the reference views ----------------
def puv(name, px, py):
    x0, y0, x1, y1 = PROJ[name]; return ((px-x0)/(x1-x0), 1 - (py-y0)/(y1-y0))
def project(f, name):
    f.material_index = MI[name]
    for l in f.loops:
        p = l.vert.co
        if name == "scarf_front": uv = puv(name, 1300 + p.x/SF, 343 - (p.z-1.362)/SF)
        elif name == "scarf_side": uv = puv(name, 1452 - (p.y+0.120)/SF2, 831 - (p.z-1.362)/SF2)
        elif name in ("scarf_back", "dress_back"): uv = puv(name, 900 - p.x/S_body, 970 - p.z/S_body)
        else: uv = puv(name, 247 + p.x/S_body, 970 - p.z/S_body)
        l[UV].uv = uv
bm.normal_update()
for f in list(bm.faces):
    n = f.normal
    c = f.calc_center_median()
    if f in SHOE_F:
        side = abs(n.x) > 0.6*abs(n.y) and abs(n.z) < 0.85 or n.z >= 0.85
        x0, y0, x1, y1 = PROJ["shoe_side" if side else "shoe_front"]
        f.material_index = MI["shoe_side" if side else "shoe_front"]
        for l in f.loops:
            q = l.vert.co
            px = 573 - q.y/S_body if side else 172.5 + (abs(q.x) - 0.128)/S_body*(1 if q.x > 0 else -1)
            l[UV].uv = puv("shoe_side" if side else "shoe_front", px, 970 - q.z/S_body)
    elif f in SLEEVE_F:
        if f.material_index != MI["cuff"]: project(f, "dress_front" if n.y <= 0 else "dress_back")
    elif f in DRESS_F and not (f.material_index == MI["trim"] and c.z < 0.98):
        if abs(n.x) <= 1.3*abs(n.y): project(f, "dress_front" if n.y < 0 else "dress_back")
    elif f.material_index == MI["scarf"]:
        if abs(n.x) > abs(n.y): project(f, "scarf_side")
        else: project(f, "scarf_front" if n.y < 0 else "scarf_back")

# ---------------- object ----------------
bm.verts.index_update()
loose = [v for v in bm.verts if not v.link_faces]
keep = [i for i, v in enumerate(bm.verts) if v.link_faces]
WEIGHTS = [WEIGHTS[i] for i in keep]
bmesh.ops.delete(bm, geom=loose, context='VERTS')
# outward normals for every closed or tubular island (face mesh is already oriented)
bmesh.ops.triangulate(bm, faces=bm.faces[:])
me = bpy.data.meshes.new(NAME); bm.to_mesh(me); bm.free()
used = sorted({p.material_index for p in me.polygons})
idx = [used.index(p.material_index) for p in me.polygons]
for i in used: me.materials.append(MATS[i])
for i, m in enumerate(MATS):
    if i not in used:
        img = next(n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'); bpy.data.materials.remove(m); bpy.data.images.remove(img)
me.polygons.foreach_set("material_index", idx)
col = bpy.data.collections.new(NAME); bpy.context.scene.collection.children.link(col)
obj = bpy.data.objects.new(NAME, me); col.objects.link(obj)
LOC = Vector((-1.35, 0, 0))

# ---------------- rig ----------------
if STAGE >= 4:
    arm = bpy.data.armatures.new(NAME + "_Rig"); rig = bpy.data.objects.new(NAME + "_Rig", arm); col.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(n, h, t, parent=None, connect=False):
        b = arm.edit_bones.new(n); b.head = h; b.tail = t
        if parent: b.parent = arm.edit_bones[parent]; b.use_connect = connect
    bone("root", (0, 0, 0), (0, 0.15, 0))
    bone("hips", (0, 0, 0.82), (0, 0, 0.93), "root")
    bone("spine", (0, 0, 0.93), (0, 0, 1.08), "hips", True)
    bone("chest", (0, 0, 1.08), (0, 0, 1.28), "spine", True)
    bone("neck", (0, 0, 1.28), (0, -0.01, 1.37), "chest", True)
    bone("head", (0, -0.01, 1.37), (0, -0.01, 1.56), "neck", True)
    for s, sx in (("L", 1), ("R", -1)):
        bone("shoulder."+s, (0.02*sx, 0, 1.25), (0.11*sx, 0, 1.23), "chest")
        bone("upper_arm."+s, (0.11*sx, 0, 1.23), (0.22*sx, 0.006, 1.055), "shoulder."+s, True)
        bone("forearm."+s, (0.22*sx, 0.006, 1.055), (0.318*sx, 0.012, 0.892), "upper_arm."+s, True)
        bone("hand."+s, (0.318*sx, 0.012, 0.892), (0.365*sx, 0.012, 0.77), "forearm."+s, True)
        bone("thigh."+s, (0.10*sx, 0.005, 0.82), (0.115*sx, -0.005, 0.46), "hips")
        bone("shin."+s, (0.115*sx, -0.005, 0.46), (0.125*sx, 0.022, 0.085), "thigh."+s, True)
        bone("foot."+s, (0.125*sx, 0.022, 0.085), (0.128*sx, -0.11, 0.03), "shin."+s, True)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups = {}
    for i, w in enumerate(WEIGHTS):
        tot = sum(w.values())
        for n, v in w.items():
            if v <= 0: continue
            if n not in groups: groups[n] = obj.vertex_groups.new(name=n)
            groups[n].add([i], v/tot, 'REPLACE')
    obj.parent = rig
    mod = obj.modifiers.new("Armature", 'ARMATURE'); mod.object = rig
    rig.location = LOC; rig.show_in_front = False
else:
    obj.location = LOC

me.calc_loop_triangles()
zs = [v.co.z for v in me.vertices]
result = {"stage": STAGE, "tris": len(me.loop_triangles), "height": [round(min(zs), 4), round(max(zs), 4)],
          "dims": [round(max(v.co[i] for v in me.vertices) - min(v.co[i] for v in me.vertices), 3) for i in range(3)]}
for win in bpy.context.window_manager.windows:
    for a in win.screen.areas:
        if a.type == 'VIEW_3D':
            r = a.spaces.active.region_3d
            r.view_rotation = Euler((1.45, 0, 0.35)).to_quaternion(); r.view_location = Vector((LOC.x, 0, 0.82)); r.view_distance = 2.9
            a.tag_redraw()
try: bpy.ops.wm.redraw_timer(type='DRAW_WIN_SWAP', iterations=1)
except Exception: pass
if STAGE >= 4: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(proj, "famille_2050.blend"))
