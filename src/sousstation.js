// La sous-station Corvane : transformateurs (couverts contre les arcs), relais à couper,
// disjoncteur général, pylônes et câbles. Méthodes ajoutées au monde (voir world.js).
import * as THREE from 'three';
import { signTexture } from './textures.js';
import { nx, nz } from './carte.js';

const WALLS = new Set(['B', '#']);
const key = (c, r) => c + ',' + r;

// Panneau peint (texte sombre sur fond jaune ou gris), pour les étiquettes du poste.
function plate(lines, bg = '#d8b020', fg = '#111', w = 512, h = 256) {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	const k = c.getContext('2d');
	k.fillStyle = bg; k.fillRect(0, 0, w, h);
	k.strokeStyle = fg; k.lineWidth = 14; k.strokeRect(10, 10, w - 20, h - 20);
	k.fillStyle = fg; k.textAlign = 'center'; k.textBaseline = 'middle';
	const fs = Math.floor(h / (lines.length + 1.2));
	lines.forEach((l, i) => { k.font = `bold ${i === 0 ? fs : Math.floor(fs * 0.62)}px Arial, sans-serif`; k.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 0.95); });
	// salissures
	for (let i = 0; i < 260; i++) { k.fillStyle = `rgba(40,25,10,${Math.random() * 0.25})`; k.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 10, 2 + Math.random() * 6); }
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

// Plaques peintes fournies en image (assets/decor/tex), à la place des plaques dessinées.
const TL = new THREE.TextureLoader();
function imgPlate(name, rough = 0.6) {
	const t = TL.load(`assets/decor/tex/${name}.jpg`);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return new THREE.MeshStandardMaterial({ map: t, color: 0x8c8c8c, roughness: rough, metalness: 0.15 });
}

