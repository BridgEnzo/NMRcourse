import { $, C, H, nf, nt, col, tex, plot, text, slider } from '../core.js';
import { RC, tours, sinc, diffusion } from './phases.js';
import { M, T, COUL, creer, accroche, dessine, cible, coupeVue, nouvelleScene } from '../decouvrir/monde.js';
import { blocMission, marqueMission } from './decouvrir.js';

// Chapitre « Gradients » : l'aimantation de chaque tranche du tube, enroulée puis déroulée. Vue 3D et courbe du signal.
const NZ = 64, MODES = { helice: 'Un gradient', echo: 'Écho de gradient', choix: 'Choisir un chemin', diff: 'Diffusion' };
const DIF = [['eau', 2.3e-9, 'z'], ['petite molécule', 6e-10, 'y'], ['protéine', 1e-10, 'm']];
// déroulement (temps 0 à 1) : [début, fin] de G₁, impulsion, G₂
const G1 = [0.12, 0.32], P = 0.5, G2 = [0.68, 0.88];
const s = { m: 'helice', t: 1, n: 4, r: 1, het: false, G: 20, D2: 100, d: 0, play: false };
let R, z3, scn, tu = [], st, main = false;
const aire = (t, [a, b]) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return (1 - Math.cos(Math.PI * u)) / 2; }; // forme en demi-sinus
const rap = () => s.m === 'helice' ? 0 : s.m === 'echo' ? -s.r : s.m === 'diff' ? 1 : s.r;
/** ordres avant et après l'impulsion : chemin voulu, autre chemin */
const chemins = () => s.m === 'choix' ? [[1, -1], [-1, -1]] : s.m === 'diff' ? [[1, -1]] : [[-1, -1]];
const tourne = (p, t) => -(p[0] * (s.m === 'choix' && s.het ? RC : 1) * s.n * aire(t, G1) + p[1] * rap() * s.n * aire(t, G2)); // tours d'hélice
const coh = t => s.m !== 'diff' ? 1 : diffusion(DIF[s.d][1], s.G / 100, 0.002, s.D2 / 1000) ** Math.max(0, Math.min(1, (t - 0.32) / 0.56)); // perte progressive par diffusion

