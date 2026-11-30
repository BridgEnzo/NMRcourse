// Navigation entre chapitres, boucle d'animation
import { $, $$, renderStatic, fitAllMath } from './core.js';
import { initPWA, openInstallHelp } from './pwa.js';
import { initOptions } from './options.js';
import atome from './ch/atome.js';
import zeeman from './ch/zeeman.js';
import pulse from './ch/impulsion.js';
import fid from './ch/fid.js';
import fourier from './ch/fourier.js';
import relax from './ch/relaxation.js';
import echo from './ch/echo.js';
import coupling from './ch/couplage.js';
import density from './ch/matrice.js';
import po from './ch/operateurs.js';
import inept from './ch/inept.js';
import twod from './ch/2d.js';
import builder from './ch/sequence.js';
import ppm from './ch/ppm.js';
import coh from './ch/coherences.js';
import dept from './ch/dept.js';
import builder2 from './ch/sequence2.js';
import biblio from './ch/biblio.js';
import { chapterRefs } from './refs.js';

const CH = [atome, zeeman, pulse, fid, fourier, ppm, relax, echo, coupling, density, po, coh, inept, dept, twod, builder, builder2, biblio];
let cur = null;
const GROUPS = [
  ['Les bases', ['atome', 'zeeman', 'impulsion', 'fid', 'fourier', 'ppm']],
  ['Relaxation et échos', ['relaxation', 'echo']],
  ['Spins couplés', ['couplage', 'matrice', 'operateurs', 'coherences']],
  ['Séquences', ['inept', 'dept', 'rmn2d']],
  ['Concevoir', ['sequence', 'sequence2']],
  ['Ressources', ['biblio']],
];
// une phrase par chapitre pour la page d'accueil
const DESC = {
  atome: 'Noyau, isotopes, spin nucléaire, γ : ce qu\'il faut savoir avant tout.',
  zeeman: 'Niveaux d\'énergie dans B₀, loi de Boltzmann, aimantation M₀.',
  impulsion: 'Basculer l\'aimantation : angle, phase, cos θ et sin θ.',
  fid: 'La précession libre et le signal mesuré par la bobine.',
  fourier: 'Du signal dans le temps au spectre en fréquence.',
  ppm: 'Hz ou ppm : le déplacement chimique selon le spectromètre.',
  relaxation: 'T₁, T₂ et les équations de Bloch.',
  echo: 'Refocaliser les inhomogénéités avec une impulsion 180°.',
  couplage: 'Doublets, battements cos(πJt), en phase et antiphase.',
  matrice: 'Populations et cohérences : la matrice densité.',
  operateurs: 'Calculer une séquence en opérateurs produits.',
  coherences: 'Ordres de cohérence, gradients, cyclage de phase.',
  inept: 'Transférer la polarisation ¹H → ¹³C, étape par étape.',
  dept: 'Distinguer CH, CH₂ et CH₃ avec l\'angle θ.',
  rmn2d: 'Le principe de la 2D : t₁, interférogramme, carte.',
  sequence: 'Construire sa propre séquence sur un spin.',
  sequence2: '¹H–¹³C ou ¹H–¹H : INEPT, HSQC, COSY, cyclage de phase.',
  biblio: 'Manuels, cours et articles de référence.',
};

