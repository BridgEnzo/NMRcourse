import { $, C, H, nf, nt, col, tex, setup, text, dash, slider, TAU } from '../core.js';

// Spectre ¹H fictif : groupes typiques (δ en ppm), un doublet J = 7 Hz et un système AB
const GROUPS = [
  { d: 0, n: 'TMS', I: 0.6, J: 0 },
  { d: 1.25, n: 'CH₃ (d, 7 Hz)', I: 1, J: 7 },
  { d: 3.35, n: 'OCH₃', I: 1, J: 0 },
  { d: 7.26, n: 'aromatique', I: 0.7, J: 0 },
  { d: 9.8, n: 'CHO', I: 0.4, J: 0 },
];
const s = { B0: 400, ab: 0.12, Jab: 9 }; // MHz ; écart AB en ppm ; J AB en Hz
const AB_C = 4.6; // centre du système AB (ppm)
let R;

function abLines(nu0) { // raies du système AB (Hz par rapport au centre), intensités relatives
  const dv = s.ab * nu0, J = s.Jab, D = Math.hypot(dv, J), s2 = D ? J / D : 1;
  return [[(J + D) / 2, 1 - s2], [(-J + D) / 2, 1 + s2], [(J - D) / 2, 1 + s2], [(-J - D) / 2, 1 - s2]];
}
function lor(x, x0, w) { return 1 / (1 + ((x - x0) / w) ** 2); }

