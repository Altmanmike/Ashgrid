// ASHGRID — prototype de sensations.
// Boucle de jeu, rendu, commandes, combats, inventaire, interactions, sauvegarde.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Audio } from './audio.js';
import { World } from './world.js';
import { CARTE, nx, nz, oldKey } from './carte.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Lineman } from './lineman.js';
import { buildIcons } from './icones.js';
import { loadMonsters } from './modeles.js';
import { Fx } from './fx.js';
import { ITEMS, TUNING, START_INV, START_MAG, SLOTS, HEROES, RECIPES, NEAR_MISS, STORES, START_COFFRE, hero } from './data.js';

const $ = (id) => document.getElementById(id);
const URLP = new URLSearchParams(location.search);
const AUTO = URLP.has('auto');            // démarrage direct (tests, photos)
const SAVE_KEY = 'ashgrid_save_v4';   // v4 : carte agrandie, les anciennes positions ne valent plus

// Image finale : grain, vignette, léger décalage des couleurs, voile rouge des blessures.
const FinalShader = {
	uniforms: { tDiffuse: { value: null }, time: { value: 0 }, hurt: { value: 0 }, health: { value: 1 }, fade: { value: 0 } },
	vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
	fragmentShader: `uniform sampler2D tDiffuse; uniform float time, hurt, health, fade; varying vec2 vUv;
		float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time * 7.13) * 43758.5453); }
		void main(){
			vec2 d = vUv - 0.5;
			float r2 = dot(d, d);
			float ca = 0.0016 + r2 * 0.006 + hurt * 0.006;
			vec3 c;
			c.r = texture2D(tDiffuse, vUv + d * ca * 2.0).r;
			c.g = texture2D(tDiffuse, vUv).g;
			c.b = texture2D(tDiffuse, vUv - d * ca * 2.0).b;
			float low = 1.0 - smoothstep(0.15, 0.5, health);
			float grey = dot(c, vec3(0.299, 0.587, 0.114));
			c = mix(c, vec3(grey), low * 0.6);
			float vig = smoothstep(0.85, 0.2, r2 * 2.4);
			c *= mix(0.35, 1.0, vig);
			c = mix(c, c * vec3(1.4, 0.25, 0.2) + vec3(0.05, 0.0, 0.0), clamp(hurt + low * (0.25 + 0.25 * sin(time * 5.0)) * (1.0 - vig), 0.0, 0.85));
			c += (h(vUv * 800.0) - 0.5) * 0.045;
			c *= 1.0 - fade;
			gl_FragColor = vec4(c, 1.0);
		}`,
};

class Game {
	constructor() {
		this.state = 'title';          // title, play, inv, note, pause, dead, end
		this.input = { f: 0, b: 0, l: 0, r: 0, run: 0, aim: 0, mx: 0, my: 0 };
		this.stats = { time: 0, shots: 0, hits: 0, kills: 0, saves: 0 };
		this.flags = {};
		this.inv = new Array(SLOTS).fill(null);
		this.mag = START_MAG;
		this.focus = 0;
		this.fireCd = 0;
		this.heartT = 0;
		this.hurtFx = 0;
		this.stingerT = 0;
		this.ambT = 8;
		this.msgT = 0;
		this.objT = 0;
		this.sel = 0;
		this.read = new Set();
		// rangements : malle de la pièce sûre (8 cases), coffre de la banalisée (24 cases)
		this.stores = { malle: [], coffre: START_COFFRE.map((q) => ({ ...q })) };
		this.chest = this.stores.malle;     // rangement ouvert
		this.storeId = 'malle';
		this.combining = -1;      // case choisie pour une combinaison
		this.side = 'inv';        // côté sélectionné quand la malle est ouverte
		this.csel = 0;
		this.heroId = sessionStorage.getItem('ashgrid_hero') || 'vesna';
		this._renderer();
		this.audio = new Audio();
		this.world = new World(this.scene, this.audio);
		loadMonsters();   // les ennemis prennent leur modèle dès qu'il est arrivé
		if (URLP.has('eclair')) this.world.forceFlash = +URLP.get('eclair');   // test : éclair figé
		if (URLP.has('jour')) this.scene.add(new THREE.AmbientLight(0xffffff, +URLP.get('jour') || 2));   // test : tout éclairé, pour juger le décor
	}

