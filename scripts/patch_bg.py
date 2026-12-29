def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('lib.py', [('filepath=os.path.join(PROJ_DIR, "famille_2050.blend"))', 'filepath=globals().get("OUT") or os.path.join(PROJ_DIR, "famille_2050.blend"))')])

# ---- collar: folded leaf laid on the jacket surface; neck shaded under the beard
p='heads_lm.py'; t=open(p,encoding='utf-8').read()
a=t.index('    if "collar" in C:'); b=t.index('    levels = [(z0, 1.12)', a)
t=t[:a]+'''    if "collar" in C:
        from mathutils.bvhtree import BVHTree
        M.bm.verts.index_update(); M.bm.normal_update()
        tree = BVHTree.FromBMesh(M.bm)          # the body built so far
        def on(x, y, z, way):
            o, dr = {"front": ((x, -1, z), (0, 1, 0)), "back": ((x, 1, z), (0, -1, 0)), "top": ((x, y, z + 0.06), (0, 0, -1))}[way]
            hit = tree.ray_cast(Vector(o), Vector(dr))[0]
            if hit is None: return Vector((x, y, z))
            return hit - Vector(dr)*0.008
        ny, r = nk["y"], nk["r"] + 0.006
        # (angle from the front, band height, leaf point x, leaf z, side it rests on)
        half = [(28, 1.522, 0.050, 1.452, "front"), (55, 1.536, 0.098, 1.490, "front"), (95, 1.548, 0.104, 1.522, "top"),
                (140, 1.557, 0.072, 1.522, "back"), (180, 1.560, 0.0, 1.515, "back")]
        ring = half + [(360-a_, zb, -x, z, w) for a_, zb, x, z, w in reversed(half[:-1])]
        foot, band, leaf = [], [], []
        for a_, zb, x, z, way in ring:
            q = math.radians(a_); sn, cs = math.sin(q), math.cos(q)
            foot.append(M.v((r*1.05*sn, ny - r*1.05*cs, zb - 0.045), {"chest": 1}, 0))
            band.append(M.v((r*sn, ny - r*cs, zb), {"chest": 1}, 0))
            leaf.append(M.v(on(x, ny - 0.02*cs, z, way), {"chest": 1}, 0))
        M.loft([foot, band, leaf], COLLAR, [(0, ny, 1.45)]*3, lambda i, k: (i/8*2, k/2), closed=False)
'''+t[b:]
t=t.replace('mn = mat(name.lower()+"_neck", crop(sh, box, 60, 28))', '''nimg = crop(sh, box, 60, 28)
    nimg[..., :3] *= np.linspace(0.62, 1.0, 28)[:, None, None]      # shadow under the chin (row 0 = top)
    mn = mat(name.lower()+"_neck", nimg)''')
open(p,'w',encoding='utf-8').write(t)
edit('father_trace.py', [('HEAD["Father"]["collar"] = dict(z=(1.518, 1.548, 1.532), r=(0.074, 0.058, 0.066), gap=30)', 'HEAD["Father"]["collar"] = True')])
edit('heads_lm.py', [('neck=dict(r=0.050, y=0.012', 'neck=dict(r=0.047, y=0.012')])

# ---- hands: darker skin with knuckle shading, fingers curled toward the body
edit('chars.py', [
 ('    M = Mesh()\n    def paint', '''    if name == "Father":
        hand = crop(sheet(d["sheet"]), (370, 310, 381, 326), 24, 32)
        hand[..., :3] *= np.array((0.88, 0.84, 0.82))
        yy = np.arange(32)/31
        hand[..., :3] *= (1 - 0.16*np.exp(-((yy-0.5)/0.05)**2))[:, None, None]
        hand[:, ::4, :3] *= 0.86
        M_hand = mat(pre+"_hand", hand)
    M = Mesh()
    def paint'''),
 ('''            tube(base, base + dr*ln*fl, w0*0.30, w0*0.21)''', '''            curl = nx if nx.x*sx < 0 else -nx
            mid = base + (dr + curl*0.18).normalized()*ln*fl*0.58
            tube(base, mid, w0*0.29, w0*0.25)
            tube(mid, mid + (dr + curl*0.65).normalized()*ln*fl*0.46, w0*0.25, w0*0.17)'''),
])
