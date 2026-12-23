// Façades des rues et fond de ville.
// Les murs de brique tournés vers la rue (world.facadeRuns) sont habillés avec deux kits modulaires
// Poly Haven (immeuble et usine, trame de 3 m) : étages percés de fenêtres, bandeau,
// couronnement, plus des escaliers de secours, des descentes d'eau et des rideaux de fer.
// Le mur de brique d'origine reste derrière, en retrait (voir world._walls), pour les fenêtres en creux.
// Tout est posé en instances : une pièce du kit = un InstancedMesh par matériau.
// Au-delà des murs, un fond de ville en blocs simples (façade dessinée, quelques fenêtres allumées).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KITS = {
	immeuble: 'assets/decor3d/kit_immeuble.glb',
	usine: 'assets/decor3d/kit_usine.glb',
	escalier: 'assets/decor3d/kit_escalier.glb',
	gouttiere: 'assets/decor3d/kit_gouttiere.glb',
	rideau: 'assets/decor3d/kit_rideau_vitrine.glb',
	grande: 'assets/decor3d/usine_facade.glb',   // façade d'usine d'un seul tenant (4 étages), pour la cour de la sous-station
};
const GRANDE_L = 13.76, GRANDE_H = 16.12;   // taille d'origine de la grande façade
// Tour-relais : à TOUR.dx m à l'est de la carte, au milieu ; emprise ± rx, ± rz (le fond de ville lui laisse la place)
export const TOUR = { dx: 16, rx: 15, rz: 12, s: 1.25 };
const FLOOR = 3;   // hauteur d'un étage du kit
// Revêtements de mur (Poly Haven, CC0) donnés au hasard aux immeubles ; rep = tuiles par panneau de 3 m.
// null : la matière d'origine du kit (la brique de l'usine ; l'enduit orangé de l'immeuble, trop plat, n'est plus tiré).
const MURS = {
	immeuble: ['damaged_plaster', 'red_brick_03', 'dark_brick_wall', 'brick_wall_02', 'red_brick_03', 'damaged_plaster'],
	usine: [null, null, 'brick_wall_02', 'dark_brick_wall'],
};
const REP = { damaged_plaster: 1, red_brick_03: 2, dark_brick_wall: 2.6, brick_wall_02: 1.8 };

function rng(seed) {
	let s = seed >>> 0;
	return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (R, a) => a[Math.floor(R() * a.length)];

// Une pièce de kit : ses maillages, avec leur position par rapport à l'origine de la pièce.
function pieces(scene) {
	scene.updateMatrixWorld(true);
	const out = {};
	const root = scene.children.length === 1 && !scene.children[0].isMesh ? scene.children[0] : scene;
	for (const node of root.children) {
		const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
		const parts = [];
		node.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, rel: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); });
		if (!parts.length) continue;
		const box = new THREE.Box3();
		for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox.clone().applyMatrix4(p.rel)); }
		out[node.name] = { parts, box };
	}
	return out;
}

// Fenêtres et portes : chaque mur percé « wall_X » a sa menuiserie « X ».
function openings(P) {
	const ground = [], upper = [], doors = [];
	for (const name of Object.keys(P)) {
		if (!name.startsWith('wall_') || /standard|pier|corner|angled|garage/.test(name)) continue;
		const ins = name.slice(5);
		if (!P[ins]) continue;
		const b = P[ins].box, h = b.max.y - b.min.y;
		if (h > 2.6 || b.max.x - b.min.x > 3.05) continue;
		const pair = { wall: name, ins };
		if (ins.includes('door')) (ins.includes('window') ? ground : doors).push(pair);
		else if (b.min.y < 0.1) ground.push(pair);
		else upper.push(pair);
	}
	return { ground, upper, doors };
}

