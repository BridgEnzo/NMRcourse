// Étapes 1 à 5 : du petit aimant au spectre
import { COUL, M, plateau, trace, vieSpins, melange } from './monde.js';
import { TAU, GAMMA_H, polarisation, tourne, bloch, basculeMax } from './physique.js';
import { curseur, boutons, choix, note, nb, mot, trait, courbe, point, joue, tais } from './outils.js';
import { nf, col } from '../core.js';

// ------------------------------------------------------------------ 1
const A = { B: 0, m: 0, f: 0 };
const freq = B => { const f = GAMMA_H * B; return f < 0.1 ? nb(f * 1000, 1) + ' kHz' : f < 1000 ? nb(f, 0) + ' MHz' : nb(f / 1000, 2) + ' GHz'; };
export const aimant = {
  id: 'aimant', nom: 'L’aimant', gl: 1, titre: 'Tu es rempli de petits aimants',
  texte: `<p>Six atomes sur dix de ton corps sont des atomes d’hydrogène. Le noyau de chacun, un simple proton, se comporte comme un minuscule aimant : on dit qu’il a un <b>spin</b>. Voici ceux d’une goutte d’eau dans un tube : ils pointent dans tous les sens, et leurs effets s’annulent.</p>
  <p>Allume le gros aimant. Deux choses arrivent : tous les spins se mettent à <b>tourner</b> autour du champ, comme des toupies, et un peu plus d’entre eux penchent du côté du champ. Leur somme n’est plus nulle : c’est la <b class="mm">flèche violette</b>. Toute la RMN consiste à jouer avec elle.</p>`,
  mission: 'Monte le champ jusqu’à celui d’un spectromètre, 9,4 T ou plus.',
  eq: `<div class="eq" data-tex="\\nu_0=\\frac{\\gamma B_0}{2\\pi}"></div><p>La vitesse de rotation ν₀ est proportionnelle au champ B₀. Pour le proton, γ/2π = 42,58 MHz par tesla.</p><p>À 9,4 T et 25 °C, le surplus aligné n’est que de 32 protons par million. Le dessin l’exagère énormément, et ralentit la rotation des centaines de millions de fois. Les spins ne se rangent pas en deux camps « haut » et « bas » : toutes les directions restent présentes.</p>`,
  lien: ['zeeman', 'Spin & Zeeman'],
  vif: () => `\\nu_0=\\frac{\\gamma}{2\\pi}B_0=42{,}577\\times${nf(A.B, A.B && A.B < 0.01 ? 5 : 1)}=${col('ko', A.B && A.B < 0.01 ? nf(GAMMA_H * A.B * 1000, 1) + '\\ \\text{kHz}' : nf(GAMMA_H * A.B, 0) + '\\ \\text{MHz}')}`,
  monte(ok) {
    plateau(['aimant', 'tube', 'spins', 'aim'], { az: 0.36, el: 0.2, l: 5.6, h: 5.9 }); A.m = 0; A.ok = ok;
    A.c = curseur({ id: 'champ', nom: 'Champ de l’aimant', min: 0, max: 28.2, pas: 0.1, val: A.B, fmt: () => nb(A.B, A.B && A.B < 0.01 ? 5 : 1) + ' T', on: v => this.regle(v, 1) });
    boutons([['Terre', 5e-5], ['IRM 3 T', 3], ['Spectromètre 9,4 T', 9.4], ['Géant 28,2 T', 28.2]].map(([nom, v]) => ({ nom, on: () => this.regle(v) })));
    A.n = note(''); this.regle(A.B);
  },
  regle(v, dejaMis) {
    A.B = v; A.c.met(v); if (v >= 9.4) A.ok(`Les protons tournent maintenant ${Math.round(GAMMA_H * v)} millions de fois par seconde.`);
    A.n.innerHTML = v ? `Les protons tournent à <b>${freq(v)}</b>. Surplus aligné : <b>${(polarisation(v) * 1e6).toLocaleString('fr-FR', { maximumSignificantDigits: 2 })}</b> par million.` : 'Aimant éteint : pas de rotation commune, pas de surplus.';
  },
  image(dt) {
    const b = A.B / 28.2, w = [0, 0, -TAU * 0.75 * Math.sqrt(b)]; A.m += (b - A.m) * (1 - Math.exp(-dt / 1.3));
    vieSpins(dt, w, 0.55, Math.min(0.95, b * 1.2), tourne); if (M.ok) M.aim.vers([0, 0, 1], Math.sqrt(A.m) * 1.75);
  },
};

