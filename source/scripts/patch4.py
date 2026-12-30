p='build_grandmother.py'; t=open(p).read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
rep('face(list(tri), "face_side" if side else "face_front", [(uv_side if side else uv_front)(v.co) for v in tri])',
    'face(list(tri), "face", [face_uv(v.co) for v in tri])')
rep('def build_face():', '''def face_uv(p):
    ft = np.array(FACE); hw = float(np.interp(p.z, ft[:, 0], ft[:, 1]))
    return ((p.x/hw + 1.12)/2.24, (p.z - ft[0, 0])/(ft[-1, 0] - ft[0, 0]))
def build_face():''')
rep('build_dress()\nfor sx in (-1, 1): build_sleeve(sx)\n', '''build_dress()
DRESS_F = set(bm.faces)
for sx in (-1, 1): build_sleeve(sx)
SLEEVE_F = set(bm.faces) - DRESS_F
''')
rep('# ---------------- object ----------------', '''# ---------------- paint from the reference views ----------------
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
    if f in SLEEVE_F: project(f, "dress_front" if n.y <= 0 else "dress_back")
    elif f in DRESS_F:
        if abs(n.x) <= 1.3*abs(n.y): project(f, "dress_front" if n.y < 0 else "dress_back")
    elif f.material_index == MI["scarf"]:
        if abs(n.x) > abs(n.y): project(f, "scarf_side")
        else: project(f, "scarf_front" if n.y < 0 else "scarf_back")

# ---------------- object ----------------''')
# only keep materials that are actually used
rep('idx = [p.material_index for p in me.polygons]\nfor m in MATS: me.materials.append(m)',
    '''used = sorted({p.material_index for p in me.polygons})
idx = [used.index(p.material_index) for p in me.polygons]
for i in used: me.materials.append(MATS[i])
for i, m in enumerate(MATS):
    if i not in used:
        img = next(n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'); bpy.data.materials.remove(m); bpy.data.images.remove(img)''')
open(p,'w').write(t)
