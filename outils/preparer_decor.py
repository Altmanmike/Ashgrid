import sys
from PIL import Image
# Recadre les images de décor (assets/decor) en textures pour le jeu (assets/decor/tex).
# usage : python outils/preparer_decor.py [dossier_source] [dossier_sortie]
src = sys.argv[1] if len(sys.argv) > 1 else 'assets/decor'
out = sys.argv[2] if len(sys.argv) > 2 else 'assets/decor/tex'
C = {
 'affiche_corvane': ('affiche_corvane', (118, 75, 752, 1028)),
 'avis_disparition': ('avis_disparition', (168, 205, 700, 1010)),
 'danger_ht': ('danger_ht', (28, 50, 1124, 816)),
 'relais_a': ('relais_kit', (52, 250, 443, 504)),
 'relais_b': ('relais_kit', (476, 250, 867, 504)),
 'relais_c': ('relais_kit', (901, 250, 1292, 504)),
 'menu_diner': ('menu_diner', (20, 15, 844, 1137)),
 'corvane_logo': ('corvane_logo', (170, 130, 854, 814)),
}
for k, (f, box) in C.items():
    im = Image.open(f'{src}/{f}.png').convert('RGB')
    if box: im = im.crop(box)
    im.save(f'{out}/{k}.jpg', quality=88);
