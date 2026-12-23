// Habillage de la carte agrandie : tout ce qu'une ville abandonnée laisse traîner.
// Rue : poubelles, sacs, fûts, caisses, pneus, jantes, bidons, barrières, bancs, bouches
// d'incendie, cabine, plaques d'égout, lampadaires ; façades : climatiseurs, coffrets,
// caméras, projecteurs, appliques. Garage : étagères, servantes, compresseur, poste à
// souder, groupe électrogène, outils. Clinique : lits, fauteuil roulant, béquilles,
// tiroirs, trousses. Diner : tabourets de bar, chariot, tables. Logements : fauteuils,
// canapés, tables, buffets, cuisinière, radio, cadres, horloges.
// Modèles CC0 de Poly Haven (assets/decor3d). Rien ne sert au jeu : ce n'est que du décor.
// Les places sont tirées une fois (graine fixe) avant le calcul des chemins ; un objet qui
// bloque n'est gardé que s'il ne coupe aucun passage.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { softDot } from './textures.js';

// f : fichier ; h : hauteur imposée (sinon taille réelle du modèle) ; hh : hauteur pour les
// tirs et la vue (objets qui bloquent) ; solid : bloque la case ; span : 2 cases le long du
// mur ; mount : accroché au mur à la hauteur y ; lay : couché ; fall : peut être renversé ;
// glow : lampe (position relative de l'ampoule dans la boîte du modèle).
const PROPS3D = {
	// --- rue
	trash: { f: 'metal_trash_can', h: 0.98, solid: true },
	trashbag: { f: 'trashbag' },
	barrel: { f: 'barrel_01', h: 0.9, solid: true },
	barrel2: { f: 'barrel_02', solid: true, hh: 0.9 },
	barrel3: { f: 'barrel_03', solid: true, hh: 0.93 },
	stove: { f: 'barrel_stove', solid: true, hh: 0.86 },
	utility: { f: 'utility_box_02', h: 1.15, solid: true },
	utility1: { f: 'utility_box_01', solid: true, hh: 1.12 },
	box: { f: 'cardboard_box_01', h: 0.34 },
	tyre: { f: 'old_tyre', h: 0.6, lay: true },
	rim1: { f: 'rusted_wheel_rim_01', lay: true },
	rim2: { f: 'rusted_wheel_rim_02', lay: true },
	crate: { f: 'wooden_crate_01', h: 0.35 },
	crate2: { f: 'wooden_crate_02' },
	pcrate1: { f: 'plastic_crate_01' },
	pcrate2: { f: 'plastic_crate_02' },
	pcrate3: { f: 'plastic_crate_03' },
	jerry: { f: 'plastic_jerrycan' },
	jerrym: { f: 'metal_jerrycan' },
	jerryg: { f: 'metal_jerrycan_green' },
	propane: { f: 'propane_tank' },
	lpg: { f: 'small_lpg_tank' },
	cement: { f: 'cement_bag' },
	hydrant: { f: 'fire_hydrant', solid: true, hh: 0.8 },
	bench: { f: 'modular_street_seating', solid: true, span: 2, hh: 0.73 },
	barrier: { f: 'concrete_road_barrier', solid: true, span: 2, hh: 0.83 },
	barrier2: { f: 'concrete_road_barrier_02', solid: true, span: 2, hh: 1.1 },
	bat: { f: 'baseball_bat', lay: true },
	spray2: { f: 'spray_paint_bottles_02' },
	boombox: { f: 'boombox' },
	extinguisher: { f: 'korean_fire_extinguisher_01' },
	pole: { f: 'street_lamp_01', solid: true, hh: 3.8, glow: [0.5, 0.95, 0.5] },
	// --- façades et murs intérieurs
	aircon: { f: 'exterior_aircon_unit', h: 0.9, mount: true, y: 2.5 },
	power: { f: 'power_box_01', h: 0.5, mount: true, y: 1.45 },
	camera: { f: 'security_camera_01', h: 0.3, mount: true, y: 2.9 },
	camera2: { f: 'security_camera_02', mount: true, y: 2.9 },
	seclight: { f: 'security_light', mount: true, y: 3.0 },
	walllamp: { f: 'industrial_wall_lamp', mount: true, y: 2.4, glow: [0.5, 0.35, 0.8] },
	lantern: { f: 'street_lamp_02', mount: true, y: 2.6, glow: [0.5, 0.2, 0.9] },
	alarm: { f: 'fire_alarm', mount: true, y: 1.6 },
	clock: { f: 'wall_clock', mount: true, y: 2.0 },
	payphone: { f: 'korean_public_payphone_01', mount: true, y: 1.05 },
	picture: { f: 'hanging_picture_frame_01', mount: true, y: 1.2 },
	dart: { f: 'dartboard', mount: true, y: 1.5 },
	// --- garage
	shelves: { f: 'steel_frame_shelves_01', h: 1.9, solid: true },
	shelves2: { f: 'steel_frame_shelves_02', solid: true, hh: 2.1 },
	shelves3: { f: 'steel_frame_shelves_03', solid: true, span: 2, hh: 2.2 },
	chest: { f: 'metal_tool_chest', solid: true, hh: 0.5 },
	cart: { f: 'tool_cart', solid: true, span: 2, hh: 0.96 },
	generator: { f: 'portable_generator', solid: true, hh: 0.6 },
	welder: { f: 'portable_welding_cart', solid: true, hh: 1.5 },
	compressor: { f: 'old_military_compressor', solid: true, span: 2, hh: 1.2 },
	truck: { f: 'hand_truck' },
	toolbox: { f: 'metal_toolbox' },
	oiltin: { f: 'oil_tin' },
	oilcan: { f: 'small_oil_can_01' },
	cleaner: { f: 'cleaner_tin_01' },
	spray: { f: 'spray_paint_bottles' },
	sledge: { f: 'sledgehammer_01', lay: true },
	crowbar: { f: 'crowbar_01', lay: true },
	wrench: { f: 'pipe_wrench', lay: true },
	gallon: { f: 'plastic_bottle_gallon' },
	broom: { f: 'plastic_broom' },
	ladder: { f: 'ladder_sectioned_01' },
	// --- clinique
	school: { f: 'schoolchair_01', h: 0.95, fall: true },
	wet: { f: 'wetfloorsign_01', h: 0.63 },
	tv: { f: 'television_01', h: 0.46 },
	chair: { f: 'plastic_monobloc_chair_01', h: 0.86, fall: true },
	medbox: { f: 'medical_box' },
	wheelchair: { f: 'wheelchair_01', solid: true, hh: 1.1 },
	crutches: { f: 'vintage_crutches_01' },
	drawer: { f: 'drawer_cabinet', solid: true, hh: 1.88 },
	side: { f: 'side_table_01' },
	container: { f: 'industrial_pastic_container' },
	clipboard: { f: 'clipboard' },
	bed: { f: 'old_bed_frame', solid: true, span: 2, hh: 0.7 },
	// --- diner
	barchair: { f: 'bar_chair_round_01', fall: true },
	coffeecart: { f: 'CoffeeCart_01', solid: true, span: 2, hh: 1.2 },
	rtable: { f: 'round_wooden_table_01', solid: true, span: 2, hh: 0.8 },
	wine: { f: 'wine_bottles_01' },
	jug: { f: 'jug_01' },
	// --- logements
	armchair: { f: 'ArmChair_01', solid: true, hh: 1.0 },
	sofa: { f: 'Sofa_01', solid: true, span: 2, hh: 0.8 },
	wchair: { f: 'WoodenChair_01', h: 0.95, fall: true },
	pchair: { f: 'painted_wooden_chair_01', fall: true },
	wtable: { f: 'WoodenTable_01', solid: true, span: 2, hh: 0.55 },
	shelf: { f: 'Shelf_01', solid: true, hh: 2.0 },
	tv2: { f: 'television_02' },
	night: { f: 'ClassicNightstand_01' },
	bookshelf: { f: 'wooden_bookshelf_worn', solid: true, span: 2, hh: 2.0 },
	cabinet: { f: 'painted_wooden_cabinet', solid: true, span: 2, hh: 1.5 },
	rocking: { f: 'Rockingchair_01', solid: true, hh: 1.0 },
	radio: { f: 'vintage_radio_transceiver' },
	estove: { f: 'electric_stove', solid: true, hh: 0.88 },
	basket: { f: 'wicker_basket_01' },
	lamp: { f: 'desk_lamp_arm_01' },
	frame: { f: 'standing_picture_frame_01' },
	// --- sous-station
	flood: { f: 'flood_lights', solid: true, hh: 2.3 },
	mcrate: { f: 'old_military_crate' },
	wcrate: { f: 'wooden_military_crate', span: 2 },
	ammo: { f: 'ammo_box' },
	manhole: { f: 'water_manhole_cover' },
	// --- Sketchfab (CC-BY, auteurs dans le README) : hauteurs imposées, les unités varient
	car: { f: 'sf_car', h: 1.45, open: [2, 4] },
	car2: { f: 'sf_car_2', h: 1.4, open: [2, 4], dropGround: true },
	dumpster: { f: 'sf_dumpster', h: 1.3, solid: true, span: 2, hh: 1.3 },
	cone: { f: 'sf_cone', h: 0.7 },
	stop: { f: 'sf_stop', h: 2.4, solid: true, hh: 2.4 },
	tlight: { f: 'sf_tlight', h: 3.0, solid: true, hh: 3.0 },
	meter: { f: 'sf_meter', h: 1.35, solid: true, hh: 1.35 },
	mailbox: { f: 'sf_mailbox', h: 1.2, solid: true, hh: 1.2 },
	newsbox: { f: 'sf_newsbox', h: 1.1, solid: true, hh: 1.1 },
	vending: { f: 'sf_vending', h: 1.85, solid: true, hh: 1.85 },
	busstop: { f: 'sf_busstop', h: 2.5, solid: true, span: 3, deep: 2, hh: 2.5 },
	scart: { f: 'sf_cart', h: 1.0 },
	bike: { f: 'sf_bike', h: 1.0 },
	pallet: { f: 'sf_pallet', h: 0.15 },
	sandbags: { f: 'sf_sandbags', h: 0.35 },
	booth: { f: 'sf_booth', h: 2.3, solid: true, hh: 2.3 },
	transformer: { f: 'sf_transformer', h: 1.8, solid: true, span: 2, deep: 2, hh: 1.8 },
	spool: { f: 'sf_spool', h: 0.8, solid: true, hh: 0.8 },
	mattress: { f: 'sf_mattress', h: 0.6, span: 2 },
	atm: { f: 'sf_atm', h: 1.6, solid: true, hh: 1.6 },
	fridge: { f: 'sf_fridge', h: 1.7, solid: true, hh: 1.7 },
	washer: { f: 'sf_washer', h: 0.9, solid: true, hh: 0.9 },
	toilet: { f: 'sf_toilet', h: 0.8, solid: true, hh: 0.8 },
	sink: { f: 'sf_sink', h: 0.9 },
	bathtub: { f: 'sf_bathtub', h: 0.6, solid: true, span: 2, hh: 0.6 },
	desk: { f: 'sf_desk', h: 0.78, solid: true, span: 2, hh: 0.78 },
	monitor: { f: 'sf_monitor', h: 0.4 },
	filing: { f: 'sf_filing', h: 1.3, solid: true, hh: 1.3 },
	hbed: { f: 'sf_hbed', h: 2.1, solid: true, span: 2, hh: 1.0 },
	iv: { f: 'sf_iv', h: 1.9 },
	gurney: { f: 'sf_gurney', h: 0.45, span: 2 },
	medcab: { f: 'sf_medcab', h: 1.1, solid: true, hh: 1.1 },
	dinerbooth: { f: 'sf_dinerbooth', h: 1.1, solid: true, span: 2, hh: 1.1 },
	jukebox: { f: 'sf_jukebox', h: 1.6, solid: true, hh: 1.6 },
	counter: { f: 'sf_counter', h: 1.0, solid: true, span: 2, hh: 1.0 },
	bunk: { f: 'sf_bunk', h: 1.7, solid: true, span: 2, hh: 1.7 },
	jack: { f: 'sf_jack', h: 1.2 },
	engine: { f: 'sf_engine', h: 0.8, solid: true, hh: 0.8 },
	workbench: { f: 'sf_workbench', h: 1.9, solid: true, span: 2, hh: 1.9 },
	hosebox: { f: 'sf_hydrantb', h: 0.8, mount: true, y: 1.3 },
	gascan: { f: 'sf_gascan', h: 0.4 },
	fan: { f: 'sf_fan', h: 0.35 },
	radiator: { f: 'sf_radiator', h: 0.8 },
	locker: { f: 'sf_locker', h: 1.9, solid: true, hh: 1.9, noturn: true, maxD: 1.4 },
};
// ajouts Sketchfab par zone
const EXTRA = {
	street: [['dumpster', 1.2], ['cone', 1], ['stop', 0.5], ['tlight', 0.4], ['meter', 0.6], ['mailbox', 0.5], ['newsbox', 0.6], ['vending', 0.5],
		['busstop', 0.3], ['scart', 0.7], ['bike', 0.6], ['pallet', 1], ['sandbags', 0.5], ['booth', 0.4], ['spool', 0.4], ['mattress', 0.6],
		['atm', 0.3], ['gascan', 0.6], ['fridge', 0.3], ['washer', 0.2]],
	garage: [['jack', 1], ['engine', 1], ['workbench', 1], ['pallet', 1], ['gascan', 1.5], ['fan', 0.6], ['spool', 0.5], ['locker', 0.8]],
	clinic: [['hbed', 2], ['iv', 2], ['gurney', 1.5], ['medcab', 1.5], ['filing', 1], ['desk', 0.8], ['monitor', 0.8], ['sink', 1], ['toilet', 0.5],
		['locker', 0.6], ['radiator', 0.8]],
	diner: [['dinerbooth', 2.5], ['jukebox', 0.7], ['counter', 1.2], ['fridge', 1], ['sink', 0.6], ['vending', 0.6]],
	hut: [['fridge', 1], ['washer', 1], ['toilet', 0.7], ['sink', 0.8], ['bathtub', 0.7], ['desk', 0.7], ['monitor', 0.6], ['bunk', 0.8],
		['mattress', 1], ['radiator', 1], ['filing', 0.4]],
	sub: [['transformer', 1.5], ['spool', 1.5], ['sandbags', 1], ['pallet', 1], ['cone', 1], ['jack', 0.5], ['gascan', 0.8], ['fan', 0.4], ['locker', 0.6]],
};
const EXTRA_MOUNTS = { street: [['hosebox', 0.6]], clinic: [['hosebox', 1]], garage: [['hosebox', 0.8]], diner: [['hosebox', 0.5]] };

