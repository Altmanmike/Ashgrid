// Textures dessinées au lancement (aucun fichier) : couleur, relief et rugosité.
// Toutes se répètent sans couture. À remplacer plus tard par des textures photo.
import * as THREE from 'three';

// bruit de valeur périodique
function hash(x, y, s) {
	let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
	h = (h ^ (h >>> 13)) * 1274126177;
	return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, p, s) {
	const xi = Math.floor(x), yi = Math.floor(y);
	const xf = x - xi, yf = y - yi;
	const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
	const m = (a) => ((a % p) + p) % p;
	const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s);
	const c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, p, s, oct = 4) {
	let v = 0, a = 0.5, f = 1;
	for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, y * f, p * f, s + i * 17); a *= 0.5; f *= 2; }
	return v;
}

// fn(u, v) -> [r, g, b, hauteur, rugosité] avec u, v dans [0, 1[
function make(size, fn, opts = {}) {
	const col = document.createElement('canvas');
	col.width = col.height = size;
	const cx = col.getContext('2d');
	const img = cx.createImageData(size, size);
	const hgt = new Float32Array(size * size);
	const rgh = new Float32Array(size * size);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const [r, g, b, h, ro] = fn(x / size, y / size);
			const i = y * size + x;
			img.data[i * 4] = Math.max(0, Math.min(255, r * 255));
			img.data[i * 4 + 1] = Math.max(0, Math.min(255, g * 255));
			img.data[i * 4 + 2] = Math.max(0, Math.min(255, b * 255));
			img.data[i * 4 + 3] = 255;
			hgt[i] = h;
			rgh[i] = ro;
		}
	}
	cx.putImageData(img, 0, 0);
	// relief -> carte de normales
	const nrm = document.createElement('canvas');
	nrm.width = nrm.height = size;
	const nx = nrm.getContext('2d');
	const nimg = nx.createImageData(size, size);
	const rcv = document.createElement('canvas');
	rcv.width = rcv.height = size;
	const rx = rcv.getContext('2d');
	const rimg = rx.createImageData(size, size);
	const st = opts.bump ?? 2.0;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const i = y * size + x;
			const l = hgt[y * size + (x - 1 + size) % size], r = hgt[y * size + (x + 1) % size];
			const u = hgt[((y - 1 + size) % size) * size + x], d = hgt[((y + 1) % size) * size + x];
			let ax = (l - r) * st, ay = (d - u) * st, az = 1;
			const len = Math.hypot(ax, ay, az);
			nimg.data[i * 4] = (ax / len * 0.5 + 0.5) * 255;
			nimg.data[i * 4 + 1] = (ay / len * 0.5 + 0.5) * 255;
			nimg.data[i * 4 + 2] = (az / len * 0.5 + 0.5) * 255;
			nimg.data[i * 4 + 3] = 255;
			const ro = Math.max(0, Math.min(1, rgh[i])) * 255;
			rimg.data[i * 4] = 0; rimg.data[i * 4 + 1] = ro; rimg.data[i * 4 + 2] = 0; rimg.data[i * 4 + 3] = 255;
		}
	}
	nx.putImageData(nimg, 0, 0);
	rx.putImageData(rimg, 0, 0);
	const t = (c, srgb) => {
		const tex = new THREE.CanvasTexture(c);
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		tex.anisotropy = 8;
		if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	};
	return { map: t(col, true), normalMap: t(nrm, false), roughnessMap: t(rcv, false) };
}

const clamp = (x) => Math.max(0, Math.min(1, x));

