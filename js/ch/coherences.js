import { $, C, H, nf, nt, col, tex, setup, arrow, text, plot, slider, TAU } from '../core.js';

// séquences types : liste d'impulsions, ordres permis entre impulsions, chemins voulus
const EX = {
  echo: { name: 'Écho de spin', pulses: ['90°', '180°'], levels: [-1, 0, 1], wanted: [[0, 1, -1]], labels: ['', 'τ', 'τ'] },
  cosy: { name: 'COSY', pulses: ['90°', '90°'], levels: [-2, -1, 0, 1, 2], wanted: [[0, 1, -1], [0, -1, -1]], labels: ['', 't₁', 't₂'] },
  dqf: { name: 'COSY filtré double quanta', pulses: ['90°', '90°', '90°'], levels: [-2, -1, 0, 1, 2], wanted: [[0, 1, 2, -1], [0, 1, -2, -1], [0, -1, 2, -1], [0, -1, -2, -1]], labels: ['', 't₁', '', 't₂'] },
};
const s = { ex: 'echo', mode: 'path', N: 4, dpu: -1, cyc: 0, r: 1, het: false };
let R;
const ex = () => EX[s.ex];
function allPaths(e) { // tous les chemins partant de 0, finissant à −1
  const out = [], n = e.pulses.length;
  const rec = (p) => { if (p.length === n + 1) { if (p[n] === -1) out.push(p); return; } for (const l of e.levels) rec([...p, l]); };
  rec([0]); return out;
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const isWanted = p => ex().wanted.some(w => same(w, p));

function drawPaths() {
  const [g, w, h] = setup($('#k_c', R)), c = C(), e = ex(), n = e.pulses.length;
  const L = 34, Rr = 10, T = 30, B = 14, lv = e.levels;
  const Y = p => T + (lv[lv.length - 1] - p) / (lv.length - 1) * (h - T - B);
  const xs = Array.from({ length: n + 2 }, (_, k) => L + k / (n + 1) * (w - L - Rr));
  lv.forEach(p => { g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(p)); g.lineTo(w - Rr, Y(p)); g.stroke(); text(g, (p > 0 ? '+' : '') + p, L - 8, Y(p) + 4, c.mut, '12px system-ui', 'right'); });
  text(g, 'p', 6, 14, c.ink, '600 13px system-ui');
  e.pulses.forEach((pl, k) => {
    const x = xs[k + 1];
    g.fillStyle = k === s.cyc && s.mode === 'cycle' ? c.b1 : c.ink; g.fillRect(x - 4, 6, 8, 18);
    text(g, pl, x, 4 + 26 + 0, c.mut, '11px system-ui', 'center');
  });
  const paths = allPaths(e);
  const P = p => p.map((v, k) => [k === 0 ? xs[0] : (xs[k] + xs[k + 1 > n + 1 ? n + 1 : k + 1]) / 2, Y(v)]);
  const seg = (p, col2, wd, a) => {
    g.strokeStyle = col2; g.lineWidth = wd; g.globalAlpha = a; g.beginPath();
    // horizontal dans chaque intervalle, saut aux impulsions
    for (let k = 0; k <= n; k++) {
      const x0 = xs[k], x1 = xs[k + 1], y = Y(p[k]);
      if (k === 0) g.moveTo(x0, y); else g.lineTo(x0, y);
      g.lineTo(x1, y);
    }
    g.stroke(); g.globalAlpha = 1;
  };
  void P;
  paths.filter(p => !isWanted(p)).forEach(p => seg(p, c.mut, 1.5, 0.3));
  e.wanted.forEach(p => seg(p, c.acc, 3, 0.95));
  text(g, 'détection p = −1', w - Rr, Y(-1) + 16, c.acc, '600 11px system-ui', 'right');
  text(g, `${paths.length} chemins possibles · ${e.wanted.length} voulu${e.wanted.length > 1 ? 's' : ''}`, w - Rr, 14, c.mut, '11px system-ui', 'right');
}
function dps() { // Δp à l'impulsion cyclée, pour chaque chemin voulu
  return [...new Set(ex().wanted.map(p => p[s.cyc + 1] - p[s.cyc]))];
}
function drawCycle() {
  const [g, w, h] = setup($('#k_c', R)), c = C(), N = s.N, dw = dps()[0];
  const half = w / 2;
  const chain = (x0, dp, color, title) => {
    const len = Math.min((half - 28) / N, h * 0.3);
    let x = x0, y = h / 2, sx = 0, sy = 0;
    text(g, title, x0, 18, color, '600 12px system-ui');
    const pts = [];
    for (let j = 0; j < N; j++) {
      const ph = -(dp - dw) * TAU * j / N, nx = x + Math.cos(ph) * len, ny = y - Math.sin(ph) * len;
      arrow(g, x, y, nx, ny, color, 2.4); pts.push([nx, ny]); x = nx; y = ny; sx += Math.cos(ph); sy += Math.sin(ph);
    }
    text(g, `somme = ${nt(Math.hypot(sx, sy), 1)} / ${N}`, x0, h - 8, color, '600 12px system-ui');
  };
  chain(14, dw, c.acc, `chemin voulu (Δp = ${dw > 0 ? '+' : ''}${dw})`);
  chain(half + 14, s.dpu, c.b1, `autre chemin (Δp = ${s.dpu > 0 ? '+' : ''}${s.dpu})`);
}
function drawGrad() {
  const c = C(), g1 = s.het ? 0.2514 : 1;
  const wanted = { p1: 1, p2: -1, c: c.acc }, other = { p1: -1, p2: -1, c: c.b1 };
  const turns = 6;
  // hélices
  const [g, w, h] = setup($('#k_c', R));
  const cols = [['après G₁', p => -p.p1 * g1], ['après G₂', p => -(p.p1 * g1 + p.p2 * s.r)]];
  const nz = 14;
  cols.forEach(([t, f], ci) => {
    const x0 = 20 + ci * w / 2, cx = x0 + w / 4 - 20;
    text(g, t, cx, 14, c.ink, '600 12px system-ui', 'center');
    [wanted, other].forEach((p, pi) => {
      const ox = cx + (pi ? 34 : -34);
      for (let k = 0; k < nz; k++) {
        const z = (k + 0.5) / nz - 0.5, y = 26 + k / nz * (h - 50), ph = f(p) * TAU * turns * z;
        arrow(g, ox, y + 6, ox + Math.cos(ph) * 22, y + 6 - Math.sin(ph) * 8, p.c, 1.6, 0.85);
      }
    });
  });
  text(g, 'z ↓ (le long du tube)', 6, h - 6, c.mut, '11px system-ui');
  // courbe de signal résiduel
  const res = (p, r) => { const k = (p.p1 * g1 + p.p2 * r) * Math.PI * turns; return Math.abs(k) < 1e-9 ? 1 : Math.abs(Math.sin(k) / k); };
  const A = [], B = [];
  for (let i = 0; i <= 400; i++) { const r = -2 + i / 100; A.push([r, res(wanted, r)]); B.push([r, res(other, r)]); }
  plot($('#k_g', R), [{ pts: B, color: c.b1, w: 1.8 }, { pts: A, color: c.acc, w: 2.2 }], {
    xmin: -2, xmax: 2, ymin: 0, ymax: 1.05, marks: [{ x: s.r }], ticks: [[-2, '−2'], [-1, '−1'], [0, '0'], [1, '1'], [2, '2']],
    title: 'signal conservé selon G₂/G₁ : voulu (violet), autre (orange)',
  });
}
function draw() {
  $('#k_g', R).hidden = s.mode !== 'grad';
  R.querySelectorAll('[data-for]').forEach(el => { el.hidden = el.dataset.for !== s.mode; });
  if (s.mode === 'path') drawPaths(); else if (s.mode === 'cycle') drawCycle(); else drawGrad();
  eqs();
}
function eqs() {
  if (s.mode === 'path') {
    const w0 = ex().wanted[0];
    tex($('#k_l', R), String.raw`\text{chemin voulu : }p = ${w0.map(v => (v > 0 ? '+' : '') + v).join('\\to ')}\qquad \Delta p_k = p_{\text{après}}-p_{\text{avant}} = ${w0.slice(1).map((v, k) => (v - w0[k] > 0 ? '+' : '') + (v - w0[k])).join(',\\ ')}`);
  } else if (s.mode === 'cycle') {
    const dw = dps()[0], d = s.dpu - dw;
    tex($('#k_l', R), String.raw`\sum_{j=0}^{${s.N - 1}} e^{-i(\Delta p-\Delta p_{\text{voulu}})\,\varphi_j}=\sum_{j} e^{-i(${d})\,\frac{2\pi j}{${s.N}}}=${col(H.o, (d % s.N === 0 ? s.N : 0) + '')}\qquad \varphi_{\text{rec}}=-\Delta p_{\text{voulu}}\,\varphi`);
  } else {
    const g1 = s.het ? String.raw`\gamma_C` : String.raw`\gamma`, g2 = s.het ? String.raw`\gamma_H` : String.raw`\gamma`;
    const v = (s.het ? 0.2514 : 1) - s.r;
    tex($('#k_l', R), String.raw`\Phi(z)=-(p_1${g1}G_1+p_2${g2}G_2)\,z\,\delta\ \Rightarrow\ (+1)${s.het ? '\\times0{,}25' : ''}+(-1)\times${nf(s.r)}=${col(H.o, nf(v))}\ ${Math.abs(v) < 0.02 ? '\\Rightarrow\\ \\text{refocalisé}' : '\\Rightarrow\\ \\text{défocalisé}'}`);
  }
}

