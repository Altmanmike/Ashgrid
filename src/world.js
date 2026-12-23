// Le monde : construit depuis la carte texte (src/carte.js).
// Murs, sols, plafonds, portes, objets, lumières, et les requêtes du jeu
// (collisions, ligne de vue, tirs, chemins des monstres).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARTE, OC, OR, oldKey, nx, nz } from './carte.js';
import { meteoMethods } from './meteo.js';
import { decorMethods } from './decor.js';
import { facadeMethods, TOUR } from './facades.js';
import { loadRealTextures, buildTextures, windowsTexture, signTexture, softDot, flameTexture, fenceTexture, fbm } from './textures.js';
import { ITEMS, DOOR_NEEDS } from './data.js';
import { arenaMethods } from './sousstation.js';
import { carMethods, decoyMesh } from './banalisee.js';

export const H_IN = 3.2;      // hauteur sous plafond
export const H_OUT = 9.0;     // hauteur des façades
const RETRAIT = 0.26;         // recul de la brique derrière les façades en kit
const WALLS = new Set(['B', '#']);
const PROPS = new Set(['c', 'o', 'f', 'S', 'R', 'L', 'X', 'T', 'J', 'Y', 'V']);
const DOORS = new Set(['D', '1', '2', '3']);
const ITEM_CH = {
	a: 'ammo', m: 'heal', l: 'battery', N: 'note',
	t: 'crank_rod', p: 'crank_grip', g: 'crank_pin',
	u: 'fuse_case', w: 'copper', y: 'caps', z: 'crimper', i: 'tape',
	e: 'encoder', j: 'cell', v: 'datacable', b: 'badge', q: 'frag_a', r: 'frag_b', x: 'frag_c',
	k: 'fuse_dead', s: 'cell9v', h: 'visitor', d: 'coax', A: 'hinge', W: 'washers', I: 'screwdriver', U: 'lockerkey', F: 'photo_l', G: 'photo_r',
};

const key = (c, r) => c + ',' + r;

export class World {
	constructor(scene, audio) {
		this.scene = scene;
		this.audio = audio;
		this.g = CARTE;
		this.H = CARTE.length;
		this.W = CARTE[0].length;
		this.doors = [];
		this.doorAt = new Map();
		this.items = [];
		this.lights = [];
		this.fires = [];
		this.enemySpawns = [];
		this.heights = new Float32Array(this.W * this.H);
		this.hidden = new Set();
		this.solid = new Set();   // cases occupées par un meuble créé pour poser un objet
		this.anim = [];          // petites animations (lueurs d'objets, fumée…)
		this.t = 0;
	}

	at(c, r) {
		if (c < 0 || r < 0 || c >= this.W || r >= this.H) return 'B';
		return this.g[r][c];
	}

	region(c, r) {
		// zones décrites en coordonnées du plan (avant agrandissement)
		c = OC[c] ?? c; r = OR[r] ?? r;
		if (c >= 56) return 'sub';
		if (c >= 1 && c <= 18 && r >= 3 && r <= 22) return 'clinic';
		if (c >= 37 && c <= 54 && r >= 3 && r <= 14) return 'garage';
		if (c >= 37 && c <= 54 && r >= 20 && r <= 31) return 'diner';
		return 'street';
	}