// ce qu'on pose contre les murs, par zone (poids relatifs)
const KITS = {
	street: [['trash', 4], ['trashbag', 5], ['barrel', 2], ['barrel2', 1.5], ['barrel3', 1], ['stove', 0.6], ['utility', 1.5], ['utility1', 1],
		['box', 3], ['tyre', 3], ['rim1', 1], ['rim2', 1], ['crate', 1.5], ['crate2', 1], ['pcrate1', 1], ['pcrate2', 1], ['pcrate3', 0.6],
		['jerry', 0.8], ['jerrym', 0.6], ['propane', 0.6], ['cement', 0.8], ['hydrant', 0.8], ['bench', 0.9], ['barrier', 0.8], ['barrier2', 0.6],
		['bat', 0.3], ['spray2', 0.4], ['boombox', 0.25], ['extinguisher', 0.25], ['pole', 0.9]],
	garage: [['shelves', 3], ['shelves2', 2], ['shelves3', 1], ['chest', 2], ['cart', 1], ['generator', 1], ['welder', 0.8], ['compressor', 0.6],
		['barrel', 3], ['barrel2', 1], ['tyre', 4], ['rim1', 1.5], ['rim2', 1], ['crate', 2], ['box', 2], ['jerrym', 1.5], ['jerryg', 1], ['lpg', 1],
		['oiltin', 1], ['oilcan', 1], ['cleaner', 0.8], ['spray', 0.8], ['truck', 0.8], ['toolbox', 1], ['sledge', 0.6], ['crowbar', 0.6],
		['wrench', 0.6], ['gallon', 0.8], ['broom', 0.6], ['ladder', 0.6]],
	clinic: [['school', 3], ['wet', 1.5], ['shelves2', 1.5], ['box', 2.5], ['tv', 0.8], ['chair', 1.5], ['medbox', 2], ['wheelchair', 1],
		['crutches', 1], ['drawer', 1.5], ['side', 1], ['container', 1], ['clipboard', 1], ['bed', 2], ['trashbag', 1], ['extinguisher', 0.6]],
	diner: [['chair', 2], ['barchair', 4], ['coffeecart', 0.8], ['rtable', 1.2], ['trash', 1.5], ['box', 1.5], ['tv', 0.6], ['wine', 1],
		['jug', 0.8], ['trashbag', 1.5], ['pcrate2', 1]],
	sub: [['barrel', 3], ['barrel3', 1], ['crate', 2], ['crate2', 1], ['utility', 2], ['utility1', 1.5], ['tyre', 1], ['propane', 1], ['generator', 1],
		['barrier', 1], ['flood', 0.8], ['toolbox', 1], ['truck', 0.6], ['mcrate', 1], ['wcrate', 1], ['ammo', 0.5], ['jerrym', 1], ['cement', 1]],
	hut: [['armchair', 1.5], ['sofa', 1.5], ['wchair', 1.5], ['pchair', 1.5], ['wtable', 1], ['shelf', 1.5], ['tv', 0.8], ['tv2', 0.8], ['night', 1.5],
		['bookshelf', 1], ['cabinet', 1], ['rocking', 0.8], ['radio', 0.8], ['estove', 0.8], ['basket', 1], ['lamp', 0.6], ['frame', 0.6],
		['box', 2], ['trashbag', 1], ['chair', 1]],
};
// Affiches et panneaux en image (assets/decor/tex) : par zone, taux par case de mur, écart minimal en cases.
const AFFICHE = { f: 'affiche_corvane', w: 0.9, h: 1.35, y: 1.75 };
const AVIS = { f: 'avis_disparition', w: 0.42, h: 0.64, y: 1.5, tilt: 0.14 };
const LOGO = { f: 'corvane_logo', w: 0.9, h: 0.9, y: 2.6, tilt: 0, rough: 0.4, glow: 0.22 };
const AFFICHES = {
	street: { rate: 0.08, gap: 6, list: [AFFICHE, AFFICHE, AFFICHE, AVIS, AVIS, LOGO] },
	diner: { rate: 0.12, gap: 9, first: { f: 'menu_diner', w: 0.75, h: 1.02, y: 1.45, tilt: 0.02, rough: 0.95 }, list: [AVIS, AFFICHE] },
	clinic: { rate: 0.02, gap: 12, list: [AVIS], wall: '#' },
	garage: { rate: 0.03, gap: 10, list: [AFFICHE, AVIS] },
	sub: { rate: 0.05, gap: 10, list: [LOGO] },
};

