import { $, C, H, nf, nt, col, tex, setup, arrow, disque, text, plot, slider } from '../core.js';
import { EXP, phaseScan, somme } from './phases.js';
import { blocMission, marqueMission } from './decouvrir.js';

// Chapitre « Cyclage de phase » : une horloge par scan et par contribution, et le spectre qui s'accumule.
const NOM = ['x', 'y', '−x', '−y'], ALEA = [0.3, -0.9, 0.7, -0.4, 1, -0.6, 0.2, -0.8];
const s = { e: 'exorcycle', ph: null, rec: null, n: 0, play: false, ins: 0 };
let R, si;
const E = () => EXP[s.e], N = () => s.rec.length, alea = j => s.ins / 100 * ALEA[j % 8];
const reste = (k, n = N()) => { const [x, y] = somme(E(), s.ph, s.rec, k, n, alea); return Math.hypot(x, y); };
const charge = (bon = true) => { const e = E(); s.ph = e.ph.map(l => bon ? [...l] : l.map(() => l[0])); s.rec = bon ? [...e.rec] : e.rec.map(() => 0); };
const lisse = v => Math.min(1, Math.max(0, v));

function horloges() {
  const [g, w, h] = setup($('#y_h', R)), c = C(), e = E(), nL = e.comps.length, nS = N(), haut = 20, H0 = (h - haut) / nL, large = w > 480, larg = 62, x0 = large ? 112 : 8, cw = (w - larg - x0) / nS, r = Math.min(cw * 0.4, (H0 - (large ? 6 : 18)) / 2); // grand écran : noms à gauche des horloges
  for (let j = 0; j < nS; j++) text(g, w < 420 && nS > 4 ? j + 1 : `scan ${j + 1}`, x0 + cw * (j + 0.5), 14, j < s.n ? c.ink : c.mut, `${j < s.n ? '600 ' : ''}12px system-ui`, 'center');
  text(g, 'somme', w - larg / 2, 14, c.ink, '600 12px system-ui', 'center');
  e.comps.forEach((k, i) => {
    const y0 = haut + H0 * i, cy = large ? y0 + H0 / 2 : y0 + 17 + r, cc = i === 0 || s.e === 'dqf' && i === 1 ? c.m : c.b1; text(g, k.n, large ? 6 : x0 + 2, large ? cy + 5 : y0 + 12, cc, '600 13px system-ui');
    for (let j = 0; j < nS; j++) {
      const cx = x0 + cw * (j + 0.5), v = lisse(s.n - j), a = phaseScan(e, s.ph, s.rec, i, j) * Math.PI / 2; g.globalAlpha = v > 0 ? 1 : 0.35; disque(g, cx, cy, r, null, 0); g.globalAlpha = 1;
      if (v > 0) arrow(g, cx, cy, cx + Math.cos(a) * r * v * 0.95, cy - Math.sin(a) * r * v * 0.95, cc, 3);
    }
    const v = s.n > 0 ? reste(i, Math.max(1, Math.ceil(s.n))) : 0, bx = w - larg + 8, bw = larg - 18; g.fillStyle = 'rgba(178,214,215,.18)'; g.beginPath(); g.roundRect(bx, cy - (large ? 11 : 6), bw, large ? 9 : 12, 5); g.fill();
    if (v > 0.004) { g.fillStyle = cc; g.beginPath(); g.roundRect(bx, cy - (large ? 11 : 6), Math.max(4, bw * Math.min(1, v)), large ? 9 : 12, 5); g.fill(); } text(g, s.n > 0 ? Math.round(v * 100) + ' %' : '–', bx + bw / 2, cy + (large ? 12 : 22), cc, '600 13px system-ui', 'center');
  });
}
function spectre() {
  const c = C(), e = E(), n = Math.floor(s.n), pts = [], L = 0.13; const S = e.comps.map((k, i) => somme(e, s.ph, s.rec, i, n, alea).map(v => v * k.a));
  for (let q = 0; q <= 420; q++) { const f = -4 + q / 52.5; let v = 0; if (n) e.comps.forEach((k, i) => { const u = (f - k.x) / L, d = 1 + u * u; v += (S[i][0] + S[i][1] * u) / d; }); pts.push([f, v]); }
  const { g, X, h } = plot($('#y_s', R), [{ pts, color: c.m, w: 2.2 }], { xmin: -4, xmax: 4, ymin: -1.05, ymax: 1.12, rev: true, title: n ? `spectre après ${n} scan${n > 1 ? 's' : ''}` : 'spectre : aucun scan', bottom: 22 });
  const vus = new Set(); e.comps.forEach((k, i) => { if (vus.has(k.x)) return; vus.add(k.x); text(g, s.e === 'dqf' && i === 0 ? 'p = ±2' : k.n, X(k.x), h - 5, i === 0 ? c.m : c.b1, '600 12px system-ui', 'center'); });
}
function table() {
  const e = E(), t = $('#y_t', R); t.style.setProperty('--n', N());
  const lig = (nom, l, i) => `<span class="yn">${nom}</span>${l.map((p, j) => `<button type="button" data-i="${i}" data-j="${j}" aria-label="${nom}, scan ${j + 1} : phase ${NOM[p]}">${NOM[p]}</button>`).join('')}`;
  t.innerHTML = e.pulses.map((p, i) => lig(p, s.ph[i], i)).join('') + lig('récepteur', s.rec, 'r');
}
function dire() {
  const e = E(), n = N(), v = e.comps.map((k, i) => reste(i)), bon = Math.min(v[0], s.e === 'dqf' ? v[1] : 1), art = Math.max(...v.slice(s.e === 'dqf' ? 2 : 1));
  $('#y_v', R).innerHTML = bon < 0.05 ? 'Le signal voulu s’annule : le récepteur ne suit pas sa phase.' : art < 0.02 && bon > 0.98 ? `Cycle correct : ${n} scans, tout le signal, aucun artefact.` : art < 0.12 && s.ins ? `Les scans ne sont pas identiques : il reste jusqu’à <b>${Math.round(art * 100)} %</b> d’artefact.` : `Signal gardé : <b>${Math.round(bon * 100)} %</b>. Artefact restant : jusqu’à <b>${Math.round(art * 100)} %</b>.`;
  const d = e.comps[0].dp, b = e.comps[e.comps.length - 1], act = d.map((x, i) => i).filter(i => new Set(s.ph[i]).size > 1), i = act[act.length - 1] ?? d.length - 1, D = b.dp[i], D0 = d[i];
  tex($('#y_l', R), String.raw`\sum_{j=1}^{${n}}e^{-i\,\Delta p\,\varphi_j}\,e^{-i\,\varphi_{\text{rec},j}}\qquad ${col(H.m, `\\Delta p=${D0 > 0 ? '+' : ''}${D0}:\\ ${nf(v[0] * n, 1)}`)}\qquad ${col(H.o, `\\Delta p=${D > 0 ? '+' : ''}${D}:\\ ${nf(v[v.length - 1] * n, 1)}`)}`);
  $('#y_br', R).textContent = e.pulses.map((p, k) => `ph${k + 1} = ${s.ph[k].join(' ')}   ; ${p}`).join('\n') + `\nph31 = ${s.rec.join(' ')}  ; récepteur`;
  return bon > 0.98 && art < 0.02;
}
function draw() { horloges(); spectre(); }
const btn = () => { $('#y_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Accumuler'; };
function change(complet = true) { s.play = false; btn(); if (complet) s.n = N(); table(); $('#y_mot', R).textContent = E().mot; const ok = dire(); draw(); return ok; }

export default {
  id: 'cyclage', nav: 'Cyclage de phase',
  html: String.raw`
<div class="viz">
  <canvas id="y_h" style="height:240px" aria-label="Une horloge par scan : phase de chaque contribution au signal, et somme obtenue"></canvas>
  <canvas id="y_s" style="height:140px" aria-label="Spectre accumulé : signal voulu et artefacts restants"></canvas>
  <div class="live" id="y_l"></div>
  <div class="ctrl">
    <div class="seg" id="y_e" role="group" aria-label="expérience"></div>
    <div class="ytab" id="y_t" role="group" aria-label="table des phases : touche une case pour changer la phase"></div>
    <div class="btns"><button class="pri" id="y_an">▶ Accumuler</button><button id="y_bon">Bonnes phases</button><button id="y_x">Tout en x</button></div>
    <div class="sl"><label for="y_ins">instabilité</label><input id="y_ins" type="range" min="0" max="10" step="1"><output id="y_inso"></output></div>
    <p class="note" id="y_v" aria-live="polite"></p>
  </div>
</div>
<div class="txt">
  <h2>Le cyclage de phase : trier les signaux par soustraction</h2>
  <p>Une impulsion n'est jamais parfaite, un récepteur non plus. À côté du signal voulu, le spectromètre enregistre des <b>artefacts</b> : raies fantômes, image miroir, pic au centre. Le cyclage de phase les élimine sans rien changer à la séquence : on la <b>répète</b> en tournant la phase des impulsions, et on additionne.</p>
  <p>Dans le dessin, chaque ligne est une contribution au signal et chaque horloge un scan. Le signal voulu (<span class="mm">violet</span>) pointe toujours dans la même direction : il s'additionne. Les autres (<span class="o">orange</span>) tournent : ils s'annulent.</p>
  <div class="try"><b>Cette expérience :</b> <span id="y_mot"></span></div>
  <h3>La règle : un saut Δp tourne Δp fois plus vite</h3>
  <p>Quand on décale la phase d'une impulsion de φ, une contribution dont l'ordre de cohérence change de Δp à cette impulsion (chapitre {{ch:coherences}}) voit sa phase tourner de :</p>
  <div class="eq" data-tex="\phi_{\text{signal}}=-\Delta p\;\varphi"></div>
  <p>Un écho, dont l'ordre passe de +1 à −1 (Δp = −2), tourne donc <b>deux fois plus vite</b> que l'impulsion. Une FID créée par la même impulsion (Δp = −1) tourne à la même vitesse. C'est cette différence de vitesse qu'on exploite.</p>
  <h3>Le récepteur suit le signal voulu</h3>
  <p>On règle la phase du récepteur pour qu'elle tourne exactement comme le signal voulu. Dans son référentiel, ce signal est immobile et les autres tournent :</p>
  <div class="eq" data-tex="\varphi_{\text{rec}}=-\sum_k \Delta p_k\,\varphi_k"></div>
  <p>Pour EXORCYCLE, l'impulsion de 180° prend les phases 0°, 90°, 180°, 270° et Δp = −2. Le récepteur doit donc prendre 0°, 180°, 360°, 540°, soit x, −x, x, −x : c'est la dernière ligne de la table.</p>
  ${blocMission('cyclage', 'Touche « Tout en x », puis retrouve toi-même, case par case, les phases qui éliminent tous les artefacts.')}
  <h3>Combien de pas faut-il ?</h3>
  <p>Un cycle de N pas, espacés de 360°/N, garde Δp et tous les Δp ± N, ± 2N… Il rejette les autres :</p>
  <div class="eq" data-tex="\frac1N\sum_{j=0}^{N-1}e^{-i(\Delta p-\Delta p_{\text{voulu}})\,2\pi j/N}=\begin{cases}1&\text{si }\Delta p=\Delta p_{\text{voulu}}+mN\\0&\text{sinon}\end{cases}"></div>
  <table class="t"><tr><th>pas</th><th>phases</th><th>ce qui passe avec Δp = −2</th></tr>
  <tr><td>2</td><td>0°, 180°</td><td>…, −4, −2, 0, +2 : ne sépare que pair et impair</td></tr>
  <tr><td>3</td><td>0°, 120°, 240°</td><td>…, −5, −2, +1</td></tr>
  <tr><td>4</td><td>0°, 90°, 180°, 270°</td><td>…, −6, −2, +2</td></tr></table>
  <p>Cette propriété sert dans la <b>COSY filtrée double quanta</b> : les chemins par p = +2 et p = −2 correspondent à Δp = −3 et +1 à la dernière impulsion. Ils diffèrent de 4 : quatre pas les gardent tous les deux.</p>
  <h3>Cycles emboîtés : le prix en temps</h3>
  <p>Pour contrôler deux impulsions, il faut faire tourner la seconde pendant que la première reste fixe, puis recommencer. Les nombres de pas se <b>multiplient</b> : 4 × 4 = 16 scans, et 64 avec CYCLOPS en plus.</p>
  <p>En 1D, ce n'est pas gênant : on accumule de toute façon. En 2D, chaque incrément t₁ doit faire le cycle complet. Avec 256 incréments, 16 scans et 1,5 s par scan, l'expérience dure 1 h 42, même si l'échantillon est assez concentré pour un seul scan.</p>
  <h3>La limite : une soustraction doit être exacte</h3>
  <p>Le cyclage enregistre l'artefact à chaque scan, puis compte sur les suivants pour l'annuler. Si l'appareil bouge un peu entre deux scans (température, vibration, champ), la soustraction est incomplète. Monte le curseur <b>instabilité</b> : quelques pour cent suffisent pour laisser une trace.</p>
  <p>Quand l'artefact est mille fois plus grand que le signal, comme l'eau dans une protéine ou le ¹H lié au ¹²C dans une HSQC, ce reste domine tout. En 2D, il forme des traînées verticales, le <b>bruit t₁</b>. C'est la raison d'être des gradients (chapitre {{ch:gradients}}).</p>
  <h3>Lire un programme d'impulsions</h3>
  <p>Chez Bruker, 0, 1, 2, 3 désignent x, y, −x, −y. La table du dessin s'écrit :</p>
  <pre class="code" id="y_br"></pre>
  <p>Si une liste est plus courte que le nombre de scans, elle est répétée. Le nombre de scans <i>NS</i> doit donc être un <b>multiple</b> de la longueur du cycle : arrêté au milieu, le cycle n'annule plus rien. Quelques scans à blanc (<i>DS</i>) précèdent l'acquisition, pour que tous les scans partent du même état.</p>
  <h3>Cycles à connaître</h3>
  <table class="t"><tr><th>cycle</th><th>pas</th><th>élimine</th></tr>
  <tr><td>CYCLOPS</td><td>4</td><td>image miroir et raie centrale</td></tr>
  <tr><td>EXORCYCLE</td><td>4</td><td>défauts des impulsions de 180°</td></tr>
  <tr><td>pics axiaux</td><td>2</td><td>signal né après t₁</td></tr>
  <tr><td>filtre isotopique (HSQC, HMBC)</td><td>2</td><td>¹H liés au ¹²C</td></tr>
  <tr><td>filtre double quanta</td><td>4</td><td>singulets, dont le solvant</td></tr></table>
</div>`,
  init(root) {
    R = root; charge(); s.n = N();
    $('#y_e', R).innerHTML = Object.entries(EXP).map(([k, v]) => `<button type="button" data-e="${k}"${k === s.e ? ' class="sel"' : ''}>${v.n}</button>`).join('');
    $('#y_e', R).addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; s.e = b.dataset.e; $('#y_e', R).querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); charge(); change(); });
    let main = false; $('#y_t', R).addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; const l = b.dataset.i === 'r' ? s.rec : s.ph[+b.dataset.i], j = +b.dataset.j, i = b.dataset.i; l[j] = (l[j] + 1) % 4; if (change() && main) marqueMission(R, 'cyclage', 'Trouvé. Le récepteur suit le signal voulu, et tout le reste tourne.'); R.querySelector(`#y_t [data-i="${i}"][data-j="${j}"]`).focus({ preventScroll: true }); });
    $('#y_bon', R).onclick = () => { main = false; charge(); change(); }; $('#y_x', R).onclick = () => { main = true; charge(false); change(); };
    $('#y_an', R).onclick = () => { s.play = !s.play; if (s.play && s.n >= N()) s.n = 0; btn(); draw(); };
    si = slider(R, 'y_ins', s, 'ins', v => v + ' %', () => { dire(); draw(); }); change();
  },
  draw,
  tick(dt) { if (!s.play) return; s.n = Math.min(N(), s.n + dt * 0.9); if (s.n >= N()) { s.play = false; btn(); } draw(); },
};