// ------------------------------------------------------------------ 2
const F0 = 0.7, NU1 = 0.09, MHZ = 400 / F0; // visuel (Hz) ↔ affiché (MHz)
const R = { f: 0.45, M: [0, 0, 1], on: false, ph: 0, max: 0, pts: [], fini: false };
export const resonance = {
  id: 'resonance', nom: 'La résonance', gl: 0.68, titre: 'Pousser la balançoire au bon rythme',
  texte: `<p>Pour lire la flèche, il faut la coucher. L’aimant la retient bien trop fort pour la coucher d’un coup. Mais on peut la pousser <b>en rythme</b>, comme une balançoire.</p>
  <p>On envoie donc une onde radio : un tout petit champ tournant, la <b class="cu">flèche cuivre</b>. À la mauvaise fréquence, il pousse un coup dans un sens, un coup dans l’autre, et rien ne se passe. À la bonne, toutes les poussées s’ajoutent.</p>`,
  mission: 'Trouve la fréquence qui couche la flèche à l’horizontale (90°).',
  eq: `<div class="eq" data-tex="\\theta=\\gamma B_1\\,t_p"></div><p>À la résonance, l’angle θ grandit avec la durée t<sub>p</sub> de l’onde. Désaccordée de Δ, l’onde ne peut dépasser un angle limite :</p><div class="eq" data-tex="\\cos\\theta_{\\max}=1-\\frac{2\\nu_1^2}{\\nu_1^2+\\Delta^2}"></div><p>La résonance est dessinée beaucoup trop large. En vrai, elle est si fine qu’un écart d’un millionième se voit.</p>`,
  lien: ['impulsion', 'Impulsion'],
  vif: () => { const a = Math.acos(Math.max(-1, Math.min(1, R.M[2]))) * 180 / Math.PI; return `\\Delta=\\nu_{\\text{onde}}-\\nu_0=${R.fini ? nf((R.f - F0) * MHZ, 0) : '\\text{?}'}\\ \\text{MHz}\\qquad${col('km', '\\theta=' + nf(a, 0) + '^\\circ')}`; },
  monte(ok) {
    plateau(['tube', 'spins', 'aim', 'b1', 'trace', 'bobine'], { az: 0.5, el: 0.3, l: 3.4, h: 4.1 }); melange(0.9); R.M = [0, 0, 1]; R.on = false; R.ok = ok; trace(null);
    curseur({ id: 'frf', nom: 'Fréquence de l’onde', min: 0.2, max: 1.2, pas: 0.005, val: R.f, fmt: v => Math.round(v * MHZ) + ' MHz', on: v => { R.f = v; } });
    const [b] = boutons([{ nom: 'Maintenir pour émettre', fort: 1 }, { nom: 'Effacer les essais', on: () => { R.pts = []; } }]);
    const deb = () => { if (R.on) return; R.M = [0, 0, 1]; R.max = 0; R.on = true; trace(null); b.classList.add('actif'); };
    const fin = () => { if (!R.on) return; R.on = false; b.classList.remove('actif'); if (R.max > 0.02) R.pts.push([R.f, R.max]); };
    b.dataset.maintenir = 1; b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); deb(); });
    for (const n of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(n, fin);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); deb(); } }); b.addEventListener('keyup', fin); R.fin = fin;
    R.n = note('L’aimant est réglé sur 9,4 T. À quelle vitesse tournent les protons, déjà ?');
  },
  quitte() { R.on = false; },
  image(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.01));
    for (let k = 0; k < n; k++) {
      const h = dt / n, w = [0, 0, -TAU * F0]; if (R.on) { R.ph -= TAU * R.f * h; w[0] = -TAU * NU1 * Math.cos(R.ph); w[1] = -TAU * NU1 * Math.sin(R.ph); }
      bloch(R.M, w, h, R.on ? {} : { T1: 2.5, T2: 1.8 }); vieSpins(h, w, R.on ? 0 : 0.4, 0.9, tourne);
      if (R.on) { R.max = Math.max(R.max, Math.acos(Math.max(-1, Math.min(1, R.M[2])))); trace(R.M, 1.6); }
    }
    const a = Math.round(R.max * 180 / Math.PI);
    if (R.on) { R.n.textContent = `Bascule atteinte : ${a}°.` + (a >= 88 ? ' Elle est couchée.' : ''); if (a >= 88) R.ok('Trouvé : 400 MHz, exactement la vitesse de rotation des protons. C’est ça, la « résonance ».'), R.fini = true; }
    if (!M.ok) return; M.aim.vers(R.M, 1.6); M.b1.vers([Math.cos(R.ph), Math.sin(R.ph), 0], R.on ? 1.15 : 0);
  },
  plan(g, w, h) {
    const L = 46, b = h - 28, t = 24, X = f => L + (f - 0.2) * (w - L - 16), Y = a => b - a / Math.PI * (b - t);
    mot(g, 'Bascule maximale de chaque essai', 14, 16, COUL.encre, 'left', 15, 600);
    for (const d of [0, 90, 180]) { trait(g, L, Y(d * Math.PI / 180), w - 16, Y(d * Math.PI / 180), undefined, 1, d === 90 ? [4, 4] : []); mot(g, d + '°', L - 8, Y(d * Math.PI / 180) + 5, COUL.sourd, 'right', 13); }
    for (const m of [200, 300, 400, 500, 600]) mot(g, m, X(m / MHZ), h - 8, COUL.sourd, 'center', 13); mot(g, 'MHz', w - 14, h - 8, COUL.sourd, 'right', 13);
    if (R.fini) courbe(g, 240, k => { const f = 0.2 + k / 240; return [X(f), Y(basculeMax(NU1, f - F0))]; }, COUL.sourd, 1.5);
    trait(g, X(R.f), t, X(R.f), b, COUL.cuivre, 2); R.pts.forEach(([f, a]) => point(g, X(f), Y(a), COUL.mag)); if (R.on) point(g, X(R.f), Y(R.max), COUL.mag, 7);
  },
};

