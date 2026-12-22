"""Prépare les images d'interface générées avec Gemini pour le jeu.

Usage, depuis le dossier Ashgrid :
    python outils/preparer_interface.py

Le logo est dessiné sur fond noir : ce script le détoure d'après la luminosité
(le noir devient transparent, la lueur cyan reste en demi-transparence) et écrit
assets/interface/logo_alpha.png, utilisé par les écrans titre et de fin.
"""
import sys
from pathlib import Path

try:
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit("Il faut Pillow et numpy : pip install pillow numpy")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

racine = Path(__file__).resolve().parent.parent
src = racine / 'assets' / 'interface' / 'logo.png'
if not src.exists():
    sys.exit(f'absent : {src}')
a = np.asarray(Image.open(src).convert('RGB'), dtype=np.float32) / 255
lum = a.max(axis=2)
alpha = np.clip((lum - 0.03) / 0.22, 0, 1)          # noir -> transparent, lettres -> opaques
rgb = np.where(alpha[..., None] > 0.01, np.clip(a / np.maximum(alpha[..., None], 0.01), 0, 1), 0)   # couleurs « dé-prémultipliées »
out = np.dstack([rgb, alpha])
img = Image.fromarray((out * 255).astype(np.uint8), 'RGBA')
bbox = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
if bbox:
    m = 12
    img = img.crop((max(0, bbox[0] - m), max(0, bbox[1] - m), min(img.width, bbox[2] + m), min(img.height, bbox[3] + m)))
img.save(src.with_name('logo_alpha.png'))
print('logo_alpha.png écrit', img.size)
