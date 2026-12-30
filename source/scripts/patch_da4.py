def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('daughter_trace.py', [
 ('        rows.append((py, dx, side))\n', '        if nose: side[1] = fr - 15; dx[1] = 15\n        rows.append((py, dx, side))\n'),
 ('nose_front=True', 'nose_front=False'),
 ('rings=[(1.388,0.070,0.012),(1.425,0.052,0.016),(1.452,0.058,0.022)]', 'rings=[(1.385,0.088,0.012),(1.428,0.062,0.020),(1.450,0.078,0.036)]'),
 ('gap=38, y=0.004', 'gap=52, y=0.008'),
])
edit('heads_lm.py', [
 ("< 0.34) & (r_ - b_ > -0.012) & ~skip(X_, Y_)", "< 0.30) & (r_ - b_ > -0.004) & ~skip(X_, Y_) & (Y_ < box[3] - 6 - 26*np.abs(np.sin(X_/11.0)))"),
 ("            neck = (np.abs(X_ - cx_) < 46) & (Y_ > 866)", "            neck = ((np.abs(X_ - cx_) < 46) & (Y_ > 866)) | ((np.abs(X_ - cx_) < 100) & (Y_ > 922))"),
 ("return ((X_ > 1292) & (Y_ > 752)) | ((X_ > 1262) & (Y_ > 862)) |", "return ((X_ > 1272) & (Y_ > 752)) | ((X_ > 1215) & (Y_ > 905)) |"),
])
t=open('lit.py',encoding='utf-8').read().replace("c.location = Vector((X0, 0, zc)) + d*3", "c.location = Vector((X0, -0.02 if abs(az) > 60 else 0, zc)) + d*3").replace("cam.ortho_scale = scale", "cam.ortho_scale = scale; W = W if abs(az) < 60 else 520; sc.render.resolution_x = W"); open('lit.py','w',encoding='utf-8').write(t)
