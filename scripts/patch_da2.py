p='heads_lm.py'; t=open(p,encoding='utf-8').read()
a=t.index('    # ---- long hair'); b=t.index('    # ---- neck\n', a)
t=t[:a]+'''    # ---- long hair: a wavy curtain round the back and sides, open at the face
    if "curtain" in C:
        hair = crop(sh, C["hairbox"], 96, 96); hair[..., :3] = np.clip(hair[..., :3]*1.12, 0, 1)
        mc = mat(name.lower()+"_hair", hair)
        def wt(z):
            h = min(max((z - 1.38)/0.11, 0), 1); return {"head": h, "chest": 1-h} if 0 < h < 1 else ({"head": 1} if h else {"chest": 1})
        cu = np.array(C["curtain"], float)[::-1]          # by ascending height
        zs_ = np.linspace(cu[-1, 0], cu[0, 0], 13)
        N = 18; rr_ = []; cc_ = []
        for k_, z in enumerate(zs_):
            w, yb, yf = (np.interp(z, cu[:, 0], cu[:, j]) for j in (1, 2, 3))
            amp = 0.055*min(k_/3, 1); ring = []
            for i in range(N+1):
                th = math.radians(90 + 180*i/N); wav = 1 + amp*math.sin(k_*1.9 + i*0.9) + 0.4*amp*math.sin(i*2.6)
                edge = 0.018*math.sin(k_*1.9) if i in (0, N) else 0
                ring.append(M.v((w*math.sin(th)*wav, yf + edge - (yb - yf)*math.cos(th)*wav, z - (0.022*abs(math.sin(i*1.9)) if k_ == 12 else 0)), wt(z), 0))
            rr_.append(ring); cc_.append((0, (yf+yb)/2 - 0.03, z))
        M.loft(rr_, mc, cc_, lambda i, k: (abs((i/N*5) % 2 - 1), abs((k/12*2.5) % 2 - 1)), closed=False)
        for sx in (-1, 1):                       # thin locks resting in front of the shoulders
            for x0_, ph in ((.074, 0.0), (.098, 2.1)):
                prev = None
                for k_ in range(8):
                    u_ = k_/7; z = 1.485 - 0.235*u_
                    y_ = np.interp(z, [1.25, 1.33, 1.40, 1.485], [-.128, -.124, -.092, -.040])
                    hx_ = x0_ + 0.011*math.sin(u_*9 + ph); wd = 0.020*(1 - u_**2) + 0.003
                    pair = [M.v((sx*(hx_ - wd/2), y_, z), wt(z), 0), M.v((sx*(hx_ + wd/2), y_ + 0.008, z), wt(z), 0)]
                    if prev: M.f([prev[0], prev[1], pair[1], pair[0]], mc, [(0, pv), (.3, pv), (.3, u_), (0, u_)])
                    prev = pair; pv = u_
'''+t[b:]
open(p,'w',encoding='utf-8').write(t)
def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('lib.py', [('("_head", "_ear", "_neck")', '("_head", "_ear", "_neck", "_hair")')])
edit('daughter_trace.py', [
 ('curtain = [(1.615,.098,.088,.012),(1.545,.112,.112,.004),(1.475,.128,.128,-.018),(1.405,.165,.142,-.045),(1.335,.152,.140,.010),(1.265,.105,.128,.075),(1.215,.045,.118,.095)]',
  'curtain = [(1.605,.094,.086,.022),(1.545,.112,.112,.022),(1.475,.130,.130,.012),(1.405,.162,.142,.006),(1.335,.150,.140,.030),(1.265,.112,.130,.078),(1.215,.070,.118,.090)]'),
 ("trim=dict(z=1.412, r=0.056, box=(871,150,877,170)), ", ""),
 ('hairbox=(822,875,862,945)', 'hairbox=(1150,722,1232,800)'),
 ('(742,80,80,1396,1160,None)', '(742,80,80,1390,1160,None)'),
 ('(848,65,88,1374,1150,None)', '(848,65,88,1374,1150,None)'),
 ('(825,86,96,1385,1144,13),(838,76,94,1390,1146,13)', '(825,86,96,1383,1144,11),(838,76,94,1386,1146,11)'),
 ('(274,874,1163,1214),(282,878,1166,1215)', '(274,869,1163,1214),(282,877,1166,1215)'),
 ('(262,864,1149,1218)', '(262,867,1149,1218)'),
])
