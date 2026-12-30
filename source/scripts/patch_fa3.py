def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
# folded jacket collar: stands a little, then turns down
edit('heads_lm.py', [
 ('collar=dict(z=(1.500, 1.572), r=(0.096, 0.064), gap=30)', 'collar=dict(z=(1.505, 1.541, 1.508), r=(0.074, 0.067, 0.098), gap=34)'),
 ('nk["y"] - r*0.95*math.cos(t), zz - (0.022 if (r == cl["r"][1] and abs(math.cos(t)) > 0.7 and math.cos(t) > 0) else 0)), {"chest": 1}, 0)',
  'nk["y"] - r*0.95*math.cos(t), zz - 0.020*max(0, math.cos(t))), {"chest": 1}, 0)'),
 ('lambda i, k: (i/14*2, k), closed=False)', 'lambda i, k: (i/14*2, k/2), closed=False)'),
])
edit('chars.py', [
 ('across = Vector((0, -1, 0)); nx', 'across = Vector((0.5*sx, -0.87, 0)); nx'),
])