function preparer() {
  scn = nouvelleScene();
  for (let i = 0; i < 2; i++) {
    const g = new T.Group(), v = new T.Mesh(new T.CylinderGeometry(0.78, 0.78, 4, 48, 1, true), new T.MeshStandardMaterial({ color: '#dff6f4', transparent: true, opacity: 0.14, roughness: 0.05, side: T.DoubleSide, depthWrite: false }));
    const mat = new T.MeshBasicMaterial({ toneMapped: false }), a = new T.CylinderGeometry(0.022, 0.022, 0.44, 8), b = new T.ConeGeometry(0.066, 0.2, 14); a.translate(0, 0.22, 0); b.translate(0, 0.54, 0);
    const A = new T.InstancedMesh(a, mat, NZ), B = new T.InstancedMesh(b, mat, NZ); A.frustumCulled = B.frustumCulled = false; const ax = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 4.1, 8), new T.MeshBasicMaterial({ color: COUL.sourd }));
    const som = new T.Group(), sm = new T.MeshStandardMaterial({ color: i ? COUL.cuivre : '#a98cff', roughness: 0.35, emissive: i ? '#7a4310' : '#5a35d8', emissiveIntensity: 0.4 }), t1 = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1, 16), sm), t2 = new T.Mesh(new T.ConeGeometry(0.18, 0.4, 20), sm); som.add(t1, t2); som.position.y = -2.45;
    for (let k = 0; k < NZ; k++) { A.setColorAt(k, new T.Color('#fff')); B.setColorAt(k, new T.Color('#fff')); }
    g.add(v, A, B, ax, som); scn.add(g); tu.push({ g, A, B, som, t1, t2 });
  }
}
const m4 = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), po = new T.Vector3(), un = new T.Vector3(), cc = new T.Color();
function poser() {
  if (!scn) return; const ch = chemins();
  tu.forEach((u, i) => {
    u.g.visible = !!ch[i]; if (!ch[i]) return; u.g.position.x = ch.length > 1 ? (i ? 1.25 : -1.25) : 0; const n = tourne(ch[i], s.t), l = Math.max(0.03, coh(s.t)); let X = 0, Y = 0;
    for (let k = 0; k < NZ; k++) { const z = (k + 0.5) / NZ - 0.5, a = 2 * Math.PI * n * z; X += Math.cos(a); Y += Math.sin(a); e3.set(Math.sin(a), 0, Math.cos(a)); q.setFromUnitVectors(up, e3); m4.compose(po.set(0, z * 3.9, 0), q, un.set(1, l, 1)); u.A.setMatrixAt(k, m4); u.B.setMatrixAt(k, m4); cc.setHSL(((a / (2 * Math.PI)) % 1 + 1.55) % 1, 0.75, 0.66); u.A.setColorAt(k, cc); u.B.setColorAt(k, cc); }
    for (const o of [u.A, u.B]) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
    const S = Math.hypot(X, Y) / NZ * l * 1.5; u.som.visible = S > 0.03; const h = Math.min(0.4, S * 0.5); u.t1.scale.y = Math.max(0.01, S - h); u.t1.position.y = (S - h) / 2; u.t2.scale.setScalar(h / 0.4); u.t2.position.y = S - h / 2; u.som.quaternion.setFromUnitVectors(up, e3.set(Y, 0, X).normalize());
  });
}
const signal = (p, t) => sinc(tourne(p, t)) * coh(t);
function courbe() {
  const c = C(), ch = chemins(), K = [c.m, c.b1];
  if (s.m === 'diff') { // S(G) pour trois molécules
    const L = DIF.map(([n, D, k]) => ({ pts: Array.from({ length: 81 }, (_, i) => [i * 50 / 80, diffusion(D, i * 50 / 80 / 100, 0.002, s.D2 / 1000)]), color: c[k], w: DIF[s.d][0] === n ? 2.8 : 1.5, alpha: DIF[s.d][0] === n ? 1 : 0.65 }));
    plot($('#g_s', R), L, { xmin: 0, xmax: 50, ymin: 0, ymax: 1.05, title: 'signal restant selon G (G/cm)', ticks: [0, 10, 20, 30, 40, 50].map(v => [v, v]), yticks: [[0, '0'], [1, '1']], marks: [{ x: s.G }], dots: DIF.map(([, D, k]) => ({ x: s.G, y: diffusion(D, s.G / 100, 0.002, s.D2 / 1000), color: c[k] })) }); return;
  }
  const { g, X, Y, h } = plot($('#g_s', R), ch.map((p, i) => ({ pts: Array.from({ length: 401 }, (_, k) => [k / 400, k / 400 <= s.t + 1e-9 ? signal(p, k / 400) : null]).filter(p => p[1] != null), color: K[i], w: 2.2 })).reverse(), { xmin: 0, xmax: 1, ymin: -0.62, ymax: 1.05, title: ch.length > 1 ? 'signal : voulu (violet), autre (orange)' : 'signal au cours du temps', marks: [{ x: s.t, color: c.ink }], bottom: 8 });
  const base = Y(-0.4), A = (Y(0) - base) * -0.5, lob = ([a, b], v, n) => { if (!v) return; g.fillStyle = c.z; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(X(a), base); for (let k = 0; k <= 24; k++) g.lineTo(X(a + (b - a) * k / 24), base - A * Math.max(-1, Math.min(1, v)) * -1 * Math.sin(Math.PI * k / 24)); g.fill(); g.globalAlpha = 1; text(g, n, X((a + b) / 2), h - 4, c.z, '600 12px system-ui', 'center'); };
  g.strokeStyle = c.mut; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), base); g.lineTo(X(1), base); g.stroke(); lob(G1, -1, 'G₁'); if (s.m !== 'helice') lob(G2, -rap(), 'G₂');
  if (s.m === 'choix') { g.fillStyle = c.ink; g.beginPath(); g.roundRect(X(P) - 5, base - 14, 10, 14, 2); g.fill(); text(g, '180°', X(P), h - 4, c.mut, '12px system-ui', 'center'); }
}
function eqs() {
  const e = $('#g_l', R), ch = chemins();
  if (s.m === 'helice') tex(e, String.raw`\phi(z)=-p\,\gamma G\,\delta\,z\qquad ${nf(Math.abs(tourne(ch[0], s.t)), 1)}\ \text{tours}\ \Rightarrow\ ${col(H.m, `S=${nf(signal(ch[0], s.t))}`)}`);
  else if (s.m === 'echo') tex(e, String.raw`G_1\delta_1+G_2\delta_2=1-${nf(s.r)}=${nf(1 - s.r)}\qquad ${col(H.m, `S=${nf(signal(ch[0], s.t))}`)}`);
  else if (s.m === 'choix') { const g1 = s.het ? RC : 1; tex(e, String.raw`${col(H.m, String.raw`(+1)${s.het ? '{\\times}0{,}25' : ''}\,G_1+(-1)\,G_2=${nf(g1 - s.r)}`)}\qquad ${col(H.o, String.raw`(-1)${s.het ? '{\\times}0{,}25' : ''}\,G_1+(-1)\,G_2=${nf(-g1 - s.r)}`)}`); }
  else tex(e, String.raw`\frac{S}{S_0}=e^{-(\gamma G\delta)^2(\Delta-\delta/3)D}=${col(H.m, nf(diffusion(DIF[s.d][1], s.G / 100, 0.002, s.D2 / 1000)))}`);
  const v = $('#g_v', R), reel = Math.round(tours(0.3, 0.001));
  v.innerHTML = s.m === 'helice' ? `En vrai, un gradient de 30 G/cm pendant 1 ms fait environ <b>${reel} tours</b> sur 2 cm. Le dessin en montre ${nt(s.n, 1)}.` : s.m === 'echo' ? (Math.abs(s.r - 1) < 0.02 ? 'Les deux gradients s’annulent : l’hélice se déroule complètement.' : 'Les deux gradients ne s’annulent pas : il reste une hélice.') : s.m === 'choix' ? `À gauche le chemin voulu, à droite l’autre. ${Math.abs((s.het ? RC : 1) - s.r) < 0.02 ? '<b>Seul le voulu est refocalisé.</b>' : 'Le voulu n’est pas refocalisé.'}` : `${DIF[s.d][0]} : D = ${nt(DIF[s.d][1] * 1e9, 1)} × 10⁻⁹ m²/s, avec δ = 2 ms.`;
}
function visible() { R.querySelectorAll('[data-pour]').forEach(e => { e.hidden = !e.dataset.pour.split(' ').includes(s.m); }); }
function draw() { poser(); courbe(); eqs(); }
const btn = () => { $('#g_an', R).textContent = s.play ? '❚❚ Pause' : '▶ Jouer'; };
function maj() { draw(); if (main && s.m === 'choix' && s.het && Math.abs(s.r - RC) < 0.021) marqueMission(R, 'gradients', 'Oui : G₁ doit être quatre fois plus fort que G₂, comme γ(¹H) devant γ(¹³C). C’est le réglage de toute HSQC à gradients.'); }

