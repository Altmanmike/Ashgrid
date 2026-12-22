// Personnages, objets, énigmes, documents et réglages d'équilibrage. Tout est modifiable ici.

export const TUNING = {
	walk: 2.3,          // m/s
	run: 4.6,
	aimWalk: 1.1,
	noiseWalk: 3.5,     // rayon (m) où les pas s'entendent
	noiseRun: 11,
	noiseShot: 32,
	mag: 10,            // balles par chargeur
	dmg: 12,            // dégâts d'une balle
	headMul: 2.6,
	knife: 9,
	focusTime: 0.9,     // secondes pour resserrer la visée
	battery: 240,       // secondes de lampe pour une batterie
	husk: { hp: 62, speed: 1.15, chase: 1.45, sight: 11, sightLit: 19, dmg: 22 },
	skitter: { hp: 24, speed: 1.0, chase: 4.6, dmg: 13 },
	// boss : protégé tant qu'un relais l'alimente (shieldMul = part des dégâts qui passe)
	lineman: { hp: 430, speed: 1.0, chase: 1.55, dmg: 34, arc: 27, shieldMul: 0.12 },
};

// Les deux inspecteurs jouables : même histoire, même jeu, corps et voix différents.
export const HEROES = {
	vesna: {
		name: 'Vesna Hale', title: 'Inspectrice', e: 'e', il: 'elle',
		pitch: 1.0,
		desc: 'Brigade des routes de Dunmere. Douze ans de terrain, ancienne boxeuse. Blouson de cuir noir, jean, rangers. Tire vite, ne recule jamais.',
	},
	ruben: {
		name: 'Ruben Haske', title: 'Inspecteur', e: '', il: 'il',
		pitch: 0.82,
		desc: 'Brigade des routes de Dunmere. Ancien démineur, carrure de déménageur. Blouson de cuir noir, tee-shirt, rangers. Parle peu, compte ses balles.',
	},
};

// Remplace {NOM}, {TITRE}, {E} (accord féminin) et {IL} dans un texte selon le personnage.
export function hero(text, id) {
	const h = HEROES[id] || HEROES.vesna;
	return text.replaceAll('{NOM}', h.name).replaceAll('{TITRE}', h.title).replaceAll('{E}', h.e).replaceAll('{IL}', h.il);
}

