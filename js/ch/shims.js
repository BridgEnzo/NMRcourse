// Partie « L'appareil » : atelier de shims. Le champ, la bobine et la raie viennent du même calcul (appareil/champ.js).
import { M, T, COUL, creer, accroche, dessine, cible, coupeVue, nouvelleScene } from '../decouvrir/monde.js';
import { $, curseur, boutons, choix, vers, nb, toile, mot, trait, courbe } from '../decouvrir/outils.js';
import { SHIMS, POINTS, BOBINES, RAYON, LN, carte, raie, largeur } from '../appareil/champ.js';
import { selle, spireS, matS } from '../appareil/pieces.js';
import { tex, nf, col as colTex } from '../core.js';
import { blocMission, marqueMission } from './decouvrir.js';

const N3 = 1300, W = 30, DIT = {
  z: 'Un défaut en Z élargit la raie des deux côtés, symétriquement. Deux boucles de courants opposés le corrigent.',
  z2: 'Un défaut en Z² étire la raie d’un seul côté : le haut et le bas du tube se trompent dans le même sens.',
  z3: 'Un défaut en Z³ élargit surtout le pied de la raie, des deux côtés.',
  x: 'Un défaut en X oppose la gauche et la droite du tube. Quatre bobines en selle le corrigent. Faire tourner le tube le masque aussi.',
  y: 'Comme X, mais tourné de 90° : devant contre derrière.',
  xz: 'Un défaut XZ change de sens entre le haut et le bas : les selles du bas sont inversées par rapport à X.',
  yz: 'Comme XZ, tourné de 90°.', xy: 'Un défaut XY dessine quatre quartiers alternés autour du tube : huit selles plus étroites.', x2y2: 'Comme XY, tourné de 45°.',
};
let R, z3, plan, scn, bob = {}, pts, k = 0, err = [6, -4, 0, 0, 0, 0, 0, 0, 0], cou = new Array(9).fill(0), rot = false, reel = false, lar = 0, y = null, auto = null, sale = true, cu, ch, n;
const col = new T.Color(), A = new T.Color('#2fa4de'), B = new T.Color('#f3efe4'), Cc = new T.Color('#ff5a2c');
const actifs = () => reel ? SHIMS : SHIMS.slice(0, 2);
function preparer() {
  scn = nouvelleScene();
  const tube = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.1, 48, 1, true), new T.MeshStandardMaterial({ color: '#dff6f4', transparent: true, opacity: 0.16, roughness: 0.05, side: T.DoubleSide, depthWrite: false })); scn.add(tube);
  pts = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), N3); const m = new T.Matrix4();
  for (let i = 0; i < N3; i++) { const [a, b, c] = POINTS[i]; m.makeTranslation(b / RAYON * 0.55, c * 1.35, a / RAYON * 0.55); pts.setMatrixAt(i, m); pts.setColorAt(i, B); } scn.add(pts);
  for (const s of SHIMS) { // sens du courant : corail d'un côté, bleu de l'autre
    const g = new T.Group(), b = BOBINES[s.id], p = matS('corail'), q = matS('azote'), E = 1.25;
    for (const o of b.b || []) g.add(spireS(E, 0.03 + 0.03 * Math.abs(o.s), o.y * E, o.s > 0 ? p : q, 0));
    for (const o of b.s || []) { const h = Math.min(o.h, 1.35); g.add(selle(E, o.f, o.df * 0.92, h * E, Math.sign(o.y) * (0.12 + h / 2) * E, 0.045, o.s > 0 ? p : q)); }
    g.visible = false; scn.add(g); bob[s.id] = g;
  }
}
function calcule() {
  sale = false; const v = carte(err.map((e, i) => e + cou[i]), rot); y = raie(v, 601, W); lar = largeur(y, W); const lock = Math.min(1, Math.max(...y));
  if (pts) { const m = Math.max(1.5, ...v.map(Math.abs)); for (let i = 0; i < N3; i++) { const u = v[i] / m; pts.setColorAt(i, col.copy(B).lerp(u > 0 ? Cc : A, Math.min(1, Math.abs(u) * 1.15))); } pts.instanceColor.needsUpdate = true; }
  tex($('.live', R), `i_{${SHIMS[k].n.replace(/²/g, '^2').replace(/³/g, '^3').replace(/−/g, '-')}}=${nf(cou[k], 1)}\\qquad\\Delta\\nu_{1/2}=${colTex('km', nf(lar) + '\\ \\text{Hz}')}\\qquad\\text{lock}=${colTex('ky', Math.round(lock * 100) + '\\,\\%')}`);
  if (lock >= 0.8) marqueMission(R, 'a-shims', 'Raie fine et symétrique : d’un bout à l’autre du tube, le champ ne varie plus que d’environ un milliardième.');
}
function regle(i) {
  k = i; const s = SHIMS[k]; for (const q in bob) bob[q].visible = q === s.id; const z = $('.un', R); vers(z);
  cu = curseur({ id: 'shim', nom: `Courant dans ${s.n}`, min: -12, max: 12, pas: 0.1, val: cou[k], fmt: v => (v > 0 ? '+' : '') + nb(v), on: v => { auto = null; cou[k] = v; sale = true; } }); $('.dit', R).textContent = DIT[s.id];
}
function monter() {
  vers($('.ctrl', R)); choix('Difficulté', [[false, 'Deux défauts'], [true, 'Neuf défauts']], reel, v => { reel = v; derange(); monter(); });
  ch = choix('Bobine de shim', actifs().map((s, i) => [i, s.n]), k, regle); const u = document.createElement('div'); u.className = 'un'; $('.ctrl', R).append(u); regle(Math.min(k, actifs().length - 1)); ch.met(k); vers2();
}
const vers2 = () => { const z = document.createElement('div'); z.className = 'suite'; const a = $('.suite', R); a && a.remove(); $('.ctrl', R).append(z); vers(z);
  const [, , b] = boutons([{ nom: 'Shim automatique', fort: 1, on: () => { auto = 0; } }, { nom: 'Dérégler', on: derange }, { nom: 'Faire tourner le tube', on: () => { rot = !rot; b.setAttribute('aria-pressed', rot); sale = true; } }], 'bascule'); b.setAttribute('aria-pressed', rot); sale = true; };