export function buildTextures() {
	const T = {};
	// Asphalte craquelé, sable dans les fissures.
	T.asphalt = make(512, (u, v) => {
		const n = fbm(u * 32, v * 32, 32, 1, 3), m = fbm(u * 4, v * 4, 4, 2);
		const crack = Math.abs(fbm(u * 6, v * 6, 6, 3, 4) - 0.5) < 0.012 ? 1 : 0;
		const sand = clamp((fbm(u * 3, v * 3, 3, 9) - 0.55) * 4);
		const g = 0.1 + n * 0.08 + m * 0.05;
		let c = [g, g * 0.97, g * 0.93];
		c = c.map((x, k) => x * (1 - sand) + [0.42, 0.33, 0.22][k] * sand * (0.8 + n * 0.3));
		const oil = clamp((fbm(u * 5, v * 5, 5, 11) - 0.7) * 6);
		c = c.map((x) => x * (1 - oil * 0.5));
		return [c[0] * (1 - crack * 0.6), c[1] * (1 - crack * 0.6), c[2] * (1 - crack * 0.6), n * 0.6 - crack * 0.8 + sand * 0.2, 0.85 - oil * 0.5 + sand * 0.1];
	}, { bump: 3 });
	// Béton taché, joints de coffrage.
	T.concrete = make(512, (u, v) => {
		const n = fbm(u * 16, v * 16, 16, 4), m = fbm(u * 3, v * 3, 3, 5);
		const seam = (Math.abs(((u * 2) % 1) - 0.5) > 0.495 || Math.abs(((v * 2) % 1) - 0.5) > 0.496) ? 1 : 0;
		const streak = clamp((fbm(u * 10, v * 1.2, 10, 6) - 0.55) * 3) * (1 - v);
		const g = 0.36 + n * 0.12 + m * 0.1 - streak * 0.15 - seam * 0.12;
		return [g, g * 0.97, g * 0.92, n * 0.5 - seam * 0.6, 0.9];
	});
	// Brique sale (façades).
	T.brick = make(512, (u, v) => {
		const rows = 24, cols = 6;
		const row = Math.floor(v * rows), off = (row % 2) * 0.5;
		const bu = (u * cols + off) % 1, bv = (v * rows) % 1;
		const mortar = bu < 0.04 || bv < 0.1 ? 1 : 0;
		const id = hash(Math.floor(u * cols + off), row, 7);
		const n = fbm(u * 40, v * 40, 40, 8, 3);
		const soot = clamp(fbm(u * 2, v * 2, 2, 12) * 1.3 - 0.35);
		let c = mortar ? [0.3, 0.28, 0.25] : [0.34 + id * 0.12, 0.15 + id * 0.05, 0.1 + id * 0.03];
		c = c.map((x) => x * (0.8 + n * 0.4) * (1 - soot * 0.55));
		return [c[0], c[1], c[2], mortar ? 0 : 0.6 + n * 0.3, 0.92];
	}, { bump: 4 });
	// Carrelage blanc crasseux (clinique).
	T.tiles = make(512, (u, v) => {
		const k = 8;
		const tu = (u * k) % 1, tv = (v * k) % 1;
		const grout = tu < 0.04 || tv < 0.04 ? 1 : 0;
		const id = hash(Math.floor(u * k), Math.floor(v * k), 3);
		const n = fbm(u * 24, v * 24, 24, 13, 3);
		const dirt = clamp((fbm(u * 3, v * 3, 3, 14) - 0.45) * 2.5);
		const crack = id > 0.9 && Math.abs(tu - tv) < 0.02 ? 1 : 0;
		let g = grout ? 0.2 : 0.62 + id * 0.08;
		g = g * (1 - dirt * 0.5) * (0.92 + n * 0.12) * (1 - crack * 0.5);
		return [g * 0.95, g, g * 0.95 - dirt * 0.05, grout ? 0 : 0.5 - crack * 0.4, grout ? 0.9 : 0.35 + dirt * 0.4];
	}, { bump: 3 });
	// Tôle rouillée, restes de peinture sarcelle.
	T.rust = make(512, (u, v) => {
		const n = fbm(u * 12, v * 12, 12, 15), m = fbm(u * 40, v * 40, 40, 16, 3);
		const paint = n > 0.48 ? 1 : 0;
		const rib = Math.sin(u * Math.PI * 2 * 12) * 0.5 + 0.5;
		const c = paint ? [0.12, 0.3, 0.3].map((x) => x * (0.7 + m * 0.5)) : [0.32 + m * 0.15, 0.16 + m * 0.06, 0.07];
		return [c[0], c[1], c[2], rib * 0.6 + m * 0.2, paint ? 0.5 : 0.85];
	}, { bump: 2 });
	// Dalles de plafond tachées.
	T.ceiling = make(256, (u, v) => {
		const tu = (u * 4) % 1, tv = (v * 4) % 1;
		const edge = tu < 0.03 || tv < 0.03 ? 1 : 0;
		const stain = clamp((fbm(u * 4, v * 4, 4, 18) - 0.5) * 3);
		const g = (edge ? 0.12 : 0.3) * (1 - stain * 0.6);
		return [g, g * 0.97, g * 0.9, edge ? 0 : 0.5, 0.95];
	});
	// Peinture écaillée (cloisons intérieures).
	T.plaster = make(512, (u, v) => {
		const n = fbm(u * 8, v * 8, 8, 20), m = fbm(u * 50, v * 50, 50, 21, 3);
		const peel = n > 0.6 ? 1 : 0;
		const low = v > 0.55 ? 1 : 0;   // soubassement plus sombre
		let c = peel ? [0.3, 0.29, 0.27] : (low ? [0.17, 0.26, 0.25] : [0.5, 0.52, 0.47]);
		const grime = clamp((fbm(u * 6, v * 2, 6, 22) - 0.5) * 2) * v;
		c = c.map((x) => x * (0.88 + m * 0.2) * (1 - grime * 0.5));
		return [c[0], c[1], c[2], peel ? 0.2 : 0.5 + m * 0.1, peel ? 0.95 : 0.6];
	});
	// Bois : lames veinées (meubles, caisses, palettes).
	T.wood = make(256, (u, v) => {
		const plank = Math.floor(u * 4);
		const id = hash(plank, 0, 31);
		const warp = fbm(u * 4, v * 2, 4, 32 + plank, 3);
		const ring = Math.sin(((u * 4) % 1 * 5 + warp * 2.5 + id * 3) * Math.PI * 2) * 0.5 + 0.5;
		const fine = fbm(u * 64, v * 8, 64, 35, 2);
		const gap = (u * 4) % 1 < 0.025 ? 1 : 0;
		const g = (0.42 + id * 0.16) * (0.88 + ring * 0.1 + fine * 0.12) * (1 - gap * 0.7);
		return [g, g * 0.8, g * 0.6, ring * 0.15 + fine * 0.2 - gap, 0.72];
	}, { bump: 2 });
	return T;
}

