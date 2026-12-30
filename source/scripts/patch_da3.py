def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
CARDS = '''    # ---- hair cards: curls cut out of the two close-ups, transparent everywhere else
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
            a = ((0.3*r_ + 0.6*g_ + 0.1*b_) < 0.34) & (r_ - b_ > -0.012) & ~skip(X_, Y_)
            a = a | (np.roll(a, 1, 1) & np.roll(a, -1, 1)) | (np.roll(a, 1, 0) & np.roll(a, -1, 0))
            tex = fill(c, a); tex[..., 3] = a.astype(np.float32)
            m = mat(name.lower()+"_"+tag+"_hair", tex)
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
            neck = (np.abs(X_ - cx_) < 46) & (Y_ > 866)
            return face | neck
        def pos_f(sx, px, py, z, i, j):
            x = (px - cx_)*sc
            u = min(max((1.47 - z)/0.08, 0), 1)
            y = -0.045 + 0.55*max(0, abs(x) - 0.095)
            return (x, (1-u)*y - u*0.128 + 0.006*math.sin(i*1.7 + j*2.3), z)
        card("front", K_["front"], skip_f, pos_f, 14, 14)
        def skip_s(X_, Y_):
            return ((X_ > 1292) & (Y_ > 752)) | ((X_ > 1262) & (Y_ > 862)) | (((X_ - 1253)/22.0)**2 + ((Y_ - 836)/28.0)**2 < 1)
        def pos_s(sx, px, py, z, i, j):
            y = C["nose_y"] + (C["nose_px"] - px)*sc
            w = np.interp(z, hw_z, hw_x) + 0.007
            u = min(max((1.49 - z)/0.09, 0), 1); w = (1-u)*w + u*0.140
            w -= 0.35*max(0, y - 0.05)
            return (sx*(w + 0.007*math.sin(i*2.1 + j*1.3)), y, z)
        card("side", K_["side"], skip_s, pos_s, 11, 14)
'''
edit('heads_lm.py', [('    # ---- neck\n', CARDS + '''    if "stand" in C:                        # stand-up jacket collar with a coloured edge
        st = C["stand"]; tx = crop(sh, st["box"], 32, 32); tx[:5, :, :3] = np.array(st["edge"], np.float32)
        ms = mat(name.lower()+"_stand", tx); g_ = math.radians(st["gap"])
        ts_ = [g_ + (6.2832 - 2*g_)*i/14 for i in range(15)]
        cr_ = [[M.v((r_*math.sin(t_), st["y"] - r_*math.cos(t_), z_ - dz*max(0, math.cos(t_))), {"chest": 1}, 0) for t_ in ts_] for z_, r_, dz in st["rings"]]
        M.loft(cr_, ms, [(0, st["y"], z_) for z_, r_, dz in st["rings"]], lambda i, k: (i/14*3, k/2), closed=False)
    # ---- neck
'''),
 ('    w = np.clip((ang - 46)/24, 0, 1); w = (w*w*(3-2*w))[..., None]\n', '''    w = np.clip((ang - 46)/24, 0, 1)
    if C.get("nose_front"):                 # keep the nose painted from the front so it does not smear
        noz = np.clip(1 - np.abs(fpy - C["fpy"][4])/22, 0, 1); near = np.clip((24 - np.abs(x)/sc)/10, 0, 1)
        w = w*(1 - 0.8*np.clip(noz*2, 0, 1)*near)
    w = (w*w*(3-2*w))[..., None]
'''),
])
# curtain sits inside the cards
edit('heads_lm.py', [('w, yb, yf = (np.interp(z, cu[:, 0], cu[:, j]) for j in (1, 2, 3))', 'w, yb, yf = (np.interp(z, cu[:, 0], cu[:, j]) for j in (1, 2, 3)); w *= C.get("cw", 1.0); yb *= 0.93')])
edit('daughter_trace.py', [
 ('(825,86,96,1383,1144,11),(838,76,94,1386,1146,11)', '(825,81,96,1380,1144,11),(838,71,94,1381,1146,11)'),
 ('(848,65,88,1374,1150,None)', '(848,60,88,1374,1150,None)'),
 ('(860,55,80,1377,1158,None)', '(860,51,80,1377,1158,None)'),
 ('[1366, 1374]', '[1373, 1376]'),
 ('box=(833,205,845,220))', 'box=(840,222,856,240))'),
 ('hairbox=(1190,722,1262,778))', '''hairbox=(1190,722,1262,778), cw=0.76, nose_front=True,
        cards=dict(front=(800,676,1098,975), side=(1112,676,1340,975)),
        stand=dict(box=(840,222,856,240), edge=(0.13,0.27,0.45), gap=38, y=0.004,
                   rings=[(1.388,0.070,0.012),(1.425,0.052,0.016),(1.452,0.058,0.022)]))'''),
])
