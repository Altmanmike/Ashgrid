// Carte du prototype : une lettre = une case de 1 m sur 1 m. Le nord est en haut.
// Tu peux déplacer les lettres pour placer les éléments (garde 84 caractères par ligne).
// Les objets se posent tout seuls sur un support : capot d'épave, comptoir, lit, table voisine,
// ou un meuble créé contre le mur le plus proche (établi, étagère, chariot, bureau, caisses).
// Les documents contre un mur y sont punaisés.
//
//  B façade haute (immeuble)        # cloison intérieure          . sol extérieur   , sol intérieur
//  D porte libre      1 rideau du garage (manivelle)      2 porte de la clinique (fusible 400 A)
//  3 portail de la sous-station (badge reprogrammé), au bout de la ruelle est
//  P départ du joueur   S terminal de sauvegarde   R radio de la pièce sûre   X malle de rangement
//  H Grillé (lent, résistant)       K Rampeur (rapide, aveugle, chasse au bruit)
//  a munitions   m seringue de soin   l batterie de lampe   N document (texte dans src/data.js)
//  Énigme 1, manivelle : t tige   p poignée   g goupille
//  Énigme 2, fusible   : u cartouche vide   w fil de cuivre   y capuchons   z pince à sertir   i ruban isolant
//  Énigme 3, badge     : e encodeur   j pile   v câble de données   b badge du Dr Lask   q r x morceaux de la carte de codes
//  Leurres (ne servent à rien) : k fusible 30 A   s pile 9 V   h badge visiteur   d câble coaxial   A axe d'acier
//    W rondelles de cuivre   I tournevis   U clé de casier   F G moitiés de photo
//  V la banalisée du héros (2 × 4 cases) : son coffre est le grand rangement
//  Sous-station : T transformateur (couvert)   J relais à couper   Y disjoncteur général   Z The Lineman (boss)
//  c épave de voiture   o débris ou meuble   f baril en feu   L lampadaire   n néon
export const CARTE = [
	'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBBBBBBBBBBBBBB................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'Bb,,,,,,,,,,,#,,,,eB................B,,,,uz,,,,,,,N,,,,BBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'B,o,,o,,oq,o,#,,hm,B.............L..B,o,,,,,d,,,,,,,,,,BBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'B,,,,,,,,,K,,#,,,,,B................B,,,,,,,,,,,,,,,,,aBBBBBBB.J............#,,Y,,,B',
	'B,,,,,,n,,,,,#,,,,NB..f....cc.......B,,,,,,,cccc,,,,,,,BBBBBBB......L.......#,,,,,,B',
	'B,H,,,,,,,,,,#x,,,,B.......cc.......B,,,,,,,cccc,,,,,,wBBBBBBB..............#,,,n,,B',
	'B,o,,o,,o,,o,#o,,F,B.......cc.......By,,,,,,,,,,,,,,,,,BBBBBBB..............#,,,,,aB',
	'B,,,,,,,,,,N,#,,,,,B..A....cc.......B,,,,,,,,,,,,,,,,,,BBBBBBB..............#m,,,,,B',
	'B#####D#########D##B................B,,,,,,,,,,,,,,,,,vB,,,,SB...TTT........###D###B',
	'B,,o,,,,,,,,,,,,,,,B................B,oo,,,,,,,,,,W,,,,BN,,,,B...TTT...............B',
	'B,,,,,,,,,,,,,,,,,,2n...............B,,,,,,,,,,,,,,,,,lBa,,,mB....................aB',
	'B####D#######,,,,,,2................B,,,k,,,,,,,f,,,,,,B,,G,,B.....................B',
	'B,,,,,,,,,,,#,,,,,,B....o.........L.B,,,,,,,,,,,,,,,,,,B##D##B..................f..B',
	'B,,oor,,oo,,#,,,oo,B....o...........BBBBBBBB11BBBBBBBBBB...............TTT.........B',
	'B,,,,,,,,,,,#,,,,,,Bg..................................3...............TTT.........B',
	'B,,s,,K,,,,,#,,,,,,B.............................H..f..3...........................B',
	'B,,oo,,,oo,,D,,,,,,B...................................3...................TTT.....B',
	'B,,,,,,,,,,,#,,,,,,B...........cc...BBBBBBBBBBBBBBBBBBBB.f.n.........o.....TTT.....B',
	'B,,,,,,,,,,,#,,n,,,B.......H...cc...B,,,,,,,,,,,,,,,,,,BBBBBBB....................JB',
	'Ba,oo,,,ooj,#,,,,,,B...........cc...B,,,,,,,,N,,,,,,,,aBBBBBBB..........Z..........B',
	'B,,,,,,,,,,,#,,,,,,B...........cc...B,,,ooooooooooop,,,BBBBBBB..TTT................B',
	'BBBBBBBBBBBBBBBBBBBB................B,,,,,,,,,,,,,,,,,,BBBBBBB..TTT................B',
	'BBBBBBBBBBBBBBBBBBBB.............f.nB,,,,,,,,,,,,,,,,,,BBBBBBB...................L.B',
	'BBBBBBBBBBBBBBBBBBBB................D,,,,,,,,,,,,,,,,,,BBBBBBB.....................B',
	'BBBBBBBBBBBBBBBBBBBB.........o......D,,,,,,,ooi,,,,,,,,BBBBBBB.....................B',
	'BBBBBBBBBBBBBBBBBBBB................B,,,U,,,,,,,,,,,,,XBBBBBBB........TTT..........B',
	'BBBBBBBBBBBBBBBBBBBB.L..............B,,,,,,,,,,,,,,,S,,BBBBBBBa.......TTT....TTT...B',
	'BBBBBBBBBBBBBBBBBBBB..cc............B,,,,,,,,,R,,o,,,,,BBBBBBB...............TTT...B',
	'BBBBBBBBBBBBBBBBBBBB.Icc............B,,,m,,,,,,,,,,,,,,BBBBBBB..f..................B',
	'BBBBBBBBBBBBBBBBBBBB..cct...........B,,,,,,,,,,,,,,,,,,BBBBBBB....................mB',
	'BBBBBBBBBBBBBBBBBBBB..cc............BBBBBBBBBBBBBBBBBBBBBBBBBB..................o..B',
	'BBBBBBBB.......o....................BBBBBBBBBBBBBBBBBBBBBBBBBB.........J...........B',
	'BBBBBBBB....f.........VV.......cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..............VV.......cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..........L...VV.....N.cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..o...........VV...P...cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
];
