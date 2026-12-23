// Tout le son est calculé au lancement (aucun fichier) : WebAudio, spatialisation HRTF,
// réverbération rue / intérieur, étouffement derrière les murs.
// La peur passe d'abord par ici : bruits lointains, râles, déclics, cœur qui bat.

const rnd = (a = -1, b = 1) => a + Math.random() * (b - a);

export class Audio {
	constructor() {
		this.ctx = null;
		this.buffers = {};
		this.loops = [];
		this.tension = 0;
		this.indoor = 0;
		this.los = () => true;   // fonction (x1, z1, x2, z2) -> vrai si rien ne bloque, fournie par le monde
	}

	init() {
		if (this.ctx) return;
		const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
		this.sr = ctx.sampleRate;
		const comp = ctx.createDynamicsCompressor();
		comp.threshold.value = -14;
		comp.ratio.value = 4;
		this.master = ctx.createGain();
		this.master.gain.value = 0.9;
		this.master.connect(comp).connect(ctx.destination);
		// deux acoustiques, mélangées selon que le joueur est dehors ou dedans
		this.revOut = ctx.createConvolver();
		this.revOut.buffer = this._ir(3.2, 2.6, true);
		this.revIn = ctx.createConvolver();
		this.revIn.buffer = this._ir(1.3, 3.5, false);
		this.revOutGain = ctx.createGain();
		this.revInGain = ctx.createGain();
		this.send = ctx.createGain();
		this.send.connect(this.revOut).connect(this.revOutGain).connect(this.master);
		this.send.connect(this.revIn).connect(this.revInGain).connect(this.master);
		this._build();
		this._ambience();
		for (const rec of this.loops) if (!rec.h) this._startLoop(rec);
	}

	// --- outils de synthèse ------------------------------------------------------

	_buf(sec, fill, chans = 1) {
		const n = Math.max(1, Math.floor(sec * this.sr));
		const b = this.ctx.createBuffer(chans, n, this.sr);
		for (let c = 0; c < chans; c++) {
			const d = b.getChannelData(c);
			fill(d, n, c);
			let peak = 0.0001;
			for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
			const g = 0.9 / peak;
			for (let i = 0; i < n; i++) d[i] *= g;
		}
		return b;
	}

	// Résonateur passe-bande (biquad RBJ) appliqué sur place.
	_bp(d, f, q, gain = 1) {
		const w = 2 * Math.PI * f / this.sr, al = Math.sin(w) / (2 * q), cw = Math.cos(w);
		const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		const out = new Float32Array(d.length);
		for (let i = 0; i < d.length; i++) {
			const x = d[i];
			const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
			x2 = x1; x1 = x; y2 = y1; y1 = y;
			out[i] = y * gain;
		}
		return out;
	}

