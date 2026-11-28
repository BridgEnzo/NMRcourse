import { $, C, H, nf, nt, col, tex, setup, arrow, plot, slider, lorentz, TAU } from '../core.js';

const s = { f: 0, nu: 1, T2: 1.5, two: false, nu2: -2.2, a2: 0.7, sweep: false, trace: [] };
const lines = () => s.two ? [[1, s.nu], [s.a2, s.nu2]] : [[1, s.nu]];
const ReS = f => lines().reduce((a, [A, nu]) => a + A * lorentz(f, nu, s.T2)[0], 0);
const ImS = f => lines().reduce((a, [A, nu]) => a + A * lorentz(f, nu, s.T2)[1], 0);
let R, sf;

function draw() {
  const c = C(), Tend = Math.min(6 * s.T2, 14), N = 700, dt = Tend / N;
  const amp = lines().reduce((a, l) => a + l[0], 0);
  const pts = [];
  for (let k = 0; k <= N; k++) {
    const t = k * dt, e = Math.exp(-t / s.T2);
    let r = 0, i = 0;
    for (const [A, nu] of lines()) { r += A * Math.cos(TAU * nu * t) * e; i += A * Math.sin(TAU * nu * t) * e; }
    const a = -TAU * s.f * t, ca = Math.cos(a), sa = Math.sin(a);
    pts.push([t, r * ca - i * sa, r * sa + i * ca]);
  }
  {
    const [g, w, h] = setup($('#ft_w', R)), cx = w / 2, cy = h / 2, Rr = Math.min(w, h) * 0.42 / amp;
    g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(8, cy); g.lineTo(w - 8, cy); g.moveTo(cx, 8); g.lineTo(cx, h - 8); g.stroke();
    g.fillStyle = c.mut; g.font = '11px system-ui'; g.fillText('Re', w - 22, cy - 4); g.fillText('Im', cx + 4, 16);
    g.lineWidth = 1.6;
    for (let k = 1; k <= N; k++) {
      const a = pts[k - 1], b = pts[k];
      g.strokeStyle = c.acc; g.globalAlpha = 0.15 + 0.75 * Math.exp(-a[0] / s.T2);
      g.beginPath(); g.moveTo(cx + a[1] * Rr, cy - a[2] * Rr); g.lineTo(cx + b[1] * Rr, cy - b[2] * Rr); g.stroke();
    }
    g.globalAlpha = 1;
    const sc = Rr / s.T2;
    arrow(g, cx, cy, cx + ReS(s.f) * sc, cy - ImS(s.f) * sc, c.b1, 3.5);
  }
  plot($('#ft_q', R), [{ pts: pts.map(p => [p[0], p[1]]), color: c.ink, w: 1.2, fill: [c.z, c.b1], alpha: 0.9 }],
    { xmin: 0, xmax: Tend, ymin: -amp * 1.1, ymax: amp * 1.1, xlabel: 't →', bottom: 14, top: 8 });
  let mxv = s.T2 * 0.3; for (let k = 0; k <= 300; k++) mxv = Math.max(mxv, ReS(-6 + k / 25));
  const full = []; for (let k = 0; k <= 600; k++) { const f = -6 + k / 50; full.push([f, ReS(f)]); }
  plot($('#ft_sp', R), [
    { pts: full, color: c.acc, w: 2, alpha: s.trace.length ? 0.25 : 1 },
    { pts: s.trace.map(f => [f, ReS(f)]), color: c.acc, w: 2.4 },
  ], {
    xmin: -6, xmax: 6, ymin: -0.08 * mxv, ymax: mxv * 1.1, rev: true, marks: [{ x: s.f }], dots: [{ x: s.f, y: ReS(s.f), color: c.b1 }],
    ticks: [-6, -4, -2, 0, 2, 4, 6].map(f => [f, String(f).replace('-', '−')]), title: 'spectre Re S(f) — fréquences croissantes vers la gauche',
  });
  eqs();
}
function eqs() {
  const re = ReS(s.f);
  tex($('#ft_e2', R), String.raw`\mathrm{Re}\,S(f) = \int_0^{\infty}\Big[\,${col(H.x, 'M_x(t)')}\cos(2\pi f t) + ${col(H.y, 'M_y(t)')}\sin(2\pi f t)\Big]dt = ${col(H.o, nf(re))}\quad(f = ${nf(s.f)}\ \text{Hz})`);
  tex($('#ft_e3', R), String.raw`S(f) = \frac{M_0}{1/T_2 + i\,2\pi(f-\nu)}\;\Rightarrow\;\mathrm{Re}\,S(f) = \frac{M_0T_2}{1+\big[2\pi(f-\nu)T_2\big]^2},\qquad M_0T_2 = ${nf(s.T2)},\quad \Delta\nu_{1/2} = \frac{1}{\pi T_2} = ${nf(1 / (Math.PI * s.T2))}\ \text{Hz}`);
  tex($('#ft_l', R), String.raw`\begin{aligned}&\mathrm{Re}\,S(f)=\textstyle\int_0^\infty\big[${col(H.x, 'M_x')}\cos 2\pi f t+${col(H.y, 'M_y')}\sin 2\pi f t\big]dt\\ &f=${nf(s.f)}\ \text{Hz}\ \Rightarrow\ \mathrm{Re}\,S=${col(H.o, nf(re))}\end{aligned}`);
}