// Cuir noir des blousons : grain fin et plis. Même dessin pour les deux personnages.
export function leatherTextures() {
	return make(256, (u, v) => {
		const grain = fbm(u * 64, v * 64, 64, 40, 2);
		const crease = Math.abs(fbm(u * 5, v * 3, 5, 41, 3) - 0.5) < 0.02 ? 1 : 0;
		const wear = clamp((fbm(u * 6, v * 6, 6, 42) - 0.62) * 4);
		const g = 0.055 + grain * 0.025 + wear * 0.06;
		return [g, g * 0.96, g * 0.93, grain * 0.4 - crease * 0.5, 0.42 - grain * 0.1 + wear * 0.25];
	}, { bump: 3 });
}

// Toile de jean : sergé en diagonale.
export function denimTextures(tint = [0.16, 0.2, 0.28]) {
	return make(128, (u, v) => {
		const tw = Math.sin((u + v) * Math.PI * 2 * 48) * 0.5 + 0.5;
		const n = fbm(u * 16, v * 16, 16, 44, 2);
		const f = 0.8 + tw * 0.2 + n * 0.2;
		return [tint[0] * f, tint[1] * f, tint[2] * f, tw * 0.4, 0.9];
	}, { bump: 2 });
}

// Fenêtres éclairées d'un immeuble lointain : la ville morte, quelques lueurs.
export function windowsTexture(seed, tint) {
	const c = document.createElement('canvas');
	c.width = 128; c.height = 256;
	const x = c.getContext('2d');
	x.fillStyle = '#000';
	x.fillRect(0, 0, 128, 256);
	for (let r = 0; r < 32; r++) {
		for (let k = 0; k < 8; k++) {
			const h = hash(k, r, seed);
			if (h > 0.93) {
				x.fillStyle = h > 0.985 ? tint : '#a26a2a';
				x.globalAlpha = 0.4 + (h - 0.93) * 8;
				x.fillRect(k * 16 + 3, r * 8 + 2, 10, 4);
			}
		}
	}
	x.globalAlpha = 1;
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

// Texte lumineux pour les enseignes.
export function signTexture(text, color, w = 512, h = 128) {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	const x = c.getContext('2d');
	x.fillStyle = '#000';
	x.fillRect(0, 0, w, h);
	x.font = `bold ${Math.floor(h * 0.62)}px "Arial Narrow", Arial, sans-serif`;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.shadowColor = color;
	x.shadowBlur = 18;
	x.strokeStyle = color;
	x.lineWidth = 6;
	x.strokeText(text, w / 2, h / 2);
	x.fillStyle = '#fff';
	x.shadowBlur = 0;
	x.fillText(text, w / 2, h / 2);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

// Petite tache ronde et douce (lueurs, flammes, poussière).
export function softDot(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const x = c.getContext('2d');
	const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
	g.addColorStop(0, inner);
	g.addColorStop(1, outer);
	x.fillStyle = g;
	x.fillRect(0, 0, 64, 64);
	return new THREE.CanvasTexture(c);
}

// Grillage du portail (transparence).
export function fenceTexture() {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d');
	x.clearRect(0, 0, 128, 128);
	x.strokeStyle = 'rgba(150,150,140,1)';
	x.lineWidth = 3;
	for (let k = -128; k < 256; k += 16) {
		x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 128, 128); x.stroke();
		x.beginPath(); x.moveTo(k + 128, 0); x.lineTo(k, 128); x.stroke();
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

// Photos de matières CC0 (Poly Haven, 1k) : remplacent les textures calculées dès qu'elles
// sont chargées, sans toucher aux matériaux. rep = répétitions par tuile de 2 m.
const REAL = { asphalt: 0.5, brick: 2, concrete: 1, rust: 1, plaster: 1, wood: 1 };
export function loadRealTextures(T) {
	const loader = new THREE.ImageLoader();
	const done = {};
	const jobs = [];
	for (const [name, rep] of Object.entries(REAL)) {
		if (!T[name]) continue;
		const slots = [['map', 'col'], ['normalMap', 'nrm'], ['roughnessMap', 'rgh']];
		jobs.push(Promise.all(slots.map(([slot, suf]) => new Promise((res) => {
			loader.load(`assets/textures/${name}_${suf}.jpg`, (img) => res([slot, img]), undefined, () => res(null));
		}))).then((got) => {
			if (got.some((g) => !g)) return;   // une image manque : on garde la version calculée
			for (const [slot, img] of got) {
				const t = T[name][slot];
				t.dispose();   // la taille change : le GPU doit réallouer la texture
				t.image = img;
				t.repeat.setScalar(rep);
				t.needsUpdate = true;
			}
			done[name] = true;
		}));
	}
	return Promise.all(jobs).then(() => done);
}

// --- textures d'effets (fumée, flamme, éclaboussure, éclair du canon) ---------------

function _rnd(seed) {
	let s = seed >>> 0;
	return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Bouffée de fumée : amas de taches douces, bord irrégulier.
export function smokeTexture(seed = 1) {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d');
	const R = _rnd(seed * 7919);
	for (let i = 0; i < 26; i++) {
		const a = R() * Math.PI * 2, d = Math.pow(R(), 0.7) * 34;
		const px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, r = 14 + R() * 26;
		const g = x.createRadialGradient(px, py, 0, px, py, r);
		const v = 200 + Math.floor(R() * 55);
		g.addColorStop(0, `rgba(${v},${v},${v},${0.16 + R() * 0.14})`);
		g.addColorStop(1, `rgba(${v},${v},${v},0)`);
		x.fillStyle = g;
		x.fillRect(0, 0, 128, 128);
	}
	// fondu radial pour ne jamais voir le bord du carré
	x.globalCompositeOperation = 'destination-in';
	const m = x.createRadialGradient(64, 64, 20, 64, 64, 64);
	m.addColorStop(0, 'rgba(0,0,0,1)');
	m.addColorStop(1, 'rgba(0,0,0,0)');
	x.fillStyle = m;
	x.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(c);
}

// Langue de flamme : goutte allongée, cœur blanc, bords déchiquetés.
export function flameTexture(seed = 1) {
	const c = document.createElement('canvas');
	c.width = 64; c.height = 128;
	const x = c.getContext('2d');
	const R = _rnd(seed * 104729);
	for (let i = 0; i < 18; i++) {
		const t = R();
		const py = 112 - t * 96, w = (1 - t) * 22 + 4;
		const px = 32 + (R() - 0.5) * w * 0.8;
		const g = x.createRadialGradient(px, py, 0, px, py, w);
		g.addColorStop(0, `rgba(255,${200 + Math.floor((1 - t) * 55)},${120 + Math.floor((1 - t) * 120)},${0.35 + (1 - t) * 0.4})`);
		g.addColorStop(0.5, `rgba(255,${110 + Math.floor((1 - t) * 60)},20,${0.18 + (1 - t) * 0.2})`);
		g.addColorStop(1, 'rgba(255,60,0,0)');
		x.fillStyle = g;
		x.fillRect(0, 0, 64, 128);
	}
	return new THREE.CanvasTexture(c);
}

// Éclaboussure de sang vue de face : tache centrale, gouttes, traînées.
export function splatTexture(seed = 1, color = [70, 4, 4]) {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d');
	const R = _rnd(seed * 31337);
	const [r, g, b] = color;
	const blob = (px, py, rad, a) => {
		x.fillStyle = `rgba(${r},${g},${b},${a})`;
		x.beginPath();
		const n = 9;
		for (let k = 0; k <= n; k++) {
			const an = k / n * Math.PI * 2, rr = rad * (0.75 + R() * 0.5);
			k ? x.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr) : x.moveTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr);
		}
		x.fill();
	};
	blob(64, 64, 18 + R() * 8, 0.92);
	for (let i = 0; i < 7; i++) blob(64 + (R() - 0.5) * 30, 64 + (R() - 0.5) * 30, 6 + R() * 8, 0.85);
	for (let i = 0; i < 26; i++) {
		const a = R() * Math.PI * 2, d = 22 + R() * 36;
		blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + R() * 3.5, 0.9);
	}
	x.strokeStyle = `rgba(${r},${g},${b},0.8)`;
	x.lineCap = 'round';
	for (let i = 0; i < 6; i++) {
		const a = R() * Math.PI * 2, d0 = 14, d1 = 30 + R() * 28;
		x.lineWidth = 1 + R() * 2.5;
		x.beginPath();
		x.moveTo(64 + Math.cos(a) * d0, 64 + Math.sin(a) * d0);
		x.lineTo(64 + Math.cos(a) * d1, 64 + Math.sin(a) * d1);
		x.stroke();
	}
	return new THREE.CanvasTexture(c);
}

// Éclair de bouche : étoile à branches irrégulières.
export function flashTexture() {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d');
	const R = _rnd(4242);
	x.translate(64, 64);
	x.globalCompositeOperation = 'lighter';
	for (let i = 0; i < 7; i++) {
		x.save();
		x.rotate(i / 7 * Math.PI * 2 + R() * 0.4);
		const L = 34 + R() * 28;
		const g = x.createLinearGradient(0, 0, L, 0);
		g.addColorStop(0, 'rgba(255,240,200,0.9)');
		g.addColorStop(1, 'rgba(255,120,20,0)');
		x.fillStyle = g;
		x.beginPath();
		x.moveTo(0, -6); x.lineTo(L, 0); x.lineTo(0, 6);
		x.fill();
		x.restore();
	}
	const g = x.createRadialGradient(0, 0, 0, 0, 0, 30);
	g.addColorStop(0, 'rgba(255,255,235,1)');
	g.addColorStop(0.4, 'rgba(255,190,90,0.7)');
	g.addColorStop(1, 'rgba(255,100,10,0)');
	x.fillStyle = g;
	x.fillRect(-64, -64, 128, 128);
	return new THREE.CanvasTexture(c);
}
