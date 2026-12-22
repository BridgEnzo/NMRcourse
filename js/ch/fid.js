import { $, C, H, nf, nt, col, tex, setup, arrow, dash, text, disque, trace, boule, slider, TAU } from '../core.js';

const s = { t: 0, nu: 1, T2: 1.5, play: false };
const TMAX = 3;
const mx = t => Math.cos(TAU * s.nu * t) * Math.exp(-t / s.T2);
const my = t => Math.sin(TAU * s.nu * t) * Math.exp(-t / s.T2);
let R, st;

function draw() {
  const [g, w, h] = setup($('#f_c', R)), c = C();
  const m = 14, size = Math.min(w * 0.42, h * 0.46), r = size / 2 - 6;
  const cx = m + size / 2, cy = m + size / 2;
  const rx0 = m + size + 14, rx1 = w - m, by0 = m + size + 14, by1 = h - m;
  const TX = t => rx0 + t / TMAX * (rx1 - rx0), TY = t => by0 + t / TMAX * (by1 - by0);
  disque(g, cx, cy, r, [[c.x], [c.y]], 5); text(g, 'x', cx + r - 12, cy + 15, c.x); text(g, 'y', cx + 6, cy - r + 13, c.y);
  g.strokeStyle = c.y; g.lineWidth = 1; g.beginPath(); g.moveTo(rx0, cy); g.lineTo(rx1, cy); g.stroke();
  g.strokeStyle = c.x; g.beginPath(); g.moveTo(cx, by0); g.lineTo(cx, by1); g.stroke();
  text(g, 't →', rx1, cy + r + 2, c.mut, '12px system-ui', 'right'); text(g, 't ↓', cx + 8, by1 - 2, c.mut, '12px system-ui');
  text(g, 'Mᵧ(t)', rx0 + 4, m + 12, c.y); text(g, 'Mₓ(t)', m, by0 + 14, c.x);
  g.save(); g.setLineDash([3, 4]); g.strokeStyle = c.mut; g.lineWidth = 1;
  [1, -1].forEach(sg => {
    g.beginPath(); for (let k = 0; k <= 120; k++) { const t = k / 120 * TMAX, e = Math.exp(-t / s.T2) * sg; k ? g.lineTo(TX(t), cy - e * r) : g.moveTo(TX(t), cy - e * r); } g.stroke();
    g.beginPath(); for (let k = 0; k <= 120; k++) { const t = k / 120 * TMAX, e = Math.exp(-t / s.T2) * sg; k ? g.lineTo(cx + e * r, TY(t)) : g.moveTo(cx + e * r, TY(t)); } g.stroke();
  });
  g.restore();
  const n = Math.max(2, Math.ceil(s.t / TMAX * 500));
  const T = Array.from({ length: n + 1 }, (_, k) => k / n * s.t);
  trace(g, T.map(t => [TX(t), cy - my(t) * r]), c.y, 2.2); trace(g, T.map(t => [cx + mx(t) * r, TY(t)]), c.x, 2.2);
  helice(g, c, rx0, by0, rx1 - rx0, by1 - by0);
  g.strokeStyle = c.m; g.globalAlpha = 0.35; g.lineWidth = 1.5; g.beginPath();
  for (let k = 0; k <= n; k++) { const t = k / n * s.t, X = cx + mx(t) * r, Y = cy - my(t) * r; k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.globalAlpha = 1;
  const tx = cx + mx(s.t) * r, ty = cy - my(s.t) * r;
  dash(g, tx, ty, TX(s.t), ty, c.y); dash(g, tx, ty, tx, TY(s.t), c.x);
  g.lineWidth = 5; g.globalAlpha = 0.8;
  g.strokeStyle = c.x; g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, cy); g.stroke();
  g.strokeStyle = c.y; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, ty); g.stroke(); g.globalAlpha = 1;
  arrow(g, cx, cy, tx, ty, c.m, 3.5);
  boule(g, TX(s.t), ty, 5.5, c.y); boule(g, tx, TY(s.t), 5.5, c.x);
  const ph = TAU * s.nu * s.t;
  g.strokeStyle = c.b1; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.22, 0, -(ph % TAU), s.nu > 0); g.stroke();
  eqs();
}
/** le signal complexe s(t) = Mₓ + i Mᵧ : une hélice qui avance avec le temps et se resserre */
function helice(g, c, x, y, w, h) {
  if (w < 90 || h < 60) return; const cy = y + h * 0.56, a = Math.min(h * 0.36, w * 0.16), L = w - 30 - a * 0.6, P = t => [x + 16 + t / TMAX * L + mx(t) * a * 0.55, cy - my(t) * a + mx(t) * a * 0.3];
  g.strokeStyle = 'rgba(178,214,215,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 16, cy); g.lineTo(x + 16 + L, cy); g.stroke();
  const Q = Array.from({ length: 260 }, (_, k) => P(k / 259 * TMAX)); trace(g, Q, c.m, 1.2, null, 0.22); const n = Math.max(2, Math.round(s.t / TMAX * 259)); trace(g, Q.slice(0, n + 1), c.m, 2.2);
  const q = P(s.t); arrow(g, x + 16 + s.t / TMAX * L, cy, q[0], q[1], c.m, 3); text(g, 'les deux à la fois : s(t)', x + w, y + 14, c.mut, '12px system-ui', 'right');
}
function eqs() {
  const t = s.t, ph = 360 * s.nu * t, e = Math.exp(-t / s.T2);
  const Mx = col(H.x, 'M_x(t)'), My = col(H.y, 'M_y(t)');
  tex($('#f_e1', R), String.raw`\varphi(t) = 2\pi\,\nu\,t = 360^\circ\times ${nf(s.nu)}\ \text{Hz}\times ${nf(t)}\ \text{s} = ${col(H.o, nf(ph, 0) + '^\\circ')}`);
  tex($('#f_e2', R), String.raw`\begin{aligned} ${Mx} &= M_0\cos(2\pi\nu t)\,e^{-t/T_2} = ${nf(Math.cos(ph * Math.PI / 180))}\times ${nf(e)} = ${col(H.x, nf(mx(t)))} \\ ${My} &= M_0\sin(2\pi\nu t)\,e^{-t/T_2} = ${nf(Math.sin(ph * Math.PI / 180))}\times ${nf(e)} = ${col(H.y, nf(my(t)))} \end{aligned}`);
  tex($('#f_e3', R), String.raw`s(t) = ${col(H.x, 'M_x')} + i\,${col(H.y, 'M_y')} = M_0\,e^{\,i 2\pi\nu t}\,e^{-t/T_2} = ${nf(mx(t))} ${my(t) < 0 ? '-' : '+'} ${nf(Math.abs(my(t)))}\,i`);
  tex($('#f_l', R), String.raw`\begin{aligned}${Mx}&=\cos(${nf(ph, 0)}^\circ)\,e^{-t/T_2}=${col(H.x, nf(mx(t)))}\\ ${My}&=\sin(${nf(ph, 0)}^\circ)\,e^{-t/T_2}=${col(H.y, nf(my(t)))}\end{aligned}`);
}
const btn = () => { $('#f_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Lancer le FID'; };

export default {
  id: 'fid', nav: 'Précession & FID',
  html: String.raw`
<div class="viz">
  <canvas id="f_c" style="aspect-ratio:1.12/1"></canvas>
  <div class="live" id="f_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="f_t">temps t</label><input id="f_t" type="range" min="0" max="3" step="0.005"><output id="f_to"></output></div>
    <div class="sl"><label for="f_nu">fréquence ν</label><input id="f_nu" type="range" min="-3" max="3" step="0.05"><output id="f_nuo"></output></div>
    <div class="sl"><label for="f_T2">T₂</label><input id="f_T2" type="range" min="0.2" max="5" step="0.05"><output id="f_T2o"></output></div>
    <div class="btns"><button class="pri" id="f_an">▶ Lancer le FID</button></div>
  </div>
</div>
<div class="txt">
  <h2>Un cercle qui tourne donne deux sinusoïdes</h2>
  <p>Après une 90° de phase y (chapitre {{ch:impulsion}}), l'aimantation est couchée sur <span class="x">x</span>. Plus aucune impulsion : elle tourne librement autour de B₀. Dans le référentiel tournant, on ne voit que l'écart à la fréquence de l'émetteur, l'<b>offset ν</b>, qui correspond au déplacement chimique (ν = δ·ν₀·10⁻⁶). L'angle parcouru croît linéairement :</p>
  <div class="eq" id="f_e1"></div>
  <p>Le cercle est vu <b>de dessus</b>. L'ombre du vecteur sur l'axe <span class="x">x</span> descend et trace M<sub>x</sub>(t) ; son ombre sur l'axe <span class="y">y</span> part vers la droite et trace M<sub>y</sub>(t). Un point qui tourne sur un cercle, projeté sur deux axes, donne un <b>cosinus</b> et un <b>sinus</b> :</p>
  <div class="eq" id="f_e2"></div>
  <h3>La relaxation T₂ : une enveloppe exponentielle</h3>
  <p>Les spins perdent peu à peu leur cohérence de phase : la longueur du vecteur décroît comme e<sup>−t/T₂</sup> (pointillés). Le vecteur décrit une spirale et les sinusoïdes s'amortissent : c'est le <b>FID</b> (<i>free induction decay</i>).</p>
  <h3>Deux canaux : les nombres complexes</h3>
  <p>Le récepteur mesure les deux projections à la fois (détection en quadrature). On les range dans un seul nombre complexe ; la formule d'Euler e<sup>iφ</sup> = cos φ + i sin φ résume tout :</p>
  <div class="eq" id="f_e3"></div>
  <div class="try"><b>Essaie :</b> mets ν négatif. Le vecteur tourne dans l'autre sens : M<sub>x</sub> est identique, seul M<sub>y</sub> change de signe. Avec un seul canal, on ne distinguerait pas +ν de −ν : c'est la raison d'être de la détection en quadrature.</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'f_t', s, 't', v => nt(v) + ' s', () => { s.play = false; btn(); draw(); });
    slider(R, 'f_nu', s, 'nu', v => nt(v) + ' Hz', draw);
    slider(R, 'f_T2', s, 'T2', v => nt(v) + ' s', draw);
    $('#f_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.t >= TMAX - 0.01) st.set(0); btn(); });
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    st.set(Math.min(TMAX, s.t + dt * 0.32));
    if (s.t >= TMAX) { s.play = false; btn(); }
    draw();
  },
};