// ------------------------------------------------------------------ 3
const S = { M: [0, 0, 1], T2: 4, imp: 0, ph: 0, s: [], t: 0, premier: true };
const FS = 0.6;
export const signal = {
  id: 'signal', nom: 'Le signal', gl: 0.66, titre: 'La bobine écoute les noyaux',
  texte: `<p>La flèche couchée continue de tourner. Or un aimant qui tourne devant une bobine y crée un courant : c’est le principe de la dynamo de vélo. Les <b class="cu">boucles de cuivre</b> captent donc un signal qui oscille au rythme des noyaux.</p>
  <p>Puis il s’éteint : les spins perdent peu à peu leur accord. Ce signal qui meurt s’appelle la <b>FID</b>. C’est la seule chose que mesure un appareil de RMN ou d’IRM ; tout le reste est du calcul.</p>`,
  mission: 'Envoie une impulsion, puis écoute le signal.',
  eq: `<div class="eq" data-tex="s(t)=M_0\\cos(2\\pi\\nu_0t)\\;e^{-t/T_2}"></div><p>T₂ est le temps au bout duquel il reste 37 % du signal : quelques secondes pour de l’eau pure, quelques dizaines de millisecondes dans un muscle.</p><p>Le son n’est pas une métaphore. Le spectromètre soustrait la fréquence de l’onde radio, et l’écart qui reste tombe dans les sons audibles.</p>`,
  lien: ['fid', 'Précession & FID'],
  vif: () => `s(t)=\\cos(2\\pi\\nu t)\\,e^{-t/T_2}=${col('km', nf(S.M[1]))}\\qquad e^{-t/T_2}=${nf(Math.hypot(S.M[0], S.M[1]))}`,
  monte(ok) {
    plateau(['tube', 'spins', 'aim', 'bobine', 'trace'], { az: 0.35, el: 0.32, l: 3.7, h: 4 }); melange(0.9); S.M = [0, 0, 1]; S.s = []; S.t = 0; S.ok = ok; trace(null);
    boutons([{ nom: 'Impulsion 90°', fort: 1, on: () => this.tire() }, { nom: 'Écouter la FID', on: () => { joue([[440, 1]], S.T2 / 6, 3); S.ecoute = 1; if (S.tir) S.ok('Tu viens d’entendre des noyaux d’hydrogène, ou plutôt leur équation.'); } }]);
    curseur({ id: 't2', nom: 'Durée de vie du signal, T₂', min: 1, max: 9, pas: 0.1, val: S.T2, fmt: v => nb(v) + ' s', on: v => { S.T2 = v; } });
    this.tire();
    S.tir = 0;
  },
  quitte: tais,
  tire() { S.M = [0, 0, 1]; S.imp = 0.5; S.tir = 1; trace(null); if (S.ecoute && S.ok) S.ok('Tu viens d’entendre des noyaux d’hydrogène, ou plutôt leur équation.'); },
  image(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const w = [0, 0, -TAU * FS]; S.ph -= TAU * FS * h; const im = S.imp > 0; if (im) { const e = Math.min(h, S.imp); w[0] = -TAU * 0.5 * Math.cos(S.ph) * e / h; w[1] = -TAU * 0.5 * Math.sin(S.ph) * e / h; S.imp -= h; }
      bloch(S.M, w, h, im ? {} : { T1: S.T2 * 1.6, T2: S.T2 }); vieSpins(h, w, im ? 0 : 1 / S.T2, 0.9, tourne); if (Math.hypot(S.M[0], S.M[1]) > 0.04) trace(S.M, 1.6);
      S.t += h; S.s.push([S.t, S.M[1]]);
    }
    while (S.s.length && S.t - S.s[0][0] > 12) S.s.shift();
    if (M.ok) { M.aim.vers(S.M, 1.6); M.cuivreBobine.emissive.set(COUL.cuivre); M.cuivreBobine.emissiveIntensity = Math.abs(S.M[1]) * 0.9; }
  },
  plan(g, w, h) {
    const m = h / 2 + 8, a = h / 2 - 26, X = t => w - 22 - (S.t - t) / 12 * (w - 34); mot(g, 'Courant dans la bobine', 14, 16, COUL.encre, 'left', 15, 600); trait(g, 12, m, w - 12, m);
    if (S.s.length > 1) { courbe(g, S.s.length - 1, k => [X(S.s[k][0]), m - S.s[k][1] * a], COUL.cuivre, 2.4); point(g, X(S.t), m - S.M[1] * a, COUL.mag, 6); }
  },
};