function spectrumPPM() {
  const [g, w, h] = setup($('#c_s', R)), c = C(), L = 8, Rr = 8, T = 18, B = 22;
  const X = d => L + (11 - d) / 11.5 * (w - L - Rr), Y = v => h - B - v * (h - T - B);
  g.strokeStyle = c.line; g.beginPath(); g.moveTo(L, h - B); g.lineTo(w - Rr, h - B); g.stroke();
  for (let d = 0; d <= 10; d += 2) text(g, d, X(d), h - 6, c.mut, '11px system-ui', 'center');
  text(g, 'δ (ppm)', w - Rr, h - 6, c.mut, '11px system-ui', 'right');
  text(g, `spectre ¹H à ${Math.round(s.B0)} MHz, axe en ppm`, L, 12, c.mut, '12px system-ui');
  const lw = Math.max(0.9 / s.B0 * 3, 0.01) / 3; // largeur affichée (ppm)
  const pts = [];
  for (let k = 0; k <= 2400; k++) {
    const d = 11 - k / 2400 * 11.5; let v = 0;
    for (const G of GROUPS) {
      if (G.J) { const dj = G.J / 2 / s.B0; v += G.I / 2 * (lor(d, G.d + dj, lw * 3) + lor(d, G.d - dj, lw * 3)); }
      else v += G.I * lor(d, G.d, lw * 3);
    }
    for (const [f, a] of abLines(s.B0)) v += 0.35 * a * lor(d, AB_C + f / s.B0, lw * 3);
    pts.push([d, v]);
  }
  const mx = Math.max(...pts.map(p => p[1]));
  g.strokeStyle = c.acc; g.lineWidth = 1.6; g.beginPath();
  pts.forEach((p, k) => k ? g.lineTo(X(p[0]), Y(p[1] / mx * 0.9)) : g.moveTo(X(p[0]), Y(p[1] / mx * 0.9))); g.stroke();
  GROUPS.forEach(G => text(g, G.n, X(G.d), T + 10, c.mut, '10px system-ui', 'center'));
  text(g, 'AB', X(AB_C), T + 10, c.b1, '600 10px system-ui', 'center');
}
function zoom(cv, center, halfHz, title, draw) {
  const [g, w, h] = setup(cv), c = C(), L = 8, Rr = 8, T = 18, B = 22;
  const X = hz => L + (halfHz - hz) / (2 * halfHz) * (w - L - Rr), Y = v => h - B - v * (h - T - B);
  g.strokeStyle = c.line; g.beginPath(); g.moveTo(L, h - B); g.lineTo(w - Rr, h - B); g.stroke();
  text(g, title, L, 12, c.mut, '12px system-ui');
  draw(g, X, Y, c, w, h, B);
}
function draw() {
  spectrumPPM();
  // zoom sur le doublet CH3, axe en Hz
  zoom($('#c_d', R), 1.25, 30, 'zoom CH₃ : axe en Hz (centré)', (g, X, Y, c, w, h, B) => {
    const pts = []; for (let k = 0; k <= 400; k++) { const f = -30 + k * 0.15; pts.push([f, 0.5 * lor(f, 3.5, 0.9) + 0.5 * lor(f, -3.5, 0.9)]); }
    g.strokeStyle = c.acc; g.lineWidth = 1.8; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(X(p[0]), Y(p[1] * 1.7)) : g.moveTo(X(p[0]), Y(p[1] * 1.7))); g.stroke();
    [-20, -10, 0, 10, 20].forEach(f => text(g, f, X(f), h - 6, c.mut, '11px system-ui', 'center'));
    text(g, 'J = 7 Hz', X(0), Y(0.95), c.b1, '600 12px system-ui', 'center');
    text(g, `= ${nt(7 / s.B0, 4)} ppm`, X(0), Y(0.66), c.mut, '11px system-ui', 'center');
  });
  // zoom AB
  const span = Math.max(40, s.ab * s.B0 + 3 * s.Jab);
  zoom($('#c_ab', R), AB_C, span, 'système AB : effet de toit', (g, X, Y, c, w, h, B) => {
    const L = abLines(s.B0), pts = [];
    for (let k = 0; k <= 600; k++) { const f = -span + k / 300 * span; let v = 0; for (const [p, a] of L) v += a / 2 * lor(f, p, span / 80); pts.push([f, v]); }
    const mx = Math.max(...pts.map(p => p[1]));
    g.strokeStyle = c.acc; g.lineWidth = 1.8; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(X(p[0]), Y(p[1] / mx * 0.85)) : g.moveTo(X(p[0]), Y(p[1] / mx * 0.85))); g.stroke();
    const dv = s.ab * s.B0;
    dash(g, X(dv / 2), 20, X(dv / 2), h - B, c.mut, 1); dash(g, X(-dv / 2), 20, X(-dv / 2), h - B, c.mut, 1);
    text(g, 'νA', X(dv / 2), h - 6, c.mut, '11px system-ui', 'center'); text(g, 'νB', X(-dv / 2), h - 6, c.mut, '11px system-ui', 'center');
  });
  eqs();
}
function eqs() {
  const dv = s.ab * s.B0, D = Math.hypot(dv, s.Jab);
  tex($('#c_l', R), String.raw`\begin{aligned}\nu-\nu_{\text{TMS}}&=\delta\cdot\nu_0=3{,}35\ \text{ppm}\times${nf(s.B0, 0)}\ \text{MHz}=${col(H.o, nf(3.35 * s.B0, 0) + '\\ \\text{Hz}')}\\ \frac{\Delta\nu_{AB}}{J}&=\frac{${nf(s.ab)}\times${nf(s.B0, 0)}}{${nf(s.Jab, 0)}}=${col(H.o, nf(dv / s.Jab, 1))}\end{aligned}`);
  tex($('#c_e2', R), String.raw`\sin 2\theta=\frac{J}{\sqrt{\Delta\nu^2+J^2}}=\frac{${nf(s.Jab, 0)}}{${nf(D, 1)}}=${nf(s.Jab / D)}\qquad I_{\text{int}}/I_{\text{ext}}=\frac{1+\sin2\theta}{1-\sin2\theta}=${nf((1 + s.Jab / D) / Math.max(1e-6, 1 - s.Jab / D), 1)}`);
}

