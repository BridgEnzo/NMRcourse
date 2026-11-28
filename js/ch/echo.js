import { $, C, H, nf, nt, col, tex, setup, arrow, plot, slider, text, TAU } from '../core.js';

// isochromats : quantiles d'une gaussienne
function q(p) { // inverse de la loi normale (approximation rationnelle)
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const r0 = p - 0.5, r = r0 * r0;
  if (Math.abs(r0) < 0.475) return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * r0 / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  return Math.sign(r0) * Math.sqrt(-2 * Math.log(Math.min(p, 1 - p))) * 0.92;
}
const SHOW = 13, NSIG = 301;
const shown = Array.from({ length: SHOW }, (_, k) => q((k + 0.5) / SHOW));
const many = Array.from({ length: NSIG }, (_, k) => q((k + 0.5) / NSIG));
const s = { tau: 0.6, dnu: 2.5, T2: 3, t: 0, play: false, phase: 'x' };
let R, st;
const cache = { key: null };
const TM = () => 3 * s.tau;
// angle de l'isochromat d'offset δ à l'instant t (départ sur +x ; 180° à τ)
function phi(d, t) {
  if (t <= s.tau) return TAU * d * t;
  const p1 = TAU * d * s.tau;
  const after = s.phase === 'x' ? -p1 : Math.PI - p1; // 180°x : réflexion φ→−φ ; 180°y : φ→π−φ
  return after + TAU * d * (t - s.tau);
}
function sig(t) {
  let re = 0, im = 0;
  for (const g of many) { const p = phi(g * s.dnu, t); re += Math.cos(p); im += Math.sin(p); }
  const e = Math.exp(-t / s.T2);
  return [re / NSIG * e, im / NSIG * e];
}
function draw() {
  const c = C();
  {
    const [g, w, h] = setup($('#e_c', R)), cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.4, e = Math.exp(-s.t / s.T2);
    g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.strokeStyle = c.x; g.beginPath(); g.moveTo(cx - r - 6, cy); g.lineTo(cx + r + 6, cy); g.stroke();
    g.strokeStyle = c.y; g.beginPath(); g.moveTo(cx, cy + r + 6); g.lineTo(cx, cy - r - 6); g.stroke();
    text(g, 'x', cx + r + 2, cy + 15, c.x); text(g, 'y', cx + 6, cy - r - 2, c.y);
    shown.forEach((gq, k) => {
      const p = phi(gq * s.dnu, s.t), hue = k / (SHOW - 1);
      const col2 = `hsl(${220 - hue * 200} 70% 50%)`;
      arrow(g, cx, cy, cx + Math.cos(p) * r * e, cy - Math.sin(p) * r * e, col2, 1.6, 0.8);
    });
    const [re, im] = sig(s.t);
    arrow(g, cx, cy, cx + re * r, cy - im * r, c.m, 4.5);
    text(g, s.t < s.tau ? 'défocalisation' : s.t < 2 * s.tau ? 'refocalisation' : s.t < 2 * s.tau + 0.05 ? 'ÉCHO' : 'après l\'écho', 8, 18, c.mut, '600 12px system-ui');
  }
  const key = [s.tau, s.dnu, s.T2, s.phase].join();
  if (cache.key !== key) { // courbes recalculées seulement quand un paramètre change
    const n = 300, Tm = TM(); cache.sp = []; cache.env = []; cache.fidp = []; cache.key = key;
    for (let k = 0; k <= n; k++) {
      const t = k / n * Tm, [re, im] = sig(t);
      cache.sp.push([t, Math.hypot(re, im)]); cache.env.push([t, Math.exp(-t / s.T2)]);
      let a = 0; for (const g of many) a += Math.cos(TAU * g * s.dnu * t); cache.fidp.push([t, Math.abs(a / NSIG) * Math.exp(-t / s.T2)]);
    }
  }
  const { sp, env, fidp } = cache, Tm = TM();
  plot($('#e_p', R), [
    { pts: env, color: c.mut, w: 1.2, dash: true },
    { pts: fidp, color: c.line, w: 1.6 },
    { pts: sp.filter(p => p[0] <= s.t), color: c.m, w: 2.4 },
  ], { xmin: 0, xmax: Tm, ymin: 0, ymax: 1.05, marks: [{ x: s.tau, color: c.b1 }, { x: 2 * s.tau, color: c.m }], xlabel: 't (s) →', title: '|Mxy| : écho (violet), sans 180° (gris)' });
  eqs();
}
function eqs() {
  const d = shown[SHOW - 1] * s.dnu, t = s.t, p = phi(d, t) / TAU * 360;
  const ph = s.phase === 'x' ? String.raw`-2\pi\delta\tau` : String.raw`\pi-2\pi\delta\tau`;
  tex($('#e_l', R), t <= s.tau
    ? String.raw`\varphi_k(t)=2\pi\,\delta_k\,t=360^\circ\times${nf(d)}\times${nf(t)}=${col(H.o, nf(p, 0) + '^\\circ')}`
    : String.raw`\varphi_k(t)=\underbrace{${ph}}_{\text{180° à }\tau}+2\pi\delta_k(t-\tau)=${s.phase === 'x' ? String.raw`2\pi\delta_k(t-2\tau)` : String.raw`\pi+2\pi\delta_k(t-2\tau)`}=${col(H.o, nf(p, 0) + '^\\circ')}`);
}
const btn = () => { $('#e_an', R).textContent = s.play ? '⏸ Pause' : '▶ Lancer'; };

