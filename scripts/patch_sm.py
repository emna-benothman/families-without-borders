def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
# smooth shading on skin and head, facets stay on clothes
edit('lib.py', [('        me.polygons.foreach_set("material_index", idx)\n', '''        me.polygons.foreach_set("material_index", idx)
        for p in me.polygons:
            p.use_shade_smooth = me.materials[p.material_index].name.endswith(("_head", "_ear", "_neck"))
''')])
# only the midline follows the nose; cheeks use the profile without it
edit('mother_trace.py', [
 ('        side = [fr - (fr-bk)*f for f in (0, .10, .17, .36, .58, .80, .95, 1)]',
  '''        base = np.interp(py, [804, 878], [1287, 1291]) if 804 < py < 878 else fr
        side = [fr] + [base - (base-bk)*f for f in (.10, .17, .36, .58, .80, .95)] + [bk]'''),
])