export const facadeMethods = {
	_facades(H_OUT) {
		const loader = new GLTFLoader();
		const load = (u) => new Promise((res) => loader.load(u, (g) => res(g.scene), undefined, () => res(null)));
		const names = Object.keys(KITS);
		this.facadesReady = Promise.all(names.map((n) => load(KITS[n]))).then((scenes) => {
			const K = {};
			names.forEach((n, i) => { if (scenes[i]) K[n] = pieces(scenes[i]); });
			if (!K.immeuble || !K.usine) return 0;
			// grande façade : béton un peu sali, relief adouci (moins de scintillement sur les montants de fenêtre)
			if (K.grande && K.grande.usine_facade) for (const p of K.grande.usine_facade.parts) { p.mat.color.setScalar(0.82); p.mat.normalScale.set(0.6, 0.6); p.mat.vertexColors = false; }
			return this._facadeBuild(K, H_OUT);
		});
		this._fondVille(H_OUT);
		this._tourRelais();
	},

	// Tour-relais sur pilotis, au-delà de la sous-station (modèle réduit à 44 000 triangles) :
	// silhouette noire sur les nuages, sans brouillard ; feux d'obstacle et lampes de plateforme liés au Réseau.
	_tourRelais() {
		const S = TOUR.s, X = this.W + TOUR.dx, Z = this.H / 2;
		this.tourAt = [X, Z];
		new GLTFLoader().load('assets/decor3d/tour_relais.glb', (g) => {
			const mat = new THREE.MeshStandardMaterial({ color: 0x121317, roughness: 0.9, fog: false });
			g.scene.traverse((o) => { if (o.isMesh) { o.material = mat; o.matrixAutoUpdate = false; } });
			g.scene.scale.setScalar(S);
			g.scene.position.set(X, 0, Z);
			g.scene.updateMatrixWorld(true);
			this.scene.add(g.scene);
			// feux : rouges sur le mât (sommet à 37,9 m, axe en x = 1,2), ambre sur les plateformes
			const R = rng(5150), red = [], amb = [];
			for (const y of [37.9, 30, 24.5]) red.push(X + 1.1 * S, y * S + 0.2, Z);
			for (let i = 0; i < 9; i++) amb.push(X + (R() - 0.5) * 16 * S, (R() < 0.5 ? 15 : 21) * S + R() * 2, Z + (R() - 0.5) * 12 * S);
			const pts = (list, color, size) => {
				const geo = new THREE.BufferGeometry();
				geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
				const m = new THREE.PointsMaterial({ color, size, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
				this.scene.add(new THREE.Points(geo, m));
				(this.gridMats = this.gridMats || []).push({ m, basic: true });
				return m;
			};
			const mr = pts(red, 0xff2a1a, 0.9);
			pts(amb, 0xffa040, 0.45);
			if (this.anim) this.anim.push((t) => { mr.opacity = Math.sin(t * 1.6) > 0 ? 1 : 0.06; });
		}, undefined, () => {});
	},

	_facadeBuild(K, H_OUT) {
		const R = rng(4242);
		const inst = new Map();   // pièce + maillage → matrices
		const lit = this._litGlass || (this._litGlass = new Map());
		// matières de mur : une variante par texture et par kit
		const TL = new THREE.TextureLoader(), texs = {}, wallVar = {};
		const tex = (id, suf, rep, srgb) => {
			const k = id + suf;
			if (!texs[k]) {
				const t = TL.load(`assets/textures/murs/${id}_${suf}.jpg`);
				t.wrapS = t.wrapT = THREE.RepeatWrapping;
				t.repeat.set(rep, rep);
				t.anisotropy = 8;
				if (srgb) t.colorSpace = THREE.SRGBColorSpace;
				texs[k] = t;
			}
			return texs[k];
		};
		const variant = (base, id) => {
			if (!id) return base;
			const k = base.uuid + id;
			if (!wallVar[k]) {
				const m = base.clone();
				const r = REP[id] || 1;
				m.map = tex(id, 'col', r, true);
				m.normalMap = tex(id, 'nrm', r);
				m.roughnessMap = m.aoMap = tex(id, 'arm', r);
				m.metalnessMap = null; m.metalness = 0; m.roughness = 1;
				m.color.setRGB(0.8, 0.78, 0.76);
				m.userData.done = true;
				m.side = THREE.DoubleSide;
				wallVar[k] = m;
			}
			return wallVar[k];
		};
		const isWallMat = (m) => /_plaster$|_brick$/.test(m.name);
		const put = (kit, name, M, o = {}) => {
			const p = K[kit] && K[kit][name];
			if (!p) return;
			p.parts.forEach((part, i) => {
				let mat = part.mat;
				if (o.mur && isWallMat(mat)) mat = variant(mat, o.mur);
				if (o.lit && /glass/i.test(mat.name)) {
					if (!lit.has(mat)) {
						const m = mat.clone();
						m.emissive = new THREE.Color(o.lit);
						m.emissiveIntensity = 0.55;
						lit.set(mat, m);
					}
					mat = lit.get(mat);
				}
				const k = `${kit}|${name}|${i}|${mat.uuid}`;
				if (!inst.has(k)) inst.set(k, { geo: part.geo, mat, list: [] });
				inst.get(k).list.push(new THREE.Matrix4().multiplyMatrices(M, part.rel));
			});
		};
		const kits = { immeuble: openings(K.immeuble), usine: openings(K.usine) };
		// mur adossé à un bâti plein sur d cases de profondeur (ou au bord de la carte)
		const isB = (c, r) => c < 0 || r < 0 || c >= this.W || r >= this.H || this.at(c, r) === 'B';
		const adosse = (dir, line, a0, a1, d) => {
			for (let a = a0 + 0.5; a < a1; a += 1) for (let k = 1; k <= d; k++) {
				const n = line - (dir[0] || dir[1]) * (k - 0.5);
				if (!(dir[0] ? isB(Math.floor(n), Math.floor(a)) : isB(Math.floor(a), Math.floor(n)))) return false;
			}
			return true;
		};
		const volumes = [];
		let grandes = 0;
		const has = (kit, n) => !!(K[kit] && K[kit][n]);
		// repère d'une façade : origine au coin bas droit (vu de la rue), x vers la droite, z vers la rue
		const frame = (dir, x, z, y, sx = 1, sy = 1) => {
			const [dx, dz] = dir;
			const M = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz));
			M.setPosition(x, y, z);
			return M.multiply(new THREE.Matrix4().makeScale(sx, sy, 1));
		};
		let modules = 0;
		for (const f of this.facadeRuns) {
			const { dir, line, a0, a1 } = f;
			const [dx, dz] = dir;
			const right = [dz, -dx];                  // droite vue de la rue
			const P = (a) => (dx !== 0 ? [line, a] : [a, line]);
			const e0 = P(a0), e1 = P(a1);
			const end = e0[0] * right[0] + e0[1] * right[1] > e1[0] * right[0] + e1[1] * right[1] ? e0 : e1;
			const L = a1 - a0, n = Math.max(1, Math.round(L / FLOOR)), w = L / n, sx = w / FLOOR;
			const reg = this.region(Math.floor(end[0] - right[0] * 0.5 + dx * 0.5), Math.floor(end[1] - right[1] * 0.5 + dz * 0.5));
			// cour de la sous-station : les longs murs adossés à un bâti profond reçoivent la grande façade d'usine,
			// étirée pour remplir le mur ; un bloc derrière lui donne une épaisseur et un toit
			if (K.grande && reg === 'sub' && L >= 10 && adosse(dir, line, a0, a1, 4)) {
				const k = Math.max(1, Math.round(L / 11)), w2 = L / k, gx = w2 / GRANDE_L, gs = Math.min(0.95, Math.max(0.72, gx));
				for (let j = 0; j < k; j++) {
					const M = frame(dir, end[0] - right[0] * w2 * j, end[1] - right[1] * w2 * j, 0, gx, gs);
					put('grande', 'usine_facade', M.multiply(new THREE.Matrix4().makeScale(1, 1, gs)));
				}
				const D = 5, h = GRANDE_H * gs;
				const b = new THREE.BoxGeometry(Math.abs(right[0]) * L + Math.abs(dx) * D, h, Math.abs(right[1]) * L + Math.abs(dz) * D);
				b.translate(end[0] - right[0] * L / 2 - dx * (D / 2 + 0.3), h / 2, end[1] - right[1] * L / 2 - dz * (D / 2 + 0.3));
				volumes.push(b);
				grandes++; modules += k;
				(this.facadeUsinesAt = this.facadeUsinesAt || []).push([dir.join(','), line, a0, a1]);
				continue;
			}
			// découpe en immeubles de 1 à 4 travées
			let i = 0;
			while (i < n) {
				const span = Math.min(n - i, 1 + Math.floor(R() * 4));
				const kit = reg === 'sub' || reg === 'garage' || R() < 0.22 ? 'usine' : 'immeuble';
				const O = kits[kit];
				const floors = H_OUT / FLOOR + (R() < 0.35 ? 1 : 0);
				const upA = pick(R, O.upper), upB = R() < 0.5 ? upA : pick(R, O.upper);
				const litCol = R() < 0.8 ? 0xffa050 : 0x9fd0ff;
				const mur = pick(R, MURS[kit]);
				for (let j = 0; j < span; j++, i++) {
					// coin bas droit de la travée i (comptée depuis la droite)
					const x = end[0] - right[0] * w * i, z = end[1] - right[1] * w * i;
					const at = (y, sy = 1) => frame(dir, x, z, y, sx, sy);
					// rez-de-chaussée : vitrine (parfois rideau baissé), porte d'immeuble ou fenêtres
					const g = j === Math.floor(span / 2) && O.doors.length && R() < 0.45 ? pick(R, O.doors) : pick(R, O.ground);
					put(kit, g.wall, at(0), { mur });
					put(kit, g.ins, at(0), { lit: R() < 0.06 ? litCol : 0 });
					if (K.rideau && g.ins.includes('door_window') && R() < 0.5) {
						const b = K[kit][g.ins].box, cw = b.max.x - b.min.x, ch = b.max.y - b.min.y;
						const M = at(0).multiply(new THREE.Matrix4().makeTranslation((b.min.x + b.max.x) / 2, 0, 0.02)).multiply(new THREE.Matrix4().makeScale(cw / 2.1, ch / 1.85, 1));
						put('rideau', R() < 0.5 ? 'rollershutter_window_01_graffiti' : 'rollershutter_window', M);
					}
					// étages
					for (let k = 1; k < floors; k++) {
						const o = (j + k) % 2 ? upA : upB;
						put(kit, o.wall, at(k * FLOOR), { mur });
						put(kit, o.ins, at(k * FLOOR), { lit: R() < 0.07 ? litCol : 0 });
					}
					// bandeau au-dessus du rez-de-chaussée, couronnement (pas de soubassement : il faisait un muret le long des murs)
					const band = has(kit, 'cornice_standard_standard_01') ? 'cornice_standard_standard_01' : 'cornice01_standard_standard_01';
					put(kit, band, at(FLOOR - 0.1));
					const crown = has(kit, 'crown_standard_standard_01') ? 'crown_standard_standard_01' : 'crown_standard_standard_01';
					put(kit, crown, at(floors * FLOOR));
					modules++;
				}
				// limite d'immeuble : pilastre et descente d'eau
				const bx = end[0] - right[0] * w * i, bz = end[1] - right[1] * w * i;
				for (let k = 0; k < floors; k++) put(kit, 'wall_pier_standard_01', frame(dir, bx, bz, k * FLOOR), { mur });
				if (K.gouttiere && i < n) {
					const M = frame(dir, bx - right[0] * 0.3, bz - right[1] * 0.3, 0.3, 1, floors * FLOOR - 0.3);
					put('gouttiere', 'modular_metal_gutter_section', M.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.14)));
				}
				// escalier de secours sur les immeubles de deux travées et plus
				if (K.escalier && kit === 'immeuble' && span >= 2 && R() < 0.55) this._escape(put, frame, dir, end, right, w * (i - span / 2), floors);
			}
		}
		// fusion par matière et par quartier de 24 m : peu d'appels de dessin, et les quartiers hors champ sont écartés
		const CH = 24, chunks = new Map();
		let count = 0, tris = 0;
		const cost = {};
		for (const [ik, { geo, list }] of inst) { const nm = ik.split('|')[1]; cost[nm] = (cost[nm] || 0) + (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length; }
		this.facadeCost = Object.entries(cost).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([n, t]) => n + ':' + Math.round(t / 1000) + 'k').join(' ');
		for (const { geo, mat, list } of inst.values()) {
			if (mat.isMeshStandardMaterial && !mat.userData.done) {
				mat.userData.done = true;
				mat.side = THREE.DoubleSide;
				// enduit d'origine un peu éteint : sous le sodium des lampadaires, il tire trop vers l'orange
				if (isWallMat(mat)) mat.color.multiply(new THREE.Color(0.72, 0.66, 0.64));
			}
			// géométrie réduite à position / normale / uv, sans index, pour pouvoir tout fusionner
			let base = geo.index ? geo.toNonIndexed() : geo.clone();
			for (const n of Object.keys(base.attributes)) if (!['position', 'normal', 'uv'].includes(n)) base.deleteAttribute(n);
			if (!base.attributes.uv || !base.attributes.normal) continue;
			for (const M of list) {
				const e = M.elements, ck = `${mat.uuid}|${Math.floor(e[12] / CH)},${Math.floor(e[14] / CH)}`;
				if (!chunks.has(ck)) chunks.set(ck, { mat, geos: [] });
				const g = base.clone().applyMatrix4(M);
				// miroir (escalier inversé) : remettre les triangles à l'endroit
				if (M.determinant() < 0) { const p = g.attributes.position; for (let k = 0; k < p.count; k += 3) for (const at of [p, g.attributes.normal, g.attributes.uv]) { for (let d = 0; d < at.itemSize; d++) { const t = at.getComponent(k + 1, d); at.setComponent(k + 1, d, at.getComponent(k + 2, d)); at.setComponent(k + 2, d, t); } } }
				chunks.get(ck).geos.push(g);
				count++;
			}
		}
		for (const { mat, geos } of chunks.values()) {
			const g = mergeGeometries(geos);
			if (!g) continue;
			tris += g.attributes.position.count / 3;
			const m = new THREE.Mesh(g, mat);
			m.receiveShadow = true;
			m.matrixAutoUpdate = false;
			this.scene.add(m);
		}
		if (volumes.length) {
			const m = new THREE.Mesh(mergeGeometries(volumes), new THREE.MeshStandardMaterial({ color: 0x45423e, roughness: 0.95 }));
			m.matrixAutoUpdate = false;
			this.scene.add(m);
		}
		this.facadeUsines = grandes;
		this.facadeDraws = chunks.size;
		this.facadeTris = tris;
		this.facadeModules = modules;
		this.facadePieces = count;
		return count;
	},

	// Escalier de secours : paliers à chaque étage, volées alternées, échelle relevée en bas.
	_escape(put, frame, dir, end, right, mid, floors) {
		const cx = end[0] - right[0] * mid, cz = end[1] - right[1] * mid;
		const at = (y, ox, oz, sy = 1, flip = false) => {
			const M = frame(dir, cx + right[0] * ox, cz + right[1] * ox, y, 1, sy);
			M.multiply(new THREE.Matrix4().makeTranslation(0, 0, oz));
			if (flip) M.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
			return M;
		};
		for (let k = 1; k < floors; k++) {
			const y = k * FLOOR + 0.05;
			put('escalier', k === 1 ? 'modular_fire_escape_platform_bottom' : 'modular_fire_escape_platform_middle', at(y - 0.08, -0.1, 0.92));
			put('escalier', k === 1 ? 'modular_fire_escape_railing_bottom' : 'modular_fire_escape_railing_middle', at(y + 0.69, -0.02, 1.15));
			if (k < floors - 1) put('escalier', 'modular_fire_escape_stairs', at(y + 2.4 * 0.75, 0.2, 1.16, 0.75, k % 2 === 0));
		}
		put('escalier', 'modular_fire_escape_ladder_bottom', at(3.25, 1.9, 1.32, 0.35));   // relevée : le bas à 2 m
	},

	// Fond de ville : blocs d'immeubles autour de la carte et sur les grands massifs de murs.
	_fondVille(H_OUT) {
		const R = rng(9119), W = this.W, H = this.H;
		const isB = (c, r) => c < 0 || r < 0 || c >= W || r >= H || this.at(c, r) === 'B';
		// un bloc de taille s × s est posé si tout son pourtour (marge 2) est mur ou hors carte
		const solid = (c0, r0, s, m) => { for (let r = r0 - m; r < r0 + s + m; r++) for (let c = c0 - m; c < c0 + s + m; c++) if (!isB(c, r)) return false; return true; };
		const tex = this._fondVilleTex();
		const mats = [0x6e5a50, 0x5a5650, 0x4c5258, 0x6a6058].map((c) => new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emit, emissive: 0xffffff, emissiveIntensity: 1.0, color: c, roughness: 0.95, fog: false }));
		// sans brouillard : les fenêtres allumées restent visibles de loin ; les murs, noirs, ne se voient qu'aux éclairs
		const beacons = [];
		const roofMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 1 });
		const geos = mats.map(() => []), roofs = [];
		const used = new Set();
		const S = 7, OUT = 11;   // la ville lointaine de world._skyline commence à 12 m du bord
		for (let r0 = -OUT; r0 < H + OUT; r0 += S) for (let c0 = -OUT; c0 < W + OUT; c0 += S) {
			const s = S - 1 - Math.floor(R() * 2);
			const oc = c0 + Math.floor(R() * 2), or = r0 + Math.floor(R() * 2);
			if (!solid(oc, or, s, 2)) continue;
			if (oc + s > this.W + TOUR.dx - TOUR.rx && oc < this.W + TOUR.dx + TOUR.rx && or + s > H / 2 - TOUR.rz && or < H / 2 + TOUR.rz) continue;   // place de la tour-relais
			const inside = oc + s > 0 && or + s > 0 && oc < W && or < H;
			const h = (inside ? H_OUT + FLOOR * (1 + Math.floor(R() * 4)) : H_OUT + FLOOR * (2 + Math.floor(R() * 5)));
			const b = new THREE.BoxGeometry(s, h, s);
			// UV en mètres : la texture couvre 12 m × 12 m (4 travées, 4 étages)
			const uv = b.attributes.uv, pos = b.attributes.position, nrm = b.attributes.normal;
			const u0 = Math.floor(R() * 4) * 3, v0 = Math.floor(R() * 4) * 3;
			for (let k = 0; k < uv.count; k++) {
				const nx = nrm.getX(k), nz = nrm.getZ(k);
				const along = Math.abs(nx) > 0.5 ? pos.getZ(k) : pos.getX(k);
				uv.setXY(k, (along + s / 2 + u0) / 12, (pos.getY(k) + h / 2 + v0) / 12);
				if (Math.abs(nrm.getY(k)) > 0.5) uv.setXY(k, 0, 0);
			}
			b.translate(oc + s / 2, h / 2, or + s / 2);
			geos[Math.floor(R() * mats.length)].push(b);
			// toits : château d'eau, édicule, antennes
			if (R() < 0.6) {
				const t = R() < 0.5 ? new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10) : new THREE.BoxGeometry(1.8, 1.6, 2.2);
				t.translate(oc + 1.5 + R() * (s - 3), h + 0.9 + (R() < 0.3 ? 1.2 : 0), or + 1.5 + R() * (s - 3));
				roofs.push(t);
			}
			if (R() < 0.4) {
				const ah = 3 + R() * 3, ax = oc + 1 + R() * (s - 2), az = or + 1 + R() * (s - 2);
				const a = new THREE.CylinderGeometry(0.04, 0.04, ah, 4);
				a.translate(ax, h + ah / 2, az);
				roofs.push(a);
				if (h > H_OUT + 9) beacons.push([ax, h + ah + 0.1, az]);   // feu d'obstacle sur les plus hautes
			}
			used.add(oc + ',' + or);
		}
		geos.forEach((list, i) => { if (list.length) this.scene.add(new THREE.Mesh(mergeGeometries(list), mats[i])); });
		if (roofs.length) this.scene.add(new THREE.Mesh(mergeGeometries(roofs), roofMat));
		// les fenêtres du fond s'éteignent avec le Réseau
		for (const m of mats) (this.gridMats = this.gridMats || []).push({ m, base: m.emissiveIntensity });
		this.skylineBlocks = used.size;
		// feux rouges d'obstacle qui clignotent lentement
		if (beacons.length) {
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(beacons.flat(), 3));
			const m = new THREE.PointsMaterial({ color: 0xff2a1a, size: 0.5, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
			this.scene.add(new THREE.Points(g, m));
			(this.gridMats = this.gridMats || []).push({ m, basic: true });
			if (this.anim) this.anim.push((t) => { m.opacity = Math.sin(t * 2.2) > 0.2 ? 1 : 0.08; });
		}
	},

	// Texture de façade pour le fond : brique sombre, 4 travées × 4 étages, quelques fenêtres allumées.
	_fondVilleTex() {
		const N = 512, c = document.createElement('canvas'), e = document.createElement('canvas');
		c.width = c.height = e.width = e.height = N;
		const k = c.getContext('2d'), q = e.getContext('2d');
		const R = rng(77);
		k.fillStyle = '#6a5a52'; k.fillRect(0, 0, N, N);
		for (let i = 0; i < 2600; i++) { k.fillStyle = `rgba(${R() < 0.5 ? '20,16,14' : '120,100,90'},${R() * 0.18})`; k.fillRect(R() * N, R() * N, 6 + R() * 14, 3 + R() * 4); }
		q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
		const cell = N / 4;
		for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
			const x = fx * cell + cell * 0.25, y = fy * cell + cell * 0.22, w = cell * 0.5, h = cell * 0.55;
			k.fillStyle = '#3a3230'; k.fillRect(x - 4, y - 4, w + 8, h + 10);
			k.fillStyle = '#0b0d10'; k.fillRect(x, y, w, h);
			k.fillStyle = 'rgba(160,170,180,0.08)'; k.fillRect(x, y, w, h * 0.4);
			k.fillStyle = '#2a2624'; k.fillRect(x + w / 2 - 2, y, 4, h);
			const t = R();
			if (t < 0.3) {
				q.fillStyle = t < 0.04 ? '#4a90c8' : t < 0.18 ? '#d08038' : '#a87040';
				q.fillRect(x, y, w, h);
				q.fillStyle = 'rgba(0,0,0,0.5)'; q.fillRect(x + w / 2 - 2, y, 4, h);
				if (R() < 0.5) q.fillRect(x, y, w * (0.3 + R() * 0.4), h);   // rideau à moitié tiré
			}
		}
		const map = new THREE.CanvasTexture(c), emit = new THREE.CanvasTexture(e);
		for (const t of [map, emit]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
		map.colorSpace = emit.colorSpace = THREE.SRGBColorSpace;
		return { map, emit };
	},
};