// --- dessins : description lue par les lecteurs d'écran ---
// Un dessin suivi d'une légende (.cap) est décrit par elle ; sinon par ce texte.
const CANVAS_LABELS = {
  f_c: 'Précession : l\'aimantation tourne dans le plan transverse ; ses projections Mₓ(t) et M_y(t) tracent le FID dans le temps',
  ft_sp: 'Spectre obtenu par transformée de Fourier, avec la fréquence balayée',
  p_k: 'Courbe de calibration : signal en fonction de la durée de l\'impulsion, maximum à 90°, zéro à 180° et 360°',
  c_s: 'Spectre ¹H en ppm de l\'acétate d\'éthyle simulé au champ choisi',
  c_d: 'Zoom en hertz sur le doublet du CH₃ : l\'écart J reste fixe en Hz',
  c_ab: 'Zoom en hertz sur le système AB : effet de toit quand Δν se rapproche de J',
  j_s: 'Spectre du spin I : doublet séparé de J',
  o_s: 'Spectre qu\'on obtiendrait en acquérant maintenant : raies en phase ou en antiphase',
  k_c: 'Diagramme des chemins de cohérence : ordre p après chaque impulsion, chemin voulu en couleur',
  k_g: 'Signal en fonction de l\'aire du gradient : seul le chemin refocalisé garde son signal',
  i_h: 'Vecteurs du ¹H, séparés selon l\'état α ou β du ¹³C, à l\'étape en cours de l\'INEPT',
  i_c: 'Vecteurs du ¹³C, séparés selon l\'état α ou β du ¹H, à l\'étape en cours de l\'INEPT',
  i_sp: 'Spectre ¹³C : INEPT comparé à l\'excitation directe',
  i_tr: 'Signal ¹³C transféré en fonction du délai τ, maximum à 1/(4J)',
  dp_c: 'Intensité des CH, CH₂ et CH₃ en fonction de l\'angle θ du DEPT',
  dp_s: 'Spectre ¹³C en bâtons au θ choisi : CH, CH₂ et CH₃ positifs ou négatifs, carbone quaternaire absent',
  t_w: 'FID empilés pour des valeurs croissantes de t₁',
  t_i: 'Interférogramme : signal en fonction de t₁ pour chaque pic',
  q_f: 'FID enregistré pendant l\'acquisition (Mₓ en fonction du temps)',
  q_p: 'Spectre de la séquence',
  u_s: 'Spectre de la séquence : moyenne des scans s\'il y a un cyclage de phase',
  u_2d: 'Carte 2D calculée pour la séquence, F₂ en abscisse et F₁ en ordonnée',
};
function labelCanvases(root) {
  root.querySelectorAll('canvas').forEach((cv, k) => {
    cv.setAttribute('role', 'img');
    if (cv.hasAttribute('aria-label') || cv.hasAttribute('aria-labelledby')) return;
    const cap = cv.nextElementSibling;
    if (cap && cap.classList.contains('cap')) { if (!cap.id) cap.id = `${root.id}-cap${k}`; cv.setAttribute('aria-labelledby', cap.id); }
    else if (CANVAS_LABELS[cv.id]) cv.setAttribute('aria-label', CANVAS_LABELS[cv.id]);
  });
}

// --- progression, gardée dans le navigateur ---
const KEY = 'rmnv.progress';
function prog() { try { return JSON.parse(localStorage.getItem(KEY)) || { last: null, pos: {} }; } catch (e) { return { last: null, pos: {} }; } }
function saveProg(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* navigation privée */ } }
/** part lue d'un chapitre : la position la plus basse atteinte, de 0 à 1 */
function readFrac() { const m = document.documentElement.scrollHeight - innerHeight; return m > 40 ? Math.min(1, scrollY / m) : 1; }
let resumeNext = false;

