import bpy, os
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
A = "9062258c-d970-45b7-800e-eb247002ac73.png"; K = "5c353c02-c2fd-4ef8-8e5d-26af2c1618d8.png"
def shot(n, az, H):
    o = bpy.data.objects[n]; par = o.parent; o.parent = None; loc = o.location.copy()
    for m in o.modifiers: m.show_render = False
    try: return g['shot']([o], az, 0, H, margin=1.01)
    finally:
        o.parent = par; o.location = loc
        for m in o.modifiers: m.show_render = True
spec = {"Father": (A, (22, 45, 285, 640), (335, 45, 448, 640), (130, 672, 376, 960), (424, 672, 682, 960)),
        "Mother": (A, (793, 54, 1012, 640), (1032, 54, 1132, 640), (815, 672, 1052, 960), (1062, 672, 1318, 960)),
        "Son": (K, (25, 76, 265, 652), (325, 76, 438, 652), (60, 664, 356, 960), (435, 664, 668, 960)),
        "Daughter": (K, (805, 22, 1035, 660), (1108, 22, 1255, 660), (800, 672, 1095, 960), (1112, 672, 1395, 960))}
rows = []
for n in WHO:
    sh, f, s, hf, hs = spec[n]
    full = shot(n, 0, 460); side = shot(n, -90, 460); hi_f = shot(n, 0, 1500); hi_s = shot(n, -90, 1500)
    def head(a, W):
        h, w = a.shape[:2]; c = w//2; return a[:int(h*0.2), max(0, c-W//2):c+W//2]
    rows.append([g['ref'](sh, *f, 460), full, g['ref'](sh, *s, 460), side, g['ref'](sh, *hf, 300), head(hi_f, 300), g['ref'](sh, *hs, 300), head(hi_s, 300)])
g['sheet'](rows, os.path.join(S, "cmp_chars.png"))
bpy.context.window.scene = main
result = {"ok": 1}
