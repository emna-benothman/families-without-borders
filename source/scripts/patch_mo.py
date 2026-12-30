def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('chars.py', [
 ('def build(name):', 'exec(open(S_DIR + r"\\mother_trace.py", encoding="utf-8").read())\ndef build(name):'),
 ('(370, 310, 381, 326), 24, 32) if name == "Father" else', '(370, 310, 381, 326), 24, 32) if name == "Father" else crop(sheet(d["sheet"]), d["handbox"], 24, 32) if "handbox" in d else'),
 ('    if name == "Father":\n        hand = crop(sheet(d["sheet"]), (370, 310, 381, 326), 24, 32)', '    if name == "Father" or "handbox" in d:\n        hand = crop(sheet(d["sheet"]), d.get("handbox", (370, 310, 381, 326)), 24, 32)'),
])
edit('heads_lm.py', [('    # ---- neck\n', '''    # ---- loose curls: crossed strips, so they read from the front and the side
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
    # ---- neck
''')])
