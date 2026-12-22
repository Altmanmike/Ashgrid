"""Découpe les planches d'icônes générées avec Gemini (grille 3 x 3) en une icône par objet.

Usage, depuis le dossier Ashgrid :
    python outils/decouper_planches.py

Lit   assets/icones/planches/planche_1.png ... planche_5.png
Écrit assets/icones/<objet>.png (256 x 256) et assets/icones/liste.json (lu par le jeu).
Une planche absente est simplement ignorée. L'ordre des objets suit docs/prompt_gemini_icones_interface.md.
"""
import json
import io
import sys
from pathlib import Path

try:
    import numpy as np
    from PIL import Image, ImageFilter
except ImportError:
    sys.exit("Il faut Pillow et numpy : pip install pillow numpy")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

PLANCHES = {
    1: ['pistol', 'ammo', 'heal', 'battery', 'crank_rod', 'crank_grip', 'crank_pin', 'crank_half', 'crank'],
    2: ['fuse_case', 'copper', 'caps', 'crimper', 'tape', 'fuse_wired', 'fuse_loose', 'fuse_crimped', 'fuse'],
    3: ['encoder', 'cell', 'datacable', 'badge', 'encoder_on', 'encoder_wired', 'encoder_badge', 'badge_prog', 'card'],
    4: ['frag_a', 'frag_b', 'frag_c', 'card_ab', 'card_ac', 'card_bc', 'photo_l', 'photo_r', 'photo'],
    5: ['fuse_dead', 'cell9v', 'visitor', 'coax', 'hinge', 'washers', 'screwdriver', 'lockerkey', 'note'],
}
TAILLE = 256
MARGE = 0.04          # rognage de chaque case (bords et traits de grille éventuels)

TOL = 16              # écart de couleur toléré pour le fond (0-255)


def detourer(case):
    """Rend transparent le fond uni relié aux bords de la case ; les parties sombres de l'objet restent."""
    a = np.asarray(case, dtype=np.int16)
    h, w, _ = a.shape
    bord = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    fond = np.median(bord, axis=0)
    proche = np.abs(a - fond).max(axis=2) <= TOL
    vu = np.zeros((h, w), bool)
    pile = [(y, x) for x in range(w) for y in (0, h - 1) if proche[y, x]] + [(y, x) for y in range(h) for x in (0, w - 1) if proche[y, x]]
    for y, x in pile:
        vu[y, x] = True
    while pile:
        y, x = pile.pop()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and not vu[ny, nx] and proche[ny, nx]:
                vu[ny, nx] = True
                pile.append((ny, nx))
    alpha = Image.fromarray(np.where(vu, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))
    out = case.convert('RGBA')
    out.putalpha(alpha)
    return out


racine = Path(__file__).resolve().parent.parent
src = racine / 'assets' / 'icones' / 'planches'
dst = racine / 'assets' / 'icones'
dst.mkdir(parents=True, exist_ok=True)

faites = []
for n, noms in PLANCHES.items():
    f = src / f'planche_{n}.png'
    if not f.exists():
        alt = list(src.glob(f'planche_{n}.*'))
        if not alt:
            print(f'planche {n} : absente, ignorée')
            continue
        f = alt[0]
    img = Image.open(f).convert('RGB')
    w, h = img.size
    cw, ch = w / 3, h / 3
    for i, nom in enumerate(noms):
        x, y = i % 3, i // 3
        box = (int(x * cw + cw * MARGE), int(y * ch + ch * MARGE), int((x + 1) * cw - cw * MARGE), int((y + 1) * ch - ch * MARGE))
        case = img.crop(box)
        # recadrage carré centré, puis taille finale
        s = min(case.size)
        l, t = (case.width - s) // 2, (case.height - s) // 2
        case = case.crop((l, t, l + s, t + s)).resize((TAILLE, TAILLE), Image.LANCZOS)
        case = detourer(case)
        case.save(dst / f'{nom}.png')
        faites.append(nom)
    print(f'planche {n} : {len(noms)} icônes')

(dst / 'liste.json').write_text(json.dumps(sorted(set(faites)), indent=1), encoding='utf-8')
print(f'{len(set(faites))} icônes prêtes dans {dst}')
