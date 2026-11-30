import { $, C, H, nf, nt, col, tex, setup, arrow, dash, text, sphere, dragView, slider, DEG, TAU } from '../core.js';

const s = { tp: 10, ph: 'x', anim: null, trail: [] };
const NU1 = 25; // kHz
const th = tp => 360 * NU1 * tp / 1000;
const vec = tp => { const t = th(tp) * DEG; return s.ph === 'x' ? [0, -Math.sin(t), Math.cos(t)] : [Math.sin(t), 0, Math.cos(t)]; };
let R, sl;

function plane() {
  const [g, w, h] = setup($('#p_pl', R)), c = C();
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.36;
  const tr = s.ph === 'x' ? { col: c.y, lab: '−y' } : { col: c.x, lab: '+x' };
  const t = th(s.tp) * DEG, ct = Math.cos(t), st = Math.sin(t);
  g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  g.lineWidth = 1.4; g.strokeStyle = c.z; g.beginPath(); g.moveTo(cx, cy + r * 1.2); g.lineTo(cx, cy - r * 1.2); g.stroke();
  g.strokeStyle = tr.col; g.beginPath(); g.moveTo(cx - r * 1.2, cy); g.lineTo(cx + r * 1.2, cy); g.stroke();
  text(g, 'z', cx + 5, cy - r * 1.2 + 10, c.z); text(g, tr.lab, cx + r * 1.2 - 16, cy - 6, tr.col);
  const tx = cx + r * st, ty = cy - r * ct;
  g.strokeStyle = c.b1; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.28, -Math.PI / 2, -Math.PI / 2 + t); g.stroke();
  text(g, 'θ', cx + r * 0.32 * Math.sin(Math.min(t, 6) / 2) + 2, cy - r * 0.32 * Math.cos(Math.min(t, 6) / 2), c.b1);
  dash(g, tx, ty, cx, ty, c.mut); dash(g, tx, ty, tx, cy, c.mut);
  g.lineWidth = 6; g.globalAlpha = 0.85;
  g.strokeStyle = c.z; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, ty); g.stroke();
  g.strokeStyle = tr.col; g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, cy); g.stroke(); g.globalAlpha = 1;
  if (Math.abs(ct) > 0.15) text(g, 'cos θ', cx - 6, (cy + ty) / 2 + 4, c.z, '600 12px system-ui', 'right');
  if (Math.abs(st) > 0.15) text(g, 'sin θ', (cx + tx) / 2, cy + (ct >= 0 ? 16 : -8), tr.col, '600 12px system-ui', 'center');
  arrow(g, cx, cy, tx, ty, c.m, 4);
  $('#p_cap', R).textContent = s.ph === 'x' ? 'plan (−y, z) vu depuis +x' : 'plan (x, z) vu depuis −y';
}
function calib() {
  const [g, w, h] = setup($('#p_k', R)), c = C(), L = 34, B = 18, T = 8;
  const X = tp => L + tp / 40 * (w - L - 8), Y = v => T + (1 - v) / 2 * (h - T - B);
  g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(w - 8, Y(0)); g.stroke();
  [[10, '90°'], [20, '180°'], [30, '270°'], [40, '360°']].forEach(([tp, l]) => { text(g, l, X(tp), h - 4, c.mut, '11px system-ui', 'center'); dash(g, X(tp), T, X(tp), h - B, c.line, 1); });
  text(g, '+1', 6, Y(1) + 4, c.mut, '11px system-ui'); text(g, '−1', 6, Y(-1) + 4, c.mut, '11px system-ui');
  g.strokeStyle = c.acc; g.lineWidth = 2; g.beginPath();
  for (let k = 0; k <= 200; k++) { const tp = k / 5, v = Math.sin(th(tp) * DEG); k ? g.lineTo(X(tp), Y(v)) : g.moveTo(X(tp), Y(v)); }
  g.stroke();
  g.fillStyle = c.b1; g.beginPath(); g.arc(X(s.tp), Y(Math.sin(th(s.tp) * DEG)), 5, 0, TAU); g.fill();
}
function eqs() {
  const d = th(s.tp), t = d * DEG, c = Math.cos(t), si = Math.sin(t);
  const Mz = col(H.z, 'M_z'), My = col(H.y, 'M_y'), Mx = col(H.x, 'M_x');
  tex($('#p_e1', R), String.raw`\theta = 2\pi\,\nu_1\,t_p = 360^\circ \times 25\ \text{kHz} \times ${nf(s.tp, 1)}\ \mu\text{s} = ${col(H.o, nf(d, 0) + '^\\circ')}`);
  tex($('#p_e2', R), s.ph === 'x'
    ? String.raw`\begin{aligned} ${Mx} &= 0 \\ ${My} &= -M_0\sin\theta = -\sin(${nf(d, 0)}^\circ) = ${nf(-si)} \\ ${Mz} &= M_0\cos\theta = \cos(${nf(d, 0)}^\circ) = ${nf(c)} \end{aligned}`
    : String.raw`\begin{aligned} ${Mx} &= M_0\sin\theta = \sin(${nf(d, 0)}^\circ) = ${nf(si)} \\ ${My} &= 0 \\ ${Mz} &= M_0\cos\theta = \cos(${nf(d, 0)}^\circ) = ${nf(c)} \end{aligned}`);
  tex($('#p_e3', R), s.ph === 'x'
    ? String.raw`\begin{pmatrix}1&0&0\\0&\cos\theta&-\sin\theta\\0&\sin\theta&\cos\theta\end{pmatrix}\!\begin{pmatrix}0\\0\\1\end{pmatrix}=\begin{pmatrix}1&0&0\\0&${nf(c)}&${nf(-si)}\\0&${nf(si)}&${nf(c)}\end{pmatrix}\!\begin{pmatrix}0\\0\\1\end{pmatrix}=\begin{pmatrix}${col(H.x, '0')}\\${col(H.y, nf(-si))}\\${col(H.z, nf(c))}\end{pmatrix}`
    : String.raw`\begin{pmatrix}\cos\theta&0&\sin\theta\\0&1&0\\-\sin\theta&0&\cos\theta\end{pmatrix}\!\begin{pmatrix}0\\0\\1\end{pmatrix}=\begin{pmatrix}${nf(c)}&0&${nf(si)}\\0&1&0\\${nf(-si)}&0&${nf(c)}\end{pmatrix}\!\begin{pmatrix}0\\0\\1\end{pmatrix}=\begin{pmatrix}${col(H.x, nf(si))}\\${col(H.y, '0')}\\${col(H.z, nf(c))}\end{pmatrix}`);
  tex($('#p_l', R), String.raw`\theta=${col(H.o, nf(d, 0) + '^\\circ')}\qquad\begin{aligned}${Mz}&=\cos\theta=${nf(c)}\\ ${s.ph === 'x' ? My + '&=-\\sin\\theta=' + nf(-si) : Mx + '&=\\sin\\theta=' + nf(si)}\end{aligned}`);
}
function trail() { s.trail = []; for (let k = 0; k <= 60; k++) s.trail.push(vec(s.tp * k / 60)); }
function draw() {
  sphere($('#p_s', R), [{ v: vec(s.tp), color: C().m }], { b1: s.ph === 'x' ? 0 : 90, trail: s.trail, shadow: true });
  plane(); calib(); eqs();
}

