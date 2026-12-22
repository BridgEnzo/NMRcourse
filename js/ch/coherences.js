import { $, C, H, col, tex, setup, trace, boule, text } from '../core.js';

// séquences types : liste d'impulsions, ordres permis entre impulsions, chemins voulus
const EX = {
  echo: { name: 'Écho de spin', pulses: ['90°', '180°'], levels: [-1, 0, 1], wanted: [[0, 1, -1]], mot: 'La cohérence change de signe au 180° : ce qui s’était déphasé avant se rephase après.' },
  cosy: { name: 'COSY', pulses: ['90°', '90°'], levels: [-2, -1, 0, 1, 2], wanted: [[0, 1, -1], [0, -1, -1]], mot: 'Deux chemins sont voulus : ensemble, ils donnent le signe des fréquences en F₁.' },
  dqf: { name: 'COSY-DQF', pulses: ['90°', '90°', '90°'], levels: [-2, -1, 0, 1, 2], wanted: [[0, 1, 2, -1], [0, 1, -2, -1], [0, -1, 2, -1], [0, -1, -2, -1]], mot: 'On oblige la cohérence à passer par ±2. Un spin isolé en est incapable : le solvant disparaît.' },
  noesy: { name: 'NOESY', pulses: ['90°', '90°', '90°'], levels: [-2, -1, 0, 1, 2], wanted: [[0, 1, 0, -1], [0, -1, 0, -1]], mot: 'Pendant le mélange, on ne garde que p = 0 : l’aimantation est rangée selon z et peut passer d’un noyau à son voisin.' },
};
const s = { ex: 'echo', k: 0, t: 1, play: false };
let R;
const ex = () => EX[s.ex];
function allPaths(e) { // tous les chemins partant de 0, finissant à −1
  const out = [], n = e.pulses.length;
  const rec = (p) => { if (p.length === n + 1) { if (p[n] === -1) out.push(p); return; } for (const l of e.levels) if (p.length > 1 || Math.abs(l) < 2) rec([...p, l]); /* depuis l'équilibre, une impulsion ne crée que 0 et ±1 */ };
  rec([0]); return out;
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const isWanted = p => ex().wanted.some(w => same(w, p));

const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
function draw() {
  const [g, w, h] = setup($('#k_c', R)), c = C(), e = ex(), n = e.pulses.length, L = 40, Rr = 14, T = 46, B = 30, lv = e.levels, W = e.wanted[s.k % e.wanted.length];
  const Y = p => T + (lv[lv.length - 1] - p) / (lv.length - 1) * (h - T - B), xs = Array.from({ length: n + 2 }, (_, k) => k === 0 ? L : k === n + 1 ? w - Rr : L + (w - L - Rr) * (0.12 + 0.88 * (k - 1) / n));
  lv.forEach(p => { g.strokeStyle = p ? 'rgba(178,214,215,.22)' : 'rgba(178,214,215,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(p)); g.lineTo(w - Rr, Y(p)); g.stroke(); text(g, sg(p), L - 9, Y(p) + 5, c.ink, '600 13px system-ui', 'right'); });
  text(g, 'p', 8, T - 14, c.mut, '600 14px system-ui');
  g.fillStyle = 'rgba(196,177,255,.13)'; g.fillRect(xs[n], Y(-1) - 11, xs[n + 1] - xs[n], 22);
  const pts = p => { const o = []; for (let k = 0; k <= n; k++) o.push([xs[k], Y(p[k])], [xs[k + 1], Y(p[k])]); return o; };
  allPaths(e).filter(p => !isWanted(p)).forEach(p => { g.strokeStyle = 'rgba(178,214,215,.3)'; g.lineWidth = 1.2; g.beginPath(); pts(p).forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); });
  e.wanted.forEach(p => { if (p !== W) trace(g, pts(p), c.m, 1.8, null, 0.45); });
  // chemin suivi, tracé jusqu'à l'instant s.t
  const q = pts(W), len = q.slice(1).map((p, k) => Math.hypot(p[0] - q[k][0], p[1] - q[k][1])), tot = len.reduce((a, b) => a + b, 0); let r = s.t * tot; const vu = [q[0]];
  for (let k = 0; k < len.length && r > 0; k++) { const f = Math.min(1, r / (len[k] || 1)); vu.push([q[k][0] + (q[k + 1][0] - q[k][0]) * f, q[k][1] + (q[k + 1][1] - q[k][1]) * f]); r -= len[k]; }
  trace(g, vu, c.m, 3.4); const bout = vu[vu.length - 1]; boule(g, bout[0], bout[1], 7, c.m);
  e.pulses.forEach((pl, k) => { const x = xs[k + 1], l = pl === '180°' ? 12 : 7, d = W[k + 1] - W[k]; g.fillStyle = c.ink; g.beginPath(); g.roundRect(x - l / 2, 18, l, 16, 2); g.fill(); text(g, pl, x, 13, c.mut, '12px system-ui', 'center'); text(g, `Δp = ${sg(d)}`, x, h - 8, c.b1, '600 13px system-ui', 'center'); });
  tex($('#k_l', R), String.raw`${col(H.m, `p:\\ ${W.map(v => (v > 0 ? '+' : '') + v).join('\\to ')}`)}\qquad ${col(H.o, String.raw`\Delta p=p_{\text{après}}-p_{\text{avant}}`)}`);
  $('#k_mot', R).textContent = e.mot;
}
const btn = () => { $('#k_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Suivre le chemin'; };

export default {
  id: 'coherences', nav: 'Chemins de cohérence',
  html: String.raw`
<div class="viz">
  <canvas id="k_c" style="height:320px"></canvas>
  <div class="live" id="k_l"></div>
  <div class="ctrl">
    <div class="seg" id="k_ex" role="group" aria-label="séquence"></div>
    <div class="btns"><button class="pri" id="k_an">▶ Suivre le chemin</button><button id="k_suiv">Autre chemin voulu</button></div>
    <p class="note" id="k_mot" aria-live="polite"></p>
  </div>
</div>
<div class="txt">
  <h2>Chemins de cohérence : choisir ce que l'on détecte</h2>
  <p>Chaque élément de la matrice densité a un <b>ordre de cohérence</b> p = M<sub>r</sub> − M<sub>s</sub> (chapitre {{ch:matrice}}) : 0 pour les populations et l'aimantation z, ±1 pour l'aimantation transverse, ±2 pour les cohérences double quanta, etc. Une évolution libre ne change jamais p ; une impulsion peut le changer. Le récepteur ne voit que <b>p = −1</b>.</p>
  <p>Une séquence se résume donc à un <b>chemin</b> : la suite des ordres entre les impulsions. Une 90° imparfaite ou un mauvais réglage ouvre d'autres chemins, qui donnent des artefacts. Le diagramme montre tous les chemins possibles (gris) et ceux qu'on veut garder (violet).</p>
  <h3>Pourquoi le récepteur ne voit que p = −1</h3>
  <p>Le récepteur mesure M<sub>x</sub> + iM<sub>y</sub>, un signal complexe qui tourne dans un seul sens. Un seul élément de la matrice densité, par spin, tourne dans ce sens : celui d'ordre −1. Tous les chemins utiles finissent donc là.</p>
  <h3>D'où viennent les chemins indésirables ?</h3>
  <p>Une impulsion parfaite de 180° échange exactement +1 et −1. Une impulsion de 90°, elle, envoie chaque ordre vers <b>tous</b> les autres. Après trois impulsions, une séquence comme la NOESY a ${allPaths(EX.noesy).length} chemins possibles pour deux spins, et on n'en veut que 2. Sans tri, tous arrivent ensemble dans le spectre.</p>
  <h3>Lire une séquence avec son diagramme</h3>
  <p>Le diagramme dit ce que l'opérateur produit ne montre pas d'un coup d'œil :</p>
  <ul><li>pendant t₁, p = ±1 : la fréquence mesurée en F₁ est celle d'une cohérence simple quanta ;</li><li>un passage par p = 0 protège l'aimantation de la relaxation transverse et des gradients ;</li><li>un passage par p = ±2 n'est possible que pour des spins couplés.</li></ul>
  <h3>Deux façons de trier</h3>
  <p>Les deux méthodes exploitent la même grandeur, le saut Δp écrit sous chaque impulsion :</p>
  <table class="t"><tr><th>méthode</th><th>ce qu'elle regarde</th><th>chapitre</th></tr>
  <tr><td>cyclage de phase</td><td>le saut Δp à chaque impulsion : la phase du signal tourne Δp fois plus vite que celle de l'impulsion</td><td><a href="#cyclage">{{ch:cyclage}}</a></td></tr>
  <tr><td>gradients</td><td>l'ordre p entre les impulsions : l'aimantation s'enroule p fois plus vite</td><td><a href="#gradients">{{ch:gradients}}</a></td></tr></table>
  <div class="try"><b>Essaie :</b> compare COSY et COSY-DQF. Le même départ, la même arrivée, mais une étape imposée par ±2 au milieu.</div>
</div>`,
  init(root) {
    R = root;
    $('#k_ex', R).innerHTML = Object.entries(EX).map(([k, v]) => `<button type="button" data-e="${k}"${k === s.ex ? ' class="sel"' : ''}>${v.name}</button>`).join('');
    const maj = () => { $('#k_suiv', R).hidden = ex().wanted.length < 2; }, lance = () => { s.t = 0; s.play = true; btn(); };
    $('#k_ex', R).addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; s.ex = b.dataset.e; s.k = 0; $('#k_ex', R).querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); maj(); lance(); draw(); });
    $('#k_suiv', R).onclick = () => { s.k++; lance(); draw(); }; $('#k_an', R).onclick = () => { if (s.play) { s.play = false; btn(); } else if (s.t >= 1) lance(); else { s.play = true; btn(); } }; maj();
  },
  draw,
  tick(dt) { if (!s.play) return; s.t = Math.min(1, s.t + dt * 0.22); if (s.t >= 1) { s.play = false; btn(); } draw(); },
};