export const arenaMethods = {
	_amats() {
		if (this._am) return this._am;
		const T = this.tex;
		this._am = {
			tank: new THREE.MeshStandardMaterial({ map: T.rust.map, normalMap: T.rust.normalMap, roughnessMap: T.rust.roughnessMap, color: 0x4a5250, metalness: 0.55 }),
			steel: new THREE.MeshStandardMaterial({ color: 0x2c3033, roughness: 0.45, metalness: 0.8 }),
			galv: new THREE.MeshStandardMaterial({ color: 0x41474b, roughness: 0.5, metalness: 0.7 }),
			ceramic: new THREE.MeshStandardMaterial({ color: 0x5a3426, roughness: 0.25 }),
			concrete: this.M.concrete,
			cabinet: new THREE.MeshStandardMaterial({ map: T.rust.map, normalMap: T.rust.normalMap, color: 0x7d8a7a, metalness: 0.5, roughness: 0.6 }),
			cable: new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.6 }),
			copper: new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.3, metalness: 1 }),
			red: new THREE.MeshStandardMaterial({ color: 0x8a1410, roughness: 0.5 }),
			danger: imgPlate('danger_ht'),
		};
		this.gridMats = this.gridMats || [];
		return this._am;
	},

	// Lueur cyan du Réseau : un matériau émissif qu'on éteindra à la fin.
	_glow(i = 2.6) {
		const m = new THREE.MeshStandardMaterial({ color: 0x021820, emissive: 0x38e0ff, emissiveIntensity: i });
		this.gridMats = this.gridMats || [];
		this.gridMats.push({ m, base: i });
		return m;
	},

	_wallDir(c, r) {
		for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (WALLS.has(this.at(c + dx, r + dz))) return [dx, dz];
		return [0, -1];
	},

	// Transformateur : cuve, radiateurs, traversées en céramique, capots qui luisent.
	_transformer(c, r, done) {
		let c1 = c, r1 = r;
		while (this.at(c1 + 1, r) === 'T') c1++;
		while (this.at(c, r1 + 1) === 'T') r1++;
		for (let y = r; y <= r1; y++) for (let x = c; x <= c1; x++) done.add(key(x, y));
		const A = this._amats();
		const w = c1 - c + 1, h = r1 - r + 1;
		const g = new THREE.Group();
		g.position.set(c + w / 2, 0, r + h / 2);
		const along = w >= h;
		if (!along) g.rotation.y = Math.PI / 2;
		const L = Math.max(w, h), D = Math.min(w, h);
		this._mesh(new THREE.BoxGeometry(L - 0.05, 0.22, D - 0.05), A.concrete, 0, 0.11, 0, g);
		const TW = L - 0.55, TD = D - 0.8;
		this._mesh(new THREE.BoxGeometry(TW, 1.9, TD), A.tank, 0, 0.22 + 0.95, 0, g);
		this._mesh(new THREE.BoxGeometry(TW + 0.1, 0.08, TD + 0.1), A.steel, 0, 2.16, 0, g);
		// radiateurs sur les deux longs côtés
		const fin = new THREE.BoxGeometry(0.035, 1.45, 0.3);
		for (const s of [-1, 1]) {
			for (let x = -TW / 2 + 0.15; x <= TW / 2 - 0.1; x += 0.13) this._mesh(fin, A.galv, x, 1.15, s * (TD / 2 + 0.17), g).castShadow = false;
			this._mesh(new THREE.CylinderGeometry(0.05, 0.05, TW - 0.2, 8), A.galv, 0, 1.9, s * (TD / 2 + 0.17), g).rotation.z = Math.PI / 2;
			this._mesh(new THREE.CylinderGeometry(0.05, 0.05, TW - 0.2, 8), A.galv, 0, 0.45, s * (TD / 2 + 0.17), g).rotation.z = Math.PI / 2;
		}
		// conservateur d'huile
		const cons = this._mesh(new THREE.CylinderGeometry(0.22, 0.22, TW * 0.6, 14), A.tank, -TW * 0.15, 2.55, -TD / 2 + 0.15, g);
		cons.rotation.z = Math.PI / 2;
		this._mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), A.steel, -TW * 0.15, 2.3, -TD / 2 + 0.15, g);
		// traversées haute tension
		const disc = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12);
		const cap = this._glow(2.4);
		for (let k = -1; k <= 1; k++) {
			const bx = k * (TW / 3.2), bz = 0.15;
			this._mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 8), A.ceramic, bx, 2.55, bz, g);
			for (let j = 0; j < 6; j++) this._mesh(disc, A.ceramic, bx, 2.25 + j * 0.11, bz, g).castShadow = false;
			this._mesh(new THREE.SphereGeometry(0.075, 10, 8), cap, bx, 2.98, bz, g).castShadow = false;
		}
		// plaque de danger sur les deux faces
		for (const s of [-1, 1]) {
			const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.49), A.danger);
			p.position.set(TW / 2 - 0.6, 1.4, s * (TD / 2 + 0.34));
			if (s < 0) p.rotation.y = Math.PI;
			g.add(p);
		}
		this.scene.add(g);
		(this.transformers = this.transformers || []).push({ x: c + w / 2, z: r + h / 2 });
	},

	// Relais du poste : armoire, voyants, grand levier. Il alimente le Lineman tant qu'il est enclenché.
	_relay(c, r) {
		const A = this._amats();
		const wall = this._wallDir(c, r);
		const idx = (this.relays = this.relays || []).length;
		const g = new THREE.Group();
		g.position.set(c + 0.5 + wall[0] * 0.2, 0, r + 0.5 + wall[1] * 0.2);
		g.rotation.y = Math.atan2(wall[0], wall[1]);
		this._mesh(new THREE.BoxGeometry(0.95, 0.12, 0.5), A.concrete, 0, 0.06, 0, g);
		this._mesh(new THREE.BoxGeometry(0.9, 1.6, 0.45), A.cabinet, 0, 0.92, 0, g);
		// portes et charnières (face avant : -z local)
		for (const s of [-1, 1]) this._mesh(new THREE.BoxGeometry(0.43, 1.5, 0.02), A.cabinet, s * 0.225, 0.92, -0.235, g);
		this._mesh(new THREE.BoxGeometry(0.02, 1.5, 0.03), A.steel, 0, 0.92, -0.245, g);
		const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), 'ABC'[idx] ? imgPlate('relais_' + 'abc'[idx]) : new THREE.MeshStandardMaterial({ map: plate([`RELAIS ${idx + 1}`, 'ALIM. LIGNE 7'], '#c8c8b8'), roughness: 0.7 }));
		lab.position.set(0, 1.45, -0.255);
		lab.rotation.y = Math.PI;
		g.add(lab);
		const lamps = [];
		for (let k = 0; k < 3; k++) {
			const m = new THREE.MeshStandardMaterial({ color: 0x021820, emissive: 0x38e0ff, emissiveIntensity: 3 });
			this._mesh(new THREE.SphereGeometry(0.035, 10, 8), m, -0.12 + k * 0.12, 1.22, -0.255, g).castShadow = false;
			lamps.push(m);
		}
		// gaine qui monte le long du mur
		this._mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 10), A.galv, -0.3, 2.9, 0.12, g);
		this._mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 10), A.galv, 0.3, 2.9, 0.12, g);
		// levier sur le côté droit
		const pivot = new THREE.Group();
		pivot.position.set(0.5, 1.15, -0.05);
		g.add(pivot);
		this._mesh(new THREE.BoxGeometry(0.06, 0.12, 0.12), A.steel, 0, 0, 0, pivot);
		const arm = this._mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), A.steel, 0, 0.27, 0, pivot);
		void arm;
		this._mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), A.red, 0, 0.58, 0, pivot);
		pivot.rotation.z = -0.25;
		this.scene.add(g);
		const hum = this.audio.loop('hum', { x: c + 0.5, y: 1.2, z: r + 0.5 }, { vol: 0.12, ref: 1.2, rev: 0.2 });
		// grésillement du relais sous tension : il guide l'oreille vers les relais encore actifs
		const crackle = this.audio.loop('crackle', { x: c + 0.5, y: 1.6, z: r + 0.5 }, { vol: 0.2, ref: 1.0, rev: 0.15 });
		const front = { x: c + 0.5 - wall[0] * 0.6, z: r + 0.5 - wall[1] * 0.6 };
		this.relays.push({ idx, x: c + 0.5, z: r + 0.5, fx: front.x, fz: front.z, on: true, lamps, pivot, hum, crackle, t: 0, name: 'ABC'[idx] });
	},

	cutRelay(R) {
		if (!R.on) return;
		R.on = false;
		R.t = 0;
		for (const m of R.lamps) { m.emissive.set(0xff2010); m.emissiveIntensity = 2; }
		if (R.cable) R.cable.emissiveIntensity = 0.02;
		this.audio.setLoopVol(R.hum, 0);
		this.audio.setLoopVol(R.crackle, 0);
	},

	// Disjoncteur général : coupe tout le Réseau de Saltmarrow.
	_breaker(c, r) {
		const A = this._amats();
		const wall = this._wallDir(c, r);
		const g = new THREE.Group();
		g.position.set(c + 0.5 + wall[0] * 0.25, 0, r + 0.5 + wall[1] * 0.25);
		g.rotation.y = Math.atan2(wall[0], wall[1]);
		this._mesh(new THREE.BoxGeometry(1.5, 2.1, 0.4), A.steel, 0, 1.05, 0, g);
		this._mesh(new THREE.BoxGeometry(1.3, 1.0, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.6 }), 0, 1.25, -0.21, g);
		const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.32), new THREE.MeshStandardMaterial({ map: plate(['DISJONCTEUR GÉNÉRAL', 'RÉSEAU ASHGRID — SALTMARROW'], '#c8c8b8', 768, 240), roughness: 0.7 }));
		lab.position.set(0, 1.92, -0.205);
		lab.rotation.y = Math.PI;
		g.add(lab);
		// cadrans
		const dial = signTexture('63 kV', '#3ff4ff', 256, 128);
		const dm = new THREE.MeshBasicMaterial({ map: dial, toneMapped: false });
		for (const x of [-0.4, 0.4]) {
			const d = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), dm);
			d.position.set(x, 1.55, -0.235);
			d.rotation.y = Math.PI;
			g.add(d);
		}
		this.gridMats = this.gridMats || [];
		this.gridMats.push({ m: dm, basic: true });
		// sectionneur à couteaux : deux lames de cuivre et une grande poignée
		const pivot = new THREE.Group();
		pivot.position.set(0, 0.95, -0.3);
		g.add(pivot);
		for (const x of [-0.25, 0, 0.25]) {
			this._mesh(new THREE.BoxGeometry(0.04, 0.5, 0.02), A.copper, x, 0.25, 0, pivot);
			this._mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), A.ceramic, x, 0, 0.05, g).position.set(x, 0.95, -0.25);
			this._mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), A.ceramic, x, 1.45, -0.25, g);
		}
		this._mesh(new THREE.BoxGeometry(0.6, 0.04, 0.04), A.steel, 0, 0.42, -0.02, pivot);
		this._mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), A.red, 0, 0.42, -0.16, pivot).rotation.x = Math.PI / 2;
		pivot.rotation.x = 0;     // levé : 0 ; abaissé : vers le joueur
		const lamp = this._glow(3);
		this._mesh(new THREE.SphereGeometry(0.04, 10, 8), lamp, 0.62, 1.9, -0.21, g).castShadow = false;
		this.scene.add(g);
		this.breaker = { x: c + 0.5, z: r + 0.5, pivot, t: -1 };
	},

	// Câbles, pylônes, panneaux, lumières du poste.
	_arena() {
		if (!this.bossSpawn) return;
		const A = this._amats();
		const S = this.bossSpawn;
		// pylônes en treillis dans deux coins de la cour
		const pylon = (x, z, hgt) => {
			const g = new THREE.Group();
			g.position.set(x, 0, z);
			const base = 0.55, top = 0.18;
			const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
			const seg = (a, b, rad = 0.035) => {
				const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
				const len = va.distanceTo(vb);
				const m = new THREE.Mesh(new THREE.BoxGeometry(rad, len, rad), A.galv);
				m.position.copy(va).add(vb).multiplyScalar(0.5);
				m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
				m.castShadow = true;
				g.add(m);
			};
			const at = (sx, sz, y) => { const k = base + (top - base) * (y / hgt); return [sx * k, y, sz * k]; };
			for (const [sx, sz] of legs) seg(at(sx, sz, 0), at(sx, sz, hgt), 0.07);
			for (let y = 0; y < hgt - 0.5; y += 1.6) {
				for (let i = 0; i < 4; i++) {
					const [ax, az] = legs[i], [bx, bz] = legs[(i + 1) % 4];
					seg(at(ax, az, y), at(bx, bz, y + 1.6));
					seg(at(ax, az, y + 1.6), at(bx, bz, y + 1.6));
				}
			}
			const arms = [];
			for (const y of [hgt - 2.6, hgt - 0.6]) {
				seg([-2.2, y, 0], [2.2, y, 0], 0.09);
				for (const s of [-1, 1]) {
					seg(at(s, 1, y - 1.2), [s * 2.2, y, 0]);
					const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), A.ceramic);
					ins.position.set(s * 2.0, y - 0.3, 0);
					g.add(ins);
					arms.push(new THREE.Vector3(x + s * 2.0, y - 0.6, z));
				}
			}
			this.scene.add(g);
			this.solid.add(key(Math.floor(x), Math.floor(z)));
			this.heights[Math.floor(z) * this.W + Math.floor(x)] = 99;
			return arms;
		};
		const p1 = pylon(nx(62.5), nz(31.5), 15), p2 = pylon(nx(77.5), nz(32.5), 15);
		// câbles aériens qui pendent entre pylônes et vers la ville (au-dessus des toits)
		const sag = (a, b, drop, rad = 0.03, mat = A.cable) => {
			const pts = [];
			for (let i = 0; i <= 16; i++) {
				const t = i / 16;
				const p = a.clone().lerp(b, t);
				p.y -= Math.sin(Math.PI * t) * drop;
				pts.push(p);
			}
			const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, rad, 5, false), mat);
			this.scene.add(m);
			return m;
		};
		for (let i = 0; i < p1.length; i++) {
			sag(p1[i], p2[i], 1.2);
			sag(p2[i], new THREE.Vector3(p2[i].x + 30, p2[i].y + 6, p2[i].z - 25), 2.5);
			sag(p1[i], new THREE.Vector3(p1[i].x - 34, p1[i].y + 4, p1[i].z - 30), 3.0);
		}
		// câbles au sol : des trois relais jusqu'à lui. Ils s'éteignent quand on coupe le relais.
		for (const R of this.relays || []) {
			const mat = new THREE.MeshStandardMaterial({ color: 0x050a0c, emissive: 0x38e0ff, emissiveIntensity: 0.45, roughness: 0.4 });
			const a = new THREE.Vector3(R.fx, 0.05, R.fz), b = new THREE.Vector3(S.x, 0.05, S.z);
			const pts = [];
			for (let i = 0; i <= 12; i++) {
				const t = i / 12;
				const p = a.clone().lerp(b, t);
				p.x += Math.sin(t * 9 + R.idx) * 0.35 * Math.sin(Math.PI * t);
				p.z += Math.cos(t * 7 + R.idx * 2) * 0.35 * Math.sin(Math.PI * t);
				pts.push(p);
			}
			const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.032, 6, false), mat);
			tube.receiveShadow = true;
			this.scene.add(tube);
			R.cable = mat;
		}
		// panneaux sur les murs de la cour
		for (const [x, z, ry] of [[61.98, 11.5, Math.PI / 2], [82.02, 16, -Math.PI / 2], [72, 33.98, Math.PI], [66, 4.02, 0], [55.02, 13, Math.PI / 2]]) {
			const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), A.danger);
			p.position.set(nx(x, z), 2.0, nz(z, x));
			p.rotation.y = ry;
			this.scene.add(p);
		}
		// lumières froides des transformateurs (deux seulement : chaque lampe coûte cher)
		for (const [x, z] of [[67, 13], [75, 26]]) {
			const light = new THREE.PointLight(0x38e0ff, 22, 14, 1.6);
			light.position.set(x, 3.4, z);
			this.scene.add(light);
			this.lights.push({ light, base: 22, mode: 'neon', ph: x, region: 'sub', pos: light.position.clone() });
		}
		this.audio.loop('hum', { x: S.x, y: 2.5, z: S.z }, { vol: 0.35, ref: 3, rev: 0.4 });
	},

	// Le Réseau tombe : tout s'éteint, quartier par quartier.
	gridDown() {
		for (const L of this.lights) if (!L.dead) L.dying = 0.3 + Math.random() * 3.2;
		for (const l of this.decorLamps || []) if (!l.dead) l.dying = 0.3 + Math.random() * 3.2;
		for (const g of this.gridMats || []) {
			if (g.basic) g.m.color.set(0x050505);
			else g.m.emissiveIntensity = 0;
		}
		for (const R of this.relays || []) this.cutRelay(R);
		if (this.holo) this.holo.visible = false;
		this.gridFade = 1;
		for (const l of this.audio.loops) if (l.name === 'hum' || l.name === 'radio' || l.name === 'crackle') this.audio.setLoopVol(l, 0);
	},
};
