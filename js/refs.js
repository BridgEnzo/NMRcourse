// =====================================================================
//  Références bibliographiques (vérifiées : auteurs, revue, volume, pages, DOI)
//  Les DOI non confirmés sont omis plutôt que devinés.
// =====================================================================
export const REFS = {
  // ---------------- manuels ----------------
  levitt: { type: 'livre', a: 'Levitt, M. H.', y: 2008, t: 'Spin Dynamics: Basics of Nuclear Magnetic Resonance', ed: '2ᵉ éd., John Wiley & Sons, Chichester', isbn: '978-0-470-51117-6', note: 'La référence pédagogique pour la physique des spins : vecteurs, matrice densité, relaxation, gradients.' },
  keeler: { type: 'livre', a: 'Keeler, J.', y: 2010, t: 'Understanding NMR Spectroscopy', ed: '2ᵉ éd., John Wiley & Sons, Chichester', isbn: '978-0-470-74608-0', note: 'Opérateurs produits, cohérences et séquences expliqués pas à pas ; traite INEPT et DEPT pour AX₂ et AX₃.' },
  ebw: { type: 'livre', a: 'Ernst, R. R., Bodenhausen, G. & Wokaun, A.', y: 1987, t: 'Principles of Nuclear Magnetic Resonance in One and Two Dimensions', ed: 'Clarendon Press, Oxford', note: 'L\'ouvrage théorique de référence sur la RMN impulsionnelle et la RMN 2D.' },
  claridge: { type: 'livre', a: 'Claridge, T. D. W.', y: 2016, t: 'High-Resolution NMR Techniques in Organic Chemistry', ed: '3ᵉ éd., Elsevier, Amsterdam', isbn: '978-0-08-099986-9', note: 'Le guide pratique : calibration, choix des paramètres, interprétation des expériences 1D et 2D.' },
  canet: { type: 'livre', a: 'Canet, D., Boubel, J.-C. & Canet-Soulas, E.', y: 2002, t: 'La RMN : concepts, méthodes et applications', ed: '2ᵉ éd., Dunod, Paris (coll. UniverSciences)', isbn: '2-10-005256-X', url: 'https://hal.univ-lorraine.fr/hal-02995311v1', urlLabel: 'version révisée gratuite (HAL, 2020, CC BY 4.0)', note: 'Manuel de référence en français ; une version remise en forme est librement disponible.' },
  // ---------------- ressources en ligne ----------------
  keelerNotes: { type: 'web', a: 'Keeler, J.', y: 2004, t: 'Understanding NMR Spectroscopy — notes de cours (Université de Cambridge)', url: 'https://www-keeler.ch.cam.ac.uk/lectures', urlLabel: 'www-keeler.ch.cam.ac.uk/lectures', note: 'Les chapitres du cours de Keeler en PDF, librement téléchargeables pour un usage personnel.' },
  keelerCoh: { type: 'web', a: 'Keeler, J.', y: 2011, t: 'Coherence order and coherence selection (EUROMAR 2011, diapositives)', url: 'https://www-keeler.ch.cam.ac.uk/lectures/EUROMAR_Keeler.pdf', urlLabel: 'PDF des diapositives', note: 'Ordres de cohérence, chemins et cyclage de phase en images.' },
  goldenberg: { type: 'article', a: 'Goldenberg, D. P.', y: 2010, t: 'The product operator formalism: a physical and graphical interpretation', j: 'Concepts in Magnetic Resonance Part A', v: '36A', p: '49–83', doi: '10.1002/cmr.a.20156', note: 'Relie les opérateurs produits aux diagrammes vectoriels α/β utilisés dans cette application (accès libre sur PMC).' },
  // ---------------- articles fondateurs ----------------
  purcell1946: { type: 'article', a: 'Purcell, E. M., Torrey, H. C. & Pound, R. V.', y: 1946, t: 'Resonance absorption by nuclear magnetic moments in a solid', j: 'Physical Review', v: '69', p: '37–38', doi: '10.1103/PhysRev.69.37', note: 'Première détection de la RMN dans la matière condensée (paraffine).' },
  bloch1946: { type: 'article', a: 'Bloch, F.', y: 1946, t: 'Nuclear induction', j: 'Physical Review', v: '70', p: '460–474', doi: '10.1103/PhysRev.70.460', note: 'Induction nucléaire et équations de Bloch, avec T₁ et T₂.' },
  hahn1950: { type: 'article', a: 'Hahn, E. L.', y: 1950, t: 'Spin echoes', j: 'Physical Review', v: '80', p: '580–594', doi: '10.1103/PhysRev.80.580', note: 'Découverte de l\'écho de spin.' },
  carr1954: { type: 'article', a: 'Carr, H. Y. & Purcell, E. M.', y: 1954, t: 'Effects of diffusion on free precession in nuclear magnetic resonance experiments', j: 'Physical Review', v: '94', p: '630–638', doi: '10.1103/PhysRev.94.630', note: 'Écho 90°–180° et train d\'échos (Carr–Purcell).' },
  solomon1955: { type: 'article', a: 'Solomon, I.', y: 1955, t: 'Relaxation processes in a system of two spins', j: 'Physical Review', v: '99', p: '559–565', doi: '10.1103/PhysRev.99.559', note: 'Relaxation croisée et effet Overhauser nucléaire (équations de Solomon).' },
  meiboom1958: { type: 'article', a: 'Meiboom, S. & Gill, D.', y: 1958, t: 'Modified spin-echo method for measuring nuclear relaxation times', j: 'Review of Scientific Instruments', v: '29', p: '688–691', doi: '10.1063/1.1716296', note: 'Décalage de phase de 90° : la séquence CPMG.' },
  ernst1966: { type: 'article', a: 'Ernst, R. R. & Anderson, W. A.', y: 1966, t: 'Application of Fourier transform spectroscopy to magnetic resonance', j: 'Review of Scientific Instruments', v: '37', p: '93', doi: '10.1063/1.1719961', note: 'Naissance de la RMN impulsionnelle par transformée de Fourier ; angle d\'Ernst.' },
  vold1968: { type: 'article', a: 'Vold, R. L., Waugh, J. S., Klein, M. P. & Phelps, D. E.', y: 1968, t: 'Measurement of spin relaxation in complex systems', j: 'Journal of Chemical Physics', v: '48', p: '3831–3832', doi: '10.1063/1.1669699', note: 'Inversion-récupération par transformée de Fourier, pour mesurer T₁.' },
  aue1976: { type: 'article', a: 'Aue, W. P., Bartholdi, E. & Ernst, R. R.', y: 1976, t: 'Two-dimensional spectroscopy. Application to nuclear magnetic resonance', j: 'Journal of Chemical Physics', v: '64', p: '2229–2246', doi: '10.1063/1.432450', note: 'Théorie de la RMN 2D, à partir de l\'idée de J. Jeener (1971).' },
  morris1979: { type: 'article', a: 'Morris, G. A. & Freeman, R.', y: 1979, t: 'Enhancement of nuclear magnetic resonance signals by polarization transfer', j: 'Journal of the American Chemical Society', v: '101', p: '760–762', doi: '10.1021/ja00497a058', note: 'La séquence INEPT.' },
  jeener1979: { type: 'article', a: 'Jeener, J., Meier, B. H., Bachmann, P. & Ernst, R. R.', y: 1979, t: 'Investigation of exchange processes by two-dimensional NMR spectroscopy', j: 'Journal of Chemical Physics', v: '71', p: '4546–4553', doi: '10.1063/1.438208', note: 'La séquence NOESY/EXSY.' },
  hoult1975: { type: 'article', a: 'Hoult, D. I. & Richards, R. E.', y: 1975, t: 'Critical factors in the design of sensitive high resolution nuclear magnetic resonance spectrometers', j: 'Proceedings of the Royal Society of London A', v: '344', p: '311–340', doi: '10.1098/rspa.1975.0104', note: 'Origine du cycle CYCLOPS.' },
  bodenhausen1977: { type: 'article', a: 'Bodenhausen, G., Freeman, R. & Turner, D. L.', y: 1977, t: 'Suppression of artifacts in two-dimensional J spectroscopy', j: 'Journal of Magnetic Resonance', v: '27', p: '511–514', doi: '10.1016/0022-2364(77)90016-6', note: 'Le cycle EXORCYCLE.' },
  stejskal1965: { type: 'article', a: 'Stejskal, E. O. & Tanner, J. E.', y: 1965, t: 'Spin diffusion measurements: spin echoes in the presence of a time-dependent field gradient', j: 'Journal of Chemical Physics', v: '42', p: '288–292', doi: '10.1063/1.1695690', note: 'Mesurer la diffusion avec des gradients pulsés.' },
  bodenhausen1980: { type: 'article', a: 'Bodenhausen, G. & Ruben, D. J.', y: 1980, t: 'Natural abundance nitrogen-15 NMR by enhanced heteronuclear spectroscopy', j: 'Chemical Physics Letters', v: '69', p: '185–189', doi: '10.1016/0009-2614(80)80041-8', note: 'Double transfert INEPT et détection inverse : la HSQC.' },
  doddrell1982: { type: 'article', a: 'Doddrell, D. M., Pegg, D. T. & Bendall, M. R.', y: 1982, t: 'Distortionless enhancement of NMR signals by polarization transfer', j: 'Journal of Magnetic Resonance', v: '48', p: '323–327', doi: '10.1016/0022-2364(82)90286-4', note: 'La séquence DEPT.' },
  states1982: { type: 'article', a: 'States, D. J., Haberkorn, R. A. & Ruben, D. J.', y: 1982, t: 'A two-dimensional nuclear Overhauser experiment with pure absorption phase in four quadrants', j: 'Journal of Magnetic Resonance', v: '48', p: '286', note: 'Méthode States : détection en quadrature dans la dimension indirecte.' },
  sorensen1983: { type: 'article', a: 'Sørensen, O. W., Eich, G. W., Levitt, M. H., Bodenhausen, G. & Ernst, R. R.', y: 1983, t: 'Product operator formalism for the description of NMR pulse experiments', j: 'Progress in Nuclear Magnetic Resonance Spectroscopy', v: '16', p: '163–192', doi: '10.1016/0079-6565(84)80005-9', note: 'L\'article qui introduit les opérateurs produits.' },
  bke1984: { type: 'article', a: 'Bodenhausen, G., Kogler, H. & Ernst, R. R.', y: 1984, t: 'Selection of coherence-transfer pathways in NMR pulse experiments', j: 'Journal of Magnetic Resonance', v: '58', p: '370–388', doi: '10.1016/0022-2364(84)90142-2', note: 'Chemins de cohérence et conception des cycles de phase.' },
  hurd1990: { type: 'article', a: 'Hurd, R. E.', y: 1990, t: 'Gradient-enhanced spectroscopy', j: 'Journal of Magnetic Resonance', v: '87', p: '422–428', note: 'Sélection des chemins de cohérence par gradients de champ.' },
  iupac2001: { type: 'article', a: 'Harris, R. K., Becker, E. D., Cabral de Menezes, S. M., Goodfellow, R. & Granger, P.', y: 2001, t: 'NMR nomenclature. Nuclear spin properties and conventions for chemical shifts (IUPAC Recommendations 2001)', j: 'Pure and Applied Chemistry', v: '73', p: '1795–1818', doi: '10.1351/pac200173111795', note: 'Définition de δ, référence TMS, rapports gyromagnétiques des noyaux.' },
};