// ------------------------------------------------------------------ 4
const E = { t: 0, ph: [], rot: 0, axe: 0, s: [], p: [], bas: false, dur: 14 };
const DEC = Array.from({ length: 41 }, (_, k) => { const u = (k - 20) / 20; return 0.3 * u * (0.55 + 0.45 * u * u); });
export const echo = {
  id: 'echo', nom: 'L’écho', gl: 0.68, titre: 'Rembobiner le désordre',
  texte: `<p>L’aimant n’est jamais parfait : ici ou là dans le tube, le champ est un peu plus fort. Les spins y tournent plus vite et prennent de l’avance (<b class="co">corail</b>) ; ailleurs, ils traînent (<b class="ci">bleu</b>). L’éventail s’ouvre et le signal disparaît.</p>
  <p>Perdu ? Non. Une impulsion de 180° retourne l’éventail comme une crêpe : les rapides se retrouvent <b>derrière</b> les lents, et les rattrapent. Comme des coureurs à qui on crie « demi-tour ! » : ils repassent tous la ligne de départ en même temps.</p>`,
  mission: 'Laisse le signal s’éteindre, puis fais-le renaître avec un 180°.',
  eq: `<div class="eq" data-tex="\\tau\\;-\\;180^\\circ\\;-\\;\\tau\\quad\\Rightarrow\\quad\\text{écho à }2\\tau"></div><p>L’avance prise, 2πΔ·τ, change de signe, puis se compense pendant le second τ. Seule la perte irréversible e<sup>−2τ/T₂</sup> reste : c’est ainsi qu’on mesure le vrai T₂. Beaucoup d’images d’IRM utilisent des échos de spin.</p>`,
  lien: ['echo', 'Écho de spin'],
  vif: () => `t=${nf(E.t, 1)}\\ \\text{s}\\qquad ${E.p.length === 1 ? `2\\tau=${nf(2 * E.p[0], 1)}\\ \\text{s}\\qquad ` : ''}${col('km', '|M_{xy}|=' + nf(E.am || 0))}`,
  monte(ok) {
    plateau(['even', 'plan', 'aim'], { az: 0.55, el: 0.62, l: 3.9, h: 3 }); E.ok = ok;
    boutons([{ nom: 'Retourner de 180°', fort: 1, on: () => { if (E.rot > 0 || E.t >= E.dur) return; E.rot = 1; E.p.push(E.t); E.n.textContent = 'Les plus rapides sont maintenant derrière. Attends qu’ils rattrapent les autres.'; if (E.am < 0.35) E.bas = true; } }, { nom: 'Recommencer', on: () => this.zero() }]);
    E.n = note(''); this.zero();
  },
  zero() { E.t = 0; E.ph = DEC.map(() => 0); E.s = []; E.p = []; E.rot = 0; E.bas = false; E.am = 1; E.n.textContent = 'Regarde l’éventail s’ouvrir, puis retourne-le quand tu veux.'; },
  image(dt) {
    if (E.rot > 0) { E.rot -= dt / 0.6; if (E.rot <= 0) { E.rot = 0; E.ph = E.ph.map(p => -p); } } else if (E.t < E.dur) { E.t += dt * 0.9; E.ph = E.ph.map((p, k) => p - TAU * DEC[k] * dt * 0.9); }
    const a = E.rot > 0 ? Math.PI * (1 - E.rot) : 0, r = Math.exp(-E.t / 22), ca = Math.cos(a), sa = Math.sin(a), v = [0, 0, 0];
    E.ph.forEach((p, k) => { const y = Math.sin(p), d = [Math.cos(p), y * ca, y * sa]; d.forEach((c, i) => { v[i] += c / 41; }); if (M.ok) M.even.dir[k] = d; });
    E.am = Math.hypot(...v) * r; if (!E.rot) { const l = E.s[E.s.length - 1]; if (!l || E.t - l[0] > 0.02) E.s.push([E.t, E.am]); }
    if (E.bas && E.am > 0.6 && !E.rot) E.ok(`Écho ! Le signal est revenu à ${Math.round(E.am * 100)} %, à deux fois le délai d’attente.`);
    if (!E.p.length && E.am < 0.2) E.n.textContent = 'Le signal a disparu, mais chaque spin tourne toujours. Retourne-les.'; if (E.t >= E.dur) E.n.textContent = 'Terminé. Recommence avec un autre délai, ou plusieurs 180° à la suite.';
    if (M.ok) { M.even.maj(); M.aim.vers(v, 1.7 * r); }
  },
  plan(g, w, h) {
    const L = 14, b = h - 14, t = 26, X = s => L + s / E.dur * (w - 28), Y = a => b - a * (b - t); mot(g, 'Intensité du signal', 14, 16, COUL.encre, 'left', 15, 600); trait(g, L, b, w - 14, b);
    for (const p of E.p) { trait(g, X(p), t, X(p), b, COUL.encre, 1.5, [4, 4]); mot(g, '180°', X(p) + 5, t + 10, COUL.encre, 'left', 13); }
    if (E.p.length === 1 && 2 * E.p[0] < E.dur) { const x = X(2 * E.p[0]); trait(g, x, t + 18, x, b, COUL.mag, 1.2, [2, 4]); mot(g, 'écho attendu', Math.max(x, X(E.p[0]) + 82), t + 10, COUL.mag, 'center', 13); }
    if (E.s.length > 1) { courbe(g, E.s.length - 1, k => [X(E.s[k][0]), Y(E.s[k][1])], COUL.mag, 2.6, b); const l = E.s[E.s.length - 1]; point(g, X(l[0]), Y(l[1]), COUL.mag, 6); }
  },
};