const MOUNTS = {
	street: [['aircon', 3], ['power', 3], ['camera', 1], ['camera2', 1], ['seclight', 1.2], ['walllamp', 1.2], ['lantern', 1.4], ['alarm', 0.6], ['payphone', 0.5]],
	garage: [['power', 2], ['walllamp', 2], ['alarm', 1], ['clock', 0.6]],
	clinic: [['alarm', 1.5], ['clock', 1.5], ['picture', 1.5], ['power', 0.6]],
	diner: [['clock', 2], ['picture', 1.5], ['dart', 1.2], ['walllamp', 1]],
	sub: [['power', 3], ['seclight', 2], ['camera2', 1], ['walllamp', 1]],
	hut: [['clock', 1.5], ['picture', 3], ['dart', 0.8], ['walllamp', 0.6]],
};
for (const z in EXTRA) KITS[z].push(...EXTRA[z]);
for (const z in EXTRA_MOUNTS) MOUNTS[z].push(...EXTRA_MOUNTS[z]);
const LAMP_POOL = 6;   // vraies lumières prêtées aux petits lampadaires (s'ajoutent aux 30 de la carte)
const MOUNT_RATE = { street: 0.08, garage: 0.07, clinic: 0.07, diner: 0.08, sub: 0.08, hut: 0.09 };
const DENSITY = { street: 0.36, garage: 0.5, clinic: 0.45, diner: 0.4, sub: 0.3, hut: 0.5 };
// détritus au milieu des sols (rotation libre, ne bloquent rien)
const LITTER = {
	street: ['trashbag', 'trashbag', 'box', 'cement', 'pcrate2', 'spray2', 'rim2', 'bat', 'jerry', 'tyre'],
	garage: ['rim1', 'jerrym', 'oiltin', 'wrench', 'crowbar', 'box', 'cleaner', 'spray'],
	clinic: ['clipboard', 'medbox', 'box', 'trashbag', 'crutches'],
	diner: ['box', 'trashbag', 'wine', 'jug'],
	sub: ['cement', 'box', 'ammo', 'jerrym', 'tyre'],
	hut: ['box', 'basket', 'frame', 'trashbag'],
};
const LITTER_RATE = { street: 0.03, garage: 0.05, clinic: 0.04, diner: 0.035, sub: 0.03, hut: 0.05 };

