p='build_grandmother.py'; t=open(p).read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
# --- outward-facing normals decided at creation time
rep('def face(vs, mi, uvs):\n    u = []; seen = [];\n    for v, t in zip(vs, uvs):\n        if v not in seen: seen.append(v); u.append(t)\n    if len(seen) < 3: return None\n',
    'def face(vs, mi, uvs, center=None):\n    u = []; seen = []\n    for v, t in zip(vs, uvs):\n        if v not in seen: seen.append(v); u.append(t)\n    if len(seen) < 3: return None\n    if center is not None:\n        p = [v.co for v in seen]; n = Vector((0, 0, 0))\n        for i in range(len(p)): n += p[i].cross(p[(i+1) % len(p)])\n        if n.dot(sum(p, Vector())/len(p) - Vector(center)) < 0: seen.reverse(); u.reverse()\n')
rep('face(vs, "trim", uvs)', 'face(vs, "trim", uvs, (0, 0, (za+zb)/2))')
rep('face(vs, "dress", uvs)', 'face(vs, "dress", uvs, (0, 0, (za+zb)/2))')
rep('[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])\n', '[(u0, v0), (u1, v0), (u1, v1), (u0, v1)], (Vector(path[k]) + Vector(path[k+1]))/2)\n')
rep('face(rings[0][::-1], mis[0], [(0.5+0.1*math.cos(i), 0.5+0.1*math.sin(i)) for i in range(n)])', 'face(rings[0][::-1], mis[0], [(0.5+0.1*math.cos(i), 0.5+0.1*math.sin(i)) for i in range(n)], path[1])')
rep('face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(n)])', 'face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(n)], p)')
rep('[(i/8, 0.1), ((i+1)/8, 0.1), ((i+1)/8, 0.6), (i/8, 0.6)])', '[(i/8, 0.1), ((i+1)/8, 0.1), ((i+1)/8, 0.6), (i/8, 0.6)], palm0.lerp(palm1, 0.5))')
rep('face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(8)])', 'face(rg[-1], "skin", [(0.5+0.2*math.cos(i), 0.5+0.2*math.sin(i)) for i in range(8)], palm0)')
rep('face([a[i], b[i], b[j], a[j]] if sx else [], mi, [(i/n*2, k*0.5), (i/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5)])',
    'face([a[i], b[i], b[j], a[j]], mi, [(i/n*2, k*0.5), (i/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5+0.5), ((i+1)/n*2, k*0.5)], (cx, (sect[k][0]+sect[k+1][0])/2, 0.012 if mi == "sole" else 0.04))')
rep('face(cap, mi, [(0.5+0.3*math.cos(i), 0.5+0.3*math.sin(i)) for i in range(n)])', 'face(cap, mi, [(0.5+0.3*math.cos(i), 0.5+0.3*math.sin(i)) for i in range(n)], (cx, -0.035, 0.012 if mi == "sole" else 0.04))')
rep('face(list(tri), mi, uvs)', 'cz = sum(v.co.z for v in tri)/3\n                face(list(tri), mi, uvs, (0, 0.01, min(cz, 1.50)))')
rep('face(top, "scarf", [scarf_uv(v.co) for v in top])', 'face(top, "scarf", [scarf_uv(v.co) for v in top], (0, 0, 1.45))')
rep('rest = [f for f in bm.faces if f.material_index not in (MI["face_front"], MI["face_side"])]\nbmesh.ops.recalc_face_normals(bm, faces=rest)\n', '')
# --- painted scarf: cream patchwork with soft folds (seamless, no mirrored diamonds)
rep('for k, a in TEX.items():\n    m =', '''_c = crop(1215, 392, 1385, 462, 170, 70)[..., :3].reshape(-1, 3)
_base = np.median(_c, 0)*1.06
_X, _Y = np.meshgrid(np.arange(256)/256, np.arange(128)/128)
_fold = 0.075*np.sin(2*np.pi*(_Y*2 + 0.35*np.sin(2*np.pi*_X*2))) + 0.04*np.sin(2*np.pi*(_Y*3 + _X*3))
_blk = rng.normal(0, 0.038, (32, 64)).repeat(4, 0).repeat(4, 1) + rng.normal(0, 0.022, (16, 32)).repeat(8, 0).repeat(8, 1)
TEX["scarf"] = np.dstack([np.clip(_base*(1 + _fold + _blk)[..., None], 0, 1), np.ones((128, 256))]).astype(np.float32)
for k, a in TEX.items():
    m =''')
rep('ang/math.pi*1.6, (p.z - 0.04*math.sin(ang*2))/0.135 + 0.2*abs(math.sin(ang))', 'ang/math.pi*1.0, (p.z - 0.05*abs(math.sin(ang)) + 0.45*max(p.y, -0.02))/0.15')
rep('u + 3.2 if u < 0 else u', 'u + 2.0 if u < 0 else u')
rep('> 1.6:', '> 1.0:')
# --- opening edge measured from the side close-up (far back at eye level)
old=t[t.index('    HOOD = [('):t.index('    rows = []; lip = []')]
new='''    HOOD = [(1.352, 0.083, 0.090, -0.062, 0.024), (1.368, 0.086, 0.092, -0.056, 0.042), (1.388, 0.087, 0.096, -0.048, 0.057),
            (1.410, 0.089, 0.101, -0.038, 0.066), (1.435, 0.091, 0.108, -0.028, 0.071), (1.460, 0.093, 0.113, -0.026, 0.072),
            (1.485, 0.093, 0.117, -0.033, 0.072), (1.505, 0.092, 0.117, -0.047, 0.069), (1.522, 0.089, 0.115, -0.063, 0.062),
            (1.537, 0.083, 0.111, -0.078, 0.050), (1.548, 0.076, 0.105, -0.089, 0.033), (1.555, 0.068, 0.096, -0.095, 0.000),
            (1.570, 0.048, 0.078, -0.080, 0.000), (1.580, 0.022, 0.050, -0.045, 0.000)]
'''
t=t.replace(old,new)
rep('(o + (a-o)*0.22, ye-0.006), (o + (a-o)*0.55, ye+0.004), (a*0.97, ye*0.45)', '(o + (a-o)*0.30, ye-0.003), (o + (a-o)*0.70, ye+0.006), (a*0.98, ye*0.35)')
# --- drape always stays outside the dress
rep('            zz = z(t) if callable(z) else z\n            out.append(vert((a*s*r, y*r, zz), w))',
    '''            zz = z(t) if callable(z) else z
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
            out.append(vert((x, y, zz), w))''')
rep('side = abs(n.x) > 0.80 and', 'side = abs(n.x) > 0.66 and')
open(p,'w').write(t)
r=open('render.py').read().replace("L.energy = s; L.angle = 0.4","L.energy = s; L.angle = 0.4; L.use_shadow = False")
open('render.py','w').write(r)
