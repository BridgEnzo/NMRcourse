import { $, C, H, nf, nt, col, tex, topCircle, plot, slider, lorentz, TAU } from '../core.js';

const s = { J: 1, nu: 0, T2: 2, t: 0, play: false };
let R, st;
const TM = 3;
function comps(t) { // composantes α (ν+J/2) et β (ν−J/2), départ sur x, amplitude ½ chacune
  const e = Math.exp(-t / s.T2), pa = TAU * (s.nu + s.J / 2) * t, pb = TAU * (s.nu - s.J / 2) * t;
  return [[Math.cos(pa) * e, Math.sin(pa) * e], [Math.cos(pb) * e, Math.sin(pb) * e]];
}
function draw() {
  const c = C(), [a, b] = comps(s.t), net = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  topCircle($('#j_c', R), [
    { v: net, color: c.m, w: 4.5 },
    { v: a, color: c.a, w: 2.6, label: 'α' },
    { v: b, color: c.b, w: 2.6, label: 'β' },
  ]);
  const n = 500, mx = [], env = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n * TM, [p, q] = comps(t);
    mx.push([t, (p[0] + q[0]) / 2]); env.push([t, Math.cos(Math.PI * s.J * t) * Math.exp(-t / s.T2)]);
  }
  const marks = [{ x: s.t, color: c.b1 }];
  if (s.J > 0.05) marks.push({ x: 1 / (2 * s.J), color: c.mut });
  plot($('#j_f', R), [
    { pts: env, color: c.mut, w: 1.2, dash: true }, { pts: env.map(p => [p[0], -p[1]]), color: c.mut, w: 1.2, dash: true },
    { pts: mx.filter(p => p[0] <= s.t), color: c.x, w: 2.2 },
  ], { xmin: 0, xmax: TM, ymin: -1.05, ymax: 1.05, marks, xlabel: 't (s) →', title: 'Mₓ(t) et enveloppe cos(πJt)·e^(−t/T₂)' });
  const sp = [];
  for (let k = 0; k <= 500; k++) { const f = -4 + k / 62.5; sp.push([f, 0.5 * lorentz(f, s.nu + s.J / 2, s.T2)[0] + 0.5 * lorentz(f, s.nu - s.J / 2, s.T2)[0]]); }
  plot($('#j_s', R), [{ pts: sp, color: c.acc, w: 2.2 }], {
    xmin: -4, xmax: 4, rev: true, ymin: -0.05 * s.T2, ymax: Math.max(...sp.map(p => p[1])) * 1.15,
    ticks: [[s.nu + s.J / 2, 'ν+J/2'], [s.nu - s.J / 2, 'ν−J/2']], title: 'spectre : un doublet séparé de J',
  });
  eqs();
}
function eqs() {
  const t = s.t, cj = Math.cos(Math.PI * s.J * t), ph = 360 * s.nu * t, e = Math.exp(-t / s.T2);
  tex($('#j_l', R), String.raw`\begin{aligned}${col(H.x, 'M_x(t)')}&=\cos(2\pi\nu t)\,${col(H.o, '\\cos(\\pi J t)')}\,e^{-t/T_2}\\&=${nf(Math.cos(ph * Math.PI / 180))}\times${col(H.o, nf(cj))}\times${nf(e)}=${col(H.x, nf(Math.cos(ph * Math.PI / 180) * cj * e))}\end{aligned}`);
  tex($('#j_e3', R), String.raw`\text{angle entre }${col(H.a, '\\alpha')}\text{ et }${col(H.b, '\\beta')} = 2\pi J t = 360^\circ\times${nf(s.J)}\times${nf(t)} = ${col(H.o, nf(360 * s.J * t, 0) + '^\\circ')}`);
}
const btn = () => { $('#j_an', R).textContent = s.play ? '⏸ Pause' : '▶ Lancer'; };

