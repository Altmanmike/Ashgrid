import sys, numpy as np
from PIL import Image
# Découpe les planches d'interface (assets/interface) en pièces détourées dans assets/interface/hud.
# Fond noir : alpha tiré de la luminosité ; fond blanc (sang) : blanc retiré.
# usage : python outils/preparer_hud.py [dossier_source] [dossier_sortie]
src = sys.argv[1] if len(sys.argv) > 1 else 'assets/interface'
out = sys.argv[2] if len(sys.argv) > 2 else 'assets/interface/hud'
def load(n): return np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')).astype(np.float32)/255
def keyblack(a, gain=1.0, floor=0.03):
    m = a.max(axis=2)
    al = np.clip((m-floor)/(1-floor)*gain, 0, 1)
    rgb = np.where(al[...,None]>1e-3, np.clip(a/np.maximum(al[...,None],1e-3),0,1), 0)
    return rgb, al
def save(rgb, al, name, pad=6):
    ys, xs = np.where(al > 0.02)
    y0,y1,x0,x1 = max(ys.min()-pad,0), min(ys.max()+pad,al.shape[0]-1), max(xs.min()-pad,0), min(xs.max()+pad,al.shape[1]-1)
    im = np.dstack([rgb, al])[y0:y1+1, x0:x1+1]
    Image.fromarray((im*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.png', optimize=True)
    print(name, x1-x0+1, y1-y0+1)
def cells(a, n, m=10):
    h, w = a.shape[0]//n, a.shape[1]//n
    for r in range(n):
        for c in range(n):
            yield a[r*h+m:(r+1)*h-m, c*w+m:(c+1)*w-m]   # marge : retire les lignes de grille
hud = load('hud_kit')
names = ['mire','touche','munitions','ecg','lampe','terminal','malle','coffre','objectif']
for nm, c in zip(names, cells(hud, 3)):
    rgb, al = keyblack(c, 1.0, 0.05); save(rgb, al, nm)
ui = load('ui_kit')
for nm, c, g in zip(['bouton'], list(cells(ui, 2))[3:], [3]):
    rgb, al = keyblack(c, g, 0.05); save(rgb, al, nm, pad=2 if g == 3 else 14)
boss = load('barre_boss')
rgb, al = keyblack(boss, 2.5, 0.04); save(rgb, al, 'barre_boss', pad=2)
s = load('sang')
a = np.clip(1 - s.min(axis=2), 0, 1); a = np.clip((a-0.04)/0.96, 0, 1)
rgb = np.clip((s - (1-a[...,None]))/np.maximum(a[...,None],1e-3), 0, 1)
Image.fromarray((np.dstack([rgb, a])*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/sang.png', optimize=True)
print('sang ok')
# cases : même cadrage pour les trois états, réduites à 192 px
cs = list(cells(ui, 2))[:3]
keyed = [keyblack(c, g, 0.05) for c, g in zip(cs, [3, 1, 1])]
ys, xs = np.where(np.maximum.reduce([k[1] for k in keyed]) > 0.02)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
side = max(y1-y0, x1-x0) + 1
for nm, (rgb, al) in zip(['case','case_sel','case_comb'], keyed):
    im = np.dstack([rgb, al])[y0:y0+side, x0:x0+side]
    Image.fromarray((im*255+.5).astype(np.uint8), 'RGBA').resize((192, 192), Image.LANCZOS).save(f'{out}/{nm}.png', optimize=True)
print('cases', side)
