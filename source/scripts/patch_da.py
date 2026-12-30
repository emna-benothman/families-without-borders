def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('chars.py', [('def build(name):', 'exec(open(S_DIR + r"\\daughter_trace.py", encoding="utf-8").read())\ndef build(name):'),
                  ('    if name == "Daughter":\n        for back in', '    if name == "Daughter" and name not in HEAD:\n        for back in')])
edit('heads_lm.py', [('    # ---- neck\n', '''    # ---- long hair: a wavy curtain round the back and sides, open at the face
    if "curtain" in C:
        hair = crop(sh, C["hairbox"], 64, 128); mc = mat(name.lower()+"_hair", hair)
        def wt(z):
            h = min(max((z - 1.38)/0.11, 0), 1); return {"head": h, "chest": 1-h} if 0 < h < 1 else ({"head": 1} if h else {"chest": 1})
        N = 14; rr_ = []; cc_ = []
        for k_, (z, w, yb, yf) in enumerate(C["curtain"]):
            ring = []
            for i in range(N+1):
                th = math.radians(90 + 180*i/N); wav = 1 + 0.075*math.sin(i*2.4 + k_*1.9)
                ring.append(M.v((w*math.sin(th)*wav, yf - (yb - yf)*math.cos(th)*wav, z + 0.012*math.sin(i*1.7 + k_)), wt(z), 0))
            rr_.append(ring); cc_.append((0, (yf+yb)/2 - 0.03, z))
        L_ = len(rr_) - 1
        M.loft(rr_, mc, cc_, lambda i, k: (abs((i/N*4) % 2 - 1), 1 - k/L_), closed=False)
        for sx in (-1, 1):                       # locks falling in front of the shoulders
            prev = None
            for k_, (hx_, y_, z, wd) in enumerate([(.082,-.035,1.56,.030),(.092,-.052,1.49,.042),(.078,-.072,1.43,.040),(.098,-.112,1.37,.038),(.082,-.128,1.31,.028),(.090,-.130,1.25,.004)]):
                pair = [M.v((sx*(hx_ - wd/2), y_, z), wt(z), 0), M.v((sx*(hx_ + wd/2), y_ + 0.012, z), wt(z), 0)]; vv_ = 1 - k_/5
                if prev: M.f([prev[0], prev[1], pair[1], pair[0]], mc, [(0, pv), (1, pv), (1, vv_), (0, vv_)])
                prev = pair; pv = vv_
    # ---- neck
''')])
