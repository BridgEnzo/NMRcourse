import { $, C, H, nf, nt, col, tex, setup, arrow, text, disque, jauge, sphere, dragView, slider, DEG, TAU } from '../core.js';

const s = { th: 90, ph: 0, play: false };
let R, sp;
// aimantation : basculée de θ (rotation autour de −y… ici de façon à partir vers +x), puis précession d'un angle φ
const M = () => { const a = s.th * DEG, p = s.ph * DEG; return [Math.sin(a) * Math.cos(p), Math.sin(a) * Math.sin(p), Math.cos(a)]; };

function matrix() {
  const [g, w, h] = setup($('#d_m', R)), c = C(), [mx, my, mz] = M();
  const hx = 32, top = 22, W = Math.min(w - hx - 10, h * 1.35), Hh = h - top - 6, x0 = (w - W - hx) / 2 + hx, y0 = top, cx = [x0 + W * 0.25, x0 + W * 0.75], cy = [y0 + Hh * 0.25, y0 + Hh * 0.75], rr = Math.min(W * 0.2, Hh * 0.25 - 14);
  g.strokeStyle = c.ink; g.lineWidth = 2; // crochets
  for (const [x, d] of [[x0, 7], [x0 + W, -7]]) { g.beginPath(); g.moveTo(x + d, y0); g.lineTo(x, y0); g.lineTo(x, y0 + Hh); g.lineTo(x + d, y0 + Hh); g.stroke(); }
  ['α', 'β'].forEach((l, k) => { text(g, `⟨${l}|`, x0 - 5, cy[k] + 4, c.mut, '13px system-ui', 'right'); text(g, `|${l}⟩`, cx[k], y0 - 7, c.mut, '13px system-ui', 'center'); });
  [[0, mz, c.a], [1, -mz, c.b]].forEach(([k, v, cc]) => { jauge(g, cx[k], cy[k] - 8, rr, v, cc, Math.max(14, rr * 0.5)); text(g, (v >= 0 ? '+' : '') + nt(v / 2), cx[k], cy[k] + rr + 10, c.ink, '12px system-ui', 'center'); }); // populations (écart à ½)
  [[0, 1, mx, -my, 'p = +1'], [1, 0, mx, my, w < 230 ? 'p = −1' : 'p = −1 (détectée)']].forEach(([i, j, re, im, l]) => { disque(g, cx[j], cy[i] - 8, rr, null, 0); arrow(g, cx[j], cy[i] - 8, cx[j] + re * rr, cy[i] - 8 - im * rr, c.m, 3); text(g, l, cx[j], cy[i] + rr + 10, i ? c.m : c.mut, '12px system-ui', 'center'); }); // cohérences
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
const btn = () => { $('#d_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Précession'; };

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
  tick(dt) { if (!s.play) return; sp.set((s.ph + dt * 40) % 360); draw(); },
};
