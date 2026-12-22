// Effets : étincelles, poussière, sang, trous de balles, flamme du canon.
import * as THREE from 'three';
import { softDot } from './textures.js';

export class Fx {
	constructor(scene) {
		this.scene = scene;
		this.parts = [];
		this.holes = [];
		this.tex = softDot();
		this.mats = {
			spark: new THREE.SpriteMaterial({ map: this.tex, color: 0xffc070, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
			dust: new THREE.SpriteMaterial({ map: this.tex, color: 0x6a6258, depthWrite: false, transparent: true, opacity: 0.5 }),
			blood: new THREE.SpriteMaterial({ map: this.tex, color: 0x4a0404, depthWrite: false, transparent: true }),
			flash: new THREE.SpriteMaterial({ map: softDot('rgba(255,240,200,1)', 'rgba(255,120,20,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
		};
		const hc = document.createElement('canvas');
		hc.width = hc.height = 64;
		const k = hc.getContext('2d');
		const g = k.createRadialGradient(32, 32, 0, 32, 32, 30);
		g.addColorStop(0, 'rgba(0,0,0,1)');
		g.addColorStop(0.35, 'rgba(10,8,6,.9)');
		g.addColorStop(1, 'rgba(20,18,16,0)');
		k.fillStyle = g;
		k.fillRect(0, 0, 64, 64);
		this.holeMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
		this.holeGeo = new THREE.PlaneGeometry(0.09, 0.09);
	}

	_spawn(mat, pos, vel, life, size, grow = 0, grav = -9.8, drag = 0) {
		const s = new THREE.Sprite(mat.clone());
		s.position.copy(pos);
		s.scale.setScalar(size);
		this.scene.add(s);
		this.parts.push({ s, v: vel, life, t: 0, size, grow, grav, drag, a0: s.material.opacity });
	}

	impact(point, normal, kind) {
		const n = normal.clone();
		const hard = kind === 'wall' || kind === 'metal' || kind === 'floor' || kind === 'ceiling';
		for (let i = 0; i < (kind === 'metal' ? 14 : 7); i++) {
			const v = n.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2.5, (Math.random() - 0.5) * 4));
			this._spawn(this.mats.spark, point, v, 0.25 + Math.random() * 0.3, 0.035);
		}
		for (let i = 0; i < 4; i++) {
			const v = n.clone().multiplyScalar(0.5 + Math.random() * 0.8).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6));
			this._spawn(this.mats.dust, point, v, 0.9 + Math.random() * 0.6, 0.12, 0.7, 0.2, 1.5);
		}
		if (hard) this._hole(point, n);
	}

	blood(point, dir) {
		for (let i = 0; i < 12; i++) {
			const v = dir.clone().multiplyScalar(1.5 + Math.random() * 3).add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2));
			this._spawn(this.mats.blood, point, v, 0.5 + Math.random() * 0.4, 0.06 + Math.random() * 0.06, 0.4);
		}
	}

	muzzle(pos) {
		this._spawn(this.mats.flash, pos, new THREE.Vector3(), 0.05, 0.35, 0, 0);
		for (let i = 0; i < 3; i++) this._spawn(this.mats.dust, pos, new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4), 0.8, 0.08, 0.5, 0.1, 1);
	}

	_hole(p, n) {
		const m = new THREE.Mesh(this.holeGeo, this.holeMat);
		m.position.copy(p).addScaledVector(n, 0.005);
		m.lookAt(p.clone().add(n));
		m.rotation.z = Math.random() * 6;
		this.scene.add(m);
		this.holes.push(m);
		if (this.holes.length > 80) this.scene.remove(this.holes.shift());
	}

	update(dt) {
		for (const p of this.parts) {
			p.t += dt;
			p.v.y += p.grav * dt;
			if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
			p.s.position.addScaledVector(p.v, dt);
			if (p.s.position.y < 0.01) { p.s.position.y = 0.01; p.v.set(p.v.x * 0.3, 0, p.v.z * 0.3); }
			const k = p.t / p.life;
			p.s.scale.setScalar(p.size * (1 + p.grow * k * 4));
			p.s.material.opacity = (p.a0 ?? 1) * (1 - k);
		}
		this.parts = this.parts.filter((p) => {
			if (p.t < p.life) return true;
			this.scene.remove(p.s);
			p.s.material.dispose();
			return false;
		});
	}
}
