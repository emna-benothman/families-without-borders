import bpy, os
S = r"C:\Users\moonm\AppData\Local\Temp\claude\s\397200198394\scratchpad"
g = {}; exec(open(os.path.join(S, "render.py")).read(), g)
main = bpy.context.window.scene
R = "869475c1-8e46-44ff-a2af-fcbd9848e30b.png"
ch = bpy.data.objects["Chair"]; tb = bpy.data.objects["Table"]
g['sheet']([[g['ref'](R,870,30,1000,322,520), g['shot']([ch],0,6,520,lens=200), g['ref'](R,1052,28,1182,322,520), g['shot']([ch],-90,4,520,lens=200)],
            [g['ref'](R,1282,28,1480,328,520), g['shot']([ch],-35,14,520,lens=85)]], os.path.join(S, "cmp_chair.png"))
g['sheet']([[g['ref'](R,22,75,310,322,440), g['shot']([tb],0,13,440,lens=85)],
            [g['ref'](R,320,75,560,322,440), g['shot']([tb],45,13,440,lens=85), g['shot']([tb],0,89,440,lens=135)]], os.path.join(S, "cmp_table.png"))
bpy.context.window.scene = main
result = {"ok": 1}