export default {
  id: 'echo', nav: 'Écho de spin',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="e_c" class="sq"></canvas><p class="cap">isochromats vus de dessus (couleur = offset)</p></div>
    <div><canvas id="e_p" class="sq"></canvas><p class="cap">amplitude du signal ; <span class="o">180°</span> à τ, écho à 2τ</p></div>
  </div>
  <div class="live" id="e_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="e_t">temps t</label><input id="e_t" type="range" min="0" max="3" step="0.002"><output id="e_to"></output></div>
    <div class="sl"><label for="e_tau">délai τ</label><input id="e_tau" type="range" min="0.2" max="1" step="0.01"><output id="e_tauo"></output></div>
    <div class="sl"><label for="e_d">inhomogénéité</label><input id="e_d" type="range" min="0" max="6" step="0.1"><output id="e_do"></output></div>
    <div class="sl"><label for="e_T2">T₂</label><input id="e_T2" type="range" min="0.3" max="6" step="0.1"><output id="e_T2o"></output></div>
    <div class="btns"><button class="pri" id="e_an">▶ Lancer</button><button id="e_ph">180° selon x</button></div>
  </div>
</div>
<div class="txt">
  <h2>L'écho de spin : rembobiner le déphasage</h2>
  <p>Le champ B₀ n'est jamais parfaitement homogène. Chaque petite région de l'échantillon (un <b>isochromat</b>) voit un offset légèrement différent δ<sub>k</sub> et tourne à sa propre vitesse. Partis ensemble de x, les isochromats s'étalent en éventail : leur somme (flèche violette) diminue bien plus vite que e<sup>−t/T₂</sup>. C'est la décroissance <b>T₂*</b> :</p>
  <div class="eq" data-tex="\frac{1}{T_2^*}=\frac{1}{T_2}+\pi\,\Delta\nu_{\text{inh}}"></div>
  <h3>Le retournement</h3>
  <p>À t = τ, une impulsion de 180° autour de x retourne l'éventail : chaque angle φ devient −φ. Les isochromats rapides, qui étaient en avance, se retrouvent en retard d'autant, et continuent de tourner à la même vitesse. Tous se rejoignent au même instant, <b>t = 2τ</b>, quel que soit leur offset :</p>
  <div class="eq" data-tex="\varphi_k(2\tau)=-2\pi\delta_k\tau+2\pi\delta_k\tau=0\quad\text{pour tout }k"></div>
  <p>L'équation vivante suit l'isochromat le plus rapide (en rouge). L'écho retrouve l'amplitude <span class="im" data-tex="e^{-2\tau/T_2}"></span> : le déphasage dû à l'inhomogénéité est réversible, la vraie relaxation T₂ ne l'est pas. C'est ainsi qu'on <b>mesure T₂</b> (séquence CPMG : un train d'échos).</p>
  <h3>Ce qu'un écho refocalise</h3>
  <table class="t"><tr><th>180° appliquée sur</th><th>déplacement chimique de I</th><th>de S</th><th>couplage J<sub>IS</sub></th></tr>
  <tr><td>I seulement</td><td>refocalisé</td><td>évolue</td><td>refocalisé</td></tr>
  <tr><td>S seulement</td><td>évolue</td><td>refocalisé</td><td>refocalisé</td></tr>
  <tr><td>I et S</td><td>refocalisé</td><td>refocalisé</td><td><b>évolue</b></td></tr>
  <tr><td>homonucléaire (tous les ¹H)</td><td colspan="2">refocalisés</td><td><b>évolue</b></td></tr></table>
  <p>Ce tableau est la « grammaire » de presque toutes les séquences : INEPT (chapitre {{ch:inept}}), HSQC, découplage au milieu de t₁…</p>
  <div class="try"><b>Essaie :</b> passe la 180° selon y. L'écho se forme sur −x au lieu de +x (φ → π − φ) : même amplitude, phase opposée. Avec plusieurs 180° imparfaites, ce choix change tout (CP contre CPMG).</div>
</div>`,
  init(root) {
    R = root;
    st = slider(R, 'e_t', s, 't', v => nt(v) + ' s', () => { s.play = false; btn(); draw(); });
    slider(R, 'e_tau', s, 'tau', v => nt(v) + ' s', () => { $('#e_t', R).max = TM(); if (s.t > TM()) st.set(TM()); draw(); });
    slider(R, 'e_d', s, 'dnu', v => nt(v, 1) + ' Hz', draw);
    slider(R, 'e_T2', s, 'T2', v => nt(v, 1) + ' s', draw);
    $('#e_t', R).max = TM();
    $('#e_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.t >= TM() - 0.01) st.set(0); btn(); });
    $('#e_ph', R).addEventListener('click', e => { s.phase = s.phase === 'x' ? 'y' : 'x'; e.target.textContent = '180° selon ' + s.phase; draw(); });
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    st.set(Math.min(TM(), s.t + dt * 0.25));
    if (s.t >= TM()) { s.play = false; btn(); }
    draw();
  },
};