// Objets : nom, description, pile maximale par case d'inventaire.
// key : objet d'énigme (ne se jette pas). Les icônes sont provisoires.
export const ITEMS = {
	pistol: { name: 'Pistolet de service', desc: 'Pistolet 9 mm de la brigade. Fiable, bruyant. Chargeur de 10.', stack: 1, icon: '▬' },
	ammo: { name: 'Balles 9 mm', desc: 'Des balles. Jamais assez.', stack: 30, icon: '⁞' },
	heal: { name: 'Seringue de soin', desc: 'Stimulant médical de la clinique. Rend beaucoup de vie.', stack: 3, icon: '✚' },
	battery: { name: 'Batterie de lampe', desc: 'Recharge complète de la lampe d\'épaule.', stack: 2, icon: '▮' },

	// Énigme 1 — la manivelle du rideau du garage (3 objets)
	crank_rod: { name: 'Tige de manivelle', desc: 'Une tige d\'acier coudée, percée à un bout. Il manque une poignée.', stack: 1, icon: '⌐', key: true },
	crank_grip: { name: 'Poignée de manivelle', desc: 'Une poignée en bois tournante, avec un trou pour une goupille.', stack: 1, icon: '◖', key: true },
	crank_pin: { name: 'Goupille d\'acier', desc: 'Une goupille fendue. Elle bloque une pièce sur un axe.', stack: 1, icon: '⊸', key: true },
	crank_half: { name: 'Manivelle sans goupille', desc: 'La poignée tient sur la tige… tant qu\'on ne tourne pas. Il faut la bloquer.', stack: 1, icon: '⌐', key: true },
	crank: { name: 'Manivelle du rideau', desc: 'Manivelle complète. Elle entre dans le treuil d\'un rideau métallique.', stack: 1, icon: '⌐', key: true },

	// Énigme 2 — le fusible de la clinique (5 objets)
	fuse_case: { name: 'Cartouche de fusible vide', desc: 'Corps en céramique d\'un fusible 400 A. Vide : il faut un élément en cuivre.', stack: 1, icon: '▭', key: true },
	copper: { name: 'Bobine de fil de cuivre', desc: 'Fil de cuivre épais, section 10 mm². Assez pour un élément fusible.', stack: 1, icon: '◎', key: true },
	caps: { name: 'Capuchons de laiton', desc: 'Deux capuchons qui ferment un fusible industriel, un à chaque bout.', stack: 1, icon: '◫', key: true },
	crimper: { name: 'Pince à sertir', desc: 'Grosse pince d\'électricien. Elle écrase le laiton sur le cuivre.', stack: 1, icon: '⋎', key: true },
	tape: { name: 'Ruban isolant', desc: 'Rouleau de ruban noir. Pour isoler ce qui est sous tension.', stack: 1, icon: '◉', key: true },
	fuse_wired: { name: 'Cartouche garnie', desc: 'Le cuivre est en place, mais rien ne le tient aux bornes.', stack: 1, icon: '▭', key: true },
	fuse_loose: { name: 'Fusible non serti', desc: 'Les capuchons sont posés mais ils tournent dans le vide. Il faut les sertir.', stack: 1, icon: '▭', key: true },
	fuse_crimped: { name: 'Fusible serti', desc: 'Solide. Le cuivre dépasse encore : il faut l\'isoler avant de le brancher.', stack: 1, icon: '▭', key: true },
	fuse: { name: 'Fusible 400 A', desc: 'Fusible réparé et isolé. Le panneau de la clinique Saint-Volt en attend un.', stack: 1, icon: '▭', key: true },

	// Énigme 3 — le badge reprogrammé du portail (7 objets)
	encoder: { name: 'Encodeur Corvane', desc: 'Boîtier de programmation des badges. Éteint, sans pile.', stack: 1, icon: '▤', key: true },
	cell: { name: 'Pile au lithium', desc: 'Pile plate, encore chargée. Format des appareils Corvane.', stack: 1, icon: '▯', key: true },
	datacable: { name: 'Câble de données', desc: 'Câble Corvane à fiche plate, pour relier un encodeur à un lecteur de badge.', stack: 1, icon: '∿', key: true },
	badge: { name: 'Badge du Dr Lask', desc: 'Badge Corvane. Le lecteur du portail l\'a révoqué : il faut le reprogrammer.', stack: 1, icon: '▣', key: true },
	frag_a: { name: 'Carte de codes (haut)', desc: 'Le haut d\'une carte de codes Corvane, déchirée. « NIVEAU SOUS-ST… »', stack: 1, icon: '◸', key: true },
	frag_b: { name: 'Carte de codes (milieu)', desc: 'Le milieu d\'une carte de codes. Des chiffres coupés en deux.', stack: 1, icon: '▭', key: true },
	frag_c: { name: 'Carte de codes (bas)', desc: 'Le bas d\'une carte de codes, tachée de sang. Une signature : I. Lask.', stack: 1, icon: '◺', key: true },
	card_ab: { name: 'Carte de codes incomplète', desc: 'Le haut et le milieu s\'emboîtent. Il manque le bas.', stack: 1, icon: '▱', key: true },
	card_ac: { name: 'Carte de codes incomplète', desc: 'Le haut et le bas, mais un trou au milieu. Il manque une bande.', stack: 1, icon: '▱', key: true },
	card_bc: { name: 'Carte de codes incomplète', desc: 'Le milieu et le bas. Il manque le haut.', stack: 1, icon: '▱', key: true },
	card: { name: 'Carte de codes Corvane', desc: 'Carte reconstituée : « NIVEAU SOUS-STATION — CODE 7 · 4 · 1 · 9 ». Elle se lit dans un encodeur.', stack: 1, icon: '▰', key: true },
	encoder_on: { name: 'Encodeur allumé', desc: 'L\'écran affiche : « RELIER UN LECTEUR ». Il faut un câble.', stack: 1, icon: '▤', key: true },
	encoder_wired: { name: 'Encodeur câblé', desc: 'L\'écran affiche : « PRÉSENTER UN BADGE ».', stack: 1, icon: '▤', key: true },
	encoder_badge: { name: 'Encodeur et badge', desc: 'Le badge est branché. L\'écran demande : « CODE DE NIVEAU ? »', stack: 1, icon: '▤', key: true },
	badge_prog: { name: 'Badge reprogrammé', desc: 'Badge du Dr Lask, niveau sous-station réactivé. Le lecteur du portail de la sous-station l\'acceptera.', stack: 1, icon: '▣', key: true },

	// Leurres : ils ressemblent à des pièces d'énigme, mais ne servent à rien (ou presque).
	fuse_dead: { name: 'Fusible de voiture 30 A', desc: 'Petit fusible à lames, noirci. Il a sauté un jour.', stack: 1, icon: '▭', key: true },
	cell9v: { name: 'Pile 9 V', desc: 'Pile carrée à pressions. Elle a l\'air encore bonne.', stack: 1, icon: '▯', key: true },
	visitor: { name: 'Badge visiteur Corvane', desc: 'Badge plastique « VISITEUR — ZONE A ». Une puce, peut-être.', stack: 1, icon: '▣', key: true },
	coax: { name: 'Câble coaxial', desc: 'Un mètre de câble d\'antenne blindé, fiches à vis.', stack: 1, icon: '∿', key: true },
	hinge: { name: 'Axe d\'acier', desc: 'Un axe sorti d\'une charnière. Il bloquait quelque chose.', stack: 1, icon: '⊸', key: true },
	washers: { name: 'Rondelles de cuivre', desc: 'Une poignée de rondelles en cuivre rouge.', stack: 1, icon: '◎', key: true },
	screwdriver: { name: 'Tournevis isolé', desc: 'Tournevis d\'électricien, manche isolé 1000 V.', stack: 1, icon: '╤', key: true },
	lockerkey: { name: 'Clé de casier n° 12', desc: 'Petite clé plate, étiquette « 12 ». Elle ouvre un casier, quelque part.', stack: 1, icon: '⚷', key: true },
	photo_l: { name: 'Photo déchirée (gauche)', desc: 'Une moitié de photo : un homme en blouse blanche, devant une façade.', stack: 1, icon: '◧', key: true },
	photo_r: { name: 'Photo déchirée (droite)', desc: 'Une moitié de photo : une petite fille qui rit. Le bord est taché.', stack: 1, icon: '◨', key: true },
	photo: { name: 'Photo recollée', desc: 'Le Dr Lask et une petite fille, devant la clinique Saint-Volt. Au dos : « Mira, 7 ans. Pardon. »', stack: 1, icon: '▧', key: true },

	note: {
		name: 'Document', stack: 0,
		// clé : « colonne,ligne » de la case sur la carte (src/carte.js)
		notes: {
			'29,36': { title: 'Carnet de {NOM}', text: 'Le moteur de la banalisée a lâché à l\'entrée de Saltmarrow. Radio morte. Je suis seul{E}.\n\nLa piste du Dr Imre Lask s\'arrête ici. Il vendait les implants ASHGRID pour Corvane. Au bout de la ruelle, à l\'est, la sous-station Corvane : si je la passe, je rejoins la route de Dunmere.\n\nLe portail a un lecteur de badge. Il me faut un badge de la compagnie.\n\nLa ville est trop calme. Et elle bourdonne, comme une ligne à haute tension.' },
			'50,3': { title: 'Bon de travail', text: 'Garage Dorne — commande n° 4471.\nFusible 400 A pour la porte de la clinique Saint-Volt (panneau en façade).\n\nPas de fusible neuf. On le refait avec une cartouche vide :\n1. garnir la cartouche de fil de cuivre ;\n2. poser les deux capuchons de laiton ;\n3. sertir à la pince ;\n4. isoler au ruban avant de brancher (le ruban est resté au diner).' },
			'45,21': { title: 'Mot laissé au comptoir', text: 'Rusty,\n\nle rideau de ton garage est encore en panne : le moteur a grillé avec tout le reste. Il s\'ouvre à la manivelle, au treuil, côté ruelle.\n\nJ\'ai démonté la manivelle pour qu\'on ne pille pas l\'atelier : la poignée est sous ton comptoir, la tige dans ma voiture sur la grand-rue, et la goupille je l\'ai posée sur les caisses contre la clinique.\n\n— Dorne' },
			'18,6': { title: 'Note du Dr Imre Lask', text: 'Les patients reliés à l\'ASHGRID ne dorment plus. Ils écoutent.\n\nLe moindre bruit les rend fous. Les plus atteints ont perdu la vue : ils rampent et chassent à l\'oreille. Marchez. Ne courez jamais.\n\nCorvane a révoqué mon badge. Pour le réactiver : l\'encodeur du bureau, une pile neuve (il y en a à la morgue), le câble de données (le garage en a), mon badge, et la carte de codes — que j\'ai déchirée en trois pour que personne ne s\'en serve. Dieu me pardonne, j\'ai caché les morceaux dans la clinique.' },
			'56,11': { title: 'Journal de l\'équipe de ligne', text: 'Poste 7 — équipe Kessler.\n\nKessler ne redescend plus du poste. Il s\'est branché lui-même sur la ligne : les câbles lui sortent du dos. Il dit qu\'il entend la ville. Il dit que le Réseau a besoin d\'un monteur.\n\nIl tire son courant des trois relais du poste (A au nord-ouest, B contre le mur est, C au sud). Tant qu\'un relais tient, les balles glissent sur lui comme sur un isolateur. Le boîtier dans son dos est son point faible.\n\nQuand il lève le bras gauche, il va arquer : se mettre derrière un transformateur, tout de suite.\n\nLe disjoncteur général, dans le local de commande, coupe tout le Réseau de Saltmarrow. Il est verrouillé tant que la ligne est en charge.' },
			'11,9': { title: 'Registre de garde', text: '03:12 — coupure générale.\n03:14 — le lit 4 s\'est relevé.\n03:15 — je laisse le badge du docteur sur le chariot, contre le mur nord. Je ne reviendrai pas le chercher.\n\nSi quelqu\'un lit ceci : la sous-station peut couper le Réseau. Peut-être.' },
		},
	},
};

