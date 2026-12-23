# Sourcing 3D — ASHGRID

Recherche du 2026-12-23 (passe 1). Ne figurent ici que des liens et des licences vérifiés pendant la recherche :

- pages de licence lues : Poly Haven, ambientCG, Quaternius ;
- données de chaque modèle lues dans les API publiques de Poly Haven (`api.polyhaven.com`) et de Sketchfab (`api.sketchfab.com/v3/search`, sans clé) ;
- pages des deux bibliothèques d'animation Quaternius lues.

Un détail non confirmé est marqué **À vérifier**.

## Licences des sources

| Source | Licence vérifiée | Attribution | Où c'est écrit |
|---|---|---|---|
| Poly Haven | CC0 (« Our assets are all licensed as CC0 ») | non exigée | https://polyhaven.com/license |
| ambientCG | CC0 1.0 (« All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License ») | non exigée | https://docs.ambientcg.com/license/ |
| Quaternius | CC0 ou QAL selon le pack (QAL : revente directe interdite) | non exigée | https://quaternius.com/faq.html |
| Sketchfab | licence propre à chaque modèle : seuls les modèles **CC Attribution** (CC BY) sont retenus ici ; NonCommercial, ShareAlike et « Free Standard » sont écartés | **exigée** (auteur + lien, comme les `sf_*` du README) | champ `license` de l'API |
| Kenney | **À vérifier** : la page https://kenney.nl/support a refusé la lecture automatique (403) | **À vérifier** | — |

Les téléchargements Sketchfab demandent un compte : c'est à toi de récupérer ces fichiers. Pour la suite (simplification, réduction des textures, intégration), je m'en charge.

## Modèles

