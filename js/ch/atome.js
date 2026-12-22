import { $, C, H, nt, col, tex, setup, arrow, dash, text, boule, rgba, TAU } from '../core.js';

// ---------------------------------------------------------------------
//  Chapitre 1 : les bases d'atomistique utiles à la RMN.
//  Atome → noyau (Z protons, N neutrons) → spin nucléaire I → moment
//  magnétique μ = γħI → 2I+1 orientations, dégénérées sans champ.
// ---------------------------------------------------------------------

const SYM = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
const NAME = ['', 'hydrogène', 'hélium', 'lithium', 'béryllium', 'bore', 'carbone', 'azote', 'oxygène', 'fluor', 'néon', 'sodium', 'magnésium', 'aluminium', 'silicium', 'phosphore', 'soufre', 'chlore', 'argon', 'potassium', 'calcium'];
// isotopes tabulés : spin I, γ/2π (MHz/T), abondance naturelle (%) — valeurs IUPAC usuelles
const ISO = {
  '1,0': { I: 0.5, g: 42.5774, ab: 99.9885 },
  '1,1': { I: 1, g: 6.5359, ab: 0.0115 },
  '6,6': { I: 0, g: 0, ab: 98.93 },
  '6,7': { I: 0.5, g: 10.7084, ab: 1.07 },
  '7,7': { I: 1, g: 3.0777, ab: 99.636 },
  '7,8': { I: 0.5, g: -4.3173, ab: 0.364 },
  '8,8': { I: 0, g: 0, ab: 99.757 },
  '8,9': { I: 2.5, g: -5.7743, ab: 0.038 },
  '9,10': { I: 0.5, g: 40.0776, ab: 100 },
  '11,12': { I: 1.5, g: 11.2686, ab: 100 },
  '13,14': { I: 2.5, g: 11.1031, ab: 100 },
  '14,15': { I: 0.5, g: -8.4655, ab: 4.685 },
  '15,16': { I: 0.5, g: 17.2351, ab: 100 },
};
const QUICK = [[1, 0], [1, 1], [6, 6], [6, 7], [7, 7], [7, 8], [8, 9], [9, 10], [11, 12], [13, 14], [14, 15], [15, 16]];
const GH = 42.5774, ABH = 99.9885, B400 = 9.3947; // « 400 MHz » : ¹H à 400 MHz
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = n => String(n).split('').map(d => SUP[d]).join('');
const frac = I => I === 0 ? '0' : Number.isInteger(I) ? String(I) : `${Math.round(2 * I)}/2`;
const fracTex = I => I === 0 ? '0' : Number.isInteger(I) ? String(I) : `\\tfrac{${Math.round(2 * I)}}{2}`;

const s = { Z: 1, N: 0, field: false };
let R;
const iso = () => ISO[`${s.Z},${s.N}`];
const A = () => s.Z + s.N;
const label = () => `${sup(A())}${SYM[s.Z]}`;
/** règle de parité : ce que l'on peut prédire sans le modèle en couches */
function parity() {
  if (A() % 2) return { kind: 'demi', txt: 'A impair → I demi-entier (½, 3/2, 5/2…)' };
  if (s.Z % 2 === 0) return { kind: 'zero', txt: 'Z et N pairs → I = 0' };
  return { kind: 'entier', txt: 'Z et N impairs → I entier (1, 2, 3…)' };
}

