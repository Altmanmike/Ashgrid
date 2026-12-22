# ASHGRID : prototype de sensations

Survival horror à la troisième personne. Saltmarrow, une petite ville morte, de nuit. Deux inspecteurs en civil de la brigade des routes de Dunmere, **Vesna Hale** ou **Ruben Haske** (au choix en début de partie), doivent franchir le portail de la sous-station Corvane, au bout de la ruelle est, abattre **The Lineman** et couper le Réseau.
Ce prototype sert à tester les **sensations** : déplacement, caméra, lampe, son, peur, rareté des balles. Les formes sont provisoires, c'est voulu.

## Lancer le jeu

- **Avec XAMPP (Apache allumé)** : http://localhost/Claude%20projects/Ashgrid/index.html
- **Sans XAMPP** : double-clic sur `Jouer.bat` (Python doit être installé). Le navigateur s'ouvre sur http://127.0.0.1:8765/index.html.

On ne peut pas ouvrir `index.html` en double-clic : les modules JavaScript exigent un serveur.
Un casque est recommandé, car le son fait la moitié du jeu.

## Commandes (PC)

| Touche | Action |
|---|---|
| Z Q S D (ou W A S D) | marcher, en silence |
| Maj | courir, ce qui fait du bruit |
| Souris | regarder |
| Clic droit maintenu | viser ; la mire se resserre si on reste immobile |
| Clic gauche | tirer en visant, coup de couteau sinon |
| R | recharger |
| F | lampe d'épaule (la batterie s'use) |
| E | ouvrir, ramasser, lire, sauvegarder (terminaux du diner et de la guérite), ouvrir la malle ou le coffre de la voiture, couper un relais |
| Tab ou I | inventaire (8 cases) |
| C (inventaire) | combiner l'objet choisi avec un autre |
| X (malle, coffre) | ranger ou reprendre un objet |
| Échap | pause |

## Déroulé du prototype (30 à 40 minutes)

Trois énigmes en chaîne. Chacune demande d'assembler des objets dans l'inventaire (bouton **Combiner**), et chaque assemblage donne une pièce intermédiaire :

