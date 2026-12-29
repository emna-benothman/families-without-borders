exec(open(r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad\lib.py").read())
rng = np.random.default_rng(3)
def ring(M, r, z, n, cx=0, cy=0, ph=0.0, sy=1.0):
    return [M.v((cx + r*math.cos(2*math.pi*i/n+ph), cy + r*sy*math.sin(2*math.pi*i/n+ph), z)) for i in range(n)]
def lathe(M, prof, n, m, cx=0, cy=0, uvf=None, caps=(False, False), ph=0.0):
    rs = [ring(M, r, z, n, cx, cy, ph) for r, z in prof]
    return M.loft(rs, m, [(cx, cy, z) for r, z in prof], uvf, caps)
def tube(M, pts, rad, n, m):
    pts = [Vector(p) for p in pts]; rs = []
    for k, p in enumerate(pts):
        d = (pts[min(k+1, len(pts)-1)] - pts[max(k-1, 0)]).normalized()
        a = d.cross(Vector((0, 1, 0))).normalized(); b = d.cross(a).normalized(); r = rad[k] if isinstance(rad, list) else rad
        rs.append([M.v(p + a*math.cos(6.283*i/n)*r + b*math.sin(6.283*i/n)*r) for i in range(n)])
    M.loft(rs, m, pts, lambda i, k: (i/n, k/len(pts)), (True, True))
def box(M, x0, x1, y0, y1, z0, z1, m, ch=0.0, uvf=None):
    def r(z, i): return [M.v(p) for p in ((x0+i+ch, y0+i, z), (x1-i-ch, y0+i, z), (x1-i, y0+i+ch, z), (x1-i, y1-i-ch, z),
                                         (x1-i-ch, y1-i, z), (x0+i+ch, y1-i, z), (x0+i, y1-i-ch, z), (x0+i, y0+i+ch, z))]
    zs = [(z0, ch), (z0+ch, 0), (z1-ch, 0), (z1, ch)] if ch else [(z0, 0), (z1, 0)]
    cx, cy = (x0+x1)/2, (y0+y1)/2
    return M.loft([r(z, i) for z, i in zs], m, [(cx, cy, z) for z, _ in zs], uvf, (True, True))
obj = sheet("obj")
out = {}

# ---------------- holographic projector (diameter 0.35) ----------------
dr = sheet("drone")
top = crop(dr, (114, 364, 638, 884), 512, 508)
side = crop(dr, (48, 134, 716, 262), 512, 98)
side = fill(side, erode(fgmask(side), 1))
m_top = mat("Projector_Top", top, 0.6); m_side = mat("Projector_Side", side, 0.55, 0.3)
dark = np.ones((8, 8, 4), np.float32); dark[..., :3] = (0.09, 0.09, 0.10)
blue = np.ones((8, 8, 4), np.float32); blue[..., :3] = (0.25, 0.6, 1.0)
gold = np.ones((8, 8, 4), np.float32); gold[..., :3] = (0.55, 0.45, 0.27)
m_dark = mat("Projector_Dark", dark, 0.6); m_blue = mat("Projector_Glow", blue, 0.4, 0, 1.0); m_gold = mat("Projector_Gold", gold, 0.4, 0.7)
M = Mesh(); R = 0.175; n = 32
H = lambda px: (270 - px)*R*2/668      # front-view pixel row -> height
def side_uv(faces):
    for f in faces:
        c = f.calc_center_median(); front = abs(c.y) >= abs(c.x)
        for l in f.loops:
            p = l.vert.co; u = (p.x if front else p.y)/(2*R) + 0.5
            l[M.uv].uv = (u, (p.z - H(262))/(H(134) - H(262)))
lathe(M, [(R*0.80, 0), (R*0.86, H(243))], n, m_dark, caps=(True, False))
side_uv(lathe(M, [(R*0.86, H(243)), (R*0.97, H(228)), (R, H(207)), (R*0.97, H(196))], n, m_side))
lathe(M, [(R*0.97, H(196)), (R*0.965, H(184))], n, m_blue)
side_uv(lathe(M, [(R*0.965, H(184)), (R*0.99, H(170)), (R*0.82, H(136))], n, m_side))
def topmap(faces):
    for f in faces:
        f.material_index = M.mi(m_top)
        for l in f.loops:
            p = l.vert.co; l[M.uv].uv = (0.5 + p.x/(2*R*0.985), 0.5 + p.y/(2*R*0.985))
topmap(lathe(M, [(R*0.82, H(136)), (R*0.68, H(128))], n, m_top))
lathe(M, [(R*0.68, H(128)), (R*0.665, H(123)), (R*0.645, H(128))], n, m_blue)
topmap(lathe(M, [(R*0.645, H(128)), (R*0.63, H(124))], n, m_top, caps=(False, True)))
for q in range(4):          # camera blocks, lenses, gold trims
    a = -math.pi/2 + q*math.pi/2; d = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-d.y, d.x, 0))
    def plate(w, z0, z1, r0, r1, m, ww=None):
        rs = [[M.v(d*r + t*sx + Vector((0, 0, z))) for sx, z in ((-w, z0), (w, z0), (ww or w, z1), (-(ww or w), z1))] for r in (r0, r1)]
        fs = M.loft(rs, m, [d*r0 + Vector((0, 0, (z0+z1)/2)), d*r1 + Vector((0, 0, (z0+z1)/2))], None, (False, True))
        if m is m_side: side_uv(fs)
    if q == 0:
        plate(0.050, H(232), H(158), R*0.95, R*1.016, m_side, 0.046)
        for z0, z1 in ((H(160), H(146)), (H(238), H(228))): plate(0.048, z0, z1, R*0.95, R*1.015, m_gold, 0.040)
    else:
        plate(0.022, H(215), H(175), R*0.95, R*1.012, m_dark)
        tube(M, [d*R*1.0 + Vector((0, 0, H(195))), d*R*1.03 + Vector((0, 0, H(195)))], 0.008, 8, m_blue)