// --- dessin du noyau : A nucléons en spirale de tournesol, protons et neutrons mêlés ---
function drawNucleus() {
  const c = C(), [g, w, h] = setup($('#a_n', R));
  const cx = w / 2, cy = h / 2 + 4, n = A();
  const rb = Math.min(w, h) * 0.085 * Math.min(1, 3.2 / Math.sqrt(Math.max(n, 1)) + 0.25);
  // nuage électronique, hors d'échelle
  const Rn = Math.min(w, h) * 0.46, nu = g.createRadialGradient(cx, cy, Rn * 0.1, cx, cy, Rn); nu.addColorStop(0, 'rgba(142,214,234,.34)'); nu.addColorStop(0.6, 'rgba(142,214,234,.13)'); nu.addColorStop(1, 'rgba(142,214,234,0)'); g.fillStyle = nu; g.beginPath(); g.arc(cx, cy, Rn, 0, TAU); g.fill();
  if (w < 300) text(g, `${s.Z} e⁻`, w - 6, 18, c.mut, '11px system-ui', 'right');
  else text(g, `${s.Z} électron${s.Z > 1 ? 's' : ''} (nuage, hors d'échelle)`, w - 6, 18, c.mut, '11px system-ui', 'right');
  // répartition déterministe protons / neutrons
  const kinds = Array.from({ length: n }, (_, k) => Math.floor((k + 1) * s.Z / n) > Math.floor(k * s.Z / n) ? 'p' : 'n'); // protons répartis régulièrement
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let k = n - 1; k >= 0; k--) {
    const r = rb * 1.05 * Math.sqrt(k + 0.5), a = k * ga, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    boule(g, x, y, rb, kinds[k] === 'p' ? c.x : c.mut);
    if (rb > 7 && kinds[k] === 'p') text(g, '+', x, y + 4, '#2b0d05', '600 13px system-ui', 'center');
  }
  text(g, label(), 10, 22, c.ink, '700 20px system-ui');
  text(g, `${s.Z} proton${s.Z > 1 ? 's' : ''}`, 10, h - 26, c.x, '600 12px system-ui');
  text(g, `${s.N} neutron${s.N > 1 ? 's' : ''}`, 10, h - 9, c.mut, '600 12px system-ui');
}

// --- orientations du spin : 2I+1 vecteurs de longueur √(I(I+1)), projection m ---
function drawSpin() {
  const c = C(), [g, w, h] = setup($('#a_s', R)), d = iso(), par = parity();
  const I = d ? d.I : null;
  const split = s.field, wl = split ? w * 0.64 : w, cx = wl * 0.5, cy = h * 0.55, L = Math.min(wl * 0.36, h * 0.36);
  if (I === 0 || (I === null && par.kind === 'zero')) {
    g.fillStyle = c.mut; g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fill();
    text(g, 'I = 0 : aucun moment magnétique', cx, cy + 34, c.ink, '600 13px system-ui', 'center');
    text(g, 'noyau invisible en RMN', cx, cy + 52, c.mut, '12px system-ui', 'center');
    return;
  }
  if (I === null) {
    text(g, 'Isotope non tabulé ici :', cx, cy - 10, c.ink, '600 13px system-ui', 'center');
    text(g, par.kind === 'demi' ? 'I demi-entier, valeur non prédite' : 'I entier, valeur non prédite', cx, cy + 10, c.mut, '12px system-ui', 'center');
    return;
  }
  // axe z (direction du futur champ B₀)
  arrow(g, cx, cy + L * 1.05, cx, cy - L * 1.25, c.mut, 1.5);
  text(g, split ? 'z ∥ B₀' : 'z', cx + 6, cy - L * 1.2, c.mut, '600 12px system-ui');
  const mod = Math.sqrt(I * (I + 1)), ms = []; for (let m = I; m >= -I - 1e-9; m--) ms.push(m);
  const colm = m => m > 0 ? c.a : m < 0 ? c.b : c.m;
  ms.forEach((m, i) => {
    const th = Math.acos(m / mod), side = i % 2 ? -1 : 1;
    const x = cx + side * L * Math.sin(th), y = cy - L * Math.cos(th);
    // cône : le vecteur peut se trouver n'importe où sur ce cône
    const rx = L * Math.sin(th), ry = Math.max(2, rx * 0.2); g.fillStyle = rgba(colm(m), 0.12); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - rx, y); g.lineTo(cx + rx, y); g.closePath(); g.fill();
    g.fillStyle = rgba(colm(m), 0.2); g.strokeStyle = rgba(colm(m), 0.7); g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.fill(); g.stroke();
    g.globalAlpha = 1;
    arrow(g, cx, cy, x, y, colm(m), 2.5);
    dash(g, x, y, cx, y, colm(m), 1);
    // étiquette gardée dans le cadre : côté du vecteur, sinon ramenée vers l'intérieur
    const lab = `${w < 300 ? '' : 'm = '}${m > 0 ? '+' : m < 0 ? '−' : ''}${frac(Math.abs(m))}`;
    g.font = '600 14px Barlow, system-ui, sans-serif'; const tw = g.measureText(lab).width;
    let lx = side > 0 ? x + 8 : x - 8 - tw; lx = Math.max(2, Math.min(wl - tw - 2, lx));
    text(g, lab, lx, y - 6, colm(m), '600 12px system-ui');
  });
  text(g, w < 300 ? `|I| = ${nt(mod, 2)} ħ` : `|I| = √(I(I+1)) = ${nt(mod, 2)} ħ`, 8, h - 8, c.mut, '11px system-ui');
  // niveaux d'énergie : dégénérés sans champ, séparés avec B₀
  if (split) {
    const x0 = wl + 14, x1 = w - 10, top = h * 0.16, bot = h * 0.84, gs = Math.sign(d.g) || 1;
    text(g, 'énergie', x0, top - 10, c.mut, '600 11px system-ui');
    ms.forEach(m => {
      const y = (top + bot) / 2 + gs * m / Math.max(I, 0.5) * (bot - top) / 2 * 0.9; // E = −γħB₀m : m>0 plus bas si γ>0
      g.strokeStyle = colm(m); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - 26, y); g.stroke();
      text(g, `${m > 0 ? '+' : m < 0 ? '−' : ''}${frac(Math.abs(m))}`, x1, y + 4, colm(m), '600 11px system-ui', 'right');
    });
  }
}

