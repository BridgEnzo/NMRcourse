// Étapes 6 à 8 et 11 : lire une molécule
import { COUL, plateau, molecules, eclaire, M } from './monde.js';
import { MOL, LABO, ENQUETE } from './molecules.js';
import { curseur, boutons, choix, note, nb, mot, trait, courbe, point, spectre, vers } from './outils.js';
import { nf, col } from '../core.js';

// ------------------------------------------------------------------ 6
const G = { sel: 1, vus: new Set() };
const DIT = [
  'Le <b>CH₃</b> est loin de l’oxygène. Ses électrons restent autour de lui et le protègent du champ : il tourne un peu moins vite. Son pic est à droite.',
  'Le <b>CH₂</b> est collé à l’oxygène, qui attire les électrons à lui. Moins protégé, il ressent mieux l’aimant et tourne plus vite : son pic part vers la gauche.',
  'Le <b>H de OH</b> n’a presque plus d’électrons, mais il saute sans cesse d’une molécule à l’autre. Sa position dépend de la concentration et de la température.'];
export const molecule = {
  id: 'molecule', nom: 'La molécule', gl: 0.6, titre: 'Chaque atome a sa voix',
  texte: `<p>Voici l’alcool des boissons, l’éthanol. Ses six hydrogènes sont dans le même aimant, mais pas dans le même <b>voisinage</b>. Les électrons autour de chacun forment un petit bouclier contre le champ, ici en <b class="ci">bleu pâle</b>.</p>
  <p>Plus le bouclier est épais, plus l’hydrogène tourne lentement. L’écart est minuscule, quelques millionièmes : on le compte en <b>ppm</b>, parties par million. C’est lui qui dit où se trouve chaque atome dans la molécule.</p>`,
  mission: 'Touche les trois sortes d’hydrogènes, ou leurs pics.',
  eq: `<div class="eq" data-tex="\\delta=\\frac{\\nu-\\nu_{\\text{réf}}}{\\nu_{\\text{réf}}}\\times10^6"></div><p>La référence, le TMS, est à 0 ppm. Comme les deux fréquences grandissent avec l’aimant, δ n’en dépend pas : on compare les spectres du monde entier.</p><p>La surface d’un pic est proportionnelle au nombre d’hydrogènes. Ici les pics sont simplifiés : la prochaine étape montre leur vraie forme. La taille des nuages est schématique.</p>`,
  lien: ['ppm', 'Déplacement chimique'],
  vif: () => { const d = MOL.ethanol.groupes[G.sel].d; return `\\delta=\\frac{\\nu-\\nu_{\\text{TMS}}}{\\nu_0}=\\frac{${nf(d * 400, 0)}\\ \\text{Hz}}{400\\ \\text{MHz}}=${col('ko', nf(d) + '\\ \\text{ppm}')}`; },
  monte(ok) {
    G.ok = ok; const m = MOL.ethanol; plateau(['mol'], { az: 0.3, el: 0.25, l: 5.6, h: 4.6, libre: true }); molecules([{ mol: m }]);
    if (M.ok) M.surAtome = i => this.prend(m.groupes.findIndex(g => g.H.includes(i)));
    G.c = choix('Hydrogènes', m.groupes.map((g, i) => [i, g.n]), G.sel, i => this.prend(i)); G.n = note(''); this.prend(G.sel, true);
  },
  prend(i, muet) { if (i < 0) return; G.sel = i; G.c.met(i); const m = MOL.ethanol; if (!muet) G.vus.add(i); eclaire(h => m.groupes[i].H.includes(h), h => { const g = m.groupes.find(x => x.H.includes(h)); return 0.86 - g.d * 0.09; }); G.n.innerHTML = DIT[i]; if (G.vus.size + (G.vus.has(1) ? 0 : 1) >= 3) G.ok('Trois environnements, trois pics. Leurs hauteurs suivent le nombre d’hydrogènes : 3, 2 et 1.'); },
  sig: () => G.sel,
  touche(x, y, w) { const X = p => w - 16 - p / 5 * (w - 32); let b = -1, d = 40; MOL.ethanol.groupes.forEach((g, i) => { const e = Math.abs(X(g.d) - x); if (e < d) { d = e; b = i; } }); this.prend(b); },
  plan(g, w, h) {
    const b = h - 26, X = p => w - 16 - p / 5 * (w - 32), gr = MOL.ethanol.groupes, t = 34; trait(g, 16, b, w - 16, b); for (let p = 0; p < 5; p++) mot(g, p, X(p), h - 7, COUL.sourd, 'center', 13); mot(g, 'ppm', 16, h - 7, COUL.sourd, 'left', 13);
    mot(g, 'peu protégé', 16, 16, COUL.sourd, 'left', 14); mot(g, 'bien protégé', w - 16, 16, COUL.sourd, 'right', 14);
    const n = w * 2, f = x => gr.reduce((a, o) => a + o.H.length / (1 + ((x - o.d) / 0.018) ** 2), 0); courbe(g, n, k => { const x = 5 - k / n * 5; return [X(x), b - f(x) / 3.1 * (b - t - 22)]; }, COUL.encre, 1.8);
    gr.forEach((o, i) => { const on = i === G.sel, y = b - o.H.length / 3.1 * (b - t - 22); if (on) courbe(g, 60, k => { const x = o.d + (k - 30) / 200; return [X(x), b - f(x) / 3.1 * (b - t - 22)]; }, COUL.corail, 3, b); mot(g, o.n, X(o.d), y - 8, on ? COUL.corail : COUL.encre, 'center', 15, 600); });
  },
};

