// =====================================================================
//  Bibliothèque de séquences (inspirées des programmes Bruker standards)
// =====================================================================

const pI = (angle, phase = 0) => ({ type: 'pulse', I: { angle, phase }, S: null });
const pS = (angle, phase = 0) => ({ type: 'pulse', I: null, S: { angle, phase } });
const pIS = (a, ph, b, phS) => ({ type: 'pulse', I: { angle: a, phase: ph }, S: { angle: b, phase: phS } });
const dl = (ms, label = '') => ({ type: 'delay', ms: String(ms), label });
const acq = (obs = 'I', dec = false, phase = 0) => ({ type: 'acq', obs, dec, phase });
const gr = (area, label = '') => ({ type: 'grad', area, label });
const t1 = (frac = 1, label = 'd0') => ({ type: 't1', frac, label });

export const PRESETS = [
  {
    id: 'zg', category: '1D de base', name: 'Impulsion-acquisition 90°', bruker: 'zg',
    params: { mode: 'single', nuI: 40, inhom: 2, T1I: 2, T2I: 0.5 },
    events: [dl(2000, 'd1'), pI(90, 0), acq()],
    about: `<p><b>Le point de départ de toute la RMN.</b> À l'équilibre, l'aimantation nette M₀ est alignée sur B₀ (axe z). Une impulsion de 90° autour de x la bascule sur −y ; elle précesse ensuite à la fréquence d'offset ν et décroît (T2*) : c'est le FID, dont la transformée de Fourier donne le spectre.</p>
<p><b>Bruker :</b> <code>p1</code> = 90° (à la puissance <code>pl1</code>), <code>d1</code> = délai de relaxation, <code>ns</code>/<code>ds</code> = scans / scans fictifs, <code>aq</code> = temps d'acquisition.</p>
<p><b>À essayer :</b> change l'angle (180° → signal nul, 360° → nul aussi : c'est ainsi qu'on calibre p1), mets une erreur B1 de 10 %, ou ajoute des DS avec un d1 court pour voir la saturation.</p>`,
  },
  {
    id: 'zg30', category: '1D de base', name: 'Impulsion 30° (angle d\'Ernst)', bruker: 'zg30',
    params: { mode: 'single', nuI: 40, inhom: 2, T1I: 2, T2I: 0.5, ds: 4 },
    events: [dl(1000, 'd1'), pI(30, 0), acq()],
    about: `<p>Avec un angle θ &lt; 90°, on ne consomme qu'une partie de l'aimantation longitudinale : cos θ reste en z, sin θ part dans le plan transverse. Quand on répète rapidement (d1 + aq &lt; 5·T1), l'état stationnaire est meilleur qu'avec 90°. L'angle optimal (angle d'Ernst) vérifie cos θ<sub>E</sub> = exp(−T<sub>R</sub>/T1).</p>
<p><b>Bruker :</b> <code>zg30</code> utilise <code>p1*0.33</code>. Ici <b>DS = 4</b> : la simulation enchaîne 4 scans préalables pour atteindre l'état stationnaire.</p>
<p><b>À essayer :</b> lance « Optimiser les délais » et compare avec une 90° (signal stationnaire plus faible avec le même d1).</p>`,
  },
  {
    id: 'hahn', category: 'Échos & relaxation', name: 'Écho de spin de Hahn', bruker: '(écho 90–τ–180–τ)',
    params: { mode: 'single', nuI: 30, inhom: 25, T1I: 2, T2I: 0.3 },
    events: [pI(90, 0), dl(40, 'd2'), pI(180, 90), dl(40, 'd2'), acq()],
    about: `<p>L'inhomogénéité de B₀ fait précesser chaque région de l'échantillon (isochromat) à une vitesse légèrement différente : les vecteurs s'ouvrent en éventail (déphasage T2*). L'impulsion de 180° retourne l'éventail ; les isochromats rapides « rattrapent » les lents et tout se refocalise à 2τ : c'est l'<b>écho</b>.</p>
<p>La perte d'amplitude qui reste est la vraie relaxation T2 (irréversible), alors que le déphasage par inhomogénéité est réversible.</p>
<p><b>À observer :</b> active « isochromats » sur la sphère. Puis rends les deux délais inégaux : l'écho n'est plus au début de l'acquisition.</p>`,
  },
  {
    id: 't1ir', category: 'Échos & relaxation', name: 'Inversion-récupération (mesure de T1)', bruker: 't1ir',
    params: { mode: 'single', nuI: 30, inhom: 2, T1I: 1.0, T2I: 0.4 },
    events: [dl(5000, 'd1'), pI(180, 0), dl(300, 'vd'), pI(90, 0), acq()],
    about: `<p>On inverse M₀ (180°), on laisse relaxer pendant <code>vd</code>, puis on lit Mz par une 90°. Mz(t) = M₀(1 − 2 e<sup>−t/T1</sup>) : le signal est négatif aux temps courts, s'annule à t = T1·ln 2, puis tend vers +M₀.</p>
<p><b>Bruker :</b> <code>t1ir</code> utilise une liste de délais variables <code>vdlist</code> (expérience pseudo-2D).</p>
<p><b>À essayer :</b> « Optimiser les délais » trace la courbe de récupération en fonction de <code>vd</code> (composante signée) — c'est exactement ce qu'on ajuste pour extraire T1.</p>`,
  },
  {
    id: 'cpmg', category: 'Échos & relaxation', name: 'CPMG (train d\'échos, T2)', bruker: 'cpmg',
    params: { mode: 'single', nuI: 30, inhom: 25, T1I: 2, T2I: 0.3, b1err: 8 },
    events: [pI(90, 0), dl(10, 'd20'), pI(180, 90), dl(10, 'd20'), dl(10, 'd20'), pI(180, 90), dl(10, 'd20'),
      dl(10, 'd20'), pI(180, 90), dl(10, 'd20'), dl(10, 'd20'), pI(180, 90), dl(10, 'd20'), acq()],
    about: `<p>Carr–Purcell–Meiboom–Gill : une 90°ₓ suivie de 180° de phase <b>y</b>, colinéaires à l'aimantation. Grâce à ce choix de phase (Meiboom–Gill), les erreurs d'angle des 180° se compensent d'un écho sur l'autre au lieu de s'accumuler.</p>
<p>Ici l'erreur de calibration B1 est réglée à <b>8 %</b>. Compare avec le préréglage « CP (180°ₓ) » : même erreur, mais la phase x fait diverger l'aimantation.</p>
<p><b>Bruker :</b> <code>cpmg</code>, boucle <code>l4</code> sur le bloc <code>d20 – p2 – d20</code>.</p>`,
  },
  {
    id: 'cp', category: 'Échos & relaxation', name: 'CP (180°ₓ) avec erreur d\'impulsion', bruker: '(Carr–Purcell)',
    params: { mode: 'single', nuI: 30, inhom: 25, T1I: 2, T2I: 0.3, b1err: 8 },
    events: [pI(90, 0), dl(10, 'd20'), pI(180, 0), dl(10, 'd20'), dl(10, 'd20'), pI(180, 0), dl(10, 'd20'),
      dl(10, 'd20'), pI(180, 0), dl(10, 'd20'), dl(10, 'd20'), pI(180, 0), dl(10, 'd20'), acq()],
    about: `<p>Version Carr–Purcell originale : les 180° sont appliquées autour de <b>x</b>, perpendiculairement à l'aimantation (−y). Avec une impulsion imparfaite (ici 8 % trop courte), l'aimantation sort progressivement du plan transverse : l'erreur s'accumule.</p>
<p>C'est l'exemple typique d'une séquence <i>non optimisée</i> : elle « fonctionne » avec des impulsions parfaites, mais pas en pratique. Comparer au préréglage CPMG.</p>`,
  },
  {
    id: 'gecho', category: 'Gradients & cohérences', name: 'Gradients autour d\'une 180°', bruker: '(écho de gradient)',
    params: { mode: 'single', nuI: 30, inhom: 2, T1I: 2, T2I: 0.5 },
    events: [pI(90, 0), gr(1, 'gp1'), pI(180, 0), gr(1, 'gp1'), acq()],
    about: `<p>Un gradient « enroule » l'aimantation transverse en hélice le long de l'échantillon : la moyenne s'annule (défocalisation). La 180° change l'ordre de cohérence p = −1 → +1 ; le second gradient, de même signe, déroule alors l'hélice : l'aimantation est refocalisée. Condition générale : Σ pᵢ·γᵢ·Gᵢ = 0.</p>
<p><b>À essayer :</b> supprime la 180° (signal détruit), ou mets le second gradient à −1, ou à 0,5.</p>`,
  },
  {
    id: 'inept', category: 'Hétéronucléaire', name: 'INEPT (transfert ¹H → ¹³C)', bruker: 'ineptnd',
    params: { mode: 'hetero', nucS: '13C', nuI: 40, nuS: -30, J: 140, inhom: 2, T1I: 2, T2I: 0.5, T1S: 3, T2S: 0.8 },
    events: [pI(90, 0), dl('1/(4J)', 'd4'), pIS(180, 0, 180, 0), dl('1/(4J)', 'd4'), pIS(90, 90, 90, 0), acq('S', false)],
    about: `<p><b>Transfert de polarisation par le couplage J.</b> 90°ₓ(¹H) → −I<sub>y</sub> ; pendant 2τ = 1/(2J) (écho : déplacements chimiques refocalisés, J actif), −I<sub>y</sub> devient l'aimantation antiphase 2I<sub>x</sub>S<sub>z</sub>. Les 90° simultanées la transforment en 2I<sub>z</sub>S<sub>y</sub> : aimantation <b>antiphase du ¹³C</b>, d'amplitude proportionnelle à γ<sub>H</sub> au lieu de γ<sub>C</sub> → gain ≈ 4.</p>
<p><b>Bruker :</b> <code>d4</code> = 1/(4J) (avec <code>cnst2</code> = J). Sans découplage, le doublet ¹³C est antiphase (une raie +, une raie −).</p>
<p><b>À essayer :</b> change J sans changer d4 (non optimisé), ou active le découplage à l'acquisition : l'antiphase s'annule → il faut l'INEPT refocalisé.</p>`,
  },
  {
    id: 'ineptrd', category: 'Hétéronucléaire', name: 'INEPT refocalisé + découplage', bruker: 'ineptrd',
    params: { mode: 'hetero', nucS: '13C', nuI: 40, nuS: -30, J: 140, inhom: 2, T1I: 2, T2I: 0.5, T1S: 3, T2S: 0.8 },
    events: [pI(90, 0), dl('1/(4J)', 'd4'), pIS(180, 0, 180, 0), dl('1/(4J)', 'd4'), pIS(90, 90, 90, 0),
      dl('1/(4J)', 'd3'), pIS(180, 0, 180, 0), dl('1/(4J)', 'd3'), acq('S', true)],
    about: `<p>On ajoute un second écho de durée 2Δ : le couplage refait évoluer 2I<sub>z</sub>S<sub>y</sub> vers l'aimantation <b>en phase</b> −S<sub>x</sub>, qui survit au découplage ¹H pendant l'acquisition → un singulet intense.</p>
<p>Pour un CH, Δ = 1/(4J) est optimal ; pour CH₂/CH₃ le délai optimal est plus court (non simulé ici : le modèle ne contient que deux spins).</p>`,
  },
  {
    id: 'hsqc', category: 'Hétéronucléaire', name: 'HSQC (corrélation ¹H–¹³C)', bruker: 'hsqcph (simplifiée)',
    params: { mode: 'hetero', nucS: '13C', nuI: 40, nuS: -30, J: 140, inhom: 1, T1I: 2, T2I: 0.5, T1S: 3, T2S: 0.8, t1anim: 6 },
    events: [pI(90, 0), dl('1/(4J)', 'd4'), pIS(180, 0, 180, 0), dl('1/(4J)', 'd4'), pIS(90, 90, 90, 0),
      t1(0.5), pI(180, 0), t1(0.5),
      pIS(90, 0, 90, 0), dl('1/(4J)', 'd4'), pIS(180, 0, 180, 0), dl('1/(4J)', 'd4'), acq('I', true)],
    about: `<p>INEPT aller (¹H → ¹³C), évolution du ¹³C pendant t1 (la 180° ¹H au milieu découple J), INEPT retour (¹³C → ¹H) et détection du ¹H sensible avec découplage ¹³C. Chaque pic 2D relie un proton au carbone qui le porte.</p>
<p><b>Bruker :</b> <code>hsqcph</code>/<code>hsqcetgp</code> contiennent en plus des gradients, des impulsions adiabatiques et un cyclage de phase ; ici seul le squelette est gardé. Clique « Spectre 2D ».</p>`,
  },
  {
    id: 'cosy', category: 'Homonucléaire 2D', name: 'COSY', bruker: 'cosyqf',
    params: { mode: 'homo', nuI: 120, nuS: -80, J: 8, inhom: 1, T1I: 2, T2I: 0.6, T1S: 2, T2S: 0.6, t1anim: 20 },
    events: [pI(90, 0), t1(1), pI(90, 0), acq()],
    about: `<p>Deux impulsions de 90° séparées par t1. Pendant t1, l'aimantation de Hₐ évolue à sa fréquence et sous J (I<sub>y</sub> → 2I<sub>x</sub>S<sub>z</sub>). La seconde 90° transfère l'antiphase 2I<sub>x</sub>S<sub>z</sub> vers 2I<sub>z</sub>S<sub>x</sub>... : de l'aimantation de Hₓ <i>marquée</i> par la fréquence de Hₐ → pics croisés.</p>
<p><b>Bruker :</b> <code>cosyqf</code> (mode magnitude), <code>d0</code> incrémenté par <code>in0</code>. Le spectre 2D affiché ici est en module.</p>`,
  },
  {
    id: 'gcosy', category: 'Homonucléaire 2D', name: 'COSY à gradients', bruker: 'cosygpqf',
    params: { mode: 'homo', nuI: 120, nuS: -80, J: 8, inhom: 1, T1I: 2, T2I: 0.6, T1S: 2, T2S: 0.6, t1anim: 20 },
    events: [pI(90, 0), t1(1), gr(1, 'gp1'), pI(90, 0), gr(1, 'gp1'), acq()],
    about: `<p>Les deux gradients égaux sélectionnent le chemin de cohérence p = +1 → −1 (Σ p·G = 0) en un seul scan, au lieu d'un cyclage de phase. On perd un facteur 2 (l'autre chemin est rejeté), mais les artefacts disparaissent.</p>
<p><b>À essayer :</b> mets le second gradient à −1 : tu sélectionnes p = −1 → −1… regarde le signal.</p>`,
  },
  {
    id: 'noesy', category: 'Homonucléaire 2D', name: 'NOESY (échange par NOE)', bruker: 'noesyph',
    params: { mode: 'homo', nuI: 120, nuS: -80, J: 0, inhom: 1, T1I: 1, T2I: 0.5, T1S: 1, T2S: 0.5, sigma: 0.5, t1anim: 10 },
    events: [pI(90, 0), t1(1), pI(90, 0), dl(400, 'd8'), gr(0.8, 'gp1'), pI(90, 0), acq()],
    about: `<p>La 2e impulsion stocke l'aimantation modulée par t1 le long de z. Pendant le temps de mélange <code>d8</code>, la relaxation croisée σ (effet Overhauser nucléaire, NOE) échange de l'aimantation z entre spins proches dans l'espace (&lt; 5 Å). La 3e impulsion lit le résultat : pics croisés = proximité spatiale.</p>
<p>Le gradient pendant le mélange élimine les cohérences transverses restantes. Mets σ = 0 : plus de pics croisés.</p>`,
  },
  {
    id: 'blank', category: 'Mes séquences', name: 'Nouvelle séquence (vide)', bruker: 'maseq',
    params: { mode: 'hetero', nucS: '13C', nuI: 40, nuS: -30, J: 140 },
    events: [pI(90, 0), acq('I', false)],
    about: `<p>Construis ta séquence avec les boutons « + ». L'explication, les opérateurs produits, le spectre et les diagnostics se mettent à jour à chaque modification — même (surtout !) si la séquence n'est pas optimisée.</p>`,
  },
];