function card() {
  const d = iso(), par = parity(), el = $('#a_card', R);
  let h = `<div class="t2"><b style="font-size:18px">${label()}</b> <span class="note">${NAME[s.Z]} ${A()} · Z = ${s.Z}, N = ${s.N}, A = Z + N = ${A()}</span></div>`;
  h += `<p class="note" style="margin:4px 0">Règle de parité : <b>${par.txt}</b></p>`;
  if (!d && par.kind === 'zero') {
    h += `<p>Cet isotope n'est pas dans la table, mais la parité suffit : Z et N pairs, donc <b>I = 0</b>, invisible en RMN${s.N < s.Z - 1 || s.N > 2 * s.Z + 2 ? ' (cette combinaison est probablement instable ou inexistante)' : ''}.</p>`;
  } else if (!d) {
    h += `<p>Cet isotope n'est pas dans la table de ce chapitre${s.N < s.Z - 1 || s.N > 2 * s.Z + 2 ? ' (cette combinaison est probablement instable ou inexistante)' : ''}. La parité dit déjà beaucoup ; la valeur exacte de I demande le modèle en couches du noyau.</p>`;
  } else {
    const rec = d.I ? Math.pow(Math.abs(d.g) / GH, 3) * (d.I * (d.I + 1)) / 0.75 * d.ab / ABH : 0;
    const verdict = d.I === 0 ? '<b>invisible en RMN</b> (aucun spin)'
      : d.I === 0.5 ? '<b>spin ½</b> : raies fines, le cas idéal'
      : '<b>quadrupolaire</b> (I > ½) : relaxation rapide, raies larges';
    h += `<table class="t"><tr><td>spin I</td><td><b>${frac(d.I)}</b>${d.I ? ` → ${2 * d.I + 1} orientations possibles` : ' : aucun spin'}</td></tr>`;
    if (d.I) h += `<tr><td>γ/2π</td><td>${nt(d.g, 3)} MHz/T${d.g < 0 ? ' (négatif : précession dans l\'autre sens)' : ''}</td></tr>
      <tr><td>fréquence dans un « 400 MHz »</td><td>${nt(Math.abs(d.g) * B400, 1)} MHz</td></tr>`;
    h += `<tr><td>abondance naturelle</td><td>${nt(d.ab, d.ab < 1 ? 3 : 2)} %</td></tr>`;
    if (d.I) h += `<tr><td>sensibilité relative au ¹H</td><td>${rec >= 0.01 ? nt(rec, 3) : rec.toExponential(1).replace('.', ',').replace('e-', ' × 10⁻').replace(/(\d+)$/, n => n.split('').map(x => SUP[x]).join(''))}</td></tr>`;
    h += `<tr><td>en RMN</td><td>${verdict}</td></tr></table>`;
  }
  el.innerHTML = h;
  if (d && d.I) tex($('#a_l', R), String.raw`\begin{gathered}I=${fracTex(d.I)}\ \Rightarrow\ m\in\{${Array.from({ length: 2 * d.I + 1 }, (_, k) => d.I - k).map(m => (m > 0 ? '+' : m < 0 ? '-' : '') + fracTex(Math.abs(m))).join(',\\,')}\}\\ \mu_z=\gamma\hbar m,\quad \frac{\gamma}{2\pi}=${col(H.o, nt(d.g, 3).replace(',', '{,}').replace('−', '-') + '\\ \\text{MHz/T}')}\end{gathered}`);
  else $('#a_l', R).innerHTML = '';
}