o = M.build("HologramProjector", "Holographic projector", (2.1, 0, 0)); out[o.name] = tris(o)

# ---------------- teapot + 3 glasses ----------------
_c = crop(obj, (915, 455, 965, 540), 50, 85)[..., :3].reshape(-1, 3); _base = np.median(_c, 0)
_X, _Y = np.meshgrid(np.arange(192)/192, np.arange(256)/256)
_shade = 1 + 0.32*np.sin(2*np.pi*_X*6 + np.floor(_Y*8)*2.1) + rng.normal(0, 0.07, (32, 24)).repeat(8, 0).repeat(8, 1)
_band = np.where(np.abs((_Y*8) % 1 - 0.5) > 0.44, 0.55, 1.0)
silver = np.dstack([np.clip(_base*(_shade*_band)[..., None], 0, 1), np.ones((256, 192))]).astype(np.float32)
m_sil = mat("Teapot_Silver", silver, 0.35, 0.85)
M = Mesh(); k = 0.28/185.0          # sheet px -> m ; base row 555
Z = lambda py: (555 - py)*k
prof = [(30, 555), (33, 548), (24, 540), (38, 522), (41, 505), (36, 488), (24, 470), (22, 455), (30, 445), (31, 440), (24, 430), (15, 415), (8, 408), (5, 402), (9, 392), (4, 384), (2, 372)]
lathe(M, [(r*k, Z(py)) for r, py in prof], 12, m_sil, uvf=lambda i, j: (i/12*2, j/8), caps=(True, True))
P = lambda px, py: ((px - 938)*k, 0, Z(py))
tube(M, [P(906, 505), P(892, 500), P(884, 482), P(878, 458), P(866, 440)], [0.017, 0.013, 0.010, 0.008, 0.006], 8, m_sil)
tube(M, [P(968, 455), P(990, 436), P(1012, 436), P(1017, 455), P(1003, 480), P(990, 496), P(974, 500)], 0.0065, 8, m_sil)
o = M.build("Teapot", "Teapot and glasses", (2.6, 0, 0)); out[o.name] = tris(o)
tea = crop(obj, (923, 521, 955, 578), 64, 114); tea = fill(tea, erode(fgmask(tea), 2))
m_tea = mat("Glass_Tea", tea, 0.15, 0.1)
for i, (gx, gy) in enumerate(((-0.09, -0.11), (0.01, -0.14), (0.11, -0.11))):
    M = Mesh()
    lathe(M, [(0.024, 0), (0.026, 0.008), (0.030, 0.085), (0.0315, 0.090), (0.028, 0.090), (0.027, 0.075)], 12, m_tea,
          uvf=lambda a, b: (a/12*2 % 2.0001/2 if False else abs((a/12*2) % 2 - 1), (0.0, 0.09, 0.95, 1.0, 0.99, 0.85)[b]), caps=(True, True))
    g = M.build("Glass_%d" % (i+1), "tmpglass", (2.6+gx, gy, 0))
    c = bpy.data.collections["Teapot and glasses"]; c.objects.link(g); tc = bpy.data.collections["tmpglass"]; tc.objects.unlink(g); bpy.data.collections.remove(tc)
    out[g.name] = tris(g)

