// La banalisée du héros : berline sombre tombée en panne à l'entrée de la ville.
// Son coffre ouvert sert de grand rangement (voir STORES dans data.js).
import * as THREE from 'three';

const key = (c, r) => c + ',' + r;

function stencil(text, w = 256, h = 64, color = '#d8d8d0') {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	const k = c.getContext('2d');
	k.fillStyle = '#101214'; k.fillRect(0, 0, w, h);
	k.fillStyle = color; k.font = `bold ${Math.floor(h * 0.6)}px Arial, sans-serif`;
	k.textAlign = 'center'; k.textBaseline = 'middle';
	k.fillText(text, w / 2, h / 2);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

export const carMethods = {
	_banalisee(c, r, done) {
		let c1 = c, r1 = r;
		while (this.at(c1 + 1, r) === 'V') c1++;
		while (this.at(c, r1 + 1) === 'V') r1++;
		for (let y = r; y <= r1; y++) for (let x = c; x <= c1; x++) done.add(key(x, y));
		const w = c1 - c + 1, h = r1 - r + 1;
		const g = new THREE.Group();
		g.position.set(c + w / 2, 0, r + h / 2);
		g.rotation.y = 0.04;      // garée de travers
		const L = h - 0.1, W = Math.min(1.82, w - 0.15);
		const paint = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.28, metalness: 0.75 });
		const dirt = new THREE.MeshStandardMaterial({ map: this.tex.rust.map, color: 0x1a1d22, roughness: 0.8, metalness: 0.3 });
		const glass = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.05, metalness: 0.9 });
		const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.7 });
		const chrome = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.2, metalness: 1 });
		const rubber = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.95 });
		const add = (geo, mat, x, y, z, p = g) => this._mesh(geo, mat, x, y, z, p);
		// caisse : bas de caisse, ailes, capot, toit (avant vers le nord : -z)
		add(new THREE.BoxGeometry(W, 0.55, L), paint, 0, 0.6, 0);
		add(new THREE.BoxGeometry(W + 0.02, 0.18, L - 0.4), dirt, 0, 0.38, 0);
		const hood = add(new THREE.BoxGeometry(W - 0.04, 0.08, L * 0.3), paint, 0, 0.9, -L * 0.33);
		hood.rotation.x = 0.06;
		add(new THREE.BoxGeometry(W - 0.12, 0.5, L * 0.44), paint, 0, 1.12, L * 0.02);
		add(new THREE.BoxGeometry(W - 0.1, 0.42, L * 0.42), glass, 0, 1.12, L * 0.02).castShadow = false;
		add(new THREE.BoxGeometry(W - 0.16, 0.05, L * 0.4), paint, 0, 1.38, L * 0.02);
		// pare-brise et lunette inclinés
		const ws = add(new THREE.BoxGeometry(W - 0.14, 0.5, 0.05), glass, 0, 1.1, -L * 0.21);
		ws.rotation.x = -0.75;
		const rw = add(new THREE.BoxGeometry(W - 0.14, 0.42, 0.05), glass, 0, 1.08, L * 0.25);
		rw.rotation.x = 0.8;
		// pare-chocs, calandre, phares morts, feux arrière
		for (const s of [-1, 1]) add(new THREE.BoxGeometry(W + 0.04, 0.16, 0.14), black, 0, 0.42, s * (L / 2 + 0.02));
		add(new THREE.BoxGeometry(W * 0.5, 0.14, 0.03), black, 0, 0.66, -L / 2 - 0.005);
		for (const s of [-1, 1]) {
			add(new THREE.BoxGeometry(0.34, 0.1, 0.04), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.1, metalness: 0.4 }), s * (W / 2 - 0.25), 0.72, -L / 2 - 0.01);
			add(new THREE.BoxGeometry(0.36, 0.1, 0.04), new THREE.MeshStandardMaterial({ color: 0x3a0606, roughness: 0.2, emissive: 0x400000, emissiveIntensity: 0.3 }), s * (W / 2 - 0.24), 0.74, L / 2 + 0.01);
			// gyrophares cachés derrière la calandre (éteints : batterie à plat)
			add(new THREE.BoxGeometry(0.1, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: s < 0 ? 0x0a1440 : 0x400a0a, roughness: 0.2 }), s * 0.12, 0.66, -L / 2 - 0.02);
			// rétroviseurs
			add(new THREE.BoxGeometry(0.12, 0.08, 0.1), paint, s * (W / 2 + 0.05), 1.05, -L * 0.17);
		}
		// roues, enjoliveurs
		const wheel = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16);
		wheel.rotateZ(Math.PI / 2);
		const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.25, 12);
		hub.rotateZ(Math.PI / 2);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
			add(wheel, rubber, sx * (W / 2 - 0.08), 0.33, sz * L * 0.32);
			add(hub, chrome, sx * (W / 2 - 0.07), 0.33, sz * L * 0.32);
		}
		// antenne radio de la brigade
		const ant = add(new THREE.CylinderGeometry(0.005, 0.008, 0.8, 4), black, 0.3, 1.75, L * 0.18);
		ant.rotation.x = 0.15;
		// coffre ouvert : le hayon pivote au-dessus de la lunette
		const pivot = new THREE.Group();
		pivot.position.set(0, 0.9, L * 0.32);
		g.add(pivot);
		const lid = add(new THREE.BoxGeometry(W - 0.08, 0.05, L * 0.18), paint, 0, 0, L * 0.09, pivot);
		void lid;
		pivot.rotation.x = -1.25;
		// fond du coffre et matériel
		add(new THREE.BoxGeometry(W - 0.2, 0.04, L * 0.17), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.95 }), 0, 0.86, L * 0.4);
		const caseM = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.5 });
		add(new THREE.BoxGeometry(0.62, 0.2, 0.36), caseM, -0.38, 0.98, L * 0.4);
		for (const x of [-0.6, -0.16]) add(new THREE.BoxGeometry(0.06, 0.04, 0.03), chrome, x, 1.0, L * 0.4 + 0.19);
		const bag = add(new THREE.CapsuleGeometry(0.15, 0.45, 4, 10), new THREE.MeshStandardMaterial({ color: 0x2a3326, roughness: 0.9 }), 0.35, 1.02, L * 0.4);
		bag.rotation.z = Math.PI / 2;
		// gilet « POLICE » plié
		const vest = add(new THREE.BoxGeometry(0.42, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.85 }), -0.38, 1.11, L * 0.4);
		const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), new THREE.MeshStandardMaterial({ map: stencil('POLICE'), roughness: 0.8 }));
		lab.rotation.x = -Math.PI / 2;
		lab.position.y = 0.031;
		vest.add(lab);
		// bâton lumineux posé là par le héros : la seule lueur de la voiture
		const stick = add(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0x103010, emissive: 0x6aff5a, emissiveIntensity: 0.9 }), 0.1, 0.9, L * 0.45);
		stick.rotation.z = Math.PI / 2;
		stick.castShadow = false;
		g.updateMatrixWorld(true);
		const sp = stick.getWorldPosition(new THREE.Vector3());
		const light = new THREE.PointLight(0x6aff5a, 1.2, 3, 1.8);
		light.position.set(sp.x, sp.y + 0.25, sp.z);
		this.scene.add(light);
		this.lights.push({ light, base: 1.2, mode: 'screen', ph: 2 });
		this.scene.add(g);
		for (let y = r; y <= r1; y++) for (let x = c; x <= c1; x++) this.heights[y * this.W + x] = 1.45;
		this.trunk = { x: c + w / 2, z: r1 + 1.25 };
	},
};

