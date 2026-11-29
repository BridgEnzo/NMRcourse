import { $, C, H, nf, nt, col, tex, setup, arrow, text, plot, slider, lorentz, coalesce, TAU } from '../core.js';
import { run, FRAME_STRIDE, DEFAULT_PARAMS } from '../engine2.js';
import { seqDiagram, pickable } from '../diagram.js';

const G = 0.2514; // γC/γH
const s = { tau: 1.79, J: 140, step: 0, play: false, all: false, fi: 0, end: 0 };
let sim = null;
let R, stau, dg = null;
const STEPS = [
  { b: 'Équilibre', d: String.raw`\sigma_0=\hat I_z+\tfrac{\gamma_C}{\gamma_H}\hat S_z=\hat I_z+0{,}25\,\hat S_z`, t: "Les deux noyaux sont polarisés selon z, mais le ¹³C quatre fois moins que le ¹H (rapport des γ). C'est cette faiblesse que l'INEPT va contourner." },
  { b: '90°ₓ (¹H)', d: String.raw`\hat I_z\xrightarrow{90^\circ_x(\hat I)}-\hat I_y`, t: "L'aimantation du ¹H est couchée sur −y. Le ¹³C n'est pas touché." },
  { b: 'τ', d: String.raw`-\hat I_y\xrightarrow{\pi J\tau\,2\hat I_z\hat S_z}-\hat I_y\cos(\pi J\tau)+2\hat I_x\hat S_z\sin(\pi J\tau)`, t: "Le couplage sépare le ¹H en deux composantes (¹³C en α ou en β) qui s'écartent. (Le déplacement chimique est ignoré : il sera refocalisé par l'écho.)" },
  { b: '180° (¹H, ¹³C)', d: String.raw`\to\ \hat I_y\cos(\pi J\tau)-2\hat I_x\hat S_z\sin(\pi J\tau),\qquad \hat S_z\to-\hat S_z`, t: "Les deux 180° retournent l'éventail ET échangent les étiquettes α/β (le ¹³C est inversé). Résultat : le déplacement chimique sera refocalisé, mais pas le couplage." },
  { b: 'τ', d: String.raw`\to\ \hat I_y\cos(2\pi J\tau)-2\hat I_x\hat S_z\sin(2\pi J\tau)`, t: "Le couplage a agi pendant 2τ au total. À 2τ = 1/(2J), les deux composantes sont opposées sur l'axe x : état antiphase pur 2IₓS_z." },
  { b: '90°ᵧ (¹H) + 90°ₓ (¹³C)', d: String.raw`-2\hat I_x\hat S_z\sin(2\pi J\tau)\xrightarrow{90^\circ_y(\hat I)}2\hat I_z\hat S_z\sin\xrightarrow{90^\circ_x(\hat S)}-2\hat I_z\hat S_y\sin(2\pi J\tau)`, t: "Les deux impulsions simultanées font passer l'antiphase du ¹H au ¹³C. Le ¹³C a maintenant deux composantes opposées, avec l'amplitude du ¹H." },
  { b: 'Acquisition ¹³C', d: String.raw`\text{signal}(^{13}\mathrm C)\propto\underbrace{-2\hat I_z\hat S_y\sin(2\pi J\tau)}_{\text{transféré : }\times1}+\underbrace{0{,}25\,\hat S_y}_{\text{propre}}`, t: "On détecte un doublet ¹³C antiphase, environ 4 fois plus intense qu'une excitation directe (raies grises)." },
];
// la séquence est calculée par le moteur exact (matrice densité 4×4) ; les étapes 1 à 6 = événements 0 à 5
function simulate() {
  const p = { ...DEFAULT_PARAMS, mode: 'hetero', nucS: '13C', nuI: 0, nuS: 0, J: s.J, inhom: 0, nSlices: 1, T1I: 0, T2I: 0, T1S: 0, T2S: 0, sigma: 0, ds: 0 };
  const P = (I, S) => ({ type: 'pulse', I, S });
  const seq = { events: [P({ angle: 90, phase: 0 }, null), { type: 'delay', ms: s.tau }, P({ angle: 180, phase: 0 }, { angle: 180, phase: 0 }), { type: 'delay', ms: s.tau }, P({ angle: 90, phase: 90 }, { angle: 90, phase: 0 }), { type: 'acq', obs: 'S', dec: false }] };
  sim = run(seq, p, { record: true });
  sim.items = seq.events.map(e => e.type === 'pulse' ? { type: 'pulse', ch: { H: e.I, C: e.S } } : e.type === 'delay' ? { type: 'delay', label: 'τ' } : { type: 'acq', obs: 'C', dec: false });
  sim.range = k => { // frames de l'étape k
    if (k === 0) return [0, 0];
    let a = -1, b = -1; sim.frames.forEach((f, i) => { if (f.ev === k - 1) { if (a < 0) a = i; b = i; } });
    return [Math.max(0, a - 1), b];
  };
}
const vec = (f, sp, c) => { const b = (sp * 2 + c) * FRAME_STRIDE; return [f.v[b], f.v[b + 1], f.v[b + 2]]; };
function panel(cv, title, [a, b], lab) {
  const [g, w, h] = setup(cv), c = C();
  const cx = w * 0.42, cy = h / 2 + 6, r = Math.min(w * 0.36, h * 0.38);
  text(g, title, 8, 16, c.ink, '700 14px system-ui');
  g.strokeStyle = c.line; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  g.strokeStyle = c.x; g.beginPath(); g.moveTo(cx - r - 6, cy); g.lineTo(cx + r + 6, cy); g.stroke();
  g.strokeStyle = c.y; g.beginPath(); g.moveTo(cx, cy + r + 6); g.lineTo(cx, cy - r - 6); g.stroke();
  text(g, 'x', cx + r + 2, cy + 14, c.x, '600 12px system-ui'); text(g, 'y', cx + 5, cy - r - 2, c.y, '600 12px system-ui');
  arrow(g, cx, cy, cx + b[0] * r, cy - b[1] * r, c.b, 3);
  arrow(g, cx, cy, cx + a[0] * r, cy - a[1] * r, c.a, 3);
  arrow(g, cx, cy, cx + (a[0] + b[0]) / 2 * r, cy - (a[1] + b[1]) / 2 * r, c.m, 4.5);
  // jauges z
  const zx = w - 34;
  [[a, c.a, 0], [b, c.b, 14]].forEach(([q, cc, dx]) => {
    g.strokeStyle = c.line; g.lineWidth = 8; g.beginPath(); g.moveTo(zx + dx, cy - r); g.lineTo(zx + dx, cy + r); g.stroke();
    g.strokeStyle = cc; g.beginPath(); g.moveTo(zx + dx, cy); g.lineTo(zx + dx, cy - q[2] * r); g.stroke();
  });
  text(g, 'z', zx + 3, cy - r - 6, c.z, '600 12px system-ui');
  text(g, `${lab} α`, cx - r, h - 6, c.a, '600 11px system-ui'); text(g, `${lab} β`, cx, h - 6, c.b, '600 11px system-ui');
}
function goStep(k, play) {
  s.step = k; const [a, b] = sim.range(k);
  s.fi = play ? a : b; s.end = b; s.play = play && b > a; s.pause = 0;
  if (!s.play && s.all) s.pause = k < STEPS.length - 1 ? 0.9 : 0;
  draw();
}
function draw() {
  const c = C(), f = sim.frames[Math.min(s.fi, sim.frames.length - 1)];
  panel($('#i_h', R), '¹H', [vec(f, 0, 0), vec(f, 0, 1)], '¹³C');
  panel($('#i_c', R), '¹³C', [vec(f, 1, 0), vec(f, 1, 1)], '¹H');
  // diagramme : le curseur suit l'animation, le bloc de l'étape en cours est surligné
  dg = seqDiagram($('#i_dg', R), sim.items, { lanes: ['H', 'C'], cur: { i: f.ev, frac: f.frac }, sel: s.step - 1 });
  // étapes
  R.querySelectorAll('#i_steps button').forEach((b, k) => b.classList.toggle('sel', k === s.step));
  const S = STEPS[s.step];
  $('#i_txt', R).textContent = S.t;
  tex($('#i_l', R), S.d);
  // courbe de transfert
  const Tm = 1000 / s.J, pts = [];
  for (let k = 0; k <= 200; k++) { const t = k / 200 * Tm; pts.push([t, Math.sin(TAU * s.J * t / 1000) / G]); }
  plot($('#i_tr', R), [{ pts, color: c.acc, w: 2.2 }, { pts: [[0, 1], [Tm, 1]], color: c.mut, w: 1.2, dash: true }], {
    xmin: 0, xmax: Tm, ymin: -4.3, ymax: 4.3, marks: [{ x: s.tau, color: c.b1 }, { x: 1000 / (4 * s.J), color: c.mut }],
    dots: [{ x: s.tau, y: Math.sin(TAU * s.J * s.tau / 1000) / G, color: c.b1 }], xlabel: 'τ (ms) →', title: 'gain sur le ¹³C par rapport à une 90° directe (pointillés = 1)',
  });
  // spectre ¹³C final
  if (s.step === 6) {
    const fe = sim.frames[sim.range(6)[0] + 1] || f, ca = vec(fe, 1, 0), cb = vec(fe, 1, 1), sp = [], ref = [];
    for (let k = 0; k <= 400; k++) {
      const f = -250 + k * 1.25;
      sp.push([f, ca[1] * lorentz(f, s.J / 2, 0.08)[0] + cb[1] * lorentz(f, -s.J / 2, 0.08)[0]]);
      ref.push([f, G * lorentz(f, s.J / 2, 0.08)[0] + G * lorentz(f, -s.J / 2, 0.08)[0]]);
    }
    plot($('#i_sp', R), [{ pts: ref, color: c.mut, w: 1.6 }, { pts: sp, color: c.acc, w: 2.2 }], { xmin: -250, xmax: 250, rev: true, title: 'spectre ¹³C : INEPT (violet) / 90° directe (gris)' });
  }
  $('#i_sp', R).hidden = s.step !== 6;
  tex($('#i_e', R), String.raw`\text{gain} = \frac{\gamma_H}{\gamma_C}\sin(2\pi J\tau) = 3{,}98\times\sin(360^\circ\times${nf(s.J, 0)}\times${nf(s.tau / 1000, 5)}) = ${col(H.o, nf(Math.sin(TAU * s.J * s.tau / 1000) / G))}\qquad \tau_{\text{opt}}=\frac{1}{4J}=${nf(250 / s.J)}\ \text{ms}`);
}

