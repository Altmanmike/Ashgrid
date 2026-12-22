// Icônes d'inventaire : chaque objet est photographié en 3D au lancement (vue de trois quarts,
// éclairage studio), à partir des mêmes modèles que ceux posés dans le décor.
// Les objets assemblés montrent leurs pièces réunies.
import * as THREE from 'three';
import { ITEMS } from './data.js';

const PARTS = {
	crank_half: ['crank_rod', 'crank_grip'],
	crank: ['crank_rod', 'crank_grip', 'crank_pin'],
	fuse_wired: ['fuse_case', 'copper'],
	fuse_loose: ['fuse_case', 'caps'],
	fuse_crimped: ['fuse_case', 'caps', 'crimper'],
	fuse: ['fuse_case', 'tape'],
	encoder_on: ['encoder', 'cell'],
	encoder_wired: ['encoder', 'datacable'],
	encoder_badge: ['encoder', 'badge'],
	badge_prog: ['badge'],
	card_ab: ['frag_a', 'frag_b'],
	card_ac: ['frag_a', 'frag_c'],
	card_bc: ['frag_b', 'frag_c'],
	card: ['frag_a', 'frag_b', 'frag_c'],
};

// Le pistolet de service n'existe pas comme objet posé : on le modélise ici.
function pistol() {
	const g = new THREE.Group();
	const steel = new THREE.MeshStandardMaterial({ color: 0x6a6e74, roughness: 0.3, metalness: 0.85 });
	const grip = new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.7 });
	const add = (geo, m, x, y, z, rz = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.z = rz; g.add(k); return k; };
	add(new THREE.BoxGeometry(0.19, 0.032, 0.028), steel, 0.01, 0.1, 0);
	add(new THREE.BoxGeometry(0.16, 0.022, 0.024), steel, 0.0, 0.075, 0);
	add(new THREE.BoxGeometry(0.045, 0.11, 0.03), grip, -0.055, 0.025, 0, -0.25);
	const guard = add(new THREE.TorusGeometry(0.018, 0.004, 6, 12, Math.PI), steel, 0.0, 0.062, 0);
	guard.rotation.x = Math.PI;
	add(new THREE.BoxGeometry(0.006, 0.02, 0.006), steel, 0.0, 0.055, 0);
	for (let k = 0; k < 5; k++) add(new THREE.BoxGeometry(0.003, 0.026, 0.029), steel, -0.06 + k * 0.006, 0.1, 0);
	g.rotation.x = -Math.PI / 2;     // à plat sur le flanc, comme posé sur une table
	return g;
}

export function buildIcons(world, size = 160) {
	const out = {};
	const canvas = document.createElement('canvas');
	const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
	r.setSize(size, size, false);
	r.outputColorSpace = THREE.SRGBColorSpace;
	r.toneMapping = THREE.ACESFilmicToneMapping;
	r.toneMappingExposure = 1.25;
	r.setClearColor(0x000000, 0);
	const scene = new THREE.Scene();
	scene.add(new THREE.HemisphereLight(0xcfd8e0, 0x1a1410, 1.1));
	const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
	key.position.set(2, 4, 3);
	scene.add(key);
	const rim = new THREE.DirectionalLight(0x40d8ff, 2.2);
	rim.position.set(-3, 1.5, -2.5);
	scene.add(rim);
	const cam = new THREE.PerspectiveCamera(28, 1, 0.001, 50);
	const dir = new THREE.Vector3(1, 1.25, 1.4).normalize();

	const model = (type) => {
		if (type === 'pistol') return pistol();
		const parts = PARTS[type] || [type];
		const g = new THREE.Group();
		let x = 0;
		parts.forEach((p, i) => {
			const m = world._itemMesh(p);
			const b = new THREE.Box3().setFromObject(m);
			const w = b.max.x - b.min.x;
			// pièces de carte : on les recolle bord à bord ; le reste côte à côte
			const gap = type.startsWith('card') ? -0.004 : 0.012;
			m.position.x = x - b.min.x + (i ? gap : 0);
			if (type.startsWith('card')) m.position.z = (i - (parts.length - 1) / 2) * 0.004;
			x = m.position.x + b.max.x;
			g.add(m);
		});
		return g;
	};

	for (const type of Object.keys(ITEMS)) {
		if (type === 'note') continue;
		const m = model(type);
		scene.add(m);
		m.updateMatrixWorld(true);
		const box = new THREE.Box3().setFromObject(m);
		const c = box.getCenter(new THREE.Vector3());
		const rad = Math.max(0.01, box.getBoundingSphere(new THREE.Sphere()).radius);
		const d = rad / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.08;
		cam.position.copy(c).addScaledVector(dir, d);
		cam.near = d / 50; cam.far = d * 4;
		cam.updateProjectionMatrix();
		cam.lookAt(c);
		r.render(scene, cam);
		out[type] = canvas.toDataURL('image/png');
		scene.remove(m);
		m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
	}
	r.dispose();
	r.forceContextLoss();
	return out;
}
