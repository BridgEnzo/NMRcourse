import { $, C, H, nf, nt, col, tex, sci, setup, arrow, dash, text, slider, TAU } from '../core.js';

const NUC = { // γ/2π en MHz/T
  '¹H': 42.5774, '¹³C': 10.7084, '¹⁵N': -4.3173, '¹⁹F': 40.0776, '³¹P': 17.2351,
};
const HB = 1.054571817e-34, KB = 1.380649e-23;
const s = { nuc: '¹H', B0: 14.1, T: 298 };
let R;
const gbar = () => NUC[s.nuc];                 // MHz/T
const nu0 = () => gbar() * s.B0;              // MHz
const pol = () => Math.tanh(TAU * gbar() * 1e6 * HB * s.B0 / (2 * KB * s.T)); // (Nα−Nβ)/N

function draw() {
  const c = C();
  // ---- diagramme d'énergie ----
  {
    const [g, w, h] = setup($('#z_e', R));
    const L = 26, Rm = Math.min(110, w * 0.36), T = 22, B = 26, BM = 23.5, small = w < 260;
    const gmax = 42.5774 * BM;
    const X = b => L + b / BM * (w - L - Rm), Y = e => (T + h - B) / 2 - e / gmax * (h - T - B) / 2 * 0.95;
    g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(L, h - B); g.lineTo(w - Rm, h - B); g.stroke();
    text(g, 'B₀ (T)', w - 4, h - 8, c.mut, '11px system-ui', 'right');
    (small ? [0, 10, 20] : [0, 5, 10, 15, 20]).forEach(b => text(g, b, X(b), h - 8, c.mut, '11px system-ui', 'center'));
    text(g, 'E', L - 22, T + 4, c.mut, '600 13px system-ui');
    const gs = Math.sign(gbar()) || 1, e = gbar() / 2;
    // niveaux α et β (E = ∓ ½ hν)
    g.lineWidth = 2.5;
    g.strokeStyle = c.a; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(BM), Y(-e * BM)); g.stroke();
    g.strokeStyle = c.b; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(BM), Y(e * BM)); g.stroke();
    text(g, small ? 'β' : 'β (m = −½)', X(BM) + 4, Y(e * BM) + 4, c.b, '600 12px system-ui');
    text(g, small ? 'α' : 'α (m = +½)', X(BM) + 4, Y(-e * BM) + 4, c.a, '600 12px system-ui');
    // B0 courant
    const x0 = X(s.B0), ya = Y(-e * s.B0), yb = Y(e * s.B0);
    dash(g, x0, T, x0, h - B, c.mut, 1);
    g.fillStyle = c.a; g.beginPath(); g.arc(x0, ya, 4, 0, TAU); g.fill();
    g.fillStyle = c.b; g.beginPath(); g.arc(x0, yb, 4, 0, TAU); g.fill();
    if (Math.abs(ya - yb) > 18) {
      arrow(g, x0 + 10, ya, x0 + 10, yb + (yb < ya ? 4 : -4), c.b1, 2);
      arrow(g, x0 + 10, yb, x0 + 10, ya + (ya < yb ? 4 : -4), c.b1, 2);
      text(g, small ? 'hν₀' : 'ΔE = hν₀', x0 + 16, (ya + yb) / 2 + 4, c.b1, '600 12px system-ui');
    }
  }
  // ---- populations par million de spins ----
  {
    const [g, w, h] = setup($('#z_p', R));
    const p = pol(), exc = p * 1e6 / 2; // excès dans α (si γ>0) par million
    const Na = 5e5 + exc, Nb = 5e5 - exc;
    const bw = Math.min(60, w / 6.5), T = 44, B = 40, x1 = w * 0.22 - bw / 2, x2 = w * 0.5 - bw / 2;
    const Y = n => h - B - n / 5e5 * (h - T - B) * 0.92;
    g.fillStyle = c.a; g.fillRect(x1, Y(Na), bw, h - B - Y(Na));
    g.fillStyle = c.b; g.fillRect(x2, Y(Nb), bw, h - B - Y(Nb));
    text(g, 'Nα', x1 + bw / 2, h - B + 16, c.a, '600 13px system-ui', 'center');
    text(g, 'Nβ', x2 + bw / 2, h - B + 16, c.b, '600 13px system-ui', 'center');
    text(g, Math.round(Na).toLocaleString('fr-FR'), x1 + bw / 2, Y(Na) - (w < 260 ? 20 : 6), c.ink, '11px system-ui', 'center');
    text(g, Math.round(Nb).toLocaleString('fr-FR'), x2 + bw / 2, Y(Nb) - 6, c.ink, '11px system-ui', 'center');
    // loupe sur l'excès
    const xz = w * 0.72, zw = Math.min(46, w * 0.12), top = T + 6, bot = h - B;
    const ex = Math.abs(Na - Nb), scale = (bot - top) / Math.max(ex, 1) * 0.85;
    g.strokeStyle = c.line; g.strokeRect(xz - 4, top - 4, zw + 8, bot - top + 8);
    g.fillStyle = c.m; g.fillRect(xz, bot - ex * scale, zw, ex * scale);
    text(g, 'excès', xz + zw / 2, h - B + 16, c.m, '600 12px system-ui', 'center');
    text(g, (w < 260 ? 'Δ = ' : '|Nα − Nβ| = ') + Math.round(ex).toLocaleString('fr-FR'), Math.min(xz + zw / 2, w - 40), h - 6, c.m, '12px system-ui', 'center');
    text(g, 'sur 1 000 000 de spins', 8, 16, c.mut, '12px system-ui');
  }
  eqs();
}
function eqs() {
  const g2 = gbar(), n0 = nu0(), p = pol();
  const gam = TAU * g2 * 1e6; // rad s-1 T-1
  tex($('#z_l', R), String.raw`\begin{aligned}\nu_0&=\frac{\gamma}{2\pi}B_0=${nf(g2, 3)}\times${nf(s.B0, 1)}=${col(H.o, nf(n0, 1) + '\\ \\text{MHz}')}\\ \frac{N_\alpha-N_\beta}{N}&\approx\frac{\gamma\hbar B_0}{2k_BT}=${col(H.m, sci(p))}\end{aligned}`);
  tex($('#z_e1', R), String.raw`\hat H_Z=-\gamma\hbar B_0\,\hat I_z\ \Rightarrow\ E_{\pm1/2}=\mp\tfrac12\gamma\hbar B_0,\qquad \Delta E=\gamma\hbar B_0=h\nu_0=${sci(Math.abs(gam) * HB * s.B0)}\ \text{J}`);
  tex($('#z_e2', R), String.raw`\frac{N_\beta}{N_\alpha}=e^{-\Delta E/k_BT}\ \Rightarrow\ \frac{N_\alpha-N_\beta}{N}=\tanh\frac{\gamma\hbar B_0}{2k_BT}\approx\frac{\gamma\hbar B_0}{2k_BT}=${sci(p)}`);
  tex($('#z_e3', R), String.raw`M_0=\frac{N\gamma^2\hbar^2B_0}{4k_BT}\qquad\text{signal}\propto\gamma\,M_0\propto\gamma^3B_0^2/T`);
}

