// Le personnage joué : déplacements, caméra par-dessus l'épaule, lampe, modèle provisoire animé.
// Le modèle est fait de formes simples : il sera remplacé par un personnage Mixamo.
import * as THREE from 'three';
import { TUNING } from './data.js';
import { leatherTextures, denimTextures } from './textures.js';

const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Player {
	constructor(scene, camera) {
		this.scene = scene;
		this.cam = camera;
		this.x = 0; this.z = 0;
		this.yaw = Math.PI;        // regard de la caméra
		this.pitch = -0.1;
		this.body = Math.PI;       // orientation du corps
		this.speed = 0;
		this.phase = 0;
		this.aim = 0;              // 0 → 1 en visée
		this.aiming = false;
		this.hp = 100;
		this.stun = 0;
		this.anim = null;          // 'reload', 'knife', 'heal', 'hurt'
		this.animT = 0;
		this.lampOn = true;
		this.battery = TUNING.battery;
		this.camDist = 2.2;
		this.shake = 0;
		this.recoil = 0;
		this.noise = 0;            // rayon de bruit actuel
		this._lights();
		this.setHero('vesna');
	}

	// Lumières portées : créées une fois, quel que soit le personnage.
	_lights() {
		const lamp = this.lamp = new THREE.SpotLight(0xffe9c8, 150, 30, 0.42, 0.5, 2.0);
		lamp.castShadow = true;
		lamp.shadow.mapSize.set(1024, 1024);
		lamp.shadow.camera.near = 0.2;
		lamp.shadow.camera.far = 28;
		lamp.shadow.bias = -0.0004;
		lamp.shadow.normalBias = 0.02;
		this.scene.add(lamp);
		this.scene.add(lamp.target);
		// éclair du coup de feu
		this.flash = new THREE.PointLight(0xffb060, 0, 9, 1.6);
		this.scene.add(this.flash);
	}

	// Inspecteurs en civil : blouson de cuir noir, jean, rangers, plaque à la ceinture.
	// Modèle en formes simples, à remplacer par un personnage Mixamo du même gabarit.
	setHero(id) {
		this.heroId = id;
		if (this.root) this.scene.remove(this.root);
		const man = id === 'ruben';
		const K = man
			? { scale: 1.03, sh: 0.235, arm: 1.18, leg: 1.1, skin: 0xb07e62, hair: 0x15110e, shirt: 0x5a5d60, denim: [0.12, 0.15, 0.22], gap: 0.34, hem: -0.24,
				torso: [[0.13, -0.26], [0.16, -0.1], [0.165, 0.02], [0.17, 0.12], [0.2, 0.26], [0.21, 0.36], [0.2, 0.44], [0.14, 0.52], [0.06, 0.56]] }
			: { scale: 0.95, sh: 0.205, arm: 1.0, leg: 1.0, skin: 0xcfa088, hair: 0x3a1608, shirt: 0x2c2e31, denim: [0.07, 0.07, 0.08], gap: 0.2, hem: -0.14,
				torso: [[0.13, -0.16], [0.15, -0.08], [0.135, 0.04], [0.145, 0.16], [0.172, 0.27], [0.168, 0.36], [0.158, 0.44], [0.11, 0.51], [0.05, 0.55]] };
		if (!Player.LEATHER) Player.LEATHER = leatherTextures();
		const L = Player.LEATHER;
		const D = denimTextures(K.denim);
		const mat = (o) => new THREE.MeshStandardMaterial(o);
		const leather = mat({ map: L.map, normalMap: L.normalMap, roughnessMap: L.roughnessMap, color: 0xffffff, roughness: 1, metalness: 0.05 });
		leather.normalScale.set(0.6, 0.6);
		const leatherIn = leather.clone();
		leatherIn.side = THREE.DoubleSide;
		const jeans = mat({ map: D.map, normalMap: D.normalMap, color: 0xffffff, roughness: 0.92 });
		const skin = mat({ color: K.skin, roughness: 0.55 });
		const shirt = mat({ color: K.shirt, roughness: 0.9 });
		const hair = mat({ color: K.hair, roughness: 0.75 });
		const dark = mat({ color: 0x0d0d0e, roughness: 0.6 });
		const chrome = mat({ color: 0xc8ccd0, roughness: 0.2, metalness: 1 });
		const gold = mat({ color: 0xc89a38, roughness: 0.3, metalness: 1 });
		const metal = mat({ color: 0x2a2b2d, roughness: 0.35, metalness: 0.9 });
		const part = (geo, m, parent, x = 0, y = 0, z = 0) => {
			const p = new THREE.Mesh(geo, m);
			p.position.set(x, y, z);
			p.castShadow = true;
			parent.add(p);
			return p;
		};
		const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
		const lathe = (pts, grow, phi0 = 0, phiL = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r + grow, y)), 20, phi0, phiL);

		const root = this.root = new THREE.Group();
		root.scale.setScalar(K.scale);
		const hips = this.hips = joint(root, 0, 0.95, 0);
		// bassin et ceinturon
		part(new THREE.SphereGeometry(0.17, 14, 10), jeans, hips, 0, -0.04, 0).scale.set(1.08, 0.72, 0.78);
		part(new THREE.CylinderGeometry(0.168, 0.168, 0.05, 18, 1, true), dark, hips, 0, 0.03, 0).scale.set(1.08, 1, 0.8);
		part(new THREE.BoxGeometry(0.05, 0.04, 0.012), chrome, hips, 0, 0.03, -0.136);
		const badge = part(new THREE.BoxGeometry(0.05, 0.065, 0.008), gold, hips, -0.1, 0.02, -0.122);   // plaque de police
		badge.rotation.y = 0.45;
		const holster = part(new THREE.BoxGeometry(0.05, 0.16, 0.1), dark, hips, 0.18, -0.04, 0.02);
		holster.rotation.z = -0.15;

		const spine = this.spine = joint(hips, 0, 0.1, 0);
		// buste : maillot dessous, blouson ouvert devant
		const torso = new THREE.Group();
		torso.scale.set(man ? 1.18 : 1.1, 1, 0.74);
		spine.add(torso);
		part(lathe(K.torso.filter(([, y]) => y > -0.12), 0), shirt, torso);
		const jacketPts = K.torso.filter(([, y]) => y >= K.hem - 0.001);
		part(lathe(jacketPts, 0.018, Math.PI + K.gap, Math.PI * 2 - K.gap * 2), leatherIn, torso);
		// fermeture éclair sur les deux bords
		for (const s of [-1, 1]) {
			const r = 0.2;
			const z = part(new THREE.BoxGeometry(0.01, 0.5 - (K.hem + 0.1) * 0.6, 0.012), chrome, torso, s * Math.sin(K.gap) * r, 0.17 + K.hem * 0.3, -Math.cos(K.gap) * r - 0.006);
			z.castShadow = false;
		}
		// col retourné
		part(new THREE.CylinderGeometry(0.1, 0.125, 0.09, 14, 1, true, Math.PI + 0.5, Math.PI * 2 - 1.0), leatherIn, spine, 0, 0.535, 0.005).scale.set(1.05, 1, 0.95);
		for (const s of [-1, 1]) {
			const lap = part(new THREE.BoxGeometry(0.075, 0.17, 0.018), leather, spine, s * 0.075, 0.43, -0.135);
			lap.rotation.set(-0.25, 0, s * 0.42);
		}
		// pectoraux sous le maillot (Ruben) / encolure
		if (man) for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.075, 10, 8), shirt, spine, s * 0.075, 0.36, -0.1).scale.set(1.1, 0.75, 0.55);

		const neck = this.neck = joint(spine, 0, 0.6, 0);
		part(new THREE.CylinderGeometry(man ? 0.062 : 0.05, man ? 0.07 : 0.056, 0.11, 10), skin, neck, 0, -0.02, 0);
		const head = this.head = joint(neck, 0, 0.12, 0);
		part(new THREE.SphereGeometry(0.104, 18, 14), skin, head, 0, 0.01, 0).scale.set(0.9, 1.05, 1.0);
		part(new THREE.SphereGeometry(0.08, 14, 10), skin, head, 0, -0.055, -0.018).scale.set(man ? 1.12 : 0.98, 0.78, 1.0);
		const nose = part(new THREE.BoxGeometry(0.022, 0.045, 0.03), skin, head, 0, -0.012, -0.102);
		nose.rotation.x = 0.25;
		for (const s of [-1, 1]) {
			part(new THREE.SphereGeometry(0.026, 8, 6), skin, head, s * 0.095, -0.005, 0.005).scale.set(0.4, 1, 0.7);
			part(new THREE.SphereGeometry(0.011, 8, 6), dark, head, s * 0.034, 0.012, -0.09);
			const brow = part(new THREE.BoxGeometry(0.038, 0.009, 0.012), hair, head, s * 0.035, 0.032, -0.094);
			brow.rotation.z = s * (man ? -0.08 : 0.12);
		}
		part(new THREE.BoxGeometry(0.038, 0.008, 0.01), mat({ color: man ? 0x7a4a3a : 0x8a3a38, roughness: 0.5 }), head, 0, -0.06, -0.093);
		if (man) {
			// cheveux ras et barbe de trois jours
			const crop = part(new THREE.SphereGeometry(0.109, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, head, 0, 0.02, 0.008);
			crop.scale.set(0.93, 1.0, 1.03);
			crop.rotation.x = -0.3;
			part(new THREE.SphereGeometry(0.083, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mat({ color: 0x1a1410, roughness: 0.9, transparent: true, opacity: 0.55 }), head, 0, -0.052, -0.02).scale.set(1.14, 0.8, 1.02);
		} else {
			// cheveux tirés en queue de cheval
			const cap = part(new THREE.SphereGeometry(0.112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, head, 0, 0.014, 0.01);
			cap.scale.set(0.96, 1.02, 1.04);
			cap.rotation.x = -0.55;
			// mèche sur le côté
			const lock = part(new THREE.CapsuleGeometry(0.016, 0.07, 3, 6), hair, head, -0.075, 0.0, -0.06);
			lock.rotation.set(0.2, 0, 0.25);
			part(new THREE.SphereGeometry(0.09, 12, 10), hair, head, 0, -0.01, 0.035).scale.set(1, 1.05, 0.9);
			part(new THREE.TorusGeometry(0.022, 0.008, 6, 10), dark, head, 0, -0.02, 0.105);
			const tail = part(new THREE.CapsuleGeometry(0.03, 0.16, 4, 8), hair, head, 0, -0.11, 0.125);
			tail.rotation.x = 0.35;
			this.tail = tail;
		}
		// bras : épaules larges, manches de cuir
		const arm = (s) => {
			const sh = joint(spine, s * K.sh, 0.45, 0);
			part(new THREE.SphereGeometry(0.083 * K.arm, 10, 8), leather, sh, 0, -0.01, 0).scale.set(1.05, 0.95, 1);
			part(new THREE.CapsuleGeometry(0.058 * K.arm, 0.22, 4, 10), leather, sh, 0, -0.165, 0);
			part(new THREE.SphereGeometry(0.06 * K.arm, 10, 8), leather, sh, 0, -0.15, -0.022).scale.set(0.95, 1.5, 0.9);   // biceps
			const el = joint(sh, 0, -0.32, 0);
			part(new THREE.CapsuleGeometry(0.05 * K.arm, 0.2, 4, 10), leather, el, 0, -0.12, 0);
			part(new THREE.CylinderGeometry(0.054 * K.arm, 0.054 * K.arm, 0.03, 10), dark, el, 0, -0.235, 0);
			const hand = joint(el, 0, -0.28, 0);
			part(new THREE.BoxGeometry(0.075, 0.09, 0.038), skin, hand, 0, -0.01, 0);
			const thumb = part(new THREE.CapsuleGeometry(0.014, 0.04, 3, 6), skin, hand, -s * 0.04, 0.0, -0.02);
			thumb.rotation.z = s * 0.5;
			part(new THREE.CylinderGeometry(0.044 * K.arm, 0.04, 0.06, 8), skin, hand, 0, 0.045, 0).scale.set(1, 1, 0.6);   // poignet
			return { sh, el, hand };
		};
		this.armL = arm(-1);
		this.armR = arm(1);
		// pistolet de service dans la main droite
		const gun = this.gun = new THREE.Group();
		part(new THREE.BoxGeometry(0.032, 0.045, 0.19), metal, gun, 0, 0.02, -0.07);
		part(new THREE.BoxGeometry(0.03, 0.035, 0.17), dark, gun, 0, -0.006, -0.06);
		part(new THREE.BoxGeometry(0.03, 0.1, 0.045), dark, gun, 0, -0.035, 0.0).rotation.x = 0.25;
		this.muzzle = joint(gun, 0, 0.022, -0.17);
		this.armR.hand.add(gun);
		gun.position.set(0, -0.03, -0.02);
		gun.rotation.x = -Math.PI / 2;
		// jambes : jean et rangers
		const leg = (s) => {
			const th = joint(hips, s * 0.1, -0.06, 0);
			part(new THREE.CapsuleGeometry(0.078 * K.leg, 0.3, 4, 10), jeans, th, 0, -0.22, 0);
			const kn = joint(th, 0, -0.44, 0);
			part(new THREE.CapsuleGeometry(0.062 * K.leg, 0.26, 4, 10), jeans, kn, 0, -0.17, 0);
			part(new THREE.CylinderGeometry(0.068, 0.064, 0.16, 10), leather, kn, 0, -0.34, 0);
			part(new THREE.BoxGeometry(0.105, 0.11, 0.24), leather, kn, 0, -0.43, -0.045);
			part(new THREE.BoxGeometry(0.115, 0.03, 0.265), dark, kn, 0, -0.48, -0.05);
			return { th, kn };
		};
		this.legL = leg(-1);
		this.legR = leg(1);
		// lampe fixée à la bretelle, sur l'épaule gauche
		const strap = part(new THREE.BoxGeometry(0.035, 0.3, 0.012), dark, spine, -0.12, 0.38, -0.15);
		strap.rotation.z = -0.3;
		const lampBox = part(new THREE.BoxGeometry(0.07, 0.07, 0.1), metal, spine, -0.15, 0.47, -0.14);
		this.lampLens = part(new THREE.CircleGeometry(0.028, 12), new THREE.MeshBasicMaterial({ color: 0xfff2d8 }), lampBox, 0, 0, -0.051);
		this.lampLens.rotation.y = Math.PI;
		root.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
		this.scene.add(root);
		this._pose(0, false);
		root.position.set(this.x, 0, this.z);
	}

	place(x, z, yaw) {
		this.x = x; this.z = z;
		this.yaw = yaw; this.body = yaw;
	}

	// Direction de la visée (celle de la caméra).
	aimDir() {
		return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
	}

	update(dt, input, world, audio) {
		// --- regard ---
		this.yaw -= input.mx * 0.0022 * (this.aiming ? 0.6 : 1);
		this.pitch = Math.max(-1.1, Math.min(0.9, this.pitch - input.my * 0.0022 * (this.aiming ? 0.6 : 1)));
		input.mx = input.my = 0;
		const busy = this.stun > 0 || this.anim === 'heal';
		this.aiming = input.aim && !busy && this.anim !== 'knife';
		this.aim = lerp(this.aim, this.aiming ? 1 : 0, Math.min(1, dt * 9));
		// --- déplacement relatif à la caméra ---
		let fx = (input.f ? 1 : 0) - (input.b ? 1 : 0), sx = (input.r ? 1 : 0) - (input.l ? 1 : 0);
		if (busy) fx = sx = 0;
		const len = Math.hypot(fx, sx);
		const running = input.run && !this.aiming && len > 0 && fx >= 0;
		const target = len === 0 ? 0 : this.aiming ? TUNING.aimWalk : running ? TUNING.run : TUNING.walk;
		this.speed = lerp(this.speed, target, Math.min(1, dt * (target > this.speed ? 6 : 10)));
		if (len > 0) {
			const ang = this.yaw + Math.atan2(-sx, fx);
			this.moveAng = ang;
		}
		if (this.speed > 0.05 && this.moveAng !== undefined) {
			const nx = this.x - Math.sin(this.moveAng) * this.speed * dt, nz = this.z - Math.cos(this.moveAng) * this.speed * dt;
			const p = world.collide(nx, nz, 0.3);
			this.x = p.x; this.z = p.z;
		}
		// le corps se tourne vers la marche, ou vers la visée
		const want = this.aiming || this.anim === 'knife' ? this.yaw : (len > 0 ? this.moveAng : this.body);
		this.body += angDiff(this.body, want) * Math.min(1, dt * (this.aiming ? 14 : 8));
		// --- bruit et pas ---
		this.noise = this.speed < 0.1 ? 0 : running ? TUNING.noiseRun : this.aiming ? 1.5 : TUNING.noiseWalk;
		// marcher dans une flaque s'entend plus loin
		if (this.noise && world.surfaceAt && world.surfaceAt(this.x, this.z) === 'splash') this.noise *= 1.5;
		const stride = running ? 1.55 : 1.15;
		const before = this.phase;
		this.phase += this.speed * dt / stride * Math.PI * 2;
		if (this.speed > 0.2 && Math.floor(before / Math.PI) !== Math.floor(this.phase / Math.PI)) {
			const indoor = world.isIndoor(this.x, this.z);
			const surf = world.surfaceAt ? world.surfaceAt(this.x, this.z) : (indoor ? 'in' : 'out');
			const name = { in: 'step_in', gravel: 'step_out', wet: 'step_wet', splash: 'step_wet', metal: 'step_metal' }[surf] || 'step_out';
			const at = { x: this.x, y: 0.1, z: this.z }, vol = running ? 0.75 : 0.35;
			audio.play(name, at, { vol: surf === 'metal' ? vol * 0.8 : vol, ref: 2, rev: indoor ? 0.6 : 0.3, occlude: false });
			// dans une flaque : l'éclaboussure s'ajoute au pas (et s'entend plus loin, voir noise)
			if (surf === 'splash') audio.play('step_splash', at, { vol: vol * 1.1, ref: 2.5, rev: 0.3, occlude: false });
		}
		// --- lampe ---
		if (this.lampOn) this.battery = Math.max(0, this.battery - dt);
		const low = this.battery < TUNING.battery * 0.25;
		let lampF = this.lampOn && this.battery > 0 ? 1 : 0;
		if (lampF && low && Math.sin(performance.now() / 70) * Math.sin(performance.now() / 233) > 0.6) lampF = 0.15;
		if (this.battery <= 0) lampF = 0;
		this.lamp.intensity = 150 * lampF * (low ? 0.6 : 1);
		this.lampLens.material.color.setScalar(lampF ? 1 : 0.05);
		this.stun = Math.max(0, this.stun - dt);
		this.shake = Math.max(0, this.shake - dt * 3);
		this.recoil = Math.max(0, this.recoil - dt * 5);
		if (this.anim) {
			this.animT += dt;
			const len2 = { reload: 1.7, knife: 0.55, heal: 1.3, hurt: 0.5 }[this.anim];
			if (this.animT >= len2) { this.anim = null; this.animT = 0; }
		}
		this._pose(dt, running);
		this._camera(dt, world);
		// la lampe suit le regard
		const d = this.aimDir();
		const lp = new THREE.Vector3();
		this.lampLens.getWorldPosition(lp);
		this.lamp.position.copy(lp);
		this.lamp.target.position.set(lp.x + d.x * 10, lp.y + d.y * 10, lp.z + d.z * 10);
		this.flash.intensity = Math.max(0, this.flash.intensity - dt * 600);
	}

	_pose(dt, running) {
		const r = this.root;
		r.position.set(this.x, 0, this.z);
		r.rotation.y = this.body;
		const amp = Math.min(1, this.speed / 2.3) * (running ? 1.25 : 0.8);
		const s = Math.sin(this.phase), c = Math.cos(this.phase);
		this.hips.position.y = 0.95 + Math.abs(c) * 0.04 * amp - this.aim * 0.03;
		this.spine.rotation.x = (running ? 0.18 : 0.05) * amp + this.aim * 0.05;
		this.legL.th.rotation.x = s * 0.55 * amp;
		this.legR.th.rotation.x = -s * 0.55 * amp;
		this.legL.kn.rotation.x = Math.max(0, -c) * 0.9 * amp + 0.05;
		this.legR.kn.rotation.x = Math.max(0, c) * 0.9 * amp + 0.05;
		// bras : balancement, ou visée à deux mains
		const p = this.pitch;
		const a = this.aim;
		const swingL = -s * 0.45 * amp, swingR = s * 0.45 * amp;
		const aimX = Math.PI / 2 + p * 0.9;   // bras tendu vers l'avant, suit la visée
		const reload = this.anim === 'reload' ? Math.sin(Math.min(1, this.animT / 1.7) * Math.PI) : 0;
		const knife = this.anim === 'knife' ? Math.sin(Math.min(1, this.animT / 0.55) * Math.PI) : 0;
		const heal = this.anim === 'heal' ? Math.sin(Math.min(1, this.animT / 1.3) * Math.PI) : 0;
		this.armR.sh.rotation.set(lerp(swingR, aimX, a) + knife * 1.4 + reload * 0.7 + heal * 0.9, lerp(0, 0.25, a) - knife * 0.9, lerp(0.08, 0, a));
		this.armR.el.rotation.x = lerp(0.25, 0, a) + reload * 0.9 + heal * 1.2 + knife * 0.4;
		this.armL.sh.rotation.set(lerp(swingL, aimX - 0.05, a) + reload * 1.0 + heal * 0.7, lerp(0, -0.55, a), lerp(-0.08, 0, a));
		this.armL.el.rotation.x = lerp(0.25, 0.35, a) + reload * 0.8 + heal * 0.6;
		this.neck.rotation.x = -p * 0.4;
		this.gun.visible = this.anim !== 'knife';
		if (this.anim === 'hurt') this.spine.rotation.x -= Math.sin(this.animT / 0.5 * Math.PI) * 0.3;
	}

	_camera(dt, world) {
		const a = this.aim;
		const head = new THREE.Vector3(this.x, 1.55 - a * 0.05, this.z);
		const fwd = this.aimDir();
		const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
		const side = lerp(0.55, 0.42, a), back = lerp(2.25, 1.15, a), up = lerp(0.12, 0.05, a);
		const want = head.clone().addScaledVector(right, side).addScaledVector(fwd, -back);
		want.y += up;
		// la caméra se rapproche si un mur s'interpose
		let tmax = 1;
		const n = 24;
		for (let i = 1; i <= n; i++) {
			const t = i / n;
			const p = head.clone().lerp(want, t);
			const c = Math.floor(p.x), r = Math.floor(p.z);
			const h = world.heights[r * world.W + c];
			const ceil = world.floorOf(c, r) === 'in' && p.y > 2.95;
			if ((h > 0 && p.y < h + 0.1) || ceil || c < 0 || r < 0) { tmax = Math.max(0.15, (i - 1.5) / n); break; }
		}
		this.camDist = Math.min(lerp(this.camDist, tmax, Math.min(1, dt * 12)), tmax);
		const pos = head.clone().lerp(want, this.camDist);
		const sh = this.shake * this.shake;
		pos.x += (Math.random() - 0.5) * sh * 0.15;
		pos.y += (Math.random() - 0.5) * sh * 0.15;
		this.cam.position.copy(pos);
		this.cam.rotation.order = 'YXZ';
		this.cam.rotation.set(this.pitch + this.recoil * 0.06, this.yaw, 0);
		this.cam.fov = lerp(62, 48, a);
		this.cam.updateProjectionMatrix();
	}

	muzzleWorld() {
		const v = new THREE.Vector3();
		this.muzzle.getWorldPosition(v);
		return v;
	}
}