function derange() { auto = null; cou.fill(0); err = SHIMS.map((s, i) => i < (reel ? 9 : 2) ? Math.round((Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 5.5) * s.amp * 10) / 10 : 0); if (cu) cu.met(0); sale = true; }

export default {
  id: 'a-shims', nav: 'Régler les shims', code: 'A2',
  html: `<div class="viz"><div class="z3"><p class="aide">Glisse pour tourner autour</p></div><canvas class="plan" role="img" aria-label="Forme de la raie de l’échantillon, en hertz, et niveau de lock"></canvas><div class="live"></div><div class="ctrl"></div></div>
<div class="txt"><h2>Les shims : lisser le champ au milliardième</h2><p>Un aimant sort de l’usine avec un champ presque uniforme, et chaque nouvel échantillon le déforme un peu. Les points du dessin montrent le champ dans le tube : trop fort en <b class="co">corail</b>, trop faible en <b class="ci">bleu</b>. Chaque point fait chanter ses noyaux à sa propre fréquence, et la raie observée est la <b>somme</b> de tous.</p>
<p>Chaque bobine de shim crée un champ de forme simple : une pente, un creux, une torsion. On cherche le courant qui annule exactement le défaut de même forme. L’opérateur regarde le <b>lock</b>, le signal du deutérium : plus il monte, plus le champ est uniforme. La largeur à mi-hauteur ne suffit pas : une raie peut être fine en haut et traîner un long pied.</p>
<h3>La bobine choisie</h3><p class="dit"></p>
${blocMission('a-shims', 'Annule les défauts du champ et fais monter le lock à 80 % ou plus.')}
<h3>En équation</h3><div class="eq" data-tex="\\Delta B(x,y,z)=\\sum_k(a_k+i_k)\\,H_k(x,y,z)"></div><p>Dans une région sans courant, tout champ statique se décompose en harmoniques sphériques H<sub>k</sub> : z, z² − (x²+y²)/2, z³ − 3z(x²+y²)/2, x, y, xz… Une bobine par harmonique suffit donc, en théorie.</p>
<p>Le tracé des bobines est celui des manuels : boucles opposées pour Z, selles de Golay pour X. Le champ qu’elles créent au centre a été vérifié par la loi de Biot et Savart. Les vrais appareils ont 20 à 40 bobines, jamais tout à fait indépendantes : corriger Z² décale un peu Z, et il faut revenir en arrière.</p><p>Le « shim automatique » des appareils modernes mesure la carte du champ avec un gradient (chapitre {{ch:gradients}}), puis calcule les courants d’un coup. Largeur naturelle de la raie choisie ici : ${nb(LN, 2)} Hz.</p></div>`,
  init(r) { R = r; $('.fig', r).classList.add('plein'); z3 = $('.z3', r); plan = $('.plan', r); },
  enter() {
    const g = creer(); z3.style.setProperty('--part', 62); plan.style.flex = '38 1 0'; monter();
    if (accroche(z3, 'Bobine de shim choisie et champ dans le tube, en 3D')) { if (!scn) { preparer(); regle(k); } M.scn = scn; M.ec = 0; M.clic = null; M.surAtome = null; Object.assign(cible, { az: 0.55, el: 0.3, x: 0, y: 0, l: 3.6, h: 4.6, libre: true }); coupeVue(); } else z3.hidden = !g; sale = true;
  },
  leave() { auto = null; },
  draw() { if (R && y) this.peint(); },
  peint() {
    const t = toile(plan); if (!t) return; const [g, w, h] = t, b = h - 26, haut = 30, D = 14, X = f => 14 + (D - f) / (2 * D) * (w - 84), m = Math.max(...y), J = w - 44, lock = Math.min(1, m); // fréquence croissante vers la gauche
    mot(g, 'Raie observée', 14, 18, COUL.encre, 'left', 15, 600); trait(g, 14, b, w - 70, b); for (const f of [-10, -5, 0, 5, 10]) mot(g, String(f).replace('-', '−'), X(f), h - 7, COUL.sourd, 'center', 13); mot(g, 'Hz', w - 72, h - 7, COUL.sourd, 'right', 13);
    const i0 = Math.round((W - D) / (2 * W) * 600), i1 = 600 - i0; courbe(g, i1 - i0, i => [X((i + i0) / 10 - W), b - y[i + i0] / m * (b - haut)], COUL.mag, 2.4, b);
    mot(g, 'Lock', J + 11, 18, COUL.encre, 'center', 15, 600); g.fillStyle = 'rgba(243,239,228,.12)'; g.fillRect(J, haut, 22, b - haut); g.fillStyle = COUL.mousse; g.fillRect(J, b - lock * (b - haut), 22, lock * (b - haut));
  },
  tick(dt) {
    if (auto != null) { auto += dt; let reste = 0; cou = cou.map((c, i) => { const e = -err[i] - c; reste = Math.max(reste, Math.abs(e)); return c + e * (1 - Math.exp(-dt * 2.6)); }); if (reste < 0.02) { cou = err.map(e => -e); auto = null; } cu.met(cou[k]); sale = true; }
    if (sale) { calcule(); this.peint(); } if (M.ok && scn) dessine(dt);
  },
  _t: { err: () => err, met: c => { cou = c; sale = true; } },
};
