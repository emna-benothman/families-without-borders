import bpy, os, numpy as np
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
exec(open(S + r"\lib.py", encoding="utf-8").read())
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
def overlay(name, az, sheetkey, top, bot, cx, x0, x1):
    o = bpy.data.objects[name]; par = o.parent; o.parent = None; loc = o.location.copy()
    for m in o.modifiers: m.show_render = False
    pts = np.array([v.co for v in o.data.vertices]); H = bot - top; k = 2
    r = g['shot']([o], az, 0, int(round(H*k*1.01)), margin=1.01)
    o.parent = par; o.location = loc
    for m in o.modifiers: m.show_render = True
    mm = np.abs(r[..., :3] - 0.66).max(-1) > 0.03
    # horizontal position of the render centre in sheet pixels
    hz = pts[:, 0] if az == 0 else -pts[:, 1]
    mid = (hz.min() + hz.max())/2; s = (pts[:, 2].max() - pts[:, 2].min())/H
    W = (x1 - x0)*k; Hp = H*k
    X = (np.arange(W)/k + x0 - (cx + mid/s))*k + r.shape[1]/2; Y = np.arange(Hp) + (r.shape[0] - Hp)/2
    ok = (X >= 0) & (X < r.shape[1]); model = np.zeros((Hp, W), bool)
    model[:, ok] = mm[np.ix_(Y.astype(int), X[ok].astype(int))]
    ref = crop(sheet(sheetkey), (x0, top, x1, bot), W, Hp); rm = fgmask(sheet(sheetkey))[top:bot, x0:x1].repeat(k, 0).repeat(k, 1)
    out = ref.copy(); out[..., :3] = ref[..., :3]*0.5 + 0.33
    out[rm & ~model] = (0.9, 0.1, 0.1, 1); out[model & ~rm] = (0.1, 0.8, 0.2, 1)
    return out, float((rm & model).sum()/max((rm | model).sum(), 1))
def run(name, views, outfile):
    imgs = []; res = []
    for v in views:
        a, i = overlay(name, *v); imgs.append(a); res.append(round(i, 3))
    g['sheet']([imgs], os.path.join(S, outfile)); bpy.context.window.scene = main
    return res