const HOME = { id: 'accueil', nav: 'Accueil', draw: renderHome };
function renderHome() {
  const p = prog(), root = HOME.root, n = CH.length;
  const st = id => { const f = p.pos[id]; return f == null || f < 0.05 ? '' : f >= 0.85 ? 'lu' : 'commencé'; }; // simple passage : non compté
  const read = CH.filter(c => st(c.id) === 'lu').length, started = CH.filter(c => st(c.id)).length;
  const last = CH.find(c => c.id === p.last), li = CH.indexOf(last);
  const resume = last
    ? `<a class="resume" href="#${last.id}" data-resume><span class="rk">Reprendre là où tu t'es arrêté</span><span class="rt2"><b>${li + 1}</b> ${last.nav}</span><span class="rbar"><i style="width:${Math.round((p.pos[last.id] || 0) * 100)}%"></i></span><span class="note">${Math.round((p.pos[last.id] || 0) * 100)} % du chapitre lu</span></a>`
    : `<a class="resume" href="#${CH[0].id}"><span class="rk">Commencer le cours</span><span class="rt2"><b>1</b> ${CH[0].nav}</span><span class="note">${DESC[CH[0].id]}</span></a>`;
  root.innerHTML = `<div class="home">
    <div class="hero"><h1 id="h-accueil">RMN Visuelle</h1>
      <p>Un cours interactif de résonance magnétique nucléaire : chaque équation est reliée à son dessin. De l'atome jusqu'à la conception de tes propres séquences.</p></div>
    <div class="hgrid">
      ${resume}
      <div class="hstat"><span class="big">${read}<small> / ${n}</small></span><span>chapitres lus</span>
        <span class="rbar"><i style="width:${read / n * 100}%"></i></span>
        <span class="note">${started ? `${started} commencé${started > 1 ? 's' : ''} · ` : ''}progression gardée sur cet appareil</span></div>
    </div>
    <h2 class="plan">Choisir un chapitre</h2>
    ${GROUPS.map(([g, ids]) => `<section class="hgroup"><h3>${g}</h3><div class="cards">${ids.map(id => {
      const i = CH.findIndex(c => c.id === id); if (i < 0) return ''; const s0 = st(id);
      return `<a class="card ${s0 === 'lu' ? 'done' : s0 ? 'started' : ''}${id === p.last ? ' last' : ''}" href="#${id}"><span class="cn">${i + 1}</span><span class="ct">${CH[i].nav}</span><span class="cd">${DESC[id] || ''}</span>${s0 ? `<span class="cs">${s0 === 'lu' ? '✓ lu' : `● ${Math.round(p.pos[id] * 100)} %`}</span>` : ''}</a>`;
    }).join('')}</div></section>`).join('')}
    <div class="hfoot"><button id="h_inst">Installer l'application</button>${started ? '<button id="h_reset">Effacer ma progression</button>' : ''}</div>
  </div>`;
  root.querySelector('[data-resume]')?.addEventListener('click', () => { resumeNext = true; });
  $('#h_inst', root).onclick = () => openInstallHelp();
  const r = $('#h_reset', root);
  if (r) r.onclick = () => { if (r.dataset.ok) { saveProg({ last: null, pos: {} }); renderHome(); } else { r.dataset.ok = 1; r.textContent = 'Confirmer : tout effacer ?'; } };
}

const openMenu = (o) => { $('#panel').hidden = !o; $('#menu').setAttribute('aria-expanded', o); };

function build() {
  const idx = id => CH.findIndex(c => c.id === id);
  $('#panel').innerHTML = `<div class="phome"><a href="#accueil" data-c="accueil">⌂ Accueil : reprendre ou choisir un chapitre</a></div>` + GROUPS.map(([g, ids]) => `<div><h4>${g}</h4>${ids.filter(id => idx(id) >= 0).map(id => `<a href="#${id}" data-c="${id}"><b>${idx(id) + 1}</b>${CH[idx(id)].nav}</a>`).join('')}</div>`).join('');
  $('#menu').addEventListener('click', e => { e.stopPropagation(); openMenu($('#panel').hidden); });
  $('#panel').addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('#panel')) openMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') openMenu(false);
    if (e.target.matches('input,select,textarea')) return;
    const i = CH.indexOf(cur); // −1 sur l'accueil
    if (e.key === 'ArrowRight' && e.altKey && i < CH.length - 1) location.hash = CH[i + 1].id;
    if (e.key === 'ArrowLeft' && e.altKey && i >= 0) location.hash = i ? CH[i - 1].id : 'accueil';
  });
  $('#prev').addEventListener('click', () => { const i = CH.indexOf(cur); if (i > 0) location.hash = CH[i - 1].id; else if (i === 0) location.hash = 'accueil'; });
  $('#next').addEventListener('click', () => { const i = CH.indexOf(cur); if (i < CH.length - 1) location.hash = CH[i + 1].id; });
  const num = html => html.replace(/\{\{ch:([\w-]+)\}\}/g, (_, id) => CH.findIndex(x => x.id === id) + 1);
  window.__RMNV_CHAPTERS = Object.fromEntries(CH.map((c, i) => [c.id, `${i + 1} · ${c.nav}`]));
  $('main').innerHTML = `<section class="chap homeview" id="accueil" aria-labelledby="h-accueil"></section>` + CH.map((c, i) => `<section class="chap${c.full ? ' full' : ''}" id="${c.id}" aria-labelledby="h-${c.id}">${num(c.html)}
    <div class="next txt-next">${i ? `<a href="#${CH[i - 1].id}">← ${i} · ${CH[i - 1].nav}</a>` : '<span></span>'}${i < CH.length - 1 ? `<a href="#${CH[i + 1].id}">${i + 2} · ${CH[i + 1].nav} →</a>` : '<span></span>'}</div></section>`).join('');
  HOME.root = document.getElementById('accueil');
  CH.forEach(c => {
    const root = document.getElementById(c.id);
    const h = root.querySelector('.txt h2'); if (h) h.id = 'h-' + c.id;
    // déplace la navigation bas de page dans la colonne de texte
    const nx = root.querySelector('.txt-next'), tx = root.querySelector('.txt');
    if (tx) tx.insertAdjacentHTML('beforeend', chapterRefs(c.id));
    if (nx && tx) tx.appendChild(nx);
    c.root = root;
    c.init(root);
    labelCanvases(root);
    c.ready = false;
  });
}

