def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('chars.py', [
 ('ok &= ~(skin & (zz_ > d["arm"][-2][1])[:, None])', 'ok &= ~(skin & ((zz_ > d["arm"][-2][1]) & (zz_ < d["tip"][1] + 8))[:, None])'),
 ('paint(M.loft(rings, FRONT[0], cents, closed=False))', 'paint(M.loft(rings, FRONT[0], cents, closed=False), side_below=99 if name == "Mother" else None)'),
])
edit('heads_lm.py', [
 ('    levels = [(z0, 1.12), ((z0+zchin)/2, 1.0), (zchin + 0.035, 1.0)]', '''    if "shoulder" in C:                     # shoulders and top cap in plain cloth
        sh_ = C["shoulder"]; M.bm.normal_update()
        ci = M.mi(mat(name.lower()+"_shoulder", crop(sh, sh_["box"], 32, 32)))
        for f in body_faces:
            if not f.is_valid: continue
            c_ = f.calc_center_median()
            if c_.z > sh_["z"] and (f.normal.z > 0.75 or abs(c_.x) > sh_["x"] or c_.y > nk["y"]):
                f.material_index = ci
                for l in f.loops: l[M.uv].uv = (0.5 + l.vert.co.x*2.5, 0.5 + (l.vert.co.y + l.vert.co.z - sh_["z"])*2.5)
    levels = [(z0, nk.get("flare", 1.12)), ((z0+zchin)/2, 0.94 if "flare" in nk else 1.0), (zchin + 0.035, 1.0)]'''),
])
edit('mother_trace.py', [
 ('neck=dict(r=0.040, y=0.0, skin=(1190, 915, 1212, 935)),', 'neck=dict(r=0.035, y=0.0, flare=1.45, skin=(1190, 915, 1212, 935)), shoulder=dict(z=1.355, x=0.07, box=(866,190,886,215)),'),
 ('ear=dict(x=82, out=5,', 'ear=dict(x=77, out=3,'),
 ('(72,1212,880,6),(64,1210,905,5),(70,1208,932,1)', '(70,1212,880,5),(66,1210,905,4),(68,1208,928,1)'),
 ('pts=[(73,1228,790,9),(72,1220,825,8),(64,1216,850,7),', 'pts=[(74,1228,790,7),(73,1220,825,6),(67,1216,850,6),'),
 ('        side = [fr - (fr-bk)*f', '        if 760 <= py <= 866: bk -= 10\n        side = [fr - (fr-bk)*f'),
])
