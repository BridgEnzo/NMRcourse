// Partie « L'appareil » : le spectromètre à démonter, pièce par pièce
import { M, T, COUL, creer, accroche, dessine, cible, vue, ecran, nouvelleScene } from '../decouvrir/monde.js';
import { $, curseur, vers } from '../decouvrir/outils.js';
import { VUES, NB } from '../appareil/pieces.js';
import { petit, ouvrir } from '../mep.js';
import { blocMission, marqueMission } from './decouvrir.js';

const COURT = { azote: 'Azote liquide', helium: 'Hélium liquide', blindage: 'Blindage actif', interrupteur: 'Interrupteur', tourHe: 'Tourelles d’hélium', condos: 'Condensateurs', thermo: 'Chauffage', supports: 'Supports', faraday: 'Blindage', gradient: 'Gradient', synthe: 'Synthétiseur', ampH: 'Ampli ¹H', ampX: 'Ampli X', lock: 'Lock ²H', alimShim: 'Courant des shims', ampG: 'Ampli de gradient', temperature: 'Température', preamp: 'Préampli', recepteur: 'Récepteur', tube: 'Tube', colonne: 'Colonne', h0: 'Bobine H₀', preampS: 'Préampli', cryo: 'Cryosonde', passeur: 'Passeur', pieds: 'Pieds' }; // noms courts des étiquettes
let scn, R, z3, ec = 0, ecV = 0, v = 'salle', sel = null, tr = null, bille, hero = false, slider;
const vus = new Set(); const calme = matchMedia('(prefers-reduced-motion: reduce)');
const tous = () => Object.values(VUES[v].pieces);
function batir(nom) {
  const V = VUES[nom]; if (V.g) return; V.g = new T.Group(); scn.add(V.g);
  for (const [id, p] of Object.entries(V.pieces)) {
    const g = new T.Group(), f = p.f(); f.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(f), c = b.getCenter(new T.Vector3()), t = b.getSize(new T.Vector3()); f.position.sub(c); g.add(f);
    p.g = g; p.t = t; p.x0 = new T.Vector3(...(p.x || [0, 0, 0])).add(c); p.a = 1; p.mats = new Set(); f.traverse(o => { o.userData.id = id; if (o.material) p.mats.add(o.material); });
    p.mats.forEach(m => { m.userData = { o: m.opacity, t: m.transparent, d: m.depthWrite }; }); V.g.add(g);
  }
}
/** range les pièces en planche : grille qui épouse la forme de la fenêtre */
function planche() {
  const L = tous(), n = L.length, r = z3.clientWidth / Math.max(1, z3.clientHeight); let nc = Math.max(2, Math.min(n, Math.round(Math.sqrt(n * r * 1.05)))); if (z3.clientWidth < 460) nc = Math.min(3, nc);
  const nl = Math.ceil(n / nc), ch = 4, cw = Math.max(3.4, Math.min(7, ch * (nl + 0.2) / nc * r)); L.forEach((p, k) => {
    const li = Math.floor(k / nc), dans = li === nl - 1 ? n - nc * (nl - 1) : nc, s = Math.min(2.9 / Math.max(p.t.x, p.t.z * 0.8), 2.4 / p.t.y, 2.4);
    p.x1 = new T.Vector3((k % nc - (dans - 1) / 2) * cw, ((nl - 1) / 2 - li) * ch + 0.45, 0); p.s1 = s;
  });
  return { l: nc * cw + 0.4, h: nl * ch + 0.8 };
}
function cadre() { const V = VUES[v], P = z3.clientWidth ? planche() : { l: 12, h: 12 }, k = ec; cible.l = V.l + (P.l - V.l) * k; cible.h = V.h + (P.h - V.h) * k; cible.y = V.y * (1 - k); cible.x = 0; }
function pose(dt) {
  const V = VUES[v], pas = 1 - Math.exp(-dt * 7); ecV += (ec - ecV) * (calme.matches ? 1 : pas); const e = M.ec = ecV * ecV * (3 - 2 * ecV);
  for (const [id, p] of Object.entries(V.pieces)) {
    if (!p.x1) planche(); p.g.position.lerpVectors(p.x0, p.x1, e); p.g.rotation.set(vue.el * e, -vue.az * e, 0); const zoom = sel === id && e > 0.5 ? 1.12 : 1; p.g.scale.setScalar(1 + (p.s1 * zoom - 1) * e);
    const but = !sel || sel === id ? 1 : e > 0.5 ? 0.3 : 0.1; p.a += (but - p.a) * pas; const f = p.a > 0.985 ? 1 : p.a;
    p.mats.forEach(m => { const u = m.userData, tt = u.t || f < 1; if (m.transparent !== tt) { m.transparent = tt; m.needsUpdate = true; } m.opacity = u.o * f; m.depthWrite = f < 0.6 ? false : u.d; });
  }
}
function etiquettes() {
  const b = $('.etiq', R), V = VUES[v], w = z3.clientWidth, on = ecV > 0.9;
  if (b.dataset.v !== v) { b.dataset.v = v; b.innerHTML = Object.entries(V.pieces).map(([id, p]) => `<span data-id="${id}">${COURT[id] || p.n.replace(/ \(.*\)/, '')}</span>`).join(''); }
  $('.aide', z3).hidden = on;
  [...b.children].forEach(s => { const p = V.pieces[s.dataset.id], m = sel === s.dataset.id; s.hidden = !(on || m && ecV < 0.1); if (s.hidden) return;
    const y = on ? p.x1.y - 1.62 : p.g.position.y + Math.min(p.t.y / 2, 4) * 0.55, [X, Y] = ecran(new T.Vector3(p.g.position.x, y, on ? 0 : p.t.z / 2)); s.style.transform = `translate(-50%,0) translate(${Math.max(50, Math.min(w - 50, X)).toFixed(1)}px,${Math.max(4, Y).toFixed(1)}px)`; s.classList.toggle('sel', m); });
}
function fiche() {
  const V = VUES[v], p = sel && V.pieces[sel], f = $('.fiche', R);
  R.querySelectorAll('.pieces button').forEach(b => { const oui = b.dataset.id === sel; b.setAttribute('aria-pressed', oui); b.classList.toggle('sel', oui); if (oui) { const z = b.parentNode; z.scrollLeft = b.offsetLeft - z.offsetLeft - z.clientWidth / 2 + b.offsetWidth / 2; } b.classList.toggle('vu', vus.has(v + b.dataset.id)); });
  $('.compte', R).textContent = `${vus.size} pièce${vus.size > 1 ? 's' : ''} vue${vus.size > 1 ? 's' : ''} sur ${NB}`;
  if (!p) { f.innerHTML = `<h3>${V.nom}</h3><p>${V.mot}</p>`; return; }
  const but = p.aller && (p.aller === 'shims' ? '<a class="lien" href="#a-shims">Régler les shims</a>' : `<button type="button" class="pri" data-vue="${p.aller}">Ouvrir : ${VUES[p.aller].nom.toLowerCase()}</button>`);
  f.innerHTML = `<h3>${p.n}</h3>${tr ? `<p class="etape"><b>${tr.i + 1} sur ${V.trajet.length}.</b> ${V.trajet[tr.i][1]}</p>` : ''}<p>${p.r}</p><dl><dt>En quoi</dt><dd>${p.m}</dd><dt>Ordre de grandeur</dt><dd>${p.c}</dd><dt>À savoir</dt><dd>${p.d}</dd></dl>${but || ''}`;
}
function choisir(id, garde) {
  if (!garde) tr = null; sel = id && VUES[v].pieces[id] ? id : null; if (sel) vus.add(v + sel); fiche(); if (sel && !garde && petit.matches) { ouvrir(R, false); $('.fiche', R).scrollIntoView({ block: 'start' }); }
  if (['aimant', 'puits', 'sonde'].every(n => Object.keys(VUES[n].pieces).some(k => vus.has(n + k))) && vus.has('puitsshims')) marqueMission(R, 'a-machine', 'Tu as traversé l’aimant, le puits et la sonde. Les shims sont dans le manchon qui entoure la sonde.');
}
function aller(n) {
  v = n; sel = null; tr = null; if (!M.ok) { liste(); fiche(); return; } if (!scn) preparer(); batir(n); for (const k in VUES) if (VUES[k].g) VUES[k].g.visible = k === n;
  const V = VUES[n]; ecV = ec * 0.6; tous().forEach(p => { p.x1 = null; p.a = 1; }); Object.assign(cible, { az: V.az, el: V.el, libre: true }); cadre(); if (R && !hero) { liste(); fiche(); }
}
function liste() {
  const V = VUES[v]; $('.vues', R).querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.vue === v); b.classList.toggle('sel', b.dataset.vue === v); });
  $('.pieces', R).innerHTML = Object.entries(V.pieces).map(([id, p]) => `<button type="button" data-id="${id}">${p.n}</button>`).join(''); $('.suivre', R).hidden = !V.trajet;
}
function preparer() {
  scn = nouvelleScene(); bille = new T.Mesh(new T.SphereGeometry(0.2, 20, 14), new T.MeshStandardMaterial({ color: COUL.mag, emissive: '#8f6bff', emissiveIntensity: 1.5, depthTest: false, transparent: true })); bille.renderOrder = 30; bille.visible = false; scn.add(bille);
}
function clic(rc) { const h = rc.intersectObjects(tous().map(p => p.g), true); const o = h.find(x => !x.object.material.transparent) || h[0]; choisir(o ? (o.object.userData.id === sel ? null : o.object.userData.id) : null); }
function trajet(dt) {
  if (tr && v !== 'console') tr = null; bille.visible = !!tr; if (!tr) return; const T0 = VUES.console.trajet; tr.t += dt / 3.4;
  if (tr.t >= 1) { if (tr.i + 1 >= T0.length) { tr = null; fiche(); return; } tr.i++; tr.t = 0; choisir(T0[tr.i][0], true); }
  const a = VUES.console.pieces[T0[tr.i][0]].g.position, b = VUES.console.pieces[(T0[tr.i + 1] || T0[tr.i])[0]].g.position, u = Math.max(0, (tr.t - 0.72) / 0.28), s = u * u * (3 - 2 * u); bille.position.lerpVectors(a, b, s); bille.position.z += 1.5; bille.scale.setScalar(1 + 0.35 * Math.sin(tr.t * 40));
}
/** vue d'accueil : l'appareil entier, qui tourne lentement */
export const decorAccueil = {
  enter(h) { if (!creer()) { h.hidden = true; return; } hero = true; accroche(h, 'Spectromètre RMN en 3D : aimant, console et poste de commande'); z3 = h; ec = ecV = 0; aller('salle'); M.scn = scn; M.clic = () => { location.hash = 'a-machine'; }; bille.visible = false; Object.assign(vue, { az: cible.az, el: cible.el, x: 0, y: cible.y }); },
  leave() { hero = false; },
  tick(dt) { if (!M.ok || !hero) return; if (!calme.matches) { cible.az += dt * 0.12; } pose(dt); dessine(dt); },
};
export default {
  id: 'a-machine', nav: 'Démonter l’appareil', code: 'A1',
  html: `<div class="viz machine"><div class="z3"><div class="etiq" aria-hidden="true"></div><p class="aide">Touche une pièce, glisse pour tourner</p></div>
<div class="ctrl"><div class="seg choix vues" role="group" aria-label="Partie de l’appareil">${Object.entries(VUES).map(([k, o]) => `<button type="button" data-vue="${k}">${o.nom}</button>`).join('')}</div>
<div class="reglages"></div>
<div class="seg choix pieces" data-princ role="group" aria-label="Pièces de cette vue"></div>
<div class="btns"><button type="button" class="pri suivre" hidden>Suivre le signal</button><button type="button" class="avant">Pièce précédente</button><button type="button" class="apres">Pièce suivante</button></div></div></div>
<div class="txt"><h2>Démonter un spectromètre, pièce par pièce</h2>
<div class="fiche" aria-live="polite"></div>
<p class="note compte"></p>${blocMission('a-machine', 'Descends de l’aimant jusqu’à la sonde, et trouve où se cachent les bobines de shim.')}
<h3>Ce que le dessin simplifie</h3><p>Les formes sont schématiques et les proportions adaptées : dans un vrai aimant de 400 MHz, haut comme une personne, le puits ne fait que 5 cm de large. En vue éclatée, chaque pièce est agrandie ou réduite pour tenir dans sa case.</p><p>L’équipement varie d’un laboratoire et d’un fabricant à l’autre. Les chiffres sont des ordres de grandeur pour un spectromètre de chimie, en solution.</p></div>`,
  init(root) {
    R = root; $('.fig', root).classList.add('plein'); root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.vue) aller(b.dataset.vue); else if (b.dataset.id) choisir(b.dataset.id === sel ? null : b.dataset.id);
      else if (b.matches('.avant,.apres')) { const k = Object.keys(VUES[v].pieces), i = k.indexOf(sel), d = b.matches('.apres') ? 1 : -1; choisir(k[(i + d + k.length + (i < 0 && d < 0 ? 1 : 0)) % k.length]); }
      else if (b.matches('.suivre')) { if (!VUES[v].trajet) return; tr = { i: 0, t: 0 }; choisir(VUES.console.trajet[0][0], true); }
    });
  },
  enter() {
    hero = false; z3 = $('.z3', R); if (accroche(z3, 'Spectromètre en 3D. Les pièces sont aussi dans la liste de boutons.')) { if (!scn) preparer(); M.scn = scn; M.clic = clic; }
    vers($('.reglages', R)); slider = curseur({ id: 'eclat', nom: 'Démonter', min: 0, max: 1, pas: 0.01, val: ec, fmt: x => x < 0.02 ? 'monté' : x > 0.98 ? 'en pièces' : Math.round(x * 100) + ' %', on: x => { ec = x; cadre(); } });
    const s = sel, w = v; aller(w); if (s) choisir(s);
  },
  leave() { M.clic = null; tr = null; },
  draw() { if (z3 && z3.clientWidth && !hero && VUES[v].g) cadre(); },
  tick(dt) { if (!M.ok || !VUES[v].g) return; pose(dt); trajet(dt); dessine(dt); etiquettes(); },
  _t: { aller, choisir, eclat(x) { ec = ecV = x; slider.met(x); cadre(); }, avance: dt => trajet(dt) }, // pour les tests
};