// Combinaisons : deux objets donnent un troisième. L'ordre n'a pas d'importance.
export const RECIPES = [
	['crank_rod', 'crank_grip', 'crank_half', 'La poignée glisse sur la tige.'],
	['crank_half', 'crank_pin', 'crank', 'La goupille bloque la poignée. La manivelle est complète.'],
	['fuse_case', 'copper', 'fuse_wired', 'Le fil de cuivre se loge dans la cartouche.'],
	['fuse_wired', 'caps', 'fuse_loose', 'Les capuchons ferment les deux bouts.'],
	['fuse_loose', 'crimper', 'fuse_crimped', 'Crac. Le laiton est serti sur le cuivre. La pince a rendu l\'âme.'],
	['fuse_crimped', 'tape', 'fuse', 'Trois tours de ruban. Le fusible 400 A est prêt.'],
	['frag_a', 'frag_b', 'card_ab', 'Les deux morceaux s\'emboîtent.'],
	['frag_a', 'frag_c', 'card_ac', 'Le haut et le bas… il manque le milieu.'],
	['frag_b', 'frag_c', 'card_bc', 'Le milieu et le bas s\'emboîtent.'],
	['card_ab', 'frag_c', 'card', 'La carte de codes est complète.'],
	['card_ac', 'frag_b', 'card', 'La carte de codes est complète.'],
	['card_bc', 'frag_a', 'card', 'La carte de codes est complète.'],
	['encoder', 'cell', 'encoder_on', 'L\'encodeur s\'allume en bleu.'],
	['encoder_on', 'datacable', 'encoder_wired', 'Le câble se branche. « PRÉSENTER UN BADGE ».'],
	['encoder_wired', 'badge', 'encoder_badge', 'Le badge est lu. « CODE DE NIVEAU ? »'],
	['photo_l', 'photo_r', 'photo', 'Les deux moitiés se rejoignent. Ça n\'ouvre rien. Mais vous la gardez.'],
	['encoder_badge', 'card', 'badge_prog', 'Vous tapez 7-4-1-9. « NIVEAU SOUS-STATION : ACTIVÉ ». Le badge est reprogrammé.'],
];

