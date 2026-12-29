import bpy, os
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
R = "816aa4d4-4470-405a-9192-b9640cf28379.png"
o = bpy.data.objects["Grandmother"]
def shot(az, el, H, **kw):
    mods = [m.show_render for m in o.modifiers]
    for m in o.modifiers: m.show_render = False
    par = o.parent; o.parent = None; loc = o.location.copy()
    try: return g['shot']([o], az, el, H, margin=1.02, **kw)
    finally:
        o.parent = par; o.location = loc
        for m, v in zip(o.modifiers, mods): m.show_render = v
g['sheet']([[g['ref'](R, 30, 80, 470, 978, 900), shot(0, 0, 900), g['ref'](R, 488, 80, 675, 978, 900), shot(-90, 0, 900),
             g['ref'](R, 705, 80, 1095, 978, 900), shot(180, 0, 900)]], os.path.join(S, "cmp_gm.png"))
# head close-ups
import numpy as np
f = shot(0, 0, 3200); s = shot(-90, 0, 3200)
def head(a):
    h, w = a.shape[:2]; part = a[:int(h*0.24)]
    return part
def mid(a, W):
    h, w = a.shape[:2]; c = w//2; return a[:, max(0, c-W//2):c+W//2]
g['sheet']([[g['ref'](R, 1121, 28, 1503, 537, 760), mid(head(f), 600), g['ref'](R, 1132, 556, 1452, 989, 760), head(s)]], os.path.join(S, "cmp_gm_head.png"))
bpy.context.window.scene = main
result = {"ok": 1}
