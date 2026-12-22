// Étapes 9 et 10 : du spectre à l'image
import { COUL, M, plateau } from './monde.js';
import { TAU, NI, TISSUS, signalTissu, fantome, fft2 } from './physique.js';
import { curseur, boutons, choix, note, nb, mot, trait, courbe } from './outils.js';
import { nf, col } from '../core.js';

// ------------------------------------------------------------------ 9
const G = { g: 0 };
export const gradient = {
  id: 'gradient', nom: 'Le gradient', gl: 0.58, titre: 'Transformer la fréquence en position',
  texte: `<p>Trois tubes d’eau pure. Même molécule, même champ, même fréquence : le spectre ne montre qu’un seul pic, et rien ne dit où sont les tubes.</p>
  <p>L’idée de l’IRM tient en une phrase : <b>rendre le champ volontairement inégal</b>. S’il augmente de gauche à droite, l’eau de droite tourne plus vite que celle de gauche. La fréquence devient une adresse, et le spectre devient une <b>photo</b> des tubes vus de profil.</p>`,
  mission: 'Incline le champ jusqu’à séparer les trois tubes.',
  eq: `<div class="eq" data-tex="\\nu(x)=\\frac{\\gamma}{2\\pi}\\,(B_0+G\\,x)"></div><p>G est le gradient. Avec 10 mT/m, deux points distants d’un centimètre diffèrent de 4,3 kHz. Le claquement si bruyant d’une IRM, ce sont les bobines de gradient qui vibrent quand on les allume et qu’on les éteint.</p>`,
  lien: ['gradients', 'Gradients de champ'],
  vif: () => `\\Delta\\nu=\\frac{\\gamma}{2\\pi}\\,G\\,\\Delta x\\qquad 1\\ \\text{cm}\\to 42{,}577\\times${nf(G.g, 1)}\\times0{,}01=${col('ko', nf(0.42577 * G.g) + '\\ \\text{kHz}')}`,
  monte(ok) {
    G.ok = ok; plateau(['gradient'], { az: 0.12, el: 0.22, l: 5.4, h: 3.5 });
    curseur({ id: 'grad', nom: 'Gradient de champ', min: 0, max: 20, pas: 0.2, val: G.g, fmt: v => nb(v) + ' mT/m', on: v => { G.g = v; G.n.innerHTML = this.dit(); if (v >= 8) G.ok('Trois bosses, trois tubes : leur place, leur largeur, et même leur forme ronde.'); } });
    G.n = note(this.dit());
  },
  dit: () => G.g < 0.3 ? 'Champ uniforme : tout le monde tourne à la même vitesse.' : `D’un bord à l’autre du dessin (8 cm), les fréquences s’étalent sur <b>${nb(42.577 * G.g * 0.08, 1)} kHz</b>.`,
  image() { if (M.ok) M.champ.forEach((f, k) => f.vers([0, 0, 1], 1.35 + (k - 6) / 6 * G.g / 20 * 0.95)); },
  plan(g, w, h) {
    const b = h - 26, t = 28, E = 40, X = f => w / 2 + f / E * (w / 2 - 16), hz = 42.577 * G.g * 0.02, lw = 0.55, T = [[-1.5, 0.5, COUL.ciel], [0.25, 0.34, COUL.corail], [1.5, 0.22, COUL.mousse]]; // 1 unité = 2 cm
    const pr = (f, [x, r]) => { let s = 0; for (let i = 0; i < 40; i++) { const u = (i + 0.5) / 20 - 1, d = (f - hz * (x + u * r)) / lw; s += r * r * Math.sqrt(1 - u * u) / (1 + d * d); } return s; };
    mot(g, 'Spectre', 14, 17, COUL.encre, 'left', 15, 600); trait(g, 14, b, w - 14, b); for (let k = -30; k <= 30; k += 10) mot(g, String(k).replace('-', '−'), X(k), h - 7, COUL.sourd, 'center', 13); mot(g, 'kHz', w - 14, h - 7, COUL.sourd, 'right', 13);
    const n = w, tot = [], par = T.map(() => []); let m = 0; for (let k = 0; k <= n; k++) { const f = (k / n * 2 - 1) * E; let s = 0; T.forEach((o, i) => { const v = pr(f, o); par[i].push(v); s += v; }); tot.push(s); m = Math.max(m, s); }
    T.forEach((o, i) => courbe(g, n, k => [X((k / n * 2 - 1) * E), b - par[i][k] / m * (b - t)], o[2], 1.5, b)); courbe(g, n, k => [X((k / n * 2 - 1) * E), b - tot[k] / m * (b - t)], COUL.encre, 2);
  },
};

