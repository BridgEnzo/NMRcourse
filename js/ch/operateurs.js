import { $, C, H, nf, nt, col, tex, setup, arrow, dash, text, topCircle, plot, slider, lorentz, TAU } from '../core.js';

const s = { J: 1, t: 0, start: 'x', play: false, T2: 2 };
let R, st;
const TM = 2;
const ang = () => Math.PI * s.J * s.t; // πJt

function draw() {
  const c = C(), a = ang(), ca = Math.cos(a), sa = Math.sin(a);
  // ---- plan abstrait (Ix, 2IySz) ----
  {
    const [g, w, h] = setup($('#o_p', R)), cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.36;
    const lx = s.start === 'x' ? ['Iₓ', '2IᵧS_z'] : ['Iᵧ', '−2IₓS_z'];
    g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.strokeStyle = c.ink; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx - r - 8, cy); g.lineTo(cx + r + 8, cy); g.moveTo(cx, cy + r + 8); g.lineTo(cx, cy - r - 8); g.stroke();
    text(g, lx[0], cx + r + 4, cy - 6, c.acc, '600 14px system-ui');
    text(g, lx[1], cx + 6, cy - r - 4, c.acc, '600 14px system-ui');
    const tx = cx + r * ca, ty = cy - r * sa;
    dash(g, tx, ty, tx, cy, c.mut); dash(g, tx, ty, cx, ty, c.mut);
    g.lineWidth = 6; g.globalAlpha = 0.8;
    g.strokeStyle = c.z; g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, cy); g.stroke();
    g.strokeStyle = c.b1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, ty); g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = c.b1; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.25, 0, -(a % TAU), true); g.stroke();
    text(g, 'πJt', cx + r * 0.3, cy - r * 0.12, c.b1, '600 12px system-ui');
    arrow(g, cx, cy, tx, ty, c.acc, 4);
    text(g, 'cos', (cx + tx) / 2, cy + 16, c.z, '600 12px system-ui', 'center');
    text(g, 'sin', cx - 6, (cy + ty) / 2 + 4, c.b1, '600 12px system-ui', 'right');
  }
  // ---- composantes vectorielles ----
  const base = s.start === 'x' ? 0 : Math.PI / 2;
  topCircle($('#o_v', R), [
    { v: [Math.cos(base) * ca, Math.sin(base) * ca], color: c.m, w: 4.5 },
    { v: [Math.cos(base + a), Math.sin(base + a)], color: c.a, w: 3, label: 'α' },
    { v: [Math.cos(base - a), Math.sin(base - a)], color: c.b, w: 3, label: 'β' },
  ]);
  // ---- spectre de l'état courant ----
  const sp = [];
  for (let k = 0; k <= 400; k++) {
    const f = -3 + k / 66.6667;
    const [ar, ai] = lorentz(f, s.J / 2, s.T2), [br, bi] = lorentz(f, -s.J / 2, s.T2);
    const pa = base + a, pb = base - a; // phase (convention : x = absorption)
    sp.push([f, 0.5 * (Math.cos(pa) * ar - Math.sin(pa) * ai) + 0.5 * (Math.cos(pb) * br - Math.sin(pb) * bi)]);
  }
  plot($('#o_s', R), [{ pts: sp, color: c.acc, w: 2.2 }], { xmin: -3, xmax: 3, rev: true, ymin: -s.T2 * 0.6, ymax: s.T2 * 0.6, title: 'spectre si l\'on acquiert maintenant (phase de Iₓ = absorption)' });
  eqs();
}
function eqs() {
  const a = ang(), ca = Math.cos(a), sa = Math.sin(a), d = a * 180 / Math.PI;
  const L = s.start === 'x'
    ? String.raw`\hat I_x\;\xrightarrow{\ 2\pi J t\,\hat I_z\hat S_z\ }\;\hat I_x\cos(\pi Jt)+2\hat I_y\hat S_z\sin(\pi Jt)=${col(H.z, nf(ca))}\,\hat I_x+${col(H.o, nf(sa))}\,2\hat I_y\hat S_z`
    : String.raw`\hat I_y\;\xrightarrow{\ 2\pi J t\,\hat I_z\hat S_z\ }\;\hat I_y\cos(\pi Jt)-2\hat I_x\hat S_z\sin(\pi Jt)=${col(H.z, nf(ca))}\,\hat I_y-${col(H.o, nf(sa))}\,2\hat I_x\hat S_z`;
  tex($('#o_l', R), String.raw`\pi J t=${nf(d, 0)}^\circ:\quad ` + L);
}
const btn = () => { $('#o_an', R).textContent = s.play ? '⏸ Pause' : '▶ Lancer'; };