// ------------------------------------------------------------------ 7
const VO = { n: 3, na: 3, J: 7 };
const bin = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
const MULT = ['singulet', 'doublet', 'triplet', 'quadruplet', 'quintuplet', 'sextuplet', 'septuplet'];
export const voisins = {
  id: 'voisins', nom: 'Les voisins', gl: 0, titre: 'Les pics comptent leurs voisins',
  texte: `<p>De près, un pic est souvent un peigne. La raison : chaque hydrogène <b>voisin</b> est lui aussi un petit aimant. S’il pointe vers le haut, il ajoute un rien au champ ; vers le bas, il en retire autant.</p>
  <p>Avec un voisin, la raie se coupe en deux. Avec deux voisins, elle se coupe deux fois, mais les chemins du milieu se rejoignent. Descends dans l’arbre : la hauteur de chaque raie compte les <b>chemins</b> qui y mènent. D’où la règle : <b>n voisins donnent n + 1 raies</b>.</p>`,
  mission: 'Fabrique le quadruplet du CH₂ de l’éthanol, puis un septuplet.',
  eq: `<div class="eq" data-tex="n\\text{ voisins}\\;\\Rightarrow\\;n+1\\text{ raies de hauteurs }\\binom nk"></div><p>L’écart entre deux raies, J, se mesure en hertz et ne dépend pas de l’aimant : il est créé par les électrons des liaisons. Il dépend de l’angle entre les liaisons et renseigne donc sur la forme de la molécule.</p>`,
  lien: ['couplage', 'Couplage J'],
  vif: () => `n=${VO.n}\\;\\Rightarrow\\;${col('ko', (VO.n + 1) + '\\text{ raie' + (VO.n ? 's' : '') + '}')}\\qquad ${Array.from({ length: VO.n + 1 }, (_, k) => bin(VO.n, k)).join(':')}`,
  monte(ok) {
    plateau([], {}); VO.ok = ok; VO.q = VO.s = false;
    curseur({ id: 'nvois', nom: 'Hydrogènes voisins', min: 0, max: 6, pas: 1, val: VO.n, fmt: v => v, on: v => { VO.n = v; this.dit(); } });
    curseur({ id: 'jj', nom: 'Couplage J', min: 3, max: 12, pas: 0.5, val: VO.J, fmt: v => nb(v) + ' Hz', on: v => { VO.J = v; } });
    VO.t = note(''); this.dit(true);
  },
  dit(muet) { const n = VO.n; VO.t.innerHTML = `<b>${n + 1} raie${n ? 's' : ''}</b> : un ${MULT[n]}, dans les rapports ${Array.from({ length: n + 1 }, (_, k) => bin(n, k)).join(' : ')}.`; if (n === 3) VO.q = true; if (n === 6) VO.s = true; if (!muet && VO.q && VO.s) VO.ok('Le CH₂ de l’éthanol a 3 voisins, donc 4 raies. Un septuplet trahit 6 voisins, souvent deux CH₃.'); },
  image(dt) { VO.na += (VO.n - VO.na) * (1 - Math.exp(-dt * 9)); },
  plan(g, w, h) {
    const n = VO.n, u = Math.min(VO.J * w / (w < 500 ? 62 : 95), (w - 50) / (n + 0.6)), cx = w / 2, hs = h * 0.36, haut = 30, pas = Math.min(84, (h - hs - haut - 40) / Math.max(1, n)), X = (l, k) => cx + (k - l / 2) * u, Y = l => haut + l * pas;
    mot(g, n ? 'Chaque voisin dédouble les raies' : 'Aucun voisin : une seule raie', 14, 18, COUL.encre, 'left', 15, 600);
    for (let l = 0; l < n; l++) for (let k = 0; k <= l; k++) for (const s of [0, 1]) { g.lineWidth = 1.2 + 5 * bin(l, k) / bin(l, l >> 1) * 0.5; g.strokeStyle = s ? COUL.ciel : COUL.corail; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(X(l, k), Y(l)); g.bezierCurveTo(X(l, k), Y(l) + pas * 0.6, X(l + 1, k + s), Y(l) + pas * 0.4, X(l + 1, k + s), Y(l + 1)); g.stroke(); g.globalAlpha = 1; }
    for (let l = 0; l <= n; l++) for (let k = 0; k <= l; k++) point(g, X(l, k), Y(l), COUL.encre, 3.5);
    // raies finales et compositions
    const b = h - 40, t = h - hs, mx = bin(n, n >> 1), lar = 3.2; trait(g, 14, b, w - 14, b);
    const f = x => { let s = 0; for (let k = 0; k <= n; k++) s += bin(n, k) / (1 + ((x - X(n, k)) / lar) ** 2); return s; }; courbe(g, w, k => [k, b - f(k) / mx * (b - t - 14)], COUL.encre, 2, b);
    for (let k = 0; k <= n; k++) {
      trait(g, X(n, k), Y(n) + 6, X(n, k), b - bin(n, k) / mx * (b - t - 14) - 22, 'rgba(168,196,195,.4)', 1, [2, 4]); mot(g, bin(n, k), X(n, k), b - bin(n, k) / mx * (b - t - 14) - 6, COUL.encre, 'center', 15, 600);
      const e = Math.min(8, u / (n + 0.8)); for (let j = 0; j < n; j++) { const hautBas = j < n - k ? 1 : -1, x = X(n, k) + (j - (n - 1) / 2) * e, y = b + 18, c = hautBas > 0 ? COUL.corail : COUL.ciel; trait(g, x, y + 8 * hautBas, x, y - 6 * hautBas, c, 1.6); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 10 * hautBas); g.lineTo(x - 3, y - 4 * hautBas); g.lineTo(x + 3, y - 4 * hautBas); g.fill(); }
    }
    if (n) { const x0 = X(n, 0), x1 = X(n, 1), y = b - 1 / mx * (b - t - 14) - 32; if (y > Y(n) + 14) { trait(g, x0, y, x1, y, COUL.cuivre, 2); mot(g, 'J', (x0 + x1) / 2, y - 5, COUL.cuivre, 'center', 15, 600); } }
  },
};