	_lp(d, a) {
		let y = 0;
		for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] = y; }
		return d;
	}

	_hp(d, a) {
		let y = 0;
		for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] = d[i] - y; }
		return d;
	}

	// Réponse impulsionnelle : bruit qui décroît, avec des échos francs sur les façades dehors.
	_ir(sec, decay, slap) {
		return this._buf(sec, (d, n, c) => {
			for (let i = 0; i < n; i++) {
				const t = i / this.sr;
				d[i] = rnd() * Math.pow(1 - i / n, decay) * (t < 0.008 ? t / 0.008 : 1);
			}
			if (slap) {
				for (const [dt, g] of [[0.09, 0.7], [0.17, 0.5], [0.31, 0.35], [0.52, 0.22]]) {
					const k = Math.floor((dt + c * 0.013) * this.sr);
					for (let j = 0; j < 600 && k + j < n; j++) d[k + j] += rnd() * g * Math.exp(-j / 120);
				}
			}
			this._lp(d, slap ? 0.22 : 0.35);
		}, 2);
	}

	// Voix de créature : train d'impulsions glottales filtré par trois formants.
	_voice(sec, f0a, f0b, formants, rough, breath) {
		return this._buf(sec, (d, n) => {
			const src = new Float32Array(n);
			let ph = 0;
			for (let i = 0; i < n; i++) {
				const t = i / n;
				const f0 = (f0a + (f0b - f0a) * t) * (1 + 0.06 * Math.sin(i / this.sr * 31) + rough * rnd(-0.25, 0.25));
				ph += f0 / this.sr;
				if (ph >= 1) ph -= 1;
				const env = Math.min(1, t * 8) * Math.pow(1 - t, 1.4);
				src[i] = ((ph < 0.12 ? 1 - ph / 0.12 : 0) * 1.6 - 0.2 + rnd() * breath) * env;
			}
			for (const [f, q, g] of formants) {
				const y = this._bp(src, f, q, g);
				for (let i = 0; i < n; i++) d[i] += y[i];
			}
		});
	}

	_build() {
		const B = this.buffers;
		const add = (k, b) => (B[k] = B[k] || []).push(b);
		const sr = this.sr;

		// Coup de pistolet : déclic, claquement, souffle, grave. La traîne vient de la réverbération.
		for (let v = 0; v < 3; v++) add('shot', this._buf(0.5, (d, n) => {
			let lp = 0, lp2 = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr, w = rnd();
				lp += 0.3 * (w - lp);
				lp2 += 0.04 * (w - lp2);
				const crack = w * Math.exp(-t / 0.0025) * 1.4;
				const blast = lp * Math.exp(-t / 0.035) * 1.3;
				const body = lp2 * Math.exp(-t / 0.11) * 4.0;
				const sub = Math.sin(2 * Math.PI * (70 - 120 * t) * t) * Math.exp(-t / 0.07) * (0.9 + v * 0.1);
				d[i] = crack + blast + body + sub;
			}
		}));
		const metal = (sec, freqs, noise, tau) => this._buf(sec, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				let s = rnd() * Math.exp(-t / 0.003) * noise;
				for (const f of freqs) s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau) * 0.3;
				d[i] = s;
			}
		});
		add('dry', metal(0.08, [3100, 4700], 0.8, 0.01));
		add('mag_out', metal(0.15, [900, 1700, 2600], 0.7, 0.02));
		add('mag_in', metal(0.18, [700, 1300, 2300], 1.0, 0.025));
		add('slide', this._buf(0.25, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				let s = rnd() * 0.15 * (t < 0.1 ? 1 : 0);
				for (const [t0, f] of [[0.0, 2100], [0.12, 1500]]) {
					const dt = t - t0;
					if (dt > 0) s += (rnd() * Math.exp(-dt / 0.002) + Math.sin(2 * Math.PI * f * dt) * 0.4 * Math.exp(-dt / 0.02));
				}
				d[i] = s;
			}
		}));
		add('shell', metal(0.3, [4200, 6300, 8100], 0.3, 0.05));
		add('shell', metal(0.3, [3900, 5800, 7700], 0.3, 0.06));

		// Pas : graviers et sable dehors, carrelage dedans.
		for (let v = 0; v < 5; v++) {
			add('step_out', this._buf(0.16, (d, n) => {
				const grains = 14 + Math.floor(Math.random() * 10);
				for (let g = 0; g < grains; g++) {
					const at = Math.floor(rnd(0, 0.07) * sr), a = rnd(0.2, 1);
					for (let j = 0; j < 90 && at + j < n; j++) d[at + j] += rnd() * a * Math.exp(-j / 18);
				}
				let lp = 0;
				for (let i = 0; i < n; i++) {
					const t = i / sr;
					lp += 0.03 * (rnd() - lp);
					d[i] = d[i] * 0.5 + lp * 6 * Math.exp(-t / 0.03);
				}
			}));
			add('step_in', this._buf(0.14, (d, n) => {
				let lp = 0;
				for (let i = 0; i < n; i++) {
					const t = i / sr;
					lp += 0.08 * (rnd() - lp);
					d[i] = rnd() * Math.exp(-t / 0.004) * 0.8 + lp * 3 * Math.exp(-t / 0.025) + Math.sin(2 * Math.PI * (180 + v * 13) * t) * Math.exp(-t / 0.02) * 0.4;
				}
			}));
		}

		// Pas selon la surface : bitume mouillé (rue), flaque, plaque d'égout en fonte.
		// (« step_out » reste le gravier de la cour du poste, « step_in » le carrelage.)
		for (let v = 0; v < 5; v++) {
			add('step_wet', this._buf(0.2, (d, n) => {
				let lp = 0;
				for (let i = 0; i < n; i++) {
					const t = i / sr, w = rnd();
					lp += 0.05 * (w - lp);
					// talon sourd, puis une gerbe fine qui monte et retombe
					d[i] = lp * 5 * Math.exp(-t / 0.016) + w * 0.3 * Math.exp(-t / 0.05) * (1 - Math.exp(-t / 0.006));
				}
				this._hp(d, 0.015);
				for (let k = 0; k < 3; k++) {
					const at = Math.floor(rnd(0.03, 0.14) * sr), f = rnd(1600, 3200);
					for (let j = 0; j < 0.02 * sr && at + j < n; j++) { const t = j / sr; d[at + j] += Math.sin(2 * Math.PI * f * (1 + t * 25) * t) * Math.exp(-t / 0.004) * 0.2; }
				}
			}));
			add('step_splash', this._buf(0.4, (d, n) => {
				let lp = 0;
				for (let i = 0; i < n; i++) {
					const t = i / sr, w = rnd();
					lp += 0.12 * (w - lp);
					d[i] = lp * 2.2 * Math.exp(-t / 0.03) + w * 0.6 * Math.exp(-t / 0.09) * (1 - Math.exp(-t / 0.01));
				}
				this._hp(d, 0.03);
				// gargouillis : petites bulles qui glissent vers l'aigu
				for (let k = 0; k < 7; k++) {
					const at = Math.floor(rnd(0.02, 0.3) * sr), f = rnd(700, 1900);
					for (let j = 0; j < 0.03 * sr && at + j < n; j++) { const t = j / sr; d[at + j] += Math.sin(2 * Math.PI * f * (1 + t * 40) * t) * Math.exp(-t / 0.006) * 0.3; }
				}
			}));
			add('step_metal', this._buf(0.3, (d, n) => {
				for (let i = 0; i < n; i++) {
					const t = i / sr;
					let s2 = rnd() * Math.exp(-t / 0.004) * 0.7;
					for (const f of [210 + v * 11, 560 + v * 19, 1240 + v * 31]) s2 += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.045) * 0.3;
					d[i] = s2;
				}
			}));
		}
		// Relais sous tension : grésillement irrégulier, claquements secs (boucle de 3 s raccordée)
		this.buffers.crackle = [this._buf(3, (d, n) => {
			let burst = 0;
			for (let i = 0; i < n; i++) {
				if (Math.random() < 0.00012) burst = rnd(0.02, 0.12) * sr;
				const on = burst > 0;
				if (on) burst--;
				d[i] = (on ? rnd() * (Math.random() < 0.3 ? 1 : 0.35) : 0) + (Math.random() < 0.0004 ? rnd() * 0.9 : 0) + rnd() * 0.015;
			}
			this._hp(d, 0.2);
			const f = Math.floor(0.2 * sr);
			for (let i = 0; i < f; i++) { const a = i / f; d[i] = d[i] * a + d[n - f + i] * (1 - a); }
		})];

		// Porte qui grince : fondamentale qui hésite, filtrée par une caisse de bois.
		for (let v = 0; v < 2; v++) add('door', this._buf(1.3, (d, n) => {
			let ph = 0;
			const src = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				const t = i / n;
				const f = 95 + 60 * Math.sin(t * 7 + v) + 40 * Math.sin(t * 23) + rnd(-15, 15);
				ph += f / sr;
				if (ph >= 1) ph -= 1;
				src[i] = (ph < 0.05 ? 1 : 0) * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (0.5 + 0.5 * Math.sin(t * 40));
			}
			for (const [f, q] of [[420, 8], [1150, 10], [2400, 12]]) {
				const y = this._bp(src, f, q);
				for (let i = 0; i < n; i++) d[i] += y[i];
			}
			for (let i = n - Math.floor(0.12 * sr); i < n; i++) d[i] += rnd() * 0.3 * Math.exp(-(i - n + 0.12 * sr) / 900);
		}));
		add('locked', this._buf(0.5, (d, n) => {
			for (const t0 of [0, 0.08, 0.15, 0.27, 0.33]) {
				const k = Math.floor(t0 * sr);
				for (let j = 0; k + j < n && j < 4000; j++) {
					const t = j / sr;
					d[k + j] += rnd() * Math.exp(-t / 0.003) + Math.sin(2 * Math.PI * 1300 * t) * 0.3 * Math.exp(-t / 0.03);
				}
			}
		}));
		add('unlock', metal(0.4, [520, 1100, 1900], 1.2, 0.08));
		add('gate', this._buf(3.0, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				lp += 0.02 * (rnd() - lp);
				d[i] = (Math.sin(2 * Math.PI * 55 * t) * 0.3 + Math.sin(2 * Math.PI * 110 * t) * 0.15 + lp * 3) * Math.min(1, t * 3) * Math.min(1, (3 - t) * 2);
				if (Math.random() < 0.0004) for (let j = 0; j < 1500 && i + j < n; j++) d[i + j] += Math.sin(2 * Math.PI * 900 * j / sr) * 0.5 * Math.exp(-j / 300);
			}
		}));
		add('pickup', this._buf(0.3, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				d[i] = rnd() * Math.exp(-t / 0.006) * 0.6 + Math.sin(2 * Math.PI * 160 * t) * Math.exp(-t / 0.05);
			}
		}));
		add('paper', this._buf(0.45, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / n;
				lp += 0.5 * (rnd() - lp);
				d[i] = lp * (0.3 + 0.7 * Math.abs(Math.sin(t * 19))) * Math.sin(Math.PI * t);
			}
		}));
		add('heal', this._buf(0.9, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				lp += 0.6 * (rnd() - lp);
				d[i] = (t > 0.15 ? lp * Math.exp(-(t - 0.15) / 0.25) : 0) + (t < 0.03 ? rnd() * Math.exp(-t / 0.004) : 0);
			}
		}));
		add('swish', this._buf(0.25, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / n;
				lp += (0.05 + 0.4 * Math.sin(Math.PI * t)) * (rnd() - lp);
				d[i] = lp * Math.sin(Math.PI * t);
			}
		}));
		for (let v = 0; v < 3; v++) add('flesh', this._buf(0.25, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				lp += 0.05 * (rnd() - lp);
				d[i] = lp * 5 * Math.exp(-t / 0.04) + rnd() * 0.4 * Math.exp(-t / 0.01) + Math.sin(2 * Math.PI * (90 + v * 20) * t) * Math.exp(-t / 0.05);
			}
		}));
		for (let v = 0; v < 3; v++) add('impact', this._buf(0.3, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				d[i] = rnd() * Math.exp(-t / 0.004) + rnd() * 0.25 * Math.exp(-t / 0.06) * (Math.random() < 0.3 ? 1 : 0);
			}
		}));

		// Grillés : râles graves et rauques.
		for (let v = 0; v < 4; v++) add('groan', this._voice(rnd(1.3, 2.2), rnd(70, 95), rnd(50, 65), [[rnd(400, 600), 6, 1], [rnd(900, 1200), 8, 0.6], [2500, 10, 0.25]], 0.8, 0.35));
		add('alert', this._voice(1.1, 210, 120, [[700, 5, 1], [1200, 6, 0.8], [2800, 8, 0.4]], 1.0, 0.6));
		add('husk_attack', this._voice(0.6, 160, 140, [[650, 5, 1], [1100, 6, 0.7]], 1.2, 0.7));
		add('husk_die', this._voice(1.6, 90, 40, [[350, 5, 1], [800, 6, 0.6]], 1.4, 0.5));
		// Rampeurs : déclics rapides (ils « voient » au son) et cri strident.
		for (let v = 0; v < 3; v++) add('click', this._buf(0.5, (d, n) => {
			const count = 4 + Math.floor(Math.random() * 5);
			let at = 0;
			for (let k = 0; k < count; k++) {
				at += rnd(0.03, 0.08);
				const s = Math.floor(at * sr), f = rnd(2500, 3800);
				for (let j = 0; j < 900 && s + j < n; j++) d[s + j] += Math.sin(2 * Math.PI * f * j / sr) * Math.exp(-j / 90);
			}
		}));
		add('screech', this._voice(0.8, 480, 650, [[1800, 4, 1], [3200, 5, 0.8], [5200, 6, 0.4]], 1.6, 0.9));
		add('skitter_die', this._voice(0.7, 600, 200, [[1500, 4, 1], [3000, 5, 0.6]], 1.8, 0.8));
		add('hurt', this._voice(0.35, 230, 190, [[750, 6, 1], [1250, 7, 0.7], [2900, 8, 0.3]], 0.6, 0.4));
		add('heart', this._buf(0.9, (d, n) => {
			for (const [t0, a] of [[0, 1], [0.22, 0.7]]) {
				const k = Math.floor(t0 * sr);
				for (let j = 0; k + j < n; j++) {
					const t = j / sr;
					d[k + j] += Math.sin(2 * Math.PI * (55 - 30 * t) * t) * Math.exp(-t / 0.06) * a;
				}
			}
		}));
		// Coup de cordes dissonant quand un monstre vous remarque.
		add('stinger', this._buf(2.4, (d, n) => {
			const fs = [523, 554, 740, 784, 1046];
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				let s = 0;
				for (const f of fs) s += ((t * f * (1 + 0.003 * Math.sin(t * 6))) % 1 - 0.5);
				d[i] = s * Math.min(1, t * 60) * Math.exp(-t / 0.7) + rnd() * 0.3 * Math.exp(-t / 0.05);
			}
			this._lp(d, 0.3);
		}));
		add('clang', this._buf(3.5, (d, n) => {
			const fs = [220, 341, 517, 763, 1130];
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				let s = rnd() * Math.exp(-t / 0.01) * 0.5;
				fs.forEach((f, k) => { s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (1.4 / (k + 1))) * 0.3; });
				d[i] = s;
			}
		}));
		add('thud', this._buf(0.6, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				lp += 0.02 * (rnd() - lp);
				d[i] = lp * 8 * Math.exp(-t / 0.12) + Math.sin(2 * Math.PI * 45 * t) * Math.exp(-t / 0.15);
			}
		}));
		add('spark', this._buf(0.4, (d, n) => {
			for (let i = 0; i < n; i++) d[i] = (Math.random() < 0.02 ? rnd() : 0) * Math.exp(-i / n * 4) + rnd() * 0.1 * Math.exp(-i / n * 8);
		}));
		add('blackout', this._buf(1.5, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				d[i] = Math.sin(2 * Math.PI * (100 - 60 * t) * t) * Math.exp(-t / 0.5) * 0.8 + (Math.random() < 0.01 ? rnd() : 0) * Math.exp(-t / 0.2);
			}
		}));

		// The Lineman : arc électrique, charge qui monte, voix énorme.
		for (let v = 0; v < 2; v++) add('arc', this._buf(0.9, (d, n) => {
			let ph = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				ph += (100 + 20 * Math.sin(t * 40)) / sr;
				const buzz = ((ph % 1) < 0.5 ? 1 : -1) * 0.35 * Math.exp(-t / 0.35);
				const crackle = (Math.random() < 0.08 ? rnd() : 0) * Math.exp(-t / 0.25) * 1.4;
				const snap = rnd() * Math.exp(-t / 0.012) * 1.6;
				d[i] = buzz + crackle + snap;
			}
			this._hp(d, 0.25);
		}));
		add('charge', this._buf(1.3, (d, n) => {
			let ph = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr, k = i / n;
				ph += (60 + 380 * k * k) / sr;
				const saw = (ph % 1) * 2 - 1;
				d[i] = saw * 0.45 * k + (Math.random() < 0.02 + 0.1 * k ? rnd() : 0) * 0.7 * k + Math.sin(2 * Math.PI * 50 * t) * 0.2;
			}
		}));
		add('zap', this._buf(0.22, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				d[i] = (Math.random() < 0.25 ? rnd() : 0) * Math.exp(-t / 0.05) + Math.sin(2 * Math.PI * 1800 * t * (1 - t)) * 0.3 * Math.exp(-t / 0.04);
			}
		}));
		add('lm_roar', this._voice(2.2, 62, 44, [[300, 4, 1], [620, 5, 0.8], [1500, 7, 0.35], [2600, 9, 0.15]], 1.3, 0.5));
		add('lm_roar', this._voice(1.8, 75, 50, [[280, 4, 1], [700, 5, 0.7], [1700, 7, 0.3]], 1.5, 0.6));
		add('lm_die', this._voice(3.4, 70, 22, [[260, 4, 1], [560, 5, 0.7], [1300, 7, 0.3]], 1.6, 0.6));
		// Tonnerre : craquement, puis grondement grave qui roule et s'éteint.
		for (let v = 0; v < 3; v++) add('thunder', this._buf(7, (d, n) => {
			let b = 0, l2 = 0;
			const rolls = [0, rnd(0.6, 1.2), rnd(1.6, 2.6), rnd(2.8, 4)];
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				b += 0.02 * (rnd() - b);
				l2 += 0.004 * (b - l2);
				let env = 0;
				for (const r0 of rolls) if (t >= r0) env += Math.exp(-(t - r0) / 1.0) * (r0 ? 0.7 : 1);
				env *= Math.min(1, t / 0.05);
				d[i] = (b * 0.6 + l2 * 9) * env + rnd() * 1.6 * Math.exp(-t / 0.05) * (t < 0.25 ? 1 : 0);
			}
		}));
		add('breaker', this._buf(2.2, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				const t = i / sr;
				lp += 0.03 * (rnd() - lp);
				let s = lp * 6 * Math.exp(-t / 0.08) + Math.sin(2 * Math.PI * 55 * t) * Math.exp(-t / 0.25) * 0.8;
				[180, 410, 870, 1430].forEach((f, k) => { s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (0.9 / (k + 1))) * 0.18; });
				d[i] = s;
			}
		}));

		// Boucles d'ambiance (stéréo pour le vent et le bourdon).
		this.buffers.wind = [this._buf(12, (d, n, c) => {
			let lp = 0, bp = 0, z = 0;
			for (let i = 0; i < n; i++) {
				const t = i / n;
				lp += 0.012 * (rnd() - lp);
				const gust = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t * 3 + c * 0.2)) * Math.sin(2 * Math.PI * t * 7);
				d[i] = lp * (0.6 + gust);
			}
			const whistle = this._bp(d, 700 + c * 90, 18);
			for (let i = 0; i < n; i++) d[i] += whistle[i] * 0.4 * (0.5 + 0.5 * Math.sin(2 * Math.PI * i / n * 2));
			// raccord de boucle
			const f = Math.floor(0.5 * this.sr);
			for (let i = 0; i < f; i++) { const a = i / f; d[i] = d[i] * a + d[n - f + i] * (1 - a); }
			void bp; void z;
		}, 2)];
		this.buffers.drone = [this._buf(10, (d, n, c) => {
			for (let i = 0; i < n; i++) {
				const t = i / this.sr;
				let s = 0;
				for (const [f, a] of [[41.2, 1], [41.9, 0.8], [61.7, 0.5], [87.3, 0.35], [92.5, 0.25]]) {
					const ff = f * (1 + c * 0.004);
					s += ((t * ff) % 1 - 0.5) * a;
				}
				d[i] = s;
			}
			this._lp(d, 0.02);
		}, 2)];
		this.buffers.hum = [this._buf(1, (d, n) => {
			for (let i = 0; i < n; i++) {
				const t = i / this.sr;
				d[i] = Math.sin(2 * Math.PI * 100 * t) * 0.5 + Math.sin(2 * Math.PI * 200 * t) * 0.3 + Math.sin(2 * Math.PI * 300 * t) * 0.2 + ((t * 100) % 1 < 0.02 ? 0.4 : 0) + rnd() * 0.05;
			}
		})];
		this.buffers.fire = [this._buf(4, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				lp += 0.04 * (rnd() - lp);
				d[i] = lp * 2;
				if (Math.random() < 0.0006) for (let j = 0; j < 300 && i + j < n; j++) d[i + j] += rnd() * Math.exp(-j / 40);
			}
		})];
		// Pluie : souffle clair, gouttes qui claquent sur la tôle et le bitume (stéréo, boucle raccordée).
		this.buffers.rain = [this._buf(8, (d, n) => {
			let lp = 0;
			for (let i = 0; i < n; i++) {
				lp += 0.3 * (rnd() - lp);
				d[i] += lp * 0.5;
				if (Math.random() < 0.006) { const a = rnd(0.15, 0.7), w = rnd(6, 30); for (let j = 0; j < 160 && i + j < n; j++) d[i + j] += rnd() * a * Math.exp(-j / w); }
			}
			this._hp(d, 0.06);
			const f = Math.floor(0.4 * this.sr);
			for (let i = 0; i < f; i++) { const a = i / f; d[i] = d[i] * a + d[n - f + i] * (1 - a); }
		}, 2)];
		// Radio de la pièce sûre : accords lents, grésillement.
		this.buffers.radio = [this._buf(16, (d, n) => {
			const chords = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [164.8, 207.7, 246.9]];
			for (let i = 0; i < n; i++) {
				const t = i / this.sr, k = Math.floor(t / 4) % 4, lt = t % 4;
				let s = 0;
				for (const f of chords[k]) s += Math.sin(2 * Math.PI * f * t + Math.sin(2 * Math.PI * 0.3 * t) * 0.5) * 0.3 + Math.sin(2 * Math.PI * f * 2.003 * t) * 0.06;
				s *= Math.min(1, lt * 2) * Math.min(1, (4 - lt) * 2);
				d[i] = s * (0.8 + 0.2 * Math.sin(2 * Math.PI * 5 * t)) + (Math.random() < 0.003 ? rnd() * 0.6 : 0) + rnd() * 0.04;
			}
			this._hp(d, 0.05);
		})];
	}

	_ambience() {
		const ctx = this.ctx;
		const mk = (name, vol) => {
			const s = ctx.createBufferSource();
			s.buffer = this.buffers[name][0];
			s.loop = true;
			const g = ctx.createGain();
			g.gain.value = vol;
			s.connect(g).connect(this.master);
			s.start();
			return g;
		};
		this.windGain = mk('wind', 0.0);
		this.droneGain = mk('drone', 0.0);
		this.rainGain = mk('rain', 0.0);
	}

	// --- lecture ------------------------------------------------------------------

	_chain(name, pos, o) {
		const ctx = this.ctx;
		const list = this.buffers[name];
		if (!list) return null;
		const src = ctx.createBufferSource();
		src.buffer = list[Math.floor(Math.random() * list.length)];
		src.playbackRate.value = (o.rate || 1) * (o.jitter === false ? 1 : rnd(0.94, 1.06));
		src.loop = !!o.loop;
		const g = ctx.createGain();
		g.gain.value = o.vol ?? 1;
		const f = ctx.createBiquadFilter();
		f.type = 'lowpass';
		f.frequency.value = 20000;
		src.connect(f).connect(g);
		let out = g;
		let pan = null;
		if (pos) {
			pan = ctx.createPanner();
			pan.panningModel = 'HRTF';
			pan.distanceModel = 'inverse';
			pan.refDistance = o.ref ?? 2;
			pan.maxDistance = 80;
			pan.rolloffFactor = o.roll ?? 1.2;
			pan.positionX.value = pos.x;
			pan.positionY.value = pos.y ?? 1.2;
			pan.positionZ.value = pos.z;
			g.connect(pan);
			out = pan;
			// étouffé derrière un mur
			if (o.occlude !== false && this.lx !== undefined && !this.los(this.lx, this.lz, pos.x, pos.z)) {
				f.frequency.value = 650;
				g.gain.value *= 0.55;
			}
		}
		out.connect(this.master);
		const send = ctx.createGain();
		send.gain.value = o.rev ?? 0.5;
		out.connect(send).connect(this.send);
		src.start(ctx.currentTime + (o.delay || 0));
		return { src, g, f, pan };
	}

	play(name, pos, o = {}) {
		if (!this.ctx) return null;
		return this._chain(name, pos, o);
	}

	play2d(name, o = {}) {
		if (!this.ctx) return null;
		return this._chain(name, null, o);
	}

	// Boucle placée dans le monde (néon, feu, radio). Renvoie une poignée.
	// Le monde se construit avant le premier clic : la boucle attend alors le démarrage du son.
	loop(name, pos, o = {}) {
		const rec = { name, pos, o, vol: o.vol ?? 1, h: null };
		this.loops.push(rec);
		if (this.ctx) this._startLoop(rec);
		return rec;
	}

	_startLoop(rec) {
		rec.h = this._chain(rec.name, rec.pos, { ...rec.o, vol: rec.vol, loop: true, jitter: false, occlude: false });
	}

	// Appelé à chaque image : oreilles du joueur, mélange dedans/dehors, tension.
	update(cam, indoor, tension, dt) {
		if (!this.ctx) return;
		const L = this.ctx.listener, t = this.ctx.currentTime;
		const p = cam.position;
		const fwd = { x: -Math.sin(cam.rotation.y), z: -Math.cos(cam.rotation.y) };
		this.lx = p.x; this.lz = p.z;
		if (L.positionX) {
			L.positionX.setTargetAtTime(p.x, t, 0.02);
			L.positionY.setTargetAtTime(p.y, t, 0.02);
			L.positionZ.setTargetAtTime(p.z, t, 0.02);
			L.forwardX.setTargetAtTime(fwd.x, t, 0.02);
			L.forwardY.setTargetAtTime(0, t, 0.02);
			L.forwardZ.setTargetAtTime(fwd.z, t, 0.02);
			L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
		} else {
			L.setPosition(p.x, p.y, p.z);
			L.setOrientation(fwd.x, 0, fwd.z, 0, 1, 0);
		}
		this.indoor += (indoor - this.indoor) * Math.min(1, dt * 3);
		this.tension += (tension - this.tension) * Math.min(1, dt * 1.5);
		this.revOutGain.gain.setTargetAtTime(0.55 * (1 - this.indoor), t, 0.1);
		this.revInGain.gain.setTargetAtTime(0.6 * this.indoor, t, 0.1);
		this.windGain.gain.setTargetAtTime(0.16 * (1 - this.indoor * 0.75), t, 0.3);
		this.droneGain.gain.setTargetAtTime(0.05 + 0.22 * this.tension, t, 0.5);
		// dehors la pluie crépite, dedans on ne l'entend plus que sur le toit
		this.rainGain.gain.setTargetAtTime(0.2 * (1 - this.indoor * 0.7), t, 0.3);
		// boucles : étouffement selon les murs (vérifié peu souvent)
		this._occT = (this._occT || 0) - dt;
		if (this._occT <= 0) {
			this._occT = 0.25;
			for (const l of this.loops) {
				if (!l.h || !l.h.f || l.o.occlude === false) continue;
				const ok = this.los(p.x, p.z, l.pos.x, l.pos.z);
				l.h.f.frequency.setTargetAtTime(ok ? 20000 : 700, t, 0.15);
			}
		}
	}

	setLoopVol(rec, v) {
		if (!rec) return;
		rec.vol = v;
		if (rec.h && this.ctx) rec.h.g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
	}
}
