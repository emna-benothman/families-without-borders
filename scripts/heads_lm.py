# Landmark head: every section point has x from the front close-up and y from the side close-up,
# so both pictures line up on the surface. All numbers are sheet pixels.
HEAD = {}
HEAD["Father"] = dict(
    top=681, chin=934, cx=222, nose_px=676, nose_y=-0.118,
    fpy=[681, 735, 786, 804, 842, 880, 934], spy=[681, 727, 780, 797, 832, 872, 920],   # same features in front / side
    front_box=(120, 670, 330, 965), side_box=(440, 670, 682, 965),
    rows=[  # front py, half widths c0..c7, side-view px c0..c7  (c0 = face midline, c7 = back midline)
        (683, [0,20,36,46,48,42,28,0], [600,598,592,580,555,527,512,506]),
        (696, [0,24,45,62,68,60,38,0], [640,636,624,600,560,512,486,478]),
        (712, [0,26,48,66,75,68,44,0], [646,642,628,600,555,498,469,461]),
        (735, [0,24,45,62,73,70,48,0], [640,636,624,595,550,492,462,456]),
        (760, [0,24,46,62,72,72,50,0], [645,642,628,592,548,492,462,456]),
        (786, [0,22,46,61,70,72,50,0], [655,650,634,590,548,494,465,458]),
        (804, [0,13,33,60,68,70,48,0], [645,631,628,590,548,498,470,463]),
        (822, [0,13,36,62,68,68,46,0], [658,636,628,590,546,505,478,470]),
        (838, [0,15,36,63,68,64,42,0], [673,653,632,590,545,512,488,480]),
        (852, [0,18,36,60,66,58,36,0], [652,646,628,590,548,520,496,489]),
        (866, [0,14,30,56,62,52,32,0], [652,648,628,592,550,525,505,498]),
        (880, [0,14,28,52,60,48,30,0], [648,644,628,592,552,532,515,510]),
        (892, [0,14,27,50,56,44,28,0], [650,644,624,590,553,538,525,520]),
        (908, [0,16,30,44,50,40,26,0], [653,646,622,585,556,545,535,530]),
        (922, [0,15,28,38,42,34,22,0], [648,640,615,580,560,552,545,540]),
        (934, [0,10,18,24,28,24,16,0], [625,620,605,585,570,560,552,548])],
    ear=dict(x=66, out=10, pts=[(512,800),(530,796),(550,805),(553,825),(545,848),(533,858),(522,838),(508,818)]),
    neck=dict(r=0.047, y=0.012, skin=(522, 885, 556, 915)),
    collar=dict(z=(1.505, 1.541, 1.508), r=(0.074, 0.067, 0.098), gap=34),
)

