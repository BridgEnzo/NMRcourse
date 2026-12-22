import { $, C, H, nf, nt, col, tex, setup, text, titre, rgba, plot, slider, lorentz, TAU } from '../core.js';

const s = { k: 6, m: 0.35, nA: 2.5, nX: -1.5, play: false, acc: 0 };
const NI = 48, SW1 = 8, T2 = 1.2;    // incréments t₁, largeur spectrale F1 (Hz), T₂
const dt1 = () => 1 / SW1;
let R, sk;
const mapCache = { key: null };
// amplitude de transfert : a[j][k] = part du signal modulé par ν_j en t₁ et détecté à ν_k en t₂
const amps = () => [[1 - s.m, s.m], [s.m, 1 - s.m]];
const nus = () => [s.nA, s.nX];

function rowAmp(t1, k) { // amplitude de la raie k (en F2) pour l'incrément t₁
  const a = amps(), nu = nus(); let v = 0;
  for (let j = 0; j < 2; j++) v += a[j][k] * Math.cos(TAU * nu[j] * t1) * Math.exp(-t1 / T2);
  return v;
}
function draw() {
  const c = C(), t1 = s.k * dt1(), nu = nus();
  // ---- empilement de FID (partie réelle) ----
  {
    const [g, w, h] = setup($('#t_w', R)), rows = 16, Tm = 2.5;
    titre(g, 'une FID par t₁ (↓)', 8, 15, w - 12, c.ink);
    for (let r = 0; r < rows; r++) {
      const kk = Math.round(r * (NI - 1) / (rows - 1)), tt1 = kk * dt1(), y0 = 26 + r * (h - 34) / rows, amp = (h - 34) / rows * 0.9;
      g.strokeStyle = Math.abs(kk - s.k) <= (NI - 1) / (rows - 1) / 2 ? c.b1 : c.ink;
      g.globalAlpha = Math.abs(kk - s.k) <= (NI - 1) / (rows - 1) / 2 ? 1 : 0.45; g.lineWidth = 1.2; g.beginPath();
      for (let i = 0; i <= 160; i++) {
        const t2 = i / 160 * Tm; let v = 0;
        for (let k = 0; k < 2; k++) v += rowAmp(tt1, k) * Math.cos(TAU * nu[k] * t2);
        v *= Math.exp(-t2 / T2);
        const x = 8 + i / 160 * (w - 16), y = y0 + amp / 2 - v * amp / 1.3;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke(); g.globalAlpha = 1;
    }
  }
  // ---- interférogramme : hauteur de chaque raie F2 en fonction de t₁ ----
  {
    const ptsA = [], ptsX = [];
    for (let k = 0; k < NI; k++) { ptsA.push([k * dt1(), rowAmp(k * dt1(), 0)]); ptsX.push([k * dt1(), rowAmp(k * dt1(), 1)]); }
    plot($('#t_i', R), [{ pts: ptsA, color: c.a, w: 2 }, { pts: ptsX, color: c.b, w: 2 }], {
      xmin: 0, xmax: (NI - 1) * dt1(), ymin: -1.05, ymax: 1.05, marks: [{ x: t1 }], xlabel: 't₁ (s) →',
      dots: [{ x: t1, y: rowAmp(t1, 0), color: c.a }, { x: t1, y: rowAmp(t1, 1), color: c.b }], title: 'interférogramme de Hₐ et Hₓ',
    });
  }
  // ---- carte 2D ----
  {
    const [g, w, h] = setup($('#t_m', R)), L = 30, B = 22, T = 20, Rm = 8, F = 4;
    const X = f => L + (F - f) / (2 * F) * (w - L - Rm), Y = f => T + (F - f) / (2 * F) * (h - T - B);
    const img = g.createImageData(1, 1); void img;
    const nx = 90, ny = 70, a = amps();
    const cellW = (w - L - Rm) / nx, cellH = (h - T - B) / ny;
    const key = [s.m, s.nA, s.nX].join();
    if (mapCache.key !== key) {
    let mx = 0; const vals = [];
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const f2 = F - (ix + 0.5) / nx * 2 * F, f1 = F - (iy + 0.5) / ny * 2 * F; let v = 0;
      for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) v += a[j][k] * lorentz(f1, nu[j], T2 * 0.6)[0] * lorentz(f2, nu[k], T2 * 0.6)[0];
      vals.push(v); mx = Math.max(mx, v);
    }
    Object.assign(mapCache, { key, vals, mx });
    }
    const { vals, mx } = mapCache;
    g.fillStyle = 'rgba(4,22,25,.45)'; g.fillRect(L, T, w - L - Rm, h - T - B);
    vals.forEach((v, n) => {
      const ix = n % nx, iy = Math.floor(n / nx), u = Math.sqrt(Math.max(0, v) / mx);
      g.fillStyle = `rgba(${Math.round(150 + 105 * u)},${Math.round(120 + 125 * u * u)},255,${Math.min(1, u * 1.15).toFixed(3)})`;
      g.fillRect(L + ix * cellW, T + iy * cellH, cellW + 0.6, cellH + 0.6);
    });
    g.strokeStyle = c.line; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(F), Y(F)); g.lineTo(X(-F), Y(-F)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = c.mut; g.strokeRect(L, T, w - L - Rm, h - T - B);
    (h < 150 ? [-2, 0, 2] : [-4, -2, 0, 2]).forEach(f => { if (Math.abs(f) < 4) text(g, String(f).replace('-', '−'), X(f), h - 6, c.mut, '11px system-ui', 'center'); text(g, String(f).replace('-', '−'), L - 4, Y(f) + 4, c.mut, '11px system-ui', 'right'); });
    text(g, 'F₂', w - Rm - 2, h - 6, c.ink, '600 12px system-ui', 'right'); text(g, 'F₁', 4, 14, c.ink, '600 12px system-ui');
  }
  eqs(t1);
}
function eqs(t1) {
  const a = amps();
  tex($('#t_l', R), String.raw`t_1=${nf(t1)}\ \text{s}:\quad \text{raie }${col(H.a, '\\mathrm H_a')}\text{ en }F_2 \propto ${nf(a[0][0])}\cos(2\pi\nu_a t_1)+${nf(a[1][0])}\cos(2\pi\nu_x t_1)=${col(H.a, nf(rowAmp(t1, 0)))}`);
}
const btn = () => { $('#t_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Incrémenter t₁'; };

export default {
  id: 'rmn2d', nav: 'RMN 2D',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="t_w" class="sq"></canvas></div>
    <div><canvas id="t_m" class="sq"></canvas><p class="cap">spectre 2D : pics diagonaux et pics croisés</p></div>
  </div>
  <canvas id="t_i" style="height:120px;margin-top:6px"></canvas>
  <div class="live" id="t_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="t_k">incrément t₁</label><input id="t_k" type="range" min="0" max="47" step="1"><output id="t_ko"></output></div>
    <div class="sl"><label for="t_m2">transfert (mélange)</label><input id="t_m2" type="range" min="0" max="0.5" step="0.01"><output id="t_m2o"></output></div>
    <div class="btns"><button class="pri" id="t_an">▶ Incrémenter t₁</button></div>
  </div>
</div>
<div class="txt">
  <h2>RMN 2D : une deuxième dimension par incréments</h2>
  <p>Une expérience 2D a toujours la même structure en quatre temps :</p>
  <div class="eq" data-tex="\underbrace{\text{préparation}}_{\text{impulsion(s)}}\ -\ \underbrace{t_1}_{\text{évolution}}\ -\ \underbrace{\text{mélange}}_{\text{transfert}}\ -\ \underbrace{t_2}_{\text{détection}}"></div>
  <p>On ne peut pas mesurer t₁ directement : on <b>répète</b> l'expérience en augmentant t₁ d'un pas Δt₁ à chaque fois (Bruker : <i>d0</i> incrémenté de <i>in0</i>, <i>TD1</i> incréments). Pendant t₁, l'aimantation de Hₐ tourne à ν<sub>a</sub> : au moment du mélange, l'angle atteint dépend de t₁, et la quantité transférée aussi. Chaque FID (dessin de gauche) a donc une amplitude <b>modulée en cosinus</b> par t₁ :</p>
  <div class="eq" data-tex="s(t_1,t_2)=\sum_{j,k}a_{jk}\cos(2\pi\nu_jt_1)\,e^{-t_1/T_2}\;e^{\,i2\pi\nu_kt_2}\,e^{-t_2/T_2}"></div>
  <p>a<sub>jk</sub> est la fraction d'aimantation qui a évolué à ν<sub>j</sub> pendant t₁ et qui est détectée à ν<sub>k</sub> pendant t₂. La courbe du milieu (l'<b>interférogramme</b>) suit la hauteur de chaque raie F₂ en fonction de t₁ : une somme de cosinus. Une seconde transformée de Fourier, selon t₁, les sépare.</p>
  <h3>Lire la carte</h3>
  <ul>
    <li>Pic <b>diagonal</b> (ν<sub>a</sub>, ν<sub>a</sub>) : aimantation restée sur le même spin.</li>
    <li>Pic <b>croisé</b> (ν<sub>a</sub>, ν<sub>x</sub>) : aimantation passée de Hₐ à Hₓ pendant le mélange. C'est l'information recherchée.</li>
  </ul>
  <table class="t"><tr><th>expérience</th><th>mélange</th><th>un pic croisé signifie</th></tr>
  <tr><td>COSY</td><td>une impulsion 90°, transfert par J</td><td>¹H couplés à travers 2–3 liaisons</td></tr>
  <tr><td>TOCSY</td><td>verrouillage de spin</td><td>¹H du même système de spins</td></tr>
  <tr><td>NOESY</td><td>stockage en z, relaxation croisée σ</td><td>¹H proches dans l'espace (&lt; 5 Å)</td></tr>
  <tr><td>HSQC</td><td>INEPT aller-retour ¹H ⇄ ¹³C</td><td>¹H porté par ce ¹³C</td></tr></table>
  <h3>Le signe des fréquences en F₁</h3>
  <p>Une modulation cos(2πνt₁) ne distingue pas +ν de −ν (même problème qu'au chapitre {{ch:fid}} avec un seul canal). La méthode <b>States</b> enregistre un second FID avec la phase de l'impulsion précédant t₁ décalée de 90° (modulation en sinus) et reconstruit e<sup>i2πνt₁</sup>. Bruker : <i>FnMODE = States-TPPI</i> ou <i>Echo-Antiecho</i>.</p>
  <div class="try"><b>Essaie :</b> mets le transfert à 0 : les pics croisés disparaissent et l'interférogramme de Hₐ devient un cosinus pur à ν<sub>a</sub>. Augmente-le : un second cosinus s'ajoute, à la fréquence de Hₓ.</div>
</div>`,
  init(root) {
    R = root;
    sk = slider(R, 't_k', s, 'k', v => `${v} / ${NI - 1}`, () => { s.play = false; btn(); draw(); });
    slider(R, 't_m2', s, 'm', v => Math.round(v * 100) + ' %', draw);
    $('#t_an', R).addEventListener('click', () => { s.play = !s.play; if (s.play && s.k >= NI - 1) sk.set(0); btn(); });
  },
  draw,
  tick(dt) {
    if (!s.play) return;
    s.acc += dt; if (s.acc < 0.16) return; s.acc = 0;
    sk.set(s.k + 1); if (s.k >= NI - 1) { s.play = false; btn(); }
    draw();
  },
};