# ---------------- suitcase (0.70 high) ----------------
k = 0.70/(953-621)
front = crop(obj, (80, 716, 233, 936), 153, 230); front = fill(front, erode(fgmask(front) & (front[..., :3].mean(-1) < 0.45), 2))
sidet = crop(obj, (385, 701, 489, 938), 104, 237); sidet = fill(sidet, erode(fgmask(sidet), 1))
m_f = mat("Suitcase_Front", front, 0.55); m_s = mat("Suitcase_Side", sidet, 0.55)
metal = np.ones((8, 8, 4), np.float32); metal[..., :3] = (0.35, 0.35, 0.36); black = metal.copy(); black[..., :3] = (0.07, 0.07, 0.075)
m_met = mat("Suitcase_Metal", metal, 0.4, 0.8); m_blk = mat("Suitcase_Black", black, 0.6)
M = Mesh(); Zs = lambda py: (953 - py)*k
w = 76*k; dp = 0.105; z0, z1 = Zs(932), Zs(708)
def sc_uv(faces):
    for f in faces:
        f.normal_update(); n = f.normal
        for l in f.loops:
            p = l.vert.co
            if abs(n.x) > abs(n.y) and abs(n.x) > abs(n.z): f.material_index = M.mi(m_s); l[M.uv].uv = (p.y/(2*dp)+0.5, (p.z-z0)/(z1-z0))
            else: f.material_index = M.mi(m_f); l[M.uv].uv = (p.x/(2*w)+0.5, (p.z-z0)/(z1-z0))
sc_uv(box(M, -w, w, -dp, dp, z0, z1, m_f, 0.028))
for sy in (-1, 1):          # raised panels front and back
    sc_uv(box(M, -w*0.72, w*0.72, min(sy*dp, sy*(dp+0.01)), max(sy*dp, sy*(dp+0.01)), z0+0.05, z1-0.05, m_f, 0.004))
for sx in (-1, 1):
    tube(M, [(sx*w*0.45, 0.03, z1-0.01), (sx*w*0.45, 0.03, Zs(636))], 0.0095, 8, m_met)
box(M, -w*0.56, w*0.56, 0.012, 0.048, Zs(640), Zs(621), m_blk, 0.006)
box(M, -w*0.35, w*0.35, -0.035, -0.005, z1-0.002, z1+0.022, m_blk, 0.006)
for sx in (-1, 1):
    for sy in (-1, 1):
        cx, cy = sx*(w-0.03), sy*(dp-0.03)
        box(M, cx-0.016, cx+0.016, cy-0.018, cy+0.018, 0.045, z0+0.004, m_blk, 0.004)
        for ox in (-0.014, 0.014):
            tube(M, [(cx+ox-0.008, cy, 0.025), (cx+ox+0.008, cy, 0.025)], 0.025/math.cos(math.pi/12), 12, m_blk)
o = M.build("Suitcase", "Suitcase", (3.2, 0, 0))
dz = min(v.co.z for v in o.data.vertices)
for v in o.data.vertices: v.co.z -= dz
out[o.name] = tris(o); out["suitcase_h"] = round(max(v.co.z for v in o.data.vertices), 3)
look(2.6, 0.3, 2.2); save(); result = out
