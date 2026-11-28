import { $, C, H, nf, nt, col, tex, setup, arrow, text, sphere, dragView, slider, DEG, TAU } from '../core.js';

const s = { th: 90, ph: 0, play: false };
let R, sp;
// aimantation : basculée de θ (rotation autour de −y… ici de façon à partir vers +x), puis précession d'un angle φ
const M = () => { const a = s.th * DEG, p = s.ph * DEG; return [Math.sin(a) * Math.cos(p), Math.sin(a) * Math.sin(p), Math.cos(a)]; };

function matrix() {
  const [g, w, h] = setup($('#d_m', R)), c = C(), [mx, my, mz] = M();
  const pad = 16, size = Math.min(w, h) - 2 * pad, cell = size / 2, x0 = (w - size) / 2, y0 = (h - size) / 2 + 6;
  // crochets
  g.strokeStyle = c.ink; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x0 + 8, y0); g.lineTo(x0, y0); g.lineTo(x0, y0 + size); g.lineTo(x0 + 8, y0 + size); g.stroke();
  g.beginPath(); g.moveTo(x0 + size - 8, y0); g.lineTo(x0 + size, y0); g.lineTo(x0 + size, y0 + size); g.lineTo(x0 + size - 8, y0 + size); g.stroke();
  text(g, '⟨α|', x0 - 4, y0 + cell / 2 + 4, c.mut, '12px system-ui', 'right');
  text(g, '⟨β|', x0 - 4, y0 + cell * 1.5 + 4, c.mut, '12px system-ui', 'right');
  text(g, '|α⟩', x0 + cell / 2, y0 - 6, c.mut, '12px system-ui', 'center');
  text(g, '|β⟩', x0 + cell * 1.5, y0 - 6, c.mut, '12px system-ui', 'center');
  // populations : barres (écart à ½)
  [[0, mz / 2, c.a], [1, -mz / 2, c.b]].forEach(([k, v, cc]) => {
    const cx = x0 + cell * (k + 0.5), cy = y0 + cell * (k + 0.5), bh = cell * 0.7;
    g.strokeStyle = c.line; g.lineWidth = 1; g.strokeRect(cx - 12, cy - bh / 2, 24, bh);
    g.fillStyle = cc; const hh = v * bh; g.fillRect(cx - 12, cy - hh, 24, hh);
    g.strokeStyle = c.mut; g.beginPath(); g.moveTo(cx - 16, cy); g.lineTo(cx + 16, cy); g.stroke();
    text(g, (v >= 0 ? '+' : '') + nt(v), cx, cy + bh / 2 + 14, c.ink, '12px system-ui', 'center');
  });
  // cohérences : phaseurs complexes
  const co = [[0, 1, mx / 2, -my / 2, 'p = +1'], [1, 0, mx / 2, my / 2, 'p = −1 (détectée)']];
  co.forEach(([i, j, re, im, lab]) => {
    const cx = x0 + cell * (j + 0.5), cy = y0 + cell * (i + 0.5), rr = cell * 0.34;
    g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(cx - rr, cy); g.lineTo(cx + rr, cy); g.moveTo(cx, cy - rr); g.lineTo(cx, cy + rr); g.stroke();
    arrow(g, cx, cy, cx + re * 2 * rr, cy - im * 2 * rr, c.m, 2.6);
    text(g, lab, cx, cy + rr + 14, c.mut, '11px system-ui', 'center');
  });
}
function eqs() {
  const [mx, my, mz] = M();
  const cm = (a, b) => `${nf(a)}${b < 0 ? '-' : '+'}${nf(Math.abs(b))}i`;
  tex($('#d_l', R), String.raw`\sigma=\frac12\begin{pmatrix}${col(H.z, 'M_z')}&${col(H.x, 'M_x')}-i${col(H.y, 'M_y')}\\ ${col(H.x, 'M_x')}+i${col(H.y, 'M_y')}&-${col(H.z, 'M_z')}\end{pmatrix}=\begin{pmatrix}${nf(mz / 2)}&${cm(mx / 2, -my / 2)}\\ ${cm(mx / 2, my / 2)}&${nf(-mz / 2)}\end{pmatrix}`);
  tex($('#d_e3', R), String.raw`\langle \hat I_x\rangle=\mathrm{Tr}(\sigma\hat I_x)=${col(H.x, nf(mx / 2))},\quad \langle \hat I_y\rangle=\mathrm{Tr}(\sigma\hat I_y)=${col(H.y, nf(my / 2))},\quad \langle \hat I_z\rangle=\mathrm{Tr}(\sigma\hat I_z)=${col(H.z, nf(mz / 2))}`);
}
function draw() {
  sphere($('#d_s', R), [{ v: M(), color: C().m }], { shadow: true });
  matrix(); eqs();
}
const btn = () => { $('#d_an', R).textContent = s.play ? '⏸ Pause' : '▶ Précession'; };