| Énigme | Objets | Assemblage | Ouvre |
|---|---|---|---|
| La manivelle | 3 | tige + poignée → manivelle sans goupille, + goupille → **manivelle** | le rideau du garage |
| Le fusible | 5 | cartouche + fil de cuivre → cartouche garnie, + capuchons → fusible non serti, + pince → fusible serti, + ruban isolant → **fusible 400 A** | la porte de la clinique |
| Le badge | 7 | 3 morceaux de carte → **carte de codes** (dans n'importe quel ordre) ; encodeur + pile → allumé, + câble → câblé, + badge → badge branché, + carte → **badge reprogrammé** | le portail de la sous-station |

Les documents donnent les indices : le carnet du personnage près de la voiture, le mot de Dorne au comptoir du diner, le bon de travail du garage et la note du Dr Lask dans son bureau.
Prendre le badge dans la salle commune de la clinique coupe le courant et réveille un « mort » : c'est **la pièce maîtresse**.

Les objets sont posés là où on les attend : capot d'épave, comptoir, tables du diner, lits et tables de morgue, établis et étagères du garage, chariots, bureau. Les documents sont punaisés aux murs.
Le diner est **la pièce sûre** : lumière chaude, radio, terminal de sauvegarde et **malle** de rangement (l'inventaire n'a que 8 cases).

**Leurres.** Une dizaine d'objets ressemblent à des pièces d'énigme mais ne servent à rien : fusible de voiture 30 A, pile 9 V, badge visiteur, câble coaxial, axe d'acier, rondelles de cuivre, tournevis, clé de casier, deux moitiés de photo (qui se recollent, pour l'histoire). Comme les vraies pièces, ils ne se jettent pas : il faut les ranger. Certaines fausses combinaisons expliquent pourquoi elles ne marchent pas (« L'axe est trop gros pour le trou de la tige »).

**Rangements.** La **malle** du diner a 8 places. Le **coffre de la banalisée**, la voiture du héros garée près du départ, en a 24 et contient déjà le matériel de la brigade (12 balles, une seringue, une batterie). Les deux rangements sont séparés.

**Final : la sous-station.** Derrière le portail, une guérite (terminal de sauvegarde, journal de l'équipe de ligne, munitions) puis la cour du poste. **The Lineman**, le chef d'équipe branché sur la ligne, s'y relève :
- tant qu'un des **trois relais** (A, B, C) l'alimente, un champ le protège et les balles ne lui font presque rien : il faut aller les couper (E), sous ses coups ;
- il frappe à la perche de près, et lance des **arcs** de loin quand il lève le bras gauche : se cacher derrière un **transformateur** ;
- le boîtier dans son dos est son point faible ; au deuxième relais coupé, deux Rampeurs sortent des caniveaux ;
- une fois abattu, le **disjoncteur général** du local de commande coupe tout le Réseau : la ville s'éteint, c'est la fin.

Ennemis : **les Grillés** (lents, résistants, ils voient et entendent ; certains se relèvent) et **les Rampeurs** (aveugles, rapides, ils chassent au bruit : marchez !).

## Modifier la carte (sans programmer)

Tout se passe dans `src/carte.js` : une lettre = une case de 1 m. Le nord est en haut.
Déplace une lettre, enregistre, recharge la page (F5). La légende complète est en tête du fichier. Les lettres les plus utiles :

- `H` Grillé, `K` Rampeur
- `a` munitions, `m` soin, `l` batterie, `N` document, `X` malle, `V` la banalisée et son coffre (2×4 cases)
- pièces d'énigme : `t p g` (manivelle), `u w y z i` (fusible), `e j v b q r x` (badge)
- leurres : `k s h d A W I U F G`
- sous-station : `T` transformateur (bloc de 3×2), `J` relais, `Y` disjoncteur général, `Z` The Lineman
- `f` baril en feu, `L` lampadaire, `n` néon
- `c` épave (bloc de 2×4 cases), `o` débris ou meuble

Un objet se pose tout seul sur ce qui l'entoure : à côté d'une épave il va sur le capot, à côté d'un `o` sur le meuble (comptoir, table, lit), sinon un meuble adapté au lieu apparaît dans sa case, adossé au mur voisin. Un document `N` contre un mur y est punaisé.
Si tu déplaces un `N`, change aussi sa clé « colonne,ligne » dans `src/data.js`, sinon il n'aura plus de texte.

Garde **84 caractères par ligne** et ne touche pas à la bordure de `B`.

Ce plan est **agrandi au chargement** (84 × 40 → 126 × 60) : une colonne est glissée toutes les deux colonnes et une ligne toutes les deux lignes. Une case glissée prolonge le mur si elle tombe entre deux murs, sinon le sol ; portes, épaves, transformateurs et voiture gardent leur taille. Même contenu, plus d'espace entre les choses. Les coordonnées des documents (`src/data.js`) et celles écrites dans le code restent celles du plan ; les paramètres de test `x` / `z` sont en coordonnées agrandies.
Les réglages (vitesses, dégâts, points de vie, bruit, durée de la batterie) sont dans `src/data.js`, avec un commentaire sur chaque ligne.

Pour une sauvegarde propre après avoir changé la carte, commence une nouvelle partie.

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/main.js` | boucle de jeu, commandes, combat, inventaire, sauvegarde, interface |
| `src/world.js` | construction de la ville depuis la carte, lumières, portes, collisions, chemins |
| `src/player.js` | le héros (Vesna ou Ruben) : déplacement, caméra par-dessus l'épaule, lampe, animations |
| `src/enemies.js` | Grillés et Rampeurs : perception, états, attaques |
| `src/modeles.js` | monstres modélisés (Meshy, riggés, animations Walking / Running) posés sur les ennemis ; repli sur les formes simples si un fichier manque |
| `assets/monstres/` | `grille.glb` (Grillé), `rampeur.glb` (Rampeur), `monteur.glb` (The Lineman) : modèles de l'auteur, textures réduites (≈ 2,3 Mo chacun) |
| `src/decor.js` | habillage de la carte agrandie : poubelles, fûts, caisses, pneus, armoires, climatiseurs et caméras de façade, chaises et étagères ; ne pose un objet qui bloque que s'il ne coupe aucun passage |
| `assets/decor3d/` | 14 modèles CC0 de Poly Haven, regroupés en .glb avec textures 512 px |
| `src/lineman.js` | The Lineman : modèle, champ de protection, arcs, coups de perche |
| `src/sousstation.js` | la sous-station : transformateurs, relais, disjoncteur, pylônes, extinction finale |
| `src/banalisee.js` | la voiture du héros et son coffre, modèles des leurres |
| `src/audio.js` | tous les sons, calculés au lancement : spatialisation, réverbération, étouffement derrière les murs |
| `src/textures.js` | textures calculées au lancement, à remplacer par des textures photo |
| `docs/prompt_gemini_concept_design.md` | prompt pour faire rédiger le concept design et générer le concept art |
| `docs/prompt_gemini_icones_interface.md` | prompts Gemini pour les 45 icônes (5 planches), le logo, les écrans, le HUD et les panneaux du décor |
| `src/icones.js` | icônes d'inventaire photographiées en 3D au lancement (remplacées par les icônes dessinées si elles existent) |
| `outils/decouper_planches.py` | découpe les planches Gemini de `assets/icones/planches/` en icônes, détoure le fond (transparence) et met à jour `assets/icones/liste.json` |
| `src/meteo.js` | pluie autour du joueur (coupée sous les toits), flaques, orage : éclairs qui allument les nuages et la lune, tonnerre retardé selon la distance |
| `assets/textures/` | photos de matières CC0 (Poly Haven, 1k) : asphalte, brique, béton, enduit, tôle rouillée, bois ; repli sur les textures calculées si absentes |
| `assets/ciel/nuit.jpg` | ciel nuageux réel (Poly Haven « Kloppenheim 07 Pure Sky », CC0), assombri en nuit d'orage dans le shader |
| `outils/preparer_interface.py` | détoure `assets/interface/logo.png` (fond noir) en `logo_alpha.png` pour l'écran-titre et la fin |
| `assets/interface/` | images d'interface branchées : fond_titre, chargement, fond_mort, fond_fin, papier (notes), portrait_vesna / portrait_ruben (choix du personnage), logo |

## Pour la suite : moteur

**Recommandation : Godot 4** pour le jeu complet. Il est gratuit et léger, il exporte vers PC, mobile et web, et la carte se monte à la souris (placer des éléments dans l'éditeur ne demande pas de programmer).
Unreal donne un rendu plus réaliste, mais il est bien plus lourd à apprendre et à faire tourner. Pour une seule petite ville de 30 à 45 minutes, Godot suffit largement.
Ce prototype navigateur valide les sensations ; ses réglages et sa carte se transposent tels quels.

## Assets de qualité (à vérifier : licence de chaque pack avant usage commercial)

**Personnages et animations**
- Mixamo : https://www.mixamo.com (personnages et animations gratuits, compte Adobe)
- Quaternius : https://quaternius.com (modèles CC0)

**Décors**
- Kenney : https://kenney.nl/assets (CC0, style simple, idéal pour le blocage)
- Synty Store : https://syntystore.com (packs POLYGON *Apocalypse* et *City*/*Cyber City*, payants, style low-poly cohérent)
- Fab : https://www.fab.com (boutique Epic ; beaucoup de packs sont aussi utilisables hors Unreal, selon la licence)
- Sketchfab : https://sketchfab.com (filtrer sur « Downloadable » et une licence Creative Commons)

**Textures et éclairage**
- Poly Haven : https://polyhaven.com (textures, HDRI et modèles CC0)
- ambientCG : https://ambientcg.com (textures PBR CC0)

**Sons**
- Sonniss, archives GDC gratuites : https://sonniss.com/gameaudiogdc (des dizaines de Go, libres de droits)
- Freesound : https://freesound.org (vérifier chaque licence : CC0, CC-BY…)

## Limites connues du prototype

- Personnages et monstres en formes simples (modèles provisoires, gabarit déjà juste), sans vrais modèles animés.
- Testé sur PC (Chrome). Pas de manette ni de tactile pour l'instant.

## Crédits des images

Ciel et matières : [Poly Haven](https://polyhaven.com), licence CC0 (aerial_asphalt_01, brick_4, concrete_floor_worn_001, plastered_wall_04, rusty_metal_02, weathered_brown_planks, kloppenheim_07_puresky ; modèles metal_trash_can, old_tyre, cardboard_box_01, Barrel_01, wooden_crate_01, utility_box_02, exterior_aircon_unit, plastic_monobloc_chair_01, SchoolChair_01, steel_frame_shelves_01, WetFloorSign_01, Television_01, power_box_01, security_camera_01). Monstres : modélisés par l'auteur avec Meshy. Icônes et écrans d'interface : dessinés par l'auteur avec Gemini.

Paramètre de test ajouté : `eclair=1` fige un éclair (0 à 1) pour vérifier le ciel et l'éclairage.