export default {
  id: 'gradients', nav: 'Gradients de champ',
  html: String.raw`
<div class="viz">
  <div class="z3"><p class="aide">Glisse pour tourner autour</p></div>
  <canvas id="g_s" class="plan" aria-label="Signal au cours du temps, avec la position des gradients ; en mode diffusion, signal selon la force du gradient"></canvas>
  <div class="live" id="g_l"></div>
  <div class="ctrl">
    <div class="seg" id="g_m" role="group" aria-label="expérience">${Object.entries(MODES).map(([k, v]) => `<button type="button" data-m="${k}"${k === s.m ? ' class="sel"' : ''}>${v}</button>`).join('')}</div>
    <div class="sl"><label for="g_t">déroulement</label><input id="g_t" type="range" min="0" max="1" step="0.005"><output id="g_to"></output></div>
    <div class="sl" data-pour="helice echo choix"><label for="g_n">force du gradient</label><input id="g_n" type="range" min="0" max="8" step="0.1"><output id="g_no"></output></div>
    <div class="sl" data-pour="echo choix"><label for="g_r">rapport G₂/G₁</label><input id="g_r" type="range" min="-1.5" max="1.5" step="0.01"><output id="g_ro"></output></div>
    <div class="sl" data-pour="diff"><label for="g_G">gradient G</label><input id="g_G" type="range" min="0" max="50" step="1"><output id="g_Go"></output></div>
    <div class="sl" data-pour="diff"><label for="g_D2">attente Δ</label><input id="g_D2" type="range" min="20" max="300" step="5"><output id="g_D2o"></output></div>
    <div class="seg" id="g_d" data-pour="diff" role="group" aria-label="molécule">${DIF.map(([n], i) => `<button type="button" data-d="${i}"${i ? '' : ' class="sel"'}>${n}</button>`).join('')}</div>
    <div class="btns"><button class="pri" id="g_an">▶ Jouer</button><button id="g_h" data-pour="choix" aria-pressed="false">Premier gradient sur ¹³C</button></div>
    <p class="note" id="g_v" aria-live="polite"></p>
  </div>
</div>
<div class="txt">
  <h2>Les gradients : marquer les spins par leur position</h2>
  <p>Un gradient rend le champ inégal pendant une milliseconde : un peu plus fort en haut du tube, un peu plus faible en bas. Chaque tranche de l'échantillon tourne alors à sa propre vitesse. À la fin, l'aimantation forme une <b>hélice</b> : elle est toujours là, mais sa somme est nulle. Le signal a disparu sans être perdu.</p>
  <p>Dans le dessin, chaque flèche est l'aimantation d'une tranche du tube, et sa couleur indique sa direction. La grosse flèche sous le tube est la somme, donc le signal détecté.</p>
  <h3>Un gradient : enrouler</h3>
  <p>La phase acquise dépend de la hauteur z, de la force G et de la durée δ du gradient. Elle dépend aussi de l'ordre de cohérence p : une double quanta s'enroule deux fois plus vite, une population (p = 0) pas du tout.</p>
  <div class="eq" data-tex="\phi(z)=-p\,\gamma\,G\,\delta\,z\qquad\qquad \frac{S}{S_0}=\left|\frac{\sin(\pi n)}{\pi n}\right|,\quad n=\frac{\gamma}{2\pi}\,p\,G\,\delta\,L"></div>
  <p>n est le nombre de tours sur la longueur L de l'échantillon. Avec 30 G/cm pendant 1 ms, on dépasse 250 tours sur 2 cm : il reste environ un millième du signal.</p>
  <p>C'est l'usage le plus simple : le <b>gradient de purge</b>. On met à l'abri ce qu'on veut garder, sous forme I<sub>z</sub> ou 2I<sub>z</sub>S<sub>z</sub> (p = 0), et un gradient détruit tout le reste.</p>
  <h3>Deux gradients : dérouler</h3>
  <p>Un second gradient, de même aire et de signe opposé, fait tourner chaque tranche en sens inverse. L'hélice se déroule et le signal revient : c'est l'<b>écho de gradient</b>, la base de beaucoup d'images d'IRM (étape {{ch:d-irm}}).</p>
  <h3>Choisir un chemin de cohérence</h3>
  <p>Plaçons maintenant une impulsion entre les deux gradients. Elle change l'ordre de cohérence, et chaque chemin accumule une phase différente. Seul celui dont la phase totale est nulle <b>partout dans le tube</b> donne un signal :</p>
  <div class="eq" data-tex="\sum_k p_k\,\gamma_k\,G_k\,\delta_k=0"></div>
  <p>Pour un écho de spin, le chemin voulu est +1 puis −1. Il faut (+1)G₁ + (−1)G₂ = 0, donc deux gradients <b>identiques</b>. L'autre chemin, −1 puis −1, est enroulé deux fois plus : il disparaît.</p>
  ${blocMission('gradients', 'En mode « Choisir un chemin », place le premier gradient sur le ¹³C, puis trouve le rapport G₂/G₁ qui fait revenir le signal voulu.')}
  <h3>HSQC : le rapport 4 : 1</h3>
  <p>Dans une HSQC, le premier gradient agit sur une cohérence du ¹³C, le second sur le ¹H détecté. Le ¹³C s'enroule quatre fois moins vite, car son γ est quatre fois plus petit. Il faut donc G₁ : G₂ = 4 : 1. Les programmes Bruker utilisent typiquement 80 % et 20,1 % du maximum. Pour le ¹⁵N, le rapport est proche de 10 : 1.</p>
  <p>Les ¹H liés au ¹²C, cent fois plus nombreux, n'ont pas suivi ce chemin : ils restent enroulés et disparaissent <b>dès le premier scan</b>, avant même d'atteindre le récepteur.</p>
  <h3>Écho et anti-écho : retrouver le signe des fréquences</h3>
  <p>Un gradient ne garde qu'un chemin, +1 ou −1 pendant t₁, donc la moitié du signal. On enregistre alors deux FID pour chaque t₁ : la seconde avec G₁ inversé, qui garde l'autre chemin. En les combinant, on retrouve le signe des fréquences en F₁ et des raies d'absorption pure. C'est la détection <b>écho/anti-écho</b>.</p>
  <h3>Mesurer la diffusion</h3>
  <p>L'écho de gradient suppose que chaque molécule est encore à sa place quand le second gradient arrive. Si elle a bougé, elle ne se déroule pas complètement. Le signal perdu mesure donc le <b>déplacement des molécules</b> :</p>
  <div class="eq" data-tex="\frac{S}{S_0}=\exp\!\left[-(\gamma G\delta)^2\left(\Delta-\tfrac{\delta}{3}\right)D\right]"></div>
  <p>Δ est le temps entre les deux gradients et D le coefficient de diffusion. Une petite molécule bouge vite et son signal s'éteint ; une protéine, beaucoup plus lente, résiste. Tracer cette perte pour chaque raie sépare les composés d'un mélange selon leur taille : c'est la <b>DOSY</b>. La même équation est à la base de l'IRM de diffusion, qui détecte un AVC dès les premières heures.</p>
  <h3>En pratique</h3>
  <ul><li><b>Forme.</b> Un gradient monte et descend en douceur (demi-sinus ou trapèze lissé) pour limiter les courants parasites dans le métal de la sonde.</li>
  <li><b>Récupération.</b> On attend 100 à 200 µs après chaque gradient, le temps que le champ redevienne uniforme.</li>
  <li><b>Lock.</b> Le gradient enroule aussi le signal du deutérium : l'appareil suspend le lock pendant l'impulsion.</li>
  <li><b>Durée.</b> Pendant δ, les déplacements chimiques continuent d'évoluer. On place donc souvent le gradient dans un écho de spin.</li></ul>
  <h3>Cyclage ou gradients ?</h3>
  <table class="t"><tr><th>critère</th><th>cyclage de phase</th><th>gradients</th></tr>
  <tr><td>principe</td><td>on enregistre tout, puis on soustrait</td><td>l'artefact n'arrive jamais au récepteur</td></tr>
  <tr><td>scans minimum</td><td>4, 8, 16…</td><td>1</td></tr>
  <tr><td>stabilité</td><td>critique</td><td>peu importante</td></tr>
  <tr><td>chemins gardés</td><td>plusieurs à la fois</td><td>un seul</td></tr>
  <tr><td>pertes</td><td>aucune</td><td>diffusion, et jusqu'à √2 en sensibilité</td></tr>
  <tr><td>matériel</td><td>aucun</td><td>sonde à gradient et amplificateur</td></tr></table>
  <p>Les deux se combinent : les séquences modernes utilisent les gradients pour l'essentiel et gardent un cycle de 2 ou 4 pas pour le reste.</p>
</div>`,
  init(root) {
    R = root; z3 = $('.z3', R); $('.fig', R).classList.add('plein');
    st = slider(R, 'g_t', s, 't', v => Math.round(v * 100) + ' %', () => { s.play = false; btn(); draw(); });
    slider(R, 'g_n', s, 'n', v => nt(v, 1) + ' tours', draw); const sr = slider(R, 'g_r', s, 'r', v => nt(v), () => { main = true; maj(); }); slider(R, 'g_G', s, 'G', v => v + ' G/cm', draw); slider(R, 'g_D2', s, 'D2', v => v + ' ms', draw);
    const lance = () => { s.t = 0; st.set(0); s.play = true; btn(); };
    $('#g_m', R).addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; s.m = b.dataset.m; $('#g_m', R).querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); if (s.m !== 'choix') s.het = false; $('#g_h', R).setAttribute('aria-pressed', s.het); s.r = 1; sr.set(1); main = false; visible(); cadre(); lance(); draw(); });
    $('#g_d', R).addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; s.d = +b.dataset.d; $('#g_d', R).querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); draw(); });
    $('#g_h', R).onclick = () => { s.het = !s.het; $('#g_h', R).setAttribute('aria-pressed', s.het); s.t = 1; st.set(1); s.play = false; btn(); maj(); };
    $('#g_an', R).onclick = () => { if (s.play) { s.play = false; btn(); } else if (s.t >= 1) lance(); else { s.play = true; btn(); } }; visible();
  },
  enter() { creer(); z3.style.setProperty('--part', 64); $('#g_s', R).style.flex = '36 1 0'; if (accroche(z3, 'Tube d’échantillon en 3D : l’aimantation de chaque tranche, enroulée par le gradient')) { if (!scn) preparer(); M.scn = scn; M.ec = 0; M.clic = null; M.surAtome = null; cadre(); coupeVue(); } },
  draw,
  tick(dt, reel = dt) { if (s.play) { s.t = Math.min(1, s.t + dt * 0.13); st.set(s.t); if (s.t >= 1) { s.play = false; btn(); } draw(); } if (M.ok && scn) dessine(reel); },
};
function cadre() { Object.assign(cible, { az: 0.5, el: 0.3, x: 0, y: -0.25, l: s.m === 'choix' ? 4.6 : 3, h: 5, libre: true }); }