// ------------------------------------------------------------------ 8
const LB = { m: 'ethanol', F: 400, sel: -1, z: [] };
export const labo = {
  id: 'spectrometre', nom: 'Le spectromètre', gl: 0.42, titre: 'Ton spectromètre',
  texte: `<p>Tu as maintenant les trois clés : la <b>position</b> dit l’environnement, la <b>surface</b> compte les hydrogènes, le <b>peigne</b> compte les voisins. Choisis une molécule et lis-la : touche un groupe pour le relier à son signal.</p>
  <p>Ces spectres ne sont pas dessinés à la main. L’énergie quantique de tous les spins couplés est calculée exactement, à chaque mouvement du curseur. Baisse l’aimant : les peignes se rapprochent, se déforment, puis deviennent illisibles.</p>`,
  mission: 'Compare l’acétate de vinyle à 40 MHz et à 800 MHz ou plus.',
  eq: `<div class="eq" data-tex="\\hat H=\\sum_i\\nu_i\\hat I_{iz}+\\sum_{i<j}J_{ij}\\,\\hat{\\mathbf I}_i\\cdot\\hat{\\mathbf I}_j"></div><p>Le programme diagonalise cette matrice, jusqu’à 128 × 128 pour le propan-2-ol, puis additionne toutes les transitions permises. Il ne suppose pas que les couplages sont faibles : l’« effet de toit » apparaît donc tout seul à bas champ.</p><p>Chaque agrandissement couvre 60 Hz. Déplacements et couplages sont des valeurs usuelles arrondies ; OH et NH sont montrés sans couplage.</p>`,
  lien: ['ppm', 'Déplacement chimique'],
  vif: () => `1\\ \\text{ppm}=${LB.F}\\ \\text{Hz}\\qquad J=7\\ \\text{Hz}=${col('ko', nf(7 / LB.F, 3) + '\\ \\text{ppm}')}`,
  monte(ok) {
    LB.ok = ok; LB.bas = LB.hautc = false; choix('Molécule', LABO.map(k => [k, MOL[k].nom]), LB.m, k => { LB.m = k; LB.sel = -1; this.pose(); });
    curseur({ id: 'mhz', nom: 'Spectromètre', min: 40, max: 1200, pas: 10, val: LB.F, fmt: v => v + ' MHz', on: v => { LB.F = v; this.verif(); } }); LB.n = note(''); this.pose();
  },
  pose() { const m = MOL[LB.m]; plateau(['mol'], { az: 0.25, el: 0.3, l: m.at.length > 18 ? 9 : 7.4, h: m.at.length > 18 ? 6.6 : 4.8, libre: true }); molecules([{ mol: m }]); if (M.ok) M.surAtome = i => this.prend(m.groupes.findIndex(g => g.H.includes(i))); this.prend(-1); this.verif(); },
  prend(i) { LB.sel = i; const m = MOL[LB.m]; eclaire(h => i >= 0 && m.groupes[i].H.includes(h)); LB.n.innerHTML = i < 0 ? `<b>${m.formule}</b>. ${m.mot}` : `<b>${m.groupes[i].n}</b> : ${m.groupes[i].H.length} H à ${nb(m.groupes[i].d, 2)} ppm. ${m.mot}`; },
  verif() { if (LB.m !== 'vinyle') return; if (LB.F <= 60) LB.bas = true; if (LB.F >= 800) LB.hautc = true; if (LB.bas && LB.hautc) LB.ok('Voilà pourquoi on construit des aimants toujours plus gros : à haut champ, chaque peigne se lit séparément.'); },
  sig: () => LB.m + LB.F + LB.sel,
  touche(x, y) { const z = LB.z.find(q => x >= q.x && x <= q.x + q.l && y < q.h); this.prend(z && z.i !== LB.sel ? z.i : -1); },
  plan(g, w, h) { LB.z = spectre(g, w, h, MOL[LB.m], LB.F, { sel: LB.sel }); },
};

