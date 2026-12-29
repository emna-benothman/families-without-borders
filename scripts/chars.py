exec(open(r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad\lib.py", encoding="utf-8").read())
exec(open(S_DIR + r"\heads_lm.py", encoding="utf-8").read())
try: WHO
except NameError: WHO = ["Father", "Mother", "Son", "Daughter"]

# all numbers are pixels on the reference sheets
SPEC = {
 "Father": dict(sheet="adults", H=1.78, top=47, bot=637, fcx=153, scx=390, bcx=621, chin=127, loc=-2.3, nose_y=-0.125,
   hf=dict(top=681, chin=933, cx=219, x=(95, 345)), hs=dict(top=681, chin=920, nose=676, x=(432, 682)),
   torso=dict(rows=[135,145,160,180,200,222,245,268,290,305,320,345], x=[(126,180),(108,198),(96,210),(98,208),(101,205),(103,203),(103,203),(102,204),(101,205),(103,203),(104,202),(103,203)], side=(335,450)),
   legs=dict(rows=[320,345,372,400,430,455,475,505,540,575,605,620], win=[(62,153),(153,246)], x=None, side=(335,450)),
   leg_clip=[(56,152),(154,250)],
   arm=[(112,162,17),(90,196,16),(70,232,14),(56,268,13),(44,303,11)], tip=(37,354), shoe=dict(toe=446, heel=348, h=40, x=(56,110))),
 "Mother": dict(sheet="adults", H=1.66, top=56, bot=638, fcx=902, scx=1076, bcx=1255, chin=133, loc=-3.2, nose_y=-0.115,
   hf=dict(top=681, chin=930, cx=934, x=(815, 1050)), hs=dict(top=686, chin=907, nose=1308, x=(1062, 1315)),
   torso=dict(rows=[142,152,165,185,205,228,250,275,300,325], x=[(880,924),(866,938),(858,946),(864,940),(868,936),(872,932),(874,930),(868,936),(862,942),(856,948)], side=(1032,1132)),
   skirt=dict(rows=[300,325,360,395,430,466], x=[(862,942),(854,950),(846,958),(840,964),(834,970),(828,976)], side=(1032,1132), gap=22),
   legs=dict(rows=[322,350,385,420,455,468,505,545,580,612], win=[(836,902),(902,970)], side=(1032,1132)),
   arm=[(866,166,14),(852,200,14),(838,235,14),(828,265,17),(820,292,20)], tip=(808,354), shoe=dict(toe=1130, heel=1046, h=26, x=(842,878))),
 "Son": dict(sheet="kids", H=1.38, top=78, bot=650, fcx=143, scx=375, bcx=598, chin=184, loc=-4.1, nose_y=-0.105,
   hf=dict(top=673, chin=925, cx=214, x=(75, 355)), hs=dict(top=677, chin=910, nose=659, x=(435, 668)),
   torso=dict(rows=[196,206,220,240,262,285,310,335,362,380], x=[(122,164),(96,190),(88,198),(91,195),(93,193),(93,193),(91,195),(88,198),(86,200),(90,196)], side=(325,432)),
   legs=dict(rows=[362,385,410,440,470,500,535,570,600,622], win=[(62,143),(143,226)], side=(325,432)),
   arm=[(96,222,19),(74,258,17),(62,288,11),(50,328,10),(42,362,8)], tip=(34,402), shoe=dict(toe=434, heel=330, h=40, x=(56,108))),
 "Daughter": dict(sheet="kids", H=1.68, top=25, bot=657, fcx=919, scx=1178, bcx=1418, chin=110, loc=-5.0, nose_y=-0.112,
   hf=dict(top=683, chin=903, cx=947, x=(800, 1095)), hs=dict(top=685, chin=913, nose=1390, x=(1112, 1400)),
   torso=dict(rows=[122,132,145,165,190,215,240,258,268,280,300,325], x=[(897,942),(878,960),(870,968),(876,962),(880,958),(884,954),(882,956),(890,948),(889,949),(884,954),(872,966),(868,970)], side=(1130,1232)),
   legs=dict(rows=[300,325,360,400,440,480,520,560,600,628], win=[(834,919),(919,1004)], side=(1130,1232)),
   arm=[(873,150,16),(858,192,15),(842,232,13),(830,275,12),(821,318,10)], tip=(818,378), shoe=dict(toe=1250, heel=1134, h=34, x=(838,884))),
}

exec(open(S_DIR + r"\father_trace.py", encoding="utf-8").read())
exec(open(S_DIR + r"\mother_trace.py", encoding="utf-8").read())
exec(open(S_DIR + r"\son_trace.py", encoding="utf-8").read())
exec(open(S_DIR + r"\daughter_trace.py", encoding="utf-8").read())
def build(name):
    d = SPEC[name]; sh = sheet(d["sheet"]); SH, SW = sh.shape[:2]
    s = d["H"]/(d["bot"] - d["top"])
    X = lambda px: (px - d["fcx"])*s; Z = lambda py: (d["bot"] - py)*s; Ys = lambda px: (d["scx"] - px)*s
    mask = fgmask(sh)
    random = np.random.default_rng(5)
    pre = name.lower()
    # ---- projection textures from the three full views
    def view(tag, x0, x1):
        box = (x0, d["top"]-4, x1, d["bot"]+2)
        c = crop(sh, box, box[2]-box[0], box[3]-box[1]); ok = erode(mask[box[1]:box[3], box[0]:box[2]], 1)
        if tag == "side":      # keep the hand from being painted onto hips and thighs
            skin = (c[..., 0] - c[..., 2] > 0.17) & (c[..., 0] > 0.42)
            for r_ in (1, 2, 3): skin = skin | np.roll(skin, r_, 1) | np.roll(skin, -r_, 1)
            zz_ = np.arange(c.shape[0]) + box[1]; ok &= ~(skin & ((zz_ > d.get("skin_from", d["arm"][-2][1])) & (zz_ < d["tip"][1] + 8))[:, None])
        c = fill(c, ok); h = min(512, c.shape[0]); c = crop(c, (0, 0, c.shape[1], c.shape[0]), int(c.shape[1]*h/c.shape[0]), h)
        return mat(pre+"_"+tag, c), box
    fc = d["fcx"]; half = int(fc - (d["tip"][0] - 14))
    FRONT = view("front", fc-half, fc+half); BACK = view("back", d["bcx"]-half, d["bcx"]+half)
    SIDE = view("side", int(d["scx"]-75), int(d["scx"]+75))
    skinpx = crop(sheet(d["sheet"]), (d["hf"]["cx"]-10, d["hf"]["chin"]+10, d["hf"]["cx"]+10, d["hf"]["chin"]+24), 32, 32)
    M_skin = mat(pre+"_neck", skinpx)
    hx = (abs(d["arm"][-1][0]) + d["tip"][0])/2; hy = (d["arm"][-1][1] + d["tip"][1])/2
    M_hand = mat(pre+"_hand", crop(sheet(d["sheet"]), (370, 310, 381, 326), 24, 32) if name == "Father" else crop(sheet(d["sheet"]), d["handbox"], 24, 32) if "handbox" in d else crop(sh, (hx-3, hy-6, hx+3, hy+4), 16, 16))
    if name == "Father" or "handbox" in d:
        hand = crop(sheet(d["sheet"]), d.get("handbox", (370, 310, 381, 326)), 24, 32)
        hand[..., :3] *= np.array((0.88, 0.84, 0.82))
        yy = np.arange(32)/31
        hand[..., :3] *= (1 - 0.16*np.exp(-((yy-0.5)/0.05)**2))[:, None, None]
        hand[:, ::4, :3] *= 0.86
        M_hand = mat(pre+"_hand", hand)
    M = Mesh()
    def paint(faces, side_below=None):
        M.bm.normal_update()
        for f in faces:
            n = f.normal; c = f.calc_center_median()
            if side_below is not None and c.z < side_below and abs(n.x) > 1.2*abs(n.y): m, box, how = SIDE[0], SIDE[1], "s"
            elif n.y <= 0: m, box, how = FRONT[0], FRONT[1], "f"
            else: m, box, how = BACK[0], BACK[1], "b"
            f.material_index = M.mi(m)
            for l in f.loops:
                p = l.vert.co
                px = d["fcx"] + p.x/s if how == "f" else (d["bcx"] - p.x/s if how == "b" else d["scx"] - p.y/s)
                py = d["bot"] - p.z/s
                l[M.uv].uv = ((px-box[0])/(box[2]-box[0]), 1 - (py-box[1])/(box[3]-box[1]))
    def runs(py, x0, x1, src=mask):
        row = src[max(0, int(py)-1):int(py)+2, x0:x1].any(0); i = np.nonzero(row)[0]
        return (x0 + i[0], x0 + i[-1] + 1) if len(i) else None
    def serin(cx, a, yc, b, z, n, w, tag, e=0.75, ts=None):
        out = []
        for t in (ts if ts is not None else [2*math.pi*i/n for i in range(n)]):
            sn, cs = math.sin(t), math.cos(t)
            x = cx + a*math.copysign(abs(sn)**e, sn); y = yc - b*math.copysign(abs(cs)**e, cs)
            out.append(M.v((x, y, z), w(x, z), tag))
        return out
    # ---- joints
    arm = d["arm"]; sh_z = Z(arm[0][1]); el = arm[2]; wr = arm[-1]
    zhip = Z(d["legs"]["rows"][0]) + 0.01; zsole = 0.0
    zk = zhip*0.53; za = Z(d["bot"] - d["shoe"]["h"]) + 0.02; zchin = Z(d["chin"])
    ramp = lambda z, a, b: min(1.0, max(0.0, (z-a)/(b-a)))
    def w_torso(x, z):
        t = ramp(z, zhip, zhip + (sh_z-zhip)*0.35); u = ramp(z, zhip + (sh_z-zhip)*0.35, zhip + (sh_z-zhip)*0.7)
        return {"hips": 1-t, "spine": t*(1-u), "chest": t*u}
    def w_leg(x, z):
        side = "L" if x > 0 else "R"; a = ramp(z, zk-0.05, zk+0.05); h = ramp(z, zhip-0.10, zhip+0.02)
        return {"shin."+side: 1-a, "thigh."+side: a*(1-h), "hips": a*h}
    # ---- torso
    T = d["torso"]; rings = []; cents = []
    for ti, (py, (xl, xr)) in enumerate(zip(T["rows"], T["x"])):
        traced = "depth" in T
        r = None if traced else runs(py, xl, xr); l_, r_ = r if r else (xl, xr)
        sr = T["depth"][ti] if traced else runs(py, *T["side"]); yf, yb = (Ys(sr[1]), Ys(sr[0])) if sr else (-0.1, 0.1)
        a = min(X(r_) - 0, -X(l_)) if True else 0; a = (X(r_) - X(l_))/2
        z = Z(py); yc = (yf+yb)/2; b = (yb-yf)/2
        rings.append(serin(0, a, yc, b, z, 20, w_torso, 0, e=d.get("te", 0.75))); cents.append((0, yc, z))
    paint(M.loft(rings, FRONT[0], cents, caps=(True, True)), side_below=99 if "depth" in T else None)
    # ---- skirt / open coat
    if "skirt" in d:
        K = d["skirt"]; rings = []; cents = []; gap = math.radians(K["gap"])
        ts = [gap + (2*math.pi - 2*gap)*i/20 for i in range(21)]
        for py, (xl, xr) in zip(K["rows"], K["x"]):
            sr = runs(py, *K["side"]); yf, yb = Ys(sr[1]), Ys(sr[0]); z = Z(py); yc = (yf+yb)/2
            def w_sk(x, z, _s=None):
                h = ramp(z, zk, zhip); side = "L" if x > 0 else "R"
                return {"hips": h, "thigh."+side: 1-h}
            rings.append(serin(0, (xr-xl)*s/2 + 0.006, yc, (yb-yf)/2 + 0.006, z, 21, w_sk, 3, ts=ts)); cents.append((0, yc, z))
        paint(M.loft(rings, FRONT[0], cents, closed=False), side_below=99 if name == "Mother" else None)
    # ---- legs
    L = d["legs"]
    for k, (wx0, wx1) in enumerate(L["win"]):
        rings = []; cents = []
        rows = list(L["rows"]); rows += [d["bot"] - (zk + o)/s for o in (-0.04, 0.0, 0.04)]; rows.sort()
        if "trace" in L:
            tr = np.array(L["trace"], float)
            for py in rows:
                o_, i_, bk_, fr_ = (np.interp(py, tr[:, 0], tr[:, c]) for c in (1, 2, 3, 4))
                xl, xr = (o_, i_) if k == 0 else (2*d["fcx"] - i_, 2*d["fcx"] - o_)
                yf, yb = Ys(fr_), Ys(bk_); z = Z(py); cx = X((xl+xr)/2); a = (xr-xl)*s/2; yc = (yf+yb)/2; b = (yb-yf)/2
                rings.append(serin(cx, a, yc, b, z, 14, lambda x, z, cx=cx: w_leg(cx, z), 1, e=0.72)); cents.append((cx, yc, z))
        for py in ([] if "trace" in L else rows):
            r = runs(py, wx0, wx1)
            if py < L["rows"][0] + 40:
                clip = d["x_hip"] if "x_hip" in d else None
                tx = np.interp(py, T["rows"], [a for a, b in T["x"]]), np.interp(py, T["rows"], [b for a, b in T["x"]])
                r = (max(wx0, int(tx[0])), min(wx1, int(tx[1])))
            xl, xr = r
            if name == "Father" and py < 410:      # keep the hands out of the thigh rows
                if k == 0: xl = max(xl, 98); xr = 154 if py < 385 else xr
                else: xr = min(xr, 208); xl = 152 if py < 385 else xl
            sr = runs(py, *L["side"]); yf, yb = Ys(sr[1]), Ys(sr[0]); z = Z(py)
            cx = X((xl+xr)/2); a = (xr-xl)*s/2; yc = (yf+yb)/2; b = (yb-yf)/2
            rings.append(serin(cx, a, yc, b, z, 14, lambda x, z: w_leg(cx, z), 1, e=0.85)); cents.append((cx, yc, z))
        paint(M.loft(rings, FRONT[0], cents, caps=(True, True)), side_below=zhip)
    # ---- arms and hands
    for sx in (-1, 1):
        side = "L" if sx > 0 else "R"; ua, fa, hn = "upper_arm."+side, "forearm."+side, "hand."+side
        pts = [Vector((sx*abs(X(px)), 0.0, Z(py))) for px, py, r in arm]
        rad = [r*s for px, py, r in arm]
        pts.insert(0, Vector((pts[0].x*0.62, 0, pts[0].z + 0.012))); rad.insert(0, rad[0]*0.8)
        ws = [{"chest": 0.5, ua: 0.5}, {ua: 1}, {ua: 1}, {ua: 0.5, fa: 0.5}, {fa: 1}, {fa: 1}]
        rings = []
        for k, (p, r) in enumerate(zip(pts, rad)):
            dr = (pts[min(k+1, len(pts)-1)] - pts[max(k-1, 0)]).normalized()
            a = dr.cross(Vector((0, 1, 0))).normalized(); b = dr.cross(a).normalized()
            rings.append([M.v(p + a*math.cos(6.2832*i/12)*r + b*math.sin(6.2832*i/12)*r, ws[k], 4) for i in range(12)])
        if "sec" in d:
            rings = []; cen = []
            sw = [{"chest": 0.7, ua: 0.3}, {"chest": 0.25, ua: 0.75}, {ua: 1}, {ua: 0.5, fa: 0.5}, {fa: 1}, {fa: 1}, {fa: 1}, {fa: 1}]
            for k, ((ox, oy), (ix, iy), yc) in enumerate(d["sec"]):
                O = Vector((sx*abs(X(ox)), yc, Z(oy))); I = Vector((sx*abs(X(ix)), yc, Z(iy)))
                c = (O+I)/2; u = (O-I)/2; ry = u.length*(1.0 if k else 0.8)
                rr = []
                for i in range(14):
                    cs, sn = math.cos(6.2832*i/14), math.sin(6.2832*i/14)
                    rr.append(M.v(c + u*math.copysign(abs(cs)**0.8, cs) + Vector((0, math.copysign(abs(sn)**0.8, sn)*ry, 0)), sw[k], 4))
                rings.append(rr); cen.append(c)
            paint(M.loft(rings, FRONT[0], cen, caps=(True, True)), side_below=d.get("arm_side", 99))
            pts[-1] = Vector((pts[-1].x, d["hand_y"], pts[-1].z))
        else:
            paint(M.loft(rings, FRONT[0], pts, caps=(True, True)))
        wrist = pts[-1]; tip = Vector((sx*abs(X(d["tip"][0])), d.get("hand_y", 0), Z(d["tip"][1])))
        dr = (tip - wrist).normalized(); across = Vector((0.3*sx, -0.95, 0)); nx = dr.cross(across).normalized()
        ln = (tip - wrist).length; hb = {hn: 1}
        def tube(p, q, r0, r1, n=6, sq=1.0):
            dd = (q-p).normalized(); a = dd.cross(Vector((0, 1, 0))).normalized(); b = dd.cross(a).normalized()
            rr = [[M.v(c + a*math.cos(6.2832*i/n)*r*sq + b*math.sin(6.2832*i/n)*r, hb, 4) for i in range(n)] for c, r in ((p, r0), (q, r1))]
            M.loft(rr, M_hand, [p, q], lambda i, k: (i/n, k*0.8), (True, True))
        w0 = ln*0.22
        tube(wrist - dr*0.02, wrist + dr*ln*0.22, rad[-1]*0.72, w0*0.95, 8, 0.8)
        palm = wrist + dr*ln*0.52
        rg = [[M.v(p + across*u*hw + nx*v*th, hb, 4) for u, v in ((-1,-.6),(-.6,-1),(.6,-1),(1,-.6),(1,.6),(.6,1),(-.6,1),(-1,.6))]
              for p, hw, th in ((wrist + dr*ln*0.18, w0*0.9, w0*0.55), (palm, w0*1.25, w0*0.4))]
        M.loft(rg, M_hand, [wrist + dr*ln*0.18, palm], lambda i, k: (i/8, k*0.8), (True, True))
        for off, fl in ((-0.9, .40), (-0.3, .48), (0.3, .46), (0.9, .35)):
            base = palm + across*off*w0 - dr*0.004
            curl = nx if nx.x*sx < 0 else -nx
            mid = base + (dr + curl*0.18).normalized()*ln*fl*0.58
            tube(base, mid, w0*0.29, w0*0.25)
            tube(mid, mid + (dr + curl*0.65).normalized()*ln*fl*0.46, w0*0.25, w0*0.17)
        tb = wrist + dr*ln*0.25 + across*w0*0.9
        tube(tb, tb + (dr*0.8 + across*0.55).normalized()*ln*0.36, w0*0.40, w0*0.24)
    # ---- shoes
    S_ = d["shoe"]; sx0, sx1 = S_["x"]; cxs = abs(X((sx0+sx1)/2)); hw = (sx1-sx0)*s/2
    y_toe, y_heel = Ys(S_["toe"]), Ys(S_["heel"]); hh = S_["h"]*s
    for sx in (-1, 1):
        side = "L" if sx > 0 else "R"; ft = {"foot."+side: 1}; rings = []; cents = []
        for t, wf, hf in ((0, .60, .80), (.08, .85, 1.0), (.3, .95, 1.05), (.5, .95, .85), (.7, 1.05, .70), (.9, .95, .52), (1.0, .50, .36)):
            y = y_heel + (y_toe - y_heel)*t; h = hh*hf; w = hw*wf
            rings.append([M.v((sx*cxs + px*w, y, pz), ft, 2) for px, pz in ((-.8, 0), (-1, h*.25), (-.95, h*.65), (-.55, h*.97), (.55, h*.97), (.95, h*.65), (1, h*.25), (.8, 0))])
            cents.append((sx*cxs, y, h*0.45))
        fs = M.loft(rings, SIDE[0], cents, caps=(True, True)); M.bm.normal_update()
        for f in fs:
            n = f.normal; side_face = abs(n.x) > 0.4*abs(n.y)
            f.material_index = M.mi(SIDE[0] if side_face else FRONT[0]); box = SIDE[1] if side_face else FRONT[1]
            for l in f.loops:
                p = l.vert.co; px = d["scx"] - p.y/s if side_face else d["fcx"] + p.x/s; py = d["bot"] - max(p.z, 0.008)/s
                l[M.uv].uv = ((px-box[0])/(box[2]-box[0]), 1 - (py-box[1])/(box[3]-box[1]))
    if name in HEAD:
        landmark_head(M, name, d, sh, mask, mat(name.lower()+"_collar", crop(sh, (112, 180, 132, 215), 40, 70)) if name == "Father" else None)
    else:
        # ---- head (silhouettes of the two close-ups) with one baked texture
        hf, hs = d["hf"], d["hs"]; HH = d["H"] - zchin
        kf = HH/(hf["chin"]-hf["top"]); ks = HH/(hs["chin"]-hs["top"])
        mf = fgmask(sh)
        levels = [0.004, .025, .06, .11, .17, .24, .31, .37, .43, .48, .53, .58, .63, .68, .73, .78, .83, .88, .93, .97, 1.0, 1.04]
        zs, A, F, B = [], [], [], []
        for u in levels:
            z = d["H"] - u*HH; uu = min(u, 0.995)
            rf = runs(hf["top"] + uu*(hf["chin"]-hf["top"]), hf["x"][0], hf["x"][1]); rs = runs(hs["top"] + uu*(hs["chin"]-hs["top"]), hs["x"][0], hs["x"][1])
            zs.append(z); A.append(min(hf["cx"]-rf[0], rf[1]-hf["cx"])*kf if rf else 0.02)
            F.append(d["nose_y"] + (hs["nose"]-rs[1])*ks if rs else -0.08); B.append(d["nose_y"] + (hs["nose"]-rs[0])*ks if rs else 0.08)
        A, F, B = map(np.array, (A, F, B)); lv = np.array(levels)
        bmax = B[(lv > .3) & (lv < .65)].max(); B = np.where(lv > .65, np.minimum(B, bmax - (lv-.65)*0.12), B)
        if name == "Daughter": A = np.minimum(A, np.interp(lv, [0, .55, .75, .88, 1.04], [9, 9, .082, .060, .035]))
        else:
            jaw = np.interp(lv, [0, .80, .90, 1.04], [9, 9, A[lv == .83][0]*0.78, A[lv == .83][0]*0.45]); A = np.minimum(A, jaw)
        base = F.copy(); nose_rows = (lv >= .53) & (lv <= .73)
        base[nose_rows] = np.interp(lv[nose_rows], [.48, .78], [F[lv == .48][0], F[lv == .78][0]])
        extra = np.minimum(base - F, 0.04).clip(0)
        base = np.where(nose_rows, F + extra, F)
        N = 24; ts = [-math.pi + 2*math.pi*i/N for i in range(N)]
        def hpt(t, a, f, b, ex):
            yc = (f+b)/2; h = (b-f)/2; sn, cs = math.sin(t), math.cos(t); e = 0.72 if cs > 0 else 0.9
            x = a*math.copysign(abs(sn)**0.85, sn); y = yc - h*math.copysign(abs(cs)**e, cs)
            dg = abs(math.degrees(t)); k = np.interp(dg, [0, 15, 30], [1.0, 0.3, 0.0])
            if dg > 1: k *= 1.0
            return x, y - ex*k
        rings = []; cents = []; hd = {"head": 1}
        for i in range(len(zs)):
            rr = []
            for t in ts:
                x, y = hpt(t, A[i], base[i], B[i], extra[i]); rr.append(M.v((x, y, zs[i]), hd, 0))
            rings.append(rr); cents.append((0, (F[i]+B[i])/2, zs[i]))
        # texture: cylinder unwrap, front / side / back views blended by angle
        TW, TH = 448, 384
        u, v = np.meshgrid((np.arange(TW)+.5)/TW, (np.arange(TH)+.5)/TH)
        t = (u - 0.5)*2*math.pi; z = zs[0] - v*(zs[0] - zs[-1])
        zr = np.array(zs[::-1]); a_ = np.interp(z, zr, A[::-1]); f_ = np.interp(z, zr, base[::-1]); b_ = np.interp(z, zr, B[::-1]); e_ = np.interp(z, zr, extra[::-1])
        sn, cs = np.sin(t), np.cos(t); ex = np.where(cs > 0, .72, .9)
        x = a_*np.sign(sn)*np.abs(sn)**0.85; y = (f_+b_)/2 - (b_-f_)/2*np.sign(cs)*np.abs(cs)**ex - e_*np.interp(np.abs(np.degrees(t)), [0, 15, 30], [1, .3, 0])
        def closeup(box_x, top, chin):
            box = (box_x[0], top-6, box_x[1], chin+40)
            c = crop(sh, box, box[2]-box[0], box[3]-box[1]); return fill(c, erode(mf[box[1]:box[3], box[0]:box[2]], 2)), box
        cf, bf = closeup(hf["x"], hf["top"], hf["chin"]); cs_, bs = closeup(hs["x"], hs["top"], hs["chin"])
        fr = bil(cf, hf["cx"] + x/kf - bf[0] - .5, hf["top"] + (d["H"]-z)/kf - bf[1] - .5)
        sd = bil(cs_, hs["nose"] - (y - d["nose_y"])/ks - bs[0] - .5, hs["top"] + (d["H"]-z)/ks - bs[1] - .5)
        bk_box = (d["bcx"]-45, d["top"]-4, d["bcx"]+45, d["chin"]+10)
        bk = fill(crop(sh, bk_box, 90, bk_box[3]-bk_box[1]), erode(mask[bk_box[1]:bk_box[3], bk_box[0]:bk_box[2]], 1))
        bk = bil(bk, d["bcx"] - x/s - bk_box[0] - .5, d["top"] + (d["H"]-z)/s - bk_box[1] - .5)
        ang = np.abs(np.degrees(t))
        start = np.interp((d['H']-z)/HH, [0, .35, .48, 1.1], [68, 62, 40, 40]); w1 = np.clip((ang-start)/22, 0, 1)[..., None]; w2 = np.clip((ang-128)/22, 0, 1)[..., None]
        tex = (fr*(1-w1) + sd*w1)*(1-w2) + bk*w2; tex[..., 3] = 1
        M_head = mat(pre+"_head", tex.astype(np.float32))
        vv = lambda i: (zs[i]-zs[-1])/(zs[0]-zs[-1])
        M.loft(rings, M_head, cents, lambda i, k: (i/N, vv(k)), (False, False))
        M.f(rings[0], M_head, [(i/N, 1.0) for i in range(N)], cents[1])
        M.f(rings[-1], M_head, [(0.5, 0.0)]*N, (0, 0, zs[-2]))
        # neck
        nz0 = Z(d["torso"]["rows"][0]) - 0.015; nr = {"Father": .048, "Mother": .037, "Son": .034, "Daughter": .037}[name]
        rings = [serin(0, nr*k, 0.005, nr*k, z, 12, lambda x, z: {"neck": 1}, 0, e=1.0) for z, k in ((nz0, 1.12), ((nz0+zchin)/2, 0.98), (zchin+0.03, 0.95))]
        fs = M.loft(rings, M_skin, [(0, 0.005, nz0), (0, 0.005, (nz0+zchin)/2), (0, 0.005, zchin+0.035)], lambda i, k: (i/12, k/2))
    # daughter's long hair
    if name == "Daughter" and name not in HEAD:
        for back in (True, False):
            strips = [(0, [(45,26),(70,34),(95,40),(130,44),(170,42),(200,32),(228,14)])] if back else [(sx*36, [(55,6),(85,10),(110,13),(140,14),(170,11),(198,3)]) for sx in (-1, 1)]
            for off, tab in strips:
                rings = []; cents = []
                for py, hw in tab:
                    z = Z(py); tor = runs(max(py, 125), 1130, 1232)
                    if back: ys = (0.118 if py < 140 else max(Ys(tor[0]), 0.07) + 0.02); th = 0.028
                    else: ys = (-0.095 if py < 140 else min(Ys(tor[1]), -0.06) - 0.012); th = 0.012
                    wfn = {"head": 1} if py < 100 else ({"head": 0.4, "chest": 0.6} if py < 140 else {"chest": 1})
                    rr = serin(off*s, hw*s, ys, th, z, 12, lambda x, z, w=wfn: w, 0, e=0.8)
                    for i, vt in enumerate(rr): vt.co.x += 0.006*math.sin(i*2.3 + py*0.11)
                    rings.append(rr); cents.append((off*s, ys, z))
                fs = M.loft(rings, FRONT[0], cents, caps=(True, True))
                box = (BACK if back else FRONT)[1]; m_ = (BACK if back else FRONT)[0]
                for f in fs:
                    f.material_index = M.mi(m_)
                    for l in f.loops:
                        q = l.vert.co; px = d["bcx"] - q.x/s if back else d["fcx"] + q.x/s; py = d["bot"] - q.z/s
                        l[M.uv].uv = ((px-box[0])/(box[2]-box[0]), 1 - (py-box[1])/(box[3]-box[1]))
    # ---- object + rig
    o = M.build(name, name, (0, 0, 0))
    part = o.data.attributes.new("part", 'INT', 'POINT'); part.data.foreach_set("value", M.tag)
    col = bpy.data.collections[name]
    armd = bpy.data.armatures.new(name+"_Rig"); rig = bpy.data.objects.new(name+"_Rig", armd); col.objects.link(rig)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    def bone(n, h, t, parent=None, con=False):
        b = armd.edit_bones.new(n); b.head = h; b.tail = t
        if parent: b.parent = armd.edit_bones[parent]; b.use_connect = con
    z1 = zhip + (sh_z-zhip)*0.35; z2 = zhip + (sh_z-zhip)*0.7; zn = Z(d["torso"]["rows"][0])
    bone("root", (0, 0, 0), (0, .15, 0)); bone("hips", (0, 0, zhip), (0, 0, z1), "root"); bone("spine", (0, 0, z1), (0, 0, z2), "hips", True)
    bone("chest", (0, 0, z2), (0, 0, zn), "spine", True); bone("neck", (0, 0, zn), (0, 0, zchin+.02), "chest", True); bone("head", (0, 0, zchin+.02), (0, 0, d["H"]), "neck", True)
    for side, sx in (("L", 1), ("R", -1)):
        P = lambda px, py: Vector((sx*abs(X(px)), 0, Z(py)))
        S0, E, W, TP = P(*arm[0][:2]), P(*el[:2]), P(*wr[:2]), P(*d["tip"])
        bone("shoulder."+side, (.02*sx, 0, sh_z), S0, "chest"); bone("upper_arm."+side, S0, E, "shoulder."+side, True)
        bone("forearm."+side, E, W, "upper_arm."+side, True); bone("hand."+side, W, TP, "forearm."+side, True)
        lx = sx*cxs*0.75
        bone("thigh."+side, (lx, 0, zhip), (lx*1.1, -.005, zk), "hips"); bone("shin."+side, (lx*1.1, -.005, zk), (sx*cxs, .02, za), "thigh."+side, True)
        bone("foot."+side, (sx*cxs, .02, za), (sx*cxs, y_toe, .02), "shin."+side, True)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups = {}
    for i, w in enumerate(M.w):
        tot = sum(w.values()) or 1
        for n, val in w.items():
            if val <= 0: continue
            if n not in groups: groups[n] = o.vertex_groups.new(name=n)
            groups[n].add([i], val/tot, 'REPLACE')
    o.parent = rig; mod = o.modifiers.new("Armature", 'ARMATURE'); mod.object = rig
    rig.location = (d["loc"], 0, 0)
    rig["zhip"] = zhip; rig["zknee"] = zk; rig["zankle"] = za
    zz = [v.co.z for v in o.data.vertices]
    look(d["loc"], d["H"]/2, 2.8)
    return {"tris": tris(o), "z": (round(min(zz), 3), round(max(zz), 3))}

result = {n: build(n) for n in WHO}
save()
