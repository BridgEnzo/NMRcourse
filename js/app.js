// Navigation entre chapitres, boucle d'animation
import { $, $$, renderStatic } from './core.js';
import zeeman from './ch/01-zeeman.js';
import pulse from './ch/02-impulsion.js';
import fid from './ch/03-fid.js';
import fourier from './ch/04-fourier.js';
import relax from './ch/05-relaxation.js';
import echo from './ch/06-echo.js';
import coupling from './ch/07-couplage.js';
import density from './ch/08-matrice.js';
import po from './ch/09-operateurs.js';
import inept from './ch/10-inept.js';
import twod from './ch/11-2d.js';
import builder from './ch/12-sequence.js';

const CH = [zeeman, pulse, fid, fourier, relax, echo, coupling, density, po, inept, twod, builder];
let cur = null;

function build() {
  $('#nav').innerHTML = CH.map((c, i) => `<a href="#${c.id}" data-c="${c.id}">${i + 1} · ${c.nav}</a>`).join('');
  $('main').innerHTML = CH.map((c, i) => `<section class="chap" id="${c.id}" aria-labelledby="h-${c.id}">${c.html}
    <div class="next txt-next">${i ? `<a href="#${CH[i - 1].id}">← ${i} · ${CH[i - 1].nav}</a>` : '<span></span>'}${i < CH.length - 1 ? `<a href="#${CH[i + 1].id}">${i + 2} · ${CH[i + 1].nav} →</a>` : '<span></span>'}</div></section>`).join('');
  CH.forEach(c => {
    const root = document.getElementById(c.id);
    const h = root.querySelector('.txt h2'); if (h) h.id = 'h-' + c.id;
    // déplace la navigation bas de page dans la colonne de texte
    const nx = root.querySelector('.txt-next'), tx = root.querySelector('.txt');
    if (nx && tx) tx.appendChild(nx);
    c.root = root;
    c.init(root);
    c.ready = false;
  });
}

function show() {
  const id = (location.hash || '').slice(1);
  const c = CH.find(x => x.id === id) || CH[0];
  if (cur === c) return;
  cur = c;
  $$('.chap').forEach(s => s.classList.toggle('on', s.id === c.id));
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.c === c.id));
  const a = $(`#nav a[data-c="${c.id}"]`); if (a) a.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (!c.ready) { renderStatic(c.root); c.ready = true; }
  window.scrollTo(0, 0);
  c.draw();
}

function start() {
  build();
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