export default {
  id: 'fourier', nav: 'Transformée de Fourier',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="ft_w" class="sq"></canvas><p class="cap">s(t)·e<sup>−i2πft</sup> dans le plan complexe ; flèche = somme</p></div>
    <div><canvas id="ft_q" class="sq"></canvas><p class="cap">partie réelle du produit ; aire = Re S(f)</p></div>
  </div>
  <canvas id="ft_sp" style="height:140px;margin-top:6px"></canvas>
  <div class="live" id="ft_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="ft_f">fréquence test f</label><input id="ft_f" type="range" min="-6" max="6" step="0.02"><output id="ft_fo"></output></div>
    <div class="sl"><label for="ft_nu">raie ν</label><input id="ft_nu" type="range" min="-4" max="4" step="0.05"><output id="ft_nuo"></output></div>
    <div class="sl"><label for="ft_T2">T₂</label><input id="ft_T2" type="range" min="0.2" max="5" step="0.05"><output id="ft_T2o"></output></div>
    <div class="btns"><button class="pri" id="ft_an">▶ Balayer f</button><button id="ft_two">+ 2ᵉ raie</button></div>
  </div>
</div>
<div class="txt">
  <h2>La transformée de Fourier cherche à quelle vitesse le signal tourne</h2>
  <p>Le FID est un vecteur qui tourne à ν en rétrécissant. Pour retrouver ν, on lui impose une <b>rotation test</b> dans l'autre sens, à une fréquence f, puis on additionne tous les points :</p>
  <div class="eq" data-tex="S(f) = \int_0^{\infty} s(t)\,e^{-i2\pi f t}\,dt"></div>
  <p>Dessin de gauche : la courbe s(t)·e<sup>−i2πft</sup>. Si f ≠ ν, elle continue de tourner et s'enroule autour de l'origine : les contributions se compensent et la somme (<span class="o">flèche orange</span>) est petite. Quand <b>f = ν</b>, la rotation est exactement annulée : tous les points restent du même côté, ils s'additionnent. Le spectre n'est que cette somme, tracée pour chaque f.</p>
  <h3>Les cosinus et sinus dans l'intégrale</h3>
  <p>En développant avec Euler, la partie réelle du spectre est une intégrale de produits de cosinus et de sinus. C'est l'aire colorée du dessin de droite : positive en bleu, négative en orange.</p>
  <div class="eq" id="ft_e2"></div>
  <h3>Le résultat exact : une lorentzienne</h3>
  <p>Pour un FID M₀e<sup>i2πνt</sup>e<sup>−t/T₂</sup>, l'intégrale se calcule à la main :</p>
  <div class="eq" id="ft_e3"></div>
  <p>La raie est centrée sur ν, sa hauteur vaut M₀T₂ et sa largeur à mi-hauteur 1/(πT₂). La partie imaginaire donne la forme <b>dispersive</b> : c'est pour la faire disparaître qu'on « phase » un spectre.</p>
  <h3>En pratique : un FID échantillonné</h3>
  <p>Le spectromètre mesure le FID en points espacés de Δt (Bruker : <i>DW</i>) et calcule une transformée de Fourier discrète. La largeur spectrale est <span class="im" data-tex="SW = 1/\Delta t"></span> : une raie hors de cette fenêtre est repliée. La résolution est limitée par la durée d'acquisition : <span class="im" data-tex="\delta\nu \approx 1/AQ"></span>.</p>
  <div class="try"><b>Essaie :</b> ajoute une 2ᵉ raie. Le FID devient une somme de deux rotations (des battements) et la transformée de Fourier les sépare en deux pics : c'est la <b>linéarité</b>. Puis réduis T₂ : les raies s'élargissent et finissent par se confondre.</div>
</div>`,
  init(root) {
    R = root;
    sf = slider(R, 'ft_f', s, 'f', v => nt(v) + ' Hz', () => { s.sweep = false; s.trace = []; draw(); });
    slider(R, 'ft_nu', s, 'nu', v => nt(v) + ' Hz', draw);
    slider(R, 'ft_T2', s, 'T2', v => nt(v) + ' s', draw);
    $('#ft_an', R).addEventListener('click', () => { s.sweep = true; sf.set(6); s.trace = []; });
    $('#ft_two', R).addEventListener('click', e => { s.two = !s.two; e.target.classList.toggle('sel', s.two); e.target.textContent = s.two ? '− 2ᵉ raie' : '+ 2ᵉ raie'; draw(); });
  },
  draw,
  tick(dt) {
    if (!s.sweep) return;
    sf.set(Math.max(-6, s.f - dt * 1.6)); s.trace.push(s.f);
    if (s.f <= -6) s.sweep = false;
    draw();
  },
};