// ------------------------------------------------------------------ 5
const NOTES = [[2, 1, 'grave'], [3.1, 0.75, 'moyenne'], [4.7, 0.5, 'aiguë']], TF = 4, NT = 700;
const F = { f: 0.6, on: [1, 1, 1], vu: new Uint8Array(301), auto: false };
const st = t => NOTES.reduce((a, [f, m], k) => a + (F.on[k] ? m * Math.cos(TAU * f * t) : 0), 0) * Math.exp(-t / 1.8);
let TFm = [], som = [];
function calc() { som = Array.from({ length: NT + 1 }, (_, k) => st(k / NT * TF)); TFm = Array.from({ length: 301 }, (_, j) => tf(j / 50)); }
function tf(f) { let a = 0, b = 0; for (let k = 0; k <= NT; k++) { const p = TAU * f * k / NT * TF; a += som[k] * Math.cos(p); b -= som[k] * Math.sin(p); } return [a / NT, b / NT]; }
export const fourier = {
  id: 'fourier', nom: 'Fourier', gl: 0, titre: 'Retrouver les notes d’un accord',
  texte: `<p>Une molécule contient plusieurs sortes d’hydrogènes, qui tournent à des vitesses un peu différentes. La bobine les entend <b>tous à la fois</b>, comme un accord de piano. Comment retrouver chaque note ?</p>
  <p>L’astuce : enrouler le signal autour d’un point, à une vitesse d’essai. En général la pelote est bien ronde, et son <b class="co">centre</b> reste au milieu. Mais si la vitesse d’essai est celle d’une note, tout s’empile du même côté et le centre s’écarte. On note cet écart pour chaque vitesse : c’est le <b>spectre</b>.</p>`,
  mission: 'Balaie toutes les vitesses et trouve les trois notes.',
  eq: `<div class="eq" data-tex="S(f)=\\int_0^\\infty s(t)\\,e^{-i2\\pi ft}\\,dt"></div><p>Le facteur e<sup>−2iπft</sup> est l’enroulement ; l’intégrale calcule le centre de la pelote. Plus un signal dure, plus son pic est fin : la largeur à mi-hauteur vaut 1/(πT₂).</p>`,
  lien: ['fourier', 'Transformée de Fourier'],
  vif: () => `S(f)=\\int s(t)\\,e^{-i2\\pi ft}dt\\qquad S(${nf(F.f)})=${col('ko', nf(tf(F.f)[0], 3))}`,
  monte(ok) {
    plateau([], {}); F.ok = ok; F.vu.fill(0); F.auto = false; calc();
    F.c = curseur({ id: 'essai', nom: 'Vitesse d’enroulement', min: 0, max: 6, pas: 0.02, val: F.f, fmt: v => nb(v, 2) + ' tours/s', on: v => { F.auto = false; this.va(v); } });
    boutons([{ nom: 'Balayer tout seul', fort: 1, on: () => { this.va(0); F.auto = true; } }, { nom: 'Écouter l’accord', on: () => joue(NOTES.filter((n, k) => F.on[k]).map(([f, a]) => [f * 110, a]), 0.8) }]);
    const b = boutons(NOTES.map(([, , n], k) => ({ nom: 'Note ' + n, on: () => { F.on[k] ^= 1; b[k].setAttribute('aria-pressed', !!F.on[k]); calc(); } })), 'bascule'); b.forEach((x, k) => x.setAttribute('aria-pressed', !!F.on[k]));
  },
  quitte: tais,
  va(v) { const a = Math.round(F.f * 50), b = Math.round(v * 50); if (Math.abs(a - b) < 60) for (let k = Math.min(a, b); k <= Math.max(a, b); k++) F.vu[k] = 1; F.vu[b] = 1; F.f = v; F.c.met(v); if (NOTES.every(([f], k) => !F.on[k] || F.vu[Math.round(f * 50)]) && F.on.some(x => x)) F.ok('Trois pics, donc trois notes. La hauteur dit combien de noyaux chantent chacune.'); },
  image(dt) { if (F.auto) { const v = Math.min(6, F.f + dt * 0.75); this.va(v); if (v >= 6) F.auto = false; } },
  plan(g, w, h) {
    const hb = h * 0.56, r = Math.min(hb / 2 - 20, w * 0.23), cx = r + 18, cy = hb / 2 + 8, A2 = r / 2.25, x1 = cx + r + 26, x2 = w - 14;
    g.strokeStyle = 'rgba(168,196,195,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    mot(g, 'Signal enroulé', 14, 17, COUL.encre, 'left', 15, 600); mot(g, 'Signal capté', x1, 17, COUL.encre, 'left', 15, 600);
    courbe(g, NT, k => { const p = -TAU * F.f * k / NT * TF, s = som[k] * A2; return [cx + s * Math.cos(p), cy - s * Math.sin(p)]; }, COUL.ciel, 1.3);
    const c = tf(F.f), gx = cx + c[0] * A2 * 7, gy = cy - c[1] * A2 * 7; trait(g, cx, cy, gx, gy, COUL.corail, 3); point(g, gx, gy, COUL.corail, 7);
    trait(g, x1, cy, x2, cy); if (F.f > 0.05) for (let k = 0; k <= TF * F.f; k++) { const x = x1 + k / (TF * F.f) * (x2 - x1); trait(g, x, cy - r * 0.8, x, cy + r * 0.8, 'rgba(255,127,94,.4)', 1); }
    courbe(g, NT, k => [x1 + k / NT * (x2 - x1), cy - som[k] * A2 * 0.9], COUL.ciel, 1.8);
    const b = h - 26, t = hb + 26, X = f => 16 + f / 6 * (w - 32), Y = v => b - Math.max(-0.02, v) / 0.24 * (b - t); mot(g, 'Spectre : écart du centre pour chaque vitesse', 14, hb + 16, COUL.encre, 'left', 15, 600); trait(g, 16, b, w - 16, b);
    for (let k = 0; k <= 6; k++) mot(g, k, X(k), h - 7, COUL.sourd, 'center', 13);
    let d = -1; for (let k = 0; k <= 301; k++) { if (k < 301 && F.vu[k]) { if (d < 0) d = k; } else if (d >= 0) { const o = d, n = k - 1 - d; if (n > 0) courbe(g, n, j => [X((o + j) / 50), Y(TFm[o + j][0])], COUL.corail, 2.4, b); d = -1; } }
    point(g, X(F.f), Y(TFm[Math.round(F.f * 50)][0]), COUL.encre, 6);
  },
};
