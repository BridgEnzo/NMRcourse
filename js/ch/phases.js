// =====================================================================
//  Physique du cyclage de phase et des gradients (sans affichage, testée)
// =====================================================================
/** Phases en quarts de tour (0 = x, 1 = y, 2 = −x, 3 = −y), notation Bruker.
 *  comps : contributions au signal ; dp = saut d'ordre de cohérence à chaque impulsion cyclée. */
export const EXP = {
  cyclops: { n: 'CYCLOPS', titre: 'une impulsion 90°', pulses: ['90°'], ph: [[0, 1, 2, 3]], rec: [0, 1, 2, 3],
    comps: [{ n: 'signal', a: 1, dp: [-1], x: 2.2 }, { n: 'image miroir', a: 0.4, dp: [1], x: -2.2 }, { n: 'raie centrale', a: 0.5, dp: [0], x: 0 }],
    mot: 'L’image miroir vient d’un déséquilibre entre les deux voies du récepteur ; la raie centrale, d’une tension continue. Aucune des deux ne suit la phase de l’impulsion comme le vrai signal.' },
  exorcycle: { n: 'EXORCYCLE', titre: 'écho de spin 90° – 180°', pulses: ['90°', '180°'], ph: [[0, 0, 0, 0], [0, 1, 2, 3]], rec: [0, 2, 0, 2],
    comps: [{ n: 'écho', a: 1, dp: [1, -2], x: 2.2 }, { n: 'non retourné', a: 0.4, dp: [-1, 0], x: 0 }, { n: 'FID du 180°', a: 0.4, dp: [0, -1], x: -2.2 }],
    mot: 'Un 180° mal réglé laisse une partie de l’aimantation non retournée, et en crée de la nouvelle. Seul l’écho change d’ordre de 2 unités.' },
  cosy: { n: 'COSY', titre: 'pics axiaux', pulses: ['90° (1)', '90° (2)'], ph: [[0, 2], [0, 0]], rec: [0, 2],
    comps: [{ n: 'pic voulu', a: 1, dp: [1, -2], x: 2.2 }, { n: 'pic axial', a: 0.6, dp: [0, -1], x: -2.2 }],
    mot: 'L’aimantation qui a relaxé pendant t₁ ne sait rien de ν₁ : elle donne une ligne de pics à F₁ = 0. Deux scans suffisent pour l’enlever.' },
  dqf: { n: 'COSY-DQF', titre: 'filtre double quanta', pulses: ['90° (1)', '90° (2)', '90° (3)'], ph: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 1, 2, 3]], rec: [0, 3, 2, 1],
    comps: [{ n: 'p = +2', a: 0.5, dp: [1, 1, -3], x: 2.2 }, { n: 'p = −2', a: 0.5, dp: [1, -3, 1], x: 2.2 }, { n: 'p = ±1', a: 0.8, dp: [1, 0, -2], x: -2.2 }, { n: 'p = 0', a: 0.5, dp: [1, -1, -1], x: 0 }],
    mot: 'Les deux chemins passant par ±2 diffèrent de 4 : un cycle de 4 pas les garde ensemble et rejette tous les autres. Les singulets, comme celui du solvant, disparaissent.' },
  inept: { n: 'INEPT', titre: 'signal propre du ¹³C', pulses: ['90° ¹H final'], ph: [[1, 3]], rec: [0, 2],
    comps: [{ n: 'transféré', a: 1, dp: [1], x: 2.2 }, { n: 'propre ¹³C', a: 0.35, dp: [0], x: -2.2 }],
    mot: 'Inverser la dernière impulsion ¹H change le signe du signal transféré, mais pas celui du ¹³C d’origine. En soustrayant, il ne reste que le transfert.' },
};
/** phase (quarts de tour, réel) de la contribution k au scan j, après le récepteur, relative au premier scan */
export const phaseScan = (e, ph, rec, k, j) => { const c = e.comps[k]; let q = -(rec[j] - rec[0]); c.dp.forEach((d, i) => { q -= d * (ph[i][j] - ph[i][0]); }); return ((q % 4) + 4) % 4; };
/** somme complexe des n premiers scans divisée par n (1 = tout gardé). alea(j) : variation d'amplitude du scan j */
export function somme(e, ph, rec, k, n, alea = () => 0) { let x = 0, y = 0; for (let j = 0; j < n; j++) { const a = phaseScan(e, ph, rec, k, j) * Math.PI / 2, f = 1 + alea(j); x += f * Math.cos(a); y += f * Math.sin(a); } return n ? [x / n, y / n] : [0, 0]; }

// --- gradients ---
export const GAM = 42.577e6;           // γ/2π du ¹H, Hz/T
export const RC = 0.25145;             // γ(¹³C)/γ(¹H)
/** nombre de tours d'hélice sur la longueur L (m) pour un gradient G (T/m) pendant d (s) */
export const tours = (G, d, L = 0.02) => GAM * G * d * L;
/** signal restant après k tours d'hélice répartis sur tout l'échantillon */
export const sinc = k => Math.abs(k) < 1e-9 ? 1 : Math.abs(Math.sin(Math.PI * k) / (Math.PI * k));
/** Stejskal–Tanner : D en m²/s, G en T/m, d et D2 (Δ) en s */
export const diffusion = (D, G, d, D2) => Math.exp(-((2 * Math.PI * GAM * G * d) ** 2) * (D2 - d / 3) * D);