export default {
  id: 'matrice', nav: 'Matrice densité',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="d_s" class="sq"></canvas><p class="cap">vecteur d'aimantation</p></div>
    <div><canvas id="d_m" class="sq"></canvas><p class="cap">matrice densité : <span style="color:var(--ca);font-weight:600">populations</span> et <span class="mm">cohérences</span></p></div>
  </div>
  <div class="live" id="d_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="d_th">impulsion θ</label><input id="d_th" type="range" min="0" max="180" step="1"><output id="d_tho"></output></div>
    <div class="sl"><label for="d_ph">précession φ</label><input id="d_ph" type="range" min="0" max="360" step="1"><output id="d_pho"></output></div>
    <div class="btns"><button class="pri" id="d_an">▶ Précession</button></div>
  </div>
</div>
<div class="txt">
  <h2>La matrice densité : populations et cohérences</h2>
  <p>Un échantillon contient ~10²⁰ spins dans des états différents. On ne peut pas suivre chacun : on décrit l'<b>ensemble</b> par l'opérateur densité, la moyenne des projecteurs sur les états individuels :</p>
  <div class="eq" data-tex="\hat\rho=\sum_k p_k\,|\psi_k\rangle\langle\psi_k| ,\qquad \langle \hat A\rangle=\mathrm{Tr}(\hat\rho\,\hat A)"></div>
  <p>À haute température, <span class="im" data-tex="\hat\rho\approx\tfrac12\mathbb 1+\tfrac{\gamma\hbar B_0}{2k_BT}\,\hat I_z"></span>. L'identité ne produit aucun signal : on ne garde que l'<b>écart</b> σ, normalisé par M₀. Pour un spin ½, σ est une matrice 2×2 dont chaque élément a un sens physique :</p>
  <ul>
    <li><b>Diagonale = populations.</b> L'excès dans |α⟩ moins celui dans |β⟩ donne M<sub>z</sub>. Une 180° les échange (inversion), une 90° les égalise.</li>
    <li><b>Hors diagonale = cohérences.</b> Ce sont des nombres complexes : leur module est l'aimantation transverse, leur phase est sa direction dans le plan xy. Une 90° les crée ; pendant la précession, elles tournent (phaseurs violets).</li>
  </ul>
  <div class="eq" id="d_e3"></div>
  <h3>Évolution : la même rotation qu'en classique</h3>
  <p>L'équation de Liouville–von Neumann donne <span class="im" data-tex="\sigma(t)=\hat U\sigma(0)\hat U^\dagger"></span>. Pendant une évolution libre, <span class="im" data-tex="\hat U=e^{-i\Omega t\hat I_z}"></span> : les populations restent fixes et chaque cohérence prend un facteur de phase</p>
  <div class="eq" data-tex="\sigma_{\beta\alpha}(t)=\sigma_{\beta\alpha}(0)\,e^{\,i\Omega t},\qquad \sigma_{\alpha\beta}(t)=\sigma_{\alpha\beta}(0)\,e^{-i\Omega t}"></div>
  <p>C'est exactement la précession du chapitre {{ch:fid}} : pour un spin ½ isolé, la matrice densité et le vecteur de Bloch contiennent la même information. La matrice devient indispensable dès qu'il y a <b>plusieurs spins couplés</b> : 4×4 pour deux spins, avec des cohérences qui n'ont pas d'équivalent vectoriel (zéro et double quanta, chapitre {{ch:operateurs}}).</p>
  <h3>Ordre de cohérence</h3>
  <p>L'élément σ<sub>rs</sub> a l'ordre <span class="im" data-tex="p=M_r-M_s"></span>. Le récepteur ne détecte que p = −1. Les impulsions changent p ; les gradients et les cycles de phase sélectionnent un « chemin » de p : c'est le langage des séquences modernes.</p>
  <div class="try"><b>Essaie :</b> θ = 90° : les deux barres de population sont égales (aucune polarisation), toute l'information est dans les cohérences. θ = 180° : plus de cohérence, populations inversées.</div>
</div>`,
  init(root) {
    R = root;
    slider(R, 'd_th', s, 'th', v => Math.round(v) + '°', draw);
    sp = slider(R, 'd_ph', s, 'ph', v => Math.round(v) + '°', () => { s.play = false; btn(); draw(); });
    $('#d_an', R).addEventListener('click', () => { s.play = !s.play; btn(); });
    dragView($('#d_s', R), draw);
  },
  draw,
  tick(dt) { if (!s.play) return; sp.set((s.ph + dt * 60) % 360); draw(); },
};