export default {
  id: 'coherences', nav: 'Cohérences & gradients',
  html: String.raw`
<div class="viz">
  <div class="seg" id="k_m"><button data-m="path" class="sel">Chemins</button><button data-m="cycle">Cyclage de phase</button><button data-m="grad">Gradients</button></div>
  <canvas id="k_c" style="aspect-ratio:1.6/1;margin-top:8px"></canvas>
  <canvas id="k_g" style="height:120px" hidden></canvas>
  <div class="live" id="k_l"></div>
  <div class="ctrl">
    <div data-for="path"><div class="seg" id="k_ex"></div></div>
    <div data-for="cycle" hidden>
      <div class="seg" id="k_N"></div>
      <div class="seg" id="k_dp" style="margin-top:6px"></div>
      <div class="seg" id="k_cy" style="margin-top:6px"></div>
    </div>
    <div data-for="grad" hidden>
      <div class="sl"><label for="k_r">rapport G₂/G₁</label><input id="k_r" type="range" min="-2" max="2" step="0.01"><output id="k_ro"></output></div>
      <div class="btns"><button id="k_het">homonucléaire (¹H)</button></div>
    </div>
  </div>
</div>
<div class="txt">
  <h2>Chemins de cohérence : choisir ce que l'on détecte</h2>
  <p>Chaque élément de la matrice densité a un <b>ordre de cohérence</b> p = M<sub>r</sub> − M<sub>s</sub> (chapitre {{ch:matrice}}) : 0 pour les populations et l'aimantation z, ±1 pour l'aimantation transverse, ±2 pour les cohérences double quanta, etc. Une évolution libre ne change jamais p ; une impulsion peut le changer. Le récepteur ne voit que <b>p = −1</b>.</p>
  <p>Une séquence se résume donc à un <b>chemin</b> : la suite des ordres entre les impulsions. Une 90° imparfaite ou un mauvais réglage ouvre d'autres chemins, qui donnent des artefacts. Le diagramme montre tous les chemins possibles (gris) et ceux qu'on veut garder (violet).</p>
  <h3>Sélection par cyclage de phase</h3>
  <p>Décaler la phase d'une impulsion de φ multiplie la contribution d'un chemin par <span class="im" data-tex="e^{-i\Delta p\,\varphi}"></span>, où Δp est le saut d'ordre à cette impulsion. On répète l'expérience N fois avec φ = 0, 2π/N, 4π/N…, et on tourne la phase du récepteur pour suivre le chemin voulu. Les contributions voulues s'additionnent (flèches alignées), les autres font un tour complet et s'annulent :</p>
  <div class="eq" data-tex="\sum_{j=0}^{N-1}e^{-i(\Delta p-\Delta p_{\text{voulu}})\,2\pi j/N}=\begin{cases}N & \text{si } \Delta p\equiv\Delta p_{\text{voulu}}\pmod N\\ 0 & \text{sinon}\end{cases}"></div>
  <p>Avec N pas, on ne distingue les Δp qu'à N près : un cycle de 4 pas laisse passer Δp et Δp ± 4. C'est ce que codent les listes <i>ph1</i>, <i>ph2</i>… et <i>ph31</i> (récepteur) d'un programme Bruker.</p>
  <h3>Sélection par gradients</h3>
  <p>Un gradient de champ G pendant δ imprime à une cohérence une phase qui dépend de la position z dans le tube : <span class="im" data-tex="\phi(z)=-p\,\gamma\,G\,z\,\delta"></span>. L'aimantation s'enroule en hélice, sa moyenne est nulle. Après plusieurs gradients, seul un chemin dont la phase totale s'annule partout est refocalisé :</p>
  <div class="eq" data-tex="\sum_k p_k\,\gamma_k\,G_k\,\delta_k=0"></div>
  <p>Le chemin voulu (+1 → −1) est refocalisé pour G₂ = G₁ ; l'autre (−1 → −1) pour G₂ = −G₁. En hétéronucléaire (HSQC), la cohérence ¹³C pendant G₁ porte γ<sub>C</sub> ≈ γ<sub>H</sub>/4 : il faut G₁ : G₂ = 4 : 1. Avantage : sélection en un seul scan. Inconvénient : on ne garde qu'un des deux chemins (perte d'un facteur 2, compensée par l'acquisition écho/anti-écho).</p>
  <div class="try"><b>Essaie :</b> en cyclage, prends N = 2 et un autre chemin avec Δp = Δp<sub>voulu</sub> ± 2 : il n'est pas éliminé. Passe à N = 4. En gradients, passe en hétéronucléaire : le pic voulu se déplace à G₂/G₁ = 0,25.</div>
</div>`,
  init(root) {
    R = root;
    $('#k_ex', R).innerHTML = Object.entries(EX).map(([k, v]) => `<button data-e="${k}"${k === s.ex ? ' class="sel"' : ''}>${v.name}</button>`).join('');
    $('#k_N', R).innerHTML = '<span class="note" style="align-self:center">pas du cycle N :</span>' + [1, 2, 4, 8].map(n => `<button data-n="${n}"${n === s.N ? ' class="sel"' : ''}>${n}</button>`).join('');
    $('#k_dp', R).innerHTML = '<span class="note" style="align-self:center">autre chemin, Δp :</span>' + [-3, -2, -1, 0, 1, 2, 3].map(n => `<button data-d="${n}"${n === s.dpu ? ' class="sel"' : ''}>${n > 0 ? '+' : ''}${n}</button>`).join('');
    const cyc = () => { $('#k_cy', R).innerHTML = '<span class="note" style="align-self:center">impulsion cyclée :</span>' + ex().pulses.map((p, k) => `<button data-c="${k}"${k === s.cyc ? ' class="sel"' : ''}>n° ${k + 1}</button>`).join(''); };
    cyc();
    const segsel = (id, attr, key, num = true, after) => $(id, R).addEventListener('click', e => {
      const b = e.target.closest(`[${attr}]`); if (!b) return;
      s[key] = num ? +b.getAttribute(attr) : b.getAttribute(attr);
      $(id, R).querySelectorAll(`[${attr}]`).forEach(x => x.classList.toggle('sel', x === b));
      after && after(); draw();
    });
    segsel('#k_m', 'data-m', 'mode', false);
    segsel('#k_ex', 'data-e', 'ex', false, () => { s.cyc = 0; cyc(); });
    segsel('#k_N', 'data-n', 'N');
    segsel('#k_dp', 'data-d', 'dpu');
    segsel('#k_cy', 'data-c', 'cyc');
    slider(R, 'k_r', s, 'r', v => nt(v), draw);
    $('#k_het', R).addEventListener('click', e => { s.het = !s.het; e.target.textContent = s.het ? 'hétéronucléaire (¹³C → ¹H)' : 'homonucléaire (¹H)'; e.target.classList.toggle('sel', s.het); draw(); });
  },
  draw,
};
