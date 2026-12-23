// Ennemis : Grillés (lents, résistants, voient et entendent) et Rampeurs (aveugles, rapides, chassent au bruit).
// Modèles provisoires en formes simples, à remplacer par des personnages animés (Mixamo).
import * as THREE from 'three';
import { TUNING } from './data.js';
import { monsterModel } from './modeles.js';

const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Enemy {
	constructor(game, spawn) {
		this.game = game;
		this.type = spawn.type;
		this.id = spawn.id;
		this.cfg = TUNING[this.type];
		this.hp = this.cfg.hp;
		this.x = spawn.x; this.z = spawn.z;
		this.home = { x: spawn.x, z: spawn.z };
		this.yaw = Math.random() * Math.PI * 2;
		this.state = 'idle';
		this.t = 0;
		this.voiceT = 2 + Math.random() * 5;
		this.path = null;
		this.pathT = 0;
		this.target = null;          // point visé (joueur ou bruit)
		this.lostT = 0;
		this.stagger = 0;
		this.staggerPts = 0;
		this.phase = Math.random() * 10;
		this.dead = false;
		this.rose = false;
		this.canRise = this.type === 'husk' && Math.random() < 0.5;
		this.dormant = spawn.dormant || false;
		this.noticed = false;
		this.atkT = 0;
		this.cool = 0;
		this.group = new THREE.Group();
		game.scene.add(this.group);
		this['_' + this.type]();
		this.group.position.set(this.x, 0, this.z);
		this.group.rotation.y = this.yaw;
		if (this.dormant) this._lie(1);
	}

	_mat(c, r = 0.8, e = 0, ec = 0x000000) {
		return new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: ec, emissiveIntensity: e });
	}

	_p(geo, m, parent, x = 0, y = 0, z = 0) {
		const p = new THREE.Mesh(geo, m);
		p.position.set(x, y, z);
		p.castShadow = true;
		parent.add(p);
		return p;
	}

	_j(parent, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }

	// Grillé : corps brûlé, câbles lumineux sous la peau, bras tendus.
	_husk() {
		const skin = this._mat(0x4a3a32, 0.9), rag = this._mat(0x22201c, 0.95);
		const wire = this._mat(0x081418, 0.3, 2.2, 0x2ad6ff);
		this.wireMat = wire;
		const root = this.root = this._j(this.group, 0, 0, 0);
		const hips = this.hips = this._j(root, 0, 0.92, 0);
		this._p(new THREE.BoxGeometry(0.34, 0.22, 0.2), rag, hips);
		const sp = this.spine = this._j(hips, 0, 0.1, 0);
		this._p(new THREE.CapsuleGeometry(0.18, 0.32, 4, 10), rag, sp, 0, 0.26, 0).scale.set(1.1, 1, 0.8);
		// câbles sur le dos et les bras
		for (let k = 0; k < 3; k++) {
			const c = this._p(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), wire, sp, -0.08 + k * 0.08, 0.3, 0.15);
			c.rotation.z = (k - 1) * 0.3;
		}
		const neck = this.neck = this._j(sp, 0, 0.58, -0.03);
		const head = this._p(new THREE.SphereGeometry(0.13, 12, 10), skin, neck, 0, 0.1, 0);
		head.scale.set(0.9, 1.1, 1);
		this._p(new THREE.SphereGeometry(0.035, 8, 6), wire, head, 0.05, 0.08, 0.06);   // prise dans le crâne
		this._p(new THREE.BoxGeometry(0.1, 0.03, 0.04), this._mat(0x100000, 0.4), head, 0, -0.05, -0.12);  // bouche
		const arm = (s) => {
			const sh = this._j(sp, s * 0.24, 0.46, 0);
			this._p(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8), skin, sh, 0, -0.17, 0);
			const c = this._p(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), wire, sh, 0, -0.17, 0.05);
			c.rotation.x = 0.1;
			const el = this._j(sh, 0, -0.34, 0);
			this._p(new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), skin, el, 0, -0.15, 0);
			this._p(new THREE.BoxGeometry(0.08, 0.12, 0.05), skin, el, 0, -0.33, 0);
			return { sh, el };
		};
		this.armL = arm(-1);
		this.armR = arm(1);
		const leg = (s) => {
			const th = this._j(hips, s * 0.1, -0.08, 0);
			this._p(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), rag, th, 0, -0.22, 0);
			const kn = this._j(th, 0, -0.44, 0);
			this._p(new THREE.CapsuleGeometry(0.06, 0.3, 4, 8), skin, kn, 0, -0.2, 0);
			return { th, kn };
		};
		this.legL = leg(-1);
		this.legR = leg(1);
		this.spheres = [{ part: 'head', y: 1.72, r: 0.17, f: 0.05 }, { part: 'body', y: 1.3, r: 0.3, f: 0 }, { part: 'body', y: 0.85, r: 0.26, f: 0 }, { part: 'legs', y: 0.4, r: 0.22, f: 0 }];
	}

	// Rampeur : à quatre pattes, membres trop longs, pas d'yeux, déclics.
	_skitter() {
		const skin = this._mat(0x6a5a52, 0.55), wire = this._mat(0x180808, 0.3, 2.5, 0xff3a2a);
		this.wireMat = wire;
		const root = this.root = this._j(this.group, 0, 0, 0);
		const body = this.hips = this._j(root, 0, 0.42, 0);
		this._p(new THREE.CapsuleGeometry(0.15, 0.6, 4, 10), skin, body).rotation.x = Math.PI / 2;
		for (let k = 0; k < 5; k++) this._p(new THREE.SphereGeometry(0.03, 6, 5), wire, body, 0, 0.14, -0.3 + k * 0.15);
		const neck = this.neck = this._j(body, 0, 0.05, -0.45);
		const head = this._p(new THREE.SphereGeometry(0.13, 12, 10), skin, neck, 0, 0, -0.06);
		head.scale.set(0.85, 0.8, 1.3);
		this._p(new THREE.BoxGeometry(0.12, 0.02, 0.06), wire, head, 0, -0.06, -0.12);
		this.limbs = [];
		for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
			const sh = this._j(body, sx * 0.14, 0, sz * 0.28);
			this._p(new THREE.CapsuleGeometry(0.035, 0.42, 4, 6), skin, sh, sx * 0.2, 0.08, 0).rotation.z = sx * -1.1;
			const el = this._j(sh, sx * 0.4, 0.2, 0);
			this._p(new THREE.CapsuleGeometry(0.03, 0.5, 4, 6), skin, el, sx * 0.08, -0.3, 0).rotation.z = sx * 0.3;
			this.limbs.push({ sh, el, sx, sz });
		}
		this.spheres = [{ part: 'head', y: 0.45, r: 0.15, f: 0.48 }, { part: 'body', y: 0.42, r: 0.24, f: 0.05 }, { part: 'body', y: 0.42, r: 0.22, f: -0.3 }];
	}

	// Modèle animé posé sur le squelette procédural (dès qu'il est chargé).
	_skin() {
		const S = monsterModel(this.type);
		if (!S) return;   // pas encore chargé : on réessaiera à l'image suivante
		this.skin = S;
		this.root.traverse((o) => { if (o.isMesh) o.visible = false; });
		this.root.add(S.pivot);
		if (S.M.spheres) this.spheres = S.M.spheres;
		if (this.dead || this.dormant) this._lie(1);
	}

	// Marche / course selon l'allure, penché pendant les attaques.
	_skinStep(dt, speed) {
		const S = this.skin;
		if (!S) return;
		const M = S.M;
		const running = speed > (M.walk + M.run) * 0.5 || (this.state === 'attack' && this.type === 'skitter');
		S.wRun += ((running ? 1 : 0) - S.wRun) * Math.min(1, dt * 6);
		S.run.setEffectiveWeight(S.wRun);
		S.walk.setEffectiveWeight(1 - S.wRun);
		const k = speed > 0.05 ? 1 : 0;
		S.walk.timeScale = k ? Math.max(0.4, Math.min(1.8, speed / M.walk)) : 0.12;   // à l'arrêt : il oscille à peine
		S.run.timeScale = k ? Math.max(0.5, Math.min(1.8, speed / M.run)) : 0.12;
		if (this.state === 'attack' && this.type === 'skitter') S.run.timeScale = 1.6;
		S.mixer.update(dt);
		const lean = this._lean();
		S.pivot.rotation.x += (-lean - S.pivot.rotation.x) * Math.min(1, dt * 10);
	}

	// Inclinaison du corps : bras tendus vers la proie, bond, recul quand il encaisse.
	_lean() {
		let lean = this.type === 'husk' ? 0.12 : 0.05;
		if (this.state === 'attack') {
			if (this.type === 'husk') lean += Math.sin(Math.min(1, this.atkT / 0.75) * Math.PI * 0.5) * 0.35 * (this.atkT < 1.0 ? 1 : 0.3);
			else lean += this.atkT < 0.35 ? -0.15 : this.atkT < 0.7 ? 0.5 : 0.15;
		}
		if (this.stagger > 0) lean -= Math.sin(this.stagger * 6) * 0.25;
		return lean;
	}

	// Couché au sol (mort, ou faisant le mort).
	_lie(t) {
		if (this.skin) {
			// le modèle tombe à la renverse, d'un bloc
			this.root.rotation.set(Math.PI / 2 * t, 0, 0);
			this.root.position.set(0, 0.16 * t, 0);
			return;
		}
		if (this.type === 'husk') {
			this.root.rotation.x = -Math.PI / 2 * t;
			this.root.position.y = 0.18 * t;
			this.root.position.z = 0;
		} else {
			this.root.rotation.z = Math.PI * t;
			this.root.position.y = 0.4 * t;
		}
	}

	// Rayon contre les sphères de touche.
	hit(o, d) {
		if (this.dead || this.dormant) return null;
		let best = null;
		for (const s of this.spheres) {
			const cx = this.x - Math.sin(this.yaw) * s.f, cz = this.z - Math.cos(this.yaw) * s.f;
			const ox = o.x - cx, oy = o.y - s.y, oz = o.z - cz;
			const b = ox * d.x + oy * d.y + oz * d.z;
			const c = ox * ox + oy * oy + oz * oz - s.r * s.r;
			const disc = b * b - c;
			if (disc < 0) continue;
			const t = -b - Math.sqrt(disc);
			if (t > 0 && (!best || t < best.dist)) best = { dist: t, part: s.part, enemy: this };
		}
		return best;
	}

	damage(amount, part, from) {
		const g = this.game;
		this.hp -= amount;
		const pos = { x: this.x, y: 1.2, z: this.z };
		g.audio.play('flesh', pos, { vol: 0.8 });
		if (!this.noticed) this._notice(from, true);
		this.target = { x: g.player.x, z: g.player.z };
		this.state = 'chase';
		this.lostT = 0;
		if (this.hp <= 0) return this._die(part === 'head');
		if (this.type === 'husk') {
			this.staggerPts += part === 'head' ? 2 : part === 'legs' ? 1.5 : 1;
			if (this.staggerPts >= 2) { this.staggerPts = 0; this.stagger = part === 'legs' ? 1.4 : 0.85; this.atkT = 0; }
		} else {
			this.stagger = 0.5;
			this.atkT = 0;
			this.vx = -Math.sin(g.player.yaw) * -3; this.vz = -Math.cos(g.player.yaw) * -3;
		}
	}

	_die(head) {
		const g = this.game;
		this.dead = true;
		this.deadT = 0;
		this.state = 'dead';
		g.audio.play(this.type === 'husk' ? 'husk_die' : 'skitter_die', { x: this.x, y: 1, z: this.z }, { vol: 0.9 });
		g.stats.kills++;
		if (head) this.canRise = false;
		this.riseT = this.canRise && !this.rose ? 7 + Math.random() * 6 : -1;
		this.wireMat.emissiveIntensity = 0.2;
		if (g.fx) g.fx.pool(this.x, this.z, this.type === 'skitter' ? 0.8 : 1.3);
	}

	_notice(from, silent = false) {
		const g = this.game;
		this.noticed = true;
		if (this.type === 'husk') g.audio.play('alert', { x: this.x, y: 1.6, z: this.z }, { vol: 1 });
		else g.audio.play('screech', { x: this.x, y: 0.5, z: this.z }, { vol: 0.9 });
		if (!silent && !g.stingerT) { g.audio.play2d('stinger', { vol: 0.35 }); g.stingerT = 8; }
		void from;
	}

	// Le Grillé qui fait le mort se relève.
	wake() {
		if (!this.dormant) return;
		this.dormant = false;
		this.rising = 1.6;
		this.game.audio.play('alert', { x: this.x, y: 0.5, z: this.z }, { vol: 1, delay: 0.6 });
	}

	// Un bruit dans le monde (pas, tir, porte).
	hear(x, z, radius) {
		if (this.dead || this.dormant) return;
		const d = Math.hypot(x - this.x, z - this.z);
		const g = this.game;
		const r = g.world.los(this.x, this.z, x, z, 1.0) ? radius : radius * 0.45;   // les murs étouffent
		if (d > r) return;
		this.target = { x, z };
		if (this.state === 'idle' || this.state === 'search') {
			this.state = this.type === 'skitter' ? 'chase' : 'investigate';
			if (this.type === 'skitter' && !this.noticed) this._notice(null);
		}
		this.lostT = 0;
	}

	update(dt) {
		const g = this.game, P = g.player, W = g.world;
		this.t += dt;
		this.cool = Math.max(0, this.cool - dt);
		if (this.skin === undefined) this._skin();
		if (this.dead) return this._deadUpdate(dt);
		if (this.dormant) return;
		if (this.rising > 0) {
			this.rising -= dt;
			this._lie(Math.max(0, this.rising / 1.6));
			return;
		}
		const dx = P.x - this.x, dz = P.z - this.z, dist = Math.hypot(dx, dz);
		// --- perception ---
		if (this.type === 'husk' && P.hp > 0) {
			const toP = Math.atan2(-dx, -dz);
			const inFov = Math.abs(angDiff(this.yaw, toP)) < 1.1;
			// une lampe braquée sur lui se voit de loin
			const pd = P.aimDir();
			const lampAt = P.lamp.intensity > 1 && (-dx * pd.x - dz * pd.z) / Math.max(0.01, dist) > 0.85;
			const range = lampAt ? this.cfg.sightLit : this.cfg.sight;
			if (dist < range && (inFov || dist < 2.2) && W.los(this.x, this.z, P.x, P.z)) {
				if (!this.noticed) this._notice(P);
				this.state = this.state === 'attack' ? 'attack' : 'chase';
				this.target = { x: P.x, z: P.z };
				this.lostT = 0;
			} else if (this.state === 'chase') {
				this.lostT += dt;
				if (this.lostT > 6) this.state = 'search';
			}
		} else if (this.type === 'skitter') {
			// aveugle : le toucher, tout près
			if (dist < 1.6 && P.hp > 0) { this.target = { x: P.x, z: P.z }; if (this.state !== 'attack') this.state = 'chase'; }
			if (this.state === 'chase') { this.lostT += dt; if (this.lostT > 7) this.state = 'search'; }
		}
		// --- voix ---
		this.voiceT -= dt;
		if (this.voiceT <= 0) {
			const chasing = this.state === 'chase';
			this.voiceT = this.type === 'husk' ? (chasing ? 2.5 : 5) + Math.random() * 4 : (chasing ? 0.7 : 1.5) + Math.random() * 1.5;
			g.audio.play(this.type === 'husk' ? 'groan' : 'click', { x: this.x, y: this.type === 'husk' ? 1.6 : 0.5, z: this.z }, { vol: this.type === 'husk' ? 0.8 : 0.6, ref: 2.5 });
		}
		// --- états ---
		let speed = 0, goal = null;
		if (this.stagger > 0) {
			this.stagger -= dt;
			if (this.vx) { const p = W.collide(this.x + this.vx * dt, this.z + this.vz * dt, 0.3); this.x = p.x; this.z = p.z; this.vx *= 0.9; this.vz *= 0.9; }
		} else if (this.state === 'attack') {
			this._attack(dt, dist);
		} else if (this.state === 'chase' && this.target) {
			goal = this.target;
			speed = this.cfg.chase;
			if (this.type === 'husk' && dist < 1.25 && this.cool <= 0) { this.state = 'attack'; this.atkT = 0; }
			if (this.type === 'skitter' && dist < 3.2 && this.cool <= 0 && W.los(this.x, this.z, P.x, P.z, 0.5)) { this.state = 'attack'; this.atkT = 0; g.audio.play('screech', { x: this.x, y: 0.5, z: this.z }, { vol: 1 }); }
			if (Math.hypot(goal.x - this.x, goal.z - this.z) < 0.6 && dist > 2) this.state = 'search';
		} else if (this.state === 'investigate' && this.target) {
			goal = this.target;
			speed = this.cfg.speed;
			if (Math.hypot(goal.x - this.x, goal.z - this.z) < 0.8) { this.state = 'search'; this.t = 0; }
		} else if (this.state === 'search') {
			speed = this.cfg.speed * 0.7;
			if (!this.wander || this.t > 4) { this.t = 0; this.wander = this._near(this.target || this.home, 4); }
			goal = this.wander;
			if (this.lostT > 18 || (this.t > 3.5 && Math.random() < dt * 0.1)) { this.state = 'idle'; this.lostT = 0; }
			this.lostT += dt;
		} else {
			// au repos : vacille, se déplace parfois
			if (!this.wander || this.t > 6 + Math.random() * 4) { this.t = 0; this.wander = Math.random() < 0.5 ? this._near(this.home, 3) : null; }
			if (this.wander) { goal = this.wander; speed = this.cfg.speed * 0.5; }
		}
		if (goal && speed > 0) this._move(dt, goal, speed);
		this._pose(dt, speed);
	}

	_near(p, rad) {
		for (let k = 0; k < 10; k++) {
			const x = p.x + (Math.random() * 2 - 1) * rad, z = p.z + (Math.random() * 2 - 1) * rad;
			const c = Math.floor(x), r = Math.floor(z);
			if (this.game.world.walk[r * this.game.world.W + c]) return { x: c + 0.5, z: r + 0.5 };
		}
		return null;
	}

	_move(dt, goal, speed) {
		const W = this.game.world;
		this.pathT -= dt;
		if (this.pathT <= 0 || !this.path) {
			this.pathT = 0.5 + Math.random() * 0.3;
			this.path = W.path(this.x, this.z, goal.x, goal.z);
			if (this.path) this.path.shift();
		}
		let tx = goal.x, tz = goal.z;
		if (this.path && this.path.length) {
			const n = this.path[0];
			if (Math.hypot(n.x - this.x, n.z - this.z) < 0.35) this.path.shift();
			if (this.path.length) { tx = this.path[0].x; tz = this.path[0].z; }
		} else if (!W.los(this.x, this.z, goal.x, goal.z, 0.5)) {
			return;    // aucun chemin (porte fermée) : il attend
		}
		const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
		if (d < 0.05) return;
		const want = Math.atan2(-dx, -dz);
		this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * (this.type === 'skitter' ? 10 : 4));
		// les ennemis s'écartent les uns des autres
		let sx = 0, sz = 0;
		for (const o of this.game.enemies) {
			if (o === this || o.dead) continue;
			const ox = this.x - o.x, oz = this.z - o.z, od = Math.hypot(ox, oz);
			if (od < 0.8 && od > 0.001) { sx += ox / od * (0.8 - od); sz += oz / od * (0.8 - od); }
		}
		const lim = this.type === 'husk' ? 0.85 + 0.15 * Math.sin(this.phase * 2) : 1;   // démarche boiteuse
		const nx = this.x + (dx / d * speed * lim + sx * 2) * dt, nz = this.z + (dz / d * speed * lim + sz * 2) * dt;
		const p = W.collide(nx, nz, this.rad || 0.3);
		this.x = p.x; this.z = p.z;
		this.phase += speed * dt * (this.type === 'skitter' ? 4.5 : 2.6);
	}

	_attack(dt, dist) {
		const g = this.game, P = g.player;
		this.atkT += dt;
		const toP = Math.atan2(-(P.x - this.x), -(P.z - this.z));
		if (this.type === 'husk') {
			this.yaw += angDiff(this.yaw, toP) * Math.min(1, dt * 5);
			if (this.atkT < dt * 1.5) g.audio.play('husk_attack', { x: this.x, y: 1.6, z: this.z }, { vol: 1 });
			if (this.atkT >= 0.7 && !this.struck) {
				this.struck = true;
				if (dist < 1.65 && Math.abs(angDiff(this.yaw, toP)) < 0.8) g.hurtPlayer(this.cfg.dmg, this);
			}
			if (this.atkT >= 1.3) { this.state = 'chase'; this.struck = false; this.cool = 1.0; }
		} else {
			// bond
			if (this.atkT < 0.35) {
				this.yaw += angDiff(this.yaw, toP) * Math.min(1, dt * 12);
			} else if (this.atkT < 0.7) {
				const v = 8.5;
				const p = g.world.collide(this.x - Math.sin(this.yaw) * v * dt, this.z - Math.cos(this.yaw) * v * dt, 0.3);
				this.x = p.x; this.z = p.z;
				if (!this.struck && dist < 0.9) { this.struck = true; g.hurtPlayer(this.cfg.dmg, this); }
			} else if (this.atkT > 1.6) { this.state = 'chase'; this.struck = false; this.cool = 1.2; }
		}
	}

	_deadUpdate(dt) {
		this.deadT += dt;
		this._lie(Math.min(1, this.deadT / 0.6));
		if (this.type === 'skitter' && !this.skin && this.deadT < 1.5) this.root.rotation.y = Math.sin(this.deadT * 40) * 0.05 * (1.5 - this.deadT);
		if (this.riseT > 0 && this.deadT > this.riseT) {
			// il n'était pas mort
			const g = this.game;
			const far = Math.hypot(g.player.x - this.x, g.player.z - this.z);
			if (far > 2.0) {
				this.dead = false;
				this.rose = true;
				this.canRise = false;
				this.hp = this.cfg.hp * 0.45;
				this.rising = 1.6;
				this.state = 'chase';
				this.target = { x: g.player.x, z: g.player.z };
				this.wireMat.emissiveIntensity = 2.2;
				g.stats.kills--;
				g.audio.play('alert', { x: this.x, y: 0.5, z: this.z }, { vol: 1 });
			}
		}
	}

	_pose(dt, speed) {
		this.group.position.set(this.x, 0, this.z);
		this.group.rotation.y = this.yaw;
		const s = Math.sin(this.phase), c = Math.cos(this.phase);
		const t = this.game.world.t;
		this.wireMat.emissiveIntensity = (this.type === 'husk' ? 1.6 : 2) + Math.sin(t * 9 + this.phase) * 0.6 * (Math.random() < 0.97 ? 1 : 3);
		if (this.type === 'husk') {
			const amp = Math.min(1, speed / 1.2);
			const atk = this.state === 'attack' ? Math.sin(Math.min(1, this.atkT / 0.75) * Math.PI * 0.5) : 0;
			const stg = this.stagger > 0 ? Math.sin(this.stagger * 6) * 0.3 : 0;
			this.spine.rotation.x = 0.35 + 0.08 * Math.sin(t * 1.3 + this.phase) + atk * 0.3 - stg;
			this.spine.rotation.z = 0.1 * Math.sin(t * 0.8 + this.phase) + stg * 0.5;
			this.neck.rotation.z = 0.3 * Math.sin(t * 0.6 + this.phase * 0.3);
			this.legL.th.rotation.x = s * 0.45 * amp;
			this.legR.th.rotation.x = -s * 0.3 * amp;
			this.legL.kn.rotation.x = Math.max(0, -c) * 0.6 * amp + 0.1;
			this.legR.kn.rotation.x = Math.max(0, c) * 0.4 * amp + 0.15;
			const reach = this.state === 'chase' || this.state === 'attack' ? 1.25 : 0.2;
			this.armL.sh.rotation.x = reach + atk * 0.5 + Math.sin(t * 2 + 1) * 0.08;
			this.armR.sh.rotation.x = reach * 0.9 + atk * 0.6 + Math.sin(t * 2.3) * 0.08;
			this.armL.el.rotation.x = 0.3; this.armR.el.rotation.x = 0.25;
			this._skinStep(dt, speed);
		} else {
			const amp = Math.min(1, speed / 2);
			this.hips.position.y = 0.42 + Math.abs(s) * 0.05 * amp;
			for (const L of this.limbs) {
				const ph = this.phase + (L.sx * L.sz > 0 ? 0 : Math.PI);
				L.sh.rotation.y = Math.sin(ph) * 0.5 * amp;
				L.sh.rotation.z = L.sx * (0.15 + Math.max(0, Math.cos(ph)) * 0.4 * amp);
			}
			this.neck.rotation.y = Math.sin(t * 7 + this.phase) * 0.25;
			if (this.state === 'attack' && this.atkT < 0.35) this.hips.rotation.x = -0.25;
			else this.hips.rotation.x = 0;
			this._skinStep(dt, speed);
		}
	}
}
