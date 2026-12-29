def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('father_trace.py', [('((100,139),(112,175),.040)', '((104,152),(112,178),.040)'),
  ('z=(1.522, 1.556, 1.515), r=(0.080, 0.068, 0.108), gap=34', 'z=(1.510, 1.545, 1.500), r=(0.078, 0.066, 0.102), gap=30')])
edit('heads_lm.py', [('neck=dict(r=0.052, y=0.016', 'neck=dict(r=0.050, y=0.012')])
edit('chars.py', [
  # jacket sides are painted from the side view (no more front/back streaks)
  ('paint(M.loft(rings, FRONT[0], cents, caps=(True, True)))\n    # ---- skirt', 'paint(M.loft(rings, FRONT[0], cents, caps=(True, True)), side_below=99 if "depth" in T else None)\n    # ---- skirt'),
  ('paint(M.loft(rings, FRONT[0], cen, caps=(True, True)))', 'paint(M.loft(rings, FRONT[0], cen, caps=(True, True)), side_below=99)'),
  ('w0 = ln*0.235', 'w0 = ln*0.22'),
])
