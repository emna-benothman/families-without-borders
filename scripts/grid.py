# blender -b --python grid.py -- out.png sheetkey x0 y0 x1 y1 k [x0 y0 x1 y1 k ...]
import bpy, sys, os
S = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(S, "lib.py"), encoding="utf-8").read())
a_ = sys.argv[sys.argv.index("--")+1:]; out, key = a_[0], a_[1]; n = list(map(int, a_[2:])); tiles = []
for i in range(0, len(n), 5):
    x0, y0, x1, y1, k = n[i:i+5]; a = crop(sheet(key), (x0, y0, x1, y1), (x1-x0)*k, (y1-y0)*k)
    for x in range(x0//10*10+10, x1, 10):
        a[:, (x-x0)*k] = a[:, (x-x0)*k]*0.55 + np.array((1,0,0,1) if x%50==0 else (0,0,1,1))*0.45
    for y in range(y0//10*10+10, y1, 10):
        a[(y-y0)*k] = a[(y-y0)*k]*0.55 + np.array((1,0,0,1) if y%50==0 else (0,0,1,1))*0.45
    tiles.append(a)
H = max(t.shape[0] for t in tiles)
o = np.concatenate([np.concatenate([np.pad(t, ((0, H-t.shape[0]), (0, 8), (0, 0)), constant_values=1) for t in tiles], 1)], 0).astype(np.float32)
im = bpy.data.images.new("g", o.shape[1], o.shape[0], alpha=True); im.pixels = o[::-1].ravel(); im.filepath_raw = os.path.join(S, out); im.file_format = 'PNG'; im.save()
