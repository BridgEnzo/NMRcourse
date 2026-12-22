import { $, C, H, nf, nt, col, tex, sphere, dragView, plot, slider, DEG, TAU } from '../core.js';

const s = { th: 90, T1: 2, T2: 0.8, nu: 0.8, t: 0, play: false };
const TM = () => 10;
let R, st;
function M(t) {
  const a = s.th * DEG, e2 = Math.exp(-t / s.T2), e1 = Math.exp(-t / s.T1), p = TAU * s.nu * t;
  const mxy = Math.sin(a) * e2; // départ sur +x (impulsion de phase −y... ici : rotation autour de y)
  return [mxy * Math.cos(p), mxy * Math.sin(p), 1 + (Math.cos(a) - 1) * e1];
}
function draw() {
  const c = C(), Tm = TM();
  const trail = []; for (let k = 0; k <= 240; k++) trail.push(M(s.t * k / 240));
  const v = M(s.t);
  sphere($('#r_s', R), [{ v, color: c.m }], { trail, shadow: true });
  const n = 300, mz = [], mxy = [];
  for (let k = 0; k <= n; k++) { const t = k / n * Tm, m = M(t); mz.push([t, m[2]]); mxy.push([t, Math.hypot(m[0], m[1])]); }
  const marks = [{ x: s.t, color: c.b1 }];
  const opt = { xmin: 0, xmax: Tm, ymin: -1.08, ymax: 1.08, marks, xlabel: 't (s) →', title: 'Mz (bleu), |Mxy| (vert)', yticks: [[1, 'M₀'], [0, '0'], [-1, '−M₀']] };
  if (Math.abs(s.th - 180) < 1) opt.dots = [{ x: s.T1 * Math.LN2, y: 0, color: c.z, r: 5 }];
  plot($('#r_p', R), [{ pts: mz, color: c.z, w: 2.4 }, { pts: mxy, color: c.y, w: 2.4 }], opt);
  eqs(v);
}
function eqs(v) {
  const t = s.t, e1 = Math.exp(-t / s.T1), e2 = Math.exp(-t / s.T2), a = s.th * DEG;
  tex($('#r_l', R), String.raw`\begin{aligned}${col(H.z, 'M_z(t)')}&=1+(\cos\theta-1)\,e^{-t/T_1}=1+(${nf(Math.cos(a) - 1)})\times${nf(e1)}=${col(H.z, nf(v[2]))}\\ ${col(H.y, '|M_{xy}(t)|')}&=\sin\theta\,e^{-t/T_2}=${nf(Math.sin(a))}\times${nf(e2)}=${col(H.y, nf(Math.hypot(v[0], v[1])))}\end{aligned}`);
  tex($('#r_e2', R), String.raw`t_{\text{nul}} = T_1\ln 2 = ${nf(s.T1)}\times 0{,}693 = ${nf(s.T1 * Math.LN2)}\ \text{s}`);
  const warn = s.T2 > 2 * s.T1;
  $('#r_w', R).hidden = !warn;
}
const btn = () => { $('#r_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Lancer'; };

export default {
  id: 'relaxation', nav: 'Relaxation & Bloch',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="r_s" class="sq"></canvas><p class="cap">trajectoire de l'aimantation</p></div>
    <div><canvas id="r_p" class="sq"></canvas><p class="cap"><span class="z">M<sub>z</sub></span> et <span class="y">|M<sub>xy</sub>|</span> au cours du temps</p></div>
  </div>
  <div class="live" id="r_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="r_t">temps t</label><input id="r_t" type="range" min="0" max="10" step="0.01"><output id="r_to"></output></div>
    <div class="sl"><label for="r_th">impulsion θ</label><input id="r_th" type="range" min="0" max="180" step="1"><output id="r_tho"></output></div>
    <div class="sl"><label for="r_T1">T₁</label><input id="r_T1" type="range" min="0.2" max="4" step="0.05"><output id="r_T1o"></output></div>
    <div class="sl"><label for="r_T2">T₂</label><input id="r_T2" type="range" min="0.1" max="4" step="0.05"><output id="r_T2o"></output></div>
    <div class="btns"><button class="pri" id="r_an">▶ Lancer</button><button data-th="90">après 90°</button><button data-th="180">inversion 180°</button></div>
    <p class="note" id="r_w" hidden>⚠ T₂ &gt; 2T₁ est physiquement impossible : la perte de cohérence ne peut pas être plus lente que le retour des populations.</p>
  </div>
</div>
<div class="txt">
  <h2>Les équations de Bloch : retour à l'équilibre</h2>
  <p>Après une impulsion, l'aimantation n'est plus à l'équilibre. Felix Bloch a ajouté à la précession deux termes de relaxation, avec deux constantes de temps différentes :</p>
  <div class="eq" data-tex="\frac{dM_{x,y}}{dt}=\gamma(\mathbf M\times\mathbf B)_{x,y}-\frac{M_{x,y}}{T_2},\qquad \frac{dM_z}{dt}=\gamma(\mathbf M\times\mathbf B)_z-\frac{M_z-M_0}{T_1}"></div>
  <ul>
    <li><b class="z">T₁, relaxation longitudinale</b> (spin-réseau) : les populations reviennent à la distribution de Boltzmann par échange d'énergie avec le milieu. M<sub>z</sub> remonte vers M₀.</li>
    <li><b class="y">T₂, relaxation transverse</b> (spin-spin) : les spins perdent leur cohérence de phase, sans échange d'énergie. M<sub>xy</sub> décroît vers 0. Toujours T₂ ≤ 2T₁ ; en solution, souvent T₂ ≈ T₁ pour les petites molécules.</li>
  </ul>
  <p>Résolues après une impulsion d'angle θ, ces équations donnent des exponentielles (équation vivante sous les dessins). Sur la sphère, la pointe du vecteur décrit une <b>spirale</b> qui remonte vers le pôle : elle tourne (précession), se rapproche de l'axe (T₂) et remonte (T₁).</p>
  <h3>Mesurer T₁ : l'inversion-récupération</h3>
  <p>Avec θ = 180°, M<sub>z</sub> part de −M₀ et vaut <span class="im" data-tex="M_z(t)=M_0(1-2e^{-t/T_1})"></span>. Elle s'annule à :</p>
  <div class="eq" id="r_e2"></div>
  <p>C'est la séquence Bruker <i>t1ir</i> : 180° – délai variable <i>vd</i> – 90° – acquisition. On lit M<sub>z</sub> pour chaque <i>vd</i> et on ajuste l'exponentielle (point bleu = annulation).</p>
  <h3>Conséquence pratique : le délai de relaxation d1</h3>
  <p>Avant de répéter une expérience, il faut laisser M<sub>z</sub> remonter : à t = 5T₁, il reste moins de 1 % d'écart. Avec un délai plus court, on gagne du temps en réduisant l'angle (angle d'Ernst : <span class="im" data-tex="\cos\theta_E=e^{-T_R/T_1}"></span>, Bruker <i>zg30</i>).</p>
  <div class="try"><b>Essaie :</b> mets T₂ très court devant T₁. L'aimantation transverse disparaît vite, mais il faut longtemps pour que M<sub>z</sub> revienne : on passe longtemps près du centre de la sphère, sans aucun signal.</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'r_t', s, 't', v => nt(v) + ' s', () => { s.play = false; btn(); draw(); });
    const th = slider(R, 'r_th', s, 'th', v => Math.round(v) + '°', draw);
    slider(R, 'r_T1', s, 'T1', v => nt(v) + ' s', draw);
    slider(R, 'r_T2', s, 'T2', v => nt(v) + ' s', draw);
    R.querySelectorAll('[data-th]').forEach(b => b.addEventListener('click', () => { th.set(+b.dataset.th); st.set(0); s.play = true; btn(); draw(); }));
    $('#r_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.t >= 9.9) st.set(0); btn(); });
    dragView($('#r_s', R), draw);
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    st.set(Math.min(10, s.t + dt * 0.5));
    if (s.t >= 10) { s.play = false; btn(); }
    draw();
  },
};
