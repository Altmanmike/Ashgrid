# Prompt pour Gemini : concept design d'ASHGRID

Copier tout le bloc ci-dessous dans Gemini. La partie 2 sert aux images de concept art. On peut l'envoyer seule, une image à la fois.

---

## Partie 1 : document de concept design

```
Tu es directeur artistique et game designer senior, spécialiste du survival horror à la troisième personne (codes du genre : caméra par-dessus l'épaule, munitions rares, inventaire limité, portes verrouillées, salles de sauvegarde sûres).

Rédige en français le document de concept design complet d'un jeu original nommé ASHGRID. N'utilise aucun nom, personnage, lieu, créature ou élément visuel d'une licence existante (pas de Resident Evil, Mad Max, Cyberpunk 2077, Silent Hill, etc.) : on ne garde que les codes du genre.

CADRE
- Ambiance : post-apocalyptique, à mi-chemin entre le désert rouillé des convois motorisés et la ville cyberpunk morte (néons agonisants, implants, câbles, hologrammes publicitaires).
- Lieu unique : Saltmarrow, petit centre-ville abandonné, de nuit. Une grand-rue, une clinique (Saint-Volt Clinic), un garage (Garage Dorne), un diner servant de pièce sûre (Rusty's Diner), une ruelle, et au bout de la ruelle, à l'est, le portail d'une sous-station électrique (guérite, cour de transformateurs, local de commande).
- Univers : la compagnie Corvane Power a relié les habitants à un réseau neuronal, l'ASHGRID, pour « optimiser » leur sommeil. Le réseau a brûlé. Les gens connectés sont devenus des créatures qui entendent tout.
- Personnage jouable au choix : deux inspecteurs en civil de la brigade des routes de Dunmere, dernière enclave policière, venus traquer le Dr Lask. Leur voiture banalisée blindée est tombée en panne à l'entrée de la ville.
  - Inspectrice Vesna Hale : ancienne boxeuse, athlétique, cheveux auburn en queue de cheval, blouson de cuir noir ajusté, jean noir, rangers.
  - Inspecteur Ruben Haske : ancien démineur, carrure massive, cheveux ras, barbe de trois jours, blouson de cuir noir ouvert sur un tee-shirt gris, jean brut, rangers.
  - Tous deux : musclés, plaque de police à la ceinture, holster, lampe torche fixée à l'épaule gauche, pistolet de service 9 mm.
- PNJ (présents seulement par documents et traces) : Dr Imre Lask, médecin de la clinique, qui a vu la transformation commencer.
- Ennemis :
  1. Les Grillés : anciens patients, peau brûlée, câbles lumineux bleu cyan sous la peau, prise dans le crâne. Lents, résistants, voient et entendent. Certains font le mort puis se relèvent.
  2. Les Rampeurs : aveugles, à quatre pattes, membres trop longs, éclats rouges le long du dos. Rapides, ils chassent uniquement au bruit (déclics d'écholocation).
  3. Propose un troisième type, cohérent avec l'univers, que l'on puisse ajouter plus tard.
  - Boss : « The Lineman », Kessler, ancien chef d'équipe de ligne qui s'est branché lui-même sur le poste : casque de chantier, gilet haute visibilité délavé, harnais, griffes de grimpeur, perche isolante à crochet, boîtier de raccordement dans le dos (son point faible), câbles qui lui sortent du dos. Tant que les trois relais du poste l'alimentent, un champ cyan le protège ; il lance des arcs électriques dont on se protège derrière les transformateurs. Une fois abattu, le disjoncteur général coupe tout le Réseau et la ville s'éteint.
  - Rangement : une malle dans la pièce sûre, et le grand coffre de la voiture banalisée du héros (matériel de la brigade, gilet « POLICE », bâton lumineux).
  - Leurres : des objets qui ressemblent à des pièces d'énigme mais ne servent à rien (fusible de voiture, pile 9 V, badge visiteur, câble coaxial…), pour que le joueur doive réfléchir avant de combiner.
- Durée : 30 à 45 minutes. Moteur visé : Godot 4 (prototype déjà jouable dans le navigateur).

PRIORITÉS DE LA PEUR
Surtout le son, la lumière, le manque de munitions et les monstres. Principe directeur : une seule pièce vraiment réussie vaut mieux que dix moyennes. Désigne cette pièce maîtresse (je propose la salle commune de la clinique, où le badge déclenche une coupure de courant et le réveil d'un « mort ») et décris-la seconde par seconde.

CE QUE LE DOCUMENT DOIT CONTENIR
1. Pitch en 3 phrases et 3 piliers d'expérience.
2. Direction artistique : palette (couleurs dominantes et d'accent, avec codes hex), matières (rouille, tôle, carrelage sale, néon), règles d'éclairage (sources rares, ombres dures, la lampe du joueur comme ressource), références de mood décrites en mots, sans citer d'œuvres sous licence.
3. Fiches personnages et créatures : silhouette lisible à 20 m, détails, animations clés, sons associés, point faible.
4. Les lieux un par un : rôle dans la progression, ambiance sonore, éclairage, objets, danger.
5. Structure minute par minute des 30 à 45 minutes : chemin des clés (clé du garage → fusible → porte de la clinique → badge → portail), pics de tension et moments de répit.
6. Systèmes, dans cet ordre : déplacement et caméra, portes et clés, inventaire limité (8 cases, malle de rangement dans la pièce sûre), combat (visée qui se resserre à l'arrêt, couteau, tirs à la tête), IA ennemie (vue, ouïe, recherche, faux morts), sauvegarde (terminal dans la pièce sûre).
6 bis. Énigmes à plusieurs niveaux, par combinaison d'objets dans l'inventaire (3, 5 puis 7 objets) : la manivelle du rideau du garage (tige, poignée, goupille), le fusible 400 A de la clinique (cartouche, fil de cuivre, capuchons, pince à sertir, ruban isolant), le badge reprogrammé du portail (encodeur, pile, câble de données, badge révoqué, carte de codes déchirée en trois). Pour chacune, propose les indices écrits, l'endroit crédible où chaque pièce est posée (établi, comptoir, chariot médical, capot d'épave…) et une variante plus difficile pour un mode expert.
7. Design sonore : liste des sons indispensables, règles de mixage, rôle du silence, musique uniquement en « stingers ».
8. Économie : nombre de balles, de soins et de batteries pour toute la partie, avec la justification de la rareté.
9. Le combat contre The Lineman : phases, lecture des attaques, rôle de la lumière.
10. Risques de production et liste d'assets à acheter ou télécharger (personnages animés, décors modulaires post-apo et cyberpunk, sons).

Format : titres clairs, listes, tableaux quand c'est utile. Ton précis et concret, sans remplissage.
```