function show() {
  const id = (location.hash || '').slice(1).split('?')[0];
  const c = CH.find(x => x.id === id) || HOME; // adresse vide ou inconnue : page d'accueil
  if (cur === c) return;
  cur = c;
  $$('.chap').forEach(s => s.classList.toggle('on', s.id === c.id));
  $$('#panel a').forEach(a => a.classList.toggle('on', a.dataset.c === c.id));
  const i = CH.indexOf(c);
  if (c === HOME) {
    $('#curn').textContent = '⌂'; $('#curt').textContent = 'Accueil';
    $('#prev').disabled = true; $('#next').disabled = false;
    $('#progbar').style.width = '0';
    document.title = 'RMN Visuelle — cours interactif';
    openMenu(false); window.scrollTo(0, 0); renderHome();
    return;
  }
  $('#curn').textContent = `${i + 1}/${CH.length}`; $('#curt').textContent = c.nav;
  $('#prev').disabled = false; $('#next').disabled = i === CH.length - 1;
  $('#progbar').style.width = ((i + 1) / CH.length * 100) + '%';
  document.title = `${c.nav} — RMN Visuelle`;
  openMenu(false);
  if (!c.ready) { renderStatic(c.root); c.ready = true; }
  window.scrollTo(0, 0);
  c.draw();
  requestAnimationFrame(() => fitAllMath(c.root));
  const p = prog(); p.last = c.id; if (p.pos[c.id] == null) p.pos[c.id] = 0; saveProg(p);
  if (resumeNext) { // « Reprendre » : retour à la dernière position de lecture
    resumeNext = false;
    const f = p.pos[c.id] || 0;
    setTimeout(() => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), 250);
  }
}
/** mémorise la position de lecture (la plus basse atteinte) */
let saveT = null;
function trackScroll() {
  if (!cur || cur === HOME || saveT) return;
  saveT = setTimeout(() => {
    saveT = null; if (!cur || cur === HOME) return;
    const p = prog(); p.last = cur.id; p.pos[cur.id] = Math.max(p.pos[cur.id] || 0, readFrac()); saveProg(p);
  }, 400);
}

function start() {
  build();
  initPWA();
  initOptions($('#panel'), () => { if (cur && cur !== HOME) cur.draw(); });
  $('#panel').insertAdjacentHTML('beforeend', '<div class="instp"><button id="instp">Installer l\'application (icône, hors connexion)</button></div>');
  $('#instp').onclick = e => { e.stopPropagation(); openMenu(false); openInstallHelp(); };
  show();
  window.addEventListener('hashchange', show);
  window.addEventListener('scroll', trackScroll, { passive: true });
  // les polices de KaTeX peuvent arriver après la première mesure des formules : on remesure
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (cur && cur !== HOME) fitAllMath(cur.root); });
  new ResizeObserver(() => { if (!cur || cur === HOME) return; cur.draw(); fitAllMath(cur.root); }).observe($('main'));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => cur && cur !== HOME && cur.draw());
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (cur && cur.tick) cur.tick(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const wait = (n = 0) => (window.katex || n > 40) ? start() : setTimeout(() => wait(n + 1), 100);
wait();