| Asset / Pack | Source & URL | Licence | Formats & PBR | Usage ASHGRID (zone/rôle) | Limites / Retouches (Blender/shaders) |
|---|---|---|---|---|---|
| Modular Electricity Poles (James Ray Cock) | Poly Haven — https://polyhaven.com/a/modular_electricity_poles | CC0 | glTF, FBX, Blend, USD ; couleur / normale / rugosité / ARM, 1k–8k | poteaux et câbles aériens au-dessus de la grand-rue et de la ruelle du poste | lourd : 200 610 polygones (chiffre Poly Haven) ; découper en pièces et simplifier avec `outils/simplifier_kit.py` |
| Modular Electric Cables (Kuutti Siitonen) | Poly Haven — https://polyhaven.com/a/modular_electric_cables | CC0 | glTF, FBX, Blend, USD ; 1k–4k, dont un jeu « boxes » | gaines et boîtiers de jonction le long des façades | 42 078 polygones ; à fusionner par quartier comme les façades |
| Modular Chainlink Fence (James Ray Cock, Amal Kumar) | Poly Haven — https://polyhaven.com/a/modular_chainlink_fence | CC0 | glTF, FBX, Blend, USD ; carte alpha + émission, 1k–8k | clôture grillagée de la cour de la sous-station | 89 232 polygones ; grillage en alpha : `alphaTest` + double face, attention au tri avec la pluie |
| Modular Airduct Rectangular 01 (James Ray Cock) | Poly Haven — https://polyhaven.com/a/modular_airduct_rectangular_01 | CC0 | glTF, FBX, Blend, USD ; 1k–8k | gaines de ventilation sur les murs de ruelle | 45 090 polygones ; ne garder que quelques modules |
| Modular Industrial Pipes 01 (Jorge Camacho) | Poly Haven — https://polyhaven.com/a/modular_industrial_pipes_01 | CC0 | glTF, FBX, Blend, USD ; 1k–8k (avec displacement et masque) | tuyauterie dans la ruelle et le garage | 12 340 polygones ; ignorer la carte de déplacement en temps réel |
| Mounted Fluorescent Lights (Ulan Cabanilla) | Poly Haven — https://polyhaven.com/a/mounted_fluorescent_lights | CC0 | glTF, FBX, Blend, USD ; carte d'émission, 1k–8k | néons du garage et de la clinique (scintillement déjà géré par `world.lights`) | 17 820 polygones ; brancher l'émission sur `gridMats` pour la panne |
| Caged Hanging Light (Ulan Cabanilla) | Poly Haven — https://polyhaven.com/a/caged_hanging_light | CC0 | glTF, FBX, Blend, USD ; émission, 1k–8k | lampes grillagées de la guérite et de la sous-station | 22 893 polygones ; simplifier |
| Rollershutter Door (MP) | Poly Haven — https://polyhaven.com/a/rollershutter_door | CC0 | glTF, FBX, Blend, USD ; 1k–8k | rideau métallique du garage (porte 1, manivelle) | 1 104 polygones ; animer la montée en code |
| Standing Chalkboard 01 (ParzivalCG) | Poly Haven — https://polyhaven.com/a/standing_chalkboard_01 | CC0 | glTF, FBX, Blend, USD ; 1k–4k | ardoise « NE COURS PAS » devant le Rusty's | 2 372 polygones ; remplacer la texture de craie par `assets/decor/tex/menu_diner.jpg` |
| Retro Multimeter (elli moeller) | Poly Haven — https://polyhaven.com/a/retro_multimeter | CC0 | glTF, FBX, Blend, USD ; 1k–4k | objet de l'établi du garage ou de la guérite (énigme du fusible) | 13 356 polygones : trop pour un objet à ramasser, simplifier à ~2 000 |
| Worn Metal Rack (Luca B) | Poly Haven — https://polyhaven.com/a/worn_metal_rack | CC0 | glTF, FBX, Blend, USD ; 1k–8k | étagères rouillées du garage et du poste | 6 372 polygones |
| Metal Office Desk (Ulan Cabanilla) | Poly Haven — https://polyhaven.com/a/metal_office_desk | CC0 | glTF, FBX, Blend, USD ; 1k–8k | bureau de la guérite, accueil de la clinique | 6 898 polygones |
| Old Gas Mask (Michał Wiśniewski) | Poly Haven — https://polyhaven.com/a/old_gas_mask | CC0 | glTF, FBX, Blend, USD ; 1k–8k | objet narratif (équipe de ligne disparue) | 18 900 polygones ; simplifier |
| Old Soviet Transformer Low-Poly (MrUnityCreations) | Sketchfab — https://sketchfab.com/3d-models/none-13124cf4ef264a2eabe79b92679d6d49 | CC BY | glb, glTF, source, usdz ; 12 textures ≤ 2048 px | transformateurs `T` de la cour (aujourd'hui modélisés en code) | 2 594 faces ; patiner (rouille, coulures), lier l'émission au Réseau |
| Twin-Pole Step-Down Transformer (KABURAKURIA) | Sketchfab — https://sketchfab.com/3d-models/none-4d7f31bd446d46e58625186c7c579504 | CC BY | glb, glTF, source, usdz ; 10 textures ≤ 512 px | transformateur sur poteaux dans une rue | 420 faces ; textures basse définition : à vérifier de près |
| Wooden Utility Pole (Amaranthus_retroflexus) | Sketchfab — https://sketchfab.com/3d-models/none-6daa230ee64446ff87b932ca5fc28f4f | CC BY | glb, glTF, source, usdz ; 3 textures ≤ 2048 px | poteau bois avec isolateurs, ruelles | 7 303 faces |
| Electrical Breaker Panel Box – LP model (Nikoleta.Zhecheva) | Sketchfab — https://sketchfab.com/3d-models/none-4b12b4e00fc14f95beb55d7016eaf28d | CC BY | glb, glTF, source, usdz ; 8 textures ≤ 4096 px | tableau électrique de la clinique (porte 2, fusible 400 A) | 4 698 faces ; textures à réduire à 1024 px |
| Rusty Abandoned Electrical Panel (olegolegperepelica) | Sketchfab — https://sketchfab.com/3d-models/none-20defba0caf04a5d9e589bf5a1ac4adf | CC BY | glb, glTF, source, usdz ; 6 textures ≤ 4096 px | armoires de la sous-station | 17 982 faces ; simplifier, textures à 1024 px |
| Freebie - Game Art: Vintage Fuse Box (filip.alecsandru) | Sketchfab — https://sketchfab.com/3d-models/none-4109ae3e180d4ed8b3427fe6a97d58b6 | CC BY | glb, glTF, source, usdz ; 3 textures ≤ 4096 px | boîte à fusibles murale (énigme 2) | 3 950 faces |
| Electric Meter with fuse boxes (BarrySArt) | Sketchfab — https://sketchfab.com/3d-models/none-33c41e0176cd41d8bbc40185683ee441 | CC BY | glb, glTF, source, usdz ; 1 texture ≤ 1024 px | compteurs sur les façades de ruelle | 3 108 faces |
| CRT Computer Monitor (fizyman) | Sketchfab — https://sketchfab.com/3d-models/none-f2ff0013f86e4cd0a2aee183a23bdfee | CC BY | glb, glTF, source, usdz ; 5 textures ≤ 4096 px | terminaux de sauvegarde `S` (écran cyan `#3ff4ff`) | 3 742 faces ; écran en émission + balayage CRT en shader |
| Medical Console (OliverTriplett) | Sketchfab — https://sketchfab.com/3d-models/none-89065e109790417191467cfececf2c7c | CC BY | glb, glTF, source, usdz ; 4 textures ≤ 2048 px | moniteur de la clinique Saint-Volt (ECG) | 3 312 faces |
| Old and worn out hospital bed (jarapozo) | Sketchfab — https://sketchfab.com/3d-models/none-b30a6e69d5d849c78abb2f760791c0d1 | CC BY | glb, glTF, source, usdz ; 9 textures ≤ 2048 px | lits de la clinique | 526 faces |
| Weathered Wall Objects (bral_unit) | Sketchfab — https://sketchfab.com/3d-models/none-8e4d09438dfb4df7a28f457fada6bef6 | CC BY | glb, glTF, source, usdz ; 6 textures ≤ 4096 px | petits objets de façade (boîtiers, plaques) | 1 104 faces ; textures à réduire |