// références par chapitre
export const BY_CHAPTER = {
  'd-aimant': ['purcell1946', 'bloch1946', 'levitt'],
  'd-resonance': ['bloch1946', 'levitt', 'keeler'],
  'd-signal': ['bloch1946', 'ernst1966', 'levitt'],
  'd-echo': ['hahn1950', 'levitt'],
  'd-fourier': ['ernst1966', 'keeler'],
  'd-molecule': ['iupac2001', 'claridge'],
  'd-voisins': ['keeler', 'claridge'],
  'd-spectrometre': ['levitt', 'claridge'],
  'd-gradient': ['canet', 'levitt'],
  'd-irm': ['canet', 'levitt'],
  'd-enquete': ['claridge'],
  'a-machine': ['claridge', 'levitt'],
  'a-shims': ['claridge'],
  zeeman: ['purcell1946', 'bloch1946', 'iupac2001', 'levitt', 'canet'],
  impulsion: ['bloch1946', 'levitt', 'keeler', 'claridge'],
  fid: ['ernst1966', 'levitt', 'keeler'],
  fourier: ['ernst1966', 'ebw', 'keeler'],
  ppm: ['iupac2001', 'keeler', 'claridge'],
  relaxation: ['bloch1946', 'vold1968', 'ernst1966', 'levitt'],
  echo: ['hahn1950', 'carr1954', 'meiboom1958', 'levitt'],
  couplage: ['keeler', 'levitt', 'claridge'],
  matrice: ['levitt', 'ebw', 'canet'],
  operateurs: ['sorensen1983', 'goldenberg', 'keeler'],
  coherences: ['bke1984', 'keelerCoh', 'keeler'],
  cyclage: ['hoult1975', 'bodenhausen1977', 'bke1984', 'keelerCoh', 'claridge'],
  gradients: ['stejskal1965', 'hurd1990', 'keelerCoh', 'claridge'],
  inept: ['morris1979', 'keeler', 'claridge'],
  dept: ['doddrell1982', 'keeler', 'claridge'],
  rmn2d: ['aue1976', 'jeener1979', 'solomon1955', 'states1982', 'bodenhausen1980', 'ebw'],
  sequence: ['hahn1950', 'carr1954', 'meiboom1958', 'vold1968', 'claridge'],
  sequence2: ['morris1979', 'bodenhausen1980', 'sorensen1983', 'keeler'],
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function cite(key, withNote = false) {
  const r = REFS[key]; if (!r) return '';
  let h = `<span class="ra">${esc(r.a)}</span> (${r.y}). `;
  if (r.type === 'livre') h += `<i>${esc(r.t)}</i>. ${esc(r.ed)}.${r.isbn ? ` ISBN ${r.isbn}.` : ''}`;
  else if (r.type === 'web') h += `${esc(r.t)}.`;
  else h += `${esc(r.t)}. <i>${esc(r.j)}</i>, ${r.v}, ${r.p}.`;
  const links = [];
  if (r.doi) links.push(`<a href="https://doi.org/${r.doi}" target="_blank" rel="noopener">doi:${r.doi}</a>`);
  if (r.url) links.push(`<a href="${r.url}" target="_blank" rel="noopener">${esc(r.urlLabel || 'lien')}</a>`);
  if (links.length) h += ' ' + links.join(' · ');
  if (withNote && r.note) h += `<br><span class="rn">${esc(r.note)}</span>`;
  return h;
}
const TAG = { livre: 'manuel', web: 'en ligne', article: 'article' };
export function chapterRefs(id) {
  const keys = BY_CHAPTER[id]; if (!keys) return '';
  return `<section class="refs" aria-label="Références"><h3>Références</h3><ol>${keys.map(k => `<li><span class="rt rt-${REFS[k].type}">${TAG[REFS[k].type]}</span> ${cite(k, true)}</li>`).join('')}</ol><p class="note"><a href="#biblio">Bibliographie complète →</a></p></section>`;
}
