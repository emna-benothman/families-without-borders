p='build_grandmother.py'; t=open(p).read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a)); t=t.replace(a,b)
# ---- drape width as measured on the close-up
rep('0.128, -0.118, 0.104', '0.119, -0.116, 0.104')
rep('0.142, -0.122, 0.104', '0.127, -0.119, 0.104')
rep('0.158, -0.121, 0.106', '0.137, -0.119, 0.106')
# ---- extra projection textures
rep('MI = {k: i for i, k in enumerate(TEX)}', '''def fill(a, ok):
    """spread valid reference pixels over background / other-material pixels"""
    a = a.copy(); ok = ok.copy()
    for _ in range(400):
        if ok.all(): break
        acc = np.zeros_like(a[..., :3]); cnt = np.zeros(ok.shape)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            m = np.roll(ok, d, ax); acc += np.roll(a[..., :3], d, ax)*m[..., None]; cnt += m
        new = (~ok) & (cnt > 0)
        a[..., :3][new] = acc[new]/cnt[new][:, None]; ok |= new
    return a
def erode(m, n):
    for _ in range(n): m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m
def is_scarf(a):
    rb = a[..., 0]-a[..., 2]; l = a[..., :3].mean(-1); return (rb > 0.028) & (rb < 0.22) & (l > 0.36)
def is_dress(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; l = a[..., :3].mean(-1)
    purple = (r - g > 0.06) & (b - g > 0.0) & (l < 0.45)
    thread = (r - b > 0.05) & (r - b < 0.24) & (l > 0.34) & (l < 0.66) & (r - g < 0.14)
    return purple | thread
PROJ = {}   # name: (x0, y0, x1, y1) in sheet pixels
def proj_tex(name, box, W, H, test, shrink=2):
    a = crop(*box, W, H); TEX[name] = fill(a, erode(test(a), shrink)); PROJ[name] = box
proj_tex("scarf_front", (1121, 28, 1503, 505), 382, 477, is_scarf)
proj_tex("scarf_side", (1132, 556, 1452, 989), 320, 433, is_scarf)
proj_tex("scarf_back", (822, 85, 982, 295), 160, 210, is_scarf)
proj_tex("dress_front", (34, 225, 462, 912), 319, 512, is_dress, 1)
proj_tex("dress_back", (706, 225, 1096, 912), 291, 512, is_dress, 1)
# one seamless face texture: front close-up in the middle, side close-up toward the ears
def face_bake(W=256, H=320):
    ft = np.array(FACE); z0, z1 = ft[0, 0], ft[-1, 0]
    u, v = np.meshgrid((np.arange(W)+.5)/W, (np.arange(H)+.5)/H)
    tt = u*2.24 - 1.12; z = z1 - v*(z1 - z0)
    hw = np.interp(z, ft[:, 0], ft[:, 1]); by = np.interp(z, ft[:, 0], ft[:, 2]); ns = np.interp(z, ft[:, 0], ft[:, 3])
    nf = np.interp(np.abs(tt), [0, .14, .30, .40], [1.0, .62, .05, 0])
    x = tt*hw; y = by + 0.050*np.abs(tt)**2.3 - ns*nf
    def samp(X, Y):
        X = np.clip(X, 0, w0-1.001); Y = np.clip(Y, 0, h0-1.001); xi = X.astype(int); yi = Y.astype(int)
        fx = (X-xi)[..., None]; fy = (Y-yi)[..., None]
        return S[yi, xi]*(1-fx)*(1-fy) + S[yi, xi+1]*fx*(1-fy) + S[yi+1, xi]*(1-fx)*fy + S[yi+1, xi+1]*fx*fy
    fr = samp(1300 + x/SF - .5, 343 - (z-1.362)/SF - .5); sd = samp(1452 - (y+0.120)/SF2 - .5, 831 - (z-1.362)/SF2 - .5)
    k = np.clip((np.abs(tt) - 0.70)/0.30, 0, 1); k = k*k*(3-2*k)
    out = fr*(1-k)[..., None] + sd*k[..., None]; out[..., 3] = 1
    return out.astype(np.float32)''')
rep('for k, a in TEX.items():\n    m =', 'for k, a in list(TEX.items()):\n    m =')
# face() uses the baked texture: move its creation after the FACE table
rep('t.extension = \'EXTEND\'', 't.extension = \'EXTEND\'\n    if k.startswith(("scarf_", "dress_")): t.extension = \'EXTEND\'')
rep('m.use_backface_culling = k not in ("dress", "cuff", "scarf", "trim")', 'm.use_backface_culling = not k.startswith(("dress", "cuff", "scarf", "trim"))')
a = t.index('#        z     halfwidth  base_y'); b = t.index('COLS = [-1.12'); face_tbl = t[a:b]; t = t[:a] + t[b:]
rep('def face_bake(', face_tbl + 'def face_bake(')
rep('MI = {k: i for i, k in enumerate(TEX)}', 'MI = {k: i for i, k in enumerate(TEX)}') if False else None
rep('    return out.astype(np.float32)', '    return out.astype(np.float32)\nTEX["face"] = face_bake()\nMI = {k: i for i, k in enumerate(TEX)}')
rep('                side = abs(n.x) > 0.66 and abs(sum(v.co.x for v in tri)/3) > 0.040\n                face(list(tri), "face_side" if side else "face_front", [(uv_side if side else uv_front)(v.co) for v in tri], (0, 0.01, sum(v.co.z for v in tri)/3))\n' if False else 'side = abs(n.x) > 0.66 and', 'side = False and')
open(p,'w').write(t)