// Fausses pistes : ces paires ne vont pas ensemble, mais on comprend pourquoi.
export const NEAR_MISS = [
	['crank_rod', 'hinge', 'L\'axe est trop gros pour le trou de la tige.'],
	['crank_half', 'hinge', 'L\'axe ne passe pas dans la poignée. Il faut quelque chose de plus fin.'],
	['fuse_case', 'washers', 'Les rondelles ne remplissent rien : il faut un élément en fil.'],
	['fuse_case', 'fuse_dead', 'Un fusible de voiture dans une cartouche de 400 A ? Non.'],
	['fuse_wired', 'fuse_dead', 'Les lames du fusible de voiture sont bien trop petites.'],
	['fuse_loose', 'screwdriver', 'Le tournevis ne sertit rien. Il faut écraser le laiton.'],
	['encoder', 'cell9v', 'La pile carrée n\'entre pas dans le logement plat.'],
	['encoder_on', 'coax', 'La fiche à vis ne rentre pas dans la prise plate de l\'encodeur.'],
	['encoder_wired', 'visitor', '« BADGE VISITEUR — AUCUN NIVEAU PROGRAMMABLE ».'],
	['encoder_badge', 'photo', 'Ce n\'est pas une carte de codes.'],
	['frag_a', 'photo_l', 'Le papier ne correspond pas : c\'est une photo.'],
	['frag_b', 'photo_r', 'Le papier ne correspond pas : c\'est une photo.'],
	['frag_c', 'photo_l', 'Le papier ne correspond pas : c\'est une photo.'],
	['lockerkey', 'encoder', 'Il n\'y a pas de serrure sur l\'encodeur.'],
];

// Rangements : la malle de la pièce sûre (petite) et le coffre de la banalisée (grand).
export const STORES = {
	malle: { name: 'MALLE', cap: 8 },
	coffre: { name: 'COFFRE DE LA BANALISÉE', cap: 24 },
};
// Ce qui attend dans le coffre de la voiture : le matériel de la brigade.
export const START_COFFRE = [
	{ type: 'ammo', n: 12 },
	{ type: 'heal', n: 1 },
	{ type: 'battery', n: 1 },
];

// Ce qu'attend chaque porte verrouillée de la carte.
export const DOOR_NEEDS = { 1: 'crank', 2: 'fuse', 3: 'badge_prog' };

export const START_INV = [
	{ type: 'pistol', n: 1 },
	{ type: 'ammo', n: 5 },
];
export const START_MAG = 7;
export const SLOTS = 8;
