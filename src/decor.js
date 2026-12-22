// Habillage de la carte agrandie : poubelles, fûts, caisses, pneus, armoires électriques,
// climatiseurs et caméras sur les façades, chaises et étagères dans les pièces.
// Modèles CC0 de Poly Haven (assets/decor3d). Rien ne sert au jeu : ce n'est que du décor.
// Les places sont tirées une fois (graine fixe) avant le calcul des chemins ; un objet qui
// bloque n'est gardé que s'il ne coupe aucun passage.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// h : hauteur voulue ; solid : bloque la case ; mount : accroché au mur à la hauteur y ; lay : couché
const PROPS3D = {
	trash: { f: 'metal_trash_can', h: 0.98, solid: true },
	barrel: { f: 'barrel_01', h: 0.9, solid: true },
	utility: { f: 'utility_box_02', h: 1.15, solid: true },
	shelves: { f: 'steel_frame_shelves_01', h: 1.9, solid: true },
	tyre: { f: 'old_tyre', h: 0.6, lay: true },
	box: { f: 'cardboard_box_01', h: 0.34 },
	crate: { f: 'wooden_crate_01', h: 0.35 },
	chair: { f: 'plastic_monobloc_chair_01', h: 0.86 },
	school: { f: 'schoolchair_01', h: 0.95 },
	wet: { f: 'wetfloorsign_01', h: 0.63 },
	tv: { f: 'television_01', h: 0.46 },
	aircon: { f: 'exterior_aircon_unit', h: 0.9, mount: true, y: 2.5 },
	power: { f: 'power_box_01', h: 0.5, mount: true, y: 1.45 },
	camera: { f: 'security_camera_01', h: 0.3, mount: true, y: 2.9 },
};

// ce qu'on pose contre les murs, par zone (poids relatifs)
const KITS = {
	street: [['trash', 4], ['barrel', 3], ['utility', 2], ['box', 3], ['tyre', 3], ['crate', 2]],
	garage: [['shelves', 4], ['barrel', 4], ['tyre', 5], ['crate', 3], ['box', 2]],
	clinic: [['school', 4], ['wet', 2], ['shelves', 2], ['box', 3], ['tv', 1], ['chair', 2]],
	diner: [['chair', 5], ['box', 2], ['tv', 1], ['trash', 2]],
	sub: [['barrel', 3], ['crate', 3], ['utility', 3], ['tyre', 1]],
	hut: [['chair', 2], ['tv', 2], ['box', 2], ['shelves', 2]],
};
const MOUNTS = [['aircon', 3], ['power', 3], ['camera', 1]];
const DENSITY = { street: 0.15, garage: 0.24, clinic: 0.2, diner: 0.16, sub: 0.1, hut: 0.25 };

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
		const free = (c, r) => isFloor(c, r) && !keep[r * W + c] && !this.solid.has(key(c, r));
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
		this.decorPlan = [];
		const cells = [];
		for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) if (free(c, r)) cells.push([c, r]);
		for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
		for (const [c, r] of cells) {
			if (!free(c, r)) continue;
			const wall = DIRS.find(([dx, dy]) => isWall(c + dx, r + dy));
			if (!wall) continue;
			const z = zone(c, r);
			// façades : climatiseurs, coffrets, caméras, sans gêner le passage
			if (z === 'street' && this.at(c + wall[0], r + wall[1]) === 'B' && R() < 0.05) {
				this.decorPlan.push({ id: pick(R, MOUNTS), c, r, wall });
				continue;
			}
			if (R() > (DENSITY[z] || 0.12)) continue;
			let id = pick(R, KITS[z] || KITS.street);
			const P = PROPS3D[id];
			if (P.solid) {
				// garder au moins deux cases libres devant
				const ok = [1, 2].every((k) => isFloor(c - wall[0] * k, r - wall[1] * k) && !this.solid.has(key(c - wall[0] * k, r - wall[1] * k)));
				if (!ok) id = 'box';
				else {
					this.solid.add(key(c, r));
					const n = reach();
					if (n !== base - 1) { this.solid.delete(key(c, r)); id = 'box'; } else { base = n; this.heights[r * W + c] = Math.max(this.heights[r * W + c], P.h); }
				}
			}
			this.decorPlan.push({ id, c, r, wall, fallen: (id === 'chair' || id === 'school') && R() < 0.3 });
			// petits objets autour des gros : cartons au pied d'une poubelle, pneus empilés
			if ((id === 'trash' || id === 'barrel' || id === 'shelves') && R() < 0.5) {
				const side = [wall[1], wall[0]];
				const c2 = c + side[0], r2 = r + side[1];
				if (free(c2, r2) && isWall(c2 + wall[0], r2 + wall[1])) this.decorPlan.push({ id: R() < 0.5 ? 'box' : 'tyre', c: c2, r: r2, wall });
			}
		}
		this._decorLoad();
	},

	_decorLoad() {
		const loader = new GLTFLoader();
		const need = [...new Set(this.decorPlan.map((d) => d.id))];
		const R = rng(99);
		for (const id of need) {
			const P = PROPS3D[id];
			loader.load(`assets/decor3d/${P.f.toLowerCase()}.glb`, (g) => {
				// taille et assise : on mesure le modèle, puis on le cale au sol et au centre
				const proto = g.scene;
				if (P.lay) proto.rotation.x = Math.PI / 2;
				proto.updateMatrixWorld(true);
				const box = new THREE.Box3().setFromObject(proto), size = box.getSize(new THREE.Vector3());
				const k = (P.lay ? P.h / Math.max(size.x, size.z) : P.h / size.y);
				const holder = new THREE.Group();
				holder.add(proto);
				proto.scale.multiplyScalar(k);
				proto.updateMatrixWorld(true);
				const b2 = new THREE.Box3().setFromObject(holder), ctr = b2.getCenter(new THREE.Vector3());
				proto.position.x -= ctr.x; proto.position.z -= ctr.z; proto.position.y -= b2.min.y;
				const depth = (b2.max.z - b2.min.z);
				holder.traverse((o) => { if (o.isMesh) { o.castShadow = !P.mount; o.receiveShadow = true; } });
				for (const d of this.decorPlan) {
					if (d.id !== id) continue;
					const m = holder.clone();
					const [dx, dz] = d.wall;
					// dos au mur, un peu de désordre pour ce qui est posé au sol
					m.rotation.y = Math.atan2(-dx, -dz) + (P.mount ? 0 : (R() - 0.5) * 0.9);
					const back = 0.5 - (P.mount ? depth / 2 + 0.02 : Math.min(0.45, depth / 2 + 0.06));
					m.position.set(d.c + 0.5 + dx * back + (P.mount ? 0 : (R() - 0.5) * 0.15), P.mount ? P.y : 0, d.r + 0.5 + dz * back + (P.mount ? 0 : (R() - 0.5) * 0.15));
					if (P.lay && R() < 0.5) m.position.y += 0.005;
					if (d.fallen) { m.rotation.z = Math.PI / 2; m.position.y = 0.3; }
					this.scene.add(m);
				}
			}, undefined, () => {});
		}
	},
};