## Textures PBR (Poly Haven, CC0)

Toutes ont : couleur, normale (GL et DX), rugosité, AO, ARM, displacement.

| Asset / Pack | Source & URL | Licence | Formats & PBR | Usage ASHGRID (zone/rôle) | Limites / Retouches (Blender/shaders) |
|---|---|---|---|---|---|
| road_damaged | https://polyhaven.com/a/road_damaged | CC0 | 1k–8k | chaussée de la grand-rue (bitume abîmé) | assombrir et baisser la rugosité pour l'effet mouillé |
| tarred_gravel | https://polyhaven.com/a/tarred_gravel | CC0 | 1k–8k | sol de la cour du poste (va avec le son de gravier) | — |
| garage_floor | https://polyhaven.com/a/garage_floor | CC0 | 1k–8k | sol du garage Dorne | taches d'huile en décalques |
| dirty_tiles | https://polyhaven.com/a/dirty_tiles | CC0 | 1k–16k | sol de la clinique | — |
| old_linoleum_flooring_01 | https://polyhaven.com/a/old_linoleum_flooring_01 | CC0 | 1k–16k | sol du diner Rusty's | — |
| metal_grate_rusty | https://polyhaven.com/a/metal_grate_rusty | CC0 | 1k–8k (+ carte de métal) | grilles d'égout, passerelles du poste | pas de carte alpha : ajourer en géométrie si besoin |
| rusty_corrugated_iron | https://polyhaven.com/a/rusty_corrugated_iron | CC0 | 1k–16k | palissades et cabanes de ruelle | — |

Toutes les pages Poly Haven citées (modèles et textures) ont répondu le 2026-12-23.

## Animations

| Asset / Pack | Source & URL | Licence | Formats & PBR | Usage ASHGRID (zone/rôle) | Limites / Retouches (Blender/shaders) |
|---|---|---|---|---|---|
| Universal Animation Library (Quaternius, 120+ animations) | https://quaternius.com/packs/universalanimationlibrary.html | CC0 | FBX, GLB, Blend | héros : rampés, morts, déplacements 8 directions, tir | la version gratuite n'est qu'une partie du kit, et la liste des clips gratuits n'est pas publiée (**À vérifier** dans l'archive) ; reciblage nécessaire vers les rigs Meshy |
| Universal Animation Library 2 (Quaternius, 130+ animations) | https://quaternius.com/packs/universalanimationlibrary2.html | CC0 | FBX, GLB, Blend | « zombie locomotion » pour les Grillés ; coups de mêlée découpés en frappe et récupération (télégraphie des attaques) | même réserve sur la part gratuite ; noms exacts des clips **À vérifier** |
