import bpy, os
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
src = open(os.path.join(S, "cmp_chars.py")).read()
exec(src[src.index("spec = {"):src.index("rows = []")])
def shot(n, az, H, el=0):
    o = bpy.data.objects[n]; par = o.parent; o.parent = None; loc = o.location.copy()
    for m in o.modifiers: m.show_render = False
    try: return g['shot']([o], az, el, H, margin=1.01)
    finally:
        o.parent = par; o.location = loc
        for m in o.modifiers: m.show_render = True
def head(a, W):
    h, w = a.shape[:2]; c = w//2; return a[:int(h*0.19), max(0, c-W//2):c+W//2]
n = NAME; sh, f, s, hf, hs = spec[n]
hi = lambda az: head(shot(n, az, 2200), 420)
g['sheet']([[g['ref'](sh, *hf, 420), hi(0), g['ref'](sh, *hs, 420), hi(-90), hi(-40)],
            [g['ref'](sh, *f, 620), shot(n, 0, 620), g['ref'](sh, *s, 620), shot(n, -90, 620), shot(n, -35, 620)]], os.path.join(S, "cmp_one.png"))
bpy.context.window.scene = main
