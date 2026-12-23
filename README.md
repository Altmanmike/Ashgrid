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
| M | plan de Saltmarrow |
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
| `src/facades.js` | façades des rues : les murs de brique tournés vers la rue sont habillés avec deux kits modulaires (immeuble et usine, trame de 3 m) — étages percés de fenêtres (quelques-unes allumées), bandeau, couronnement, pilastres, descentes d'eau, escaliers de secours, rideaux de fer ; revêtement tiré au hasard par immeuble (4 briques et un enduit écaillé) ; dans la cour de la sous-station, les longs murs adossés reçoivent une grande façade d'usine d'un seul tenant (4 étages, avec un bloc derrière) ; fond de ville en blocs autour de la carte (fenêtres allumées visibles malgré le brouillard, feux rouges sur les toits, tout s'éteint avec le Réseau) ; tour-relais sur pilotis derrière la sous-station (silhouette sans brouillard, feux liés au Réseau) |
| `src/decor.js` | habillage de la carte agrandie : poubelles, fûts, caisses, pneus, armoires, climatiseurs et caméras de façade, chaises et étagères ; ne pose un objet qui bloque que s'il ne coupe aucun passage ; les petits lampadaires de rue empruntent 6 vraies lumières, données aux plus proches du joueur (le nombre de lumières ne change jamais) |
| `assets/decor3d/` | 104 modèles CC0 de Poly Haven et 44 modèles CC BY de Sketchfab (fichiers `sf_*`) (objets de rue, voitures, garage, clinique, diner, logements, sous-station), regroupés en .glb avec textures 512 px, placés par `src/decor.js` ; `kit_*.glb` : kits de façade (immeuble, usine, escalier de secours, gouttière, rideau de fer), textures 1024 px, simplifiés avec `outils/simplifier_kit.py` ; `usine_facade.glb` (façade d'usine, 1 900 triangles) et `tour_relais.glb` (tour-relais réduite de 1,1 M à 44 000 triangles) : modèles CGTrader, licence à vérifier (voir Crédits) |
| `assets/textures/murs/` | revêtements de façade (Poly Haven, CC0) : dark_brick_wall, red_brick_03, brick_wall_02, damaged_plaster |
| `outils/simplifier_kit.py` | script Blender : simplifie un kit de façade (dissolution planaire, ou réduction pour les pièces fines) avant empaquetage |
| `outils/convertir_facade_fbx.py`, `outils/reduire_tour.py` | scripts Blender : convertissent les deux modèles CGTrader (façade d'usine en GLB propre ; tour fusionnée et réduite, avec un aperçu) |
| `src/lineman.js` | The Lineman : modèle, champ de protection, arcs, coups de perche |
| `src/sousstation.js` | la sous-station : transformateurs, relais, disjoncteur, pylônes, extinction finale |
| `src/banalisee.js` | la voiture du héros et son coffre, modèles des leurres |
| `src/audio.js` | tous les sons, calculés au lancement : spatialisation, réverbération, étouffement derrière les murs ; pas selon la surface (bitume mouillé, flaque, gravier de la cour du poste, plaque d'égout, carrelage — voir `world.surfaceAt`), grésillement des relais sous tension |
| `src/textures.js` | textures calculées au lancement, à remplacer par des textures photo |
| `docs/JOURNAL_PASSES.md` | journal des passes d'amélioration : diagnostic priorisé, changements, prochaines actions |
| `docs/SOURCING_3D.md` | modèles, textures et animations gratuits repérés pour le jeu, avec licence vérifiée, formats et usage prévu |
| `docs/prompt_gemini_concept_design.md` | prompt pour faire rédiger le concept design et générer le concept art |
| `docs/prompt_gemini_icones_interface.md` | prompts Gemini pour les 45 icônes (5 planches), le logo, les écrans, le HUD et les panneaux du décor |
| `src/icones.js` | icônes d'inventaire photographiées en 3D au lancement (remplacées par les icônes dessinées si elles existent) |
| `outils/decouper_planches.py` | découpe les planches Gemini de `assets/icones/planches/` en icônes, détoure le fond (transparence) et met à jour `assets/icones/liste.json` |
| `src/meteo.js` | pluie autour du joueur (coupée sous les toits), flaques, orage : éclairs qui allument les nuages et la lune, tonnerre retardé selon la distance |
| `assets/textures/` | photos de matières CC0 (Poly Haven, 1k) : asphalte, brique, béton, enduit, tôle rouillée, bois ; repli sur les textures calculées si absentes |
| `assets/ciel/nuit.jpg` | ciel nuageux réel (Poly Haven « Kloppenheim 07 Pure Sky », CC0), assombri en nuit d'orage dans le shader |
| `outils/preparer_interface.py` | détoure `assets/interface/logo.png` (fond noir) en `logo_alpha.png` pour l'écran-titre et la fin |
| `assets/interface/` | images d'interface branchées : fond_titre, chargement, fond_mort, fond_fin, papier (notes), portrait_vesna / portrait_ruben (choix du personnage), logo ; `hud/` : pièces détourées de hud_kit, ui_kit, barre_boss et sang (mire, touche E, munitions, lampe faible, objectif, terminal, malle, coffre, cases d'inventaire, boutons, barre du boss, sang à l'écran) |
| `outils/preparer_decor.py` | recadre les images de `assets/decor/` en textures de `assets/decor/tex/` |
| `outils/preparer_hud.py` | découpe et détoure les planches d'interface (fond noir ou blanc) en pièces de `assets/interface/hud/` |
| `assets/decor/` | affiches et panneaux : affiche Corvane, avis de disparition, logo Corvane (enseignes qui s'éteignent avec le Réseau), ardoise du diner, plaque de danger et étiquettes des relais du poste ; `tex/` : versions recadrées ; plan_ville : écran du plan (touche M) |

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

Ciel et matières : [Poly Haven](https://polyhaven.com), licence CC0 (aerial_asphalt_01, brick_4, concrete_floor_worn_001, plastered_wall_04, rusty_metal_02, weathered_brown_planks, kloppenheim_07_puresky ; modèles metal_trash_can, old_tyre, cardboard_box_01, Barrel_01, wooden_crate_01, utility_box_02, exterior_aircon_unit, plastic_monobloc_chair_01, SchoolChair_01, steel_frame_shelves_01, WetFloorSign_01, Television_01, power_box_01, security_camera_01, trashbag, Barrel_02, barrel_03, barrel_stove, utility_box_01, rusted_wheel_rim_01, rusted_wheel_rim_02, wooden_crate_02, plastic_crate_01, plastic_crate_02, plastic_crate_03, concrete_road_barrier, concrete_road_barrier_02, fire_hydrant, modular_street_seating, plastic_jerrycan, metal_jerrycan, metal_jerrycan_green, propane_tank, small_lpg_tank, cement_bag, spray_paint_bottles_02, baseball_bat, pipe_wrench, boombox, korean_public_payphone_01, korean_fire_extinguisher_01, security_camera_02, security_light, industrial_wall_lamp, fire_alarm, water_manhole_cover, street_lamp_01, street_lamp_02, steel_frame_shelves_02, steel_frame_shelves_03, metal_tool_chest, tool_cart, portable_generator, cleaner_tin_01, oil_tin, small_oil_can_01, spray_paint_bottles, hand_truck, portable_welding_cart, old_military_compressor, metal_toolbox, sledgehammer_01, crowbar_01, plastic_bottle_gallon, plastic_broom, ladder_sectioned_01, medical_box, wheelchair_01, vintage_crutches_01, drawer_cabinet, side_table_01, industrial_pastic_container, clipboard, old_bed_frame, bar_chair_round_01, CashRegister_01, CoffeeCart_01, round_wooden_table_01, wine_bottles_01, jug_01, ArmChair_01, Sofa_01, WoodenChair_01, WoodenTable_01, Shelf_01, television_02, ClassicNightstand_01, wooden_bookshelf_worn, painted_wooden_cabinet, standing_picture_frame_01, wall_clock, hanging_picture_frame_01, dartboard, Rockingchair_01, vintage_radio_transceiver, vintage_microwave, electric_stove, wicker_basket_01, desk_lamp_arm_01, painted_wooden_chair_01, flood_lights, old_military_crate, wooden_military_crate, ammo_box ; façades modular_urban_apartments_facade, modular_factory_facade, modular_fire_escape, modular_metal_gutter, rollershutter_window_01 ; revêtements dark_brick_wall, red_brick_03, brick_wall_02, damaged_plaster). Monstres : modélisés par l'auteur avec Meshy. Icônes et écrans d'interface : dessinés par l'auteur avec Gemini.

### Modèles CGTrader (licence à vérifier)

Téléchargés par l'auteur sur [CGTrader](https://www.cgtrader.com). Leur licence n'est pas encore vérifiée : ne pas les diffuser avant de l'avoir lue sur leur page. Sans ces deux fichiers, le jeu reprend le kit d'usine sur les murs de la cour et n'affiche pas la tour.

- `usine_facade.glb` : façade d'usine en béton (fichier d'origine `BuildingWall.fbx`). Les chemins de textures internes renvoient à un projet Unity (« FPS/Content/DemoScene », « Shooter/Textures/MilitaryEnvironment ») : vérifier qu'il ne s'agit pas d'un pack republié.
- `tour_relais.glb` : tour sur pilotis avec antennes (fichier d'origine `cgtrader_optimized_12.fbx`), réduite à 44 000 triangles, sans texture.

### Modèles Sketchfab

Téléchargés depuis [Sketchfab](https://sketchfab.com) sous licence Creative Commons Attribution (CC BY 4.0), textures réduites à 512 px pour le jeu (`assets/decor3d/sf_*.glb`) :

- `sf_atm.glb` : « ATM Machine » par local.yany (CC Attribution) — https://sketchfab.com/3d-models/none-a46268e7c6ad4950bf5b346ce3981568
- `sf_bathtub.glb` : « Bathtub » par roughdominator (CC Attribution) — https://sketchfab.com/3d-models/none-3350f81025974c53808a2efd2b31d4fd
- `sf_bike.glb` : « Bicycle » par longtail (CC Attribution) — https://sketchfab.com/3d-models/none-25aa85eeba944baea33ce5cde985ca49
- `sf_booth.glb` : « Phone Booth » par Mountrise (CC Attribution) — https://sketchfab.com/3d-models/none-94fca8c5ac9f4974bd4a02e8f571f493
- `sf_bunk.glb` : « bunk bed » par filthycent (CC Attribution) — https://sketchfab.com/3d-models/none-ea60847abaaf4662b5f7c75b44f3ce9d
- `sf_busstop.glb` : « Bus Stop Shelter » par R3indeer (CC Attribution) — https://sketchfab.com/3d-models/none-bca23ba2d6794c4aab20c9a3d6e01b6a
- `sf_car.glb` : « Abandoned Car » par LeandroAndrade (CC Attribution) — https://sketchfab.com/3d-models/none-c25ccc5a116342218d02dd57607e3f71
- `sf_car_2.glb` : « Abandoned car » par cirnoB (CC Attribution) — https://sketchfab.com/3d-models/none-e6eb97a68d13436093ebe6dcb188e774
- `sf_cart.glb` : « Shopping cart » par sebastianramirez3d (CC Attribution) — https://sketchfab.com/3d-models/none-8b2de85475184aa3a7fa9f244307dadf
- `sf_cone.glb` : « Traffic cone (Game ready) » par PT34 (CC Attribution) — https://sketchfab.com/3d-models/none-8cdac192abd044988c314eeb6377a3a0
- `sf_counter.glb` : « Counter Top Hatch » par RBG_illustrations (CC Attribution) — https://sketchfab.com/3d-models/none-cab7ddf5f4914f6ab9c72e9716c43c15
- `sf_desk.glb` : « Office Desk - 18MB » par ahmagh2e (CC Attribution) — https://sketchfab.com/3d-models/none-2039a113435b47d585b2c51e4f3a096d
- `sf_dinerbooth.glb` : « Diner Booth » par izrafan (CC Attribution) — https://sketchfab.com/3d-models/none-00110b996d944a658db8f24c6ccf36ec
- `sf_dumpster.glb` : « Dumpster » par jmarcos28 (CC Attribution) — https://sketchfab.com/3d-models/none-f80a2a0af6924562be10be7354b7a72f
- `sf_engine.glb` : « Old Engine » par TraianDumbrava (CC Attribution) — https://sketchfab.com/3d-models/none-c9130ed48cee420186e06b83c4c880af
- `sf_fan.glb` : « Fan - downloadable » par JamieCooper (CC Attribution) — https://sketchfab.com/3d-models/none-6005b211155d4abd8bf03601bc92a8a6
- `sf_filing.glb` : « Filing Cabinet - 16MB » par ahmagh2e (CC Attribution) — https://sketchfab.com/3d-models/none-ac5d883bec4549508aa579f792d59954
- `sf_fridge.glb` : « Fridge » par Samad.Ahmed (CC Attribution) — https://sketchfab.com/3d-models/none-bf7c90d621b04a0380258e8f0225f01b
- `sf_gascan.glb` : « Gas Can » par hirairmak (CC Attribution) — https://sketchfab.com/3d-models/none-c2f9e030008a4b41a644bf2ce48c5959
- `sf_gurney.glb` : « Gurney medevac patient stretcher rescue litter » par dudecon (CC Attribution) — https://sketchfab.com/3d-models/none-40c85d5457a144d3b5dc1b328a2425a3
- `sf_hbed.glb` : « Hospital Bed » par ansh_artis (CC Attribution) — https://sketchfab.com/3d-models/none-0e974ea6eb9a4c069c56f152ae5162a4
- `sf_hydrantb.glb` : « Fire Hose Cabinet » par RED2000 (CC Attribution) — https://sketchfab.com/3d-models/none-befe18817b094900ad2290654f655cb8
- `sf_iv.glb` : « IV Stand and Bag » par Somar52 (CC Attribution) — https://sketchfab.com/3d-models/none-a93a8e70ecd2459c99e7812c6e09b88c
- `sf_jack.glb` : « Pallet Jack » par Vadya_Rus (CC Attribution) — https://sketchfab.com/3d-models/none-4f4fdcd732924ef89230eb0ccb8d688b
- `sf_jukebox.glb` : « Jukebox » par I_Live (CC Attribution) — https://sketchfab.com/3d-models/none-127cd1a00ca143af9db9cf4e58ddd956
- `sf_locker.glb` : « Game Locker » par amanpatel9725 (CC Attribution) — https://sketchfab.com/3d-models/none-3c2bea736afa481aa2e74a568655b831
- `sf_mailbox.glb` : « Mailbox LP » par yevheniia (CC Attribution) — https://sketchfab.com/3d-models/none-52cd14f6b8f54bb6bb26d728c02fd9e2
- `sf_mattress.glb` : « Old Mattress » par Quentin.Fontanel (CC Attribution) — https://sketchfab.com/3d-models/none-f8bca903fda348568e18adc33884103d
- `sf_medcab.glb` : « Medicine Cabinet » par cjt20021126 (CC Attribution) — https://sketchfab.com/3d-models/none-f9462d29b78f497f8bbd431e02d02496
- `sf_meter.glb` : « Parking Meter » par Wieseli (CC Attribution) — https://sketchfab.com/3d-models/none-03cd5e18c947454b92b0f92b9e688ef5
- `sf_monitor.glb` : « CRT Monitor » par charlel2003 (CC Attribution) — https://sketchfab.com/3d-models/none-d65167cdb74a458e9931ba3f88f4b5e7
- `sf_newsbox.glb` : « Newspaper Box With Mat » par neverfollow81 (CC Attribution) — https://sketchfab.com/3d-models/none-e4dd34bb4e384dee82d80889fa3742b9
- `sf_pallet.glb` : « Wooden Pallet Low-poly » par MaX3Dd (CC Attribution) — https://sketchfab.com/3d-models/none-2f1abd705d4f4118b4c8d0b275441505
- `sf_radiator.glb` : « Old Radiator » par thethieme (CC Attribution) — https://sketchfab.com/3d-models/none-8a1a2e0263aa401591c1e87d824a79ef
- `sf_sandbags.glb` : « Sandbags » par Evanz (CC Attribution) — https://sketchfab.com/3d-models/none-8cda4370170746d393aa311a7c080c50
- `sf_sink.glb` : « Sink » par lagesnpiet (CC Attribution) — https://sketchfab.com/3d-models/none-a278d63585494921906ab3500c421ff7
- `sf_spool.glb` : « Cable Spool » par wolfgar74 (CC Attribution) — https://sketchfab.com/3d-models/none-22ddb8e02f944fb7b5662f14fdc50e5e
- `sf_stop.glb` : « Rusty Stop Sign » par Yanez-Designs (CC Attribution) — https://sketchfab.com/3d-models/none-2225bb40891b4ed083a75bd17e447dd0
- `sf_tlight.glb` : « Pedestrian Traffic Light » par ASA21 (CC Attribution) — https://sketchfab.com/3d-models/none-2f720ea69cb2407ba8598c02305ce524
- `sf_toilet.glb` : « Toilet » par hippostance (CC Attribution) — https://sketchfab.com/3d-models/none-132a8ee2af3a40d39d270fbed3d3666c
- `sf_transformer.glb` : « Electrical Transformer » par abass20 (CC Attribution) — https://sketchfab.com/3d-models/none-615fe4b367314a72b7dffb8ec791f575
- `sf_vending.glb` : « Vending Machine » par RackRibs (CC Attribution) — https://sketchfab.com/3d-models/none-d62a741a00e04d84bc45b6ccb039cf8a
- `sf_washer.glb` : « Washing Machine » par goldie (CC Attribution) — https://sketchfab.com/3d-models/none-a27aa928a6664473a0ebfbe2c7f72b23
- `sf_workbench.glb` : « Workbench » par need4speed (CC Attribution) — https://sketchfab.com/3d-models/none-03fbf71d72fd4ddc9e9ad555290564ea

Paramètres de test ajoutés : `eclair=1` fige un éclair (0 à 1) pour vérifier le ciel et l'éclairage ; `jour=N` ajoute une lumière ambiante d'intensité N, pour juger le décor ; `tir=N` tire N coups ; `sang=N` projette N gerbes de sang devant le joueur ; `decor=1` affiche dans la console le nombre d'objets de décor posés.