	// « in » ou « out » : sol intérieur ou extérieur sous une case.
	floorOf(c, r) {
		const ch = this.at(c, r);
		if (ch === ',') return 'in';
		if (ch === '.') return 'out';
		if (WALLS.has(ch)) return 'wall';
		let inn = 0, out = 0;
		for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
			const n = this.at(c + dx, r + dy);
			if (n === ',') inn++;
			if (n === '.') out++;
		}
		if (DOORS.has(ch)) return out > 0 ? 'out' : 'in';
		return inn > out ? 'in' : 'out';
	}

	build() {
		this.tex = buildTextures();
		const T = this.tex;
		const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, ...o });
		this.M = {
			asphalt: std(T.asphalt),
			brick: std(T.brick),
			concrete: std(T.concrete),
			plaster: std(T.plaster),
			tiles: std(T.tiles),
			garage: std(T.concrete, { color: 0x8a857c }),
			diner: std(T.tiles, { color: 0xb09a80 }),
			ceiling: std(T.ceiling),
			rust: std(T.rust),
		};
		for (const m of Object.values(this.M)) m.shadowSide = THREE.DoubleSide;
		// photos de matières : teintes de nuit, chaussée mouillée qui renvoie les lampadaires
		this.texReady = loadRealTextures(T).then((ok) => {
			if (ok.asphalt) { this.M.asphalt.color.setHex(0x55524f); this.M.asphalt.roughness = 0.55; this.M.asphalt.normalScale.setScalar(1.4); }
			if (ok.brick) this.M.brick.color.setHex(0x8c8682);
			if (ok.plaster) this.M.plaster.color.setHex(0x9aa39c);
			if (ok.concrete) this.M.garage.color.setHex(0x9a958c);
			return ok;
		});
		// hauteurs pour les tirs et la vue
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
			const ch = this.at(c, r);
			let h = 0;
			if (WALLS.has(ch) || DOORS.has(ch)) h = 99;
			else if (ch === 'c') h = 1.45;
			else if (ch === 'o' || ch === 'f' || ch === 'S' || ch === 'R' || ch === 'X') h = 1.0;
			else if (ch === 'T') h = 2.7;
			else if (ch === 'J' || ch === 'Y') h = 1.8;
			this.heights[r * this.W + c] = h;
		}
		// le mur derrière le portail n'est pas dessiné : on voit la sous-station au travers
		for (let c = 0; c < this.W; c++) if (this.at(c, 1) === '3') this.hidden.add(key(c, 0));
		this._floors();
		this._walls();
		this._facades(H_OUT);
		this._ceilings();
		this._doors();
		this._things();
		this._sky();
		this._skyline();
		this._arena();
		this._decals();
		this._dust();
		this._weather();
		this._decor();
		this._nav();
	}

	// --- géométrie ------------------------------------------------------------------

	_floors() {
		const g = new THREE.PlaneGeometry(this.W + 60, this.H + 60);
		g.rotateX(-Math.PI / 2);
		const uv = g.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (this.W + 60) / 4, uv.getY(i) * (this.H + 60) / 4);
		const m = new THREE.Mesh(g, this.M.asphalt);
		m.position.set(this.W / 2, 0, this.H / 2);
		m.receiveShadow = true;
		this.scene.add(m);
		// sols intérieurs par pièce
		const geos = { clinic: [], garage: [], diner: [], sub: [] };
		this._rects((c, r) => this.floorOf(c, r) === 'in' && !WALLS.has(this.at(c, r)) ? this.region(c, r) : null, (reg, c0, r0, w, h) => {
			if (!geos[reg]) return;
			const p = new THREE.PlaneGeometry(w, h);
			p.rotateX(-Math.PI / 2);
			p.translate(c0 + w / 2, 0.003, r0 + h / 2);
			this._worldUV(p, 2, 'y');
			geos[reg].push(p);
		});
		for (const [reg, list] of Object.entries(geos)) {
			if (!list.length) continue;
			const mesh = new THREE.Mesh(mergeGeometries(list), this.M[{ clinic: 'tiles', sub: 'garage' }[reg] || reg]);
			mesh.receiveShadow = true;
			this.scene.add(mesh);
		}
	}

	// UV tirées de la position dans le monde : les textures se raccordent d'un bloc à l'autre.
	_worldUV(geo, tile, axis) {
		const p = geo.attributes.position, uv = geo.attributes.uv;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
			if (axis === 'y') uv.setXY(i, x / tile, z / tile);
			else if (axis === 'x') uv.setXY(i, z / tile, y / tile);
			else uv.setXY(i, x / tile, y / tile);
		}
	}

	// Regroupe les cases voisines de même étiquette en rectangles.
	_rects(label, emit) {
		const used = new Uint8Array(this.W * this.H);
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
			if (used[r * this.W + c]) continue;
			const L = label(c, r);
			if (!L) continue;
			let w = 1;
			while (c + w < this.W && !used[r * this.W + c + w] && label(c + w, r) === L) w++;
			let h = 1;
			outer: while (r + h < this.H) {
				for (let x = 0; x < w; x++) if (used[(r + h) * this.W + c + x] || label(c + x, r + h) !== L) break outer;
				h++;
			}
			for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) used[(r + y) * this.W + c + x] = 1;
			emit(L, c, r, w, h);
		}
	}

	// Murs : seulement les faces visibles, matière choisie selon le côté.
	_walls() {
		const runs = new Map();
		const isWall = (c, r) => WALLS.has(this.at(c, r)) && !this.hidden.has(key(c, r));
		const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
			if (!isWall(c, r)) continue;
			const ch = this.at(c, r);
			dirs.forEach(([dx, dy], di) => {
				const nc = c + dx, nr = r + dy;
				if (nc < 0 || nr < 0 || nc >= this.W || nr >= this.H) return;
				if (isWall(nc, nr)) return;
				const side = this.hidden.has(key(nc, nr)) ? 'out' : this.floorOf(nc, nr);
				let mat, h;
				if (side === 'in') { mat = 'plaster'; h = H_IN; }
				else if (ch === 'B') { mat = 'brick'; h = H_OUT; }
				else { mat = 'concrete'; h = H_IN; }
				const line = dx !== 0 ? c + (dx > 0 ? 1 : 0) : r + (dy > 0 ? 1 : 0);
				const along = dx !== 0 ? r : c;
				const k = `${di}|${mat}|${h}|${line}`;
				if (!runs.has(k)) runs.set(k, []);
				runs.get(k).push(along);
			});
		}
		const geos = {};
		this.facadeRuns = [];
		for (const [k, list] of runs) {
			const [di, mat, h, line] = k.split('|');
			const dir = dirs[+di];
			list.sort((a, b) => a - b);
			let s = 0;
			for (let i = 1; i <= list.length; i++) {
				if (i < list.length && list[i] === list[i - 1] + 1) continue;
				const a0 = list[s], a1 = list[i - 1] + 1;
				// façade habillée par les kits (facades.js) : la brique recule de RETRAIT pour les fenêtres en creux,
				// avec un retour de mur à chaque bout
				const kit = mat === 'brick' && a1 - a0 >= 3;
				const geo = this._face(dir, +line, a0, a1, 0, +h, mat === 'brick' ? 2 : 3, kit ? -RETRAIT : 0);
				(geos[mat] = geos[mat] || []).push(geo);
				if (kit) {
					this.facadeRuns.push({ dir, line: +line, a0, a1 });
					const [ddx, ddz] = dir, lo = Math.min(+line, +line - (ddx || ddz) * RETRAIT), hi = Math.max(+line, +line - (ddx || ddz) * RETRAIT);
					const ends = ddx !== 0 ? [[[0, -1], a0], [[0, 1], a1]] : [[[-1, 0], a0], [[1, 0], a1]];
					for (const [n, at] of ends) geos[mat].push(this._face(n, at, lo, hi, 0, +h, 2));
				}
				s = i;
			}
		}
		for (const [mat, list] of Object.entries(geos)) {
			const mesh = new THREE.Mesh(mergeGeometries(list), this.M[mat]);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			this.scene.add(mesh);
		}
	}

	// Une face verticale : dir = normale (dx, dz), sur la ligne x ou z = line, de a0 à a1.
	_face(dir, line, a0, a1, y0, y1, tile, off = 0) {
		const [dx, dz] = dir;
		let A, B;
		if (dx !== 0) {
			const x = line + dx * off;
			// vue depuis +x, la droite est -z
			A = dx > 0 ? [x, a1] : [x, a0];
			B = dx > 0 ? [x, a0] : [x, a1];
		} else {
			const z = line + dz * off;
			A = dz > 0 ? [a0, z] : [a1, z];
			B = dz > 0 ? [a1, z] : [a0, z];
		}
		const pos = [A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]];
		const u0 = dx !== 0 ? A[1] * -dx : A[0] * dz;
		const len = a1 - a0;
		const uv = [u0 / tile, y0 / tile, (u0 + len) / tile, y0 / tile, (u0 + len) / tile, y1 / tile, u0 / tile, y1 / tile];
		const n = [dx, 0, dz];
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		g.setIndex([0, 1, 2, 0, 2, 3]);
		return g;
	}

	// Fenêtres des façades : vitres sombres, planches, quelques lueurs.
	_windows() {
		const glass = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.08, metalness: 0.6 });
		const board = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, color: 0x7a6a55, roughness: 0.9 });
		const lit = new THREE.MeshStandardMaterial({ color: 0x0a0806, emissive: 0xff9a40, emissiveIntensity: 0.25 });
		const sill = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.9 });
		const sets = { glass: [], board: [], lit: [], sill: [] };
		let k = 0;
		for (const f of this.facadeRuns) {
			for (let a = f.a0 + 1.0; a + 1.4 <= f.a1 - 0.6; a += 2.6) {
				for (const y of [3.6, 6.3]) {
					const h = (Math.sin(k * 12.9898 + y) * 43758.5453) % 1;
					const t = Math.abs(h);
					k++;
					const kind = t < 0.12 ? 'lit' : t < 0.4 ? 'board' : 'glass';
					sets[kind].push(this._face(f.dir, f.line, a, a + 1.3, y, y + 1.7, 1.3, 0.02));
					sets.sill.push(this._face(f.dir, f.line, a - 0.1, a + 1.4, y - 0.12, y, 1, 0.06));
				}
			}
		}
		const mats = { glass, board, lit, sill };
		for (const [kind, list] of Object.entries(sets)) {
			if (!list.length) continue;
			const mesh = new THREE.Mesh(mergeGeometries(list), mats[kind]);
			mesh.receiveShadow = true;
			this.scene.add(mesh);
		}
	}

	_ceilings() {
		const list = [];
		this._rects((c, r) => {
			const ch = this.at(c, r);
			if (WALLS.has(ch)) return null;
			return this.floorOf(c, r) === 'in' ? 'in' : null;
		}, (_, c0, r0, w, h) => {
			const p = new THREE.PlaneGeometry(w, h);
			p.rotateX(Math.PI / 2);
			p.translate(c0 + w / 2, H_IN, r0 + h / 2);
			this._worldUV(p, 2, 'y');
			list.push(p);
		});
		// dessus des cloisons, sous le plafond
		const mesh = new THREE.Mesh(mergeGeometries(list), this.M.ceiling);
		mesh.receiveShadow = true;
		mesh.castShadow = true;
		this.scene.add(mesh);
	}

	// --- portes -----------------------------------------------------------------

	_doors() {
		const seen = new Set();
		const doorMat = new THREE.MeshStandardMaterial({ map: this.tex.plaster.map, normalMap: this.tex.plaster.normalMap, color: 0x8fa39a, roughness: 0.7 });
		const metal = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, normalMap: this.tex.rust.normalMap, roughnessMap: this.tex.rust.roughnessMap, color: 0xb0a090 });
		const frame = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.5, metalness: 0.6 });
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
			const ch = this.at(c, r);
			if (!DOORS.has(ch) || seen.has(key(c, r))) continue;
			// la porte s'étend sur une rangée de cases identiques
			const horiz = this.at(c + 1, r) === ch || WALLS.has(this.at(c - 1, r)) && WALLS.has(this.at(c + 1, r)) || this.at(c - 1, r) === ch;
			const cells = [];
			let x = c, y = r;
			while (this.at(x, y) === ch) { cells.push([x, y]); seen.add(key(x, y)); if (horiz) x++; else y++; }
			const d = {
				kind: ch, cells, horiz, open: false, t: 0, sign: 1,
				locked: ch !== 'D',
				need: ch === 'D' ? null : DOOR_NEEDS[ch],
				group: new THREE.Group(), leaves: [],
			};
			const n = cells.length;
			const cx = cells[0][0] + (horiz ? n / 2 : 0.5), cz = cells[0][1] + (horiz ? 0.5 : n / 2);
			d.x = cx; d.z = cz;
			d.region = this.region(cells[0][0] + (horiz ? 0 : 1), cells[0][1] + (horiz ? 1 : 0));
			d.group.position.set(cx, 0, cz);
			if (!horiz) d.group.rotation.y = Math.PI / 2;
			const outer = cells.some(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => this.at(a + dx, b + dz) === 'B'));
			const top = ch === '1' ? 3.0 : ch === '3' ? 4.2 : ch === '2' ? 2.6 : 2.3;
			const wallH = outer ? H_OUT : H_IN;
			if (ch !== '3') {
				// linteau au-dessus de la porte
				const lin = new THREE.Mesh(new THREE.BoxGeometry(n, wallH - top, 1), outer ? this.M.brick : this.M.plaster);
				this._boxUV(lin.geometry, n, wallH - top, 1, 2);
				lin.position.y = top + (wallH - top) / 2;
				lin.castShadow = lin.receiveShadow = true;
				d.group.add(lin);
			}
			if (ch === 'D' || ch === '2') {
				const mat = ch === '2' ? metal : (d.region === 'street' ? metal : doorMat);
				for (let i = 0; i < n; i++) {
					const pivot = new THREE.Group();
					const left = n === 2 ? i === 0 : true;
					pivot.position.x = (left ? -n / 2 + i : -n / 2 + i + 1) ;
					if (n === 1) pivot.position.x = -0.5;
					const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.98, top - 0.02, 0.07), mat);
					this._boxUV(leaf.geometry, 0.98, top, 0.07, 1.2);
					leaf.position.set(left || n === 1 ? 0.49 : -0.49, top / 2, 0);
					leaf.castShadow = leaf.receiveShadow = true;
					// poignée, hublot
					const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.1), frame);
					handle.position.set(left || n === 1 ? 0.85 : -0.85, 1.0, 0);
					leaf.add(handle);
					if (ch === '2') {
						const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.075), new THREE.MeshStandardMaterial({ color: 0x0a1416, roughness: 0.1, metalness: 0.5 }));
						win.position.set(0, 0.45, 0);
						leaf.add(win);
					}
					pivot.add(leaf);
					d.group.add(pivot);
					d.leaves.push({ pivot, dir: left || n === 1 ? 1 : -1 });
				}
			} else if (ch === '1') {
				const slab = new THREE.Mesh(new THREE.BoxGeometry(n, top, 0.12), metal);
				this._boxUV(slab.geometry, n, top, 0.12, 1.5);
				slab.position.y = top / 2;
				slab.castShadow = slab.receiveShadow = true;
				d.group.add(slab);
				d.leaves.push({ slab });
			} else if (ch === '3') {
				const fence = new THREE.MeshStandardMaterial({ map: fenceTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 });
				fence.map.repeat.set(n / 2 / 1.2, top / 1.2);
				for (let i = 0; i < 2; i++) {
					const leaf = new THREE.Group();
					const mesh = new THREE.Mesh(new THREE.PlaneGeometry(n / 2, top), fence);
					mesh.position.y = top / 2;
					mesh.castShadow = true;
					leaf.add(mesh);
					for (const [w, h, px, py] of [[n / 2, 0.08, 0, top], [n / 2, 0.08, 0, 0.05], [0.08, top, -n / 4, top / 2], [0.08, top, n / 4, top / 2]]) {
						const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frame);
						b.position.set(px, py, 0);
						leaf.add(b);
					}
					// barbelés
					const wire = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 4, 10), frame);
					for (let k = 0; k < 8; k++) {
						const w2 = wire.clone();
						w2.position.set(-n / 4 + 0.25 + k * (n / 2 - 0.5) / 7, top + 0.18, 0);
						w2.rotation.y = Math.PI / 2;
						leaf.add(w2);
					}
					leaf.position.x = (i === 0 ? -1 : 1) * n / 4;
					d.group.add(leaf);
					d.leaves.push({ slide: leaf, dir: i === 0 ? -1 : 1, x0: leaf.position.x });
				}
			}
			// lecteur ou boîtier, côté rue
			if (ch === '2' || ch === '3') {
				const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, 0.12), frame);
				const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1a10, emissiveIntensity: 2.5 }));
				led.position.set(0, 0.12, 0.07);
				box.add(led);
				const side = ch === '3' && !horiz ? -1 : 1;     // côté rue : est pour la clinique, ouest pour le portail
				box.position.set(n / 2 + 0.35, 1.35, 0.56 * side);
				if (ch === '3') {
					// poutre et enseigne au-dessus du portail
					const beam = new THREE.Mesh(new THREE.BoxGeometry(n + 0.6, 0.25, 0.3), frame);
					beam.position.y = top + 0.45;
					d.group.add(beam);
					const sign = new THREE.Mesh(new THREE.PlaneGeometry(n - 0.15, 0.5), new THREE.MeshBasicMaterial({ map: signTexture('CORVANE · POSTE 7', '#3ff4ff', 1024, 170), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
					sign.position.set(0, top + 0.95, 0.12 * side);
					if (side < 0) sign.rotation.y = Math.PI;
					d.group.add(sign);
				}
				d.group.add(box);
				d.led = led;
			}
			this.scene.add(d.group);
			for (const [a, b] of cells) this.doorAt.set(key(a, b), d);
			this.doors.push(d);
		}
	}

	_boxUV(geo, w, h, dpt, tile) {
		const uv = geo.attributes.uv;
		const dims = [[dpt, h], [dpt, h], [w, dpt], [w, dpt], [w, h], [w, h]];
		for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
			const i = f * 4 + k;
			uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
		}
	}

	// Ouvre une porte, battants écartés du joueur.
	openDoor(d, px, pz) {
		if (d.open) return;
		d.open = true;
		// les battants s'ouvrent du côté opposé au joueur
		d.sign = (d.horiz ? Math.sign(pz - d.z) : Math.sign(px - d.x)) || 1;
		if (d.led) d.led.material.emissive.set(0x20ff60);
		for (const [a, b] of d.cells) this.heights[b * this.W + a] = 0;
		this._nav();
	}

	// --- objets du décor ------------------------------------------------------------

	_things() {
		const done = new Set();
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
			const ch = this.at(c, r);
			const x = c + 0.5, z = r + 0.5;
			if (ch === 'c' && !done.has(key(c, r))) this._car(c, r, done);
			else if (ch === 'o') this._prop(c, r);
			else if (ch === 'f') this._barrel(x, z);
			else if (ch === 'L') this._lamp(x, z, c, r);
			else if (ch === 'n') this._neon(c, r);
			else if (ch === 'S') this._terminal(x, z);
			else if (ch === 'R') this._radio(x, z);
			else if (ch === 'X') this._chest(c, r);
			else if (ch === 'V' && !done.has(key(c, r))) this._banalisee(c, r, done);
			else if (ch === 'T' && !done.has(key(c, r))) this._transformer(c, r, done);
			else if (ch === 'J') this._relay(c, r);
			else if (ch === 'Y') this._breaker(c, r);
			else if (ch === 'Z') this.bossSpawn = { x, z };
			else if (ch === 'P') this.start = { x, z };
			else if (ch === 'H' || ch === 'K') this.enemySpawns.push({ type: ch === 'H' ? 'husk' : 'skitter', x, z, id: key(c, r), region: this.region(c, r) });
			else if (ITEM_CH[ch]) this._item(ITEM_CH[ch], c, r);
		}
	}

	_mesh(geo, mat, x, y, z, parent) {
		const m = new THREE.Mesh(geo, mat);
		m.position.set(x, y, z);
		m.castShadow = m.receiveShadow = true;
		(parent || this.scene).add(m);
		return m;
	}

	_car(c, r, done) {
		let c1 = c, r1 = r;
		while (this.at(c1 + 1, r) === 'c') c1++;
		while (this.at(c, r1 + 1) === 'c') r1++;
		for (let y = r; y <= r1; y++) for (let x = c; x <= c1; x++) done.add(key(x, y));
		const w = c1 - c + 1, h = r1 - r + 1;
		const along = h >= w;            // la voiture est dans le sens de la longueur
		const L = Math.max(w, h) - 0.1, Wd = Math.min(w, h) - 0.2;
		const rig = Math.min(w, h) >= 2 && (OC[c] >= 30 && OR[r] >= 34);     // le porteur en panne du départ
		const g = new THREE.Group();
		g.position.set(c + w / 2, 0, r + h / 2);
		g.rotation.y = along ? 0 : Math.PI / 2;
		const paint = [0x6b2f22, 0x2e4a52, 0x5a5a50, 0x3a3020][(c * 7 + r) % 4];
		const body = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, normalMap: this.tex.rust.normalMap, roughnessMap: this.tex.rust.roughnessMap, color: paint });
		const dark = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.05, metalness: 0.8 });
		const rubber = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });
		const steel = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.4, metalness: 0.9 });
		const sink = rig ? 0 : 0.12;
		this._mesh(new THREE.BoxGeometry(Wd, rig ? 1.1 : 0.7, L), body, 0, (rig ? 1.0 : 0.62) - sink, 0, g);
		this._mesh(new THREE.BoxGeometry(Wd * 0.88, rig ? 1.0 : 0.55, L * (rig ? 0.32 : 0.48)), body, 0, (rig ? 2.0 : 1.22) - sink, rig ? -L * 0.28 : L * 0.05, g);
		this._mesh(new THREE.BoxGeometry(Wd * 0.9, rig ? 0.7 : 0.42, L * (rig ? 0.33 : 0.5)), dark, 0, (rig ? 2.05 : 1.24) - sink, rig ? -L * 0.28 : L * 0.05, g).castShadow = false;
		const wheel = new THREE.CylinderGeometry(rig ? 0.55 : 0.34, rig ? 0.55 : 0.34, 0.28, 14);
		wheel.rotateZ(Math.PI / 2);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
			if (!rig && (c + r + sx + sz) % 5 === 0) continue;   // roue manquante
			this._mesh(wheel, rubber, sx * Wd / 2, (rig ? 0.55 : 0.34) - sink, sz * L * 0.32, g);
		}
		if (rig) {
			// porteur de convoi : pare-buffle à pointes, pots verticaux, plaques soudées
			this._mesh(new THREE.BoxGeometry(Wd + 0.2, 0.5, 0.15), steel, 0, 0.8, -L / 2 - 0.1, g);
			for (let k = 0; k < 5; k++) {
				const spike = this._mesh(new THREE.ConeGeometry(0.06, 0.45, 6), steel, -Wd / 2 + 0.1 + k * (Wd - 0.2) / 4, 0.8, -L / 2 - 0.35, g);
				spike.rotation.x = -Math.PI / 2;
			}
			for (const sx of [-1, 1]) this._mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10), steel, sx * (Wd / 2 - 0.05), 2.6, -L * 0.1, g);
			this._mesh(new THREE.BoxGeometry(Wd + 0.06, 0.6, L * 0.5), body, 0, 1.6, L * 0.2, g);
			// fumée du moteur mort
			this.smokeAt = new THREE.Vector3(g.position.x, 1.6, g.position.z - (along ? L / 2 : 0));
		}
		this.scene.add(g);
	}

	_prop(c, r) {
		const reg = this.region(c, r), x = c + 0.5, z = r + 0.5;
		const metal = new THREE.MeshStandardMaterial({ color: 0x777a7c, roughness: 0.35, metalness: 0.85 });
		if (reg === 'clinic') {
			const morgue = OR[r] >= 14 && OC[c] <= 11;
			if (morgue) {
				this._mesh(new THREE.BoxGeometry(0.98, 0.08, 0.9), metal, x, 0.85, z);
				this._mesh(new THREE.BoxGeometry(0.9, 0.82, 0.08), metal, x, 0.41, z);
				if ((c + r) % 2 === 0) {
					const bag = this._mesh(new THREE.CapsuleGeometry(0.24, 0.55, 4, 8), new THREE.MeshStandardMaterial({ color: 0x1d2a20, roughness: 0.35 }), x, 1.1, z);
					bag.rotation.z = Math.PI / 2;
				}
			} else {
				// lit d'hôpital, drap taché, parfois une forme dessous
				this._mesh(new THREE.BoxGeometry(0.95, 0.5, 0.95), metal, x, 0.3, z).scale.set(1, 0.2, 1);
				this._mesh(new THREE.BoxGeometry(0.9, 0.18, 0.92), new THREE.MeshStandardMaterial({ color: 0x7c8470, roughness: 0.9 }), x, 0.6, z);
				for (const sx of [-0.42, 0.42]) for (const sz of [-0.42, 0.42]) this._mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), metal, x + sx, 0.28, z + sz);
				if ((c * 3 + r) % 3 === 0) this._mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ color: 0x6a6e5e, roughness: 0.95 }), x, 0.72, z).scale.set(1.3, 0.45, 1.5);
			}
		} else if (reg === 'diner') {
			const wood = new THREE.MeshStandardMaterial({ color: 0x5a2a20, roughness: 0.6 });
			const top = new THREE.MeshStandardMaterial({ color: 0x9a9a92, roughness: 0.3, metalness: 0.3 });
			if (r === 22) {
				this._mesh(new THREE.BoxGeometry(1, 1.0, 0.9), wood, x, 0.5, z);
				this._mesh(new THREE.BoxGeometry(1.0, 0.06, 1.0), top, x, 1.03, z);
			} else {
				this._mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), top, x, 0.78, z);
				this._mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.76, 8), metal, x, 0.38, z);
			}
		} else if (reg === 'garage') {
			const crate = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, color: 0x8a7a50, roughness: 0.8 });
			this._mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crate, x, 0.45, z).rotation.y = (c * 0.7) % 1;
		} else {
			if ((c + r) % 2 === 0) {
				// pile de pneus
				const tyre = new THREE.TorusGeometry(0.3, 0.13, 8, 16);
				tyre.rotateX(Math.PI / 2);
				for (let k = 0; k < 3; k++) this._mesh(tyre, new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.95 }), x + (k % 2) * 0.05, 0.13 + k * 0.26, z);
			} else {
				const blk = this._mesh(new THREE.BoxGeometry(0.95, 0.85, 0.6), this.M.concrete, x, 0.42, z);
				blk.rotation.y = 0.3;
			}
		}
	}

	_barrel(x, z) {
		const steel = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, normalMap: this.tex.rust.normalMap, color: 0x6a4a35 });
		const b = this._mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14, 1, true), steel, x, 0.45, z);
		b.material.side = THREE.DoubleSide;
		const light = new THREE.PointLight(0xff7a2a, 14, 11, 1.6);
		light.position.set(x, 1.3, z);
		this.scene.add(light);
		// flammes : langues déchiquetées qui montent, tournent et rougissent en s'éteignant
		this._flameTex = this._flameTex || [1, 2, 3].map((s) => flameTexture(s));
		const flames = [];
		for (let k = 0; k < 11; k++) {
			const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this._flameTex[k % 3], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffffff }));
			s.position.set(x, 0.95, z);
			this.scene.add(s);
			flames.push({ s, ph: Math.random() * 10, sp: 1.3 + Math.random() * 0.9, ox: (Math.random() - 0.5) * 0.3, oz: (Math.random() - 0.5) * 0.3 });
		}
		// braises incandescentes au fond du fût
		const bed = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,170,80,1)', 'rgba(255,60,0,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
		bed.position.set(x, 0.92, z);
		bed.scale.set(0.75, 0.35, 1);
		this.scene.add(bed);
		this.fires.push({ x, z, flames, light, bed, emb: Math.random(), smk: Math.random() });
		this.lights.push({ light, base: 14, mode: 'fire', ph: Math.random() * 10 });
		this.audio.loop('fire', { x, y: 1, z }, { vol: 0.35, ref: 1.5, rev: 0.2 });
	}

	_lamp(x, z, c, r) {
		const steel = new THREE.MeshStandardMaterial({ color: 0x2a2b2c, roughness: 0.6, metalness: 0.7 });
		this._mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), steel, x, 2.6, z);
		const arm = this._mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), steel, x + 0.55, 5.1, z);
		arm.castShadow = true;
		const headMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffa04a, emissiveIntensity: 2.2 });
		this._mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), headMat, x + 1.05, 5.02, z);
		const light = new THREE.PointLight(0xffa04a, 38, 16, 1.5);
		light.position.set(x + 1.05, 4.8, z);
		this.scene.add(light);
		const broken = (c + r) % 3 === 0;
		this.lights.push({ light, base: 38, mode: broken ? 'buzz' : 'lamp', mat: headMat, emis: 2.2, ph: Math.random() * 10, pos: light.position.clone() });
	}

	_neon(c, r) {
		const reg = this.region(c, r);
		if (this.floorOf(c, r) === 'in') {
			// tube au plafond
			const mat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xcfe8ff, emissiveIntensity: 3 });
			this._mesh(new THREE.BoxGeometry(1.2, 0.05, 0.12), mat, c + 0.5, H_IN - 0.06, r + 0.5).castShadow = false;
			const light = new THREE.PointLight(0xbcd8ff, 9, 9, 1.6);
			light.position.set(c + 0.5, H_IN - 0.3, r + 0.5);
			this.scene.add(light);
			this.lights.push({ light, base: 9, mode: 'neon', mat, emis: 3, ph: Math.random() * 10, region: reg, pos: light.position.clone() });
			this.audio.loop('hum', { x: c + 0.5, y: 2.9, z: r + 0.5 }, { vol: 0.05, ref: 1, rev: 0.1 });
			return;
		}
		// enseigne sur la façade voisine
		let wall = null;
		for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
			const n = this.at(c + dx, r + dz);
			if (n === 'B' || DOORS.has(n)) { wall = [dx, dz]; break; }
		}
		if (!wall) return;
		const nearClinic = OC[c] <= 21;
		const text = OC[c] >= 56 ? 'CORVANE — POSTE 7' : nearClinic ? 'SAINT-VOLT CLINIC' : "RUSTY'S DINER";
		const color = OC[c] >= 56 ? '#9ff8ff' : nearClinic ? '#3ff4ff' : '#ff3fa8';
		const tex = signTexture(text, color, 1024, 160);
		const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffffff });
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.65), mat);
		const [dx, dz] = wall;
		sign.position.set(c + 0.5 + dx * 0.47, 3.4, r + 0.5 + dz * 0.47);
		sign.rotation.y = Math.atan2(-dx, -dz);
		this.scene.add(sign);
		const light = new THREE.PointLight(new THREE.Color(color), 16, 10, 1.5);
		light.position.set(c + 0.5 - dx * 0.4, 3.0, r + 0.5 - dz * 0.4);
		this.scene.add(light);
		this.lights.push({ light, base: 16, mode: 'neon', basic: mat, ph: Math.random() * 10, region: 'street', pos: light.position.clone() });
		this.audio.loop('hum', { x: c + 0.5, y: 3.2, z: r + 0.5 }, { vol: 0.08, ref: 1.2, rev: 0.2 });
	}

	_terminal(x, z) {
		const desk = new THREE.MeshStandardMaterial({ color: 0x2b2622, roughness: 0.7 });
		this._mesh(new THREE.BoxGeometry(0.95, 0.75, 0.7), desk, x, 0.375, z);
		const c = document.createElement('canvas');
		c.width = 256; c.height = 192;
		const k = c.getContext('2d');
		k.fillStyle = '#021006'; k.fillRect(0, 0, 256, 192);
		k.fillStyle = '#3dff7a'; k.font = '18px monospace';
		['ASHGRID LINK v0.3', '> canal local ouvert', '> SAUVEGARDE PRÊTE', '', '_'].forEach((l, i) => k.fillText(l, 14, 34 + i * 28));
		const scr = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: new THREE.CanvasTexture(c), emissiveIntensity: 1.2 });
		const mon = this._mesh(new THREE.BoxGeometry(0.5, 0.42, 0.45), new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.6 }), x, 0.98, z);
		const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), scr);
		face.position.set(0, 0, -0.231);
		face.rotation.y = Math.PI;
		mon.add(face);
		mon.rotation.y = Math.PI / 2;    // écran tourné vers l'ouest (la salle)
		const light = new THREE.PointLight(0x3dff7a, 2.5, 4, 1.8);
		light.position.set(x - 0.6, 1.1, z);
		this.scene.add(light);
		this.lights.push({ light, base: 2.5, mode: 'screen', ph: 0 });
		this.terminal = { x, z };
		(this.terminals = this.terminals || []).push({ x, z });
	}

	_radio(x, z) {
		this._mesh(new THREE.BoxGeometry(0.9, 0.75, 0.6), new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.7 }), x, 0.375, z);
		const body = this._mesh(new THREE.BoxGeometry(0.45, 0.26, 0.18), new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.5 }), x, 0.88, z);
		const dial = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0x110000, emissive: 0xff8a20, emissiveIntensity: 2 }));
		dial.position.set(0.08, 0.05, -0.1);
		body.add(dial);
		this.radio = { x, z, h: this.audio.loop('radio', { x, y: 0.9, z }, { vol: 0.32, ref: 1.2, rev: 0.25 }) };
		// pièce sûre : une suspension chaude au-dessus de la radio, la seule lumière rassurante du jeu
		const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a3a30, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }));
		shade.position.set(x, H_IN - 0.75, z);
		this.scene.add(shade);
		this._mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), new THREE.MeshStandardMaterial({ color: 0x111111 }), x, H_IN - 0.35, z).castShadow = false;
		const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc070, emissiveIntensity: 4 }));
		bulb.position.set(x, H_IN - 0.84, z);
		this.scene.add(bulb);
		const warm = new THREE.PointLight(0xffb066, 16, 11, 1.7);
		warm.position.set(x, H_IN - 0.95, z);
		warm.castShadow = true;
		warm.shadow.mapSize.set(512, 512);
		warm.shadow.bias = -0.002;
		this.scene.add(warm);
		this.lights.push({ light: warm, base: 16, mode: 'screen', ph: 1 });
	}

	// --- objets à ramasser, posés sur un support -----------------------------------------
	// Ordre de préférence : document punaisé au mur, surface voisine (capot, comptoir, lit, table),
	// sinon un meuble créé dans la case, adossé au mur le plus proche.

	_item(type, c, r) {
		const def = ITEMS[type];
		const s = this._support(type, c, r);
		const g = this._itemMesh(type);
		g.position.set(s.x, s.y, s.z);
		if (s.pinned) {
			// feuille punaisée : verticale, face à la pièce
			const [dx, dz] = s.pinned;
			g.rotation.set(Math.PI / 2, 0, 0);
			const holder = new THREE.Group();
			holder.position.copy(g.position);
			holder.rotation.y = Math.atan2(-dx, -dz);
			g.position.set(0, 0, 0);
			g.rotation.z = ((c * 13 + r) % 7 - 3) * 0.03;
			holder.add(g);
			const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), new THREE.MeshStandardMaterial({ color: 0xaa1a10, roughness: 0.4 }));
			pin.position.set(0, 0.12, 0.012);
			holder.add(pin);
			this.scene.add(holder);
			this._itemDone(type, c, r, def, holder, s, 0);
			return;
		}
		g.rotation.y = (s.rot || 0) + ((c * 1.7 + r) % 1.2) - 0.6;
		this.scene.add(g);
		this._itemDone(type, c, r, def, g, s, 0.1);
	}

	_itemDone(type, c, r, def, group, s, lift) {
		// éclat discret pour repérer l'objet dans le noir
		const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: type === 'note' ? 0xbfd8ff : ITEMS[type].key ? 0x9fe8ff : 0xfff0c0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
		glint.scale.setScalar(0.22);
		glint.position.set(s.x, s.y + lift + 0.05, s.z);
		this.scene.add(glint);
		const amount = type === 'ammo' ? (OR[r] > 30 ? 8 : 6) : 1;
		this.items.push({ id: key(c, r), type, x: s.x, y: s.y, z: s.z, group, glint, taken: false, amount, note: def.notes ? def.notes[oldKey(c, r)] : null, ph: Math.random() * 6 });
	}

	_support(type, c, r) {
		const dirs = [[0, -1], [-1, 0], [1, 0], [0, 1]];
		const x = c + 0.5, z = r + 0.5;
		let wall = null;
		for (const [dx, dz] of dirs) if (WALLS.has(this.at(c + dx, r + dz))) { wall = [dx, dz]; break; }
		if (type === 'note' && wall) return { x: x + wall[0] * 0.488, y: 1.45, z: z + wall[1] * 0.488, pinned: wall };
		for (const [dx, dz] of dirs) {
			const top = this._surfaceTop(c + dx, r + dz);
			if (top) return { x: x + dx * 0.72, y: top, z: z + dz * 0.72, rot: Math.atan2(dx, dz) };
		}
		const kind = this._furnitureKind(this.region(c, r), c, r, wall);
		const f = this['_f_' + kind]((c * 31 + r * 17) % 97);
		const rot = wall ? Math.atan2(wall[0], wall[1]) : ((c * 7 + r * 3) % 4) * Math.PI / 2;
		const push = wall ? 0.5 - f.d / 2 - 0.02 : 0;
		f.g.position.set(x + (wall ? wall[0] * push : 0), 0, z + (wall ? wall[1] * push : 0));
		f.g.rotation.y = rot;
		this.scene.add(f.g);
		this.solid.add(key(c, r));
		this.heights[r * this.W + c] = f.h;
		const sp = new THREE.Vector3(f.spot[0], 0, f.spot[1]).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
		return { x: f.g.position.x + sp.x, y: f.top, z: f.g.position.z + sp.z, rot };
	}

	// Hauteur du dessus d'un meuble ou d'une épave existants, ou null.
	_surfaceTop(c, r) {
		const ch = this.at(c, r);
		if (ch === 'c') return OC[c] >= 30 && OR[r] >= 34 ? null : 0.86;
		if (ch !== 'o') return null;
		const reg = this.region(c, r);
		if (reg === 'diner') return OR[r] === 22 ? 1.06 : 0.805;
		if (reg === 'clinic') return OR[r] >= 14 && OC[c] <= 11 ? 0.89 : 0.69;
		if (reg === 'garage') return 0.9;
		return (c + r) % 2 === 0 ? 0.78 : 0.85;
	}

	_furnitureKind(reg, c, r, wall) {
		if (reg === 'garage') return wall && wall[1] === -1 ? 'bench' : wall ? 'shelf' : 'crates';
		if (reg === 'clinic') return OC[c] >= 14 && OR[r] <= 9 ? 'desk' : r <= 9 ? 'trolley' : wall ? 'cabinet' : 'trolley';
		if (reg === 'diner') return wall ? 'sideboard' : 'table';
		if (reg === 'sub') return wall ? 'shelf' : 'crates';
		return 'crates';
	}

	// Matières des meubles, créées une fois.
	_fmats() {
		if (this.FM) return this.FM;
		const T = this.tex;
		const S = (o) => new THREE.MeshStandardMaterial(o);
		this.FM = {
			wood: S({ map: T.wood.map, normalMap: T.wood.normalMap, color: 0xb08a62, roughness: 0.75 }),
			dark: S({ map: T.wood.map, normalMap: T.wood.normalMap, color: 0x5a3e2c, roughness: 0.6 }),
			steel: S({ color: 0x6e7276, roughness: 0.45, metalness: 0.8 }),
			chrome: S({ color: 0xc4c8cc, roughness: 0.18, metalness: 1 }),
			paint: S({ map: T.rust.map, color: 0x7f9488, roughness: 0.6, metalness: 0.3 }),
			enamel: S({ color: 0xbfc4ba, roughness: 0.4 }),
			card: S({ color: 0x8c7050, roughness: 0.95 }),
			formica: S({ color: 0xc9b9a0, roughness: 0.35 }),
			red: S({ color: 0x8a1a12, roughness: 0.5, metalness: 0.2 }),
			blue: S({ color: 0x24466a, roughness: 0.5, metalness: 0.5 }),
			paper: S({ color: 0xd8d0bc, roughness: 0.95 }),
			glass: S({ color: 0x1a2a2a, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.45 }),
			beige: S({ color: 0x8a8270, roughness: 0.6 }),
			black: S({ color: 0x121212, roughness: 0.7 }),
		};
		return this.FM;
	}

	_bx(w, h, d, mat, x, y, z, p) {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
		m.position.set(x, y, z);
		m.castShadow = m.receiveShadow = true;
		p.add(m);
		return m;
	}

	_cy(rt, rb, h, mat, x, y, z, p, seg = 10) {
		const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
		m.position.set(x, y, z);
		m.castShadow = m.receiveShadow = true;
		p.add(m);
		return m;
	}

	// Chaque meuble : dos vers +z local (contre le mur), objet posé à spot [x, z].
	_f_bench(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.96, 0.06, 0.62, M.wood, 0, 0.9, 0, g);
		for (const sx of [-0.43, 0.43]) for (const sz of [-0.26, 0.26]) this._bx(0.05, 0.87, 0.05, M.steel, sx, 0.435, sz, g);
		this._bx(0.9, 0.03, 0.55, M.wood, 0, 0.25, 0, g);
		this._bx(0.96, 0.8, 0.03, M.card, 0, 1.33, 0.29, g);                     // panneau à outils
		this._bx(0.03, 0.24, 0.02, M.steel, -0.32, 1.38, 0.27, g);               // clé
		this._bx(0.2, 0.03, 0.02, M.steel, -0.08, 1.55, 0.27, g);
		this._bx(0.03, 0.26, 0.03, M.wood, 0.22, 1.3, 0.27, g);                   // marteau
		this._bx(0.11, 0.045, 0.045, M.steel, 0.22, 1.44, 0.27, g);
		this._bx(0.12, 0.1, 0.15, M.blue, 0.38, 0.98, -0.2, g);                  // étau
		this._cy(0.08, 0.08, 0.17, M.red, -0.25, 0.35, 0, g);                     // pot de peinture
		if (seed % 2) this._bx(0.3, 0.12, 0.18, M.red, 0.2, 0.33, 0.05, g);       // caisse à outils
		return { g, top: 0.93, h: 1.7, d: 0.62, spot: [-0.12, -0.1] };
	}

	_f_shelf(seed) {
		const M = this._fmats(), g = new THREE.Group();
		for (const sx of [-0.45, 0.45]) for (const sz of [-0.19, 0.19]) this._bx(0.04, 1.9, 0.04, M.paint, sx, 0.95, sz, g);
		for (const y of [0.12, 0.58, 1.04, 1.5, 1.86]) this._bx(0.94, 0.03, 0.42, M.paint, 0, y, 0, g);
		this._bx(0.42, 0.3, 0.34, M.card, -0.2, 0.29, 0, g);
		this._bx(0.3, 0.25, 0.3, M.card, 0.25, 0.27, 0.02, g).rotation.y = 0.2;
		for (let k = 0; k < 3; k++) this._cy(0.06, 0.06, 0.14, k % 2 ? M.red : M.steel, -0.3 + k * 0.15, 0.665, 0, g);
		this._bx(0.25, 0.2, 0.3, M.card, -0.28, 1.155, 0, g);
		this._bx(0.5, 0.26, 0.34, M.card, 0.1, 1.645, 0, g);
		if (seed % 3 === 0) this._cy(0.1, 0.1, 0.3, M.blue, 0.3, 1.665, 0, g);
		return { g, top: 1.055, h: 1.9, d: 0.42, spot: [0.15, -0.04] };
	}

	_f_desk(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.96, 0.04, 0.6, M.dark, 0, 0.75, 0, g);
		this._bx(0.38, 0.72, 0.56, M.dark, 0.27, 0.36, 0, g);
		for (const y of [0.2, 0.42, 0.62]) this._bx(0.12, 0.02, 0.02, M.chrome, 0.27, y, -0.285, g);
		for (const sz of [-0.26, 0.26]) this._bx(0.04, 0.73, 0.04, M.dark, -0.44, 0.365, sz, g);
		const mon = this._bx(0.34, 0.3, 0.3, M.beige, -0.22, 0.92, 0.12, g);
		mon.rotation.y = 0.15;
		const scr = this._bx(0.27, 0.21, 0.01, M.black, 0, 0.01, -0.151, mon);
		scr.castShadow = false;
		const paper = this._bx(0.21, 0.004, 0.29, M.paper, 0.3, 0.772, -0.02, g);
		paper.rotation.y = 0.3 + seed * 0.01;
		this._cy(0.07, 0.08, 0.02, M.black, 0.38, 0.78, 0.2, g);                 // lampe de bureau
		this._cy(0.008, 0.008, 0.3, M.chrome, 0.38, 0.93, 0.2, g);
		this._cy(0.04, 0.07, 0.07, M.black, 0.38, 1.08, 0.15, g).rotation.x = 0.8;
		return { g, top: 0.77, h: 1.1, d: 0.6, spot: [0.04, -0.14] };
	}

	_f_trolley(seed) {
		const M = this._fmats(), g = new THREE.Group();
		for (const y of [0.85, 0.42]) {
			this._bx(0.72, 0.02, 0.48, M.chrome, 0, y, 0, g);
			for (const [w, d, x, z] of [[0.72, 0.01, 0, -0.24], [0.72, 0.01, 0, 0.24], [0.01, 0.48, -0.36, 0], [0.01, 0.48, 0.36, 0]]) this._bx(w, 0.04, d, M.chrome, x, y + 0.02, z, g);
		}
		for (const sx of [-0.34, 0.34]) for (const sz of [-0.22, 0.22]) {
			this._cy(0.012, 0.012, 0.8, M.chrome, sx, 0.47, sz, g, 6);
			this._cy(0.035, 0.035, 0.025, M.black, sx, 0.04, sz, g, 10).rotation.z = Math.PI / 2;
		}
		this._cy(0.012, 0.012, 0.48, M.chrome, 0.42, 0.95, 0, g, 6).rotation.x = Math.PI / 2;   // poignée
		const dish = this._cy(0.09, 0.06, 0.03, M.chrome, 0.18, 0.875, 0.05, g, 12);
		dish.scale.z = 0.6;
		this._cy(0.03, 0.03, 0.14, new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.1, transparent: true, opacity: 0.8 }), -0.2, 0.5, 0.1, g, 8);
		if (seed % 2) this._bx(0.25, 0.08, 0.18, M.enamel, 0.15, 0.475, -0.05, g);
		return { g, top: 0.865, h: 0.95, d: 0.48, spot: [-0.14, -0.04] };
	}

	_f_cabinet(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.9, 0.88, 0.45, M.enamel, 0, 0.44, 0, g);
		this._bx(0.005, 0.8, 0.005, M.black, 0, 0.44, -0.226, g);
		for (const sx of [-0.05, 0.05]) this._bx(0.02, 0.12, 0.02, M.chrome, sx, 0.62, -0.235, g);
		// armoire vitrée au-dessus
		this._bx(0.75, 0.62, 0.25, M.enamel, 0, 1.6, 0.1, g);
		this._bx(0.68, 0.54, 0.01, M.glass, 0, 1.6, -0.03, g).castShadow = false;
		for (let k = 0; k < 4; k++) this._cy(0.025, 0.025, 0.1 + (k % 2) * 0.04, k % 2 ? M.enamel : new THREE.MeshStandardMaterial({ color: 0x3a1a08, roughness: 0.1 }), -0.25 + k * 0.15, 1.42 + (k % 2) * 0.02, 0.1, g, 8);
		this._cy(0.04, 0.04, 0.12, M.enamel, 0.3, 0.94, 0.05, g, 8);
		void seed;
		return { g, top: 0.88, h: 1.9, d: 0.45, spot: [-0.12, -0.05] };
	}

	_f_crates(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.95, 0.12, 0.95, M.wood, 0, 0.06, 0, g);
		for (const x of [-0.3, 0, 0.3]) this._bx(0.12, 0.02, 0.97, M.dark, x, 0.11, 0, g);
		const cr = this._bx(0.72, 0.68, 0.72, M.dark, 0, 0.46, 0.08, g);
		cr.rotation.y = (seed % 5) * 0.06;
		for (const y of [-0.2, 0.2]) this._bx(0.74, 0.06, 0.74, M.wood, 0, y, 0, cr);
		if (seed % 2) this._bx(0.4, 0.3, 0.4, M.card, 0.18, 0.95, 0.2, g).rotation.y = 0.4;
		return { g, top: 0.8, h: 0.9, d: 0.95, spot: [-0.12, -0.12] };
	}

	_f_table(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.8, 0.04, 0.8, M.formica, 0, 0.76, 0, g);
		this._bx(0.82, 0.03, 0.82, M.chrome, 0, 0.745, 0, g);
		this._cy(0.04, 0.05, 0.74, M.chrome, 0, 0.37, 0, g, 8);
		this._cy(0.25, 0.27, 0.03, M.chrome, 0, 0.015, 0, g, 16);
		this._cy(0.025, 0.025, 0.16, M.red, 0.25, 0.86, 0.22, g, 8);               // ketchup
		this._bx(0.1, 0.09, 0.05, M.chrome, 0.12, 0.825, 0.28, g);                 // serviettes
		if (seed % 2) this._cy(0.045, 0.035, 0.09, M.enamel, -0.25, 0.825, 0.2, g, 10);   // tasse
		return { g, top: 0.78, h: 0.9, d: 0.8, spot: [-0.12, -0.12] };
	}

	_f_sideboard(seed) {
		const M = this._fmats(), g = new THREE.Group();
		this._bx(0.95, 0.84, 0.44, M.dark, 0, 0.42, 0.01, g);
		this._bx(0.98, 0.03, 0.48, M.formica, 0, 0.855, 0, g);
		this._bx(0.005, 0.7, 0.005, M.black, 0, 0.42, -0.215, g);
		for (const sx of [-0.06, 0.06]) this._cy(0.015, 0.015, 0.02, M.chrome, sx, 0.6, -0.225, g, 6).rotation.x = Math.PI / 2;
		for (let k = 0; k < 3; k++) this._cy(0.045, 0.035, 0.09, M.enamel, 0.15 + k * 0.1, 0.915, 0.12, g, 10);
		if (seed % 2) this._bx(0.24, 0.3, 0.14, M.chrome, 0.3, 1.02, 0.1, g);   // machine à café
		return { g, top: 0.87, h: 1.0, d: 0.48, spot: [-0.18, -0.06] };
	}

	// Malle de rangement de la pièce sûre.
	_chest(c, r) {
		const M = this._fmats(), g = new THREE.Group();
		let wall = [1, 0];
		for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (WALLS.has(this.at(c + dx, r + dz))) { wall = [dx, dz]; break; }
		this._bx(0.92, 0.46, 0.52, M.dark, 0, 0.25, 0, g);
		const lid = this._bx(0.94, 0.12, 0.54, M.dark, 0, 0.54, 0, g);
		lid.scale.y = 1;
		for (const x of [-0.32, 0.32]) {
			this._bx(0.05, 0.62, 0.56, M.steel, x, 0.31, 0, g);
		}
		this._bx(0.95, 0.04, 0.56, M.steel, 0, 0.04, 0, g);
		this._bx(0.08, 0.1, 0.03, new THREE.MeshStandardMaterial({ color: 0xb08a30, metalness: 0.9, roughness: 0.3 }), 0, 0.46, -0.285, g);
		for (const x of [-0.5, 0.5]) this._cy(0.02, 0.02, 0.18, M.black, x * 0.97, 0.36, 0, g, 6).rotation.x = Math.PI / 2;
		g.position.set(c + 0.5 + wall[0] * 0.2, 0, r + 0.5 + wall[1] * 0.2);
		g.rotation.y = Math.atan2(wall[0], wall[1]);
		this.scene.add(g);
		this.chest = { x: c + 0.5, z: r + 0.5 };
		this.heights[r * this.W + c] = 0.6;
	}

	// Modèles des objets ramassables.
	_itemMesh(type) {
		const g = new THREE.Group();
		const m = (geo, color, o = {}) => {
			const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o }));
			mesh.castShadow = true;
			g.add(mesh);
			return mesh;
		};
		const brass = { metalness: 0.9, roughness: 0.3 };
		if (decoyMesh(type, m)) return g;
		switch (type) {
		case 'ammo':
			m(new THREE.BoxGeometry(0.22, 0.12, 0.15), 0x4a5030).position.y = 0.06;
			m(new THREE.BoxGeometry(0.225, 0.03, 0.155), 0xb89a40, brass).position.y = 0.09;
			break;
		case 'heal': {
			const s = m(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), 0x203020, { emissive: 0x30ff70, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
			s.rotation.z = Math.PI / 2; s.position.y = 0.025;
			const n = m(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4), 0xcccccc, { metalness: 1 });
			n.rotation.z = Math.PI / 2; n.position.set(0.11, 0.025, 0);
			const p = m(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10), 0x222222);
			p.rotation.z = Math.PI / 2; p.position.set(-0.085, 0.025, 0);
			break;
		}
		case 'battery': { const b = m(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 12), 0xd0b020); b.rotation.z = Math.PI / 2; b.position.y = 0.035; break; }
		case 'note': m(new THREE.BoxGeometry(0.21, 0.003, 0.29), 0xc8c0a8, { roughness: 0.95 }).position.y = 0.002; break;
		case 'crank_rod': {
			const a = m(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), 0x6a6e72, brass); a.rotation.z = Math.PI / 2; a.position.y = 0.015;
			const b = m(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), 0x6a6e72, brass); b.position.set(0.21, 0.015, 0.06); b.rotation.x = Math.PI / 2;
			const h = m(new THREE.BoxGeometry(0.04, 0.04, 0.04), 0x3a3c3e, brass); h.position.set(-0.21, 0.02, 0);
			break;
		}
		case 'crank_grip': {
			const a = m(new THREE.CylinderGeometry(0.022, 0.026, 0.12, 10), 0x6a3a1c, { roughness: 0.6 }); a.rotation.z = Math.PI / 2; a.position.y = 0.026;
			const b = m(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10), 0x777777, brass); b.rotation.z = Math.PI / 2; b.position.set(0.07, 0.028, 0);
			break;
		}
		case 'crank_pin': {
			const a = m(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), 0xaaaaaa, brass); a.rotation.z = Math.PI / 2; a.position.y = 0.006;
			const b = m(new THREE.TorusGeometry(0.012, 0.003, 4, 10), 0xaaaaaa, brass); b.rotation.x = Math.PI / 2; b.position.set(-0.04, 0.004, 0);
			break;
		}
		case 'fuse_case': { const f = m(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 12, 1, true), 0xe6dfd0, { roughness: 0.3, side: THREE.DoubleSide }); f.rotation.z = Math.PI / 2; f.position.y = 0.035; break; }
		case 'copper': { const t = m(new THREE.TorusGeometry(0.05, 0.018, 8, 18), 0xb8693a, brass); t.rotation.x = Math.PI / 2; t.position.y = 0.018; break; }
		case 'caps': for (const x of [-0.03, 0.03]) { const c = m(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12), 0xc8a040, brass); c.position.set(x, 0.015, 0); } break;
		case 'crimper': {
			for (const s of [-1, 1]) {
				const a = m(new THREE.BoxGeometry(0.22, 0.015, 0.02), 0x555a5e, brass); a.position.set(0, 0.01, s * 0.012); a.rotation.y = s * 0.12;
				const h = m(new THREE.BoxGeometry(0.1, 0.022, 0.026), 0xb01810, { roughness: 0.6 }); h.position.set(-0.08, 0.012, s * 0.025); h.rotation.y = s * 0.12;
			}
			break;
		}
		case 'tape': { const t = m(new THREE.TorusGeometry(0.035, 0.014, 6, 16), 0x111111, { roughness: 0.4 }); t.rotation.x = Math.PI / 2; t.scale.z = 1.6; t.position.y = 0.022; break; }
		case 'encoder': {
			m(new THREE.BoxGeometry(0.2, 0.05, 0.13), 0x2a2e32, { metalness: 0.4 }).position.y = 0.025;
			m(new THREE.BoxGeometry(0.1, 0.002, 0.06), 0x061218, { roughness: 0.1 }).position.set(-0.03, 0.051, 0);
			for (let k = 0; k < 3; k++) m(new THREE.BoxGeometry(0.018, 0.008, 0.018), 0x888888).position.set(0.05 + (k % 2) * 0.025, 0.054, -0.03 + k * 0.03);
			break;
		}
		case 'cell': m(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 16), 0xd8dade, brass).position.y = 0.004; break;
		case 'datacable': {
			const t = m(new THREE.TorusGeometry(0.06, 0.007, 5, 20), 0x3a3a3a); t.rotation.x = Math.PI / 2; t.position.y = 0.007;
			const t2 = m(new THREE.TorusGeometry(0.05, 0.007, 5, 20), 0x3a3a3a); t2.rotation.x = Math.PI / 2; t2.position.set(0.01, 0.018, 0.005);
			m(new THREE.BoxGeometry(0.04, 0.015, 0.025), 0x8a8a8a, brass).position.set(0.07, 0.01, 0.04);
			break;
		}
		case 'badge':
			m(new THREE.BoxGeometry(0.085, 0.004, 0.054), 0x1a3a60, { emissive: 0x2a8aff, emissiveIntensity: 0.6 }).position.y = 0.003;
			m(new THREE.BoxGeometry(0.02, 0.0045, 0.016), 0xc8a040, brass).position.set(-0.02, 0.004, 0);
			break;
		case 'frag_a': case 'frag_b': case 'frag_c': {
			const shape = new THREE.Shape();
			const pts = { frag_a: [[0, 0], [0.12, 0], [0.11, 0.05], [0.05, 0.035], [0, 0.06]], frag_b: [[0, 0.01], [0.06, 0], [0.12, 0.015], [0.115, 0.05], [0.05, 0.06], [0, 0.045]], frag_c: [[0, 0.02], [0.05, 0], [0.12, 0.02], [0.12, 0.06], [0, 0.06]] }[type];
			pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
			const geo = new THREE.ShapeGeometry(shape);
			geo.rotateX(-Math.PI / 2);
			geo.translate(-0.06, 0.003, 0.03);
			m(geo, 0xd8e4ea, { roughness: 0.8, side: THREE.DoubleSide, emissive: 0x203038, emissiveIntensity: 0.3 });
			break;
		}
		default:
			m(new THREE.BoxGeometry(0.08, 0.08, 0.08), 0x888888).position.y = 0.04;
		}
		return g;
	}

	// --- décor lointain ------------------------------------------------------------

	_sky() {
		// Ciel nuageux réel (Poly Haven, CC0) assombri en nuit d'orage ; repli calculé tant qu'il charge.
		const tex = new THREE.Texture();
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.generateMipmaps = false;   // pas de couture visible au raccord de la projection
		tex.minFilter = THREE.LinearFilter;
		const mat = new THREE.ShaderMaterial({
			side: THREE.BackSide, depthWrite: false, fog: false,
			uniforms: { t: { value: 0 }, map: { value: tex }, has: { value: 0 }, flash: { value: 0 }, dim: { value: 1 } },
			vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
			fragmentShader: `varying vec3 vp; uniform float t, has, flash, dim; uniform sampler2D map;
				float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
				void main(){
					float y = vp.y;
					vec3 top = vec3(0.004, 0.005, 0.010);
					vec3 hor = vec3(0.016, 0.011, 0.010);
					vec3 c = mix(hor, top, smoothstep(-0.05, 0.45, y));
					if (has > 0.5) {
						// nuages qui dérivent lentement
						vec2 uv = vec2(atan(vp.z, vp.x) / 6.28318 + 0.5 + t * 0.0016, asin(clamp(y, -1.0, 1.0)) / 3.14159 + 0.5);
						vec3 s = texture2D(map, uv).rgb;
						s = s * s;   // contraste : trouées plus noires, bords de nuages éclairés par la lune
						float l = dot(s, vec3(0.3, 0.55, 0.15));
						vec3 night = mix(vec3(l), s, 0.35) * vec3(0.55, 0.68, 0.95);
						c = mix(c, night * 0.11 * dim, smoothstep(-0.02, 0.12, y));
						// l'éclair illumine le dessous des nuages
						c += night * flash * 0.9 * smoothstep(-0.02, 0.2, y);
					}
					// lueur d'incendies lointains au nord-est, halo bleuté de la ville au nord
					vec2 d2 = normalize(vp.xz + vec2(1e-5));
					float low = exp(-max(y, 0.0) * 9.0);
					c += vec3(0.06, 0.02, 0.005) * pow(max(0.0, dot(d2, vec2(0.675, -0.737))), 8.0) * low * dim;
					c += vec3(0.004, 0.012, 0.025) * pow(max(0.0, -d2.y), 4.0) * low * dim;
					if (has < 0.5) {
						vec2 sp = floor(vp.xz / (y + 1.2) * 300.0);
						c += step(0.9975, h(sp)) * smoothstep(0.2, 0.6, y) * 0.35;
					}
					gl_FragColor = vec4(c, 1.0);
				}`,
		});
		new THREE.ImageLoader().load('assets/ciel/nuit.jpg', (img) => { tex.image = img; tex.needsUpdate = true; mat.uniforms.has.value = 1; });
		this.skyMat = mat;
		this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
		this.skyMesh.position.set(this.W / 2, 0, this.H / 2);
		this.scene.add(this.skyMesh);
	}

	_skyline() {
		const geos = [];
		const mats = [];
		for (let k = 0; k < 4; k++) mats.push(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, emissive: 0xffffff, emissiveMap: windowsTexture(k + 3, ['#3ff4ff', '#ff3fa8', '#ffd23f', '#7aff6a'][k]), emissiveIntensity: 0.9 }));
		const groups = [[], [], [], []];
		let s = 1;
		const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
		const ring = (x0, z0, x1, z1) => {
			for (let i = 0; i < 26; i++) {
				const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
				const w = 6 + rnd() * 10, d = 6 + rnd() * 10, h = 14 + rnd() * 40;
				if (Math.abs(x - (this.W + TOUR.dx)) < TOUR.rx + w / 2 && Math.abs(z - this.H / 2) < TOUR.rz + d / 2) continue;   // place de la tour-relais (facades.js)
				const b = new THREE.BoxGeometry(w, h, d);
				const uv = b.attributes.uv;
				for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * w / 16, uv.getY(j) * h / 32);
				b.translate(x, h / 2, z);
				groups[Math.floor(rnd() * 4)].push(b);
			}
		};
		ring(-60, -60, this.W + 60, -12);
		ring(-60, this.H + 12, this.W + 60, this.H + 60);
		ring(-60, -12, -12, this.H + 12);
		ring(this.W + 12, -12, this.W + 60, this.H + 12);
		groups.forEach((list, i) => { if (list.length) this.scene.add(new THREE.Mesh(mergeGeometries(list), mats[i])); });
		this.skyMats = mats;
		void geos;
		// panneau holographique de la compagnie, au nord
		const holo = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), new THREE.MeshBasicMaterial({ map: signTexture('CORVANE — POWER FOR ALL', '#ff2a6a', 1024, 200), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8, fog: false }));
		holo.position.set(this.W / 2 + 8, 30, -30);
		this.scene.add(holo);
		this.holo = holo;
	}

	// Taches : sang dans la clinique, sable et huile dans la rue, une inscription.
	_decals() {
		const splat = (color, n, seed) => {
			const c = document.createElement('canvas');
			c.width = c.height = 256;
			const k = c.getContext('2d');
			k.fillStyle = color;
			let s = seed;
			const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
			for (let i = 0; i < n; i++) {
				k.globalAlpha = 0.25 + rnd() * 0.6;
				k.beginPath();
				const r = 6 + rnd() * 40, a = rnd() * 6.28, d = rnd() * 70;
				k.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, 0, 6.28);
				k.fill();
			}
			const t = new THREE.CanvasTexture(c);
			t.colorSpace = THREE.SRGBColorSpace;
			return t;
		};
		const blood = new THREE.MeshStandardMaterial({ map: splat('#3a0505', 40, 7), transparent: true, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
		const place = (mat, x, z, s, rot) => {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat);
			m.rotation.set(-Math.PI / 2, 0, rot);
			m.position.set(x, 0.01, z);
			m.receiveShadow = true;
			this.scene.add(m);
		};
		for (const [x, z, s] of [[6.5, 11.5, 1.6], [3, 6, 2.2], [9, 17, 1.4], [15, 12, 1.2], [5.5, 20, 1.8], [44, 17, 1.3], [27, 21, 1.1]]) place(blood, nx(x), nz(z), s, x * z);
		// traînée vers la morgue
		for (let k = 0; k < 6; k++) place(blood, nx(5.4 + Math.sin(k) * 0.2), nz(12.2 + k * 0.45), 0.7, k);
		// inscription à la bombe près du départ
		const c = document.createElement('canvas');
		c.width = 1024; c.height = 256;
		const k = c.getContext('2d');
		k.font = 'bold 120px "Arial Black", Arial';
		k.fillStyle = 'rgba(200,30,20,0.85)';
		k.shadowColor = 'rgba(200,30,20,0.6)';
		k.shadowBlur = 12;
		k.fillText('ILS ENTENDENT', 20, 150);
		const g = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
		g.material.map.colorSpace = THREE.SRGBColorSpace;
		g.position.set(nx(14), 1.8, nz(32.03, 14));
		this.scene.add(g);
	}

	// Poussière qui flotte autour du joueur.
	_dust() {
		const n = 900;
		const pos = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() * 30; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = Math.random() * 30; }
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		this.dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, color: 0x9a8a72, transparent: true, opacity: 0.35, depthWrite: false, map: softDot(), blending: THREE.AdditiveBlending }));
		this.dust.frustumCulled = false;
		this.scene.add(this.dust);
	}

	// --- mise à jour ---------------------------------------------------------------

	update(dt, player) {
		this.t += dt;
		this._weatherStep(dt, player);
		const t = this.t;
		for (const L of this.lights) {
			if (L.dying !== undefined && !L.dead) { L.dying -= dt; if (L.dying <= 0) { L.dead = true; if (L.pos) this.audio.play('spark', L.pos, { vol: 0.5, ref: 2 }); } }
			let f = 1;
			if (L.dead) f = 0;
			else if (L.dying !== undefined && L.dying < 0.6) f = Math.random() < 0.5 ? 0.1 : 1;
			else if (L.mode === 'fire') f = 0.75 + 0.18 * Math.sin(t * 13 + L.ph) + 0.12 * Math.sin(t * 31 + L.ph * 2) * Math.sin(t * 7);
			else if (L.mode === 'neon') {
				const q = Math.sin(t * 0.9 + L.ph) + Math.sin(t * 2.3 + L.ph * 1.7);
				f = q > 1.55 ? (Math.sin(t * 60) > 0 ? 1 : 0.05) : 1;
				if (L.prevF !== undefined && L.prevF !== f && f < 0.5 && L.pos && Math.random() < 0.15) this.audio.play('spark', L.pos, { vol: 0.25, ref: 1 });
			} else if (L.mode === 'buzz') {
				const q = Math.sin(t * 0.7 + L.ph);
				f = q > 0.3 ? (Math.random() < 0.3 ? 0.1 : 0.9) : 1;
			} else if (L.mode === 'screen') f = 0.9 + 0.1 * Math.sin(t * 50);
			L.prevF = f;
			L.light.intensity = L.base * f;
			if (L.mat) L.mat.emissiveIntensity = L.emis * f;
			if (L.basic) L.basic.opacity = Math.max(0.08, f);
		}
		const near = (x, z, r) => player && (player.x - x) ** 2 + (player.z - z) ** 2 < r * r;
		for (const F of this.fires) {
			const gust = Math.sin(t * 0.7 + F.x) * 0.5 + Math.sin(t * 1.9 + F.z) * 0.3;
			for (const fl of F.flames) {
				const p = (t * fl.sp + fl.ph) % 1;
				const lean = p * p * (0.18 + gust * 0.12);
				fl.s.position.set(F.x + fl.ox * (1 - p) + Math.sin(fl.ph * 3 + t * 6) * 0.05 * p + lean, 0.92 + p * 0.95, F.z + fl.oz * (1 - p) + Math.cos(fl.ph * 2 + t * 5) * 0.05 * p + lean * 0.3);
				const s = (1 - p * 0.75) * 0.55 * (0.8 + 0.2 * Math.sin(t * 17 + fl.ph));
				fl.s.scale.set(s, s * (1.6 + p * 0.6), 1);
				fl.s.material.rotation = Math.sin(t * 3 + fl.ph) * 0.25 - lean * 0.8;
				fl.s.material.opacity = Math.min(1, (1 - p) * 1.4) * Math.min(1, p * 8) * 0.85;
				fl.s.material.color.setHSL(0.09 - p * 0.07, 1, 0.62 - p * 0.22);
			}
			F.bed.material.opacity = 0.7 + 0.3 * Math.sin(t * 9 + F.x * 3) * Math.sin(t * 4.1);
			// braises et fumée : seulement près du joueur (pas de particules perdues ailleurs)
			if (this.fx && near(F.x, F.z, 28)) {
				F.emb -= dt;
				if (F.emb <= 0) { F.emb = 0.08 + Math.random() * 0.2; this.fx.ember(new THREE.Vector3(F.x + (Math.random() - 0.5) * 0.4, 1.05, F.z + (Math.random() - 0.5) * 0.4)); }
				F.smk -= dt;
				if (F.smk <= 0) { F.smk = 0.28 + Math.random() * 0.2; this.fx.plume(new THREE.Vector3(F.x + (Math.random() - 0.5) * 0.2, 1.75, F.z + (Math.random() - 0.5) * 0.2), 0.3, 4 + Math.random() * 2, 0.42, 0xc0602a); }
			}
		}
		for (const f of this.anim) f(t);
		if (this._lampStep) this._lampStep(dt, player);
		// fumée noire du moteur mort du porteur
		if (this.smokeAt && this.fx && near(this.smokeAt.x, this.smokeAt.z, 40)) {
			this.smokeT = (this.smokeT || 0) - dt;
			if (this.smokeT <= 0) { this.smokeT = 0.16 + Math.random() * 0.1; this.fx.plume(this.smokeAt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3)), 0.35, 5 + Math.random() * 2, 0.4); }
		}
		for (const it of this.items) {
			if (it.taken) continue;
			const pulse = Math.max(0, Math.sin(t * 2.2 + it.ph));
			it.glint.material.opacity = pulse * pulse * 0.9;
			it.glint.scale.setScalar(0.1 + pulse * 0.18);
		}
		// portes en mouvement
		for (const d of this.doors) {
			if (!d.open || d.t >= 1) continue;
			d.t = Math.min(1, d.t + dt / (d.kind === '3' ? 2.5 : d.kind === '1' ? 1.6 : 0.7));
			const e = 1 - Math.pow(1 - d.t, 3);
			for (const L of d.leaves) {
				if (L.pivot) L.pivot.rotation.y = L.dir * d.sign * e * 1.75;
				if (L.slab) L.slab.position.y = 1.5 + e * 2.9;
				if (L.slide) L.slide.position.x = L.x0 + L.dir * e * 3.6;
			}
		}
		// poussière : enroulée autour du joueur, poussée par le vent dehors
		const p = this.dust.geometry.attributes.position;
		const wind = this.isIndoor(player.x, player.z) ? 0.05 : 1.2;
		for (let i = 0; i < p.count; i++) {
			let x = p.getX(i) + dt * (wind + Math.sin(t + i) * 0.1), y = p.getY(i) + Math.sin(t * 0.7 + i) * dt * 0.05, z = p.getZ(i) + Math.cos(t * 0.5 + i) * dt * 0.08;
			x = player.x - 15 + ((x - player.x + 15) % 30 + 30) % 30;
			z = player.z - 15 + ((z - player.z + 15) % 30 + 30) % 30;
			p.setXYZ(i, x, y, z);
		}
		p.needsUpdate = true;
		if (this.gridFade > 0) {
			this.gridFade = Math.max(0, this.gridFade - dt / 4);
			for (const m of this.skyMats || []) m.emissiveIntensity = 0.9 * this.gridFade * (Math.random() < 0.1 ? 0.3 : 1);
		}
		if (this.holo) this.holo.material.opacity = Math.random() < 0.03 ? 0.2 : 0.75;
	}

	// Coupure de courant dans la clinique (piège du badge).
	blackout(region) {
		for (const L of this.lights) if (L.region === region) L.dead = true;
	}

	// --- requêtes du jeu --------------------------------------------------------------

	cellOf(x, z) { return [Math.floor(x), Math.floor(z)]; }

	isIndoor(x, z) { return this.floorOf(Math.floor(x), Math.floor(z)) === 'in'; }

	// Surface sous les pieds, pour le son des pas : carrelage dedans, fonte des plaques d'égout,
	// flaque, gravier de la cour du poste, bitume mouillé partout ailleurs (il pleut toujours).
	surfaceAt(x, z) {
		const c = Math.floor(x), r = Math.floor(z);
		if (this.floorOf(c, r) === 'in') return 'in';
		if (!this._metalCells) this._metalCells = new Set((this.decorPlan || []).filter((d) => d.id === 'manhole').map((d) => key(d.c, d.r)));
		if (this._metalCells.has(key(c, r))) return 'metal';
		for (const [px, pz, pr] of this.puddles || []) if ((px - x) ** 2 + (pz - z) ** 2 < pr * pr) return 'splash';
		return this.region(c, r) === 'sub' ? 'gravel' : 'wet';
	}

	blocked(c, r) {
		const ch = this.at(c, r);
		if (WALLS.has(ch) || PROPS.has(ch) || this.solid.has(key(c, r))) return true;
		const d = this.doorAt.get(key(c, r));
		return !!(d && !d.open);
	}

	// Cercle contre les cases pleines : renvoie la position corrigée.
	collide(x, z, rad) {
		for (let it = 0; it < 2; it++) {
			const c0 = Math.floor(x - rad), c1 = Math.floor(x + rad), r0 = Math.floor(z - rad), r1 = Math.floor(z + rad);
			for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
				if (!this.blocked(c, r)) continue;
				const nx = Math.max(c, Math.min(x, c + 1)), nz = Math.max(r, Math.min(z, r + 1));
				const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
				if (d < rad) {
					if (d < 1e-5) { x += rad; continue; }
					x = nx + dx / d * rad;
					z = nz + dz / d * rad;
				}
			}
		}
		return { x, z };
	}

	// Ligne de vue au niveau des yeux (les meubles bas ne gênent pas).
	los(x1, z1, x2, z2, eye = 1.6) {
		const dx = x2 - x1, dz = z2 - z1, d = Math.hypot(dx, dz);
		const n = Math.ceil(d / 0.25);
		for (let i = 1; i < n; i++) {
			const x = x1 + dx * i / n, z = z1 + dz * i / n;
			const c = Math.floor(x), r = Math.floor(z);
			if (this.heights[r * this.W + c] > eye || (c < 0 || r < 0 || c >= this.W || r >= this.H)) return false;
		}
		return true;
	}

	// Tir : renvoie la distance du premier obstacle fixe et sa normale.
	ray(o, d, max = 60) {
		const step = 0.03;
		let pc = Math.floor(o.x), pr = Math.floor(o.z);
		for (let s = step; s < max; s += step) {
			const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
			if (y <= 0) return { dist: s, point: new THREE.Vector3(x, 0, z), normal: new THREE.Vector3(0, 1, 0), kind: 'floor' };
			const c = Math.floor(x), r = Math.floor(z);
			if (y >= H_IN && this.floorOf(c, r) === 'in') return { dist: s, point: new THREE.Vector3(x, H_IN, z), normal: new THREE.Vector3(0, -1, 0), kind: 'ceiling' };
			if (c < 0 || r < 0 || c >= this.W || r >= this.H) return null;
			const h = this.heights[r * this.W + c];
			if (h > 0 && y < h) {
				const n = new THREE.Vector3(c !== pc ? -Math.sign(d.x) : 0, 0, r !== pr ? -Math.sign(d.z) : 0);
				if (n.lengthSq() === 0) n.set(0, 1, 0);
				const kind = h > 50 ? 'wall' : this.at(c, r) === 'c' ? 'metal' : 'prop';
				return { dist: s, point: new THREE.Vector3(x, y, z), normal: n.normalize(), kind };
			}
			pc = c; pr = r;
		}
		return null;
	}

	// --- chemins des monstres (A*, 8 directions, pas de coin coupé) ---------------------

	_nav() {
		this.walk = new Uint8Array(this.W * this.H);
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) this.walk[r * this.W + c] = this.blocked(c, r) ? 0 : 1;
	}

	path(x1, z1, x2, z2, limit = 1500) {
		const W = this.W;
		const s = Math.floor(z1) * W + Math.floor(x1), goal = Math.floor(z2) * W + Math.floor(x2);
		if (!this.walk[goal]) return null;
		const open = [s], came = new Map([[s, -1]]), gs = new Map([[s, 0]]);
		const hf = (i) => Math.hypot(i % W - goal % W, Math.floor(i / W) - Math.floor(goal / W));
		const fs = new Map([[s, hf(s)]]);
		let n = 0;
		while (open.length && n++ < limit) {
			let bi = 0;
			for (let i = 1; i < open.length; i++) if (fs.get(open[i]) < fs.get(open[bi])) bi = i;
			const cur = open.splice(bi, 1)[0];
			if (cur === goal) {
				const out = [];
				let k = cur;
				while (k !== -1) { out.push({ x: k % W + 0.5, z: Math.floor(k / W) + 0.5 }); k = came.get(k); }
				return out.reverse();
			}
			const cx = cur % W, cz = Math.floor(cur / W);
			for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
				const nx = cx + dx, nz = cz + dz;
				if (nx < 0 || nz < 0 || nx >= W || nz >= this.H) continue;
				const ni = nz * W + nx;
				if (!this.walk[ni]) continue;
				if (dx && dz && (!this.walk[cz * W + nx] || !this.walk[nz * W + cx])) continue;
				const g = gs.get(cur) + (dx && dz ? 1.414 : 1);
				if (g < (gs.get(ni) ?? Infinity)) {
					came.set(ni, cur);
					gs.set(ni, g);
					fs.set(ni, g + hf(ni));
					if (!open.includes(ni)) open.push(ni);
				}
			}
		}
		return null;
	}
}

void fbm;

Object.assign(World.prototype, arenaMethods, carMethods, meteoMethods, decorMethods, facadeMethods);
