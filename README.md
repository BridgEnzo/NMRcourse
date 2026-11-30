# RMN Visuelle — cours interactif de RMN

**Application en ligne : https://bridgenzo.github.io/NMRcourse/**

Une application web pour **comprendre la RMN par l'image**, pensée pour des étudiants de master : chaque équation est reliée au dessin qu'elle décrit. On bouge un curseur, les nombres changent dans la formule et le dessin bouge en même temps. Les couleurs sont les mêmes partout : x en rouge, y en vert, z en bleu.

## Les 18 chapitres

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
| 12 | Cohérences & gradients | diagrammes de chemins, cyclage de phase (somme de phaseurs), hélice des gradients, Σpγ G = 0 |
| 13 | INEPT | la séquence étape par étape sur ¹H et ¹³C, gain (γH/γC)·sin(2πJτ) |
| 14 | DEPT | intensité n·sin θ·cos^(n−1) θ des CH, CH₂, CH₃ ; DEPT-45/90/135 |
| 15 | RMN 2D | FID incrémentés, interférogramme, carte avec pics diagonaux et croisés |
| 16 | Concevoir : un spin | diagramme de séquence cliquable, blocs impulsions/délais/acquisition, isochromats, équation du bloc en cours, diagnostic |
| 17 | Concevoir : deux spins | système ¹H–¹³C (CH) ou ¹H–¹H (AX : COSY, COSY-45, DQF-COSY), diagramme cliquable, matrice densité 4×4 exacte, impulsions par canal, gradients, découplage, bloc t₁ et carte 2D (HSQC), cyclage de phase avec phase du récepteur (INEPT, COSY, DQF-COSY), opérateurs produits à chaque bloc, défis |
| 18 | Bibliographie | manuels commentés (Levitt, Keeler, Claridge, Ernst–Bodenhausen–Wokaun, Canet en français), cours gratuits, articles fondateurs avec DOI |

Chaque chapitre se termine par ses références (vérifiées : auteurs, revue, volume, pages, DOI), définies dans `js/refs.js`.

## Utilisation

Aucune installation ni compilation. Les modules JavaScript exigent un petit serveur local :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Ouvrir directement `index.html` depuis le disque ne fonctionne pas (les navigateurs bloquent les modules en `file://`).

## Publier sur GitHub Pages

1. Pousser ce dossier sur un dépôt GitHub.
2. *Settings → Pages → Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. L'application est servie à `https://bridgenzo.github.io/NMRcourse/`. Chaque chapitre a son adresse : `…/#fourier`, `…/#inept`, etc.

## Structure

```
index.html            page unique
css/app.css           styles (thème clair et sombre)
js/app.js             navigation entre chapitres, boucle d'animation
js/core.js            outils communs : couleurs, KaTeX, sphère de Bloch, graphiques, curseurs
js/diagram.js         diagramme de séquence (notation des articles), partagé par INEPT et les concepteurs
js/seqedit.js         concepteurs : lien partageable, sauvegarde locale, annuler/rétablir, déplacement des blocs
js/pwa.js             application installable : bouton Installer, aide iPhone, avis de mise à jour
sw.js                 service worker : fonctionnement hors connexion (liste générée par tools/precache.mjs)
manifest.webmanifest  nom, icônes et couleurs de l'application installée
icons/                icône de l'application (SVG et PNG)
js/engine2.js         moteur à deux spins (matrice densité 4×4, isochromats, gradients, FID)
js/ch/*.js            un fichier par chapitre : texte (HTML), dessins, équations vivantes
tests/                tests physiques du moteur (npm test)
vendor/katex/         KaTeX (MIT) embarqué : fonctionne hors ligne
```

Ajouter un chapitre : créer `js/ch/xxx.js` sur le modèle des autres (objet avec `id`, `nav`, `html`, `init`, `draw`, `tick`) et l'ajouter à la liste `CH` de `js/app.js`. Dans les textes, `{{ch:id}}` est remplacé par le numéro du chapitre correspondant.

## Options

Dans le menu des chapitres, section **Options** : thème **Auto** (celui du système), **Clair** ou **Sombre**, et taille du texte **Normal** ou **Grand**. Le bouton ☀/☾ de la barre du haut bascule directement entre clair et sombre. Les choix sont gardés dans le navigateur.

## Page d'accueil et progression

L'application s'ouvre sur une page d'accueil : **Reprendre là où tu t'es arrêté** ramène au dernier chapitre ouvert, à l'endroit exact du texte ; dessous, le plan du cours avec une phrase par chapitre et l'état de lecture (● commencé, ✓ lu). La progression est gardée dans le navigateur de l'appareil et peut être effacée depuis l'accueil. On y revient par le titre « RMN Visuelle » ou par « ⌂ Accueil » dans le menu des chapitres.

## Installer l'application (téléphone ou ordinateur)

RMN Visuelle s'installe comme une application, avec son icône, en plein écran, et fonctionne **hors connexion** après la première visite :

- **Android, Chrome ou Edge sur ordinateur** : bouton **Installer** en haut à droite, ou icône d'installation dans la barre d'adresse ;
- **iPhone, iPad** : dans Safari, bouton Partager → **Sur l'écran d'accueil** ;
- **Safari sur Mac** : Fichier → **Ajouter au Dock**.

Le menu des chapitres contient aussi « Installer l'application », avec ces instructions. Quand le site change, l'application propose « Nouvelle version disponible – Recharger ».

Pour les développeurs : `npm test` vérifie le moteur et l'application installable ; `npm run test:navigateur` ouvre les 19 vues dans Chromium et vérifie l'affichage, l'accessibilité (axe-core, thèmes clair et sombre) et les parcours principaux (première fois : `npm ci && npx playwright install chromium`). GitHub lance les deux à chaque envoi. Après avoir ajouté ou modifié un fichier, lancer `npm run precache` pour mettre à jour la liste des fichiers gardés hors connexion (`sw.js`). Un test le vérifie.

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

- **Impulsions** idéales et instantanées (pas d'erreur de B₁ ni d'effet d'offset pendant l'impulsion).
- **Deux spins au maximum** : ¹H–¹³C (CH) ou ¹H–¹H (AX) en couplage faible (Δν ≫ J) ; pas de CH₂, CH₃ ni de couplage fort dans les concepteurs (le couplage fort AB est traité à part, au chapitre sur le déplacement chimique).
- **Relaxation** de Bloch (T₁, T₂) ; pour deux spins, l'antiphase relaxe avec R₂ + R₁ du partenaire.
- **Cartes 2D** : méthode States, 64 incréments, apodisation cos², affichage en module ; le cyclage de phase s'applique aussi à la 2D.
- **Concepteur à un spin** : fréquences « réduites » (quelques Hz, délais de l'ordre de la seconde) pour que les rotations restent visibles ; la physique est la même à l'échelle réelle. Il utilise encore son propre simulateur, qui surestime d'environ 10 % le signal restant après une décroissance par inhomogénéité.

## Accessibilité

- Couleurs choisies pour rester distinctes en cas de daltonisme (inspirées de la palette d'Okabe et Ito) et contrastées (≥ 4,5) en thème clair comme en thème sombre, formules comprises.
- Chaque dessin a une description lue par les lecteurs d'écran ; les formules sont aussi rendues en MathML.
- Sur téléphone, les formules trop larges sont réduites puis repliées sur plusieurs lignes.

## Licence

MIT — voir `LICENSE`. KaTeX : licence MIT (`vendor/katex/LICENSE`).
