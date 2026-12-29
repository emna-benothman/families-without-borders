p='chars.py'; t=open(p,encoding='utf-8').read()
def rep(a,b):
    global t; assert t.count(a)==1,a; t=t.replace(a,b)
rep('def build(name):', 'exec(open(S_DIR + r"\\father_trace.py", encoding="utf-8").read())\ndef build(name):')
# torso
rep('''    for py, (xl, xr) in zip(T["rows"], T["x"]):
        r = runs(py, xl, xr); l_, r_ = r if r else (xl, xr)
        sr = runs(py, *T["side"]); ''', '''    for ti, (py, (xl, xr)) in enumerate(zip(T["rows"], T["x"])):
        traced = "depth" in T
        r = None if traced else runs(py, xl, xr); l_, r_ = r if r else (xl, xr)
        sr = T["depth"][ti] if traced else runs(py, *T["side"]); ''')
rep('rings.append(serin(0, a, yc, b, z, 20, w_torso, 0))', 'rings.append(serin(0, a, yc, b, z, 20, w_torso, 0, e=d.get("te", 0.75)))')
# legs
rep('        rows = list(L["rows"]); rows += [d["bot"] - (zk + o)/s for o in (-0.04, 0.0, 0.04)]; rows.sort()\n        for py in rows:\n',
'''        rows = list(L["rows"]); rows += [d["bot"] - (zk + o)/s for o in (-0.04, 0.0, 0.04)]; rows.sort()
        if "trace" in L:
            tr = np.array(L["trace"], float)
            for py in rows:
                o_, i_, bk_, fr_ = (np.interp(py, tr[:, 0], tr[:, c]) for c in (1, 2, 3, 4))
                xl, xr = (o_, i_) if k == 0 else (2*d["fcx"] - i_, 2*d["fcx"] - o_)
                yf, yb = Ys(fr_), Ys(bk_); z = Z(py); cx = X((xl+xr)/2); a = (xr-xl)*s/2; yc = (yf+yb)/2; b = (yb-yf)/2
                rings.append(serin(cx, a, yc, b, z, 14, lambda x, z, cx=cx: w_leg(cx, z), 1, e=0.72)); cents.append((cx, yc, z))
        for py in ([] if "trace" in L else rows):
''')
# arms
rep('        paint(M.loft(rings, FRONT[0], pts, caps=(True, True)))\n        wrist = pts[-1]', '''        if "sec" in d:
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
            paint(M.loft(rings, FRONT[0], cen, caps=(True, True)))
            pts[-1] = Vector((pts[-1].x, d["hand_y"], pts[-1].z))
        else:
            paint(M.loft(rings, FRONT[0], pts, caps=(True, True)))
        wrist = pts[-1]''')
rep('tip = Vector((sx*abs(X(d["tip"][0])), 0, Z(d["tip"][1])))', 'tip = Vector((sx*abs(X(d["tip"][0])), d.get("hand_y", 0), Z(d["tip"][1])))')
rep('across = Vector((0.5*sx, -0.87, 0)); nx', 'across = Vector((0.3*sx, -0.95, 0)); nx')
rep('(522, 885, 556, 915), 32, 32) if name == "Father"', '(370, 310, 381, 326), 24, 32) if name == "Father"')
open(p,'w',encoding='utf-8').write(t)
