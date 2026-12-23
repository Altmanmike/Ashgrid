// Météo de Saltmarrow : pluie autour du joueur, flaques sur la chaussée, orage au loin.
// Mélangé à World comme les autres modules du décor.
import * as THREE from 'three';
import { fbm } from './textures.js';

const DROPS = 2200, SPAN = 32, TOP = 14;

// Forme de flaque irrégulière (alpha) : bords déchiquetés par du bruit.
function puddleAlpha(seed) {
	const s = 128, c = document.createElement('canvas');
	c.width = c.height = s;
	const cx = c.getContext('2d'), img = cx.createImageData(s, s);
	for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
		const u = x / s - 0.5, v = y / s - 0.5;
		const d = Math.hypot(u * 1.15, v) * 2;
		const n = fbm(x / s * 4, y / s * 4, 4, seed, 4);
		const a = Math.max(0, Math.min(1, (1 - d - (n - 0.5) * 0.9) * 5));
		const i = (y * s + x) * 4;
		img.data[i] = img.data[i + 1] = img.data[i + 2] = a * 255;
		img.data[i + 3] = 255;
	}
	cx.putImageData(img, 0, 0);
	return new THREE.CanvasTexture(c);
}

export const meteoMethods = {
	_weather() {
		// pluie : segments qui tombent en biais, recyclés autour du joueur
		const pos = new Float32Array(DROPS * 6);
		this.rainV = new Float32Array(DROPS);
		this.rainY = new Float32Array(DROPS);
		for (let i = 0; i < DROPS; i++) {
			const x = Math.random() * SPAN, y = Math.random() * TOP, z = Math.random() * SPAN;
			pos.set([x, y, z, x, y + 0.45, z], i * 6);
			this.rainV[i] = 15 + Math.random() * 5;
			this.rainY[i] = y;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x7d8da0, transparent: true, opacity: 0.22, depthWrite: false }));
		this.rain.frustumCulled = false;
		this.scene.add(this.rain);
		this.rainOn = true;
		// carte des toits, calculée une fois (la pluie la lit pour chaque goutte à chaque image)
		this.roof = new Uint8Array(this.W * this.H);
		for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) this.roof[r * this.W + c] = this.floorOf(c, r) === 'in' ? 1 : 0;

		// flaques : dalles sombres et lisses posées sur la rue, elles renvoient les lampadaires
		const alphas = [puddleAlpha(41), puddleAlpha(57), puddleAlpha(73)];
		const mats = alphas.map((a) => new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.03, metalness: 0.1, alphaMap: a, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
		const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
		let n = 0, guard = 0;
		while (n < 70 && guard++ < 4000) {
			const c = 1 + Math.floor(Math.random() * (this.W - 2)), r = 1 + Math.floor(Math.random() * (this.H - 2));
			if (this.floorOf(c, r) !== 'out' || this.heights[r * this.W + c] !== 0) continue;
			const m = new THREE.Mesh(geo, mats[n % 3]);
			const s = 0.9 + Math.random() * 2.2;
			m.scale.set(s, 1, s * (0.5 + Math.random() * 0.6));
			m.rotation.y = Math.random() * Math.PI;
			m.position.set(c + Math.random(), 0.006, r + Math.random());
			(this.puddles = this.puddles || []).push([m.position.x, m.position.z, 0.4 * Math.min(m.scale.x, m.scale.z)]);   // pour le bruit des pas
			m.receiveShadow = true;
			m.renderOrder = 1;
			this.scene.add(m);
			n++;
		}

		// orage : éclairs espacés, tonnerre qui suit avec un retard selon la distance
		this.flash = 0;
		this.storm = { next: 14 + Math.random() * 12, seq: [] };
	},

	_weatherStep(dt, player) {
		// pluie : la hauteur réelle de chaque goutte vit dans rainY ; sous un toit, on la dessine sous le sol
		const p = this.rain.geometry.attributes.position, a = p.array, Y = this.rainY;
		const wind = 2.2 * dt, ox = player.x - SPAN / 2, oz = player.z - SPAN / 2;
		for (let i = 0; i < DROPS; i++) {
			const k = i * 6;
			let x = a[k] + wind, z = a[k + 2];
			Y[i] -= this.rainV[i] * dt;
			if (Y[i] < 0) { Y[i] += TOP; x = ox + Math.random() * SPAN; z = oz + Math.random() * SPAN; }
			x = ox + ((x - ox) % SPAN + SPAN) % SPAN;
			z = oz + ((z - oz) % SPAN + SPAN) % SPAN;
			const c = Math.floor(x), r = Math.floor(z);
			const y = c >= 0 && r >= 0 && c < this.W && r < this.H && this.roof[r * this.W + c] ? -40 : Y[i];
			a[k] = x; a[k + 1] = y; a[k + 2] = z;
			a[k + 3] = x - 0.07; a[k + 4] = y + 0.45; a[k + 5] = z;
		}
		p.needsUpdate = true;

		// orage
		const S = this.storm;
		S.next -= dt;
		if (S.next <= 0 && this.rainOn) {
			S.next = 22 + Math.random() * 30;
			const strong = Math.random() < 0.45;
			S.seq = strong ? [[0, 1], [0.09, 0.35], [0.17, 0.9], [0.4, 0.5]] : [[0, 0.45], [0.12, 0.25]];
			S.t = 0;
			const dist = strong ? 0.6 + Math.random() * 1.2 : 2 + Math.random() * 3;
			this.audio.play2d('thunder', { delay: dist, vol: strong ? 0.75 : 0.4, rate: strong ? 1 : 0.85, rev: 0.6 });
		}
		let f = 0;
		if (S.seq.length) {
			S.t += dt;
			for (const [t0, k] of S.seq) if (S.t >= t0) f = Math.max(f, k * Math.exp(-(S.t - t0) / 0.07));
			if (S.t > 1.2) S.seq = [];
		}
		if (this.forceFlash !== undefined) f = this.forceFlash;
		this.flash = f;
		if (this.skyMat) {
			this.skyMat.uniforms.t.value = this.t;
			this.skyMat.uniforms.flash.value = f;
		}
	},
};
