// Effets : étincelles en traînées, poussière et débris, sang (gerbe, brume, taches
// sur les murs et le sol, flaques), trous de balles, flamme du canon, fumée, douilles,
// traçantes, braises et fumée des feux.
import * as THREE from 'three';
import { softDot, smokeTexture, splatTexture, flashTexture } from './textures.js';

const MAX_SPARKS = 700;
const MAX_DECALS = 160;
const MAX_SHELLS = 40;
const _v = new THREE.Vector3();

export class Fx {
	constructor(scene) {
		this.scene = scene;
		this.world = null;               // branché par le jeu : sert aux taches sur les murs
		this.wind = new THREE.Vector3(0.35, 0, 0.12);
		this.parts = [];
		this.holes = [];
		this.decals = [];
		this.grow = [];
		this.shells = [];
		this.tracers = [];
		this.dot = softDot();
		this.smokeTex = [1, 2, 3, 4].map((s) => smokeTexture(s));
		const sm = (color, opacity, extra = {}) => new THREE.SpriteMaterial({ map: this.smokeTex[0], color, transparent: true, depthWrite: false, opacity, ...extra });
		this.mats = {
			dust: sm(0x6e665c, 0.45),
			smoke: sm(0x8a8a88, 0.22),
			soot: sm(0x3e3a37, 0.5),
			mist: sm(0x5a0606, 0.55),
			drop: new THREE.SpriteMaterial({ map: this.dot, color: 0x4a0404, transparent: true, depthWrite: false }),
			chip: new THREE.SpriteMaterial({ map: this.dot, color: 0x2a2622, transparent: true, depthWrite: false }),
			ember: new THREE.SpriteMaterial({ map: this.dot, color: 0xff8a30, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
			flash: new THREE.SpriteMaterial({ map: flashTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
			glow: new THREE.SpriteMaterial({ map: softDot('rgba(255,220,160,1)', 'rgba(255,120,20,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
		};
		// taches de sang : quelques variantes partagées
		this.splatMats = [1, 2, 3, 4, 5].map((s) => new THREE.MeshStandardMaterial({
			map: splatTexture(s), transparent: true, depthWrite: false, roughness: 0.25, metalness: 0,
			polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
		}));
		this.decalGeo = new THREE.PlaneGeometry(1, 1);
		// trou de balle : cœur noir, couronne éclatée
		const hc = document.createElement('canvas');
		hc.width = hc.height = 64;
		const k = hc.getContext('2d');
		const g = k.createRadialGradient(32, 32, 0, 32, 32, 30);
		g.addColorStop(0, 'rgba(0,0,0,1)');
		g.addColorStop(0.22, 'rgba(8,6,5,.95)');
		g.addColorStop(0.4, 'rgba(40,34,28,.55)');
		g.addColorStop(1, 'rgba(60,54,46,0)');
		k.fillStyle = g;
		k.fillRect(0, 0, 64, 64);
		k.strokeStyle = 'rgba(10,8,6,.7)';
		k.lineWidth = 1;
		for (let i = 0; i < 9; i++) {
			const a = i / 9 * Math.PI * 2 + Math.random() * 0.5, L = 10 + Math.random() * 16;
			k.beginPath();
			k.moveTo(32 + Math.cos(a) * 5, 32 + Math.sin(a) * 5);
			k.lineTo(32 + Math.cos(a + 0.2) * L * 0.6, 32 + Math.sin(a + 0.2) * L * 0.6);
			k.lineTo(32 + Math.cos(a) * L, 32 + Math.sin(a) * L);
			k.stroke();
		}
		this.holeMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
		this.holeGeo = new THREE.PlaneGeometry(0.11, 0.11);
		// étincelles : un seul tracé de segments, la tête brûlante, la queue rouge
		this.sparks = [];
		const sg = new THREE.BufferGeometry();
		this.sPos = new Float32Array(MAX_SPARKS * 6);
		this.sCol = new Float32Array(MAX_SPARKS * 6);
		sg.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3).setUsage(THREE.DynamicDrawUsage));
		sg.setAttribute('color', new THREE.BufferAttribute(this.sCol, 3).setUsage(THREE.DynamicDrawUsage));
		sg.setDrawRange(0, 0);
		this.sparkLines = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
		this.sparkLines.frustumCulled = false;
		scene.add(this.sparkLines);
		// douille 9 mm
		this.shellGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.019, 8);
		this.shellMat = new THREE.MeshStandardMaterial({ color: 0xc8a04a, metalness: 0.9, roughness: 0.32 });
		this.tracerMat = new THREE.LineBasicMaterial({ color: 0xffd090, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
	}

	// --- briques ----------------------------------------------------------------------

	_spawn(mat, pos, vel, life, size, o = {}) {
		const m = mat.clone();
		if (o.tex) m.map = o.tex;
		if (o.color !== undefined) m.color.setHex(o.color);
		m.rotation = o.rot ?? Math.random() * Math.PI * 2;
		const s = new THREE.Sprite(m);
		s.position.copy(pos);
		s.scale.setScalar(size);
		this.scene.add(s);
		this.parts.push({
			s, v: vel, life, t: 0, size, a0: o.a0 ?? m.opacity,
			grow: o.grow ?? 0, grav: o.grav ?? -9.8, drag: o.drag ?? 0, spin: o.spin ?? 0,
			fadeIn: o.fadeIn ?? 0, turb: o.turb ?? 0, wind: o.wind ?? 0, stain: o.stain ?? false,
			bounce: o.bounce ?? 0.3, heat: o.heat ?? false, ph: Math.random() * 10,
			c0: o.warm !== undefined ? new THREE.Color(o.warm) : null, c1: o.warm !== undefined ? m.color.clone() : null,
		});
	}

	_smoke(mat, pos, vel, life, size, o = {}) {
		o.tex = this.smokeTex[Math.floor(Math.random() * 4)];
		o.spin = o.spin ?? (Math.random() - 0.5) * 0.8;
		o.fadeIn = o.fadeIn ?? 0.12;
		this._spawn(mat, pos, vel, life, size, o);
	}

	spark(pos, vel, life, heat = 1) {
		if (this.sparks.length >= MAX_SPARKS) this.sparks.shift();
		this.sparks.push({ p: pos.clone(), v: vel, life, t: 0, heat });
	}

	_jitter(n, spread) {
		return new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread).add(n);
	}

	// Tache posée sur une surface (normale n). grow : apparaît en s'étalant.
	decal(p, n, size, grow = 0.15) {
		const m = new THREE.Mesh(this.decalGeo, this.splatMats[Math.floor(Math.random() * this.splatMats.length)]);
		m.position.copy(p).addScaledVector(n, 0.004 + Math.random() * 0.003);
		m.lookAt(_v.copy(m.position).add(n));
		m.rotateZ(Math.random() * Math.PI * 2);
		m.scale.setScalar(size * 0.3);
		m.renderOrder = 1;
		this.scene.add(m);
		this.decals.push(m);
		this.grow.push({ m, size, t: 0, dur: grow });
		if (this.decals.length > MAX_DECALS) {
			const old = this.decals.shift();
			this.scene.remove(old);
			this.grow = this.grow.filter((g) => g.m !== old);
		}
	}

	// --- effets du jeu ------------------------------------------------------------------

	impact(point, normal, kind) {
		const n = normal.clone();
		const metal = kind === 'metal';
		// étincelles : gerbe pour le métal, quelques-unes sur la pierre
		for (let i = 0; i < (metal ? 22 : 5); i++) {
			const v = n.clone().multiplyScalar(2 + Math.random() * (metal ? 6 : 3)).add(new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5));
			this.spark(point, v, 0.2 + Math.random() * (metal ? 0.6 : 0.25), metal ? 1 : 0.6);
		}
		if (metal) {
			this._spawn(this.mats.flash, point, new THREE.Vector3(), 0.05, 0.22, { grav: 0 });
			this._smoke(this.mats.smoke, point, n.clone().multiplyScalar(0.4), 1.2, 0.15, { grow: 1.5, grav: 0.2, drag: 2, a0: 0.18, wind: 0.5 });
		} else {
			// poussière du matériau : bouffées qui s'ouvrent puis retombent lentement
			const col = kind === 'floor' ? 0x5e574e : kind === 'prop' ? 0x5a4c3e : 0x746a5e;
			for (let i = 0; i < 4; i++) {
				const v = n.clone().multiplyScalar(0.6 + Math.random() * 1.4).add(this._jitter(new THREE.Vector3(), 0.8));
				this._smoke(this.mats.dust, point, v, 1.2 + Math.random() * 1.2, 0.1 + Math.random() * 0.08, { color: col, grow: 2.2, grav: -0.12, drag: 2.6, a0: 0.42, wind: 0.4 });
			}
			// éclats
			for (let i = 0; i < 8; i++) {
				const v = n.clone().multiplyScalar(1.5 + Math.random() * 2.5).add(this._jitter(new THREE.Vector3(0, 1.2, 0), 3));
				this._spawn(this.mats.chip, point, v, 0.8 + Math.random() * 0.8, 0.02 + Math.random() * 0.03, { color: col, bounce: 0.35 });
			}
			// plafond : un filet de poussière qui tombe
			if (kind === 'ceiling') for (let i = 0; i < 5; i++) this._smoke(this.mats.dust, point, new THREE.Vector3((Math.random() - 0.5) * 0.2, -0.4 - Math.random() * 0.5, (Math.random() - 0.5) * 0.2), 2.4, 0.06, { color: col, grow: 1.6, grav: -0.3, drag: 0.5, a0: 0.3 });
		}
		if (kind !== 'prop' || metal) this._hole(point, n, metal);
	}

	blood(point, dir, amount = 1) {
		const d = dir.clone().normalize();
		// gerbe de gouttes : celles qui touchent le sol y laissent une tache
		for (let i = 0; i < 18 * amount; i++) {
			const v = d.clone().multiplyScalar(1.5 + Math.random() * 3.5).add(new THREE.Vector3((Math.random() - 0.5) * 2.2, Math.random() * 1.8, (Math.random() - 0.5) * 2.2));
			this._spawn(this.mats.drop, point, v, 1.4, 0.025 + Math.random() * 0.05, { stain: Math.random() < 0.3, bounce: 0 });
		}
		// brume rouge à l'entrée
		for (let i = 0; i < 3; i++) {
			const v = d.clone().multiplyScalar(0.8 + Math.random()).add(this._jitter(new THREE.Vector3(), 0.6));
			this._smoke(this.mats.mist, point, v, 0.45 + Math.random() * 0.3, 0.12, { grow: 2.2, grav: -0.6, drag: 3.5, a0: 0.5, fadeIn: 0.05 });
		}
		// éclaboussure sur le mur derrière la cible
		if (this.world) {
			const r = this.world.ray(point, this._jitter(d, 0.25).normalize(), 2.6);
			if (r && r.kind !== 'floor') this.decal(r.point, r.normal, 0.35 + Math.random() * 0.45 * amount, 0.12);
		}
	}

	// Flaque sous un corps : elle s'étale pendant plusieurs secondes.
	pool(x, z, size = 1.2) {
		this.decal(new THREE.Vector3(x, 0.002, z), new THREE.Vector3(0, 1, 0), size, 6);
	}

	muzzle(pos, dir) {
		const d = dir ? dir.clone() : new THREE.Vector3(0, 0, -1);
		// l'étoile un peu en avant de la bouche, pour ne pas envahir la caméra d'épaule
		this._spawn(this.mats.flash, pos.clone().addScaledVector(d, 0.08), new THREE.Vector3(), 0.04, 0.16 + Math.random() * 0.08, { grav: 0, a0: 0.85 });
		for (let i = 0; i < 4; i++) this.spark(pos, d.clone().multiplyScalar(6 + Math.random() * 6).add(this._jitter(new THREE.Vector3(), 2)), 0.08 + Math.random() * 0.08, 1);
		// fumée de la poudre : volutes lentes qui s'élèvent et dérivent
		for (let i = 0; i < 3; i++) {
			const v = d.clone().multiplyScalar(1.2 + Math.random() * 0.8).add(new THREE.Vector3((Math.random() - 0.5) * 0.15, 0.15 + Math.random() * 0.2, (Math.random() - 0.5) * 0.15));
			this._smoke(this.mats.smoke, pos.clone().addScaledVector(d, 0.15), v, 1.4 + Math.random(), 0.04, { grow: 2.2, grav: 0.18, drag: 1.8, a0: 0.12, wind: 0.6, turb: 0.15, fadeIn: 0.25 });
		}
	}

	// Douille éjectée à droite de l'arme, qui rebondit puis reste au sol.
	shell(pos, yaw) {
		const m = new THREE.Mesh(this.shellGeo, this.shellMat);
		m.position.copy(pos);
		this.scene.add(m);
		const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
		const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
		const v = right.multiplyScalar(1.6 + Math.random() * 0.8).addScaledVector(fwd, -0.3 + Math.random() * 0.4);
		v.y = 1.8 + Math.random() * 0.8;
		this.shells.push({ m, v, w: new THREE.Vector3(Math.random() * 30, Math.random() * 30, Math.random() * 30), rest: false });
		if (this.shells.length > MAX_SHELLS) this.scene.remove(this.shells.shift().m);
	}

	// Traçante discrète : un trait qui file de la bouche à l'impact.
	tracer(a, b) {
		const g = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
		const l = new THREE.Line(g, this.tracerMat.clone());
		l.frustumCulled = false;
		this.scene.add(l);
		this.tracers.push({ l, a: a.clone(), b: b.clone(), t: 0, life: 0.07 });
	}

	// Feu : braise qui monte en tourbillonnant.
	ember(pos) {
		const v = new THREE.Vector3((Math.random() - 0.5) * 0.5, 1 + Math.random() * 1.4, (Math.random() - 0.5) * 0.5);
		this._spawn(this.mats.ember, pos, v, 1.2 + Math.random() * 1.6, 0.025 + Math.random() * 0.025, { grav: 0.3, drag: 0.6, turb: 2.2, wind: 0.8, heat: true, bounce: 0 });
	}

	// Fumée noire d'un foyer ou d'un moteur.
	// warm : couleur de départ (fumée éclairée par le feu), qui passe au gris en montant.
	plume(pos, size = 0.4, life = 4.5, a0 = 0.32, warm) {
		const v = new THREE.Vector3((Math.random() - 0.5) * 0.2, 0.8 + Math.random() * 0.5, (Math.random() - 0.5) * 0.2);
		this._smoke(this.mats.soot, pos, v, life, size, { grow: 1.3, grav: 0.05, drag: 0.15, a0, wind: 1, turb: 0.3, fadeIn: 0.15, warm });
	}

	_hole(p, n, metal) {
		const m = new THREE.Mesh(this.holeGeo, this.holeMat);
		m.position.copy(p).addScaledVector(n, 0.005);
		m.lookAt(p.clone().add(n));
		m.rotation.z = Math.random() * 6;
		m.scale.setScalar(metal ? 0.6 : 0.8 + Math.random() * 0.5);
		this.scene.add(m);
		this.holes.push(m);
		if (this.holes.length > 80) this.scene.remove(this.holes.shift());
	}

	// --- mise à jour ----------------------------------------------------------------------

	update(dt) {
		const W = this.wind;
		for (const p of this.parts) {
			p.t += dt;
			p.v.y += p.grav * dt;
			if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
			if (p.turb) {
				p.v.x += Math.sin(p.t * 5 + p.ph) * p.turb * dt;
				p.v.z += Math.cos(p.t * 4.3 + p.ph * 1.7) * p.turb * dt;
			}
			p.s.position.addScaledVector(p.v, dt);
			if (p.wind) p.s.position.addScaledVector(W, p.wind * dt);
			if (p.s.position.y < 0.01 && p.v.y < 0) {
				if (p.stain) {
					this.decal(_v.set(p.s.position.x, 0.002, p.s.position.z), new THREE.Vector3(0, 1, 0), 0.08 + Math.random() * 0.16, 0.05);
					p.t = p.life;
				}
				p.s.position.y = 0.01;
				p.v.set(p.v.x * 0.3, -p.v.y * p.bounce, p.v.z * 0.3);
			}
			const k = Math.min(1, p.t / p.life);
			p.s.scale.setScalar(p.size * (1 + p.grow * k * 4));
			if (p.spin) p.s.material.rotation += p.spin * dt;
			let a = (p.a0 ?? 1) * (1 - k);
			if (p.fadeIn) a *= Math.min(1, k / p.fadeIn);
			if (p.c0) p.s.material.color.lerpColors(p.c0, p.c1, Math.min(1, k * 3));
			if (p.heat) {
				p.s.material.color.setRGB(1, 0.55 * (1 - k) + 0.15, 0.2 * (1 - k));
				a *= 0.6 + 0.4 * Math.sin(p.t * 25 + p.ph);
			}
			p.s.material.opacity = a;
		}
		this.parts = this.parts.filter((p) => {
			if (p.t < p.life) return true;
			this.scene.remove(p.s);
			p.s.material.dispose();
			return false;
		});

		// étincelles
		let n = 0;
		const P = this.sPos, C = this.sCol;
		for (const s of this.sparks) {
			s.t += dt;
			s.v.y -= 9.8 * dt;
			s.v.multiplyScalar(1 - 1.2 * dt);
			s.p.addScaledVector(s.v, dt);
			if (s.p.y < 0.005 && s.v.y < 0) { s.p.y = 0.005; s.v.set(s.v.x * 0.55, -s.v.y * 0.35, s.v.z * 0.55); }
			if (s.t >= s.life) continue;
			const k = 1 - s.t / s.life, h = s.heat * k;
			const L = Math.min(0.03, 0.12 / Math.max(1, s.v.length()));
			const i = n * 6;
			P[i] = s.p.x; P[i + 1] = s.p.y; P[i + 2] = s.p.z;
			P[i + 3] = s.p.x - s.v.x * L; P[i + 4] = s.p.y - s.v.y * L; P[i + 5] = s.p.z - s.v.z * L;
			C[i] = 1.6 * h; C[i + 1] = (0.6 + 0.6 * k) * h; C[i + 2] = 0.35 * k * h;
			C[i + 3] = 0.6 * h; C[i + 4] = 0.12 * h; C[i + 5] = 0;
			n++;
		}
		this.sparks = this.sparks.filter((s) => s.t < s.life);
		const sg = this.sparkLines.geometry;
		sg.setDrawRange(0, n * 2);
		sg.attributes.position.needsUpdate = true;
		sg.attributes.color.needsUpdate = true;

		// taches qui s'étalent
		for (const g of this.grow) {
			g.t += dt;
			const k = Math.min(1, g.t / g.dur);
			g.m.scale.setScalar(g.size * (0.3 + 0.7 * (1 - Math.pow(1 - k, 3))));
		}
		this.grow = this.grow.filter((g) => g.t < g.dur);

		// douilles
		for (const s of this.shells) {
			if (s.rest) continue;
			s.v.y -= 9.8 * dt;
			s.m.position.addScaledVector(s.v, dt);
			s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
			if (s.m.position.y < 0.005) {
				s.m.position.y = 0.005;
				s.v.set(s.v.x * 0.5, -s.v.y * 0.4, s.v.z * 0.5);
				s.w.multiplyScalar(0.5);
				if (s.v.length() < 0.25) {
					s.rest = true;
					s.m.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
				}
			}
		}

		// traçantes
		for (const tr of this.tracers) {
			tr.t += dt;
			const k = tr.t / tr.life;
			const pos = tr.l.geometry.attributes.position;
			_v.lerpVectors(tr.a, tr.b, Math.min(1, k * 1.2));
			pos.setXYZ(0, _v.x, _v.y, _v.z);
			_v.lerpVectors(tr.a, tr.b, Math.min(1, k * 1.2 + 0.4));
			pos.setXYZ(1, _v.x, _v.y, _v.z);
			pos.needsUpdate = true;
			tr.l.material.opacity = 0.55 * (1 - k);
		}
		this.tracers = this.tracers.filter((tr) => {
			if (tr.t < tr.life) return true;
			this.scene.remove(tr.l);
			tr.l.geometry.dispose();
			tr.l.material.dispose();
			return false;
		});
	}
}
