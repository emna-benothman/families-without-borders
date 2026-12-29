# usage: blender -b --factory-startup --python headless.py -- Father
import bpy, os, sys, shutil
S = os.path.dirname(os.path.abspath(__file__)); P = r"C:\Users\moonm\Downloads\ccca3"
NAME = sys.argv[sys.argv.index("--") + 1]
OUTDIR = os.path.join(P, "characters"); os.makedirs(OUTDIR, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
g = {"WHO": [NAME], "OUT": os.path.join(OUTDIR, NAME.lower() + ".blend")}
exec(open(os.path.join(S, "chars.py"), encoding="utf-8").read(), g)
print("RESULT", g["result"])
bpy.ops.export_scene.gltf(filepath=os.path.join(P, "models", NAME.lower() + ".glb"), export_format="GLB")
exec(open(os.path.join(S, "cmp_one.py")).read(), {"NAME": NAME, "A": "9062258c-d970-45b7-800e-eb247002ac73.png", "K": "5c353c02-c2fd-4ef8-8e5d-26af2c1618d8.png"})
shutil.copy(os.path.join(S, "cmp_one.png"), os.path.join(P, "previews", NAME.lower() + "_compare.png"))
