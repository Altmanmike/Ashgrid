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
const BASE = [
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
	'B,,,,,,,,,,,#,,,,,lB....o.........L.B,,,,,,,,,,,,,,,,,,B##D##B..................f..B',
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
	'BBBBBBBBBBBBBBBBBBBB..cct...........B,,,,,,,,,,,,,,,,,lBBBBBBB....................mB',
	'BBBBBBBBBBBBBBBBBBBB..cc............BBBBBBBBBBBBBBBBBBBBBBBBBB..................o..B',
	'BBBBBBBB.......o....................BBBBBBBBBBBBBBBBBBBBBBBBBB.........J...........B',
	'BBBBBBBB....f.........VV.......cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..............VV.......cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..........L...VV.....N.cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB..o...........VV...P...cc...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBB............................BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
	'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
];

// --- Agrandissement -----------------------------------------------------------------------
// La carte ci-dessus est le plan. Au chargement, une colonne est glissée toutes les deux colonnes
// et une ligne toutes les deux lignes (84 × 40 → 126 × 60) : même contenu, plus d'espace entre
// les choses. Une case glissée prolonge le mur si elle tombe entre deux murs, sinon elle prolonge
// le sol. Portes, épaves, transformateurs et voiture gardent leur taille. Les coordonnées écrites
// dans le code et dans src/data.js restent celles du plan : nx / nz / oldKey les convertissent.
const WALL = new Set(['B', '#']), DOOR = new Set(['D', '1', '2', '3']);
const KEEP = new Set(['c', 'V', 'T', 'o', 'D', '1', '2', '3']);   // objets sur plusieurs cases : taille fixe
const wallish = (ch) => WALL.has(ch) || DOOR.has(ch);
const H0 = BASE.length, W0 = BASE[0].length;
const seam = (i) => i % 2 === 0;

function under(g, c, r) {
	// sol (ou mur) sous une case d'objet : majorité des voisines
	const ch = g[r][c];
	if (ch === '.' || ch === ',') return ch;
	let inn = 0, out = 0;
	for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
		const n = (g[r + dy] || [])[c + dx];
		if (n === ',') inn++;
		else if (n === '.') out++;
	}
	return inn > out ? ',' : '.';
}
function wallOf(g, c, r) {
	for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (((g[r + dy] || [])[c + dx]) === '#') return '#';
	return 'B';
}
function fill(g, ca, ra, cb, rb) {
	const a = g[ra][ca], b = g[rb][cb];
	if (wallish(a) && wallish(b)) return WALL.has(a) ? a : WALL.has(b) ? b : a === b ? a : wallOf(g, ca, ra);
	if (wallish(a)) return under(g, cb, rb);
	if (wallish(b)) return under(g, ca, ra);
	if (a === b && KEEP.has(a)) return a;   // recoupé plus bas
	return under(g, ca, ra);
}

// colonnes, puis lignes
const NC = [], NR = [];
let g = BASE.map((row) => row.split(''));
const cols = g.map((row, r) => {
	const out = [];
	for (let c = 0; c < W0; c++) {
		if (r === 0) NC[c] = out.length;
		out.push(row[c]);
		if (c < W0 - 1 && seam(c)) out.push(fill(g, c, r, c + 1, r));
	}
	return out;
});
const origC = []; for (let c = 0; c < W0; c++) origC[NC[c]] = c;
g = cols;
const rows = [];
for (let r = 0; r < H0; r++) {
	NR[r] = rows.length;
	rows.push(g[r]);
	if (r < H0 - 1 && seam(r)) rows.push(g[r].map((_, c) => fill(g, c, r, c, r + 1)));
}
const W1 = rows[0].length, H1 = rows.length;
const OC = [], OR = [];
for (let c = 0, k = 0; c < W1; c++) { if (origC[c] !== undefined) k = origC[c]; OC[c] = k; }
for (let r = 0, k = 0; r < H1; r++) { while (k + 1 < H0 && NR[k + 1] <= r) k++; OR[r] = k; }

// objets sur plusieurs cases : on les resserre à leur taille d'origine
{
	const seen = new Uint8Array(W0 * H0);
	for (let r0 = 0; r0 < H0; r0++) for (let c0 = 0; c0 < W0; c0++) {
		const ch = BASE[r0][c0];
		if (!KEEP.has(ch) || seen[r0 * W0 + c0]) continue;
		const comp = [], st = [[c0, r0]];
		seen[r0 * W0 + c0] = 1;
		while (st.length) {
			const [c, r] = st.pop();
			comp.push([c, r]);
			for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
				const x = c + dx, y = r + dy;
				if (x < 0 || y < 0 || x >= W0 || y >= H0 || seen[y * W0 + x] || BASE[y][x] !== ch) continue;
				seen[y * W0 + x] = 1;
				st.push([x, y]);
			}
		}
		if (comp.length < 2) continue;
		const minC = Math.min(...comp.map((p) => p[0])), minR = Math.min(...comp.map((p) => p[1]));
		const maxC = Math.max(...comp.map((p) => p[0])), maxR = Math.max(...comp.map((p) => p[1]));
		const filler = DOOR.has(ch) ? wallOf(BASE.map((s) => s.split('')), minC, minR) : null;
		for (let r = NR[minR]; r <= NR[maxR]; r++) for (let c = NC[minC]; c <= NC[maxC]; c++) {
			if (rows[r][c] !== ch) continue;
			rows[r][c] = filler || under(rows, c, r);
		}
		for (const [c, r] of comp) rows[NR[minR] + (r - minR)][NC[minC] + (c - minC)] = ch;
	}
}

export const CARTE = rows.map((row) => row.join(''));
export { OC, OR };
export const oldKey = (c, r) => OC[c] + ',' + OR[r];

const at1 = (c, r) => (c < 0 || r < 0 || c >= W1 || r >= H1 ? 'B' : rows[r][c]);
// Position du plan → position agrandie. Avec l'autre coordonnée, un point posé contre un mur
// (affiche, panneau) suit la face du mur, qui a pu glisser d'une case.
export function nx(x, z) {
	const b = Math.round(x);
	if (z !== undefined && Math.abs(x - b) < 0.08 && b > 0 && b < W0) {
		const r = NR[Math.max(0, Math.min(H0 - 1, Math.floor(z)))];
		for (let k = NC[b - 1] + 1; k <= NC[b]; k++) if (wallish(at1(k - 1, r)) !== wallish(at1(k, r))) return k + (x - b);
		return NC[b] + (x - b);
	}
	const c = Math.max(0, Math.min(W0 - 1, Math.floor(x)));
	return NC[c] + (x - c);
}
export function nz(z, x) {
	const b = Math.round(z);
	if (x !== undefined && Math.abs(z - b) < 0.08 && b > 0 && b < H0) {
		const c = NC[Math.max(0, Math.min(W0 - 1, Math.floor(x)))];
		for (let k = NR[b - 1] + 1; k <= NR[b]; k++) if (wallish(at1(c, k - 1)) !== wallish(at1(c, k))) return k + (z - b);
		return NR[b] + (z - b);
	}
	const r = Math.max(0, Math.min(H0 - 1, Math.floor(z)));
	return NR[r] + (z - r);
}
