import { REFS, BY_CHAPTER, cite } from '../refs.js';

// page « Bibliographie » : manuels commentés, ressources gratuites, articles fondateurs (chronologiques)
let R;
export default {
  id: 'biblio', nav: 'Bibliographie', full: true,
  html: String.raw`<div class="txt"><h2>Bibliographie</h2>
<p>Les ouvrages et articles sur lesquels s'appuie ce cours. Chaque chapitre se termine par ses propres références ; cette page les rassemble, avec un mot sur l'usage de chacune. Les liens DOI mènent à la version de l'éditeur (souvent accessible via une bibliothèque universitaire).</p>
<div id="bib-body"></div></div>`,
  init(root) {
    R = root;
    const chapterNames = window.__RMNV_CHAPTERS || {};
    const usedIn = k => Object.entries(BY_CHAPTER).filter(([, ks]) => ks.includes(k)).map(([id]) => id);
    const links = k => {
      const u = usedIn(k);
      return u.length ? `<span class="ru">chapitres : ${u.map(id => `<a href="#${id}">${chapterNames[id] || id}</a>`).join(', ')}</span>` : '';
    };
    const item = k => `<li>${cite(k, true)}<br>${links(k)}</li>`;
    const books = ['levitt', 'keeler', 'claridge', 'ebw'];
    const articles = Object.keys(REFS).filter(k => REFS[k].type === 'article').sort((a, b) => REFS[a].y - REFS[b].y);
    R.querySelector('#bib-body').innerHTML = `
<h3>Par où commencer ?</h3>
<table class="t"><tr><th>si tu veux…</th><th>lis</th></tr>
<tr><td>comprendre la physique (spins, rotations, relaxation)</td><td>Levitt, <i>Spin Dynamics</i></td></tr>
<tr><td>comprendre le fonctionnement des séquences (opérateurs produits, cohérences)</td><td>Keeler, <i>Understanding NMR Spectroscopy</i> (ou ses notes de cours gratuites)</td></tr>
<tr><td>régler et interpréter des expériences au laboratoire</td><td>Claridge, <i>High-Resolution NMR Techniques</i></td></tr>
<tr><td>approfondir la théorie de la RMN 2D</td><td>Ernst, Bodenhausen &amp; Wokaun</td></tr>
<tr><td>un manuel en français</td><td>Canet, Boubel &amp; Canet-Soulas, <i>La RMN</i></td></tr></table>
<h3>Manuels</h3><ol class="bib">${books.map(item).join('')}</ol>
<h3>En français</h3><ol class="bib">${item('canet')}</ol>
<h3>Cours et documents gratuits en ligne</h3><ol class="bib">${['keelerNotes', 'keelerCoh', 'goldenberg'].map(item).join('')}</ol>
<h3>Articles fondateurs (ordre chronologique)</h3><ol class="bib">${articles.filter(k => k !== 'goldenberg').map(item).join('')}</ol>
<h3>Citer cette application</h3>
<p class="note">RMN Visuelle — cours interactif de RMN (logiciel libre, licence GNU AGPL v3 ; <a href="https://github.com/BridgEnzo/NMRcourse" target="_blank" rel="noopener">code source</a>), ${new Date().getFullYear()}. Les simulations reposent sur les modèles décrits dans les références ci-dessus : équations de Bloch, matrice densité d'un système de deux spins ½ faiblement couplés, impulsions idéales.</p>`;
  },
  draw() {},
};