function draw() { drawNucleus(); drawSpin(); card(); sync(); }
function sync() {
  R.querySelectorAll('#a_q button').forEach(b => b.classList.toggle('sel', b.dataset.k === `${s.Z},${s.N}`));
  $('#a_Zo', R).textContent = `${s.Z} (${SYM[s.Z]})`; $('#a_No', R).textContent = s.N;
  $('#a_f', R).textContent = s.field ? 'éteindre B₀' : 'allumer B₀';
  $('#a_f', R).setAttribute('aria-pressed', s.field);
}

export default {
  id: 'atome', nav: 'Atome, noyau, spin',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="a_n" class="sq" aria-label="composition du noyau"></canvas><p class="cap">le noyau : protons (rouges) et neutrons (gris)</p></div>
    <div><canvas id="a_s" class="sq" aria-label="orientations possibles du spin"></canvas><p class="cap">les 2I + 1 orientations du spin</p></div>
  </div>
  <div class="live" id="a_l"></div>
  <div id="a_card"></div>
  <div class="ctrl">
    <div class="seg" id="a_q" role="group" aria-label="isotopes"></div>
    <div class="btns stepper"><span class="note">protons Z</span><button data-d="Z,-1" aria-label="un proton de moins">−</button><output id="a_Zo"></output><button data-d="Z,1" aria-label="un proton de plus">+</button>
      <span class="note">neutrons N</span><button data-d="N,-1" aria-label="un neutron de moins">−</button><output id="a_No"></output><button data-d="N,1" aria-label="un neutron de plus">+</button></div>
    <div class="btns"><button id="a_f" aria-pressed="false">allumer B₀</button></div>
  </div>
</div>
<div class="txt">
  <h2>Avant la RMN : l'atome, son noyau et le spin</h2>
  <p>La RMN, c'est la <b>résonance magnétique nucléaire</b> : on n'observe pas les électrons mais le <b>noyau</b> des atomes. Ce chapitre rassemble ce qu'il faut savoir sur ce noyau pour aborder la suite.</p>

  <h3>1. L'atome en bref</h3>
  <p>Un atome est formé d'un <b>noyau</b> minuscule, environ 100 000 fois plus petit que l'atome, entouré d'un nuage d'<b>électrons</b>. Le noyau contient <b>Z protons</b> (charge +) et <b>N neutrons</b> (neutres) : ce sont les nucléons. Z fixe l'élément chimique, et le nombre de masse vaut A = Z + N.</p>
  <p>Deux atomes d'un même élément peuvent avoir des nombres de neutrons différents : ce sont des <b>isotopes</b>, notés <span class="im" data-tex="{}^{A}\mathrm{X}"></span>. Le carbone naturel est à 98,9 % du ¹²C (6 protons, 6 neutrons) et à 1,1 % du ¹³C (6 protons, 7 neutrons). Chimiquement, ils sont identiques ; <b>en RMN, tout les sépare</b>.</p>

  <h3>2. Le spin : un moment cinétique propre</h3>
  <p>Protons et neutrons possèdent un <b>spin</b> : un moment cinétique intrinsèque, comme si chaque particule tournait sur elle-même. L'image de la toupie aide, mais rien ne tourne vraiment : le spin est une propriété quantique, comme la charge ou la masse.</p>
  <p>Dans le noyau, les spins des nucléons se combinent en un <b>spin nucléaire</b> total, caractérisé par le nombre quantique <b>I</b>, entier ou demi-entier :</p>
  <div class="eq"><span class="im" data-tex="|\hat{\mathbf I}|=\hbar\sqrt{I(I+1)},\qquad \hat I_z=\hbar\,m\quad\text{avec}\quad m=-I,\,-I+1,\,\dots,\,+I"></span></div>
  <p>Le point essentiel, c'est la <b>quantification</b> : la projection du spin sur un axe ne peut prendre que <b>2I + 1</b> valeurs. Pour un spin ½, il n'y en a que deux, m = +½ et m = −½. Le vecteur spin ne peut donc pas pointer n'importe où : il se trouve sur l'un des cônes du dessin de droite. Pour un spin ½, l'angle avec l'axe vaut toujours <span class="im" data-tex="\arccos\frac{1/2}{\sqrt{3/4}}\approx 54{,}7^\circ"></span>.</p>

  <h3>3. Quels noyaux ont un spin ? La règle de parité</h3>
  <p>Les nucléons s'apparient deux à deux, spins opposés, et leurs spins s'annulent. D'où une règle simple :</p>
  <table class="t"><tr><th>Z</th><th>N</th><th>A</th><th>spin I</th><th>exemples</th></tr>
  <tr><td>pair</td><td>pair</td><td>pair</td><td><b>0</b> : invisible en RMN</td><td>¹²C, ¹⁶O, ³²S</td></tr>
  <tr><td colspan="2">l'un pair, l'autre impair</td><td>impair</td><td><b>demi-entier</b> (½, 3/2, 5/2…)</td><td>¹H, ¹³C, ¹⁵N, ¹⁹F, ³¹P, ¹⁷O</td></tr>
  <tr><td>impair</td><td>impair</td><td>pair</td><td><b>entier</b> (1, 2, 3…)</td><td>²H, ¹⁴N</td></tr></table>
  <p>La règle dit si I est nul, entier ou demi-entier, pas sa valeur exacte (¹³C a I = ½ mais ¹⁷O a I = 5/2). C'est pourquoi la RMN organique observe le ¹³C, rare, et pas le ¹²C, abondant mais sans spin.</p>
  <div class="try"><b>Essaie :</b> pars de ¹²C (Z = 6, N = 6) et ajoute un neutron avec « + » : le spin apparaît. Ajoutes-en un second (¹⁴C) : la parité prédit à nouveau I = 0.</div>

  <h3>4. Du spin au moment magnétique</h3>
  <p>Un noyau à spin non nul se comporte comme un minuscule aimant. Son <b>moment magnétique</b> est proportionnel au spin :</p>
  <div class="eq"><span class="im" data-tex="\hat{\boldsymbol\mu}=\gamma\,\hat{\mathbf I}\quad(\hat{\mathbf I}\text{ en J}\cdot\text{s}),\qquad \mu_z=\gamma\hbar\,m"></span></div>
  <p>Le <b>rapport gyromagnétique γ</b> est propre à chaque isotope. C'est la grandeur clé de toute la RMN : il fixe la fréquence de résonance, la sensibilité et le sens de rotation. Le ¹H a le plus grand γ des noyaux courants (hors tritium) ; celui du ¹³C est 4 fois plus petit ; celui du ¹⁵N est même <b>négatif</b>, et son moment est alors opposé à son spin.</p>
  <p>À titre de comparaison, l'électron a un γ environ 660 fois plus grand que le proton (28 GHz/T) : c'est la base de la RPE, la cousine électronique de la RMN.</p>

  <h3>5. Spin ½ ou plus : pourquoi on préfère ½</h3>
  <p>Un noyau de spin I > ½ a une charge électrique répartie de façon non sphérique : il porte un <b>moment quadrupolaire</b>. Ce dernier interagit avec les gradients de champ électrique de la molécule, ce qui accélère la relaxation et élargit fortement les raies (²H, ¹⁴N, ¹⁷O, ²³Na, ²⁷Al). Les noyaux de spin ½ donnent des raies fines : ce sont les rois de la RMN haute résolution, et la suite du cours ne parle que d'eux.</p>

  <h3>6. Abondance et sensibilité</h3>
  <p>Le signal d'un noyau varie comme γ³ (chapitre suivant) et comme son abondance naturelle. La <b>sensibilité relative au ¹H</b> (ou réceptivité) les combine :</p>
  <div class="eq"><span class="im" data-tex="R\propto|\gamma|^3\,I(I+1)\times\text{abondance}\qquad\Rightarrow\qquad R(^{13}\mathrm C)\approx\Big(\tfrac{10{,}7}{42{,}6}\Big)^3\times\tfrac{1{,}07}{100}\approx 1{,}7\times10^{-4}"></span></div>
  <p>Le ¹³C est donc environ 5 900 fois moins sensible que le ¹H : d'où les longues accumulations, et les astuces de transfert de polarisation comme l'INEPT (chapitre {{ch:inept}}).</p>

  <h3>7. Et sans champ magnétique ?</h3>
  <div class="try"><b>Attention :</b> les cônes représentent les deux états que donnerait une <b>mesure</b> de I<sub>z</sub>. Dans l'échantillon, les spins ne se rangent pas en deux camps : ils pointent dans toutes les directions, avec un très léger surplus du côté du champ (étape {{ch:d-aimant}}).</div>
  <p>En l'absence de champ, les 2I + 1 orientations ont <b>exactement la même énergie</b> : on dit qu'elles sont dégénérées, et rien ne distingue « haut » de « bas ». Dès qu'on applique un champ B₀, l'énergie dépend de l'orientation <span class="im" data-tex="E=-\mu_zB_0=-\gamma\hbar B_0\,m"></span> et les niveaux se séparent : c'est l'<b>effet Zeeman</b>, sujet du chapitre suivant ({{ch:zeeman}}).</p>
  <div class="try"><b>Essaie :</b> choisis ¹H puis « allumer B₀ » : deux niveaux apparaissent, m = +½ en bas. Passe à ¹⁵N (γ < 0) : l'ordre s'inverse. Avec ²³Na (I = 3/2), on obtient quatre niveaux également espacés.</div>
</div>`,
  init(root) {
    R = root;
    $('#a_q', R).innerHTML = QUICK.map(([z, n]) => `<button data-k="${z},${n}">${sup(z + n)}${SYM[z]}</button>`).join('');
    $('#a_q', R).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; [s.Z, s.N] = b.dataset.k.split(',').map(Number); draw(); });
    R.querySelector('.stepper').addEventListener('click', e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      const [k, d] = b.dataset.d.split(','); s[k] = Math.max(k === 'Z' ? 1 : 0, Math.min(k === 'Z' ? 20 : 24, s[k] + +d)); draw();
    });
    $('#a_f', R).onclick = () => { s.field = !s.field; draw(); };
  },
  draw,
};
