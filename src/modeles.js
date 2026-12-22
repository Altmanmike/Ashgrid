// Monstres modélisés (Meshy, riggés et animés : Walking, Running) posés sur les ennemis.
// Le squelette procédural de chaque ennemi continue de tourner, invisible : il garde les points
// utiles (main de l'arc du Lineman) et les poses de chute. Si un fichier manque, l'ennemi garde
// son ancien modèle en formes simples.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// type d'ennemi → fichier, taille, allure de référence des deux animations (m/s), sphères de touche
export const MONSTRES = {
	husk: {
		file: 'grille', scale: 1, walk: 1.0, run: 2.6,
		spheres: [{ part: 'head', y: 1.66, r: 0.17, f: 0.04 }, { part: 'body', y: 1.3, r: 0.3, f: 0 }, { part: 'body', y: 0.92, r: 0.26, f: 0 }, { part: 'legs', y: 0.45, r: 0.22, f: 0 }],
	},
	skitter: {
		file: 'rampeur', scale: 0.92, walk: 1.1, run: 3.4,
		spheres: [{ part: 'head', y: 1.85, r: 0.2, f: 0.05 }, { part: 'body', y: 1.4, r: 0.34, f: 0 }, { part: 'body', y: 0.98, r: 0.3, f: 0 }, { part: 'legs', y: 0.45, r: 0.24, f: 0 }],
	},
	lineman: { file: 'monteur', scale: 1.18, walk: 1.0, run: 2.8, spheres: null },
};

const cache = {};
export function loadMonsters() {
	const L = new GLTFLoader();
	return Promise.all(Object.entries(MONSTRES).map(([type, m]) =>
		L.loadAsync(`assets/monstres/${m.file}.glb`).then((g) => { cache[type] = g; }).catch(() => {})));
}

export function monsterModel(type) {
	const g = cache[type], M = MONSTRES[type];
	if (!g) return null;
	const scene = clone(g.scene);
	scene.traverse((o) => {
		if (!o.isMesh) return;
		o.castShadow = true;
		o.frustumCulled = false;   // la boîte englobante ne suit pas l'animation
		o.material = o.material.clone();
		o.material.envMapIntensity = 0.6;
		o.material.color.multiplyScalar(0.8);   // peau pâle : un peu moins blanche sous la lampe
	});
	scene.rotation.y = Math.PI;    // les modèles regardent +z, les ennemis avancent vers -z
	const pivot = new THREE.Group();   // pour pencher tout le corps (attaques, chutes)
	pivot.scale.setScalar(M.scale);
	pivot.add(scene);
	const mixer = new THREE.AnimationMixer(scene);
	const byName = {};
	for (const c of g.animations) byName[c.name.toLowerCase()] = c;
	const walk = mixer.clipAction(byName.walking || g.animations[0]);
	const run = mixer.clipAction(byName.running || g.animations[g.animations.length - 1]);
	walk.play(); run.play();
	run.setEffectiveWeight(0);
	// départ décalé : deux monstres côte à côte ne marchent pas au pas
	mixer.setTime(Math.random() * 2);
	const mats = [];
	scene.traverse((o) => { if (o.isMesh) mats.push(o.material); });
	return { pivot, scene, mixer, walk, run, wRun: 0, M, mats };
}
