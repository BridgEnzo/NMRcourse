import { $, C, H, nf, nt, col, tex, setup, text, plot, slider, DEG } from '../core.js';

const s = { th: 135 };
let R, st;
const F = { // dépendance angulaire (relative au gain γH/γC)
  CH: t => Math.sin(t),
  CH2: t => 2 * Math.sin(t) * Math.cos(t),
  CH3: t => 3 * Math.sin(t) * Math.cos(t) ** 2,
};
const COL = () => { const c = C(); return { CH: c.x, CH2: c.y, CH3: c.z, Cq: c.mut }; };
const PEAKS = [['CH3', 18, 'CH₃'], ['CH2', 35, 'CH₂'], ['CH', 72, 'CH'], ['Cq', 140, 'C quaternaire']];

function draw() {
  const c = C(), K = COL(), t = s.th * DEG;
  const series = Object.keys(F).map(k => { const pts = []; for (let d = 0; d <= 180; d += 1) pts.push([d, F[k](d * DEG)]); return { pts, color: K[k], w: 2.4 }; });
  plot($('#dp_c', R), series, {
    xmin: 0, xmax: 180, ymin: -1.3, ymax: 1.3, marks: [{ x: s.th }], xlabel: 'θ (°) →',
    ticks: [[45, '45°'], [90, '90°'], [135, '135°']],
    dots: Object.keys(F).map(k => ({ x: s.th, y: F[k](t), color: K[k] })), title: 'intensité relative en fonction de l\'angle θ',
  });
  // spectre ¹³C en bâtons
  const [g, w, h] = setup($('#dp_s', R)), y0 = h / 2 + 4, A = (h / 2 - 22);
  const X = d => 14 + (160 - d) / 160 * (w - 28);
  g.strokeStyle = c.line; g.beginPath(); g.moveTo(8, y0); g.lineTo(w - 8, y0); g.stroke();
  text(g, `spectre DEPT-${Math.round(s.th)} (¹³C, découplé)`, 8, 14, c.mut, '12px system-ui');
  PEAKS.forEach(([k, d, lab]) => {
    const v = k === 'Cq' ? 0 : F[k](t), x = X(d);
    g.strokeStyle = K[k]; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - v / 2.3 * A * 2); g.stroke();
    text(g, lab, x, v >= 0 ? y0 + 16 : y0 - 6, K[k], '600 12px system-ui', 'center');
    if (k === 'Cq') text(g, '(absent)', x, y0 + 30, c.mut, '11px system-ui', 'center');
  });
  text(g, 'δ ¹³C (ppm) ←', w - 8, h - 4, c.mut, '11px system-ui', 'right');
  eqs();
}
function eqs() {
  const t = s.th * DEG, sn = Math.sin(t), cs = Math.cos(t);
  tex($('#dp_l', R), String.raw`\theta=${Math.round(s.th)}^\circ:\quad ${col(H.x, '\\mathrm{CH}')}\propto\sin\theta=${nf(sn)},\quad ${col(H.y, '\\mathrm{CH_2}')}\propto 2\sin\theta\cos\theta=${nf(2 * sn * cs)},\quad ${col(H.z, '\\mathrm{CH_3}')}\propto 3\sin\theta\cos^2\theta=${nf(3 * sn * cs * cs)}`);
}

export default {
  id: 'dept', nav: 'DEPT',
  html: String.raw`
<div class="viz">
  <canvas id="dp_c" style="height:190px"></canvas>
  <canvas id="dp_s" style="height:150px;margin-top:6px"></canvas>
  <div class="live" id="dp_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="dp_th">angle θ</label><input id="dp_th" type="range" min="0" max="180" step="1"><output id="dp_tho"></output></div>
    <div class="btns"><button data-t="45">DEPT-45</button><button data-t="90">DEPT-90</button><button data-t="135">DEPT-135</button></div>
  </div>
</div>
<div class="txt">
  <h2>DEPT : compter les protons d'un carbone</h2>
  <p>Le DEPT (<i>Distortionless Enhancement by Polarization Transfer</i>) transfère, comme l'INEPT (chapitre {{ch:inept}}), la polarisation des ¹H vers le ¹³C. Sa particularité : la dernière impulsion ¹H a un angle <b>θ réglable</b>, et l'intensité de chaque carbone dépend de θ d'une façon qui dépend du <b>nombre de protons</b> qu'il porte.</p>
  <div class="eq" data-tex="90^\circ_x(^1\mathrm H)-\tfrac{1}{2J}-180^\circ(^1\mathrm H),\,90^\circ(^{13}\mathrm C)-\tfrac{1}{2J}-\theta_y(^1\mathrm H),\,180^\circ(^{13}\mathrm C)-\tfrac{1}{2J}-\text{acq}(^{13}\mathrm C)"></div>
  <h3>D'où viennent sin θ, 2 sin θ cos θ et 3 sin θ cos² θ ?</h3>
  <p>Après les deux premières impulsions, le système est dans une cohérence à plusieurs quanta qui implique le ¹³C et <b>un</b> de ses protons, tandis que les n − 1 autres protons sont dans l'état z. L'impulsion θ fait deux choses :</p>
  <ul>
    <li>sur le proton « actif », elle convertit la cohérence en aimantation transférable : facteur <b>sin θ</b> ;</li>
    <li>sur chacun des n − 1 autres protons, elle laisse une fraction <b>cos θ</b> de leur aimantation z : facteur <b>cos<sup>n−1</sup> θ</b>.</li>
  </ul>
  <p>Comme chacun des n protons peut jouer le rôle actif, on obtient :</p>
  <div class="eq" data-tex="I_{\mathrm{CH}_n}(\theta)\ \propto\ n\,\sin\theta\,\cos^{\,n-1}\theta\qquad(n=1,2,3)"></div>
  <h3>Lire les trois spectres</h3>
  <table class="t"><tr><th>expérience</th><th>CH</th><th>CH₂</th><th>CH₃</th><th>C quaternaire</th></tr>
  <tr><td>DEPT-45</td><td>+</td><td>+</td><td>+</td><td>absent</td></tr>
  <tr><td>DEPT-90</td><td>+</td><td>0</td><td>0</td><td>absent</td></tr>
  <tr><td>DEPT-135</td><td>+</td><td><b>−</b></td><td>+</td><td>absent</td></tr></table>
  <p>Avec DEPT-90 on isole les CH ; avec DEPT-135, les CH₂ sont négatifs. En combinant les spectres, on attribue chaque carbone. Les carbones quaternaires, sans proton, ne reçoivent rien : ils n'apparaissent pas (on les repère par différence avec le spectre ¹³C normal).</p>
  <p class="note">Dans la séquence réelle, les délais valent 1/(2J) avec J ≈ 145 Hz (Bruker : <i>dept135</i>, <i>cnst2</i> = J). Comme pour l'INEPT, un J différent rend le transfert partiel. Ce chapitre utilise la formule analytique ; le constructeur de séquences ne simule que deux spins (CH).</p>
  <div class="try"><b>Essaie :</b> cherche l'angle où le CH₃ est maximal (≈ 35°) et celui où le CH₂ s'annule (90°). Pourquoi DEPT-135 plutôt que DEPT-150 ? Compare l'intensité des CH₂ et le contraste de signe.</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'dp_th', s, 'th', v => Math.round(v) + '°', draw);
    R.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { st.set(+b.dataset.t); draw(); }));
  },
  draw,
};
