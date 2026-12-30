def edit(p, pairs):
    t=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
edit('heads_lm.py', [
 ('collar=dict(z=(1.485, 1.548), r=(0.082, 0.062), gap=38)', 'collar=dict(z=(1.500, 1.572), r=(0.096, 0.064), gap=30)'),
 ('[600,598,592,580,555,525,508,501]', '[600,598,592,580,555,527,512,506]'),
 ('[640,636,624,600,560,510,481,473]', '[640,636,624,600,560,512,486,478]'),
 ('ear=dict(x=65, out=8', 'ear=dict(x=66, out=10'),
])
edit('chars.py', [
 ('xl, xr = r; sr = runs(py, *L["side"])', '''xl, xr = r
            if name == "Father" and py < 410:      # keep the hands out of the thigh rows
                if k == 0: xl = max(xl, 98); xr = 154 if py < 385 else xr
                else: xr = min(xr, 208); xl = 152 if py < 385 else xl
            sr = runs(py, *L["side"])'''),
 ('w0 = ln*0.20', 'w0 = ln*0.235'),
])
