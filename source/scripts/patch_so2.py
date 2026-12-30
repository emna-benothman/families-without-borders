def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
# ears: faces that look forward take the front close-up
edit('heads_lm.py', [('        M.f([q[0] for q in rs[-1]], mear, [q[1] for q in rs[-1]], c)\n', '''        M.f([q[0] for q in rs[-1]], mear, [q[1] for q in rs[-1]], c)
        if E.get("front"):
            if sx == -1: mearf = mat(name.lower()+"_earfront_ear", view(fb))
            M.bm.normal_update(); vs_ = {q[0] for r_ in rs for q in r_}
            for f in {f for v_ in vs_ for f in v_.link_faces}:
                if -f.normal.y > 0.6*abs(f.normal.x):
                    f.material_index = M.mi(mearf)
                    for l in f.loops:
                        p_ = l.vert.co; l[M.uv].uv = ((C["cx"] + p_.x/sc - fb[0])/(fb[2]-fb[0]), 1 - (C["top"] + (d["H"]-p_.z)/sc - fb[1])/(fb[3]-fb[1]))
''')])
edit('chars.py', [
 ('(zz_ > d["arm"][-2][1]) & (zz_ < d["tip"][1] + 8)', '(zz_ > d.get("skin_from", d["arm"][-2][1])) & (zz_ < d["tip"][1] + 8)'),
 ('paint(M.loft(rings, FRONT[0], cen, caps=(True, True)), side_below=99)', 'paint(M.loft(rings, FRONT[0], cen, caps=(True, True)), side_below=d.get("arm_side", 99))'),
])
edit('son_trace.py', [
 ('ear=dict(x=80, out=13,', 'ear=dict(x=76, out=17, front=True,'),
 ('box=(98,300,116,322)),', 'box=(100,228,118,250)),'),
 ('trim=dict(z=1.103, r=0.052,', 'trim=dict(z=1.111, r=0.054,'),
 ('        side = [fr]', '        if py < 760: dx = [v*(1.08 if (i+len(rows)) % 2 else 0.99) if i >= 3 else v for i, v in enumerate(dx)]\n        side = [fr]'),
 ('  handbox=(362,380,374,396),', '  skin_from=268, arm_side=None, handbox=(362,380,374,396),'),
])
