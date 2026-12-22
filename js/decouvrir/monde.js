// =====================================================================
//  Le monde en 3D : aimant, tube, spins, bobine, molécules (three.js)
//  Repère physique (x, y, z) avec B₀ selon z → repère three (y, z, x).
// =====================================================================
import * as T from '../../vendor/three/three.module.min.js';
export { T };
export const COUL = { mag: '#c4b1ff', fond: '#0c3339', encre: '#f3efe4', sourd: '#a8c4c3', corail: '#ff7f5e', cuivre: '#e6a673', ciel: '#8ed6ea', mousse: '#b9d98c' };
const V = p => new T.Vector3(p[1], p[2], p[0]);
const HAUT = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m4 = new T.Matrix4(), v3 = new T.Vector3(), un = new T.Vector3(1, 1, 1);
export const M = { ec: 0, ok: false, groupes: {} };
let rendu, scene, cam, hote;
export const cible = { az: 0.5, el: 0.25, d: 7, x: 0, y: 0, l: 3, h: 3 }, vue = { ...cible };

export function fleche(coul, r, tete = 2.6) { // flèche orientable, longueur variable
  const g = new T.Group(), mat = new T.MeshStandardMaterial({ color: coul, roughness: 0.35, metalness: 0.1 });
  const c = new T.Mesh(new T.CylinderGeometry(r, r, 1, 20), mat), p = new T.Mesh(new T.ConeGeometry(r * tete, r * tete * 2.4, 24), mat);
  g.add(c, p); g.mat = mat;
  g.vers = (vec, L = 1) => {
    const w = V(vec), n = w.length() * L; g.visible = n > 0.03; if (!g.visible) return;
    const h = Math.min(r * tete * 2.4, n * 0.6); c.scale.set(1, n - h * 0.9, 1); c.position.y = (n - h * 0.9) / 2;
    p.position.y = n - h / 2; p.scale.setScalar(h / (r * tete * 2.4)); g.quaternion.setFromUnitVectors(HAUT, w.normalize());
  };
  return g;
}
class Nuee { // beaucoup de petites flèches (spins ou isochromats)
  constructor(n, r, L, couls) {
    this.n = n; this.L = L; this.pos = []; this.dir = []; this.saut = [];
    const mk = (geo, c) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: c, roughness: 0.45 }), n); m.frustumCulled = false; return m; };
    const a = new T.CylinderGeometry(r, r, L * 0.62, 8), b = new T.ConeGeometry(r * 2.7, L * 0.38, 12);
    a.translate(0, L * 0.31, 0); b.translate(0, L * 0.81, 0);
    if (couls.centre) { a.translate(0, -L / 2, 0); b.translate(0, -L / 2, 0); }
    this.a = mk(a, couls[0]); this.b = mk(b, couls[1]); this.g = new T.Group(); this.g.add(this.a, this.b);
  }
  maj() {
    for (let k = 0; k < this.n; k++) {
      const d = this.dir[k], p = this.pos[k];
      v3.set(d[1], d[2], d[0]).normalize(); q.setFromUnitVectors(HAUT, v3); m4.compose(p, q, un); this.a.setMatrixAt(k, m4); this.b.setMatrixAt(k, m4);
    }
    this.a.instanceMatrix.needsUpdate = this.b.instanceMatrix.needsUpdate = true;
  }
}
/** direction tirée selon p(cosθ) ∝ 1 + a·cosθ : toutes les directions existent, celles du champ un peu plus */
function tirage(a) {
  const u = Math.random(), c = a < 1e-4 ? 2 * u - 1 : (-1 + Math.sqrt(1 - a * (2 - a - 4 * u))) / a, s = Math.sqrt(Math.max(0, 1 - c * c)), f = Math.random() * 6.2832;
  return [s * Math.cos(f), s * Math.sin(f), c];
}
/** fait vivre les spins : rotation commune w (rad/s), et sauts thermiques vers l'équilibre (taux par s, biais a) */
export function vieSpins(dt, w, taux, a, tourne) {
  const N = M.spins; if (!N) return;
  for (let k = 0; k < N.n; k++) {
    const d = N.dir[k]; tourne(d, w, dt);
    let s = N.saut[k];
    if (!s && Math.random() < taux * dt) s = N.saut[k] = { v: tirage(a), t: 0 };
    if (s) {
      s.t += dt / 0.4; const f = Math.min(1, dt / 0.4 / Math.max(0.05, 1 - s.t + dt / 0.4));
      for (let i = 0; i < 3; i++) d[i] += (s.v[i] - d[i]) * f;
      const n = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= n;
      if (s.t >= 1) N.saut[k] = null;
    }
  }
  N.sale = true;
}
export function melange(a = 0) { const N = M.spins; if (!N) return; N.dir = N.pos.map(() => tirage(a)); N.saut = []; N.maj(); }