// ------------------------------------------------------------------ 11
const Q = { k: 0, pts: 0, rep: null };
const POURQUOI = [
  'Dans l’éthanol, il y a trois sortes d’hydrogènes, donc trois signaux. Dans le méthoxyméthane, les 6 H sont identiques : on ne verrait qu’une raie.',
  'Le signal près de 9,8 ppm est celui d’un CHO, l’aldéhyde du propanal. L’acétone n’a que 6 H identiques : une seule raie.',
  'Les 3 H isolés sont à 3,67 ppm, donc collés à l’oxygène : c’est un OCH₃. Dans l’acétate d’éthyle, c’est le CH₂ (2 H, quadruplet) qui est à côté de l’oxygène.',
  'Un signal de 6 H et un septuplet : un CH entouré de deux CH₃ identiques. Le propan-1-ol donnerait quatre signaux.',
  'Le même duel, à l’envers : cette fois le quadruplet de 2 H est à 4,1 ppm, donc OCH₂. Les 3 H isolés, à 2,05 ppm, sont près du C=O.'];
export const enquete = {
  id: 'enquete', nom: 'L’enquête', gl: 0.36, titre: 'À toi d’identifier la molécule',
  texte: `<p>C’est le métier de milliers de chimistes. Les deux molécules ci-dessus ont <b>exactement la même formule brute</b> : même masse, mêmes atomes, assemblés autrement. Une balance ne les distingue pas. Un spectre, si.</p>`,
  mission: 'Trouve la bonne molécule cinq fois sur cinq.',
  eq: `<p>Pose toujours les mêmes questions, dans cet ordre :</p><ol><li>Combien de signaux ? Autant que de sortes d’hydrogènes.</li><li>Quelles surfaces ? Le nombre de H de chaque sorte.</li><li>Quelle position ? Vers 3,5 à 4 ppm, un oxygène est tout près ; vers 9,8 ppm, c’est un CHO.</li><li>Combien de raies ? Une de plus que de voisins.</li></ol>`,
  lien: ['sequence', 'Concevoir une séquence'],
  monte(ok, z) { Q.ok = ok; Q.z = z; if (Q.k >= ENQUETE.length) Q.k = Q.pts = 0; this.pose(); },
  pose() {
    vers(Q.z); const e = ENQUETE[Q.k], paire = [MOL[e.juste], MOL[e.autre]]; if ((Q.k * 7 + 3) % 3) paire.reverse(); Q.p = paire; Q.rep = null;
    plateau(['mol'], { az: 0, el: 0.3, l: 12.5, h: 4.6 }); molecules([{ mol: paire[0], x: -3.2 }, { mol: paire[1], x: 3.2 }]);
    note(`Énigme ${Q.k + 1} sur ${ENQUETE.length}. Formule brute : <b>${paire[0].brute}</b>. Quelle molécule a donné ce spectre ?`);
    const b = boutons(paire.map((m, i) => ({ nom: `<b>${m.nom}</b><span>${i ? 'à droite' : 'à gauche'} · ${m.formule}</span>`, on: () => rep(m, i) })), 'cartes');
    const rep = (m, i) => {
      if (Q.rep) return; Q.rep = m; const j = m.id === e.juste; if (j) Q.pts++; b.forEach((x, n) => { x.disabled = true; x.classList.add(paire[n].id === e.juste ? 'bon' : n === i ? 'faux' : 'non'); });
      note(`<b>${j ? 'Exact.' : 'Pas cette fois.'}</b> ${POURQUOI[Q.k]}`); Q.k++;
      if (Q.k < ENQUETE.length) boutons([{ nom: 'Énigme suivante', fort: 1, on: () => this.pose() }])[0].focus();
      else { if (Q.pts === ENQUETE.length) Q.ok('Cinq sur cinq. Tu sais lire un spectre RMN.'); note(`Score : <b>${Q.pts} sur ${ENQUETE.length}</b>.`); boutons([{ nom: 'Rejouer', on: () => { Q.k = Q.pts = 0; this.pose(); } }]); }
    };
  },
  sig: () => Q.k + !!Q.rep,
  plan(g, w, h) { spectre(g, w, h, MOL[ENQUETE[Math.min(ENQUETE.length - 1, Q.rep ? Q.k - 1 : Q.k)].juste], 400, { noms: false }); },
};