---

## Partie 2 : images de concept art

À envoyer à Gemini (génération d'images) une par une. Le style commun est à garder en tête de chaque demande.

Style commun : *concept art de jeu vidéo, peinture numérique réaliste, nuit, brouillard bas, éclairage dramatique à sources rares, palette rouille, brun sombre et noir, accents néon cyan et magenta, format 16:9, aucun texte ni logo existant.*

1. **Vue d'ensemble** : « Grand-rue d'une petite ville post-apocalyptique la nuit : épaves de voitures rouillées, barils en feu, réverbères qui grésillent, enseigne néon magenta d'un diner, enseigne cyan d'une clinique. Au fond, le portail grillagé d'une sous-station électrique d'où sort une lueur cyan. Une silhouette en blouson de cuir noir avec une lampe d'épaule, vue de dos, au premier plan, à côté d'une voiture banalisée blindée en panne. »
2. **Les deux inspecteurs** : « Planche de personnages : face, profil, dos, côte à côte. Deux policiers en civil d'un monde post-apocalyptique, musclés. Une femme de 32 ans, athlétique, cheveux auburn en queue de cheval, blouson de cuir noir ajusté, jean noir, rangers. Un homme de 40 ans, carrure massive, cheveux ras, barbe de trois jours, blouson de cuir noir ouvert sur un tee-shirt gris, jean brut. Tous deux : plaque de police dorée à la ceinture, holster, lampe torche fixée à l'épaule gauche, pistolet 9 mm. Matières détaillées : cuir usé, coutures, poussière. »
3. **Le Grillé** : « Planche de créature : humain à la peau brûlée et craquelée, vêtements d'hôpital en lambeaux, câbles qui luisent en cyan sous la peau des bras et du dos, prise métallique dans le crâne, posture voûtée, bras tendus. Horrible mais crédible, pas de gore excessif. »
4. **Le Rampeur** : « Planche de créature : humanoïde aveugle à quatre pattes, membres beaucoup trop longs, tête allongée sans yeux, bouche horizontale, rangée de points lumineux rouges le long de la colonne vertébrale. Pose de chasse, tête inclinée pour écouter. »
5. **The Lineman** : « Boss : ancien technicien de ligne électrique fusionné avec un transformateur, casque de chantier fondu dans la tête, gilet haute visibilité orange délavé et harnais de grimpeur, perche isolante à crochet dans une main, l'autre bras gainé de câbles aux doigts lumineux, boîtier de raccordement dans le dos avec trois isolateurs qui luisent, câbles haute tension qui traînent au sol et crépitent, champ d'énergie cyan translucide autour de lui. Échelle : 2,4 mètres. Décor : cour de sous-station la nuit, transformateurs, pylônes, trois armoires de relais reliées à lui par des câbles au sol. »
6. **La pièce maîtresse** : « Salle commune d'une clinique abandonnée au moment d'une coupure de courant : rangées de lits métalliques avec draps tachés, une seule lampe d'épaule qui éclaire la pièce, ombres immenses sur le carrelage sale. Dans un lit au fond, une silhouette aux câbles cyan commence à se redresser. »
7. **Pièce sûre** : « Intérieur d'un vieux diner américain transformé en abri : terminal informatique au texte vert, radio ancienne allumée, lumière chaude et faible, comptoir, banquettes déchirées. Sensation de répit. »
8. **Énigme, établi du garage** : « Gros plan sur un établi de garage abandonné à la lumière d'une lampe torche : cartouche de fusible en céramique vide, bobine de fil de cuivre, capuchons de laiton, pince à sertir à poignées rouges, panneau à outils au mur, rouille et poussière. »
