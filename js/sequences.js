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
    params: { mode: 'single', nuI: 8, inhom: 1, T1I: 2, T2I: 0.15 },
    events: [dl(2000, 'd1'), pI(90, 0), acq()],
    about: `<p><b>Le point de départ de toute la RMN.</b> À l'équilibre, l'aimantation nette M₀ est alignée sur B₀ (axe z). Une impulsion de 90° autour de x la bascule sur −y ; elle précesse ensuite à la fréquence d'offset ν et décroît (T2*) : c'est le FID, dont la transformée de Fourier donne le spectre.</p>
<p><b>Bruker :</b> <code>p1</code> = 90° (à la puissance <code>pl1</code>), <code>d1</code> = délai de relaxation, <code>ns</code>/<code>ds</code> = scans / scans fictifs, <code>aq</code> = temps d'acquisition.</p>
<p><b>À essayer :</b> change l'angle (180° → signal nul, 360° → nul aussi : c'est ainsi qu'on calibre p1), mets une erreur B1 de 10 %, ou ajoute des DS avec un d1 court pour voir la saturation.</p>`,
  },
  {
    id: 'zg30', category: '1D de base', name: 'Impulsion 30° (angle d\'Ernst)', bruker: 'zg30',
    params: { mode: 'single', nuI: 8, inhom: 1, T1I: 2, T2I: 0.15, ds: 4 },
    events: [dl(1000, 'd1'), pI(30, 0), acq()],
    about: `<p>Avec un angle θ &lt; 90°, on ne consomme qu'une partie de l'aimantation longitudinale : cos θ reste en z, sin θ part dans le plan transverse. Quand on répète rapidement (d1 + aq &lt; 5·T1), l'état stationnaire est meilleur qu'avec 90°. L'angle optimal (angle d'Ernst) vérifie cos θ<sub>E</sub> = exp(−T<sub>R</sub>/T1).</p>
<p><b>Bruker :</b> <code>zg30</code> utilise <code>p1*0.33</code>. Ici <b>DS = 4</b> : la simulation enchaîne 4 scans préalables pour atteindre l'état stationnaire.</p>
<p><b>À essayer :</b> lance « Optimiser les délais » et compare avec une 90° (signal stationnaire plus faible avec le même d1).</p>`,
  },
  {
    id: 'hahn', category: 'Échos & relaxation', name: 'Écho de spin de Hahn', bruker: '(écho 90–τ–180–τ)',
    params: { mode: 'single', nuI: 0, inhom: 20, T1I: 2, T2I: 0.3 },
    events: [pI(90, 0), dl(40, 'd2'), pI(180, 90), dl(40, 'd2'), acq()],
    about: `<p>L'inhomogénéité de B₀ fait précesser chaque région de l'échantillon (isochromat) à une vitesse légèrement différente : les vecteurs s'ouvrent en éventail (déphasage T2*). L'impulsion de 180° retourne l'éventail ; les isochromats rapides « rattrapent » les lents et tout se refocalise à 2τ : c'est l'<b>écho</b>.</p>
<p>La perte d'amplitude qui reste est la vraie relaxation T2 (irréversible), alors que le déphasage par inhomogénéité est réversible.</p>
<p><b>À observer :</b> active « isochromats » sur la sphère. Puis rends les deux délais inégaux : l'écho n'est plus au début de l'acquisition.</p>`,
  },
  {
    id: 't1ir', category: 'Échos & relaxation', name: 'Inversion-récupération (mesure de T1)', bruker: 't1ir',
    params: { mode: 'single', nuI: 8, inhom: 1, T1I: 1.0, T2I: 0.15 },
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
    params: { mode: 'single', nuI: 0, inhom: 1, T1I: 2, T2I: 0.5 },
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

// ---------------------------------------------------------------------
//  Mode « Apprendre » : textes simples pour chaque étape
// ---------------------------------------------------------------------
const ACQ_TXT = `<b>Acquisition.</b> La flèche tourne dans le plan horizontal à sa fréquence propre et raccourcit peu à peu (relaxation T2). La bobine du spectromètre ne « voit » que cette rotation : elle enregistre une oscillation amortie, le <b>FID</b> (courbe sous la sphère). Sa transformée de Fourier donne le <b>spectre</b> : une raie à la fréquence de rotation.`;
const D1_TXT = `<b>Attente (d1).</b> L'échantillon est au repos dans le grand champ B₀. Les spins sont très légèrement plus nombreux à pointer dans le sens du champ : leur somme est une petite aimantation (flèche violette) <b>alignée sur z</b>. Elle ne tourne pas et ne donne aucun signal.`;

export const LEARN = {
  zg: {
    steps: [
      D1_TXT,
      `<b>Impulsion de 90° selon x.</b> On envoie un champ radiofréquence B₁ (axe orange). Dans le référentiel qui tourne avec l'émetteur, B₁ est fixe : l'aimantation tourne autour de lui, d'un quart de tour, et se couche de z vers <b>−y</b>.`,
      ACQ_TXT,
    ],
  },
  zg30: {
    steps: [
      `<b>Attente (d1 = 1 s).</b> On a déjà fait plusieurs scans : l'aimantation n'a pas eu le temps de revenir entièrement. Pendant d1, elle <b>repousse vers z</b> (relaxation T1).`,
      `<b>Impulsion de 30° seulement.</b> La flèche ne bascule que d'un tiers de quart de tour. La moitié de sa longueur (sin 30°) part dans le plan horizontal et donnera du signal ; l'essentiel (cos 30° = 87 %) reste le long de z, prêt pour le scan suivant. C'est pourquoi on peut répéter vite.`,
      ACQ_TXT,
    ],
  },
  hahn: {
    iso: true,
    steps: [
      `<b>Impulsion de 90°.</b> L'aimantation est couchée sur −y. Les petites flèches grises représentent des régions de l'échantillon (« isochromats ») : pour l'instant elles sont toutes ensemble.`,
      `<b>Attente τ.</b> Le champ B₀ n'est pas parfaitement homogène : chaque région tourne à une vitesse un peu différente. Les flèches grises s'étalent en <b>éventail</b> et leur somme (violette) rétrécit. Ce n'est pas une perte définitive : c'est un simple décalage.`,
      `<b>Impulsion de 180° selon y.</b> L'éventail est retourné comme une crêpe autour de l'axe y. Les flèches qui étaient en avance se retrouvent derrière, et inversement.`,
      `<b>Seconde attente τ.</b> Chacune continue de tourner à sa propre vitesse… les rapides rattrapent les lentes, et toutes se <b>réalignent</b> au même instant : c'est l'<b>écho de spin</b>. Seule la vraie relaxation T2 a réduit la longueur.`,
      ACQ_TXT,
    ],
  },
  t1ir: {
    steps: [
      D1_TXT,
      `<b>Impulsion de 180°.</b> L'aimantation est retournée : elle pointe vers <b>−z</b>. Il y a maintenant plus de spins dans le niveau de haute énergie.`,
      `<b>Attente vd.</b> Le retour à l'équilibre (relaxation T1) commence : la flèche raccourcit, passe par zéro (à t = T1·ln 2) puis repousse vers +z. Elle ne tourne pas : rien n'est encore mesuré.`,
      `<b>Impulsion de lecture (90°).</b> Ce qui reste le long de z est couché dans le plan horizontal. Si la flèche pointait encore vers le bas, elle arrive sur +y : le signal sera <b>négatif</b>.`,
      ACQ_TXT + ` En répétant avec différentes valeurs de vd, on trace la remontée et on mesure T1.`,
    ],
  },
  gecho: {
    iso: true,
    steps: [
      `<b>Impulsion de 90°.</b> L'aimantation est couchée sur −y ; les petites flèches (tranches de l'échantillon, du bas vers le haut du tube) sont toutes ensemble.`,
      `<b>Gradient.</b> Pendant un court instant, le champ varie le long du tube : chaque tranche tourne d'un angle différent. Les flèches s'enroulent en <b>hélice</b> et leur somme devient nulle.`,
      `<b>Impulsion de 180°.</b> L'hélice est retournée : son sens d'enroulement s'inverse.`,
      `<b>Même gradient.</b> Il enroule dans le même sens qu'avant… ce qui, après le retournement, <b>déroule</b> l'hélice. Toutes les flèches se réalignent.`,
      ACQ_TXT,
    ],
  },
  inept: {
    steps: [
      `<b>Impulsion de 90° sur le ¹H</b> (sphère de gauche). Son aimantation se couche sur −y. Celle du ¹³C (à droite) est 4 fois plus faible : c'est tout le problème du ¹³C.`,
      `<b>Attente 1/(4J).</b> Le ¹H est couplé au ¹³C : sa flèche se sépare en <b>deux composantes</b> — bleue quand le ¹³C voisin est « en haut » (α), rouge quand il est « en bas » (β). Elles tournent à des vitesses qui diffèrent de J et s'écartent.`,
      `<b>180° sur les deux noyaux.</b> Les deux composantes sont retournées <b>et</b> échangent leur couleur (le ¹³C est lui aussi retourné) : l'écart dû au déplacement chimique sera annulé, mais pas celui dû au couplage J.`,
      `<b>Seconde attente 1/(4J).</b> Les deux composantes finissent exactement <b>opposées</b> sur l'axe x : aimantation nette nulle, mais une information est prête : « ¹H dans un sens si ¹³C en α, dans l'autre si β ».`,
      `<b>90° sur les deux noyaux en même temps.</b> Cette corrélation est transférée : c'est maintenant le <b>¹³C</b> qui a deux composantes opposées, avec la grande amplitude du ¹H — environ <b>4 fois</b> son aimantation propre.`,
      `<b>Acquisition sur le ¹³C.</b> Les deux composantes tournent en restant opposées : le spectre est un doublet avec une raie <b>positive</b> et une <b>négative</b> (« antiphase »), 4 fois plus intense qu'une simple 90° sur le ¹³C.`,
    ],
  },
  cosy: {
    steps: [
      `<b>Première 90°.</b> Les deux protons Hₐ et Hₓ (une sphère chacun) sont couchés sur −y.`,
      `<b>Évolution t₁.</b> Chaque proton tourne à sa fréquence, et le couplage J sépare ses composantes. Selon la durée t₁, la flèche est arrivée à un angle différent : cet angle « marque » la fréquence de départ.`,
      `<b>Seconde 90°.</b> Elle mélange : la partie « antiphase » de Hₐ (composantes opposées) devient de l'aimantation de <b>Hₓ</b>, et inversement. Une partie du signal de Hₓ porte donc la marque de la fréquence de Hₐ.`,
      `<b>Acquisition.</b> En répétant pour de nombreuses valeurs de t₁, on obtient une carte 2D : les pics hors diagonale relient les protons couplés. Va dans « Concevoir » puis « Spectre 2D » pour la voir.`,
    ],
  },
};
