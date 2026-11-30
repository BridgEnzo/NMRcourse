// Navigation entre chapitres, boucle d'animation
import { $, $$, renderStatic } from './core.js';
import { initPWA, openInstallHelp } from './pwa.js';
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
const openMenu = (o) => { $('#panel').hidden = !o; $('#menu').setAttribute('aria-expanded', o); };

function build() {
  const idx = id => CH.findIndex(c => c.id === id);
  $('#panel').innerHTML = GROUPS.map(([g, ids]) => `<div><h4>${g}</h4>${ids.filter(id => idx(id) >= 0).map(id => `<a href="#${id}" data-c="${id}"><b>${idx(id) + 1}</b>${CH[idx(id)].nav}</a>`).join('')}</div>`).join('');
  $('#menu').addEventListener('click', e => { e.stopPropagation(); openMenu($('#panel').hidden); });
  $('#panel').addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('#panel')) openMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') openMenu(false);
    if (e.target.matches('input,select,textarea')) return;
    const i = CH.indexOf(cur);
    if (e.key === 'ArrowRight' && e.altKey && i < CH.length - 1) location.hash = CH[i + 1].id;
    if (e.key === 'ArrowLeft' && e.altKey && i > 0) location.hash = CH[i - 1].id;
  });
  $('#prev').addEventListener('click', () => { const i = CH.indexOf(cur); if (i > 0) location.hash = CH[i - 1].id; });
  $('#next').addEventListener('click', () => { const i = CH.indexOf(cur); if (i < CH.length - 1) location.hash = CH[i + 1].id; });
  const num = html => html.replace(/\{\{ch:([\w-]+)\}\}/g, (_, id) => CH.findIndex(x => x.id === id) + 1);
  window.__RMNV_CHAPTERS = Object.fromEntries(CH.map((c, i) => [c.id, `${i + 1} · ${c.nav}`]));
  $('main').innerHTML = CH.map((c, i) => `<section class="chap${c.full ? ' full' : ''}" id="${c.id}" aria-labelledby="h-${c.id}">${num(c.html)}
    <div class="next txt-next">${i ? `<a href="#${CH[i - 1].id}">← ${i} · ${CH[i - 1].nav}</a>` : '<span></span>'}${i < CH.length - 1 ? `<a href="#${CH[i + 1].id}">${i + 2} · ${CH[i + 1].nav} →</a>` : '<span></span>'}</div></section>`).join('');
  CH.forEach(c => {
    const root = document.getElementById(c.id);
    const h = root.querySelector('.txt h2'); if (h) h.id = 'h-' + c.id;
    // déplace la navigation bas de page dans la colonne de texte
    const nx = root.querySelector('.txt-next'), tx = root.querySelector('.txt');
    if (tx) tx.insertAdjacentHTML('beforeend', chapterRefs(c.id));
    if (nx && tx) tx.appendChild(nx);
    c.root = root;
    c.init(root);
    c.ready = false;
  });
}

function show() {
  const id = (location.hash || '').slice(1).split('?')[0];
  const c = CH.find(x => x.id === id) || CH[0];
  if (cur === c) return;
  cur = c;
  $$('.chap').forEach(s => s.classList.toggle('on', s.id === c.id));
  $$('#panel a').forEach(a => a.classList.toggle('on', a.dataset.c === c.id));
  const i = CH.indexOf(c);
  $('#curn').textContent = `${i + 1}/${CH.length}`; $('#curt').textContent = c.nav;
  $('#prev').disabled = i === 0; $('#next').disabled = i === CH.length - 1;
  $('#progbar').style.width = ((i + 1) / CH.length * 100) + '%';
  document.title = `${c.nav} — RMN Visuelle`;
  openMenu(false);
  if (!c.ready) { renderStatic(c.root); c.ready = true; }
  window.scrollTo(0, 0);
  c.draw();
}

function start() {
  build();
  initPWA();
  $('#panel').insertAdjacentHTML('beforeend', '<div class="instp"><button id="instp">Installer l\'application (icône, hors connexion)</button></div>');
  $('#instp').onclick = e => { e.stopPropagation(); openMenu(false); openInstallHelp(); };
  show();
  window.addEventListener('hashchange', show);
  new ResizeObserver(() => cur && cur.draw()).observe($('main'));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => cur && cur.draw());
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
