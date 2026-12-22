// Déplacements (ppm) et couplages (Hz) usuels, arrondis, dans CDCl₃ (paracétamol : DMSO-d₆).
// OH et NH : valeurs variables selon la concentration, sans couplage visible (échange).
// groupes : H = indices des hydrogènes dans GEO ; systemes : noyaux couplés entre eux, simulés ensemble.
import { GEO } from './geometrie.js';
const J = t => (a, b) => t[a[0] + '-' + b[0]] ?? t[b[0] + '-' + a[0]] ?? 0;
const M = (id, nom, formule, brute, groupes, systemes, mot) => ({ id, nom, formule, brute, groupes, systemes, mot, ...GEO[id] });
const seul = g => ({ g: [g] });
export const MOL = Object.fromEntries([
  M('ethanol', 'Éthanol', 'CH₃–CH₂–OH', 'C₂H₆O', [{ n: 'CH₃', d: 1.25, H: [3, 4, 5] }, { n: 'CH₂', d: 3.72, H: [6, 7] }, { n: 'OH', d: 2.6, H: [8] }],
    [{ g: [0, 1], J: J({ '0-1': 7 }) }, seul(2)], 'Le CH₃ voit 2 voisins : triplet. Le CH₂ en voit 3 : quadruplet.'),
  M('acetate', 'Acétate d’éthyle', 'CH₃–CO–O–CH₂–CH₃', 'C₄H₈O₂', [{ n: 'CH₃–CO', d: 2.05, H: [6, 7, 8] }, { n: 'OCH₂', d: 4.12, H: [9, 10] }, { n: 'CH₃', d: 1.26, H: [11, 12, 13] }],
    [seul(0), { g: [1, 2], J: J({ '1-2': 7.1 }) }], 'Le CH₃–CO n’a pas de voisin : une seule raie. L’oxygène tire le OCH₂ vers 4,1 ppm.'),
  M('propan2ol', 'Propan-2-ol', 'CH₃–CH(OH)–CH₃', 'C₃H₈O', [{ n: '2 CH₃', d: 1.22, H: [4, 5, 6, 8, 9, 10] }, { n: 'CH', d: 4.04, H: [7] }, { n: 'OH', d: 2.16, H: [11] }],
    [{ g: [0, 1], J: J({ '0-1': 6.1 }) }, seul(2)], 'Le CH a 6 voisins identiques : 7 raies, dans les rapports 1:6:15:20:15:6:1.'),
  M('vinyle', 'Acétate de vinyle', 'CH₃–CO–O–CH=CH₂', 'C₄H₆O₂', [{ n: 'CH₃', d: 2.13, H: [6, 7, 8] }, { n: 'OCH=', d: 7.27, H: [9] }, { n: '=CH a', d: 4.88, H: [0] }, { n: '=CH b', d: 4.57, H: [0] }],
    [seul(0), { g: [1, 2, 3], J: J({ '1-2': 14.1, '1-3': 6.3, '2-3': 1.6 }) }], 'Trois H tous différents, trois couplages différents : trois doublets de doublets.'),
  M('paracetamol', 'Paracétamol', 'CH₃–CO–NH–C₆H₄–OH', 'C₈H₉NO₂', [{ n: 'CH₃', d: 1.98, H: [11, 12, 13] }, { n: 'NH', d: 9.65, H: [14] }, { n: 'H côté N', d: 7.34, H: [15, 19] }, { n: 'H côté OH', d: 6.68, H: [16, 18] }, { n: 'OH', d: 9.14, H: [17] }],
    [seul(0), seul(1), seul(4), { g: [2, 3], J: (a, b) => a[0] === b[0] ? 2.6 : a[1] !== b[1] ? 0.3 : 8.8 }], 'Le cycle donne deux « doublets » presque symétriques, signature d’un cycle substitué aux deux bouts.'),
  M('cafeine', 'Caféine', 'C₈H₁₀N₄O₂', 'C₈H₁₀N₄O₂', [{ n: 'CH₃ (N7)', d: 3.99, H: [14, 15, 16] }, { n: 'CH', d: 7.51, H: [17] }, { n: 'CH₃ (N1)', d: 3.4, H: [18, 19, 20] }, { n: 'CH₃ (N3)', d: 3.58, H: [21, 22, 23] }],
    [seul(0), seul(1), seul(2), seul(3)], 'Aucun H n’a de voisin proche : quatre raies simples, dans les rapports 3:1:3:3.'),
  M('dme', 'Méthoxyméthane', 'CH₃–O–CH₃', 'C₂H₆O', [{ n: '2 CH₃', d: 3.24, H: [3, 4, 5, 6, 7, 8] }], [seul(0)], 'Les 6 H sont équivalents : une seule raie.'),
  M('acetone', 'Acétone', 'CH₃–CO–CH₃', 'C₃H₆O', [{ n: '2 CH₃', d: 2.17, H: [4, 5, 6, 7, 8, 9] }], [seul(0)], 'Les 6 H sont équivalents et sans voisins : une seule raie.'),
  M('propanal', 'Propanal', 'CH₃–CH₂–CHO', 'C₃H₆O', [{ n: 'CH₃', d: 1.11, H: [4, 5, 6] }, { n: 'CH₂', d: 2.46, H: [7, 8] }, { n: 'CHO', d: 9.79, H: [9] }],
    [{ g: [0, 1, 2], J: J({ '0-1': 7.3, '1-2': 1.4 }) }], 'Près de 9,8 ppm, tout à gauche : c’est la signature d’un aldéhyde, CHO.'),
  M('mpropanoate', 'Propanoate de méthyle', 'CH₃–CH₂–CO–O–CH₃', 'C₄H₈O₂', [{ n: 'CH₃', d: 1.15, H: [6, 7, 8] }, { n: 'CH₂–CO', d: 2.32, H: [9, 10] }, { n: 'OCH₃', d: 3.67, H: [11, 12, 13] }],
    [{ g: [0, 1], J: J({ '0-1': 7.6 }) }, seul(2)], 'Près de l’oxygène, à 3,7 ppm, il y a 3 H sans voisins : un OCH₃, et non un OCH₂.'),
  M('propan1ol', 'Propan-1-ol', 'CH₃–CH₂–CH₂–OH', 'C₃H₈O', [{ n: 'CH₃', d: 0.94, H: [4, 5, 6] }, { n: 'CH₂', d: 1.6, H: [7, 8] }, { n: 'OCH₂', d: 3.61, H: [9, 10] }, { n: 'OH', d: 2.2, H: [11] }],
    [{ g: [0, 1, 2], J: J({ '0-1': 7.4, '1-2': 6.7 }) }, seul(3)], 'Quatre groupes différents, donc quatre signaux : 3, 2, 2 et 1 H.'),
].map(m => [m.id, m]));
// acétate de vinyle : le H « a » est à l'opposé de OCH= (J = 14 Hz), le « b » du même côté (J = 6 Hz)
{
  const m = MOL.vinyle, p = i => m.at[i].slice(1), d = (a, b) => Math.hypot(...p(a).map((v, k) => v - p(b)[k]));
  const [l, c] = d(9, 10) > d(9, 11) ? [10, 11] : [11, 10]; m.groupes[2].H = [l]; m.groupes[3].H = [c];
}
export const LABO = ['ethanol', 'acetate', 'propan2ol', 'vinyle', 'paracetamol', 'cafeine'];
export const ENQUETE = [
  { juste: 'ethanol', autre: 'dme' }, { juste: 'propanal', autre: 'acetone' }, { juste: 'mpropanoate', autre: 'acetate' }, { juste: 'propan2ol', autre: 'propan1ol' }, { juste: 'acetate', autre: 'mpropanoate' },
];