def landmark_head(M, name, d, sh, mask, COLLAR=None):
    body_faces = list(M.bm.faces)          # everything built before the head
    C = HEAD[name]; zchin = (d["bot"] - d["chin"])*d["H"]/(d["bot"] - d["top"])
    sc = (d["H"] - zchin)/(C["chin"] - C["top"])
    Zf = lambda py: d["H"] - (py - C["top"])*sc
    Yp = lambda px: C["nose_y"] + (C["nose_px"] - px)*sc
    rows = C["rows"]; K = len(rows)
    P = np.zeros((K, 14, 3))
    for k, (py, dx, spx) in enumerate(rows):
        half = [(dx[i]*sc, Yp(spx[i])) for i in range(8)]
        pts = half + [(-x, y) for x, y in half[6:0:-1]]
        for i, (x, y) in enumerate(pts): P[k, i] = (x, y, Zf(py))
    T = np.roll(P, -1, 1) - np.roll(P, 1, 1)
    Nh = np.stack([T[..., 1], -T[..., 0]], -1); Nh /= np.linalg.norm(Nh, axis=-1, keepdims=True) + 1e-9
    cen = P.mean(1)
    if np.sum(Nh[:, :, :]*(P[:, :, :2] - cen[:, None, :2])) < 0: Nh = -Nh
    # ---- bake
    TW = TH = 448
    u, v = np.meshgrid((np.arange(TW)+.5)/TW*14, (np.arange(TH)+.5)/TH*(K-1))
    i0 = u.astype(int) % 14; i1 = (i0+1) % 14; fu = (u - u.astype(int))[..., None]
    k0 = np.minimum(v.astype(int), K-2); fv = (v - k0)[..., None]
    lerp = lambda A: (A[k0, i0]*(1-fu) + A[k0, i1]*fu)*(1-fv) + (A[k0+1, i0]*(1-fu) + A[k0+1, i1]*fu)*fv
    p = lerp(P); n = lerp(Nh)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    ang = np.abs(np.degrees(np.arctan2(n[..., 0], -n[..., 1])))
    def view(box):
        c = crop(sh, box, box[2]-box[0], box[3]-box[1]); return fill(c, erode(mask[box[1]:box[3], box[0]:box[2]], 2))
    fb, sb = C["front_box"], C["side_box"]
    fpy = C["top"] + (d["H"] - z)/sc
    fr = bil(view(fb), C["cx"] + x/sc - fb[0] - .5, fpy - fb[1] - .5)
    sd = bil(view(sb), C["nose_px"] - (y - C["nose_y"])/sc - sb[0] - .5, np.interp(fpy, C["fpy"], C["spy"]) - sb[1] - .5)
    w = np.clip((ang - 46)/24, 0, 1)
    if C.get("nose_front"):                 # keep the nose painted from the front so it does not smear
        noz = np.clip(1 - np.abs(fpy - C["fpy"][4])/22, 0, 1); near = np.clip((24 - np.abs(x)/sc)/10, 0, 1)
        w = w*(1 - 0.8*np.clip(noz*2, 0, 1)*near)
    w = (w*w*(3-2*w))[..., None]
    tex = fr*(1-w) + sd*w; tex[..., 3] = 1
    m = mat(name.lower()+"_head", tex.astype(np.float32))
    hd = {"head": 1}
    R = [[M.v(tuple(P[k, i]), hd, 0) for i in range(14)] for k in range(K)]
    cents = [(0, float(cen[k, 1]), float(cen[k, 2])) for k in range(K)]
    uv = lambda i, k: (i/14, 1 - k/(K-1))          # image row 0 (top of head) is UV v = 1
    M.loft(R, m, cents, uv)
    M.f(R[0], m, [(i/14, 1.0) for i in range(14)], cents[1])
    M.f(R[-1], m, [(i/14, 0.01) for i in range(14)], cents[-2])
    # ---- ears, painted from the side close-up
    E = C["ear"]; sm = view(sb)
    mear = mat(name.lower()+"_ear", sm.copy())
    euv = lambda px, py: ((px - sb[0])/(sb[2]-sb[0]), 1 - (py - sb[1])/(sb[3]-sb[1]))
    for sx in (-1, 1):
        y0 = np.mean([a for a, b in E["pts"]]); z0 = np.mean([b for a, b in E["pts"]])
        def ring(xoff, k):
            out = []
            for px, spy in E["pts"]:
                qx, qy = y0 + (px-y0)*k, z0 + (spy-z0)*k
                fpy_ = np.interp(spy + 0, C["spy"], C["fpy"])
                flare = (y0 - px)/(y0 - min(a for a, b in E["pts"]))     # back edge stands out more
                out.append((M.v((sx*(E["x"]*sc + xoff*(0.6 + 0.4*max(flare, 0))), Yp(qx), Zf(np.interp(qy, C["spy"], C["fpy"]))), hd, 0), euv(qx, qy)))
            return out
        rs = [ring(-0.006, 0.9), ring(E["out"]*sc, 1.0), ring(E["out"]*sc*0.55, 0.55)]
        c = (0, Yp(y0), Zf(np.interp(z0, C["spy"], C["fpy"])))
        for a, b in zip(rs, rs[1:]):
            for i in range(8):
                j = (i+1) % 8
                M.f([a[i][0], a[j][0], b[j][0], b[i][0]], mear, [a[i][1], a[j][1], b[j][1], b[i][1]], c)
        M.f([q[0] for q in rs[-1]], mear, [q[1] for q in rs[-1]], c)
        if E.get("front"):
            if sx == -1: mearf = mat(name.lower()+"_earfront_ear", view(fb))
            M.bm.normal_update(); vs_ = {q[0] for r_ in rs for q in r_}
            for f in {f for v_ in vs_ for f in v_.link_faces}:
                if -f.normal.y > 0.6*abs(f.normal.x):
                    f.material_index = M.mi(mearf)
                    for l in f.loops:
                        p_ = l.vert.co; l[M.uv].uv = ((C["cx"] + p_.x/sc - fb[0])/(fb[2]-fb[0]), 1 - (C["top"] + (d["H"]-p_.z)/sc - fb[1])/(fb[3]-fb[1]))
    # ---- loose curls: crossed strips, so they read from the front and the side
    if "strands" in C:
        S_ = C["strands"]; mh = mat(name.lower()+"_curl", crop(sh, S_["hair"], 24, 48))
        for sx in (-1, 1):
            for dxy in ((1, 0), (0, 1)):
                prev = None
                for n_, (hx_, spx, py, wd) in enumerate(S_["pts"]):
                    c_ = Vector((sx*hx_*sc, Yp(spx), Zf(py))); o_ = Vector((dxy[0], dxy[1], 0))*wd*sc*0.5
                    pair = [M.v(c_ - o_, hd, 0), M.v(c_ + o_, hd, 0)]; vv_ = 1 - n_/(len(S_["pts"])-1)
                    if prev: M.f([prev[0], prev[1], pair[1], pair[0]], mh, [(0, pv), (1, pv), (1, vv_), (0, vv_)])
                    prev = pair; pv = vv_
    # ---- long hair: a wavy curtain round the back and sides, open at the face
    if "curtain" in C:
        hair = crop(sh, C["hairbox"], 96, 96); hair[..., :3] = np.clip(hair[..., :3]*1.12, 0, 1)
        mc = mat(name.lower()+"_hair", hair)
        mc.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.0; mc.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1.0
        def wt(z):
            h = min(max((z - 1.38)/0.11, 0), 1); return {"head": h, "chest": 1-h} if 0 < h < 1 else ({"head": 1} if h else {"chest": 1})
        cu = np.array(C["curtain"], float)[::-1]          # by ascending height
        zs_ = np.linspace(cu[-1, 0], cu[0, 0], 13)
        N = 18; rr_ = []; cc_ = []
        for k_, z in enumerate(zs_):
            w, yb, yf = (np.interp(z, cu[:, 0], cu[:, j]) for j in (1, 2, 3)); w *= C.get("cw", 1.0); yb *= 0.93
            amp = 0.055*min(k_/3, 1); ring = []
            for i in range(N+1):
                th = math.radians(90 + 180*i/N); wav = 1 + amp*math.sin(k_*1.9 + i*0.9) + 0.4*amp*math.sin(i*2.6)
                edge = 0.018*math.sin(k_*1.9) if i in (0, N) else 0
                ring.append(M.v((w*math.sin(th)*wav, yf + edge - (yb - yf)*math.cos(th)*wav, z - (0.022*abs(math.sin(i*1.9)) if k_ == 12 else 0)), wt(z), 0))
            rr_.append(ring); cc_.append((0, (yf+yb)/2 - 0.03, z))
        M.loft(rr_, mc, cc_, lambda i, k: (abs((i/N*5) % 2 - 1), abs((k/12*2.5) % 2 - 1)), closed=False)
        for sx in ():                            # front locks left out: they read as sticks across the face
            for x0_, ph in ((.090, 0.0),):
                prev = None
                for k_ in range(8):
                    u_ = k_/7; z = 1.565 - 0.315*u_
                    y_ = np.interp(z, [1.25, 1.33, 1.40, 1.485, 1.565], [-.128, -.124, -.092, -.034, .012])
                    hx_ = x0_ + 0.008*math.sin(u_*9 + ph); wd = 0.017*math.sin(math.pi*(0.12 + 0.86*u_)) + 0.001
                    pair = [M.v((sx*(hx_ - wd/2), y_, z), wt(z), 0), M.v((sx*(hx_ + wd/2), y_ + 0.008, z), wt(z), 0)]
                    if prev: M.f([prev[0], prev[1], pair[1], pair[0]], mc, [(0, pv), (.3, pv), (.3, u_), (0, u_)])
                    prev = pair; pv = u_
    # ---- hair cards: curls cut out of the two close-ups, transparent everywhere else
    if "cards" in C:
        K_ = C["cards"]
        z9 = d["H"] - (900 - C["top"])*sc
        def zc(py): return d["H"] - (py - C["top"])*sc if py <= 900 else z9 - (py - 900)*sc*1.9
        def wt_(z):
            h = min(max((z - 1.38)/0.11, 0), 1); return {"head": h, "chest": 1-h} if 0 < h < 1 else ({"head": 1} if h else {"chest": 1})
        hw_z = [zc(r[0]) for r in rows][::-1]; hw_x = [max(r[1][4], r[1][5])*sc for r in rows][::-1]
        def card(tag, box, skip, pos, nx, ny):
            c = crop(sh, box, box[2]-box[0], box[3]-box[1])
            X_, Y_ = np.meshgrid(np.arange(box[0], box[2]), np.arange(box[1], box[3]))
            r_, g_, b_ = c[..., 0], c[..., 1], c[..., 2]
            a = ((0.3*r_ + 0.6*g_ + 0.1*b_) < 0.30) & (r_ - b_ > -0.004) & ~skip(X_, Y_) & (Y_ < box[3] - 6 - 26*np.abs(np.sin(X_/11.0)))
            a = a | (np.roll(a, 1, 1) & np.roll(a, -1, 1)) | (np.roll(a, 1, 0) & np.roll(a, -1, 0))
            tex = fill(c, a); tex[..., 3] = a.astype(np.float32)
            m = mat(name.lower()+"_"+tag+"_hair", tex)
            m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.0; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1.0
            nt = m.node_tree; t_ = next(n_ for n_ in nt.nodes if n_.type == 'TEX_IMAGE'); rn = nt.nodes.new("ShaderNodeMath"); rn.operation = 'ROUND'
            nt.links.new(t_.outputs["Alpha"], rn.inputs[0]); nt.links.new(rn.outputs[0], nt.nodes["Principled BSDF"].inputs["Alpha"])
            W_, H_ = box[2]-box[0], box[3]-box[1]
            sides = (1,) if tag == "front" else (-1, 1)
            for sx in sides:
                V = {}
                def vert(i, j):
                    if (i, j) not in V:
                        px, py = box[0] + W_*i/nx, box[1] + H_*j/ny; z = zc(py)
                        V[i, j] = (M.v(pos(sx, px, py, z, i, j), wt_(z), 0), (i/nx, 1 - j/ny))
                    return V[i, j]
                for j in range(ny):
                    for i in range(nx):
                        cell = a[int(H_*j/ny):int(H_*(j+1)/ny), int(W_*i/nx):int(W_*(i+1)/nx)]
                        if cell.mean() < 0.03: continue
                        q = [vert(i, j), vert(i+1, j), vert(i+1, j+1), vert(i, j+1)]
                        M.f([v_[0] for v_ in q], m, [v_[1] for v_ in q])
        cx_ = C["cx"]
        def skip_f(X_, Y_):
            face = ((X_ - cx_)/57.0)**2 + ((Y_ - 822)/90.0)**2 < 1
            neck = ((np.abs(X_ - cx_) < 46) & (Y_ > 866)) | ((np.abs(X_ - cx_) < 100) & (Y_ > 922))
            return face | neck
        def pos_f(sx, px, py, z, i, j):
            x = (px - cx_)*sc
            u = min(max((1.47 - z)/0.08, 0), 1)
            y = -0.045 + 0.55*max(0, abs(x) - 0.095)
            return (x, (1-u)*y - u*0.134 + 0.006*math.sin(i*1.7 + j*2.3), z)
        card("front", K_["front"], skip_f, pos_f, 14, 14)
        def skip_s(X_, Y_):
            return ((X_ > 1272) & (Y_ > 752)) | ((X_ > 1215) & (Y_ > 905)) | (((X_ - 1253)/22.0)**2 + ((Y_ - 836)/28.0)**2 < 1)
        def pos_s(sx, px, py, z, i, j):
            y = C["nose_y"] + (C["nose_px"] - px)*sc
            w = np.interp(z, hw_z, hw_x) + 0.007
            u = min(max((1.49 - z)/0.09, 0), 1); w = (1-u)*w + u*0.140
            w -= 0.35*max(0, y - 0.05)
            return (sx*(w + 0.007*math.sin(i*2.1 + j*1.3)), y, z)
        card("side", K_["side"], skip_s, pos_s, 11, 14)
    if "stand" in C:                        # stand-up jacket collar with a coloured edge
        st = C["stand"]; tx = crop(sh, st["box"], 32, 32); tx[:5, :, :3] = np.array(st["edge"], np.float32)
        ms = mat(name.lower()+"_stand", tx); g_ = math.radians(st["gap"])
        ts_ = [g_ + (6.2832 - 2*g_)*i/14 for i in range(15)]
        cr_ = [[M.v((r_*math.sin(t_), st["y"] - r_*math.cos(t_), z_ - dz*max(0, math.cos(t_))), {"chest": 1}, 0) for t_ in ts_] for z_, r_, dz in st["rings"]]
        M.loft(cr_, ms, [(0, st["y"], z_) for z_, r_, dz in st["rings"]], lambda i, k: (i/14*3, k/2), closed=False)
    # ---- neck
    nk = C["neck"]; z0 = (d["bot"] - d["torso"]["rows"][0])*d["H"]/(d["bot"] - d["top"]) - 0.02
    box = C["neck"]["skin"]
    nimg = crop(sh, box, 60, 28)
    nimg[..., :3] *= np.linspace(0.62, 1.0, 28)[:, None, None]      # shadow under the chin (row 0 = top)
    mn = mat(name.lower()+"_neck", nimg)
    if "collar" in C:
        from mathutils.bvhtree import BVHTree
        M.bm.verts.index_update(); M.bm.normal_update()
        tree = BVHTree.FromBMesh(M.bm)          # the body built so far
        def on(x, y, z, way):
            o, dr = {"front": ((x, -1, z), (0, 1, 0)), "back": ((x, 1, z), (0, -1, 0)), "top": ((x, y, z + 0.06), (0, 0, -1))}[way]
            hit = tree.ray_cast(Vector(o), Vector(dr))[0]
            if hit is None: return Vector((x, y, z))
            return hit - Vector(dr)*0.008
        ny, r = nk["y"], nk["r"] + 0.006
        # jacket shoulders and top cap: plain leather, so no skin is projected onto them
        ci = M.mi(COLLAR)
        for f in body_faces:
            if not f.is_valid: continue
            c_ = f.calc_center_median()
            if c_.z > 1.468 and (f.normal.z > 0.75 or abs(c_.x) > 0.055 or c_.y > ny):
                f.material_index = ci
                for l in f.loops: l[M.uv].uv = (0.5 + l.vert.co.x*2.5, 0.5 + (l.vert.co.y + l.vert.co.z - 1.5)*2.5)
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
    if "shoulder" in C:                     # shoulders and top cap in plain cloth
        sh_ = C["shoulder"]; M.bm.normal_update()
        ci = M.mi(mat(name.lower()+"_shoulder", crop(sh, sh_["box"], 32, 32)))
        for f in body_faces:
            if not f.is_valid: continue
            c_ = f.calc_center_median()
            if c_.z > sh_["z"] and (abs(c_.x) > sh_["x"] or c_.y > nk["y"] + 0.01):
                f.material_index = ci
                for l in f.loops: l[M.uv].uv = (0.5 + l.vert.co.x*2.5, 0.5 + (l.vert.co.y + l.vert.co.z - sh_["z"])*2.5)
    if "trim" in C:                         # ribbed crew neckline
        tr = C["trim"]; mt = M.mi(mat(name.lower()+"_trim", crop(sh, tr["box"], 16, 8)))
        rr_ = [[M.v((r_*math.sin(6.2832*i/16), nk["y"] - r_*0.95*math.cos(6.2832*i/16), tr["z"] + dz - 0.014*max(0, math.cos(6.2832*i/16))), {"chest": 1}, 0) for i in range(16)]
               for r_, dz in ((tr["r"]*1.22, -0.004), (tr["r"]*1.04, 0.012), (tr["r"]*0.82, 0.008))]
        M.loft(rr_, M.mats[mt], [(0, nk["y"], tr["z"] - 0.03)]*3, lambda i, k: (i/16*3, k/2))
    levels = [(z0, nk.get("flare", 1.12)), ((z0+zchin)/2, 0.94 if "flare" in nk else 1.0), (zchin + 0.035, 1.0)]
    rr = [[M.v((nk["r"]*g*math.sin(6.2832*i/12), nk["y"] - nk["r"]*g*math.cos(6.2832*i/12), zz), {"neck": 1}, 0) for i in range(12)] for zz, g in levels]
    M.loft(rr, mn, [(0, nk["y"], zz) for zz, g in levels], lambda i, k: (abs(i/6-1), k/2))