export default {
  id: 'inept', nav: 'INEPT',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="i_h" class="sq"></canvas></div>
    <div><canvas id="i_c" class="sq"></canvas></div>
  </div>
  <canvas id="i_dg" class="dg" aria-label="diagramme de la séquence INEPT (cliquer un bloc pour aller à l'étape)"></canvas>
  <div class="steps" id="i_steps"></div>
  <p class="stepx" id="i_txt"></p>
  <div class="live" id="i_l"></div>
  <canvas id="i_sp" style="height:110px" hidden></canvas>
  <div class="ctrl">
    <div class="btns"><button class="pri" id="i_an">▶ Dérouler la séquence</button><button id="i_opt">τ = 1/(4J)</button></div>
    <div class="sl"><label for="i_tau">délai τ</label><input id="i_tau" type="range" min="0" max="7" step="0.01"><output id="i_tauo"></output></div>
    <div class="sl"><label for="i_J">J (¹H–¹³C)</label><input id="i_J" type="range" min="120" max="220" step="1"><output id="i_Jo"></output></div>
  </div>
</div>
<div class="txt">
  <h2>INEPT : prêter la polarisation du ¹H au ¹³C</h2>
  <p>Le ¹³C est doublement défavorisé : peu abondant (1,1 %) et faiblement polarisé (γ<sub>C</sub> ≈ γ<sub>H</sub>/4). L'INEPT (<i>Insensitive Nuclei Enhanced by Polarization Transfer</i>, Morris et Freeman, 1979) utilise le couplage J pour transférer la grande polarisation du ¹H vers le ¹³C.</p>
  <div class="eq" data-tex="90^\circ_x(^1\mathrm H)\ -\ \tau\ -\ 180^\circ(^1\mathrm H,{}^{13}\mathrm C)\ -\ \tau\ -\ 90^\circ_y(^1\mathrm H),\,90^\circ_x(^{13}\mathrm C)\ -\ \text{acquisition }{}^{13}\mathrm C"></div>
  <p>Avance étape par étape : chaque bouton applique un élément de la séquence. Les deux dessins montrent les composantes α (bleu) et β (rouge) de chaque noyau, selon l'état de son partenaire, et leur somme (violet). L'équation vivante est la règle d'opérateur produit appliquée à cette étape.</p>
  <h3>Le bilan</h3>
  <div class="eq" data-tex="\hat I_z\ \longrightarrow\ \hat I_y\cos(2\pi J\tau)\;-\;2\hat I_z\hat S_y\sin(2\pi J\tau)"></div>
  <p>Le terme 2I<sub>z</sub>S<sub>y</sub> est une aimantation du ¹³C, antiphase par rapport au ¹H. Son coefficient est 1 (la polarisation du ¹H) multiplié par sin(2πJτ), au lieu de 0,25 pour une excitation directe :</p>
  <div class="eq" id="i_e"></div>
  <canvas id="i_tr" style="height:130px"></canvas>
  <p>La courbe montre ce gain en fonction de τ : maximal pour τ = 1/(4J) (Bruker : <i>d4 = 1s/(4·cnst2)</i>), nul pour τ = 1/(2J). C'est l'exemple type d'une séquence dont l'efficacité dépend d'un paramètre : avec une mauvaise valeur de J, on perd une partie du transfert.</p>
  <h3>Et ensuite</h3>
  <p>Le doublet obtenu est antiphase : sous découplage ¹H il s'annulerait. L'<b>INEPT refocalisé</b> ajoute un second écho de durée 1/(2J) pour revenir en phase. Avec un INEPT aller puis retour autour d'une évolution t₁ du ¹³C, on obtient la <b>HSQC</b> (chapitre {{ch:rmn2d}}).</p>
  <div class="try"><b>Essaie :</b> mets τ à 3,57 ms (= 1/(2J)) puis déroule : à l'étape 4 les composantes du ¹H sont revenues ensemble sur y, il n'y a plus d'antiphase et rien n'est transféré.</div>
</div>`,
  init(root) {
    R = root;
    $('#i_steps', R).innerHTML = STEPS.map((x, k) => `<button data-k="${k}">${k}. ${x.b}</button>`).join('');
    $('#i_steps', R).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { s.all = false; goStep(+b.dataset.k, true); } });
    const re = coalesce(() => { simulate(); const [, b] = sim.range(s.step); s.fi = b; s.play = false; draw(); });
    stau = slider(R, 'i_tau', s, 'tau', v => nt(v) + ' ms', re);
    slider(R, 'i_J', s, 'J', v => Math.round(v) + ' Hz', re);
    $('#i_opt', R).addEventListener('click', () => { stau.set(+(250 / s.J).toFixed(2)); re(); });
    $('#i_an', R).addEventListener('click', () => { s.all = true; goStep(1, true); });
    pickable($('#i_dg', R), () => dg, i => { s.all = false; goStep(i + 1, true); });
    simulate();
  },
  draw,
  tick(dt) {
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.pause = 0; if (s.all) goStep(s.step + 1, true); } return; }
    if (!s.play) return;
    s.fi = Math.min(s.end, s.fi + Math.max(1, Math.round(dt * 45)));
    if (s.fi >= s.end) { s.play = false; if (s.all && s.step < STEPS.length - 1) s.pause = 0.9; else s.all = false; }
    draw();
  },

};