export default {
  id: 'operateurs', nav: 'Opérateurs produits',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="o_p" class="sq"></canvas><p class="cap">une rotation dans l'espace des opérateurs</p></div>
    <div><canvas id="o_v" class="sq"></canvas><p class="cap">la même chose en vecteurs (composantes α / β)</p></div>
  </div>
  <canvas id="o_s" style="height:120px;margin-top:6px"></canvas>
  <div class="live" id="o_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="o_t">temps t</label><input id="o_t" type="range" min="0" max="2" step="0.002"><output id="o_to"></output></div>
    <div class="sl"><label for="o_J">couplage J</label><input id="o_J" type="range" min="0.1" max="3" step="0.05"><output id="o_Jo"></output></div>
    <div class="btns"><button class="pri" id="o_an">▶ Lancer</button><button id="o_st">départ : Iₓ</button><button id="o_q">t = 1/(2J)</button></div>
  </div>
</div>
<div class="txt">
  <h2>Opérateurs produits : le couplage est une rotation</h2>
  <p>Pour deux spins couplés I et S, la matrice densité est 4×4. Sørensen, Ernst et coll. (1983) ont montré qu'on peut l'écrire comme une somme de <b>15 opérateurs produits</b>, chacun avec un sens physique :</p>
  <table class="t"><tr><th>opérateur</th><th>signification</th><th>observable ?</th></tr>
  <tr><td data-tex="\hat I_z" class="im"></td><td>polarisation de I</td><td>non</td></tr>
  <tr><td><span class="im" data-tex="\hat I_x,\ \hat I_y"></span></td><td>aimantation de I <b>en phase</b> : doublet ++</td><td>oui</td></tr>
  <tr><td><span class="im" data-tex="2\hat I_x\hat S_z,\ 2\hat I_y\hat S_z"></span></td><td>aimantation de I <b>antiphase</b> par rapport à S : doublet +−</td><td>oui</td></tr>
  <tr><td><span class="im" data-tex="2\hat I_z\hat S_z"></span></td><td>ordre longitudinal à deux spins</td><td>non</td></tr>
  <tr><td><span class="im" data-tex="2\hat I_x\hat S_x,\ 2\hat I_x\hat S_y,\dots"></span></td><td>cohérences zéro et double quanta</td><td>non</td></tr></table>
  <h3>Trois règles suffisent</h3>
  <p>Chaque terme du hamiltonien fait « tourner » les opérateurs comme une rotation d'angle connu :</p>
  <div class="eq" data-tex="\begin{aligned}&\text{impulsion }\theta_x\text{ sur I :}&\hat I_z&\to \hat I_z\cos\theta-\hat I_y\sin\theta\\&\text{déplacement chimique :}&\hat I_x&\to \hat I_x\cos\Omega t+\hat I_y\sin\Omega t\\&\text{couplage J :}&\hat I_x&\to \hat I_x\cos\pi Jt+2\hat I_y\hat S_z\sin\pi Jt\end{aligned}"></div>
  <p>Le dessin de gauche représente la troisième : un point qui tourne d'un angle πJt dans un plan dont les axes sont I<sub>x</sub> et 2I<sub>y</sub>S<sub>z</sub>. Ses projections, <span class="z">cos πJt</span> et <span class="o">sin πJt</span>, sont les coefficients de l'équation vivante.</p>
  <h3>Pourquoi « 2IᵧS_z » veut dire « antiphase »</h3>
  <p>Sur un produit, S<sub>z</sub> vaut +½ si S est en α et −½ si S est en β. Donc 2I<sub>y</sub>S<sub>z</sub> = +I<sub>y</sub> pour les molécules où S est en α, et −I<sub>y</sub> pour celles où S est en β : deux composantes <b>opposées</b>, exactement ce que montre le dessin de droite. Le spectre est un doublet dont une raie est positive, l'autre négative.</p>
  <p>Les impulsions agissent séparément sur chaque facteur d'un produit. Par exemple <span class="im" data-tex="2\hat I_x\hat S_z\xrightarrow{90^\circ_y(\hat I)}-2\hat I_z\hat S_z\xrightarrow{90^\circ_x(\hat S)}2\hat I_z\hat S_y"></span> : l'antiphase de I est devenue antiphase de S. C'est le <b>transfert de cohérence</b>, cœur d'INEPT (chapitre {{ch:inept}}).</p>
  <div class="try"><b>Essaie :</b> clique « t = 1/(2J) » : le point est sur l'axe 2I<sub>y</sub>S<sub>z</sub>, le spectre est un doublet antiphase pur (dispersif à cette phase). Change le départ en I<sub>y</sub> : la règle devient I<sub>y</sub> → I<sub>y</sub> cos − 2I<sub>x</sub>S<sub>z</sub> sin.</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'o_t', s, 't', v => nt(v) + ' s', () => { s.play = false; btn(); draw(); });
    slider(R, 'o_J', s, 'J', v => nt(v) + ' Hz', draw);
    $('#o_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.t >= TM - 0.01) st.set(0); btn(); });
    $('#o_st', R).addEventListener('click', e => { s.start = s.start === 'x' ? 'y' : 'x'; e.target.textContent = 'départ : ' + (s.start === 'x' ? 'Iₓ' : 'Iᵧ'); draw(); });
    $('#o_q', R).addEventListener('click', () => { st.set(Math.min(TM, 1 / (2 * s.J))); s.play = false; btn(); draw(); });
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    st.set(Math.min(TM, s.t + dt * 0.3));
    if (s.t >= TM) { s.play = false; btn(); }
    draw();
  },
};
