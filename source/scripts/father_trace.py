# Father's outline traced on the adults sheet (pixels). torso: (row, left edge, side back, side front)
_t = [(128,127,356,402),(135,121,354,402),(145,108,350,404),(160,97,338.5,411),(180,96,337.5,417),(200,95,338,420),(237,94,340,426),(270,93,342,432),(295,92,347,435),(306,92,349,436)]
# legs: (row, outer, inner, side back, side front), image-left leg
_l = [(305,93,154,352,428.5),(322,92,154,352,425),(345,89,154,354,421),(362,87,152,354,419),(382,86,149,355,417),(410,84,142,355,415),(435,83,138,354,414),
      (460,82,135,353.5,412),(485,80,132,352,410),(510,78,129,351,408.5),(550,75,122,349,404),(575,71,117,348,402),(606,68,112,347.5,401)]
SPEC["Father"].update(
  torso=dict(rows=[r[0] for r in _t], x=[(r[1], 306-r[1]) for r in _t], depth=[(r[2], r[3]) for r in _t], side=(330,450)),
  legs=dict(rows=[r[0] for r in _l], win=[(60,154),(152,246)], side=(330,450), trace=_l), te=0.6,
  # sleeve cross-sections: (outer edge, inner edge, depth position)
  sec=[((104,152),(112,178),.040),((79,160),(105,181),.040),((66,190),(101,210),.042),((54,222),(93,240),.045),((43,255),(82,266),.048),((32,282),(71,291),.052),((25,297),(64,300),.052),((27,304),(57,311),.048)],
  arm=[(92,170,17),(84,200,17),(73.5,231,18),(57,276,16),(42,307,12)], tip=(36,356), hand_y=.035,
  shoe=dict(toe=446, heel=348.5, h=36, x=(57,110)))
HEAD["Father"]["collar"] = True

# ---- snap the hand-traced points onto the sheet's own outline
_M = fgmask(sheet("adults"))
def _snap(x, y, dx, dy, reach=9):
    """walk along (dx,dy) and return the figure's edge nearest to (x,y)"""
    n = (dx*dx + dy*dy)**0.5; dx, dy = dx/n, dy/n; best = None
    for i in range(-reach*2, reach*2+1):
        t = i*0.5
        a = _M[int(round(y + dy*(t-0.5))), int(round(x + dx*(t-0.5)))]; b = _M[int(round(y + dy*(t+0.5))), int(round(x + dx*(t+0.5)))]
        if a and not b and (best is None or abs(t) < abs(best)): best = t
    return (x, y) if best is None else (x + dx*best, y + dy*best)
_F = SPEC["Father"]; _T = _F["torso"]; _L = _F["legs"]
for i, py in enumerate(_T["rows"]):
    xl = _snap(_T["x"][i][0], py, -1, 0, 7)[0]; _T["x"][i] = (xl, 306 - xl)
    bk, fr = _T["depth"][i]
    if py >= 145: _T["depth"][i] = (_snap(bk, py, -1, 0)[0], _snap(fr, py, 1, 0)[0])
_L["trace"] = [(py, _snap(o, py, -1, 0)[0], _snap(i, py, 1, 0)[0] if i < 150 else i,
                _snap(bk, py, -1, 0)[0] if py > 330 else bk, _snap(fr, py, 1, 0)[0] if py > 365 else fr) for py, o, i, bk, fr in _L["trace"]]
_sec = []
for k, (O, I, yc) in enumerate(_F["sec"]):
    if 0 < k < 7:
        ux, uy = O[0]-I[0], O[1]-I[1]; O = _snap(O[0], O[1], ux, uy); I = _snap(I[0], I[1], -ux, -uy, 5)
    _sec.append((O, I, yc))
_F["sec"] = _sec
# head: a touch wider (hair, ears) and fuller at the nape
HEAD["Father"]["rows"] = [(py, [v*1.07 for v in dx], [v - (7 if j >= 5 and 800 <= py <= 870 else 0) for j, v in enumerate(sp)]) for py, dx, sp in HEAD["Father"]["rows"]]
HEAD["Father"]["ear"]["x"] = 71