export default {
  id: 'ppm', nav: 'Déplacement chimique',
  html: String.raw`
<div class="viz">
  <canvas id="c_s" style="height:150px"></canvas>
  <div class="row2" style="margin-top:6px">
    <canvas id="c_d" style="height:130px"></canvas>
    <canvas id="c_ab" style="height:130px"></canvas>
  </div>
  <div class="live" id="c_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="c_B0">spectromètre</label><input id="c_B0" type="range" min="60" max="1200" step="10"><output id="c_B0o"></output></div>
    <div class="sl"><label for="c_ab">écart A–B</label><input id="c_ab" type="range" min="0.01" max="0.5" step="0.005"><output id="c_abo"></output></div>
    <div class="btns"><button data-b="60">60 MHz</button><button data-b="400">400 MHz</button><button data-b="1200">1,2 GHz</button></div>
  </div>
</div>
<div class="txt">
  <h2>Le déplacement chimique : pourquoi on parle en ppm</h2>
  <p>Les électrons qui entourent un noyau créent un petit champ induit qui s'oppose à B₀ : le noyau est <b>blindé</b>. Il ressent un champ effectif légèrement plus faible, et résonne à une fréquence qui dépend de son environnement chimique :</p>
  <div class="eq" data-tex="B_{\text{eff}}=B_0(1-\sigma)\quad\Rightarrow\quad \nu=\frac{\gamma}{2\pi}B_0(1-\sigma)"></div>
  <p>La constante d'écran σ est de l'ordre de 10⁻⁶. Pour obtenir une grandeur indépendante de l'aimant, on mesure l'écart à une référence (le TMS pour ¹H et ¹³C) et on le divise par la fréquence du spectromètre :</p>
  <div class="eq" data-tex="\delta\ (\text{ppm})=\frac{\nu-\nu_{\text{ref}}}{\nu_{\text{ref}}}\times10^6\approx\sigma_{\text{ref}}-\sigma"></div>
  <p>Bouge le curseur du spectromètre : sur l'axe en ppm, les groupes ne bougent pas. En Hz, en revanche, ils s'écartent proportionnellement à ν₀ (équation vivante). C'est ce décalage en Hz qu'on a appelé « offset ν » dans les chapitres {{ch:fid}} et {{ch:fourier}}.</p>
  <h3>Le couplage J, lui, reste en Hz</h3>
  <p>Le couplage scalaire passe par les électrons de liaison et ne dépend pas de B₀ : le doublet du CH₃ garde J = 7 Hz quel que soit l'aimant. En ppm, il devient donc plus étroit à haut champ : les multiplets se séparent mieux des autres signaux. C'est une des raisons de construire des aimants plus puissants.</p>
  <h3>Couplage fort et effet de toit</h3>
  <p>Les règles simples (doublets, triplets…) supposent Δν ≫ J : c'est le <b>couplage faible</b>, utilisé dans tous les autres chapitres. Quand Δν devient comparable à J, les états |αβ⟩ et |βα⟩ se mélangent : les intensités deviennent inégales, les raies intérieures grandissent et les extérieures rapetissent (<b>effet de toit</b>). Pour un système AB :</p>
  <div class="eq" id="c_e2"></div>
  <p>Passe à 60 MHz : le système AB se déforme fortement. À 1,2 GHz, il ressemble à deux doublets ordinaires. Les simulations à deux spins de cette application supposent le couplage faible.</p>
  <h3>Ordres de grandeur</h3>
  <table class="t"><tr><th>noyau</th><th>gamme typique</th><th>référence</th></tr>
  <tr><td>¹H</td><td>0 – 12 ppm</td><td>TMS</td></tr>
  <tr><td>¹³C</td><td>0 – 220 ppm</td><td>TMS</td></tr>
  <tr><td>¹⁵N</td><td>~ 0 – 900 ppm</td><td>NH₃ liquide ou CH₃NO₂</td></tr>
  <tr><td>³¹P</td><td>~ −250 – 250 ppm</td><td>H₃PO₄ 85 %</td></tr></table>
  <div class="try"><b>Essaie :</b> réduis l'écart A–B jusqu'à 0,01 ppm : les deux raies intérieures fusionnent et les extérieures disparaissent presque. Deux protons équivalents (Δν = 0) ne montrent plus aucun couplage, même si J existe.</div>
</div>`,
  init(root) {
    R = root;
    const b0 = slider(R, 'c_B0', s, 'B0', v => Math.round(v) + ' MHz', draw);
    slider(R, 'c_ab', s, 'ab', v => nt(v, 3) + ' ppm', draw);
    R.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => { b0.set(+b.dataset.b); draw(); }));
  },
  draw,
};
