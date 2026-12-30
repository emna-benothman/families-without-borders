import re
p='heads_lm.py'; t=open(p,encoding='utf-8').read()
def rep(a,b):
    global t; assert t.count(a)==1,a; t=t.replace(a,b)
rep('def landmark_head(M, name, d, sh, mask, COLLAR=None):', 'def landmark_head(M, name, d, sh, mask, COLLAR=None):\n    body_faces = list(M.bm.faces)          # everything built before the head')
rep('        ny, r = nk["y"], nk["r"] + 0.006\n', '''        ny, r = nk["y"], nk["r"] + 0.006
        # jacket shoulders and top cap: plain leather, so no skin is projected onto them
        ci = M.mi(COLLAR)
        for f in body_faces:
            if not f.is_valid: continue
            c_ = f.calc_center_median()
            if c_.z > 1.468 and (f.normal.z > 0.75 or abs(c_.x) > 0.055 or c_.y > ny):
                f.material_index = ci
                for l in f.loops: l[M.uv].uv = (0.5 + l.vert.co.x*2.5, 0.5 + (l.vert.co.y + l.vert.co.z - 1.5)*2.5)
''')
open(p,'w',encoding='utf-8').write(t)
