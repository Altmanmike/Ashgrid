# Journal des passes d'amélioration — ASHGRID

Chaque passe : diagnostic priorisé (Critique / Majeur / Mineur), changements appliqués, ce qui reste à faire.
Les sources d'assets sont dans `docs/SOURCING_3D.md`.

## Passe 1 — 2026-12-23

### Diagnostic

| Priorité | Axe | Constat (vérifié) | Fichiers | Statut |
|---|---|---|---|---|
| Critique | — | Rien de bloquant trouvé dans cette passe. | — | — |
| Majeur | 2. Sons | Deux sons de pas seulement : « dehors » (gravier) et « dedans » (carrelage), alors qu'il pleut sur du bitume partout. | `src/audio.js`, `src/player.js` | **corrigé** |
| Majeur | 5. Objets | Batteries : 1 sur la carte + 1 dans le coffre. Avec celle du départ, cela fait 3 × 240 s = 12 min de lampe pour une partie de 30 à 40 min. | `src/carte.js` | **corrigé** (2 de plus : 20 min) |
| Majeur | 7. Animations | Les monstres Meshy n'ont que deux clips, `Walking` et `Running`. L'attaque, le recul après un tir et la chute sont des inclinaisons du corps entier : pas d'anticipation ni d'impact animés. | `src/modeles.js`, `src/enemies.js` | à faire (bibliothèques CC0 trouvées) |
| Majeur | 1. Rendu | Au point de départ, la vue de la rue est lourde : 36 lumières ponctuelles (30 de la carte + 6 prêtées aux lampadaires) et ~575 000 triangles de façades. Le rendu logiciel des tests y est ~15 fois plus lent qu'ailleurs. Rien n'a été mesuré sur une vraie carte graphique. | `src/world.js`, `src/decor.js`, `src/facades.js` | à mesurer |
| Majeur | 5. Objets | Munitions : ~70 balles au total (chargeur, inventaire, coffre et 7 boîtes). Abattre tout le monde au corps en demande ~62, dont 36 pour le boss une fois ses relais coupés. C'est serré : à confirmer en jeu. | `src/data.js`, `src/carte.js` | à tester en jeu |
| Mineur | 2. Sons | Aucun son ne signalait les relais encore sous tension. | `src/sousstation.js` | **corrigé** (grésillement) |
| Mineur | 2. Sons | Tous les transformateurs jouent le même bourdonnement, en phase. Plusieurs à la fois peuvent donner un effet de filtre en peigne. | `src/audio.js` | à faire |
| Mineur | 1. Effets | Le sang à l'écran est étiré à 100 % × 100 %, donc déformé hors format 16:9. Le centre reste lisible : le centre de l'image (40 %) est entièrement transparent (mesuré). | `index.html` | à faire |
| OK | 1. Effets | Plafonds de particules en place : 700 étincelles, 160 taches, 40 douilles, 80 impacts. | `src/fx.js` | — |
| OK | 6. Circulation | Hors portes, aucun passage de 1 m de large. Il reste 3 niches de 1 m entre un meuble et un mur, ouvertes dans l'autre sens. Calcul fait sur le plan, sans les objets de décor. | `src/carte.js` | — |

### Changements appliqués

- **Pas selon la surface** (`src/audio.js`, `src/world.js`, `src/player.js`, `src/meteo.js`).
  - Nouveaux sons de pas, en 5 variantes chacun :
    - `step_wet` : bitume mouillé, talon et gerbe fine ;
    - `step_splash` : éclaboussure et gargouillis ;
    - `step_metal` : fonte des plaques d'égout.
  - `world.surfaceAt(x, z)` choisit la surface : intérieur, plaque d'égout, flaque, gravier de la cour du poste, ou bitume mouillé. Les flaques gardent leur position (`world.puddles`).
  - Marcher dans une flaque s'entend 1,5 fois plus loin.
  - Répartition sur la carte : 1 436 cases de bitume, 104 de flaque, 1 831 d'intérieur, 1 272 de gravier, 14 plaques d'égout.
- **Grésillement des relais** (`src/audio.js`, `src/sousstation.js`) : une boucle `crackle` par relais. Elle se tait quand on coupe le relais et quand le Réseau tombe, et guide l'oreille vers les relais encore actifs.
- **Batteries** (`src/carte.js`) : une dans l'aile est de la clinique, une dans la pièce sûre du diner.
- **Test** (`src/main.js`) : `decor=1` journalise les sons de pas fabriqués et le décompte des surfaces.
- **Sourcing** : `docs/SOURCING_3D.md`, avec 24 modèles, 7 textures et 2 bibliothèques d'animations, tous à licence vérifiée.

### Vérifié

- Tous les fichiers modifiés passent `node --check`.
- Dans le navigateur de test : aucune erreur, les 5 nouveaux sons sont générés, les surfaces sont bien reconnues.
- Les sons n'ont **pas été écoutés** : ils sont à valider à l'oreille.

### Prochaines actions

1. **Animations** : récupérer la part gratuite de la Universal Animation Library 2 (« zombie locomotion », coups découpés en frappe et récupération), la recibler dans Blender sur le rig du Grillé, puis brancher un clip d'attaque avec anticipation et un clip de recul.
2. **Rue et poste** : intégrer les poteaux et câbles électriques modulaires de Poly Haven au-dessus de la grand-rue, et la clôture grillagée autour de la cour du poste (simplification avec `outils/simplifier_kit.py`).
3. **Performance** : mesurer les images par seconde au point de départ sur ta machine. Si c'est trop lent, réduire le nombre de lumières actives à la fois (éteindre les plus lointaines au lieu d'en ajouter).