	_renderer() {
		const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
		r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
		r.setSize(innerWidth, innerHeight);
		r.shadowMap.enabled = true;
		r.shadowMap.type = THREE.PCFShadowMap;
		r.toneMapping = THREE.ACESFilmicToneMapping;
		r.toneMappingExposure = 1.15;
		document.body.prepend(r.domElement);
		this.scene = new THREE.Scene();
		this.scene.fog = new THREE.FogExp2(0x0b0a0d, 0.042);
		this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 500);
		this.camera.rotation.order = 'YXZ';
		// lune froide et ciel nocturne
		const hemi = new THREE.HemisphereLight(0x27375a, 0x0b0907, 0.55);
		this.scene.add(hemi);
		const moon = this.moon = new THREE.DirectionalLight(0x8ea6d8, 0.55);
		moon.position.set(4, 40, -20);
		const MW = CARTE[0].length, MH = CARTE.length;
		moon.target.position.set(MW / 2, 0, MH / 2);
		moon.position.set(MW / 2 - 38, 40, MH / 2 - 40);   // même direction qu'avant l'agrandissement
		moon.castShadow = true;
		moon.shadow.mapSize.set(2048, 2048);
		const sc = moon.shadow.camera;
		const half = Math.max(MW, MH) / 2 + 8;
		sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 160;
		moon.shadow.bias = -0.0005;
		moon.shadow.normalBias = 0.03;
		this.scene.add(moon, moon.target);
		this.composer = new EffectComposer(r);
		this.composer.addPass(new RenderPass(this.scene, this.camera));
		this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.5, 0.85);
		this.composer.addPass(this.bloom);
		this.final = new ShaderPass(FinalShader);
		this.composer.addPass(this.final);
		this.composer.addPass(new OutputPass());
		addEventListener('resize', () => {
			r.setSize(innerWidth, innerHeight);
			this.composer.setSize(innerWidth, innerHeight);
			this.camera.aspect = innerWidth / innerHeight;
			this.camera.updateProjectionMatrix();
		});
	}

	init() {
		this.world.audio.los = (x1, z1, x2, z2) => this.world.los(x1, z1, x2, z2, 1.7);
		this.world.build();
		try { this.icons = buildIcons(this.world); } catch (e) { console.warn('icônes indisponibles', e); this.icons = {}; }
		// icônes dessinées (Gemini), découpées par outils/decouper_planches.py : elles remplacent le rendu 3D
		fetch('assets/icones/liste.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then((ids) => {
			for (const id of ids) this.icons[id] = `assets/icones/${id}.png`;
			if (ids.length && this.state === 'inv') this.renderInv();
			this.drawnIcons = new Set(ids);
		}).catch(() => {});
		this.player = new Player(this.scene, this.camera);
		this.player.place(this.world.start.x, this.world.start.z, 0);
		if (URLP.get('heros')) this.heroId = URLP.get('heros');
		this.setHero(this.heroId);
		this.fx = new Fx(this.scene);
		this.fx.world = this.world;
		this.world.fx = this.fx;
		this.enemies = this.world.enemySpawns.map((s) => new Enemy(this, { ...s, dormant: oldKey(...s.id.split(',').map(Number)) === '2,7' }));
		if (this.world.bossSpawn) { this.boss = new Lineman(this, this.world.bossSpawn); this.enemies.push(this.boss); }
		for (const it of START_INV) this.addItem(it.type, it.n);
		this._inputs();
		this._ui();
		$('loading').style.display = 'none';
		this.last = performance.now();
		requestAnimationFrame((t) => this.loop(t));
		const boot = sessionStorage.getItem('ashgrid_boot');
		sessionStorage.removeItem('ashgrid_boot');
		if (AUTO) {
			if (URLP.has('x')) this.player.place(+URLP.get('x'), +URLP.get('z'), +(URLP.get('yaw') || 0));
			if (URLP.has('pitch')) this.player.pitch = +URLP.get('pitch');
			if (URLP.get('lampe') === '0') this.player.lampOn = false;
			this.input.aim = URLP.has('aim') ? 1 : 0;
			// « tir=N » : N coups de feu pour tester les effets
			if (URLP.has('decor')) setTimeout(() => (console.log('LUMIERES', (() => { let n = 0, sh = 0; this.scene.traverse((o) => { if (o.isLight && !o.isAmbientLight && !o.isHemisphereLight) { n++; if (o.castShadow) sh++; } }); return n + ' dont ' + sh + ' à ombres'; })(), 'lampes de rue', JSON.stringify((this.world.decorLamps || []).filter((l) => l.outdoor).map((l) => [+l.x.toFixed(1), +l.z.toFixed(1), +l.y.toFixed(1), Math.round(l.base)])), 'réserve', (this.world.lampPool || []).filter((q) => q.lamp).length), console.log('FACADES', this.world.facadeModules, this.world.facadePieces, 'appels façades', this.world.facadeDraws, 'tris', this.world.facadeTris, this.world.facadeCost, 'fond', this.world.skylineBlocks, 'grandes façades', this.world.facadeUsines, JSON.stringify(this.world.facadeUsinesAt))), 7000);
			if (URLP.has('decor')) setTimeout(() => { const W = this.world, n = {}; for (let r = 0; r < W.H; r++) for (let c = 0; c < W.W; c++) if (!W.blocked(c, r)) { const k = W.surfaceAt(c + 0.5, r + 0.5); n[k] = (n[k] || 0) + 1; } console.log('SONS', Object.entries(this.audio.buffers || {}).filter(([k]) => /step|crackle|hum/.test(k)).map(([k, v]) => k + ':' + v.length).join(' '), 'SURFACES', JSON.stringify(n), 'flaques', (W.puddles || []).length); }, 6500);
			if (URLP.has('decor')) setTimeout(() => console.log('RELAIS', JSON.stringify((this.world.relays || []).map((q) => [q.x, q.z, +q.fx.toFixed(2), +q.fz.toFixed(2)]))), 6000);
			if (URLP.has('decor')) setTimeout(() => console.log('AFFICHES', JSON.stringify(this.world.posterPlan.map((d) => [d.f, d.c, d.r, d.wall.join(',')]))), 6000);
			if (URLP.has('decor')) setTimeout(() => console.log('DECOR', this.world.decorPlan.length, this.world.decorCount, JSON.stringify(this.world.decorPlan.reduce((a, d) => { a[d.id] = (a[d.id] || 0) + 1; return a; }, {})), JSON.stringify(this.world.decorPlan.filter((d) => ['car', 'car2', 'busstop', 'dumpster', 'hbed', 'dinerbooth', 'vending', 'booth'].includes(d.id)).map((d) => [d.id, d.c, d.r]))), 6000);
			for (let k = 0; k < +(URLP.get('tir') || 0); k++) setTimeout(() => { this.mag = Math.max(this.mag, 1); this.player.anim = null; this.fireCd = 0; this.trigger(); }, 1500 + k * 320);
			// « sang=N » : N gerbes de sang à 2 m devant le joueur, projetées vers l'avant
			for (let k = 0; k < +(URLP.get('sang') || 0); k++) setTimeout(() => {
				const P = this.player, f = new THREE.Vector3(-Math.sin(P.yaw), 0.1, -Math.cos(P.yaw));
				this.fx.blood(new THREE.Vector3(P.x - Math.sin(P.yaw) * 2, 1.3, P.z - Math.cos(P.yaw) * 2), f, 1.4);
			}, 1200 + k * 250);
			// réglages de test : cacher un élément, poser un monstre devant, ouvrir un écran
			for (const k of (URLP.get('cacher') || '').split(',').filter(Boolean)) if (this.world[k]) this.world[k].visible = false;
			// boss de test : « boss=charge|melee|chase », « relais=2 » relais déjà coupés, « t=0.6 » temps dans l'attaque
			const bossT = URLP.get('boss');
			if (bossT && this.boss) {
				const B = this.boss;
				this.flags.bossSeen = true;
				B.dormant = false; B.rising = 0; B._lie(0); B.shieldMesh.visible = true;
				for (let k = 0; k < +(URLP.get('relais') || 0); k++) this.cutRelay(this.world.relays[k]);
				B.convulse = 0; B.state = bossT; B.atkT = +(URLP.get('t') || 0.6);
				if (URLP.has('figer')) B.update = (dt) => { if (B.skin === undefined) B._skin(); B._effects(dt); B._pose(dt, 0); };
			}
			const voir = URLP.get('voir');
			if (voir) {
				const e = this.enemies.find((q) => q.type === voir && !q.dormant);
				const P = this.player, d = +(URLP.get('dist') || 3);
				if (e) { e.x = P.x - Math.sin(P.yaw) * d; e.z = P.z - Math.cos(P.yaw) * d; e.yaw = P.yaw + Math.PI; e.state = URLP.get('etat') || 'idle'; e.target = { x: P.x, z: P.z }; e.group.position.set(e.x, 0, e.z); }
			}
			if (URLP.has('vider')) this.inv = new Array(SLOTS).fill(null);
			for (const t of (URLP.get('objets') || '').split(',').filter(Boolean)) this.addItem(t, 1);
			const ecran = URLP.get('ecran');
			if (ecran === 'hero') { this.pickHero(); return; }
			this.start(false);
			if (URLP.has('fin') && this.boss) { this.boss.dormant = false; this.boss._die(); this.pullBreaker(); }
			if (ecran === 'inv' || ecran === 'malle' || ecran === 'coffre') this.openInv(ecran === 'inv' ? false : ecran);
			else if (ecran === 'map') this.openMap();
			else if (ecran === 'note') { const n = this.world.items.find((q) => q.note); if (n) this.openNote(n); else this.show('note'); }
			else if (ecran) this.show(ecran);
			// combinaisons de test : « 0-1,0-2 » combine les cases 0 et 1, puis 0 et 2
			for (const pr of (URLP.get('combiner') || '').split(',').filter(Boolean)) { const [i, j] = pr.split('-').map(Number); this.combine(i, j); }
			// test : tout le HUD affiché d'un coup (mire, munitions, lampe faible, invite, objectif, sang, barre du boss)
			if (URLP.has('hud')) setTimeout(() => {
				this.player.hp = +URLP.get('hud') || 30; this.hurtFx = 0; this.objective('Rejoindre le portail de la sous-station Corvane, au bout de la ruelle.');
				const kind = URLP.get('invite') || 'save';
				window.__ondraw = (g) => {
					g.ammoT = 9; $('cross').style.opacity = 1; $('lampw').style.opacity = 0.8; $('boss').style.opacity = 1;
					if (!g._hudBuilt) { g._hudBuilt = true; g._hintTxt = ''; const ico = { save: 'terminal', chest: 'malle', trunk: 'coffre' }[kind]; $('hint').innerHTML = `<span class="key">E</span>${ico ? `<img src="assets/interface/hud/${ico}.png" alt="">` : ''}<span>${g.hintFor({ kind })?.slice(3) || 'Ouvrir'}</span>`; }
					$('hint').style.opacity = 1;
				};
			}, 800);
			if (URLP.has('combiner')) document.body.dataset.inv = this.inv.map((q) => (q ? q.type : '-')).join(' ');
		} else if (boot === 'load' && this.applySave()) { this.start(true); this.say('Partie chargée. Cliquez pour reprendre la main.', 5); }
		else if (boot === 'new') { this.start(false); this.say('Cliquez pour prendre la main.', 4); }
		else { this.show('title'); $('fade').style.opacity = 0.3; }
	}

	// --- écrans -------------------------------------------------------------------

	show(id) {
		for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id);
		if (id !== null && id !== 'none') this.state = { title: 'title', keys: this.state, pause: 'pause', inv: 'inv', note: 'note', map: 'map', dead: 'dead', end: 'end', hero: 'hero' }[id] ?? this.state;
		if (id === 'title' || id === 'hero' || id === 'end') $('blood').style.opacity = 0;
	}

	setHero(id) {
		this.heroId = HEROES[id] ? id : 'vesna';
		sessionStorage.setItem('ashgrid_hero', this.heroId);
		this.player.setHero(this.heroId);
		const h = HEROES[this.heroId];
		$('heroName').textContent = `${h.title} ${h.name}`;
		$('heroDesc').textContent = h.desc;
		$('heroPortrait').src = `assets/interface/portrait_${this.heroId}.png`;
		for (const b of document.querySelectorAll('[data-hero]')) b.classList.toggle('sel', b.dataset.hero === this.heroId);
		$('deadT').textContent = this.heroId === 'vesna' ? 'VOUS ÊTES MORTE' : 'VOUS ÊTES MORT';
	}

	// Écran de choix : la caméra cadre le personnage, de face.
	pickHero() {
		this.show('hero');
		$('fade').style.opacity = 0;
		if (!this.presenter) {
			this.presenter = new THREE.PointLight(0xffd8b0, 14, 8, 1.6);
			this.presenterRim = new THREE.PointLight(0x40c8ff, 10, 6, 1.6);
			this.scene.add(this.presenter, this.presenterRim);
		}
		this.presenter.visible = this.presenterRim.visible = true;
	}

	start(loaded) {
		try { this.audio.init(); } catch (e) { console.warn('son indisponible', e); }
		this.show('none');
		this.state = 'play';
		$('fade').style.opacity = 0;
		if (this.presenter) this.presenter.visible = this.presenterRim.visible = false;
		this.player.root.rotation.set(0, 0, 0);
		if (!AUTO) this.lock();
		if (!loaded) {
			this.objective('Rejoindre le portail de la sous-station Corvane, au bout de la ruelle, à l\'est de la grand-rue.');
			this.say('Saltmarrow. La banalisée est morte, la nuit est tombée. Et la ville bourdonne.', 6);
		} else this.say('Partie chargée.', 3);
	}

	lock() {
		const c = this.renderer.domElement;
		if (document.pointerLockElement !== c) c.requestPointerLock?.()?.catch?.(() => {});
	}

	unlock() {
		if (!document.pointerLockElement) return;
		this.unlocking = true;
		document.exitPointerLock();
	}

	// Le navigateur ne laisse démarrer le son qu'après un geste du joueur.
	wakeAudio() {
		const c = this.audio.ctx;
		if (c && c.state === 'suspended') c.resume();
	}

	say(text, sec = 4) {
		$('msg').textContent = text;
		$('msg').style.opacity = 1;
		this.msgT = sec;
	}

	objective(text) {
		this.flags.objective = text;
		$('obj').querySelector('span').textContent = text;
		$('obj').style.opacity = 1;
		this.objT = 9;
	}

	_ui() {
		const back = () => this.show(this.state === 'pause' ? 'pause' : 'title');
		$('bNew').onclick = () => this.pickHero();
		for (const b of document.querySelectorAll('[data-hero]')) {
			b.onclick = () => this.setHero(b.dataset.hero);
			b.onmouseenter = () => this.setHero(b.dataset.hero);
		}
		$('bGo').onclick = () => this.start(false);
		$('bHeroBack').onclick = () => { this.show('title'); $('fade').style.opacity = 0.3; };
		$('bComb').onclick = () => this.startCombine();
		$('bStore').onclick = () => this.transfer();
		$('bLoad').onclick = () => { if (this.applySave()) this.start(true); };
		$('bLoad').textContent = localStorage.getItem('ashgrid_save_v1') && !localStorage.getItem(SAVE_KEY) ? 'Continuer (ancienne sauvegarde ignorée)' : 'Continuer';
		$('bLoad').disabled = !localStorage.getItem(SAVE_KEY);
		$('bKeys').onclick = () => this.show('keys');
		for (const b of document.querySelectorAll('[data-back]')) b.onclick = back;
		$('bResume').onclick = () => this.resume();
		$('bPKeys').onclick = () => this.show('keys');
		$('bPLoad').onclick = () => this.reboot('load');
		$('bQuit').onclick = () => { sessionStorage.removeItem('ashgrid_boot'); location.reload(); };
		$('bDLoad').onclick = () => this.reboot(localStorage.getItem(SAVE_KEY) ? 'load' : 'new');
		$('bDNew').onclick = () => this.reboot('new');
		$('bEnd').onclick = () => location.reload();
		$('bUse').onclick = () => this.useSel();
		$('bDrop').onclick = () => this.dropSel();
		$('bClose').onclick = () => this.closeInv();
		$('note').onclick = () => this.closeNote();
		$('map').onclick = () => this.closeNote();
	}

	reboot(mode) {
		sessionStorage.setItem('ashgrid_boot', mode);
		location.reload();
	}

	pause() {
		if (this.state !== 'play') return;
		this.show('pause');
	}

	resume() {
		this.show('none');
		this.state = 'play';
		this.lock();
	}

	// --- commandes ----------------------------------------------------------------

	_inputs() {
		const I = this.input;
		const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
		addEventListener('keydown', (e) => {
			if (e.code === 'Tab') e.preventDefault();
			this.wakeAudio();
			if (map[e.code]) I[map[e.code]] = 1;
			if (e.repeat) return;
			if (this.state === 'play') {
				if (e.code === 'KeyE') this.interact();
				if (e.code === 'KeyR') this.reload();
				if (e.code === 'KeyF') this.toggleLamp();
				if (e.code === 'Tab' || e.code === 'KeyI') this.openInv();
				if (e.code === 'KeyM') this.openMap();
			} else if (this.state === 'map') {
				if (e.code === 'KeyM' || e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Space') this.closeNote();
			} else if (this.state === 'inv') {
				if (e.code === 'Tab' || e.code === 'KeyI' || e.code === 'Escape') this.closeInv();
				if (e.code === 'ArrowRight') this.select(this.sel + 1);
				if (e.code === 'ArrowLeft') this.select(this.sel - 1);
				if (e.code === 'ArrowDown') this.select(this.sel + 4);
				if (e.code === 'ArrowUp') this.select(this.sel - 4);
				if (e.code === 'Enter' || e.code === 'KeyE') this.useSel();
				if (e.code === 'KeyC') this.startCombine();
				if (e.code === 'KeyX' && this.chestMode) this.transfer();
			} else if (this.state === 'note') {
				if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') this.closeNote();
			} else if (this.state === 'pause') {
				if (e.code === 'Escape') this.resume();
			} else if (this.state === 'hero') {
				if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') this.setHero(this.heroId === 'vesna' ? 'ruben' : 'vesna');
				if (e.code === 'Enter' || e.code === 'Space') this.start(false);
			}
		});
		addEventListener('keyup', (e) => { if (map[e.code]) I[map[e.code]] = 0; });
		addEventListener('mousemove', (e) => {
			if (this.state !== 'play' || document.pointerLockElement !== this.renderer.domElement) return;
			I.mx += e.movementX; I.my += e.movementY;
		});
		addEventListener('mousedown', (e) => {
			this.wakeAudio();
			if (this.state !== 'play') return;
			if (document.pointerLockElement !== this.renderer.domElement) { if (!AUTO) this.lock(); return; }
			if (e.button === 2) I.aim = 1;
			if (e.button === 0) this.trigger();
		});
		addEventListener('mouseup', (e) => { if (e.button === 2) I.aim = 0; });
		addEventListener('contextmenu', (e) => e.preventDefault());
		document.addEventListener('pointerlockchange', () => {
			if (!document.pointerLockElement && this.state === 'play' && !this.unlocking && !AUTO) this.pause();
			this.unlocking = false;
		});
		addEventListener('blur', () => { for (const k of ['f', 'b', 'l', 'r', 'run', 'aim']) I[k] = 0; });
	}

	// --- inventaire ---------------------------------------------------------------

	count(type) { return this.inv.reduce((n, s) => n + (s && s.type === type ? s.n : 0), 0); }

	addItem(type, n) {
		const max = ITEMS[type].stack;
		for (const s of this.inv) if (s && s.type === type && s.n < max) { const k = Math.min(n, max - s.n); s.n += k; n -= k; }
		for (let i = 0; i < this.inv.length && n > 0; i++) if (!this.inv[i]) { const k = Math.min(n, max); this.inv[i] = { type, n: k }; n -= k; }
		return n;   // ce qui n'a pas trouvé de place
	}

	take(type, n) {
		for (let i = this.inv.length - 1; i >= 0 && n > 0; i--) {
			const s = this.inv[i];
			if (!s || s.type !== type) continue;
			const k = Math.min(n, s.n);
			s.n -= k; n -= k;
			if (s.n <= 0) this.inv[i] = null;
		}
	}

	// --- inventaire, combinaisons et malle ------------------------------------------

	// chest : false (inventaire seul), 'malle' ou 'coffre'
	openInv(chest = false) {
		this.unlock();
		if (chest === true) chest = 'malle';
		this.chestMode = !!chest;
		if (chest) { this.storeId = chest; this.chest = this.stores[chest]; this.csel = 0; }
		this.side = 'inv';
		this.combining = -1;
		$('statusBox').style.display = chest ? 'none' : '';
		if (!chest) $('inv').querySelector('.wrap').style.gridTemplateColumns = '';
		$('chestBox').style.display = chest ? '' : 'none';
		$('bStore').style.display = chest ? '' : 'none';
		$('invTitle').textContent = chest ? 'INVENTAIRE' : 'INVENTAIRE';
		this.show('inv');
		this.state = 'inv';
		this.input.aim = 0;
		this.renderInv();
		this.audio.play2d(chest ? 'door' : 'paper', { vol: chest ? 0.3 : 0.25, rate: chest ? 1.6 : 1.4 });
	}

	closeInv() {
		this.combining = -1;
		this.show('none');
		this.state = 'play';
		this.lock();
	}

	select(i) {
		if (this.side === 'chest') { this.side = 'inv'; }
		this.sel = (i + SLOTS) % SLOTS;
		if (this.combining >= 0) {
			const a = this.combining;
			this.combining = -1;
			if (a !== this.sel) return this.combine(a, this.sel);
		}
		this.renderInv();
	}

	selectChest(i) {
		this.combining = -1;
		this.side = 'chest';
		this.csel = i;
		this.renderInv();
	}

	startCombine() {
		if (this.side !== 'inv') return;
		const s = this.inv[this.sel];
		if (!s) return;
		this.combining = this.sel;
		this.renderInv();
		this.flashDesc(`Combiner « ${ITEMS[s.type].name} » avec… (cliquez un autre objet)`);
	}

	// Deux objets, une recette : le résultat prend la place du premier.
	combine(i, j) {
		const a = this.inv[i], b = this.inv[j];
		if (!a || !b) return this.renderInv();
		const rec = RECIPES.find(([x, y]) => (x === a.type && y === b.type) || (x === b.type && y === a.type));
		if (!rec) {
			this.audio.play2d('dry', { vol: 0.4 });
			this.renderInv();
			const miss = NEAR_MISS.find(([x, y]) => (x === a.type && y === b.type) || (x === b.type && y === a.type));
			return this.flashDesc(miss ? miss[2] : 'Ça ne va pas ensemble.');
		}
		const [, , out, msg] = rec;
		for (const k of [i, j]) { this.inv[k].n -= 1; if (this.inv[k].n <= 0) this.inv[k] = null; }
		if (this.inv[i]) { const free = this.inv.indexOf(null); if (free >= 0) i = free; }
		this.inv[i] = { type: out, n: 1 };
		this.sel = i;
		this.audio.play2d('mag_in', { vol: 0.7, rate: 0.8 });
		this.audio.play2d('pickup', { vol: 0.4, delay: 0.15 });
		this.renderInv();
		$('desc').innerHTML = `<b>${ITEMS[out].name}</b>${msg}`;
		const goal = { crank: 'Tourner le treuil du rideau du garage, dans la ruelle est.', fuse: 'Remettre le fusible dans le panneau de la clinique Saint-Volt.', badge_prog: 'Retourner au portail de la sous-station (bout de la ruelle est) avec le badge reprogrammé.' }[out];
		if (goal) this.objective(goal);
	}

	// Malle : un objet passe de l'inventaire à la malle, ou l'inverse.
	transfer() {
		if (!this.chestMode) return;
		if (this.side === 'chest') {
			const s = this.chest[this.csel];
			if (!s) return;
			const left = this.addItem(s.type, s.n);
			if (left === s.n) return this.flashDesc('Inventaire plein.');
			if (left > 0) s.n = left; else this.chest.splice(this.csel, 1);
			this.csel = Math.max(0, Math.min(this.csel, this.chest.length - 1));
		} else {
			const s = this.inv[this.sel];
			if (!s) return;
			if (s.type === 'pistol') return this.flashDesc('On ne range pas son arme de service.');
			const same = this.chest.find((c) => c.type === s.type && ITEMS[s.type].stack > 1);
			if (!same && this.chest.length >= STORES[this.storeId].cap) return this.flashDesc(`${STORES[this.storeId].name.toLowerCase().replace(/^./, (x) => x.toUpperCase())} : plus de place.`);
			if (same) same.n += s.n; else this.chest.push({ type: s.type, n: s.n });
			this.inv[this.sel] = null;
		}
		this.audio.play2d('thud', { vol: 0.2, rate: 1.6 });
		this.renderInv();
	}

	_slot(s, selected, onclick) {
		const d = document.createElement('div');
		d.className = 'slot' + (s ? '' : ' empty') + (selected ? ' sel' : '') + (s && ITEMS[s.type].key ? ' key' : '');
		const pic = s && this.icons && this.icons[s.type];
		if (s) d.innerHTML = `${pic ? `<img class="icn${pic.startsWith('assets/') ? ' drawn' : ''}" src="${pic}" alt="">` : `<div class="ic">${ITEMS[s.type].icon}</div>`}${ITEMS[s.type].name}${ITEMS[s.type].stack > 1 ? `<span class="n">${s.n}</span>` : ''}`;
		d.onclick = onclick;
		return d;
	}

	renderInv() {
		const grid = $('grid');
		grid.innerHTML = '';
		this.inv.forEach((s, i) => {
			const d = this._slot(s, this.side === 'inv' && i === this.sel, () => this.select(i));
			if (i === this.combining) d.classList.add('comb');
			grid.appendChild(d);
		});
		if (this.chestMode) {
			const cg = $('chestGrid');
			cg.innerHTML = '';
			const st = STORES[this.storeId];
			cg.style.gridTemplateColumns = `repeat(${st.cap > 8 ? 6 : 4}, 66px)`;
			$('chestName').innerHTML = `<img src="assets/interface/hud/${this.storeId}.png" alt=""><div>${st.name}<small>${this.chest.length} / ${st.cap} places</small></div>`;
			$('inv').querySelector('.wrap').style.gridTemplateColumns = st.cap > 8 ? '436px 470px' : '';
			for (let i = 0; i < st.cap; i++) {
				cg.appendChild(this._slot(this.chest[i], this.side === 'chest' && i === this.csel, () => (this.chest[i] ? this.selectChest(i) : null)));
			}
		}
		const s = this.side === 'chest' ? this.chest[this.csel] : this.inv[this.sel];
		$('desc').innerHTML = s ? `<b>${ITEMS[s.type].name}</b>${ITEMS[s.type].desc}` : '<b>—</b>Case vide.';
		const invSide = this.side === 'inv';
		$('bUse').disabled = !invSide || !s || !['heal', 'battery', 'ammo'].includes(s.type);
		$('bComb').disabled = !invSide || !s;
		$('bDrop').disabled = !invSide || !s || s.type === 'pistol' || this.chestMode;
		$('bStore').textContent = invSide ? 'Ranger (X)' : 'Prendre (X)';
		$('bStore').disabled = !s;
		const hp = this.player.hp;
		const cond = hp >= 66 ? ['BIEN', '#3dff7a'] : hp >= 33 ? ['ATTENTION', '#ffb02a'] : ['DANGER', '#ff3a3a'];
		$('cond').textContent = cond[0];
		$('cond').style.color = cond[1];
		this.ecgColor = cond[1];
		$('invAmmo').textContent = `Pistolet : ${this.mag} / ${TUNING.mag} — réserve : ${this.count('ammo')}`;
		$('invLamp').textContent = `Lampe : ${Math.round(this.player.battery / TUNING.battery * 100)} %`;
	}

	useSel() {
		if (this.side === 'chest') return this.transfer();
		const s = this.inv[this.sel];
		if (!s) return;
		const P = this.player;
		if (P.anim && P.anim !== 'hurt') return this.flashDesc('Pas maintenant.');
		if (s.type === 'heal') {
			if (P.hp >= 100) return this.flashDesc('Vous êtes en pleine forme.');
			this.take('heal', 1);
			P.hp = Math.min(100, P.hp + 55);
			this.audio.play2d('heal', { vol: 0.7 });
			this.closeInv();
			P.anim = 'heal'; P.animT = 0;
			return;
		}
		if (s.type === 'battery') {
			this.take('battery', 1);
			P.battery = TUNING.battery;
			this.audio.play2d('mag_in', { vol: 0.6 });
			this.renderInv();
			return;
		}
		if (s.type === 'ammo') return this.closeInv(), this.reload();
	}

	flashDesc(t) { $('desc').innerHTML = `<b>—</b>${t}`; }

	dropSel() {
		if (this.chestMode) return;
		const s = this.inv[this.sel];
		if (!s || s.type === 'pistol') return;
		if (ITEMS[s.type].key) return this.flashDesc('Ça pourrait encore servir.');
		this.inv[this.sel] = null;
		this.audio.play2d('thud', { vol: 0.3 });
		this.renderInv();
	}

	// --- interactions -------------------------------------------------------------

	_near() {
		const P = this.player;
		const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
		let best = null, bd = 1e9;
		const consider = (o, x, z, reach) => {
			const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
			if (d > reach) return;
			const facing = (dx * fx + dz * fz) / Math.max(0.01, d);
			if (d > 0.6 && facing < 0.35) return;
			const score = d - facing * 0.5;
			if (score < bd) { bd = score; best = o; }
		};
		for (const it of this.world.items) if (!it.taken) consider({ kind: 'item', it }, it.x, it.z, 1.5);
		for (const d of this.world.doors) if (!d.open) consider({ kind: 'door', d }, d.x, d.z, d.kind === '3' ? 3.2 : 1.7);
		for (const t of this.world.terminals || []) consider({ kind: 'save' }, t.x, t.z, 1.6);
		for (const R of this.world.relays || []) if (R.on) consider({ kind: 'relay', R }, R.x, R.z, 1.7);
		const B = this.world.breaker;
		if (B && B.t < 0) consider({ kind: 'breaker' }, B.x, B.z, 1.9);
		if (this.world.radio) consider({ kind: 'radio' }, this.world.radio.x, this.world.radio.z, 1.6);
		if (this.world.chest) consider({ kind: 'chest' }, this.world.chest.x, this.world.chest.z, 1.6);
		if (this.world.trunk) consider({ kind: 'trunk' }, this.world.trunk.x, this.world.trunk.z, 1.5);
		return best;
	}

	hintFor(o) {
		if (!o) return '';
		if (o.kind === 'item') return o.it.type === 'note' ? 'E  Lire' : `E  Ramasser — ${ITEMS[o.it.type].name}`;
		if (o.kind === 'door') return { 3: 'E  Lecteur de badge', 2: 'E  Porte de la clinique', 1: 'E  Treuil du rideau' }[o.d.kind] || 'E  Ouvrir';
		if (o.kind === 'chest') return 'E  Malle — ranger, reprendre';
		if (o.kind === 'trunk') return 'E  Coffre de la banalisée — ranger, reprendre';
		if (o.kind === 'save') return 'E  Sauvegarder';
		if (o.kind === 'relay') return `E  Couper le relais ${o.R.name}`;
		if (o.kind === 'breaker') return 'E  Disjoncteur général';
		if (o.kind === 'radio') return 'E  Radio';
		return '';
	}

	interact() {
		const o = this._near();
		if (!o) return;
		const P = this.player;
		if (o.kind === 'item') {
			const it = o.it;
			if (it.type === 'note') return this.openNote(it);
			const left = this.addItem(it.type, it.amount);
			if (left === it.amount) return this.say('Inventaire plein.', 2.5);
			this.audio.play2d('pickup', { vol: 0.6 });
			if (left > 0) { it.amount = left; return this.say(`Pris en partie : ${ITEMS[it.type].name} (inventaire plein).`, 3); }
			this.takeItem(it);
			this.say(`${ITEMS[it.type].name}${it.type === 'ammo' ? ' ×' + it.amount : ''}`, 2.5);
			if (it.type === 'badge') this.ambush();
			if (ITEMS[it.type].key && !this.flags.toldCombine) { this.flags.toldCombine = true; setTimeout(() => this.say('Inventaire (Tab) : « Combiner » assemble deux objets.', 4), 2600); }
			return;
		}
		if (o.kind === 'door') {
			const d = o.d;
			if (d.locked) {
				const need = d.need;
				if (this.count(need) > 0) {
					this.take(need, 1);
					d.locked = false;
					this.audio.play('unlock', { x: d.x, y: 1.2, z: d.z }, { vol: 0.9 });
					this.say({ 1: 'La manivelle entre dans le treuil. Le rideau remonte en grinçant.', 2: 'Le fusible se verrouille. Un relais claque, la porte se déverrouille.', 3: 'Bip. ACCÈS AUTORISÉ — NIVEAU SOUS-STATION.' }[d.kind] || `Vous utilisez : ${ITEMS[need].name}.`, 4);
					if (d.kind === '3') { this.objective('Entrer dans la sous-station Corvane.'); this.flags.gateOpen = true; }
					if (d.kind === '1') this.objective('Fouiller le garage Dorne. Le bon de travail parle d\'un fusible.');
					if (d.kind === '2') this.objective('Trouver le badge du Dr Lask dans la clinique.');
				} else {
					this.audio.play('locked', { x: d.x, y: 1.2, z: d.z }, { vol: 0.7 });
					const why = {
						1: 'Rideau métallique bloqué : le moteur a grillé. Le treuil se tourne à la manivelle… qui n\'est pas là.',
						2: 'Porte électrique sans courant. Le panneau attend un fusible de 400 A.',
						3: this.count('badge') || this.count('encoder_badge') ? 'Lecteur Corvane : BADGE RÉVOQUÉ. Il faut le reprogrammer.' : 'Lecteur Corvane : ACCÈS REFUSÉ. Il faut un badge de niveau sous-station.',
					}[d.kind];
					this.say(why, 4.5);
					if (d.kind === '3' && !this.flags.gateTried) { this.flags.gateTried = true; this.objective('Trouver un badge Corvane. Le diner, à l\'est, est encore éclairé.'); }
					if (d.kind === '1' && !this.flags.crankTried) { this.flags.crankTried = true; if (!this.count('crank')) this.objective('Trouver une manivelle pour le treuil du garage.'); }
					return;
				}
			}
			this.world.openDoor(d, P.x, P.z);
			this.audio.play(d.kind === '1' || d.kind === '3' ? 'gate' : 'door', { x: d.x, y: 1.2, z: d.z }, { vol: d.kind === '1' ? 0.7 : 0.9 });
			this.noise(d.x, d.z, d.kind === '1' ? 14 : 7);
			return;
		}
		if (o.kind === 'save') return this.save();
		if (o.kind === 'relay') return this.cutRelay(o.R);
		if (o.kind === 'breaker') return this.pullBreaker();
		if (o.kind === 'chest') return this.openInv('malle');
		if (o.kind === 'trunk') {
			if (!this.flags.trunkSeen) { this.flags.trunkSeen = true; setTimeout(() => this.flashDesc('Le matériel de la brigade est toujours là. Le coffre peut tout garder.'), 50); }
			return this.openInv('coffre');
		}
		if (o.kind === 'radio') {
			this.radioOff = !this.radioOff;
			this.audio.setLoopVol(this.world.radio.h, this.radioOff ? 0 : 0.32);
		}
	}

	takeItem(it) {
		it.taken = true;
		this.scene.remove(it.group);
		this.scene.remove(it.glint);
	}

	openNote(it) {
		this.unlock();
		this.audio.play2d('paper', { vol: 0.6 });
		$('noteT').textContent = it.note ? hero(it.note.title, this.heroId) : 'Document';
		$('noteX').textContent = it.note ? hero(it.note.text, this.heroId) : '…';
		this.show('note');
		this.state = 'note';
		this.read.add(it.id);
		it.glint.visible = false;
	}

	// Plan de Saltmarrow (touche M) : le dépliant touristique, sans position du joueur.
	openMap() {
		this.unlock();
		this.audio.play2d('paper', { vol: 0.6 });
		this.show('map');
		this.state = 'map';
	}

	closeNote() {
		this.show('none');
		this.state = 'play';
		this.lock();
	}

	toggleLamp() {
		const P = this.player;
		if (P.battery <= 0) { this.audio.play2d('dry', { vol: 0.4 }); return this.say('La lampe est vide. Il faut une batterie.', 3); }
		P.lampOn = !P.lampOn;
		this.audio.play2d('dry', { vol: 0.35, rate: 0.7 });
	}

	// --- combat -------------------------------------------------------------------

	trigger() {
		const P = this.player;
		if (P.anim || P.stun > 0) return;
		if (!P.aiming) {
			P.anim = 'knife'; P.animT = 0;
			this.audio.play2d('swish', { vol: 0.6 });
			setTimeout(() => this._knife(), 200);
			return;
		}
		if (this.fireCd > 0) return;
		if (this.mag <= 0) {
			this.audio.play2d('dry', { vol: 0.7 });
			if (this.count('ammo') === 0) this.say('Plus de munitions.', 2);
			else this.reload();
			return;
		}
		this.mag--;
		this.fireCd = 0.28;
		this.stats.shots++;
		const spread = this.spread();
		const d = P.aimDir();
		const right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
		const up = new THREE.Vector3().crossVectors(right, d).normalize();
		const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
		d.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
		const o = this.camera.position.clone();
		const wall = this.world.ray(o, d, 60);
		let best = null, end = o.clone().addScaledVector(d, 40);
		for (const e of this.enemies) {
			const h = e.hit(o, d);
			if (h && (!best || h.dist < best.dist)) best = h;
		}
		if (best && (!wall || best.dist < wall.dist)) {
			this.stats.hits++;
			const p = o.clone().addScaledVector(d, best.dist);
			end = p;
			const dmg = TUNING.dmg * (best.part === 'head' ? TUNING.headMul : best.part === 'legs' ? 0.8 : 1);
			if (best.enemy.shielded) this.fx.impact(p, d.clone().negate(), 'metal');
			else this.fx.blood(p, d, best.part === 'head' ? 1.6 : best.enemy.type === 'skitter' ? 0.7 : 1);
			if (best.part === 'head') this.audio.play('flesh', p, { vol: 1, rate: 0.7 });
			best.enemy.damage(dmg, best.part, P);
		} else if (wall) {
			end = wall.point;
			this.fx.impact(wall.point, wall.normal, wall.kind);
			this.audio.play('impact', wall.point, { vol: 0.6, rate: wall.kind === 'metal' ? 1.5 : 1 });
		}
		const m = P.muzzleWorld();
		this.fx.muzzle(m, d);
		this.fx.tracer(m, end);
		this.fx.shell(m, P.yaw);
		P.flash.position.copy(m);
		P.flash.intensity = 60;
		P.recoil = 1;
		P.shake = Math.min(1, P.shake + 0.35);
		P.pitch += 0.025;
		this.focus = Math.max(0, this.focus - 0.55);
		this.audio.play2d('shot', { vol: 1, rev: 1.0 });
		this.audio.play('shell', { x: P.x + 0.4, y: 0, z: P.z }, { vol: 0.25, delay: 0.45, occlude: false });
		this.noise(P.x, P.z, TUNING.noiseShot);
		this.ammoT = 2.5;
	}

	_knife() {
		const P = this.player;
		const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
		for (const e of this.enemies) {
			if (e.dead || e.dormant) continue;
			const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
			if (d < 1.7 && (dx * fx + dz * fz) / Math.max(0.01, d) > 0.5) {
				e.damage(TUNING.knife, 'body', P);
				this.fx.blood(new THREE.Vector3(e.x, e.type === 'husk' ? 1.3 : e.type === 'lineman' ? 1.5 : 0.45, e.z), new THREE.Vector3(fx, 0.2, fz));
				return;
			}
		}
	}

	spread() {
		const P = this.player;
		const moving = P.speed > 0.2 ? 0.035 : 0;
		return 0.075 * (1 - this.focus) + 0.009 + moving;
	}

	reload() {
		const P = this.player;
		if (P.anim || this.mag >= TUNING.mag) return;
		if (this.count('ammo') === 0) { this.audio.play2d('dry', { vol: 0.5 }); return this.say('Aucune balle dans l\'inventaire.', 2.5); }
		P.anim = 'reload'; P.animT = 0;
		this.audio.play2d('mag_out', { vol: 0.6, delay: 0.15 });
		this.audio.play2d('mag_in', { vol: 0.7, delay: 0.95 });
		this.audio.play2d('slide', { vol: 0.7, delay: 1.35 });
		this.reloading = true;
		this.ammoT = 3;
		this.noise(P.x, P.z, 2.5);
	}

	noise(x, z, radius) {
		for (const e of this.enemies) e.hear(x, z, radius);
	}

	hurtPlayer(dmg, from) {
		const P = this.player;
		if (P.hp <= 0 || this.state !== 'play') return;
		P.hp -= dmg;
		P.anim = 'hurt'; P.animT = 0;
		P.stun = 0.45;
		P.shake = 1;
		this.hurtFx = 1;
		this.audio.play2d('hurt', { vol: 0.9, rate: HEROES[this.heroId].pitch });
		this.audio.play2d('flesh', { vol: 0.7 });
		const dx = P.x - from.x, dz = P.z - from.z, d = Math.hypot(dx, dz) || 1;
		const p = this.world.collide(P.x + dx / d * 0.5, P.z + dz / d * 0.5, 0.3);
		P.x = p.x; P.z = p.z;
		if (P.hp <= 0) this.die();
	}

	die() {
		this.state = 'dying';
		this.deathT = 0;
		this.player.root.rotation.order = 'YXZ';
		this.unlock();
		this.audio.play2d('thud', { vol: 1 });
		$('fade').style.opacity = 0.85;
		setTimeout(() => this.show('dead'), 1600);
	}

	// Le badge déclenche une coupure et réveille le « mort » de la salle commune.
	ambush() {
		const W = this.world, P = this.player;
		this.flags.blackout = true;
		W.blackout('clinic');
		this.audio.play('blackout', { x: 7, y: 3, z: 6 }, { vol: 1 });
		this.audio.play2d('stinger', { vol: 0.45, delay: 0.3 });
		this.stingerT = 10;
		for (const e of this.enemies) if (e.dormant) setTimeout(() => e.wake(), 1500);
		setTimeout(() => this.noise(P.x, P.z, 14), 900);
		this.objective('Le badge est révoqué. Le reprogrammer : la note du Dr Lask, dans son bureau, explique comment.');
		this.say('Le courant saute. Quelque chose bouge entre les lits.', 4);
	}

	// --- la sous-station : The Lineman ----------------------------------------------

	_bossStep(dt) {
		const B = this.boss, P = this.player;
		if (!B) return;
		if (!this.flags.bossSeen && !B.dead && P.x > nx(62.2) && this.state === 'play') this.bossIntro();
		const bar = $('boss');
		const show = this.flags.bossSeen && !B.dead && P.x > nx(55.5);
		bar.style.opacity = show || (B.dead && this.bossBarT > 0) ? 1 : 0;
		this.bossBarT = Math.max(0, (this.bossBarT || 0) - dt);
		$('bossFill').style.width = Math.max(0, B.hp / B.maxHp * 100) + '%';
		$('bossShield').textContent = B.dead ? 'NEUTRALISÉ' : B.shield > 0 ? `CHAMP ACTIF — ${B.shield} RELAIS` : 'CHAMP COUPÉ';
		bar.classList.toggle('shielded', B.shielded);
	}

	bossIntro() {
		const B = this.boss;
		this.flags.bossSeen = true;
		B.wake();
		this.audio.play2d('stinger', { vol: 0.6 });
		this.stingerT = 12;
		this.say('Il se relève, branché sur le poste. The Lineman.', 4);
		setTimeout(() => this.objective('Couper les trois relais du poste pour faire tomber son champ, puis l\'abattre. Les transformateurs arrêtent ses arcs.'), 2500);
	}

	cutRelay(R) {
		const W = this.world;
		W.cutRelay(R);
		R.pivot.rotation.z = 0.9;
		this.audio.play('breaker', { x: R.x, y: 1.2, z: R.z }, { vol: 1 });
		this.audio.play('arc', { x: R.x, y: 1.5, z: R.z }, { vol: 0.8 });
		for (let k = 0; k < 3; k++) this.fx.impact(new THREE.Vector3(R.x, 1.3 + k * 0.2, R.z), new THREE.Vector3(R.fx - R.x, 0.5, R.fz - R.z).normalize(), 'metal');
		this.noise(R.x, R.z, 30);
		const left = (W.relays || []).filter((q) => q.on).length;
		if (!this.boss || this.boss.dead) return;
		if (!this.flags.bossSeen) this.bossIntro();
		this.boss.relayCut(left);
		if (left === 2) this.say('Le relais lâche. Son champ vacille.', 3.5);
		if (left === 1) {
			this.say('Quelque chose gratte dans les caniveaux.', 3.5);
			// deux Rampeurs sortent des caniveaux, attirés par le vacarme
			for (const [x0, z0] of [[64.5, 5.5], [81.5, 31.5]]) {
				const x = nx(x0), z = nz(z0);
				const e = new Enemy(this, { type: 'skitter', x, z, id: 'sub' + x });
				e.state = 'chase'; e.target = { x: this.player.x, z: this.player.z }; e.noticed = true;
				this.enemies.push(e);
			}
		}
		if (left === 0) {
			this.say('Le dernier relais saute. Son champ s\'effondre : il est vulnérable.', 4);
			this.objective('Abattre The Lineman.');
		}
	}

	onBossDead() {
		this.bossBarT = 3;
		this.say('The Lineman s\'effondre. Les câbles grésillent encore.', 4);
		setTimeout(() => this.objective('Abaisser le disjoncteur général, dans le local de commande au nord-est de la cour.'), 3000);
	}

	pullBreaker() {
		const B = this.world.breaker;
		if (this.boss && !this.boss.dead) {
			this.audio.play('locked', { x: B.x, y: 1.2, z: B.z }, { vol: 0.8 });
			return this.say('Le levier ne bouge pas : verrouillé sous charge. Tant qu\'il tire le courant, impossible de couper.', 4.5);
		}
		B.t = 0;
		this.finale();
	}

	// Le Réseau tombe : Saltmarrow s'éteint, les Grillés aussi.
	finale() {
		const W = this.world, B = W.breaker;
		this.state = 'ending';
		this.audio.play('breaker', { x: B.x, y: 1.2, z: B.z }, { vol: 1 });
		this.audio.play('arc', { x: B.x, y: 1.5, z: B.z }, { vol: 1, delay: 0.2 });
		const t0 = performance.now();
		const anim = () => {
			const k = Math.min(1, (performance.now() - t0) / 500);
			B.pivot.rotation.x = -1.9 * k * k;
			if (k < 1) requestAnimationFrame(anim);
		};
		anim();
		setTimeout(() => {
			W.gridDown();
			this.audio.play2d('blackout', { vol: 1 });
			for (const e of this.enemies) if (!e.dead && e !== this.boss) { e.dormant = false; e._die(false); }
			this.say('Le Réseau tombe. Saltmarrow s\'éteint, quartier par quartier.', 6);
		}, 700);
		setTimeout(() => this.say('Au loin, plus rien ne bourdonne.', 4), 7000);
		setTimeout(() => {
			$('fade').style.opacity = 1;
			setTimeout(() => {
				this.unlock();
				const s = this.stats;
				const m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60);
				$('endStats').innerHTML = `${HEROES[this.heroId].title} ${HEROES[this.heroId].name}<br>Temps : ${m} min ${sec} s<br>Tirs : ${s.shots} — précision : ${s.shots ? Math.round(s.hits / s.shots * 100) : 0} %<br>Ennemis abattus : ${s.kills}<br>Sauvegardes : ${s.saves}<br>Balles restantes : ${this.mag + this.count('ammo')}`;
				this.show('end');
				this.state = 'end';
			}, 1600);
		}, 11500);
	}

	// --- sauvegarde ---------------------------------------------------------------

	save() {
		const P = this.player;
		this.stats.saves++;
		const data = {
			v: 2, hero: this.heroId, x: P.x, z: P.z, yaw: P.yaw, hp: P.hp, mag: this.mag, battery: P.battery, lampOn: P.lampOn,
			inv: this.inv, stores: this.stores, flags: this.flags, stats: this.stats, read: [...this.read],
			items: this.world.items.filter((i) => i.taken).map((i) => i.id),
			partial: this.world.items.filter((i) => !i.taken && i.type === 'ammo').map((i) => [i.id, i.amount]),
			doors: this.world.doors.map((d) => ({ id: d.cells[0].join(','), open: d.open, locked: d.locked })),
			enemies: this.enemies.map((e) => ({ id: e.id, x: e.x, z: e.z, hp: e.hp, dead: e.dead, dormant: e.dormant, rose: e.rose, canRise: e.canRise })),
		};
		localStorage.setItem(SAVE_KEY, JSON.stringify(data));
		this.audio.play2d('pickup', { vol: 0.5, rate: 1.5 });
		this.say('Partie sauvegardée.', 2.5);
	}

	applySave() {
		const raw = localStorage.getItem(SAVE_KEY);
		if (!raw) return false;
		const s = JSON.parse(raw);
		const P = this.player, W = this.world;
		this.setHero(s.hero || 'vesna');
		this.stores = s.stores || { malle: s.chest || [], coffre: [] };
		this.chest = this.stores.malle; this.storeId = 'malle';
		P.place(s.x, s.z, s.yaw);
		P.hp = s.hp; P.battery = s.battery; P.lampOn = s.lampOn;
		this.mag = s.mag;
		this.inv = s.inv;
		this.flags = s.flags || {};
		this.stats = s.stats;
		this.read = new Set(s.read || []);
		for (const it of W.items) {
			if (s.items.includes(it.id)) this.takeItem(it);
			const p = (s.partial || []).find((q) => q[0] === it.id);
			if (p) it.amount = p[1];
			if (this.read.has(it.id)) it.glint.visible = false;
		}
		for (const d of W.doors) {
			const q = s.doors.find((x) => x.id === d.cells[0].join(','));
			if (!q) continue;
			d.locked = q.locked;
			if (q.open) { W.openDoor(d, d.x, d.z + 1); d.t = 0.999; }
		}
		for (const e of this.enemies) {
			const q = s.enemies.find((x) => x.id === e.id);
			if (!q) continue;
			// le boss repart de zéro, sauf s'il était déjà tombé
			if (e === this.boss) {
				if (q.dead) { e.dead = true; e.deadT = 9; e.state = 'dead'; e.hp = 0; e.shield = 0; for (const R of W.relays || []) W.cutRelay(R); }
				continue;
			}
			e.x = q.x; e.z = q.z; e.hp = q.hp; e.rose = q.rose; e.canRise = q.canRise;
			e.group.position.set(e.x, 0, e.z);
			if (!q.dormant && e.dormant) { e.dormant = false; e._lie(0); }
			if (q.dead) { e.dead = true; e.deadT = 5; e.riseT = -1; e.state = 'dead'; e._lie(1); e.wireMat.emissiveIntensity = 0.2; }
		}
		if (this.flags.blackout) W.blackout('clinic');
		if (!(this.boss && this.boss.dead)) delete this.flags.bossSeen;
		if (this.flags.objective) this.objective(this.flags.objective);
		return true;
	}

	// --- boucle -------------------------------------------------------------------

	loop(now) {
		const dt = Math.min(0.05, (now - this.last) / 1000);
		this.last = now;
		const P = this.player, W = this.world;
		if (this.state === 'play' || this.state === 'ending') this.step(dt);
		else if (this.state === 'dying') {
			// elle tombe en arrière, la caméra s'abaisse
			this.deathT += dt;
			P.update(dt, { mx: 0, my: -40 * dt }, W, this.audio);
			P.root.rotation.x = Math.min(1, this.deathT / 0.9) ** 2 * Math.PI / 2;
			P.root.position.y = Math.min(1, this.deathT / 0.9) * 0.15;
			this.audio.update(this.camera, W.isIndoor(P.x, P.z) ? 1 : 0, 0, dt);
		}
		W.update(['play', 'ending', 'title', 'hero'].includes(this.state) ? dt : 0, P);
		// éclair : la lune (seule lumière ombrée du dehors) prend le relais, l'intérieur reste dans le noir
		this.moon.intensity = 0.55 + W.flash * 4.5;
		if (this.state === 'hero') {
			// présentation du personnage : de face, lent travelling
			const t = now / 1000, a = Math.sin(t * 0.35) * 0.45;
			P.lamp.intensity = 0;
			P.root.rotation.y = P.body;
			P.neck.rotation.set(0, Math.sin(t * 0.6) * 0.15, 0);
			const fx = -Math.sin(P.yaw + a), fz = -Math.cos(P.yaw + a);
			this.camera.position.set(P.x + fx * 3.3, 1.2, P.z + fz * 3.3);
			this.camera.rotation.set(-0.03, P.yaw + a + Math.PI + 0.17, 0);   // personnage à droite de l'écran
			this.camera.fov = 40;
			this.camera.updateProjectionMatrix();
			this.presenter.position.set(P.x + fx * 1.6 + fz * 0.9, 1.9, P.z + fz * 1.6 - fx * 0.9);
			this.presenterRim.position.set(P.x - fx * 0.9 - fz * 0.8, 1.8, P.z - fz * 0.9 + fx * 0.8);
		}
		if (this.state === 'title') {
			// caméra lente sur la grand-rue
			const t = now / 1000;
			this.camera.position.set(28 + Math.sin(t * 0.05) * 4, 2.2, 30 - (t * 0.3) % 6);
			this.camera.rotation.set(0.02, Math.sin(t * 0.07) * 0.25, 0);
		}
		this.fx.update(dt);
		// effets d'écran
		this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
		this.final.uniforms.time.value = now / 1000;
		this.final.uniforms.hurt.value = this.hurtFx * 0.8;
		this.final.uniforms.health.value = Math.max(0, P.hp) / 100;
		this.composer.render(dt);
		if (this.state === 'inv') this._ecg(now);
		requestAnimationFrame((t) => this.loop(t));
	}

	step(dt) {
		const P = this.player, W = this.world, I = this.input;
		this.stats.time += dt;
		// boiter en danger
		const slow = P.hp < 33 ? 0.72 : 1;
		const inp = { ...I, run: I.run && slow === 1 };
		P.update(dt, inp, W, this.audio);
		I.mx = I.my = 0;
		if (slow < 1) P.speed = Math.min(P.speed, TUNING.walk * slow);
		// bruit des pas pour les Rampeurs
		if (P.noise > 0) this.noise(P.x, P.z, P.noise);
		for (const e of this.enemies) e.update(dt);
		this._bossStep(dt);
		// visée : la mire se resserre quand on ne bouge pas
		this.fireCd = Math.max(0, this.fireCd - dt);
		if (P.aiming) this.focus = Math.min(1, this.focus + dt / TUNING.focusTime * (P.speed > 0.2 ? 0.25 : 1));
		else this.focus = 0;
		if (this.reloading && P.anim !== 'reload') {
			this.reloading = false;
			const k = Math.min(TUNING.mag - this.mag, this.count('ammo'));
			this.take('ammo', k);
			this.mag += k;
		}
		// tension : monstres proches, poursuite
		let tension = 0;
		for (const e of this.enemies) {
			if (e.dead || e.dormant) continue;
			const d = Math.hypot(e.x - P.x, e.z - P.z);
			if (e.state === 'chase' || e.state === 'attack') tension = Math.max(tension, 1 - d / 25);
			else if (d < 12) tension = Math.max(tension, (1 - d / 12) * 0.5);
		}
		this.audio.update(this.camera, W.isIndoor(P.x, P.z) ? 1 : 0, tension, dt);
		this.heartT -= dt;
		if ((P.hp < 35 || tension > 0.65) && this.heartT <= 0) {
			this.heartT = P.hp < 35 ? 0.75 : 1.0 - tension * 0.3;
			this.audio.play2d('heart', { vol: 0.35 + tension * 0.3, rev: 0 });
		}
		this.stingerT = Math.max(0, this.stingerT - dt);
		// sons lointains : la ville vit encore un peu
		this.ambT -= dt;
		if (this.ambT <= 0) {
			this.ambT = 9 + Math.random() * 14;
			const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 15;
			const kind = Math.random() < 0.55 ? 'clang' : 'groan';
			this.audio.play(kind, { x: P.x + Math.cos(a) * r, y: 3, z: P.z + Math.sin(a) * r }, { vol: kind === 'clang' ? 0.25 : 0.35, rate: kind === 'groan' ? 0.8 : 1, occlude: false, rev: 1 });
		}
		// interface
		const near = this._near();
		const hint = this.hintFor(near);
		if (hint !== this._hintTxt) {
			this._hintTxt = hint;
			const ico = { save: 'terminal', chest: 'malle', trunk: 'coffre' }[near && near.kind];
			$('hint').innerHTML = hint.startsWith('E  ')
				? `<span class="key">E</span>${ico ? `<img src="assets/interface/hud/${ico}.png" alt="">` : ''}<span>${hint.slice(3)}</span>`
				: hint;
		}
		$('hint').style.opacity = hint && !P.aiming ? 1 : 0;
		// sang à l'écran : éclaboussure au coup reçu, et qui reste quand la santé est basse
		const hp = Math.max(0, P.hp) / 100;
		$('blood').style.opacity = Math.min(1, Math.max(this.hurtFx * 0.95, hp < 0.5 ? 0.25 + (0.5 - hp) / 0.5 * 0.65 : 0));
		this.msgT -= dt;
		if (this.msgT <= 0) $('msg').style.opacity = 0;
		this.objT -= dt;
		if (this.objT <= 0) $('obj').style.opacity = 0;
		this.ammoT = Math.max(0, (this.ammoT || 0) - dt);
		$('ammo').style.opacity = P.aiming || this.ammoT > 0 ? 1 : 0;
		$('ammo').innerHTML = `${this.mag} <small>/ ${this.count('ammo')}</small>`;
		$('lampw').style.opacity = P.lampOn && P.battery < TUNING.battery * 0.25 ? 0.8 : 0;
		const cr = $('cross');
		cr.style.opacity = P.aim > 0.6 ? 1 : 0;
		const px = Math.tan(this.spread()) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * innerHeight / 2;
		// la mire dessinée a un vide central de 47 % de sa demi-largeur : on l'ajuste à la dispersion
		cr.firstElementChild.style.width = Math.max(44, (px + 3) / 0.47 * 2) + 'px';
		if (window.__ondraw) window.__ondraw(this);
	}

	_ecg(now) {
		const c = $('ecg'), k = c.getContext('2d');
		const w = c.width, h = c.height;
		k.fillStyle = 'rgba(2,6,4,0.25)';
		k.fillRect(0, 0, w, h);
		const hp = this.player.hp;
		const rate = hp >= 66 ? 1 : hp >= 33 ? 1.5 : 2.2;
		k.strokeStyle = this.ecgColor || '#3dff7a';
		k.lineWidth = 2;
		k.beginPath();
		for (let x = 0; x < w; x++) {
			const t = ((x / w) * 2 + now / 1000 * rate * 0.6) % 1;
			let y = 0;
			if (t > 0.4 && t < 0.44) y = -(t - 0.4) * 600;
			else if (t >= 0.44 && t < 0.48) y = -24 + (t - 0.44) * 1100;
			else if (t >= 0.48 && t < 0.52) y = 20 - (t - 0.48) * 500;
			else if (t > 0.65 && t < 0.75) y = -Math.sin((t - 0.65) / 0.1 * Math.PI) * 5;
			x === 0 ? k.moveTo(x, h / 2 + y) : k.lineTo(x, h / 2 + y);
		}
		k.stroke();
	}
}

// Les erreurs sont recopiées sur la page (utile pour les tests sans écran).
const errors = [];
addEventListener('error', (e) => { errors.push(String(e.message)); document.body.dataset.err = errors.join(' | '); });
addEventListener('unhandledrejection', (e) => { errors.push(String(e.reason)); document.body.dataset.err = errors.join(' | '); });

const game = new Game();
window.G = game;
// on laisse l'écran « CHARGEMENT… » s'afficher avant le gros du travail
requestAnimationFrame(() => setTimeout(() => {
	try {
		game.init();
		document.body.dataset.ready = '1';
	} catch (e) {
		$('loading').textContent = 'Erreur au chargement : ' + e.message;
		errors.push(e.message + ' @ ' + (e.stack || '').split(String.fromCharCode(10))[1]);
		document.body.dataset.err = errors.join(' | ');
		throw e;
	}
}, 30));