function rng(seed) {
	let s = seed >>> 0;
	return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (R, list) => {
	let tot = 0;
	for (const [, w] of list) tot += w;
	let x = R() * tot;
	for (const [k, w] of list) { x -= w; if (x <= 0) return k; }
	return list[0][0];
};

export const decorMethods = {
	_decor() {
		const R = rng(7331), W = this.W, H = this.H;
		const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
		const key = (c, r) => c + ',' + r;
		const isFloor = (c, r) => { const ch = this.at(c, r); return ch === '.' || ch === ','; };
		const isWall = (c, r) => this.at(c, r) === 'B' || this.at(c, r) === '#';
		// cases à laisser libres : portes, objets, interactions, départ (et leurs abords)
		const keep = new Uint8Array(W * H);
		for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
			const ch = this.at(c, r);
			if (ch === '.' || ch === ',' || ch === 'B' || ch === '#') continue;
			const rad = ch === 'P' || 'D123'.includes(ch) ? 2 : 1;
			for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
				const cc = c + x, rr = r + y;
				if (cc >= 0 && rr >= 0 && cc < W && rr < H) keep[rr * W + cc] = 1;
			}
		}
		const used = new Set();
		const free = (c, r) => isFloor(c, r) && !keep[r * W + c] && !this.solid.has(key(c, r)) && !used.has(key(c, r));
		// passage : nombre de cases accessibles depuis le départ
		const passable = (c, r) => { const ch = this.at(c, r); return !(isWall(c, r) || (ch !== 'D' && ch !== '1' && ch !== '2' && ch !== '3' && this.blocked(c, r))); };
		const reach = () => {
			const seen = new Uint8Array(W * H), st = [this.start ? [Math.floor(this.start.x), Math.floor(this.start.z)] : null].filter(Boolean);
			let n = 0;
			for (const [c, r] of st) seen[r * W + c] = 1;
			while (st.length) {
				const [c, r] = st.pop();
				n++;
				for (const [dx, dy] of DIRS) {
					const x = c + dx, y = r + dy;
					if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x] || !passable(x, y)) continue;
					seen[y * W + x] = 1;
					st.push([x, y]);
				}
			}
			return n;
		};
		let base = reach();
		const zone = (c, r) => {
			const reg = this.region(c, r);
			if (reg === 'sub') return this.at(c, r) === ',' ? 'hut' : 'sub';
			if (reg === 'street' && this.at(c, r) === ',') return 'hut';
			return reg;
		};
		// bloquer des cases sans couper le passage ; sinon tout est annulé
		const tryBlock = (list, hh) => {
			for (const [c, r] of list) this.solid.add(key(c, r));
			const n = reach();
			if (n !== base - list.length) { for (const [c, r] of list) this.solid.delete(key(c, r)); return false; }
			base = n;
			for (const [c, r] of list) this.heights[r * W + c] = Math.max(this.heights[r * W + c], hh);
			return true;
		};
		const frontFree = (c, r, wall) => [1, 2].every((k) => isFloor(c - wall[0] * k, r - wall[1] * k) && !this.solid.has(key(c - wall[0] * k, r - wall[1] * k)));
		this.decorPlan = [];
		const cells = [];
		for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) if (free(c, r)) cells.push([c, r]);
		for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
		const lamps = [];
		// éclairage des rues d'abord : une lanterne murale ou un lampadaire tous les 10 m environ
		for (const [c, r] of cells) {
			if (!free(c, r) || zone(c, r) !== 'street') continue;
			const wall = DIRS.find(([dx, dy]) => this.at(c + dx, r + dy) === 'B');
			if (!wall || lamps.some(([x, y]) => (x - c) ** 2 + (y - r) ** 2 < 100)) continue;
			let id = R() < 0.55 ? 'lantern' : 'pole';
			if (id === 'pole' && !(frontFree(c, r, wall) && tryBlock([[c, r]], PROPS3D.pole.hh))) id = 'lantern';
			lamps.push([c, r]);
			used.add(key(c, r));
			this.decorPlan.push({ id, c, r, wall, lit: R() < 0.65 });
		}
		// affiches et panneaux en image, collés aux murs (voir AFFICHES)
		this.posterPlan = [];
		const posters = [];
		for (const [c, r] of cells) {
			if (!free(c, r)) continue;
			const z = zone(c, r);
			const A = AFFICHES[z];
			if (!A || R() > A.rate) continue;
			const wall = DIRS.find(([dx, dy]) => this.at(c + dx, r + dy) === (A.wall || 'B'));
			if (!wall || posters.some(([x, y]) => (x - c) ** 2 + (y - r) ** 2 < A.gap * A.gap)) continue;
			const it = A.first && !this.posterPlan.some((q) => q.f === A.first.f) ? A.first : A.list[Math.floor(R() * A.list.length)];
			posters.push([c, r]);
			used.add(key(c, r));
			this.posterPlan.push({ ...it, c, r, wall, tilt: (R() - 0.5) * (it.tilt ?? 0.06), dx: (R() - 0.5) * 0.4 });
		}
		for (const [c, r] of cells) {
			if (!free(c, r)) continue;
			const wall = DIRS.find(([dx, dy]) => isWall(c + dx, r + dy));
			if (!wall) continue;
			const z = zone(c, r);
			// au mur : climatiseurs, coffrets, caméras, appliques, cadres, horloges
			if (R() < (MOUNT_RATE[z] || 0.05)) {
				const id = pick(R, MOUNTS[z] || MOUNTS.street);
				if (PROPS3D[id].glow && lamps.some(([x, y]) => (x - c) ** 2 + (y - r) ** 2 < 49)) continue;
				if (PROPS3D[id].glow) lamps.push([c, r]);
				this.decorPlan.push({ id, c, r, wall, lit: R() < 0.6 });
				continue;
			}
			if (R() > (DENSITY[z] || 0.12)) continue;
			let id = pick(R, KITS[z] || KITS.street);
			let P = PROPS3D[id];
			if (P.glow) {
				// lampadaires espacés d'au moins 9 m
				if (lamps.some(([x, y]) => (x - c) ** 2 + (y - r) ** 2 < 81)) { id = 'trashbag'; P = PROPS3D[id]; } else lamps.push([c, r]);
			}
			const side = [wall[1], wall[0]];
			let cells2 = [[c, r]];
			if (P.span > 1) {
				for (let i = 1; i < P.span; i++) {
					const c2 = c + side[0] * i, r2 = r + side[1] * i;
					if (free(c2, r2) && isWall(c2 + wall[0], r2 + wall[1])) cells2.push([c2, r2]);
				}
				if (cells2.length < P.span) { id = 'box'; P = PROPS3D[id]; cells2 = [[c, r]]; }
			}
			if (P.deep > 1) {
				const front = cells2.map(([x, y]) => [x - wall[0], y - wall[1]]);
				if (front.every(([x, y]) => free(x, y))) cells2.push(...front);
				else { id = 'box'; P = PROPS3D[id]; cells2 = [[c, r]]; }
			}
			if (P.solid) {
				// garder au moins deux cases libres devant
				const ok = cells2.every(([x, y]) => frontFree(x - (P.deep > 1 ? wall[0] : 0), y - (P.deep > 1 ? wall[1] : 0), wall)) && tryBlock(cells2, P.hh || P.h || 1);
				if (!ok) { id = z === 'street' ? 'trashbag' : 'box'; P = PROPS3D[id]; cells2 = [[c, r]]; }
			}
			for (const [x, y] of cells2) used.add(key(x, y));
			const n2 = (P.span || 1) - 1;
			const mid = cells2.length > 1 ? [c + side[0] * n2 / 2, r + side[1] * n2 / 2] : [c, r];
			this.decorPlan.push({ id, c: mid[0], r: mid[1], wall, fallen: P.fall && R() < 0.3, lit: R() < 0.6 });
			// petits objets autour des gros : cartons, sacs, pneus, bidons au pied
			if (P.solid && R() < 0.5) {
				const c2 = c - side[0], r2 = r - side[1];
				const small = z === 'garage' ? ['tyre', 'jerrym', 'oiltin', 'box'] : z === 'street' ? ['box', 'trashbag', 'tyre', 'pcrate2'] : z === 'hut' ? ['box', 'basket', 'frame'] : ['box', 'trashbag'];
				if (free(c2, r2) && isWall(c2 + wall[0], r2 + wall[1])) {
					used.add(key(c2, r2));
					this.decorPlan.push({ id: small[Math.floor(R() * small.length)], c: c2, r: r2, wall });
				}
			}
		}
		// voitures abandonnées sur la chaussée : rectangle 2 x 4 libre, loin des murs
		let cars = 0;
		for (const [c, r] of cells) {
			if (cars >= 10 || zone(c, r) !== 'street' || R() > 0.05) continue;
			const alongX = R() < 0.5, w = alongX ? 4 : 2, h = alongX ? 2 : 4;
			const rect = [];
			let ok = true;
			for (let y = -1; y <= h && ok; y++) for (let x = -1; x <= w; x++) {
				const cc = c + x, rr = r + y, inside = x >= 0 && y >= 0 && x < w && y < h;
				if (inside ? !(free(cc, rr) && this.at(cc, rr) === '.') : isWall(cc, rr)) { ok = false; break; }
				if (inside) rect.push([cc, rr]);
			}
			if (!ok || !tryBlock(rect, 1.4)) continue;
			for (const [x, y] of rect) used.add(key(x, y));
			cars++;
			this.decorPlan.push({ id: R() < 0.5 ? 'car' : 'car2', c: c + (w - 1) / 2, r: r + (h - 1) / 2, wall: [0, -1], car: true, alongX });
		}
		// détritus
		for (const [c, r] of cells) {
			if (!free(c, r)) continue;
			const z = zone(c, r);
			if (R() > (LITTER_RATE[z] || 0.03)) continue;
			const L = LITTER[z] || LITTER.street;
			used.add(key(c, r));
			this.decorPlan.push({ id: L[Math.floor(R() * L.length)], c: c + (R() - 0.5) * 0.4, r: r + (R() - 0.5) * 0.4, wall: [0, -1], flat: true });
		}
		// plaques d'égout au milieu de la chaussée
		for (const [c, r] of cells) {
			if (zone(c, r) !== 'street' || this.at(c, r) !== '.' || !free(c, r) || R() > 0.014) continue;
			let open = true;
			for (let y = -2; y <= 2 && open; y++) for (let x = -2; x <= 2; x++) if (isWall(c + x, r + y)) { open = false; break; }
			if (open) { used.add(key(c, r)); this.decorPlan.push({ id: 'manhole', c, r, wall: [0, -1], flat: true }); }
		}
		this._decorLoad();
		this._postersLoad();
	},

	_postersLoad() {
		const TL = new THREE.TextureLoader(), mats = {};
		this.posterCount = 0;
		for (const d of this.posterPlan) {
			let m = mats[d.f];
			if (!m) {
				const t = TL.load(`assets/decor/tex/${d.f}.jpg`);
				t.colorSpace = THREE.SRGBColorSpace;
				t.anisotropy = 4;
				m = mats[d.f] = new THREE.MeshStandardMaterial({ map: t, color: d.glow ? 0x606060 : 0xa8a8a8, roughness: d.rough ?? 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
				// enseigne de la compagnie : elle luit, et s'éteindra avec le Réseau
				if (d.glow) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = d.glow; (this.gridMats = this.gridMats || []).push({ m, base: d.glow }); }
			}
			const [dx, dz] = d.wall, side = [dz, dx];
			const p = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), m);
			p.rotation.set(0, Math.atan2(-dx, -dz), 0);
			p.rotateZ(d.tilt);
			p.position.set(d.c + 0.5 + dx * 0.49 + side[0] * d.dx, d.y, d.r + 0.5 + dz * 0.49 + side[1] * d.dx);
			p.receiveShadow = true;
			this.scene.add(p);
			this.posterCount++;
		}
	},

	// Lumières prêtées aux petits lampadaires : une réserve fixe (le nombre de lumières ne change jamais,
	// donc pas de recompilation des matières), donnée aux lampes de rue les plus proches du joueur.
	_lampStep(dt, player) {
		const L = this.decorLamps;
		if (!L || !L.length || !player) return;
		if (!this.lampPool) {
			this.lampPool = [];
			for (let i = 0; i < LAMP_POOL; i++) {
				const light = new THREE.PointLight(0xffa04a, 0, 16, 1.5);   // les réglages des grands lampadaires
				this.scene.add(light);
				this.lampPool.push({ light, lamp: null });
			}
			this.lampT = 0;
		}
		const t = this.t;
		// état de chaque lampe : grésillement, panne générale
		for (const l of L) {
			if (l.dying !== undefined && !l.dead) { l.dying -= dt; if (l.dying <= 0) l.dead = true; }
			let f = 1;
			if (l.dead) f = 0;
			else if (l.dying !== undefined && l.dying < 0.6) f = Math.random() < 0.5 ? 0.1 : 1;
			else if (l.mode === 'buzz') { const q = Math.sin(t * 0.7 + l.ph); f = q > 0.3 ? (Math.random() < 0.3 ? 0.1 : 0.9) : 1; }
			l.f = f;
			l.s.material.opacity = Math.max(0.05, f);
			l.s.visible = f > 0;
		}
		// toutes les 0,3 s : les lampes de rue les plus proches reçoivent une lumière
		this.lampT -= dt;
		if (this.lampT <= 0) {
			this.lampT = 0.3;
			const near = L.filter((l) => l.outdoor && !l.dead && (l.x - player.x) ** 2 + (l.z - player.z) ** 2 < 42 * 42)
				.sort((a, b) => ((a.x - player.x) ** 2 + (a.z - player.z) ** 2) - ((b.x - player.x) ** 2 + (b.z - player.z) ** 2))
				.slice(0, LAMP_POOL);
			for (const slot of this.lampPool) if (slot.lamp && !near.includes(slot.lamp)) slot.lamp.want = false;
			for (const l of near) l.want = true;
			for (const l of near) {
				if (this.lampPool.some((q) => q.lamp === l)) continue;
				const free = this.lampPool.find((q) => !q.lamp || (!q.lamp.want && q.lamp.w <= 0.02));
				if (free) { if (free.lamp) free.lamp.w = 0; free.lamp = l; free.light.position.set(l.x, l.y, l.z); }
			}
		}
		// fondu : la lumière monte ou descend en 0,4 s, la tache au sol factice fait l'inverse
		for (const slot of this.lampPool) {
			const l = slot.lamp;
			if (!l) { slot.light.intensity = 0; continue; }
			l.w = Math.min(1, Math.max(0, l.w + (l.want ? dt : -dt) / 0.4));
			slot.light.intensity = l.base * l.f * l.w;
			if (!l.want && l.w <= 0) slot.lamp = null;
		}
		for (const l of L) l.pool.material.opacity = (l.dead ? 0 : l.f) * (1 - (l.w || 0));
	},

	_decorLoad() {
		const loader = new GLTFLoader();
		const need = [...new Set(this.decorPlan.map((d) => d.id))];
		const R = rng(99);
		const glowMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,230,180,1)', 'rgba(255,150,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffd8a0 });
		const poolMat = new THREE.MeshBasicMaterial({ map: softDot('rgba(255,200,140,0.55)', 'rgba(255,160,80,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0x8a6a48 });
		const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
		this.decorCount = 0;
		for (const id of need) {
			const P = PROPS3D[id];
			loader.load(`assets/decor3d/${P.f.toLowerCase()}.glb`, (g) => {
				// taille et assise : on mesure le modèle, puis on le cale au sol et au centre
				const proto = g.scene;
				// modèles Sketchfab : pas de matériau « sans éclairage », pas d'éclat propre trop fort
				if (P.f.startsWith('sf_')) proto.traverse((o) => {
					if (!o.isMesh) return;
					const fix = (m) => {
						if (m.isMeshBasicMaterial) return new THREE.MeshStandardMaterial({ map: m.map, color: m.color.clone().multiplyScalar(P.open ? 0.55 : 0.8), transparent: m.transparent, alphaTest: m.alphaTest, side: m.side, roughness: 0.8 });
						m = m.clone();
						if (m.color) m.color.multiplyScalar(P.open ? 0.55 : 0.8);
						if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.5);
						if (m.emissive && !m.emissiveMap) m.emissive.setRGB(0, 0, 0);
						if (m.emissiveMap) m.emissiveIntensity = Math.min(m.emissiveIntensity, 0.5);
						return m;
					};
					o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
				});
				// sol fourni avec le modèle : la pièce la plus étalée, retirée
				if (P.dropGround) {
					proto.updateMatrixWorld(true);
					let ground = null, best = 0;
					proto.traverse((o) => {
						if (!o.isMesh) return;
						const z = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
						if (z.x * z.z > best) { best = z.x * z.z; ground = o; }
					});
					if (ground) ground.parent.remove(ground);
				}
				if (P.lay) proto.rotation.x = Math.PI / 2;
				proto.updateMatrixWorld(true);
				let box = new THREE.Box3().setFromObject(proto), size = box.getSize(new THREE.Vector3());
				let k = P.h ? (P.lay ? P.h / Math.max(size.x, size.z) : P.h / size.y) : 1;
				if (!P.h && size.y > 8) k = 0.01;                 // modèle en centimètres
				// le côté long se met le long du mur (voitures : dans l'axe z)
				const turn = P.open ? size.x > size.z : !P.noturn && !P.mount && !P.lay && size.z > size.x * 1.15 && size.z * k > 0.8;
				if (turn) {
					proto.rotation.y = Math.PI / 2;
					proto.updateMatrixWorld(true);
					box = new THREE.Box3().setFromObject(proto); size = box.getSize(new THREE.Vector3());
				}
				// jamais plus large que sa place
				const maxW = P.open ? P.open[0] * 0.95 : (P.span || 1) * 0.96, maxD = P.open ? P.open[1] * 0.98 : P.maxD || (P.deep ? P.deep * 0.95 : P.mount ? 0.9 : 0.92);
				k = Math.min(k, maxW / size.x, maxD / size.z);
				const holder = new THREE.Group();
				holder.add(proto);
				proto.scale.multiplyScalar(k);
				proto.updateMatrixWorld(true);
				const b2 = new THREE.Box3().setFromObject(holder), ctr = b2.getCenter(new THREE.Vector3());
				proto.position.x -= ctr.x; proto.position.z -= ctr.z; proto.position.y -= b2.min.y;
				const sz = b2.getSize(new THREE.Vector3());
				const depth = sz.z;
				const big = sz.x * sz.y * sz.z > 0.05;
				holder.traverse((o) => { if (o.isMesh) { o.castShadow = !P.mount && big; o.receiveShadow = true; } });
				for (const d of this.decorPlan) {
					if (d.id !== id) continue;
					const m = holder.clone();
					const [dx, dz] = d.wall;
					if (d.car) {
						m.rotation.y = (d.alongX ? Math.PI / 2 : 0) + (R() < 0.5 ? Math.PI : 0) + (R() - 0.5) * 0.25;
						m.position.set(d.c + 0.5, 0, d.r + 0.5);
						this.scene.add(m);
						this.decorCount++;
						continue;
					}
					if (d.flat) {
						m.rotation.y = R() * Math.PI * 2;
						m.position.set(d.c + 0.5, id === 'manhole' ? -0.02 : 0, d.r + 0.5);
						this.scene.add(m);
						this.decorCount++;
						continue;
					}
					// dos au mur, un peu de désordre pour ce qui est posé au sol
					const messy = P.mount || P.span || P.glow ? 0 : 1;
					m.rotation.y = Math.atan2(-dx, -dz) + messy * (R() - 0.5) * 0.9;
					const back = 0.5 - (P.mount ? depth / 2 + 0.02 : depth > 0.95 ? depth / 2 + 0.04 : Math.min(0.45, depth / 2 + 0.06));
					m.position.set(d.c + 0.5 + dx * back + messy * (R() - 0.5) * 0.15, P.mount ? P.y : 0, d.r + 0.5 + dz * back + messy * (R() - 0.5) * 0.15);
					if (P.lay && R() < 0.5) m.position.y += 0.005;
					if (d.fallen) { m.rotation.z = Math.PI / 2; m.position.y = 0.3; }
					this.scene.add(m);
					this.decorCount++;
					// lampe : ampoule qui luit et halo au sol ; dehors, une vraie lumière lui est prêtée quand le joueur
					// est proche (voir _lampStep)
					if (P.glow && d.lit) {
						const [gx, gy, gz] = P.glow;
						const loc = new THREE.Vector3(b2.min.x + sz.x * gx - ctr.x, sz.y * gy, b2.min.z + sz.z * gz - ctr.z);
						const s = new THREE.Sprite(glowMat.clone());
						s.position.copy(loc);
						s.scale.setScalar(0.55);
						m.add(s);
						m.updateMatrixWorld(true);
						const wp = s.getWorldPosition(new THREE.Vector3());
						const pool = new THREE.Mesh(poolGeo, poolMat.clone());
						pool.position.set(wp.x, 0.015, wp.z);
						pool.scale.setScalar(Math.min(6, 1.8 + wp.y * 1.2));
						this.scene.add(pool);
						const outdoor = this.floorOf(Math.floor(d.c), Math.floor(d.r)) !== 'in';
						// comme les grands lampadaires : un sur trois grésille
						(this.decorLamps = this.decorLamps || []).push({
							s, pool, outdoor, x: wp.x - dx * 0.35, y: wp.y - 0.15, z: wp.z - dz * 0.35,
							mode: (d.c + d.r) % 3 < 1 ? 'buzz' : 'lamp', ph: R() * 10, w: 0, f: 1,
							// même éclairement au sol qu'un grand lampadaire (38 à 4,8 m), pour une lampe plus basse
							base: 38 * Math.min(1, Math.max(0.35, (wp.y / 4.8) ** 1.5)),
						});
					}
				}
			}, undefined, () => {});
		}
	},
};