export default {
  id: 'zeeman', nav: 'Spin & Zeeman',
  html: String.raw`
<div class="viz">
  <div class="row2">
    <div><canvas id="z_e" class="sq"></canvas><p class="cap">niveaux d'énergie en fonction de B₀</p></div>
    <div><canvas id="z_p" class="sq"></canvas><p class="cap">populations à l'équilibre</p></div>
  </div>
  <div class="live" id="z_l"></div>
  <div class="ctrl">
    <div class="seg" id="z_n"></div>
    <div class="sl"><label for="z_B0">champ B₀</label><input id="z_B0" type="range" min="0.5" max="23.5" step="0.1"><output id="z_B0o"></output></div>
    <div class="sl"><label for="z_T">température</label><input id="z_T" type="range" min="4" max="400" step="1"><output id="z_To"></output></div>
  </div>
</div>
<div class="txt">
  <h2>Deux niveaux d'énergie, une toute petite aimantation</h2>
  <p>Un noyau de spin ½ (¹H, ¹³C, ¹⁵N, ¹⁹F, ³¹P) porte un moment magnétique <span class="im" data-tex="\hat{\boldsymbol\mu}=\gamma\hbar\,\hat{\mathbf I}"></span>, où γ est le <b>rapport gyromagnétique</b>. Dans un champ B₀ selon z, le hamiltonien Zeeman sépare deux états : <span class="a" style="color:var(--ca);font-weight:600">α</span> (m = +½) et <span style="color:var(--cb);font-weight:600">β</span> (m = −½).</p>
  <div class="eq" id="z_e1"></div>
  <p>L'écart croît linéairement avec B₀ (diagramme de gauche) : c'est la <b>fréquence de Larmor</b> ν₀ = γB₀/2π, celle que l'on nomme « spectromètre 600 MHz » pour le ¹H à 14,1 T.</p>
  <h3>La loi de Boltzmann</h3>
  <p>À température ambiante, ΔE est minuscule devant k<sub>B</sub>T : les deux niveaux sont presque également peuplés. Sur un million de spins ¹H à 14,1 T, il n'y en a qu'une cinquantaine de plus dans α (la « loupe » du dessin de droite).</p>
  <div class="eq" id="z_e2"></div>
  <p>C'est cet excès, et lui seul, qui crée l'<b>aimantation macroscopique M₀</b>, alignée sur B₀. Toute la RMN consiste à manipuler ce vecteur M₀.</p>
  <div class="eq" id="z_e3"></div>
  <h3>Pourquoi la RMN est peu sensible, et comment on y remédie</h3>
  <table class="t"><tr><th>levier</th><th>effet</th></tr>
  <tr><td>augmenter B₀</td><td>signal ∝ B₀² environ (aimants de 400 MHz à 1,2 GHz)</td></tr>
  <tr><td>baisser la température</td><td>cryosondes (électronique refroidie : moins de bruit), polarisation à basse T</td></tr>
  <tr><td>détecter un noyau à grand γ</td><td>¹H plutôt que ¹³C : facteur (γ<sub>H</sub>/γ<sub>C</sub>)³ ≈ 64</td></tr>
  <tr><td>transférer la polarisation</td><td>INEPT : la polarisation du ¹H passe au ¹³C (chapitre {{ch:inept}})</td></tr></table>
  <div class="try"><b>Essaie :</b> choisis ¹³C : ν₀ et l'excès sont divisés par 4. Pour ¹⁵N, γ est négatif : l'état β devient le plus bas et l'aimantation est opposée au champ.</div>
</div>`,
  init(root) {
    R = root;
    $('#z_n', R).innerHTML = Object.keys(NUC).map(k => `<button data-n="${k}"${k === s.nuc ? ' class="sel"' : ''}>${k}</button>`).join('');
    $('#z_n', R).addEventListener('click', e => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      s.nuc = b.dataset.n; R.querySelectorAll('#z_n button').forEach(x => x.classList.toggle('sel', x === b)); draw();
    });
    slider(R, 'z_B0', s, 'B0', v => nt(v, 1) + ' T', draw);
    slider(R, 'z_T', s, 'T', v => Math.round(v) + ' K', draw);
  },
  draw,
};
