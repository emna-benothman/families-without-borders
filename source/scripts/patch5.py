p='build_grandmother.py'; t=open(p).read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
rep('mirror(crop(531, 409, 592, 455, 61, 46))[:92, :]', 'crop(531, 410, 592, 456, 122, 92)')
rep('if mi == "cuff": return (i/n*4, (i+1)/n*4, 0.99, 0.01)', 'if mi == "cuff": return (i/n*2, (i+1)/n*2, 0.99, 0.01)')
rep('mirror(crop(1272, 104, 1328, 132, 56, 28))', 'mirror(crop(566, 478, 590, 504, 24, 26))')
rep('proj_tex("dress_back"', '''proj_tex("shoe_side", (531, 917, 655, 972), 124, 55, lambda a: (a[..., 0]-a[..., 2] > 0.04), 1)
proj_tex("shoe_front", (139, 917, 206, 972), 67, 55, lambda a: (a[..., 0]-a[..., 2] > 0.04), 1)
proj_tex("dress_back"''')
rep('for sx in (-1, 1): build_hand(sx); build_foot(sx)', '''for sx in (-1, 1):
        build_hand(sx); _b = set(bm.faces); build_foot(sx)
        SHOE_F |= {f for f in set(bm.faces) - _b if f.material_index in (MI["shoe"], MI["sole"])}''')
rep('if STAGE >= 3:\n', 'SHOE_F = set()\nif STAGE >= 3:\n')
rep('    if f in SLEEVE_F: project(f, "dress_front" if n.y <= 0 else "dress_back")\n    elif f in DRESS_F:\n',
    '''    c = f.calc_center_median()
    if f in SHOE_F:
        side = abs(n.x) > 0.6*abs(n.y) and abs(n.z) < 0.85 or n.z >= 0.85
        x0, y0, x1, y1 = PROJ["shoe_side" if side else "shoe_front"]
        f.material_index = MI["shoe_side" if side else "shoe_front"]
        for l in f.loops:
            q = l.vert.co
            px = 573 - q.y/S_body if side else 172.5 + (abs(q.x) - 0.128)/S_body*(1 if q.x > 0 else -1)
            l[UV].uv = puv("shoe_side" if side else "shoe_front", px, 970 - q.z/S_body)
    elif f in SLEEVE_F:
        if f.material_index != MI["cuff"]: project(f, "dress_front" if n.y <= 0 else "dress_back")
    elif f in DRESS_F and not (f.material_index == MI["trim"] and c.z < 0.98):
''')
# fuller neck wrap, calmer hem
rep('ell(1.352, 0.082, -0.090, 0.094', 'ell(1.352, 0.090, -0.092, 0.097')
rep('ell(1.334, 0.081, -0.086, 0.091', 'ell(1.334, 0.093, -0.092, 0.095')
rep('0.01, 7))', '0.0, 7))')
open(p,'w').write(t)