// Modèles des leurres (appelé par _itemMesh) ; m(géométrie, couleur, options) ajoute une pièce.
export function decoyMesh(type, m) {
	const brass = { metalness: 0.9, roughness: 0.3 };
	switch (type) {
	case 'fuse_dead':
		m(new THREE.BoxGeometry(0.03, 0.012, 0.02), 0x4a3a20, { roughness: 0.5 }).position.y = 0.012;
		for (const x of [-0.008, 0.008]) m(new THREE.BoxGeometry(0.004, 0.012, 0.016), 0x707070, brass).position.set(x, 0.003, 0);
		return true;
	case 'cell9v':
		m(new THREE.BoxGeometry(0.026, 0.048, 0.017), 0x202a50, { roughness: 0.4 }).position.y = 0.024;
		for (const x of [-0.006, 0.006]) m(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 8), 0xaaaaaa, brass).position.set(x, 0.051, 0);
		return true;
	case 'visitor':
		m(new THREE.BoxGeometry(0.085, 0.004, 0.054), 0xd8d8d0, { roughness: 0.5 }).position.y = 0.003;
		m(new THREE.BoxGeometry(0.06, 0.0045, 0.012), 0xc82020, { roughness: 0.5 }).position.set(0, 0.004, -0.015);
		return true;
	case 'coax': {
		const t = m(new THREE.TorusGeometry(0.055, 0.006, 5, 20), 0xdedede, { roughness: 0.6 }); t.rotation.x = Math.PI / 2; t.position.y = 0.006;
		m(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 6), 0xc8b060, brass).position.set(0.06, 0.008, 0.03);
		return true;
	}
	case 'hinge': {
		const a = m(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), 0x8a8a8a, brass); a.rotation.z = Math.PI / 2; a.position.y = 0.008;
		const b = m(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 8), 0x8a8a8a, brass); b.rotation.z = Math.PI / 2; b.position.set(-0.047, 0.012, 0);
		return true;
	}
	case 'washers':
		for (let k = 0; k < 5; k++) { const w = m(new THREE.TorusGeometry(0.012, 0.005, 4, 10), 0xb8693a, brass); w.rotation.x = Math.PI / 2; w.position.set((k % 3) * 0.02 - 0.02, 0.004 + Math.floor(k / 3) * 0.006, (k % 2) * 0.015); }
		return true;
	case 'screwdriver': {
		const h = m(new THREE.CylinderGeometry(0.014, 0.012, 0.1, 8), 0xd0a010, { roughness: 0.5 }); h.rotation.z = Math.PI / 2; h.position.set(-0.05, 0.014, 0);
		const s = m(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), 0xaaaaaa, brass); s.rotation.z = Math.PI / 2; s.position.set(0.06, 0.012, 0);
		return true;
	}
	case 'lockerkey':
		m(new THREE.BoxGeometry(0.045, 0.003, 0.012), 0xb0a080, brass).position.y = 0.002;
		m(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 12), 0xb0a080, brass).position.set(-0.03, 0.002, 0);
		m(new THREE.BoxGeometry(0.03, 0.002, 0.02), 0xd0c8a0, { roughness: 0.9 }).position.set(-0.06, 0.002, 0.01);
		return true;
	case 'photo_l': case 'photo_r': case 'photo': {
		const p = m(new THREE.BoxGeometry(type === 'photo' ? 0.13 : 0.065, 0.002, 0.09), 0xd8d0c0, { roughness: 0.9 });
		p.position.y = 0.002;
		p.rotation.y = type === 'photo_r' ? 0.3 : -0.2;
		return true;
	}
	}
	return false;
}