export default {
  id: 'impulsion', nav: 'Impulsion',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="p_s" class="sq"></canvas><p class="cap">sphère de Bloch (oriente-la au doigt)</p></div>
    <div><canvas id="p_pl" class="sq"></canvas><p class="cap" id="p_cap"></p></div>
  </div>
  <div class="live" id="p_l"></div>
  <div class="ctrl">
    <div class="sl"><label for="p_tp">durée t<sub>p</sub></label><input id="p_tp" type="range" min="0" max="40" step="0.1"><output id="p_tpo"></output></div>
    <div class="btns">
      <button data-tp="10">90°</button><button data-tp="20">180°</button><button data-tp="40">360°</button>
      <button id="p_ph">phase : x</button><button class="pri" id="p_an">▶ Animer</button>
    </div>
  </div>
</div>
<div class="txt">
  <h2>Une impulsion est une rotation</h2>
  <p>On se place dans le <b>référentiel tournant</b> à la fréquence de l'émetteur. Le champ radiofréquence B₁, qui tourne dans le laboratoire, y devient un champ <b>fixe</b>, porté par l'axe que choisit la phase de l'impulsion (<span class="o">axe orange</span>). L'aimantation précesse autour de lui exactement comme elle précesse autour de B₀, à la pulsation ω₁ = γB₁. Pendant la durée t<sub>p</sub>, elle tourne d'un angle :</p>
  <div class="eq" id="p_e1"></div>
  <p>Ici ν₁ = γB₁/2π = 25 kHz, valeur typique d'une impulsion dure : 10 µs donnent 90°.</p>
  <h3>Où passent cos θ et sin θ ?</h3>
  <p>Dans le plan de rotation, le vecteur de longueur M₀ fait un angle θ avec z. Sa projection sur <span class="z">z</span> vaut M₀ cos θ (segment bleu) ; sa projection dans le plan transverse vaut M₀ sin θ (segment vert pour y, vermillon pour x).</p>
  <div class="eq" id="p_e2"></div>
  <h3>La même chose avec une matrice de rotation</h3>
  <p>Une rotation d'angle θ autour de x (ou de y) s'écrit avec la matrice ci-dessous, appliquée au vecteur d'équilibre (0, 0, M₀). Les nombres suivent le curseur.</p>
  <div class="eq" id="p_e3"></div>
  <p>En mécanique quantique, c'est l'opérateur <span class="im" data-tex="\hat R_\phi(\theta)=\exp[-i\theta(\cos\phi\,\hat I_x+\sin\phi\,\hat I_y)]"></span> appliqué à la matrice densité (chapitre {{ch:matrice}}) : la sphère de Bloch en est la représentation exacte pour un spin ½.</p>
  <h3>Ce que mesure le spectromètre</h3>
  <p>Seule la partie transverse induit un signal dans la bobine : <b>signal ∝ sin θ</b>. La courbe trace ce signal en fonction de t<sub>p</sub>. C'est ainsi qu'on <b>calibre p1</b> sur un spectromètre Bruker : on cherche le zéro à 360° (plus net que le maximum à 90°), puis on divise la durée par 4.</p>
  <canvas id="p_k" style="height:120px"></canvas>
  <div class="try"><b>Essaie :</b> passe la phase en y. L'axe orange tourne de 90° et l'aimantation part vers <span class="x">+x</span> au lieu de <span class="y">−y</span> : la phase d'une impulsion choisit la direction de la bascule.</div>
</div>`,
  init(root) {
    R = root;
    sl = slider(R, 'p_tp', s, 'tp', v => nt(v, 1) + ' µs', () => { s.anim = null; trail(); draw(); });
    R.querySelectorAll('[data-tp]').forEach(b => b.addEventListener('click', () => { sl.set(+b.dataset.tp); trail(); draw(); }));
    $('#p_ph', R).addEventListener('click', () => { s.ph = s.ph === 'x' ? 'y' : 'x'; $('#p_ph', R).textContent = 'phase : ' + s.ph; trail(); draw(); });
    $('#p_an', R).addEventListener('click', () => { s.anim = { target: s.tp || 10 }; sl.set(0); });
    dragView($('#p_s', R), draw);
    trail();
  },
  draw,
  tick(dt) {
    if (!s.anim) return;
    sl.set(Math.min(s.anim.target, s.tp + dt * 6));
    if (s.tp >= s.anim.target) s.anim = null;
    trail(); draw();
  },
};
