// The Lineman : le chef de l'équipe de ligne, branché sur le poste.
// Tant que les relais l'alimentent, un champ le protège (les balles ne font presque rien).
// Il frappe à la perche quand on est près, et lance des arcs quand il vous voit de loin :
// se mettre derrière un transformateur pendant qu'il charge.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { nx, nz } from './carte.js';

const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const YARD_X = nx(61.6);     // entrée de la cour

const shieldShader = {
	uniforms: { t: { value: 0 }, flash: { value: 0 }, power: { value: 1 } },
	vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
		void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`,
	fragmentShader: `uniform float t; uniform float flash; uniform float power; varying vec3 vN; varying vec3 vV; varying vec3 vP;
		void main(){
			float f = pow(1.0 - abs(dot(vN, vV)), 2.2);
			float bands = 0.5 + 0.5 * sin(vP.y * 22.0 - t * 6.0 + sin(vP.x * 9.0 + t * 3.0) * 2.0);
			float crack = step(0.994, fract(sin(dot(floor(vP.xy * 14.0 + t * 8.0), vec2(12.9898, 78.233))) * 43758.5453));
			float a = (f * (0.35 + 0.25 * bands) + crack * 0.6) * power + flash * (0.25 + f);
			gl_FragColor = vec4(vec3(0.25, 0.85, 1.0) * a, a);
		}`,
};

export class Lineman extends Enemy {
	constructor(game, spawn) {
		super(game, { ...spawn, type: 'lineman', id: 'boss', dormant: true });
		this.maxHp = this.cfg.hp;
		this.rad = 0.45;
		this.shield = 3;
		this.enraged = false;
		this.arcCool = 2.5;
		this.convulse = 0;
		this.flinch = 0;
		this.bolts = [];
		this.sparkT = 0;
		this.canRise = false;
		this.yaw = Math.PI / 2;      // tourné vers l'entrée de la cour (ouest)
		this.group.rotation.y = this.yaw;
		this.state = 'dormant';
		// champ de protection
		this.shieldMat = new THREE.ShaderMaterial({ ...shieldShader, uniforms: THREE.UniformsUtils.clone(shieldShader.uniforms), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
		this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), this.shieldMat);
		this.shieldMesh.scale.set(0.95, 1.45, 0.95);
		this.shieldMesh.position.y = 1.2;
		this.shieldMesh.visible = false;
		this.group.add(this.shieldMesh);
		// sa propre lueur, qui flambe quand il tire
		this.glow = new THREE.PointLight(0x38e0ff, 3, 7, 1.6);
		this.glow.position.set(0, 1.3, 0.75);
		this.group.add(this.glow);
		this.boltMat = new THREE.MeshBasicMaterial({ color: 0xd8fbff, toneMapped: false });
		this.boltGlow = new THREE.MeshBasicMaterial({ color: 0x38c8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
	}

	get shielded() { return this.shield > 0 && !this.dead; }

	// --- modèle ------------------------------------------------------------------------

	_lineman() {
		const M = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
		const canvas = M(0x302818, 0.95), shirt = M(0x24231f, 0.9), skin = M(0x3c2a22, 0.75), leather = M(0x1e150e, 0.6);
		const vest = M(0x5a2a0c, 0.85), strip = new THREE.MeshStandardMaterial({ color: 0x6a6a60, roughness: 0.35, emissive: 0x404038, emissiveIntensity: 0.25 });
		const hat = M(0xb08a18, 0.45), steel = M(0x3a3d40, 0.4, 0.8), glass = M(0xb07418, 0.35);
		const wire = this._mat(0x02161c, 0.3, 2.4, 0x38e0ff);
		this.wireMat = wire;
		const root = this.root = this._j(this.group, 0, 0, 0);
		const hips = this.hips = this._j(root, 0, 1.12, 0);
		this._p(new THREE.BoxGeometry(0.46, 0.26, 0.3), canvas, hips);
		// ceinture à outils
		this._p(new THREE.BoxGeometry(0.54, 0.1, 0.36), leather, hips, 0, 0.06, 0);
		for (const [x, z, w, h] of [[-0.29, -0.05, 0.1, 0.2], [0.29, -0.02, 0.1, 0.24], [0.18, 0.19, 0.16, 0.16], [-0.16, 0.19, 0.12, 0.2]]) this._p(new THREE.BoxGeometry(w, h, 0.09), leather, hips, x, -0.06, z);
		this._p(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), glass, hips, 0.33, -0.12, -0.04).rotation.z = 0.15;
		const sp = this.spine = this._j(hips, 0, 0.12, 0);
		const torso = this._p(new THREE.CapsuleGeometry(0.27, 0.4, 4, 12), shirt, sp, 0, 0.38, 0);
		torso.scale.set(1.25, 1, 0.85);
		const v = this._p(new THREE.CapsuleGeometry(0.275, 0.36, 4, 12), vest, sp, 0, 0.36, 0);
		v.scale.set(1.28, 0.95, 0.88);
		for (const y of [0.24, 0.44]) {
			const ring = this._p(new THREE.CylinderGeometry(0.355, 0.355, 0.045, 18, 1, true), strip, sp, 0, y, 0);
			ring.scale.set(1, 1, 0.7);
		}
		// harnais en X
		for (const s of [-1, 1]) {
			const st = this._p(new THREE.BoxGeometry(0.06, 0.66, 0.02), leather, sp, 0, 0.38, -0.25);
			st.rotation.z = s * 0.55;
		}
		// boîtier de raccordement dans le dos : le point faible, qui luit
		const pack = this._p(new THREE.BoxGeometry(0.44, 0.5, 0.2), steel, sp, 0, 0.42, 0.32);
		for (let k = -1; k <= 1; k++) {
			this._p(new THREE.CylinderGeometry(0.035, 0.045, 0.18, 8), M(0x5a3426, 0.25), pack, k * 0.13, 0.32, 0.02);
			this._p(new THREE.SphereGeometry(0.045, 10, 8), wire, pack, k * 0.13, 0.43, 0.02);
		}
		this._p(new THREE.BoxGeometry(0.3, 0.2, 0.02), wire, pack, 0, -0.05, 0.105);
		// câbles du dos vers le bras gauche et jusqu'au sol, derrière lui
		const tube = (pts, r, m, parent) => {
			const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 6, false), m);
			t.castShadow = true;
			parent.add(t);
			return t;
		};
		const cable = M(0x0c0d0e, 0.55);
		tube([[-0.15, 0.6, 0.38], [-0.3, 0.8, 0.25], [-0.42, 0.68, 0.05]], 0.03, cable, sp);
		tube([[0.12, 0.2, 0.4], [0.2, -0.2, 0.7], [0.3, -0.9, 1.1], [0.4, -1.22, 1.6]], 0.035, cable, sp);
		tube([[-0.05, 0.2, 0.4], [-0.15, -0.3, 0.8], [-0.4, -1.0, 1.25], [-0.6, -1.22, 1.9]], 0.03, cable, sp);
		// tête : brûlée, yeux qui luisent, casque de chantier
		const neck = this.neck = this._j(sp, 0, 0.76, -0.02);
		this._p(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 10), skin, neck, 0, 0.02, 0);
		const head = this._p(new THREE.SphereGeometry(0.16, 14, 12), skin, neck, 0, 0.17, -0.02);
		head.scale.set(0.92, 1.08, 1);
		this._p(new THREE.BoxGeometry(0.17, 0.07, 0.1), skin, head, 0, -0.09, -0.07);
		for (const s of [-1, 1]) this._p(new THREE.BoxGeometry(0.045, 0.018, 0.02), wire, head, s * 0.055, 0.02, -0.15);
		this._p(new THREE.SphereGeometry(0.03, 8, 6), wire, head, 0.11, 0.03, 0.06);
		this._p(new THREE.SphereGeometry(0.03, 8, 6), wire, head, -0.1, -0.02, 0.08);
		const helmet = this._p(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat, head, 0, 0.04, 0);
		helmet.scale.set(1.05, 0.9, 1.1);
		this._p(new THREE.CylinderGeometry(0.24, 0.24, 0.015, 18), hat, head, 0, 0.05, -0.02).scale.set(1, 1, 1.15);
		this._p(new THREE.BoxGeometry(0.03, 0.03, 0.2), hat, head, 0, 0.21, 0);
		this._p(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), steel, head, 0, 0.12, -0.2).rotation.x = Math.PI / 2;
		// bras
		const arm = (s) => {
			const sh = this._j(sp, s * 0.4, 0.62, 0);
			this._p(new THREE.SphereGeometry(0.12, 10, 8), vest, sh, 0, 0, 0);
			this._p(new THREE.CapsuleGeometry(0.095, 0.32, 4, 10), s > 0 ? shirt : skin, sh, 0, -0.22, 0);
			const el = this._j(sh, 0, -0.44, 0);
			this._p(new THREE.CapsuleGeometry(0.08, 0.3, 4, 10), skin, el, 0, -0.18, 0);
			const hand = this._j(el, 0, -0.4, 0);
			this._p(new THREE.BoxGeometry(0.11, 0.15, 0.07), skin, hand, 0, 0, 0);
			return { sh, el, hand };
		};
		this.armL = arm(-1);
		this.armR = arm(1);
		// bras gauche gainé de câbles, doigts qui luisent : c'est de là que partent les arcs
		for (let k = 0; k < 5; k++) {
			const r = this._p(new THREE.TorusGeometry(0.095, 0.014, 5, 14), k % 2 ? cable : wire, k < 3 ? this.armL.sh : this.armL.el, 0, -0.1 - (k % 3) * 0.1, 0);
			r.rotation.x = Math.PI / 2;
		}
		for (let k = 0; k < 4; k++) this._p(new THREE.BoxGeometry(0.018, 0.08, 0.018), wire, this.armL.hand, -0.04 + k * 0.027, -0.1, -0.02);
		this.arcHand = this._j(this.armL.hand, 0, -0.14, 0);
		// perche isolante à crochet, dans la main droite
		const pole = this._j(this.armR.hand, 0, 0, 0);
		pole.rotation.x = -2.2;
		this._p(new THREE.CylinderGeometry(0.025, 0.03, 2.1, 8), glass, pole, 0, 0.6, 0);
		const hook = this._p(new THREE.TorusGeometry(0.1, 0.018, 6, 12, Math.PI * 1.3), steel, pole, 0.06, 1.68, 0);
		hook.rotation.z = Math.PI / 2;
		this._p(new THREE.ConeGeometry(0.02, 0.1, 6), steel, pole, 0, 1.68, 0);
		this.pole = pole;
		// jambes, bottes à griffes de grimpeur
		const leg = (s) => {
			const th = this._j(hips, s * 0.14, -0.08, 0);
			this._p(new THREE.CapsuleGeometry(0.115, 0.36, 4, 10), canvas, th, 0, -0.28, 0);
			const kn = this._j(th, 0, -0.56, 0);
			this._p(new THREE.CapsuleGeometry(0.095, 0.32, 4, 10), canvas, kn, 0, -0.22, 0);
			this._p(new THREE.BoxGeometry(0.16, 0.14, 0.3), leather, kn, 0, -0.46, -0.05);
			const spur = this._p(new THREE.BoxGeometry(0.02, 0.36, 0.03), steel, kn, -s * 0.1, -0.3, 0.02);
			spur.rotation.x = 0.1;
			this._p(new THREE.ConeGeometry(0.015, 0.08, 5), steel, kn, -s * 0.1, -0.5, -0.04).rotation.x = Math.PI;
			return { th, kn };
		};
		this.legL = leg(-1);
		this.legR = leg(1);
		this.spheres = [
			{ part: 'head', y: 2.2, r: 0.2, f: 0.04 },
			{ part: 'core', y: 1.72, r: 0.26, f: -0.36 },
			{ part: 'body', y: 1.72, r: 0.42, f: 0 },
			{ part: 'body', y: 1.22, r: 0.36, f: 0 },
			{ part: 'legs', y: 0.55, r: 0.3, f: 0 },
		];
	}

	// À genoux, tête basse, branché (endormi) ; t = 0 : debout.
	_lie(t) {
		if (this.skin) {
			// modèle : affaissé, tête basse, enfoncé comme à genoux
			this.root.position.y = -0.3 * t;
			this.root.rotation.x = 0;
			this.skin.pivot.rotation.x = -0.55 * t;
			return;
		}
		this.root.position.y = -0.57 * t;
		this.root.rotation.x = 0;
		for (const L of [this.legL, this.legR]) { L.th.rotation.x = 1.2 * t; L.kn.rotation.x = -2.2 * t; }
		this.spine.rotation.x = 0.75 * t;
		this.neck.rotation.x = 0.5 * t;
		this.armL.sh.rotation.x = 0.4 * t; this.armR.sh.rotation.x = 0.5 * t;
	}

	// --- réactions ---------------------------------------------------------------------

	hear() {}

	wake() {
		if (!this.dormant) return;
		this.dormant = false;
		this.rising = 2.6;
		this.state = 'chase';
		this.shieldMesh.visible = this.shield > 0;
		const g = this.game;
		g.audio.play('lm_roar', { x: this.x, y: 2, z: this.z }, { vol: 1, delay: 0.8, ref: 4 });
		g.audio.play('arc', { x: this.x, y: 1.5, z: this.z }, { vol: 0.8, ref: 3 });
	}

	// Un relais vient d'être coupé : il se tord, et son champ faiblit.
	relayCut(left) {
		if (this.dead) return;
		this.shield = left;
		this.convulse = 1.6;
		this.state = 'chase';
		this.atkT = 0;
		this.bolts.forEach((b) => this._dropBolt(b));
		this.bolts = [];
		const g = this.game;
		g.audio.play('lm_roar', { x: this.x, y: 2, z: this.z }, { vol: 1, rate: 1.15, ref: 4 });
		g.audio.play('arc', { x: this.x, y: 1.5, z: this.z }, { vol: 1, ref: 3 });
		if (left <= 0) {
			this.enraged = true;
			this.shieldMesh.visible = false;
			for (let k = 0; k < 4; k++) g.fx.impact(new THREE.Vector3(this.x, 1.2 + k * 0.25, this.z), new THREE.Vector3(Math.cos(k * 1.7), 0.5, Math.sin(k * 1.7)), 'metal');
		}
	}

	damage(amount, part, from) {
		if (this.dead || this.dormant || this.rising > 0) return;
		const g = this.game;
		let mul = part === 'core' ? 1.9 : 1;
		if (this.shield > 0) {
			mul *= this.cfg.shieldMul;
			this.shieldMat.uniforms.flash.value = 1;
			g.audio.play('zap', { x: this.x, y: 1.5, z: this.z }, { vol: 0.7 });
		} else {
			g.audio.play('flesh', { x: this.x, y: 1.5, z: this.z }, { vol: 0.9, rate: 0.7 });
		}
		if (part === 'core') g.audio.play('spark', { x: this.x, y: 1.7, z: this.z }, { vol: 0.8 });
		this.hp -= amount * mul;
		this.flinch = 0.25;
		this.lastHit = part;
		void from;
		if (this.hp <= 0) return this._die();
	}

	_die() {
		const g = this.game;
		this.dead = true;
		this.deadT = 0;
		this.state = 'dead';
		this.riseT = -1;
		this.shieldMesh.visible = false;
		this.bolts.forEach((b) => this._dropBolt(b));
		this.bolts = [];
		g.audio.play('lm_die', { x: this.x, y: 1.8, z: this.z }, { vol: 1, ref: 4 });
		g.audio.play('arc', { x: this.x, y: 1.2, z: this.z }, { vol: 1, ref: 3, delay: 0.4 });
		g.stats.kills++;
		if (g.onBossDead) g.onBossDead();
	}

	// --- arcs électriques ------------------------------------------------------------

	_bolt(a, b, life = 0.22, jag = 0.35) {
		const pts = [];
		const n = Math.max(4, Math.ceil(a.distanceTo(b) * 2.2));
		for (let i = 0; i <= n; i++) {
			const t = i / n, p = a.clone().lerp(b, t);
			if (i > 0 && i < n) p.add(new THREE.Vector3((Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag));
			pts.push(p);
		}
		const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
		const core = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, 0.018, 4, false), this.boltMat);
		const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, 0.075, 5, false), this.boltGlow);
		this.game.scene.add(core, halo);
		const b2 = { meshes: [core, halo], t: life };
		this.bolts.push(b2);
		return b2;
	}

	_dropBolt(b) {
		for (const m of b.meshes) { this.game.scene.remove(m); m.geometry.dispose(); }
	}

	_handPos() {
		this.group.updateMatrixWorld(true);
		return this.arcHand.getWorldPosition(new THREE.Vector3());
	}

	_fire() {
		const g = this.game, P = g.player, W = g.world;
		const from = this._handPos();
		const chest = new THREE.Vector3(P.x, 1.25, P.z);
		const seen = W.los(this.x, this.z, P.x, P.z, 1.4) && P.hp > 0;
		let to = chest;
		if (!seen) {
			const d = chest.clone().sub(from).normalize();
			const hit = W.ray(from, d, from.distanceTo(chest) + 2);
			to = hit ? hit.point : chest;
			if (hit) g.fx.impact(hit.point, hit.normal, 'metal');
		}
		for (let k = 0; k < 3; k++) this._bolt(from, to, 0.3 - k * 0.05, 0.5 + k * 0.2);
		this.glow.intensity = 70;
		g.audio.play('arc', { x: from.x, y: from.y, z: from.z }, { vol: 1, ref: 4 });
		if (seen) {
			g.audio.play2d('zap', { vol: 0.9 });
			g.hurtPlayer(this.cfg.arc, this);
		} else {
			g.audio.play('arc', { x: to.x, y: to.y, z: to.z }, { vol: 0.7, ref: 3 });
		}
		g.noise(this.x, this.z, 20);
	}

	// --- comportement -----------------------------------------------------------------

	update(dt) {
		const g = this.game, P = g.player;
		this.t += dt;
		if (this.skin === undefined) this._skin();
		this._effects(dt);
		if (this.dead) return this._deadUpdate(dt);
		if (this.dormant) {
			// il respire, branché, à genoux
			this.spine.rotation.x = 0.75 + Math.sin(this.t * 0.9) * 0.04;
			return;
		}
		if (this.rising > 0) {
			this.rising -= dt;
			this._lie(Math.max(0, this.rising / 2.6));
			this.neck.rotation.x = Math.sin(this.t * 13) * 0.08 * (this.rising / 2.6);
			return;
		}
		this.cool = Math.max(0, this.cool - dt);
		this.arcCool -= dt;
		this.flinch = Math.max(0, this.flinch - dt);
		if (this.convulse > 0) {
			this.convulse -= dt;
			this._pose(dt, 0);
			this.spine.rotation.z = Math.sin(this.t * 40) * 0.12;
			this.armL.sh.rotation.z = -0.6 + Math.sin(this.t * 33) * 0.3;
			this.armR.sh.rotation.z = 0.6 + Math.sin(this.t * 29) * 0.3;
			if (Math.random() < dt * 14) { const h = new THREE.Vector3(this.x, 1 + Math.random(), this.z); this._bolt(h, h.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(1.6)), 0.08, 0.3); }
			return;
		}
		const dx = P.x - this.x, dz = P.z - this.z, dist = Math.hypot(dx, dz);
		const toP = Math.atan2(-dx, -dz);
		const inYard = P.x > YARD_X;
		// voix
		this.voiceT -= dt;
		if (this.voiceT <= 0) {
			this.voiceT = 3 + Math.random() * 4;
			g.audio.play(Math.random() < 0.3 ? 'lm_roar' : 'groan', { x: this.x, y: 2.1, z: this.z }, { vol: 0.9, rate: 0.55, ref: 4 });
		}
		let speed = 0, goal = null;
		if (this.state === 'melee') {
			this.atkT += dt;
			if (this.atkT < 0.75) this.yaw += angDiff(this.yaw, toP) * Math.min(1, dt * 4);
			if (this.atkT >= 0.85 && !this.struck) {
				this.struck = true;
				g.audio.play('swish', { x: this.x, y: 1.6, z: this.z }, { vol: 1, rate: 0.6 });
				if (dist < 2.55 && Math.abs(angDiff(this.yaw, toP)) < 0.9) g.hurtPlayer(this.cfg.dmg, this);
			}
			if (this.atkT >= 1.6) { this.state = 'chase'; this.struck = false; this.cool = this.enraged ? 0.6 : 1.1; }
		} else if (this.state === 'charge') {
			this.atkT += dt;
			const T = this.enraged ? 0.85 : 1.15;
			if (this.atkT < T) {
				this.yaw += angDiff(this.yaw, toP) * Math.min(1, dt * 3);
				this.glow.intensity = 3 + this.atkT / T * 18;
				this.sparkT -= dt;
				if (this.sparkT <= 0) {
					this.sparkT = 0.05;
					const h = this._handPos();
					this._bolt(h, h.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.9)), 0.06, 0.2);
				}
			} else if (!this.fired) {
				this.fired = true;
				this._fire();
			}
			if (this.atkT >= T + 0.7) { this.state = 'chase'; this.fired = false; this.arcCool = this.enraged ? 3.0 : 4.6; }
		} else {
			if (inYard) {
				goal = { x: P.x, z: P.z };
				if (dist < 2.2 && this.cool <= 0 && P.hp > 0) {
					this.state = 'melee'; this.atkT = 0; this.struck = false;
					g.audio.play('husk_attack', { x: this.x, y: 2, z: this.z }, { vol: 1, rate: 0.55 });
				}
			} else {
				// il ne quitte pas le poste : il garde l'entrée
				goal = { x: YARD_X + 1.6, z: Math.max(nz(15.5), Math.min(nz(19.5), P.z)) };
			}
			const canArc = this.arcCool <= 0 && dist > 3.2 && dist < 22 && P.hp > 0 && g.world.los(this.x, this.z, P.x, P.z, 1.4);
			if (this.state === 'chase' && canArc) {
				this.state = 'charge'; this.atkT = 0; this.fired = false;
				g.audio.play('charge', { x: this.x, y: 1.6, z: this.z }, { vol: 1, ref: 3, rate: this.enraged ? 1.3 : 1 });
			} else if (this.state === 'chase') {
				speed = this.cfg.chase * (this.enraged ? 1.5 : 1) * (this.flinch > 0 ? 0.4 : 1);
				if (Math.hypot(goal.x - this.x, goal.z - this.z) < 0.8) { speed = 0; this.yaw += angDiff(this.yaw, toP) * Math.min(1, dt * 3); }
			}
		}
		if (goal && speed > 0) this._move(dt, goal, speed);
		this._pose(dt, speed);
	}

	_effects(dt) {
		const u = this.shieldMat.uniforms;
		u.t.value += dt;
		u.flash.value = Math.max(0, u.flash.value - dt * 4);
		u.power.value = 0.35 + 0.22 * this.shield;
		if (this.state !== 'charge' && !this.dead) this.glow.intensity += ((this.dormant ? 2 : 4) - this.glow.intensity) * Math.min(1, dt * 6);
		if (this.dead) this.glow.intensity = Math.max(0, this.glow.intensity - dt * 20);
		for (const b of this.bolts) {
			b.t -= dt;
			if (b.t <= 0) this._dropBolt(b);
		}
		this.bolts = this.bolts.filter((b) => b.t > 0);
	}

	_deadUpdate(dt) {
		this.deadT += dt;
		const k1 = Math.min(1, this.deadT / 1.0);              // tombe à genoux
		const k2 = Math.max(0, Math.min(1, (this.deadT - 1.4) / 0.7));   // puis face contre terre
		this._lie(k1);
		this.root.rotation.x = -Math.PI / 2 * k2 * k2;
		this.root.position.y = this.skin ? -0.3 * k1 * (1 - k2) + 0.16 * k2 : -0.57 * k1 * (1 - k2) + 0.28 * k2;
		this.wireMat.emissiveIntensity = Math.max(0.05, 2.4 * (1 - this.deadT / 3)) * (Math.random() < 0.8 ? 1 : 0.2);
		if (this.deadT < 2.5 && Math.random() < dt * 10) {
			const h = new THREE.Vector3(this.x, 0.5 + Math.random() * 1.2, this.z);
			this._bolt(h, h.clone().add(new THREE.Vector3(Math.random() - 0.5, -Math.random(), Math.random() - 0.5).multiplyScalar(1.4)), 0.07, 0.3);
		}
		this.group.position.set(this.x, 0, this.z);
	}

	_pose(dt, speed) {
		this.group.position.set(this.x, 0, this.z);
		this.group.rotation.y = this.yaw;
		const t = this.game.world.t;
		const s = Math.sin(this.phase), c = Math.cos(this.phase);
		const amp = Math.min(1, speed / 1.4);
		this.wireMat.emissiveIntensity = 2.2 + Math.sin(t * 11) * 0.6 * (Math.random() < 0.95 ? 1 : 3) + (this.state === 'charge' ? 2 : 0);
		this.root.position.y = Math.abs(s) * 0.04 * amp;
		this.legL.th.rotation.x = s * 0.5 * amp;
		this.legR.th.rotation.x = -s * 0.5 * amp;
		this.legL.kn.rotation.x = -Math.max(0, -c) * 0.7 * amp;
		this.legR.kn.rotation.x = -Math.max(0, c) * 0.7 * amp;
		this.spine.rotation.x = 0.18 + this.flinch * 0.8 + Math.sin(t * 1.1) * 0.03;
		this.spine.rotation.z = Math.sin(this.phase) * 0.05;
		this.neck.rotation.x = -0.1;
		this.armL.sh.rotation.z = -0.15; this.armR.sh.rotation.z = 0.15;
		this.armL.el.rotation.x = 0.2; this.armR.el.rotation.x = 0.35;
		if (this.state === 'melee') {
			// perche levée puis abattue
			const k = this.atkT;
			const up = k < 0.75 ? k / 0.75 : Math.max(0, 1 - (k - 0.75) / 0.15);
			const down = k >= 0.75 ? Math.min(1, (k - 0.75) / 0.15) * Math.max(0, 1 - (k - 1.1) / 0.5) : 0;
			this.armR.sh.rotation.x = 2.7 * up + 1.0 * down;
			this.armR.el.rotation.x = 0.6 * up;
			this.spine.rotation.x = 0.05 - 0.25 * up + 0.45 * down;
			this.armL.sh.rotation.x = 0.3;
		} else if (this.state === 'charge') {
			// bras gauche tendu vers vous
			const k = Math.min(1, this.atkT / 0.4);
			this.armL.sh.rotation.x = 1.45 * k;
			this.armL.el.rotation.x = 0.05;
			this.armR.sh.rotation.x = 0.2;
			this.spine.rotation.x = 0.05;
		} else {
			this.armL.sh.rotation.x = -s * 0.3 * amp + 0.1;
			this.armR.sh.rotation.x = 0.55 + s * 0.15 * amp;
		}
		if (this.skin) this.root.position.y = 0;
		this._skinStep(dt, speed);
	}

	// Modèle : perche levée puis abattue, recul avant l'arc, secousses quand un relais tombe.
	_lean() {
		let l = 0.08 + this.flinch * 0.6;
		if (this.state === 'melee') {
			const k = this.atkT;
			const up = k < 0.75 ? k / 0.75 : Math.max(0, 1 - (k - 0.75) / 0.15);
			const down = k >= 0.75 ? Math.min(1, (k - 0.75) / 0.15) * Math.max(0, 1 - (k - 1.1) / 0.5) : 0;
			l += -0.25 * up + 0.45 * down;
		}
		if (this.state === 'charge') l -= 0.14;
		if (this.convulse > 0) l += Math.sin(this.game.world.t * 45) * 0.1;
		return l;
	}
}
