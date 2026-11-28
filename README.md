# RMN Visuelle — séquences d'impulsions expliquées

Simulateur pédagogique pour **comprendre** les séquences d'impulsions RMN et **en concevoir** de nouvelles, directement dans le navigateur.

Chaque séquence est simulée exactement (matrice densité d'un système de deux spins ½ sur 64 isochromats) puis expliquée de trois façons :

| Vue | Ce qu'elle montre |
|---|---|
| **Sphère de Bloch animée** | aimantation nette, composantes α/β du couplage J (les « deux vecteurs » des dessins d'INEPT), éventail des isochromats (T2*, gradients), axe B₁ pendant les impulsions |
| **Opérateurs produits** | l'état (I<sub>x</sub>, 2I<sub>x</sub>S<sub>z</sub>, 2I<sub>z</sub>S<sub>z</sub>…) avant/après chaque élément, avec sa signification physique |
| **Diagnostic automatique** | échos détectés et ce qu'ils refocalisent, transferts de polarisation, chemins de cohérence sélectionnés par les gradients, pertes par relaxation, **pourquoi un signal est nul**, délais optimaux |

## Fonctionnalités

- **Mode « Apprendre »** : une étape à la fois, texte simple, sphères de Bloch (une par noyau), FID qui se construit pendant l'acquisition puis spectre.
- **Bibliothèque** inspirée des programmes Bruker : `zg`, `zg30`, écho de Hahn, `t1ir`, `cpmg` (et CP avec erreur d'impulsion), gradients, `ineptnd`, `ineptrd`, HSQC, `cosyqf`, `cosygpqf`, `noesyph`.
- **Éditeur de séquences** : impulsions (angle, phase, canal ¹H / X / simultanées), délais en ms ou en fonction de J (`1/(4J)`), gradients, période t₁, acquisition (découplage, phase du récepteur).
- **Systèmes de spins** : ¹H isolé, deux ¹H couplés (AX), ¹H–X (¹³C, ¹⁵N, ³¹P, ¹⁹F). Offsets, J, T1/T2, NOE (σ), inhomogénéités B₀/B₁, erreur de calibration, scans préalables.
- **Spectres** 1D (réel/imaginaire/module, normalisé à une 90° directe) et **2D** (méthode States).
- **Optimisation des délais** : courbe signal = f(délai) pour chaque délai (délais de même nom variés ensemble).
- **Export** d'un squelette de pulprog Bruker (pédagogique, non testé sur spectromètre).
- **Théorie** (13 chapitres, équations KaTeX) : Zeeman, Bloch, matrice densité, opérateurs produits, échos, INEPT, cohérences/gradients, 2D, lecture d'un pulprog — avec liens vers le simulateur.
- Sauvegarde locale, import/export JSON, **lien de partage** contenant toute la séquence.

## Lancer en local

Aucune dépendance, aucune compilation. Les modules ES exigent un petit serveur :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Tests du moteur physique (Node ≥ 18) :

```bash
npm test
```

## Publier sur GitHub Pages

1. Pousser ce dossier sur un dépôt GitHub.
2. *Settings → Pages → Build and deployment → Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. L'application est servie à `https://<utilisateur>.github.io/<dépôt>/`.

## Architecture

```
index.html          interface (3 onglets)
css/style.css
js/engine.js        moteur : matrice densité 4×4, impulsions, évolution, relaxation,
                    gradients, FID, FFT, spectre 2D, balayage de délais
js/sequences.js     bibliothèque de séquences + textes explicatifs
js/explain.js       explications par événement et diagnostic global
js/bloch.js         rendu 3D de la sphère de Bloch (canvas)
js/diagram.js       diagramme de séquence (SVG)
js/bruker.js        export pulprog
js/theory.js        chapitres de théorie
js/app.js           interface, animation, éditeur, stockage
tests/              tests physiques (INEPT ×4, échos, gradients, T1, COSY, HSQC…)
vendor/katex/       KaTeX (MIT) embarqué pour un fonctionnement hors ligne
```

### Modèle physique

- Base |αα⟩, |αβ⟩, |βα⟩, |ββ⟩ ; σ<sub>eq</sub> = I<sub>z</sub> + (γ<sub>S</sub>/γ<sub>H</sub>) S<sub>z</sub>.
- Impulsions : rotations exactes exp[−iθ(cos φ I<sub>x</sub> + sin φ I<sub>y</sub>)], instantanées.
- Évolution libre : H = 2π(ν<sub>I</sub>I<sub>z</sub> + ν<sub>S</sub>S<sub>z</sub> + J I<sub>z</sub>S<sub>z</sub>) (couplage faible).
- Relaxation : chaque facteur d'un opérateur produit relaxe avec le T1 ou T2 de son spin ; σ couple I<sub>z</sub> et S<sub>z</sub>.
- Gradients : phase ∝ position × γ × (ordre de cohérence) sur 64 tranches.

### Limites (pistes d'évolution)

Impulsions sélectives/hors résonance, couplage fort, systèmes à > 2 spins (DEPT, CH₂/CH₃), spin-lock (TOCSY/ROESY), échange chimique, bruit et cyclage de phase ne sont pas modélisés.

## Licence

MIT — voir `LICENSE`. KaTeX : licence MIT (`vendor/katex/LICENSE`).