// ------------------------------------------------------------------ 10
const I = { TR: 500, TE: 15, n: 0, zone: 'tout', joue: true, pt: null, sale: true };
const PRE = { t1: [500, 15], t2: [4000, 100], dp: [4000, 15] };
let carte, kr, ki, img, ci, ck, ordre, kmax;
const canv = () => { const c = document.createElement('canvas'); c.width = c.height = NI; return c; };
export const irm = {
  id: 'irm', nom: 'L’IRM', gl: 0, titre: 'Fabriquer une image avec des ondes',
  texte: `<p>Avec des gradients dans les deux directions, chaque écho mesure une <b>ligne</b> du tableau de gauche, l’<b>espace k</b>. Ce n’est pas une photo : chaque case dit combien l’image contient d’une certaine <b>rayure</b>. Touche une case pour voir la sienne.</p>
  <p>En additionnant toutes les rayures, l’image apparaît, d’abord floue puis nette. Et en changeant deux délais, on choisit ce qui brille : la graisse, l’eau, ou la <b>lésion</b> cachée dans cette tête simulée.</p>`,
  mission: 'Trouve le réglage qui fait briller la lésion.',
  eq: `<div class="eq" data-tex="S=\\rho\\,\\bigl(1-e^{-T_R/T_1}\\bigr)\\,e^{-T_E/T_2}"></div><p>TR est le temps entre deux impulsions, TE le délai de l’écho. Un TE long ne garde que les tissus où l’eau est libre, au T₂ long. C’est le cas d’un œdème : il brille « en T2 ».</p><div class="eq" data-tex="\\text{image}(x,y)=\\sum_{k_x,k_y}S(k_x,k_y)\\,e^{i2\\pi(k_xx+k_yy)}"></div><p>L’image est réellement recalculée par transformée de Fourier, en 128 × 128, à partir des lignes acquises. Tête dessinée pour l’exemple, T₁ et T₂ typiques à 1,5 T : ce n’est pas une image médicale.</p>`,
  lien: ['rmn2d', 'RMN 2D'],
  vif: () => `S_{\\text{lésion}}=0{,}86\\,\\bigl(1-e^{-${I.TR}/1300}\\bigr)e^{-${I.TE}/220}=${col('ko', nf(signalTissu(TISSUS[5], I.TR, I.TE)))}`,
  monte(ok) {
    plateau([], {}); I.ok = ok; if (!carte) { carte = fantome(); ci = canv(); ck = canv(); ordre = Array.from({ length: NI }, (_, k) => NI / 2 + (k % 2 ? -(k + 1) / 2 : k / 2)); ordre = ordre.map(v => Math.max(0, Math.min(NI - 1, v))); }
    I.n = 0; I.joue = true;
    I.p = choix('Contraste', [['t1', 'T1'], ['t2', 'T2'], ['dp', 'Densité']], 't1', v => { [I.TR, I.TE] = PRE[v]; I.a.met(I.TR); I.b.met(I.TE); this.k(); this.verif(); });
    I.a = curseur({ id: 'tr', nom: 'Répétition, TR', min: 100, max: 5000, pas: 50, val: I.TR, fmt: v => v + ' ms', on: v => { I.TR = v; I.p.met(); this.k(); this.verif(); } });
    I.b = curseur({ id: 'te', nom: 'Écho, TE', min: 5, max: 200, pas: 5, val: I.TE, fmt: v => v + ' ms', on: v => { I.TE = v; I.p.met(); this.k(); this.verif(); } });
    I.l = curseur({ id: 'lignes', nom: 'Lignes acquises', min: 0, max: NI, pas: 1, val: 0, fmt: v => v + ' / 128', on: v => { I.n = v; I.joue = false; I.sale = true; this.verif(); } });
    choix('Partie utilisée', [['tout', 'Tout'], ['centre', 'Centre seul'], ['bords', 'Bords seuls']], I.zone, v => { I.zone = v; I.sale = true; }); boutons([{ nom: 'Relancer l’acquisition', fort: 1, on: () => { I.n = 0; I.joue = true; } }]);
    I.t = note(''); this.k(); this.verif();
  },
  k() { const s = TISSUS.map(t => signalTissu(t, I.TR, I.TE)); kr = Float64Array.from(carte, t => s[t]); ki = new Float64Array(NI * NI); fft2(kr, ki, -1); kmax = 0; for (let q = 0; q < kr.length; q++) kmax = Math.max(kmax, Math.hypot(kr[q], ki[q])); I.sale = true; },
  verif() {
    const s = t => signalTissu(TISSUS[t], I.TR, I.TE), sec = Math.round(I.TR * NI / 1000), r = s(5) / s(4); I.t.innerHTML = `Durée réelle de cet examen : <b>${Math.floor(sec / 60)} min ${String(sec % 60).padStart(2, '0')} s</b>. La lésion brille <b>${nb(r)} fois</b> comme la matière blanche.`;
    if (r > 1.9 && s(5) > 0.12 && I.n >= 100) I.ok('La lésion ressort. Avec un TE long, seuls les tissus riches en eau libre brillent encore.');
  },
  image(dt) { if (I.joue) { I.n = Math.min(NI, I.n + dt * 24); I.l.met(Math.floor(I.n)); I.sale = true; if (I.n >= NI) { I.joue = false; this.verif(); } } },
  calcule() {
    const re = new Float64Array(NI * NI), im = new Float64Array(NI * NI), a = new Uint8Array(NI), n = Math.floor(I.n), dk = new ImageData(NI, NI); for (let k = 0; k < n; k++) a[ordre[k]] = 1;
    for (let j = 0; j < NI; j++) for (let i = 0; i < NI; i++) { const q = j * NI + i, r = Math.hypot(i - 64, j - 64), ok = a[j] && (I.zone === 'tout' || (I.zone === 'centre') === (r < 11)); if (ok) { re[q] = kr[q]; im[q] = ki[q]; } const v = ok ? Math.max(0, 1 + Math.log10(Math.hypot(kr[q], ki[q]) / kmax + 1e-9) / 3.6) ** 1.3 : 0; dk.data.set([20 + 235 * v, 62 + 165 * v, 68 + 135 * v, 255], q * 4); }
    ck.getContext('2d').putImageData(dk, 0, 0); fft2(re, im, 1); const di = new ImageData(NI, NI), v = new Float64Array(re.length); let m = 1e-9; for (let q = 0; q < v.length; q++) { v[q] = Math.hypot(re[q], im[q]); m = Math.max(m, v[q]); }
    for (let q = 0; q < v.length; q++) { const x = Math.min(1, v[q] / m * 1.05) * 255; di.data.set([x, x, x, 255], q * 4); } ci.getContext('2d').putImageData(di, 0, 0); I.sale = false;
  },
  cadre(w, h) { const c = Math.min((w - 40) / 2, h - 118, 520), x = (w - 2 * c - 12) / 2; return { c, x, y: 28, x2: x + c + 12 }; },
  glisse(x, y, w, h) { const { c, x: a, y: b } = this.cadre(w, h), i = Math.floor((x - a) / c * NI), j = Math.floor((y - b) / c * NI); I.pt = i >= 0 && j >= 0 && i < NI && j < NI ? [i, j] : null; },
  lache() { I.pt = null; },
  plan(g, w, h) {
    if (I.sale) this.calcule(); const { c, x, x2, y } = this.cadre(w, h); mot(g, 'Espace k, mesuré', x, 18, COUL.encre, 'left', 15, 600); mot(g, I.pt ? 'Rayure de cette case' : 'Image calculée', x2, 18, I.pt ? COUL.corail : COUL.encre, 'left', 15, 600);
    g.imageSmoothingEnabled = true; g.drawImage(ck, x, y, c, c);
    if (I.pt) { const [i, j] = I.pt, kx = i - 64, ky = j - 64, p = document.createElement('canvas'); p.width = p.height = NI; const d = new ImageData(NI, NI), ph = Math.atan2(ki[j * NI + i], kr[j * NI + i]); for (let b = 0; b < NI; b++) for (let a = 0; a < NI; a++) { const v = 128 + 110 * Math.cos(TAU * (kx * (a - 64) + ky * (b - 64)) / NI + ph); d.data.set([v, v, v, 255], (b * NI + a) * 4); } p.getContext('2d').putImageData(d, 0, 0); g.drawImage(p, x2, y, c, c); g.strokeStyle = COUL.corail; g.lineWidth = 2; g.beginPath(); g.arc(x + (i + 0.5) / NI * c, y + (j + 0.5) / NI * c, 8, 0, TAU); g.stroke(); } else g.drawImage(ci, x2, y, c, c);
    // l'écho mesuré : la ligne en cours de l'espace k
    const n = Math.floor(I.n), l = n ? ordre[Math.min(NI - 1, n - 1)] : 64, yl = y + (l + 0.5) / NI * c; if (I.joue) trait(g, x, yl, x + c, yl, COUL.corail, 2);
    const y0 = y + c + 22, m = (y0 + h) / 2 + 4, am = Math.max(8, (h - y0) / 2 - 16); let mx = 1e-9; for (let i = 0; i < NI; i++) mx = Math.max(mx, Math.abs(kr[l * NI + i])); mot(g, n ? `Écho n° ${n} : il remplit une ligne` : 'En attente du premier écho', x, y0 - 2, COUL.encre, 'left', 15, 600);
    if (n) courbe(g, NI - 1, i => [x + i / (NI - 1) * (2 * c + 12), m - kr[l * NI + i] / mx * am], COUL.corail, 1.7);
  },
};
