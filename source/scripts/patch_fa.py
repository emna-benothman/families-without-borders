def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('heads_lm.py', [
 ('[0,14,26,34,36,32,20,0], [600,598,592,580,555,525,505,498]', '[0,20,36,46,48,42,28,0], [600,598,592,580,555,525,508,501]'),
 ('[0,22,40,54,60,54,34,0], [640,636,624,600,560,510,478,470]', '[0,24,45,62,68,60,38,0], [640,636,624,600,560,510,481,473]'),
 ('[646,642,628,600,555,498,466,458]', '[646,642,628,600,555,498,469,461]'),
 ('[676,651,632,590,545,512,488,480]', '[673,653,632,590,545,512,488,480]'),
 ('ear=dict(x=68, out=13', 'ear=dict(x=65, out=8'),
 # neck skin from the side close-up (plain skin, no collar or beard)
 ('box = (C["cx"]-30, C["chin"]+2, C["cx"]+30, C["chin"]+30)', 'box = C["neck"]["skin"]'),
 ('neck=dict(r=0.050, y=0.018),', 'neck=dict(r=0.052, y=0.016, skin=(522, 885, 556, 915)),\n    collar=dict(z=(1.485, 1.548), r=(0.082, 0.062), gap=38),'),
 ('    levels = [(z0, 1.12)', '''    if "collar" in C:                       # stand-up jacket collar, open at the front
        cl = C["collar"]; g = math.radians(cl["gap"]); ts = [g + (6.2832 - 2*g)*i/14 for i in range(15)]
        cr = [[M.v((r*math.sin(t), nk["y"] - r*0.95*math.cos(t), zz - (0.022 if (r == cl["r"][1] and abs(math.cos(t)) > 0.7 and math.cos(t) > 0) else 0)), {"chest": 1}, 0) for t in ts] for zz, r in zip(cl["z"], cl["r"])]
        M.loft(cr, COLLAR, [(0, nk["y"], zz) for zz in cl["z"]], lambda i, k: (i/14*2, k), closed=False)
    levels = [(z0, 1.12)'''),
 ('def landmark_head(M, name, d, sh, mask):', 'def landmark_head(M, name, d, sh, mask, COLLAR=None):'),
])
edit('chars.py', [
 ('landmark_head(M, name, d, sh, mask)', '''landmark_head(M, name, d, sh, mask, mat(name.lower()+"_collar", crop(sh, (112, 180, 132, 215), 40, 70)) if name == "Father" else None)'''),
 ('win=[(95,153),(153,212)]', 'win=[(62,153),(153,246)]'),
 ('c = crop(sh, box, box[2]-box[0], box[3]-box[1]); ok = erode(mask[box[1]:box[3], box[0]:box[2]], 1)',
  '''c = crop(sh, box, box[2]-box[0], box[3]-box[1]); ok = erode(mask[box[1]:box[3], box[0]:box[2]], 1)
        if tag == "side":      # keep the hand from being painted onto hips and thighs
            skin = (c[..., 0] - c[..., 2] > 0.17) & (c[..., 0] > 0.42)
            for r_ in (1, 2, 3): skin = skin | np.roll(skin, r_, 1) | np.roll(skin, -r_, 1)
            zz_ = np.arange(c.shape[0]) + box[1]; ok &= ~(skin & (zz_ > d["arm"][-2][1])[:, None])'''),
 ('side_below=zhip - 0.25', 'side_below=zhip'),
 ('M_hand = mat(pre+"_hand", crop(sh, (hx-3, hy-6, hx+3, hy+4), 16, 16))',
  'M_hand = mat(pre+"_hand", crop(sheet(d["sheet"]), (522, 885, 556, 915), 32, 32) if name == "Father" else crop(sh, (hx-3, hy-6, hx+3, hy+4), 16, 16))'),
])
