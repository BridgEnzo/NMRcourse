// Contenu théorique (KaTeX : $...$ en ligne, $$...$$ en bloc)
// data-preset="id" ouvre la séquence correspondante dans le simulateur.
const R = String.raw;

export const CHAPTERS = [
  {
    id: 'spin', title: '1. Spin, effet Zeeman et aimantation',
    html: R`
<p>Un noyau de spin $I = 1/2$ (¹H, ¹³C, ¹⁵N, ¹⁹F, ³¹P) possède un moment magnétique $\hat{\boldsymbol\mu} = \gamma\hbar\,\hat{\mathbf I}$, où $\gamma$ est le <b>rapport gyromagnétique</b>. Dans un champ statique $B_0$ selon $z$, le hamiltonien Zeeman est</p>
$$\hat H_Z = -\hat\mu_z B_0 = -\gamma\hbar B_0\,\hat I_z ,\qquad E_m = -m\,\gamma\hbar B_0,\quad m=\pm\tfrac12 .$$
<p>Les deux états $|\alpha\rangle$ ($m=+\tfrac12$) et $|\beta\rangle$ ($m=-\tfrac12$) sont séparés de $\Delta E = \gamma\hbar B_0 = h\nu_0$ : c'est la <b>fréquence de Larmor</b></p>
$$\nu_0 = \frac{\gamma B_0}{2\pi}\qquad({}^{1}\text{H à }14{,}1\ \text{T} : \approx 600\ \text{MHz}).$$
<p>À l'équilibre (Boltzmann), la différence de population est minuscule :</p>
$$\frac{N_\alpha-N_\beta}{N_\alpha+N_\beta}\approx\frac{\gamma\hbar B_0}{2k_BT}\sim 5\times10^{-5}\ ({}^{1}\text{H, }600\ \text{MHz, }300\ \text{K}),$$
<p>d'où une aimantation macroscopique $M_0 = \dfrac{N\gamma^2\hbar^2 B_0}{4k_BT}$ le long de $+z$. Le signal détecté est en plus proportionnel à $\gamma$ (induction), donc la sensibilité varie comme $\gamma^3$ (ou $\gamma^{5/2}$ en tenant compte du bruit) : c'est pourquoi on cherche à <b>transférer</b> la polarisation des ¹H vers les noyaux à faible $\gamma$ (INEPT).</p>`,
  },
  {
    id: 'larmor', title: '2. Précession et référentiel tournant',
    html: R`
<p>Classiquement (et exactement pour les valeurs moyennes, théorème d'Ehrenfest), l'aimantation obéit à</p>
$$\frac{d\mathbf M}{dt} = \gamma\,\mathbf M\times\mathbf B .$$
<p>Dans $B_0$, $\mathbf M$ précesse autour de $z$ à la pulsation $\omega_0=-\gamma B_0$. On se place dans un <b>référentiel tournant</b> à la fréquence de l'émetteur $\omega_{rf}$ : le champ statique apparent devient $\Delta B = B_0 - \omega_{rf}/\gamma$, et l'aimantation ne tourne plus qu'à l'<b>offset</b> $\Omega = \omega_0-\omega_{rf}$ (quelques centaines de Hz). Toutes les animations du simulateur sont dans ce référentiel : les axes $x$, $y$ tournent avec l'émetteur.</p>
<p>Le déplacement chimique $\delta$ (ppm) correspond à un offset $\nu = \delta\cdot\nu_0\cdot10^{-6}$ par rapport à la référence.</p>`,
  },
  {
    id: 'pulses', title: '3. Impulsions radiofréquence',
    html: R`
<p>Un champ $B_1$ tournant à $\omega_{rf}$ est <b>statique</b> dans le référentiel tournant, dirigé selon l'axe fixé par la <b>phase</b> $\phi$ de l'impulsion ($x$ : 0°, $y$ : 90°, $-x$ : 180°, $-y$ : 270°). Si $|\Omega|\ll\gamma B_1$ (impulsion « dure »), l'aimantation tourne autour de cet axe d'un angle</p>
$$\theta = \gamma B_1\, t_p .$$
<p>En mécanique quantique, l'impulsion est l'opérateur de rotation</p>
$$\hat R_\phi(\theta) = \exp\!\big[-i\theta(\cos\phi\,\hat I_x + \sin\phi\,\hat I_y)\big],\qquad \hat\sigma \to \hat R\,\hat\sigma\,\hat R^{\dagger}.$$
<p>Règles utiles (rotation $\theta_x$) :</p>
$$I_z \xrightarrow{\theta_x} I_z\cos\theta - I_y\sin\theta,\qquad I_y\xrightarrow{\theta_x} I_y\cos\theta + I_z\sin\theta,\qquad I_x\xrightarrow{\theta_x}I_x .$$
<p><b>Calibration (Bruker <code>p1</code>)</b> : le signal $\propto\sin\theta$ ; on cherche le zéro à 360° (plus net qu'à 180°). Une erreur de calibration se simule avec le paramètre « erreur B1 ». <a href="#" data-preset="zg">→ simulateur</a></p>
<p><b>Hors résonance</b> : l'axe effectif s'incline de $\arctan(\Omega/\gamma B_1)$ hors du plan ; non modélisé ici (impulsions idéales instantanées).</p>`,
  },
  {
    id: 'bloch', title: '4. Équations de Bloch, T1, T2, T2*',
    html: R`
<p>Bloch ajoute phénoménologiquement la relaxation :</p>
$$\frac{dM_{x,y}}{dt} = \gamma(\mathbf M\times\mathbf B)_{x,y} - \frac{M_{x,y}}{T_2},\qquad \frac{dM_z}{dt} = \gamma(\mathbf M\times\mathbf B)_z - \frac{M_z-M_0}{T_1}.$$
<ul>
<li><b>T1</b> (spin-réseau) : retour de $M_z$ vers $M_0$ par échange d'énergie. Inversion-récupération : $M_z(t)=M_0\,(1-2e^{-t/T_1})$, nul pour $t = T_1\ln 2$. <a href="#" data-preset="t1ir">→ t1ir</a></li>
<li><b>T2</b> (spin-spin) : perte irréversible de cohérence de phase, $T_2\le 2T_1$.</li>
<li><b>T2*</b> : décroissance observée du FID, incluant l'inhomogénéité de $B_0$ : $1/T_2^* = 1/T_2 + \pi\Delta\nu_{inh}$. Le déphasage dû à l'inhomogénéité est <b>réversible</b> par un écho. <a href="#" data-preset="hahn">→ écho de Hahn</a></li>
</ul>
<p><b>Répétition et angle d'Ernst</b> : en répétant avec un temps $T_R$, le signal stationnaire est maximal pour $\cos\theta_E = e^{-T_R/T_1}$. <a href="#" data-preset="zg30">→ zg30</a></p>`,
  },
  {
    id: 'fid', title: '5. FID, détection en quadrature et spectre',
    html: R`
<p>Le récepteur détecte en quadrature le signal complexe $s(t) = M_x + iM_y \propto \mathrm{Tr}\big[\hat\sigma(t)\,\hat I^{+}\big]$. Pour une raie d'offset $\nu$ :</p>
$$s(t) = A\,e^{i\varphi}\,e^{i2\pi\nu t}\,e^{-t/T_2^*}\ \xrightarrow{\ \mathcal F\ }\ S(\nu')=\frac{A\,e^{i\varphi}}{1/T_2^* - i2\pi(\nu'-\nu)} ,$$
<p>une lorentzienne de largeur à mi-hauteur $\Delta\nu_{1/2}=1/(\pi T_2^*)$. La partie réelle (absorption) n'est obtenue qu'après correction de la phase $\varphi$ (Bruker : <code>phc0</code>, phase du récepteur <code>ph31</code>). Le simulateur utilise la convention : aimantation le long de $-y$ ⇒ absorption positive.</p>
<p>Échantillonnage : largeur spectrale $SW = 1/\Delta t$ (<code>sw</code>, <code>dw</code>) ; temps d'acquisition $aq = TD/(2\,SW)$ chez Bruker (TD points réels).</p>`,
  },
  {
    id: 'density', title: '6. Matrice densité : la description quantique',
    html: R`
<p>Un échantillon contient ~10²⁰ spins dans des états différents : on le décrit par l'opérateur densité $\hat\rho = \sum_k p_k|\psi_k\rangle\langle\psi_k|$. Toute observable vaut $\langle A\rangle = \mathrm{Tr}(\hat\rho\hat A)$, et l'évolution obéit à l'équation de Liouville–von Neumann :</p>
$$\frac{d\hat\rho}{dt} = -\frac{i}{\hbar}[\hat H,\hat\rho]\quad\Rightarrow\quad\hat\rho(t)=\hat U\hat\rho(0)\hat U^{\dagger},\ \ \hat U=e^{-i\hat Ht/\hbar}.$$
<p>À haute température, $\hat\rho_{eq}\approx\frac{1}{Z}\big(\mathbb 1 + \frac{\hbar\gamma B_0}{k_BT}\hat I_z\big)$ : l'identité ne contribue à rien, on garde l'<b>écart</b> $\hat\sigma\propto\hat I_z$ (pour deux spins : $\hat\sigma_{eq} = \hat I_z + \frac{\gamma_S}{\gamma_I}\hat S_z$).</p>
<p><b>Signification des éléments</b> (base $|\alpha\alpha\rangle,|\alpha\beta\rangle,|\beta\alpha\rangle,|\beta\beta\rangle$) : la diagonale = <b>populations</b> ; les éléments hors diagonale $\rho_{rs}$ = <b>cohérences</b> d'ordre $p = M_r - M_s$. Seules les cohérences $p=-1$ produisent un signal détectable.</p>
<p>Le simulateur calcule exactement $\hat\rho$ (matrice 4×4) pour 64 isochromats (tranches de l'échantillon), puis le décompose en opérateurs produits.</p>`,
  },
  {
    id: 'po', title: '7. Formalisme des opérateurs produits',
    html: R`
<p>Pour deux spins faiblement couplés, on écrit $\hat\sigma$ sur la base de 15 opérateurs (Sørensen et al., 1983) :</p>
$$I_x,I_y,I_z,\ S_x,S_y,S_z,\ 2I_xS_z,\ 2I_yS_z,\ 2I_zS_x,\ 2I_zS_y,\ 2I_zS_z,\ 2I_xS_x,\ 2I_xS_y,\ 2I_yS_x,\ 2I_yS_y .$$
<table class="tbl"><tr><th>terme</th><th>signification</th></tr>
<tr><td>$I_z$</td><td>polarisation (aimantation z)</td></tr>
<tr><td>$I_x, I_y$</td><td>aimantation transverse en phase — doublet $++$</td></tr>
<tr><td>$2I_xS_z$, $2I_yS_z$</td><td>aimantation antiphase de I — doublet $+-$</td></tr>
<tr><td>$2I_zS_z$</td><td>ordre longitudinal à deux spins</td></tr>
<tr><td>$2I_xS_x$, …</td><td>superposition de cohérences zéro- et double-quantum</td></tr></table>
<p><b>Évolution sous le déplacement chimique</b> ($\hat H = \Omega I_z$) — une rotation autour de $z$ :</p>
$$I_x\xrightarrow{\Omega t I_z} I_x\cos\Omega t + I_y\sin\Omega t .$$
<p><b>Évolution sous le couplage scalaire</b> ($\hat H = 2\pi J\,I_zS_z$) — une « rotation » entre en phase et antiphase :</p>
$$I_x\ \to\ I_x\cos(\pi Jt) + 2I_yS_z\sin(\pi Jt),\qquad I_y\ \to\ I_y\cos(\pi Jt) - 2I_xS_z\sin(\pi Jt).$$
<p>Les termes $I_z$, $S_z$, $2I_zS_z$ commutent avec $I_zS_z$ et n'évoluent pas. Les impulsions agissent séparément sur chaque facteur d'un produit, par exemple $2I_xS_z\xrightarrow{90^\circ_y(I)}-2I_zS_z$.</p>
<p><b>Image vectorielle :</b> sur la sphère, les composantes bleue et rouge sont l'aimantation de I lorsque S est dans l'état α ou β. Elles tournent à $\nu\pm J/2$ ; quand elles sont opposées, l'état est antiphase $2I_yS_z$ : aucune aimantation nette, mais une information prête à être transférée.</p>`,
  },
  {
    id: 'echo', title: '8. Échos de spin : ce qui est refocalisé',
    html: R`
<p>Un bloc $\tau - 180^\circ - \tau$ inverse le sens de l'évolution sous les termes du hamiltonien qui changent de signe avec l'impulsion :</p>
<table class="tbl"><tr><th>180° appliquée sur</th><th>déplacement chimique de I</th><th>déplacement chimique de S</th><th>couplage $J_{IS}$</th></tr>
<tr><td>I seulement</td><td>refocalisé</td><td>évolue</td><td>refocalisé</td></tr>
<tr><td>S seulement</td><td>évolue</td><td>refocalisé</td><td>refocalisé</td></tr>
<tr><td>I et S</td><td>refocalisé</td><td>refocalisé</td><td><b>évolue</b> pendant $2\tau$</td></tr>
<tr><td>homonucléaire (tous les ¹H)</td><td colspan="2">refocalisés</td><td><b>évolue</b></td></tr></table>
<p>Cette table est la « grammaire » de presque toutes les séquences : INEPT, HSQC, découplage en milieu de t1… Le simulateur détecte automatiquement les échos de ta séquence et indique ce qu'ils refocalisent. <a href="#" data-preset="cpmg">→ CPMG</a> <a href="#" data-preset="cp">→ CP (erreurs cumulées)</a></p>`,
  },
  {
    id: 'inept', title: '9. Transfert de polarisation : INEPT',
    html: R`
<p>Séquence : $90^\circ_x(I) - \tau - 180^\circ(I,S) - \tau - 90^\circ_y(I),90^\circ_x(S) - \text{acq}(S)$, avec $\tau=1/(4J)$.</p>
$$I_z \xrightarrow{90_x(I)} -I_y \xrightarrow{\tau-180-\tau}\ \pm\big[I_y\cos(2\pi J\tau)-2I_xS_z\sin(2\pi J\tau)\big]\xrightarrow{90_y(I),90_x(S)} \dots\ 2I_zS_y\ \sin(2\pi J\tau).$$
<p>L'aimantation de S obtenue est proportionnelle à $\gamma_I$ (au lieu de $\gamma_S$) : gain $\gamma_H/\gamma_C\approx 4$ pour ¹³C, $\approx 10$ pour ¹⁵N. Elle est antiphase ; pour découpler pendant l'acquisition, il faut un écho de refocalisation supplémentaire ($\Delta$) : INEPT refocalisé, puis DEPT, HSQC…</p>
<p>Le transfert dépend de $\sin(2\pi J\tau)$ : si $J$ réel ≠ $J$ supposé (cnst2), le transfert est partiel. L'outil « Optimiser les délais » le montre directement. <a href="#" data-preset="inept">→ INEPT</a> <a href="#" data-preset="ineptrd">→ INEPT refocalisé</a></p>`,
  },
  {
    id: 'coherence', title: '10. Ordres de cohérence, cyclage de phase et gradients',
    html: R`
<p>Un élément $\rho_{rs}$ a l'ordre $p=M_r-M_s$. Une impulsion peut changer $p$ ; une évolution libre ne le change pas. Une séquence se résume en un <b>chemin de cohérence</b> partant de $p=0$ et finissant à $p=-1$ (détection).</p>
<p><b>Phase :</b> décaler la phase d'une impulsion de $\Delta\phi$ multiplie un chemin $\Delta p$ par $e^{-i\Delta p\,\Delta\phi}$ : en combinant les scans (cyclage de phase, <code>ph1</code>…<code>ph31</code>), on ne garde que le chemin voulu.</p>
<p><b>Gradients :</b> un gradient $G$ de durée $\delta$ imprime la phase $\varphi(z)=-p\,\gamma\,G\,z\,\delta$. Après plusieurs gradients, un chemin n'est refocalisé que si</p>
$$\sum_k p_k\,\gamma_k\,G_k\,\delta_k = 0 .$$
<p>Exemples : écho de gradient autour d'une 180° ($p=-1\to+1$, gradients égaux) ; COSY-gp ($+1\to-1$) ; HSQC à écho/anti-écho ($G_1/G_2 = \gamma_H/\gamma_C\approx 4$). Un gradient laisse intactes l'aimantation $z$ et les cohérences zéro-quantum homonucléaires. <a href="#" data-preset="gecho">→ gradients</a> <a href="#" data-preset="gcosy">→ COSY-gp</a></p>`,
  },
  {
    id: 'twod', title: '11. RMN à deux dimensions',
    html: R`
<p>Schéma général : <b>préparation – évolution t1 – mélange – détection t2</b>. Le signal dépend de deux temps : $s(t_1,t_2)$. On répète l'expérience en incrémentant $t_1$ (Bruker : <code>d0</code>, <code>in0</code>), puis double transformée de Fourier.</p>
$$s(t_1,t_2) = \sum_{jk} A_{jk}\,\cos(2\pi\nu_jt_1)\,e^{i2\pi\nu_kt_2}\ \Rightarrow\ \text{pic en } (F_1,F_2)=(\nu_j,\nu_k).$$
<p>La modulation en cosinus ne distingue pas $\pm\nu_j$ : la méthode <b>States</b> enregistre un second jeu avec la phase de l'impulsion précédant t1 décalée de 90° (modulation en sinus), ce que fait le simulateur.</p>
<ul><li><b>COSY</b> : mélange = une 90° ; transfert par J (antiphase → antiphase de l'autre spin). <a href="#" data-preset="cosy">→ COSY</a></li>
<li><b>NOESY</b> : mélange = stockage en z + relaxation croisée σ pendant $d8$ : proximité spatiale. <a href="#" data-preset="noesy">→ NOESY</a></li>
<li><b>HSQC</b> : INEPT – t1 (¹³C) – INEPT retour – détection ¹H. <a href="#" data-preset="hsqc">→ HSQC</a></li></ul>`,
  },
  {
    id: 'bruker', title: '12. Lire un programme Bruker',
    html: R`
<p>Un pulprog TopSpin est une liste d'instructions exécutées dans l'ordre :</p>
<pre class="code">1 ze                 ; remise à zéro de la mémoire
2 d1 pl1:f1          ; délai de relaxation, puissance pl1 sur f1
  p1 ph1             ; impulsion 90° (durée p1), phase ph1
  go=2 ph31          ; acquisition, phase récepteur ph31, boucle ns
  d1 mc #0 to 2 F0(zd)
exit
ph1=0 2 2 0 1 3 3 1  ; 0=x 1=y 2=−x 3=−y
ph31=0 2 2 0 1 3 3 1</pre>
<ul><li><code>p1, p2</code> : 90° et 180° sur f1 ; <code>p3, p4</code> sur f2 (souvent ¹³C/¹⁵N).</li>
<li><code>(p2 ph2) (p4 ph4):f2</code> : impulsions <b>simultanées</b> sur deux canaux.</li>
<li><code>d1</code> relaxation, <code>d4 = 1s/(cnst2*4)</code> = 1/(4J), <code>d8</code> mélange NOESY, <code>d0/in0</code> t1.</li>
<li><code>p16:gp1</code> gradient (forme et amplitude <code>gpnam1</code>, <code>gpz1</code>), <code>d16</code> temps de récupération.</li>
<li><code>cpd2:f2</code> / <code>do:f2</code> : découplage composite marche/arrêt.</li></ul>
<p>Le bouton « Générer » du simulateur produit un squelette de ce type à partir de ta séquence (sans cyclage de phase ni sécurités : à vérifier avant tout usage réel).</p>`,
  },
  {
    id: 'limits', title: '13. Ce que le simulateur modélise (et ne modélise pas)',
    html: R`
<ul>
<li>✔ Deux spins 1/2 faiblement couplés (I, S) : ¹H isolé, ¹H–¹H, ou ¹H–X (¹³C, ¹⁵N, ³¹P, ¹⁹F). Calcul exact de la matrice densité 4×4.</li>
<li>✔ 64 isochromats : inhomogénéité de $B_0$ (gaussienne), de $B_1$, position pour les gradients.</li>
<li>✔ Relaxation T1/T2 et relaxation croisée σ (modèle simplifié : chaque facteur d'un produit relaxe avec le T1 ou T2 de son spin).</li>
<li>✔ Scans préalables (état stationnaire), découplage idéal pendant l'acquisition, spectres 1D et 2D (States, module).</li>
<li>✘ Impulsions instantanées et idéales en fréquence (pas d'effets hors-résonance, pas d'impulsions sélectives/adiabatiques).</li>
<li>✘ Couplage fort (effets du second ordre), systèmes à plus de deux spins (CH₂, CH₃, DEPT), échange chimique, verrouillage de spin (TOCSY, ROESY).</li>
<li>✘ Pas de bruit : pas de rapport signal/bruit ni de cyclage de phase.</li>
</ul>
<p>Ce sont autant de pistes pour faire évoluer le projet !</p>`,
  },
];
