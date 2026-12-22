# RMN Visuelle

**Comprendre la résonance magnétique nucléaire par l'image, du premier aimant à la conception de séquences.**

[**Ouvrir l'application**](https://bridgenzo.github.io/NMRcourse/) · gratuite, sans inscription, utilisable hors connexion · [licence GNU AGPL v3](LICENSE)

![Page d'accueil : un spectromètre en 3D et le plan du cours](docs/accueil.png)

On bouge un curseur, les nombres changent dans l'équation et le dessin bouge en même temps. La figure, l'équation et les réglages restent à l'écran pendant qu'on lit. Les couleurs gardent le même sens partout : x en rouge, y en vert, z en bleu, l'aimantation en violet.

| Vue éclatée de la sonde | Cyclage de phase | Couplage J sur téléphone |
|---|---|---|
| ![Pièces de la sonde](docs/sonde.png) | ![Horloges de phase et spectre accumulé](docs/cyclage.png) | ![Chapitre Couplage J](docs/telephone.png) |

## Pour qui ?

| Partie | Niveau | Contenu |
|---|---|---|
| **Découvrir** (D1 à D11) | aucun prérequis | onze expériences avec une mission chacune : aimant, résonance, signal, écho, Fourier, molécule, voisins, spectromètre, gradient, IRM, enquête |
| **L'appareil** (A1, A2) | licence | un spectromètre à démonter (52 fiches de pièces) et un atelier de réglage des shims |
| **Le cours** (1 à 20) | licence 3, master | de l'atome aux séquences à deux spins, avec toutes les équations |

## Les 20 chapitres du cours

| # | Chapitre | Ce qu'on voit et manipule |
|---|---|---|
| 1 | Atome, noyau, spin | atome et isotopes, spin nucléaire quantifié (2I + 1 orientations), règle de parité, moment magnétique μ = γħI, γ, abondance et sensibilité, spin ½ ou quadrupolaire ; noyau à construire proton par proton |
| 2 | Spin & Zeeman | niveaux d'énergie selon B₀, loi de Boltzmann, excès de population, ν₀ = γB₀/2π |
| 3 | Impulsion | rotation θ = 2πν₁t_p, cos θ et sin θ sur le cercle, matrice de rotation chiffrée, calibration de p1 |
| 4 | Précession & FID | un cercle qui tourne projeté en Mₓ(t) = cos et Mᵧ(t) = sin, enveloppe T₂, Euler |
| 5 | Transformée de Fourier | « enroulement » de s(t)e^(−i2πft), aire sous cos·cos, construction du spectre, lorentzienne |
| 6 | Déplacement chimique | ppm contre Hz selon le spectromètre, J constant en Hz, couplage fort et effet de toit (AB) |
| 7 | Relaxation & Bloch | équations de Bloch, spirale de retour, inversion-récupération, annulation à T₁ ln 2 |
| 8 | Écho de spin | isochromats en éventail, retournement, écho à 2τ, T₂ contre T₂*, ce qui est refocalisé |
| 9 | Couplage J | composantes α/β, battements cos(πJt), doublet, en phase → antiphase |
| 10 | Matrice densité | populations et cohérences, phaseurs complexes, Tr(σI), ordre de cohérence |
| 11 | Opérateurs produits | le couplage comme rotation dans le plan (Iₓ, 2IᵧS_z), lien vecteurs/spectre |
| 12 | Chemins de cohérence | diagrammes de chemins suivis pas à pas : écho, COSY, COSY-DQF, NOESY ; saut Δp à chaque impulsion |
| 13 | Cyclage de phase | une horloge par scan, table des phases modifiable, artefacts et spectre accumulé : CYCLOPS, EXORCYCLE, pics axiaux, filtre double quanta, INEPT |
| 14 | Gradients de champ | hélice d'aimantation en 3D, écho de gradient, choix d'un chemin (HSQC 4 : 1), diffusion (DOSY) |
| 15 | INEPT | la séquence étape par étape sur ¹H et ¹³C, gain (γH/γC)·sin(2πJτ) |
| 16 | DEPT | intensité n·sin θ·cos^(n−1) θ des CH, CH₂, CH₃ ; DEPT-45/90/135 |
| 17 | RMN 2D | FID incrémentés, interférogramme, carte avec pics diagonaux et croisés |
| 18 | Concevoir : un spin | diagramme de séquence cliquable, blocs impulsions/délais/acquisition, isochromats, équation du bloc en cours, diagnostic |
| 19 | Concevoir : deux spins | système ¹H–¹³C (CH) ou ¹H–¹H (AX : COSY, COSY-45, DQF-COSY), diagramme cliquable, matrice densité 4×4 exacte, impulsions par canal, gradients, découplage, bloc t₁ et carte 2D (HSQC), cyclage de phase avec phase du récepteur (INEPT, COSY, DQF-COSY), opérateurs produits à chaque bloc, défis |
| 20 | Bibliographie | manuels commentés (Levitt, Keeler, Claridge, Ernst–Bodenhausen–Wokaun, Canet en français), cours gratuits, articles fondateurs avec DOI |


Chaque chapitre se termine par ses références, définies dans `js/refs.js`.

## Dans chaque page

- **Réglages** : à côté du texte sur ordinateur, dans une barre en bas de l'écran sur téléphone.
- **Agrandir (⤢)** : figure et réglages en plein écran.
- **Vitesse** : × 1, × ½ ou × ¼ pour toutes les animations.
- **Options** (menu des chapitres) : couleurs Pétrole ou Violet, thème automatique, clair ou sombre, texte normal ou grand.
- **Reprise** : l'accueil ramène au dernier chapitre, à l'endroit exact du texte. La progression reste dans le navigateur ; rien n'est envoyé.

## Installer l'application (téléphone ou ordinateur)

RMN Visuelle s'installe comme une application, avec son icône, en plein écran, et fonctionne **hors connexion** après la première visite :

- **Android, Chrome ou Edge sur ordinateur** : bouton **Installer** en haut à droite, ou icône d'installation dans la barre d'adresse ;
- **iPhone, iPad** : dans Safari, bouton Partager → **Sur l'écran d'accueil** ;
- **Safari sur Mac** : Fichier → **Ajouter au Dock**.

Quand le site change, l'application propose « Nouvelle version disponible – Recharger ».

## Partager une séquence

Dans les deux concepteurs, l'adresse contient la séquence et ses paramètres. Le bouton **Partager le lien** la copie ; la dernière séquence est aussi gardée dans le navigateur. Le format est lisible et peut s'écrire à la main, par exemple pour préparer un TD :

```
…/#sequence2?seq=H90x,d1.786,H180x+C180x,d1.786,H90y+C90x,aC&J=140
…/#sequence?seq=90x,d0.6,180y,d0.6,a&dnu=2&T2=1.5
```

| Jeton | Sens |
|---|---|
| `H90x`, `C180-y`, `H45p30` | impulsion sur ¹H ou ¹³C : angle puis phase (`x`, `y`, `-x`, `-y`, ou `p` + degrés) ; `90x` seul dans le concepteur à un spin |
| `H90y+C90x` | impulsions simultanées sur les deux canaux |
| `d1.786` | délai (ms pour ¹H–¹³C, s pour un spin) |
| `g1`, `g-0.5` | gradient (aire) |
| `t1`, `t0.5` | période t₁ entière ou moitié (carte 2D) |
| `aH`, `aC`, `aCd` | acquisition ¹H ou ¹³C, `d` = avec découplage ; `a` pour un spin |
| `H90:02`, `aC:0202` | cyclage de phase (notation Bruker : 0 = x, 1 = y, 2 = −x, 3 = −y), une valeur par scan, pour une impulsion ou pour le récepteur (ph31) |

Paramètres : `sys` (`CH` ou `AX`), `J`, `T2I`, `T2S`, `t1anim` (deux spins) ; `nu`, `dnu`, `T1`, `T2` (un spin). Un jeton non reconnu est ignoré et signalé.

Les blocs se déplacent au glisser-déposer ou au clavier (Maj + ← / →) ; Entrée règle un bloc, Suppr l'efface, Ctrl+Z / Ctrl+Maj+Z annulent et rétablissent.

## Modèle physique et limites

- **Impulsions** idéales et instantanées dans le cours : pas d'erreur de B₁ ni d'effet d'offset.
- **Concepteurs** : un spin, ou deux spins ¹H–¹³C (CH) ou ¹H–¹H (AX) en couplage faible, par matrice densité 4 × 4. Pas de CH₂ ni de CH₃.
- **Spectres de molécules** (étape D8) : diagonalisation exacte de tous les spins couplés, couplage fort compris. Déplacements et couplages sont des valeurs usuelles arrondies.
- **Relaxation** de Bloch (T₁, T₂) ; l'antiphase relaxe avec R₂ + R₁ du partenaire.
- **Cartes 2D** : méthode States, 64 incréments, apodisation cos², affichage en module.
- **Shims** : le champ de chaque bobine est vérifié par la loi de Biot et Savart (`npm test`).
- **Concepteur à un spin** : fréquences réduites à quelques hertz pour que les rotations restent visibles. Son simulateur surestime d'environ 10 % le signal après une décroissance par inhomogénéité.
- **Appareil** : formes schématiques, chiffres en ordres de grandeur. L'image d'IRM est une tête dessinée, pas une image médicale.

## Développer

Aucune compilation : HTML, CSS et modules JavaScript servis tels quels.

```bash
python3 -m http.server 8000     # puis ouvrir http://localhost:8000
npm test                        # physique et application installable
npm ci && npx playwright install chromium
npm run test:navigateur         # 34 vues : affichage, lisibilité, vitesse, accessibilité
npm run precache                # après toute modification d'un fichier servi
```

`FILTRE=menu npm run test:navigateur` ne lance que les tests dont le nom correspond. GitHub lance tous les tests à chaque envoi.

```
index.html            page unique
css/                  app.css (composants) et aimant.css (habillage, palettes)
js/app.js             navigation, accueil, boucle d'animation
js/mep.js             mise en page commune : figure fixe, réglages, agrandissement, vitesse
js/core.js            équations (KaTeX) et kit de dessin : sphère, disque, courbes, flèches
js/ch/                un fichier par chapitre ; decouvrir.js, machine.js et shims.js pour les parties D et A
js/decouvrir/         scènes 3D, molécules, simulation exacte, IRM
js/appareil/          pièces du spectromètre, physique des shims
js/engine2.js         moteur à deux spins : matrice densité, gradients, 2D
js/diagram.js, seqedit.js   diagrammes de séquence et concepteurs
js/pwa.js, sw.js      installation et fonctionnement hors connexion
tests/, tools/        tests et liste des fichiers hors connexion
vendor/               KaTeX, three.js et Barlow, embarqués
```

**Ajouter un chapitre** : créer `js/ch/xxx.js` (objet avec `id`, `nav`, `html`, `init`, `draw`, et au besoin `tick`, `enter`, `leave`), puis l'ajouter à `COURS` et à `GROUPS` dans `js/app.js`. Dans les textes, `{{ch:id}}` devient le numéro du chapitre.

**Publier** : *Settings → Pages → Deploy from a branch*, branche `main`, dossier `/ (root)`. Chaque chapitre a son adresse : `…/#fourier`, `…/#cyclage`.

## Accessibilité

Couleurs distinctes en cas de daltonisme et contrastées en clair comme en sombre, dessins décrits pour les lecteurs d'écran, formules en MathML, navigation au clavier. La suite de tests refuse toute violation relevée par axe-core.

## Licence

Copyright © 2026 BridgEnzo.

Ce programme est un logiciel libre, distribué sous la **licence publique générale GNU Affero, version 3** (AGPL-3.0-only), sans aucune garantie. Texte complet : [`LICENSE`](LICENSE).

En résumé, sans valeur juridique : tu peux l'utiliser, l'étudier, le modifier et le redistribuer, y compris en cours. Si tu distribues une version modifiée, **ou si tu la mets en ligne**, tu dois en donner le code source sous la même licence.

Les versions publiées avant la 2.0.0 l'ont été sous licence MIT et le restent.

Composants tiers, sous leur propre licence : [KaTeX](vendor/katex/LICENSE) (MIT), [three.js](vendor/three/LICENSE.txt) (MIT), police [Barlow](vendor/barlow/LICENSE.txt) (SIL OFL 1.1).

## Citer

> BridgEnzo, *RMN Visuelle*, 2026. https://github.com/BridgEnzo/NMRcourse
