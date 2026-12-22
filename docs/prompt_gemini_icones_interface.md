# ASHGRID : prompts Gemini pour les icônes et l'interface

Prompts à coller dans Gemini (génération d'images « Nano Banana »). Ils sont rédigés en anglais, car le modèle d'images suit mieux les consignes de cadrage en anglais. Chaque prompt est précédé d'un résumé en français.

**Économiser le quota gratuit.** Les icônes sont groupées en **planches de 9** (grille 3 × 3). 5 images suffisent pour les 45 objets du jeu.

**Garder le même style d'une image à l'autre.** Fais tout dans **la même conversation** :
1. Colle d'abord le bloc « Style commun ».
2. Envoie ensuite les planches une par une.

Si une planche dérive (couleurs, angle de vue, texte ajouté), redemande-la avec : « même style que la planche 1, sans aucun texte ».

---

## 1. Style commun (à envoyer en premier)

> Style de référence pour toutes les images qui suivent.

```
You are the 2D artist of ASHGRID, a dark survival-horror game (post-apocalyptic town at night, rotten cyberpunk power company "Corvane"). For every image I ask next, keep this exact art style:
- Painted realistic game inventory icons, like a classic survival-horror inventory: each object alone, seen from a 3/4 top view, slightly tilted, lying as if on a table.
- Soft warm key light from the upper left, a thin cold cyan rim light (#3ff4ff) on the right edges, a soft contact shadow under the object.
- Worn, dirty, used objects: scratches, grime, rust, fingerprints. Realistic materials (steel, brass, copper, ceramic, plastic, paper, leather).
- Muted palette (rust, dark steel, oily brown, dirty beige), with rare saturated accents (cyan glow, red insulation, blue badge glow).
- Background: one flat uniform color #121110 (very dark warm grey), identical in every cell, no gradient, no texture, no vignette.
- ABSOLUTELY NO TEXT, no letters, no numbers, no labels, no captions, no watermark, no frame, no border lines.
Answer "OK" and wait for my first sheet.
```

---

## 2. Planches d'icônes (grille 3 × 3)

Chaque planche est **carrée** (2048 × 2048 de préférence) : 9 cases égales, un objet centré par case. L'ordre de lecture est fixé de gauche à droite puis de haut en bas : **ne le change pas**, le script de découpe nomme les fichiers d'après lui.

Consigne de grille, déjà incluse dans chaque prompt :
`A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom.`

### Planche 1 : armes, soins, manivelle

> Le pistolet, les balles, la seringue, la batterie, puis les 5 états de la manivelle (tige, poignée, goupille, manivelle sans goupille, manivelle complète).

```
Sheet 1. A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom. Same style as agreed, no text at all.
1. A compact black 9 mm police service pistol, matte polymer grip, worn steel slide, lying on its side.
2. A small open cardboard box of 9 mm brass cartridges, a few loose rounds beside it.
3. A medical injector syringe with a glowing green liquid, a short needle and a black plunger, clinic label stained (no readable text).
4. A chunky yellow rechargeable flashlight battery cell, scuffed plastic.
5. A bent steel crank rod: a long steel shaft with an L-shaped bend at one end and a drilled hole at the other end.
6. A turned wooden crank handle, dark varnished wood worn by hands, a steel ferrule with a small cross hole.
7. A tiny split steel cotter pin with its loop, shiny.
8. A steel crank rod with the wooden handle slid onto it but no pin: the handle visibly loose.
9. A complete hand crank: steel L-shaped rod, wooden handle locked by a cotter pin, ready to turn a winch.
```

### Planche 2 : le fusible 400 A

> Les 5 pièces du fusible, puis ses 4 états d'assemblage.

```
Sheet 2. A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom. Same style as agreed, no text at all.
1. An empty industrial fuse cartridge: a hollow white ceramic tube, open at both ends, dusty.
2. A coil of thick bare copper wire, reddish and shiny, loosely wound.
3. Two brass end caps for an industrial fuse, side by side, slightly tarnished.
4. A heavy electrician's crimping plier with red rubber handles and steel jaws.
5. A roll of black electrical insulating tape, a loose end peeling.
6. The ceramic fuse cartridge with copper wire coiled inside, wire ends sticking out.
7. The ceramic fuse cartridge with copper inside and the two brass caps loosely placed on the ends.
8. The fuse with the brass caps crimped tight (crushed brass marks), copper still visible at the edges.
9. A finished, repaired 400 A industrial fuse: ceramic body, crimped brass caps, wrapped with three turns of black insulating tape.
```

### Planche 3 : l'encodeur et le badge

> L'encodeur Corvane, la pile, le câble, le badge du Dr Lask, les étapes du badge reprogrammé et la carte de codes complète.

```
Sheet 3. A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom. Same style as agreed, no text at all.
1. A handheld badge programming device: dark grey rugged plastic box, small black screen switched off, three grey buttons, an empty flat battery slot.
2. A flat round lithium coin cell, silver metal.
3. A coiled grey data cable with a flat proprietary metal connector.
4. A blue corporate RFID access badge with a gold chip, a clip, faint blue glow, scratched, no readable text.
5. The badge programming device switched on: its small screen glowing cyan blue.
6. The programming device switched on with the grey data cable plugged into it.
7. The programming device, cable plugged, with the blue badge inserted in its reader slot.
8. The blue corporate access badge now glowing strong cyan, reprogrammed, tiny green light on the chip.
9. A complete code card, reassembled from three torn strips held together with yellowed tape, light blue-grey card, printed digit grid (shapes only, no readable digits), bloodstain at the bottom.
```

### Planche 4 : la carte de codes déchirée et la photo

> Les 3 morceaux de la carte, les 3 assemblages incomplets, puis les deux moitiés de photo et la photo recollée.

```
Sheet 4. A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom. Same style as agreed, no text at all.
1. The top strip of a torn light blue-grey code card, ragged bottom edge, a corporate stripe at the top.
2. The middle strip of the torn code card, ragged edges top and bottom, a grid of printed boxes cut in half.
3. The bottom strip of the torn code card, ragged top edge, a dark red bloodstain and an illegible scribbled signature.
4. Top and middle strips of the code card taped together, the bottom part missing.
5. Top and bottom strips of the code card aligned with an empty gap in the middle.
6. Middle and bottom strips of the code card taped together, the top part missing.
7. The left half of a torn old photograph: a tired man in a white lab coat standing in front of a clinic facade.
8. The right half of the same torn photograph: a little girl laughing, the edge stained.
9. The two halves of the photograph taped back together: the doctor and the little girl side by side, creased, a handwritten note shape visible on the corner (no readable text).
```

### Planche 5 : les leurres et le document

> Les objets qui **ressemblent** à des pièces d'énigme mais ne servent à rien. Ils doivent avoir l'air aussi utiles que les vrais : aucun indice visuel ne doit les trahir.

```
Sheet 5. A square image split into a 3x3 grid of 9 equal square cells (invisible grid, same flat #121110 background everywhere, generous empty margin around each object, objects never cross cell borders). Read order: left to right, top to bottom. Same style as agreed, no text at all. These objects must look as important and well-rendered as the previous ones.
1. A small automotive blade fuse, translucent orange-brown plastic, blackened inside.
2. A rectangular 9-volt battery with snap terminals, blue and black casing, slightly rusty.
3. A white plastic visitor badge with a red stripe, a clip, no chip visible.
4. A coil of white coaxial antenna cable with brass screw connectors.
5. A thick steel hinge pin with a flat head, greasy.
6. A small handful of red copper washers, scattered.
7. An electrician's insulated screwdriver, yellow and black handle, long thin shaft.
8. A small flat brass locker key with a paper tag on a ring (tag blank, no number).
9. A folded sheet of old paper, typed lines suggested by grey marks (no readable text), coffee stain, a rusty paper clip.
```

### Ce que le jeu attend de ces planches

1. Enregistre les 5 images sous les noms `planche_1.png` à `planche_5.png`.
2. Place-les dans `Ashgrid/assets/icones/planches/`.
3. Lance `python outils/decouper_planches.py` depuis le dossier `Ashgrid`. Le script :
   - découpe chaque planche en 9 icônes ;
   - les nomme d'après les objets du jeu ;
   - écrit la liste lue par le jeu.

Au prochain lancement, l'inventaire utilise tes icônes. Les objets sans icône dessinée gardent leur rendu 3D automatique.

---

## 3. Interface : logo, écrans, HUD

Une image par prompt, sauf pour les kits. Les tailles indiquées sont des cibles : si Gemini fait une autre taille, garde au moins le même format (16:9, carré…).

**Fond noir pour les éléments lumineux.** Le HUD, le logo et les néons sont demandés sur fond **noir pur**. Le jeu les affiche en mode « écran » (screen) : le noir devient transparent et seule la lumière reste, ce qui évite de détourer.
**Fond blanc pour le sang.** Le sang est demandé sur fond **blanc pur**, affiché en mode « produit » (multiply).

Range ces fichiers dans `Ashgrid/assets/interface/` avec les noms indiqués, puis demande-moi de les brancher.

### 3.1 Logo : `logo.png` (1600 × 500)

```
The logo "ASHGRID" for a survival-horror game. Bold condensed industrial letters, slightly cracked and burnt like charred metal, with thin cyan electric arcs (#3ff4ff) crawling between the letters and a faint cyan glow. A thin horizontal power line runs behind the word, sagging between two tiny pylons. Centered, on a pure black #000000 background, nothing else, no other text, no tagline.
```

### 3.2 Fond de l'écran titre : `fond_titre.png` (1920 × 1080)

```
Cinematic key art, 16:9, for the survival-horror game ASHGRID. A dead small-town main street at night: rusted car wrecks, burning oil barrels, flickering sodium street lamps, a magenta neon "diner" sign and a cyan clinic sign (signs as glowing shapes, no readable words), wet asphalt reflecting the lights. At the far end, the chain-link gate of an electrical substation with transformers and pylons, glowing cold cyan in the fog. The left third of the image is darker and emptier (space for a menu). Moody, grainy, realistic painting, no characters, no text.
```

### 3.3 Portraits du choix du héros : `portrait_vesna.png` et `portrait_ruben.png` (1024 × 1280 chacun)

> Deux prompts séparés, avec le même cadrage pour les deux.

```
Half-body character portrait, 3/4 view, for a survival-horror game. Vesna Hale, plainclothes police detective, early thirties, athletic and muscular, dark hair in a tight ponytail with a loose side lock, tired determined eyes, small scar on the chin. Open black leather jacket over a dark grey t-shirt, gold police badge clipped on the belt, shoulder holster strap, small tactical flashlight clipped on the left shoulder strap. Lit by a cold cyan light from the right and a warm orange light from the left, dark smoky background. Realistic painted style, grainy, no text.
```

```
Half-body character portrait, 3/4 view, for a survival-horror game, same framing and lighting as the previous portrait. Ruben Haske, plainclothes police detective, around forty, broad-shouldered and heavily muscled, very short cropped hair, three-day stubble, broken nose, heavy-lidded watchful eyes. Open black leather jacket over a dark henley shirt, gold police badge on the belt, shoulder holster, small tactical flashlight on the left shoulder strap. Cold cyan light from the right, warm orange light from the left, dark smoky background. Realistic painted style, grainy, no text.
```

### 3.4 Écran de chargement : `chargement.png` (1920 × 1080)

```
Wide 16:9 atmospheric painting: a line of high-voltage pylons disappearing into night fog above a dead town, power lines faintly glowing cyan, a few sparks falling. Very dark, minimal, large empty area in the center-bottom for a loading text. Grainy, no text.
```

### 3.5 Écran de mort : `fond_mort.png` (1920 × 1080)

```
Abstract 16:9 background for a "you died" screen: deep black center fading into dark dried-blood red at the edges, subtle smeared handprint shapes and drips at the borders, film grain. Center left completely empty and black. No text.
```

### 3.6 Écran de fin : `fond_fin.png` (1920 × 1080)

```
Wide 16:9 cinematic painting: a small dead town seen from a hill at night at the exact moment its power goes out. Half of the streetlights and neon signs are still on, the other half already dark, a cyan electric glow dying in the substation in the foreground, pylons silhouetted. A lone figure in a black leather jacket, seen from behind, small, with a shoulder flashlight. Melancholic, quiet, grainy, no text.
```

### 3.7 Fond des documents : `papier.png` (1200 × 1600)

```
A blank sheet of old office paper seen straight from above, filling the whole image: yellowed, creased, a coffee ring stain, a smudged bloody fingerprint in one corner, faint ruled lines, slightly torn top edge. Completely blank, no writing, no text, even lighting.
```

### 3.8 Kit du HUD : `hud_kit.png` (2048 × 2048, grille 3 × 3)

> Petits éléments lumineux de l'écran de jeu, sur fond noir (mode « écran »).

```
A square image split into a 3x3 grid of 9 equal cells, pure black #000000 background everywhere, thin glowing UI elements in cyan (#3ff4ff) and warm amber (#ffb02a), clean sci-fi survival-horror HUD style, no text, no letters, no numbers. Read order left to right, top to bottom:
1. A minimalist aiming reticle: four short thin lines around an empty center, cyan.
2. A small rounded keyboard key cap shape, empty (for an "E" interaction prompt), cyan outline.
3. A thin rectangular ammo counter frame with a bullet silhouette on the left side, amber.
4. A heartbeat ECG line inside a thin rectangular monitor frame, cyan.
5. A small flashlight icon with an almost empty battery bar, amber, warning style.
6. A save terminal icon: an old CRT monitor with a blinking cursor, green-cyan glow.
7. A steamer trunk icon (storage), simple outline, amber.
8. A car trunk icon seen from behind, lid open, simple outline, amber.
9. An objective marker: a small diamond with a thin line under it, amber.
```

### 3.9 Cadre de la barre du boss : `barre_boss.png` (1600 × 220)

```
A long horizontal health bar frame for a boss named after a lineman, on pure black background: an empty thin metallic frame shaped like an insulated power cable, ceramic insulator ornaments at both ends, small sparks of cyan electricity along the edges, the inside of the bar empty and black. No text.
```

### 3.10 Cases d'inventaire et boutons : `ui_kit.png` (2048 × 2048, grille 2 × 2)

```
A square image split into a 2x2 grid of 4 equal cells, pure black #000000 background, flat minimalist survival-horror inventory UI, no text. Read order left to right, top to bottom:
1. An empty square inventory slot: thin dark grey worn metal frame, faint inner bevel.
2. The same slot highlighted as selected: thin glowing cyan frame (#3ff4ff) with a soft inner glow.
3. The same slot marked for combining: thin glowing amber frame (#ffb02a).
4. A wide rectangular menu button: thin worn metal frame, empty center.
```

### 3.11 Sang à l'écran : `sang.png` (1920 × 1080)

```
Blood splatter overlay for a game screen: dark red blood splashes, drips and smears only along the four edges and corners, the center 70% of the image completely clean pure white. Pure white #FFFFFF background. Realistic, high contrast, no text.
```

---

## 4. Décor du jeu : affiches, panneaux, enseignes

Ces images remplacent les panneaux et textures dessinés par le code. Le texte doit être **court et exact** : Gemini écrit bien les mots courts. Range-les dans `Ashgrid/assets/decor/`.

### 4.1 Logo de la compagnie : `corvane_logo.png` (1024 × 1024)

```
Corporate logo of "CORVANE", a power company: a stylized crow head made of a lightning bolt inside a hexagon, clean vector look, cyan and white on pure black background, the word "CORVANE" in a clean modern font under the symbol. Nothing else.
```

### 4.2 Affiche de propagande : `affiche_corvane.png` (1024 × 1536)

```
A 1990s-style corporate propaganda poster, weathered and torn, glued on a brick wall: a smiling family under a warm glowing lightbulb, a stylized crow-and-lightning logo, big title "CORVANE — POWER FOR ALL", smaller line "ASHGRID : la ville connectée". Faded colors, water damage, a scrawled red graffiti over the faces: "ILS ÉCOUTENT".
```

### 4.3 Avis de disparition : `avis_disparition.png` (1024 × 1400)

```
A photocopied missing person flyer taped to a lamp post, rain-soaked and curling: title "DISPARUE", a grainy black and white photo of a little girl, the name "MIRA LASK, 7 ans", a phone number scratched out. Realistic, worn, no other text.
```

### 4.4 Plaque de danger : `danger_ht.png` (1024 × 512)

```
An industrial enamel warning plate, yellow with a black border, a black lightning bolt symbol on the left, text "DANGER" big and "HAUTE TENSION — 63 kV" below. Chipped enamel, rust at the screw holes, seen straight on, filling the image.
```

### 4.5 Étiquettes des relais : `relais_kit.png` (1536 × 512, trois étiquettes côte à côte)

```
Three small industrial metal labels side by side on a black background, beige enamel with black text, rivets in the corners, worn and dirty: first "RELAIS A", second "RELAIS B", third "RELAIS C", each with a small line "ALIM. LIGNE 7" below. Seen straight on.
```

### 4.6 Ardoise du diner : `menu_diner.png` (1024 × 1400)

```
A chalkboard menu of a roadside diner called "RUSTY'S", hand-written chalk: "CAFÉ 1,50", "BURGER 6", "TARTE DU JOUR", half erased, a chalk drawing of a coffee cup, someone wrote across it in chalk: "NE COURS PAS". Seen straight on, filling the image.
```

### 4.7 Plan de Saltmarrow (pour un futur écran de carte) : `plan_ville.png` (2048 × 1024)

```
A hand-drawn tourist map of a tiny town called "SALTMARROW", ink on yellowed paper, wider than tall. West: a clinic block named "Clinique Saint-Volt". Center: a long north-south main street with car wrecks, the start point at the south. North-east: "Garage Dorne". East: "Rusty's Diner". Far east, at the end of a narrow alley: a fenced "Sous-station Corvane" with transformers and pylons. Hand-lettered names, small sketches of each building, coffee stains, folded creases.
```
