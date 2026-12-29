import bpy, os
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
obj = "869475c1-8e46-44ff-a2af-fcbd9848e30b.png"; dr = "Planche de rendu d’un drone circulaire futuriste.png"
D = bpy.data.objects
def group(names, az, el, H):
    import mathutils
    objs = [D[n] for n in names]; return g['shot'](objs, az, el, H)
g['sheet']([[g['ref'](dr, 40, 95, 720, 275, 150), group(["HologramProjector"], 0, 6, 150), g['ref'](dr, 105, 360, 645, 885, 300), group(["HologramProjector"], 0, 89, 300)],
            [g['ref'](obj, 855, 370, 1025, 585, 300), group(["Teapot", "Glass_1", "Glass_2", "Glass_3"], 0, 14, 300),
             g['ref'](obj, 70, 615, 245, 960, 300), group(["Suitcase"], 0, 6, 300), g['ref'](obj, 375, 615, 500, 960, 300), group(["Suitcase"], -90, 6, 300)]],
           os.path.join(S, "cmp_props.png"))
bpy.context.window.scene = main
result = {"ok": 1}