export default {
  id: 'couplage', nav: 'Couplage J',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="j_c" class="sq"></canvas><p class="cap">aimantation de I : composantes <span style="color:var(--ca);font-weight:600">S = α</span> et <span style="color:var(--cb);font-weight:600">S = β</span></p></div>
    <div><canvas id="j_f" class="sq"></canvas><p class="cap">le FID montre des battements</p></div>
  </div>
  <canvas id="j_s" style="height:120px;margin-top:6px"></canvas>
  <div class="live" id="j_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="j_t">temps t</label><input id="j_t" type="range" min="0" max="3" step="0.005"><output id="j_to"></output></div>
    <div class="sl"><label for="j_J">couplage J</label><input id="j_J" type="range" min="0" max="3" step="0.05"><output id="j_Jo"></output></div>
    <div class="sl"><label for="j_nu">offset ν</label><input id="j_nu" type="range" min="-2" max="2" step="0.05"><output id="j_nuo"></output></div>
    <div class="btns"><button class="pri" id="j_an">▶ Lancer</button><button id="j_half">t = 1/(2J)</button></div>
  </div>
</div>
<div class="txt">
  <h2>Le couplage J : deux vitesses, un doublet</h2>
  <p>Le spin I « sent » l'état de son voisin S à travers les électrons de liaison. Selon que S est dans l'état α ou β, l'énergie de I est déplacée de ±J/2 :</p>
  <div class="eq" data-tex="\hat H = 2\pi\nu_I\hat I_z + 2\pi\nu_S\hat S_z + 2\pi J\,\hat I_z\hat S_z\quad\Rightarrow\quad \text{raies de I à } \nu_I \pm \tfrac{J}{2}"></div>
  <p>Dans l'échantillon, la moitié des molécules ont S en α, l'autre moitié en β. L'aimantation de I se sépare donc en <b>deux composantes</b> : <span style="color:var(--ca);font-weight:600">α</span> tourne à ν + J/2, <span style="color:var(--cb);font-weight:600">β</span> à ν − J/2. Elles s'écartent l'une de l'autre :</p>
  <div class="eq" id="j_e3"></div>
  <h3>Une formule trigonométrique devenue visible</h3>
  <p>La somme de deux rotations de fréquences voisines se factorise :</p>
  <div class="eq" data-tex="\tfrac12\,e^{i2\pi(\nu+J/2)t}+\tfrac12\,e^{i2\pi(\nu-J/2)t}=e^{i2\pi\nu t}\cos(\pi J t)"></div>
  <p>Le FID est une oscillation à ν modulée par l'enveloppe <b>cos(πJt)</b> (pointillés) : des <b>battements</b>. La transformée de Fourier (chapitre {{ch:fourier}}) transforme ces deux rotations en deux raies : un <b>doublet</b> séparé de J, centré sur ν.</p>
  <h3>En phase et antiphase</h3>
  <p>À t = 1/(2J), les deux composantes sont exactement opposées : l'aimantation nette est nulle, mais l'information n'est pas perdue. C'est un état <b>antiphase</b>, que les opérateurs produits notent 2I<sub>y</sub>S<sub>z</sub> (chapitre {{ch:operateurs}}). Il peut être transféré au spin S : c'est la base de COSY, INEPT et HSQC.</p>
  <div class="eq" data-tex="\hat I_x \xrightarrow{\;\pi J t\,2\hat I_z\hat S_z\;} \hat I_x\cos(\pi J t)+2\hat I_y\hat S_z\sin(\pi J t)"></div>
  <div class="try"><b>Essaie :</b> mets ν = 0 et clique « t = 1/(2J) » : les deux composantes pointent dans des directions opposées et M<sub>x</sub> = 0. Puis mets J = 0 : plus de battements, une seule raie.</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'j_t', s, 't', v => nt(v) + ' s', () => { s.play = false; btn(); draw(); });
    slider(R, 'j_J', s, 'J', v => nt(v) + ' Hz', draw);
    slider(R, 'j_nu', s, 'nu', v => nt(v) + ' Hz', draw);
    $('#j_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.t >= TM - 0.01) st.set(0); btn(); });
    $('#j_half', R).addEventListener('click', () => { if (s.J > 0.05) { st.set(1 / (2 * s.J)); s.play = false; btn(); draw(); } });
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    st.set(Math.min(TM, s.t + dt * 0.4));
    if (s.t >= TM) { s.play = false; btn(); }
    draw();
  },
};
