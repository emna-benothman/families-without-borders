p='build_grandmother.py'; t=open(p).read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
# ---- cute face: warp + tint the cropped textures
rep('MI = {k: i for i, k in enumerate(TEX)}', '''def bil(a, X, Y):
    h, w = a.shape[:2]; X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001); xi = X.astype(int); yi = Y.astype(int)
    fx = (X-xi)[..., None]; fy = (Y-yi)[..., None]
    return (a[yi, xi]*(1-fx)*(1-fy) + a[yi, xi+1]*fx*(1-fy) + a[yi+1, xi]*(1-fx)*fy + a[yi+1, xi+1]*fx*fy).astype(np.float32)
def cute(a, eyes, corners, cheeks, eye_r, keep):
    h, w = a.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=float), np.arange(h, dtype=float))
    g = lambda cx, cy, rx, ry: np.exp(-(((X-cx)/rx)**2 + ((Y-cy)/ry)**2))
    # soften wrinkles away from eyes, brows and mouth
    b = a[..., :3].copy()
    for ax in (0, 1): b = sum(np.roll(b, i, ax) for i in range(-3, 4))/7
    k = np.full((h, w), 0.55)
    for cx, cy, rx, ry in keep: k *= 1 - np.clip(g(cx, cy, rx, ry)*1.5, 0, 1)
    a = a.copy(); a[..., :3] = a[..., :3]*(1-k[..., None]) + b*k[..., None]
    a[..., :3] = np.clip(a[..., :3]*1.03 + 0.012, 0, 1)
    # rosy cheeks
    for cx, cy in cheeks:
        m = (g(cx, cy, w*0.11, h*0.06)*0.42)[..., None]
        a[..., :3] = a[..., :3]*(1-m) + a[..., :3]*np.array([1.16, 0.80, 0.82])*m
    SX, SY = X.copy(), Y.copy()
    for cx, cy in eyes:                                   # bigger eyes
        d = np.sqrt((X-cx)**2 + (Y-cy)**2)/eye_r; s = 1 - 0.24*np.clip(1-d*d, 0, 1)**2
        SX = np.where(d < 1, cx + (X-cx)*s, SX); SY = np.where(d < 1, cy + (Y-cy)*s, SY)
    for cx, cy in corners:                                # gentle smile
        SY = SY + 6.0*g(cx, cy, w*0.075, h*0.045)
    return bil(a, SX, SY)
TEX["face_front"] = cute(TEX["face_front"], [(76, 127), (182, 127)], [(90, 240), (166, 240)], [(62, 182), (194, 182)], 33,
                         [(76, 122, 30, 26), (182, 122, 30, 26), (128, 241, 44, 18), (128, 190, 26, 20)])
TEX["face_side"] = cute(TEX["face_side"], [(125, 93)], [(132, 188)], [(92, 150)], 22,
                        [(122, 88, 24, 20), (140, 190, 24, 14), (160, 140, 22, 30)])
MI = {k: i for i, k in enumerate(TEX)}''')
rep('def uv_front(p): return ((1300 + p.x/SF', 'def uv_front(p): return ((1300 + p.x/FW/SF')
rep('def uv_front(p)', 'FW = 1.15\ndef uv_front(p)')
# ---- plumper body
rep('ZS = [0.111,', '''DRESS = [(z, hw*(1.10 + 0.13*math.exp(-((z-0.90)/0.28)**2)), yb*(1.08 + 0.08*math.exp(-((z-0.80)/0.25)**2)),
          yf*(1.10 + 0.20*math.exp(-((z-0.90)/0.22)**2))) for z, hw, yb, yf in DRESS]
AX = 0.028   # arms sit further out on the wider body
ZS = [0.111,''')
rep('tube([(x*sx, y, z) for x, y, z in path], radii, 14,', 'tube([((x + AX*min(1, i/2))*sx, y, z) for i, (x, y, z) in enumerate(path)], [r*1.20 for r in radii], 14,')
# ---- round face, fuller cheeks
rep('COLS = [-1.12,', '''FACE = [(z, hw*FW*(1 + 0.07*math.exp(-((z-1.405)/0.028)**2)), by - 0.004*math.exp(-((z-1.40)/0.03)**2), ns*0.85) for z, hw, by, ns in FACE]
COLS = [-1.12,''')
rep('return base + 0.050*min(abs(t), 1.12)**2.3', 'return base + 0.050*min(abs(t), 1.12)**2.7')
rep('    rows = []; lip = []', '    HOOD = [(z, a*1.14, yb*1.05, ye, o*1.14) for z, a, yb, ye, o in HOOD]\n    rows = []; lip = []')
rep('x, y = a*s*r, y*r', 'x, y = a*s*r*1.13, y*r*1.05')
# ---- hands, ankles
rep('wrist = Vector((0.318*sx, 0.012, 0.892))', 'wrist = Vector(((0.318+AX)*sx, 0.012, 0.892))')
rep('[r0, (r0+r1)/2*1.03, r1]', '[r0*1.17, (r0+r1)/2*1.22, r1*1.17]')
rep('p + across*a*hwid + nx*b*th', 'p + across*a*hwid*1.14 + nx*b*th*1.25')
rep('[0.046, 0.033, 0.037]', '[0.055, 0.041, 0.043]')
rep('(cx + px*hw*1.0, y, pz)', '(cx + px*hw*1.08, y, pz)')
# ---- rig follows the arms
rep('(0.22*sx, 0.006, 1.055), "shoulder."', '((0.22+AX)*sx, 0.006, 1.055), "shoulder."')
rep('(0.22*sx, 0.006, 1.055), (0.318*sx, 0.012, 0.892)', '((0.22+AX)*sx, 0.006, 1.055), ((0.318+AX)*sx, 0.012, 0.892)')
rep('(0.318*sx, 0.012, 0.892), (0.365*sx, 0.012, 0.77)', '((0.318+AX)*sx, 0.012, 0.892), ((0.365+AX)*sx, 0.012, 0.77)')
# ---- a bit more fold contrast in the scarf
rep('0.075*np.sin', '0.105*np.sin')
open(p,'w').write(t)
r=open('render.py').read()
r=r.replace("sc.render.engine = 'BLENDER_EEVEE'","""sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.display.render_aa = '16'""")
open('render.py','w').write(r)