/** crée le rendu une seule fois ; le même canvas passe d'une page à l'autre */
export function creer() {
  if (M.vu) return M.ok; M.vu = true;
  const canvas = M.canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('role', 'img');
  try { rendu = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return false; }
  rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.15;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(32, 1, 0.1, 60);
  // petit studio lumineux, pour les reflets du métal et du verre
  const st = new T.Scene(), pan = (x, y, z, sx, sy, i, c = '#fff') => { const p = new T.Mesh(new T.PlaneGeometry(sx, sy), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); st.add(p); };
  st.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: '#1d4a50', side: T.BackSide })));
  pan(-6, 5, 5, 5, 6, 9); pan(7, 2, 3, 2, 8, 5, '#ffe2c4'); pan(0, 9, 0, 9, 4, 5); pan(3, -3, 8, 6, 1.5, 2, '#9fe0e8');
  const pm = new T.PMREMGenerator(rendu); scene.environment = M.env = pm.fromScene(st, 0.03).texture; M.scn = scene;
  const l = new T.DirectionalLight('#fff4e4', 2.2); l.position.set(-4, 6, 6); scene.add(l);
  const G = M.groupes, grp = n => { G[n] = new T.Group(); scene.add(G[n]); return G[n]; };

  // aimant ouvert à l'avant : cylindre d'acier et bobinages
  const ai = grp('aimant'), acier = new T.MeshStandardMaterial({ color: '#c9d2d0', metalness: 1, roughness: 0.32, side: T.DoubleSide }), cu = new T.MeshStandardMaterial({ color: '#d98a55', metalness: 1, roughness: 0.3 });
  const arc = Math.PI * 1.12, dep = Math.PI - arc / 2;
  const cyl = (r, h) => new T.Mesh(new T.CylinderGeometry(r, r, h, 72, 1, true, dep, arc), acier);
  ai.add(cyl(2.05, 3.7), cyl(2.62, 3.7));
  for (const y of [-1.85, 1.85]) { const a = new T.Mesh(new T.RingGeometry(2.05, 2.62, 72, 1, dep - Math.PI / 2, arc), acier); a.rotation.x = -Math.PI / 2; a.position.y = y; ai.add(a); }
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(0.57, 3.7), new T.MeshStandardMaterial({ color: '#7d8d8c', metalness: 0.9, roughness: 0.5, side: T.DoubleSide })); const a = Math.PI + s * arc / 2; p.position.set(Math.sin(a) * 2.335, 0, Math.cos(a) * 2.335); p.rotation.y = a - Math.PI / 2; ai.add(p); }
  for (let k = 0; k < 15; k++) { const t = new T.Mesh(new T.TorusGeometry(1.98, 0.075, 10, 72, arc), cu); t.rotation.set(Math.PI / 2, 0, dep - Math.PI / 2 + Math.PI); t.rotation.set(-Math.PI / 2, 0, dep - Math.PI / 2); t.position.y = -1.54 + k * 0.22; ai.add(t); }

  // tube et liquide
  const tu = grp('tube'), verre = new T.MeshPhysicalMaterial({ color: '#dff6f4', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false });
  const pts = [[0, -1.62], [0.3, -1.58], [0.55, -1.42], [0.68, -1.15], [0.7, -0.9], [0.7, 1.95]].map(p => new T.Vector2(...p));
  tu.add(new T.Mesh(new T.LatheGeometry(pts, 48), verre));
  const eau = new T.MeshPhysicalMaterial({ color: '#7fd3e6', transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false });
  const li = new T.Mesh(new T.CylinderGeometry(0.66, 0.6, 2.5, 48), eau); li.position.y = -0.1; tu.add(li);
  const bord = new T.Mesh(new T.TorusGeometry(0.7, 0.022, 10, 48), verre.clone()); bord.material.opacity = 0.6; bord.rotation.x = Math.PI / 2; bord.position.y = 1.95; tu.add(bord);

  // spins dans le liquide
  const N = M.spins = new Nuee(190, 0.011, 0.25, Object.assign([COUL.encre, COUL.ciel], { centre: true }));
  for (let k = 0; k < N.n; k++) { const r = 0.55 * Math.sqrt((k * 0.754877 + 0.3) % 1), f = k * 2.39996; N.pos.push(new T.Vector3(r * Math.cos(f), -1.2 + 2.2 * ((k + 0.5) / N.n), r * Math.sin(f))); }
  G.spins = N.g; scene.add(N.g); melange(0);

  // bobine réceptrice : deux boucles de cuivre, axe y
  const bo = grp('bobine'); M.cuivreBobine = cu.clone();
  for (const s of [-1, 1]) for (const r of [0.8, 0.9]) { const t = new T.Mesh(new T.TorusGeometry(r, 0.04, 12, 64), M.cuivreBobine); t.rotation.y = Math.PI / 2; t.position.x = s * (1.02 + (r - 0.8) * 0.6); bo.add(t); }

  // aimantation, champ RF, trace, plan de repérage
  M.aim = fleche('#a98cff', 0.075); M.aim.mat.emissive.set('#6a45e8'); M.aim.mat.emissiveIntensity = 0.5; M.aim.mat.envMapIntensity = 0.35;
  M.aim.mat.depthTest = false; M.aim.mat.transparent = true; M.aim.children.forEach((o, i) => { o.renderOrder = 20 + i; }); // toujours lisible, même derrière le liquide
  scene.add(M.aim, M.b1 = fleche(COUL.cuivre, 0.045)); G.aim = M.aim; G.b1 = M.b1;
  M.traceN = 500; const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(M.traceN * 3), 3));
  G.trace = new T.Line(tg, new T.LineBasicMaterial({ color: COUL.mag, transparent: true, opacity: 0.75 })); G.trace.frustumCulled = false; scene.add(G.trace); M.pts = [];
  const pl = grp('plan'), cercle = r => { const t = new T.Mesh(new T.TorusGeometry(r, 0.008, 6, 96), new T.MeshBasicMaterial({ color: COUL.sourd })); t.rotation.x = Math.PI / 2; return t; };
  pl.add(cercle(1.6)); const dq = new T.Mesh(new T.CircleGeometry(1.6, 72), new T.MeshBasicMaterial({ color: '#2b6a70', transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })); dq.rotation.x = -Math.PI / 2; pl.add(dq);
  const ax = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 3.6, 6), new T.MeshBasicMaterial({ color: COUL.sourd })); ax.rotation.x = Math.PI / 2; pl.add(ax);

  // éventail d'isochromats pour l'écho
  const E = M.even = new Nuee(41, 0.018, 1.55, [COUL.encre, COUL.encre]); E.a.material.color.set('#fff'); E.b.material.color.set('#fff');
  const lent = new T.Color(COUL.ciel), vite = new T.Color(COUL.corail);
  for (let k = 0; k < E.n; k++) { E.pos.push(new T.Vector3(0, (k / (E.n - 1) - 0.5) * 0.12, 0)); E.dir.push([1, 0, 0]); const c = lent.clone().lerp(vite, k / (E.n - 1)); E.a.setColorAt(k, c); E.b.setColorAt(k, c); }
  G.even = E.g; scene.add(E.g);

  // trois tubes et un champ incliné, pour le gradient
  const gr = grp('gradient'); M.tubes = []; M.champ = [];
  for (const [x, r, c] of [[-1.5, 0.5, COUL.ciel], [0.25, 0.34, COUL.corail], [1.5, 0.22, COUL.mousse]]) {
    const g = new T.Group(), v = new T.Mesh(new T.CylinderGeometry(r + 0.05, r + 0.05, 1.7, 40, 1, true), verre), e = new T.Mesh(new T.CylinderGeometry(r, r, 1.15, 40), new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.75, roughness: 0.15 }));
    v.position.y = 0.1; e.position.y = -0.17; g.add(v, e); g.position.x = x; g.r = r; g.c = c; gr.add(g); M.tubes.push(g);
  }
  for (let k = 0; k < 13; k++) { const f = fleche(COUL.encre, 0.02, 3); f.position.set(-2.1 + k * 0.35, -1.25, -0.9); gr.add(f); M.champ.push(f); }

  grp('mol');
  // orientation au doigt ; un appui bref = choisir un atome
  let d = null;
  canvas.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, cible.az, cible.el, 0]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!d) return; const x = e.clientX - d[0], y = e.clientY - d[1]; d[4] = Math.max(d[4], Math.hypot(x, y)); const L = cible.libre ? 99 : 0.95; cible.az = Math.max(-L, Math.min(L, d[2] - x * 0.008)); cible.el = Math.max(-0.5, Math.min(1.35, d[3] + y * 0.008)); });
  canvas.addEventListener('pointerup', e => { if (d && d[4] < 6 && (M.clic || M.surAtome)) { const r = canvas.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (M.clic) { M.clic(rc); d = null; return; } const h = rc.intersectObjects(G.mol.children, true).find(o => o.object.userData.h != null); if (h) M.surAtome(h.object.userData.h); } d = null; });
  canvas.addEventListener('pointercancel', () => { d = null; });
  return M.ok = true;
}
/** montre seulement les groupes nommés et place la caméra. l, h : largeur et hauteur à cadrer */
export function plateau(noms, c) {
  if (!M.ok) return;
  for (const n in M.groupes) M.groupes[n].visible = noms.includes(n);
  M.scn = scene; M.ec = 0; M.clic = null; M.surAtome = null; M.pts = []; Object.assign(cible, { libre: false, x: 0, y: 0, l: 3, h: 3 }, c);
  if (Math.abs(vue.az - cible.az) > 6) vue.az = cible.az;
}
export function trace(p, L) { // p = null : effacer
  if (!M.ok) return; if (!p) { M.pts = []; } else { M.pts.push([p[1] * L, p[2] * L, p[0] * L]); if (M.pts.length > M.traceN) M.pts.shift(); }
  const g = M.groupes.trace.geometry, a = g.attributes.position; M.pts.forEach((t, k) => a.setXYZ(k, ...t)); a.needsUpdate = true; g.setDrawRange(0, M.pts.length);
}
const EL = { H: ['#f6f3ea', 0.27], C: ['#3b4547', 0.4], O: ['#e8553d', 0.38], N: ['#4f86d9', 0.38] };
/** liste : [{ mol, x, sel, nuage }] ; sel(i) dit si l'hydrogène i est choisi */
export function molecules(liste) {
  if (!M.ok) return; const G = M.groupes.mol; G.clear(); M.H = [];
  liste.forEach(({ mol, x = 0, e = 1 }) => {
    const g = new T.Group(); g.position.x = x; g.scale.setScalar(e); G.add(g);
    const P = mol.at.map(a => new T.Vector3(a[1], a[2], a[3]));
    mol.at.forEach(([s], i) => {
      const [c, r] = EL[s], o = new T.Mesh(new T.SphereGeometry(r, 28, 20), new T.MeshStandardMaterial({ color: c, roughness: 0.35 })); o.position.copy(P[i]); g.add(o);
      if (s === 'H') { o.userData.h = i; const n = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshStandardMaterial({ color: COUL.ciel, transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.6 })); n.position.copy(P[i]); n.visible = false; g.add(n); M.H.push({ i, o, n, mol }); }
    });
    for (const [a, b, k] of mol.li) for (let j = 0; j < k; j++) {
      const d = P[b].clone().sub(P[a]), L = d.length(), o = new T.Mesh(new T.CylinderGeometry(k > 1 ? 0.065 : 0.095, k > 1 ? 0.065 : 0.095, L, 14), new T.MeshStandardMaterial({ color: '#c5cfca', roughness: 0.4 }));
      o.position.copy(P[a]).addScaledVector(d, 0.5); if (k > 1) o.position.y += (j - 0.5) * 0.24; o.quaternion.setFromUnitVectors(HAUT, d.normalize()); g.add(o);
    }
  });
}
export function eclaire(sel, nuage) { // sel(i) → vrai si choisi ; nuage(i) → rayon ou 0
  (M.H || []).forEach(({ i, o, n }) => { const s = sel && sel(i); o.material.color.set(s ? COUL.corail : EL.H[0]); o.material.emissive.set(s ? '#7a2412' : '#000'); const r = nuage ? nuage(i) : 0; n.visible = r > 0; if (r) n.scale.setScalar(r); });
}
export function dessine(dt) {
  if (!M.ok || !hote.clientWidth || !hote.clientHeight) return;
  const w = hote.clientWidth, h = hote.clientHeight, k = 1 - Math.exp(-dt * 6);
  if (M.w !== w || M.h !== h) { rendu.setSize(w, h, false); M.w = w; M.h = h; cam.aspect = w / h; cam.updateProjectionMatrix(); }
  if (M.spins.sale && M.scn === scene && M.groupes.spins.visible) { M.spins.maj(); M.spins.sale = false; }
  const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(cible.h / 2 / t, cible.l / 2 / t / cam.aspect) + 1; cible.d = d;
  for (const n of ['az', 'el', 'd', 'x', 'y']) vue[n] += (cible[n] - vue[n]) * k;
  const az = vue.az * (1 - M.ec), el = vue.el * (1 - M.ec); // en vue éclatée la caméra est de face, et ce sont les pièces qui tournent
  cam.position.set(vue.x + vue.d * Math.sin(az) * Math.cos(el), vue.y + vue.d * Math.sin(el), vue.d * Math.cos(az) * Math.cos(el)); cam.lookAt(vue.x, vue.y, 0);
  rendu.render(M.scn, cam);
}
export const coupeVue = () => Object.assign(vue, { az: cible.az, el: cible.el, y: cible.y, x: cible.x });
/** branche la vue 3D dans la page affichée */
export function accroche(h, legende) { if (!creer()) { h.classList.add('sans3d'); return false; } hote = h; M.w = 0; h.prepend(M.canvas); M.canvas.setAttribute('aria-label', legende); return true; }
/** position à l'écran (pixels) d'un point three */
export function ecran(p) { v3.copy(p).project(cam); return [(v3.x + 1) / 2 * hote.clientWidth, (1 - v3.y) / 2 * hote.clientHeight]; }
/** lumière commune aux autres scènes */
export function nouvelleScene() { const s = new T.Scene(); s.environment = M.env; const l = new T.DirectionalLight('#fff4e4', 2.2); l.position.set(-4, 6, 6); s.add(l); return s; }
