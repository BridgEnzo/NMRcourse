# RMN Visuelle — cours interactif de RMN

Une application web pour **comprendre la RMN par l'image**, pensée pour des étudiants de master : chaque équation est reliée au dessin qu'elle décrit. On bouge un curseur, les nombres changent dans la formule et le dessin bouge en même temps. Les couleurs sont les mêmes partout : x en rouge, y en vert, z en bleu.

## Les 12 chapitres

| # | Chapitre | Ce qu'on voit et manipule |
|---|---|---|
| 1 | Spin & Zeeman | niveaux d'énergie en fonction de B₀, loi de Boltzmann, excès de population, ν₀ = γB₀/2π pour ¹H, ¹³C, ¹⁵N, ¹⁹F, ³¹P |
| 2 | Impulsion | rotation θ = 2πν₁t_p, cos θ et sin θ sur le cercle, matrice de rotation chiffrée, calibration de p1 |
| 3 | Précession & FID | un cercle qui tourne projeté en Mₓ(t) = cos et Mᵧ(t) = sin, enveloppe T₂, Euler, détection en quadrature |
| 4 | Transformée de Fourier | « enroulement » de s(t)e^(−i2πft), aire sous cos·cos, construction du spectre, lorentzienne et largeur 1/(πT₂) |
| 5 | Relaxation & Bloch | équations de Bloch, spirale de retour à l'équilibre, inversion-récupération, annulation à T₁ ln 2 |
| 6 | Écho de spin | isochromats en éventail, retournement par la 180°, écho à 2τ, T₂ contre T₂*, tableau de ce qui est refocalisé |
| 7 | Couplage J | composantes α/β, battements cos(πJt), doublet, passage en phase → antiphase |
| 8 | Matrice densité | populations et cohérences d'un spin ½, phaseurs complexes, Tr(σI), ordre de cohérence |
| 9 | Opérateurs produits | le couplage comme rotation dans le plan (Iₓ, 2IᵧS_z), lien avec les vecteurs α/β et le spectre |
| 10 | INEPT | la séquence étape par étape sur ¹H et ¹³C, règle d'opérateur produit à chaque étape, gain (γH/γC)·sin(2πJτ) |
| 11 | RMN 2D | FID incrémentés, interférogramme en cosinus, carte 2D, pics diagonaux et croisés, COSY/NOESY/HSQC |
| 12 | Construire une séquence | assemblage de blocs (impulsions, délais, acquisition) : équation du bloc en cours, sphère avec isochromats, FID, spectre, explication bloc par bloc et diagnostic |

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
3. L'application est servie à `https://<utilisateur>.github.io/<dépôt>/`. Chaque chapitre a son adresse : `…/#fourier`, `…/#inept`, etc.

## Structure

```
index.html            page unique
css/app.css           styles (thème clair et sombre)
js/app.js             navigation entre chapitres, boucle d'animation
js/core.js            outils communs : couleurs, KaTeX, sphère de Bloch, graphiques, curseurs
js/ch/NN-nom.js       un fichier par chapitre : texte (HTML), dessins, équations vivantes
vendor/katex/         KaTeX (MIT) embarqué : fonctionne hors ligne
```

Ajouter un chapitre : créer `js/ch/13-xxx.js` sur le modèle des autres (objet avec `id`, `nav`, `html`, `init`, `draw`, `tick`) et l'ajouter à la liste `CH` de `js/app.js`.

## Modèle physique et limites

Impulsions idéales et instantanées ; deux spins faiblement couplés au maximum ; relaxation de Bloch. Dans le constructeur de séquences, les fréquences sont « réduites » (quelques Hz, délais de l'ordre de la seconde) pour que les rotations restent visibles ; la physique est identique à l'échelle réelle.

## Licence

MIT — voir `LICENSE`. KaTeX : licence MIT (`vendor/katex/LICENSE`).
