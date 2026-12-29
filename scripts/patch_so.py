def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('chars.py', [('def build(name):', 'exec(open(S_DIR + r"\\son_trace.py", encoding="utf-8").read())\ndef build(name):')])
edit('heads_lm.py', [('    levels = [(z0, nk.get("flare", 1.12))', '''    if "trim" in C:                         # ribbed crew neckline
        tr = C["trim"]; mt = M.mi(mat(name.lower()+"_trim", crop(sh, tr["box"], 16, 8)))
        rr_ = [[M.v((r_*math.sin(6.2832*i/16), nk["y"] - r_*0.95*math.cos(6.2832*i/16), tr["z"] + dz - 0.014*max(0, math.cos(6.2832*i/16))), {"chest": 1}, 0) for i in range(16)]
               for r_, dz in ((tr["r"]*1.22, -0.004), (tr["r"]*1.04, 0.012), (tr["r"]*0.82, 0.008))]
        M.loft(rr_, M.mats[mt], [(0, nk["y"], tr["z"] - 0.03)]*3, lambda i, k: (i/16*3, k/2))
    levels = [(z0, nk.get("flare", 1.12))''')])
