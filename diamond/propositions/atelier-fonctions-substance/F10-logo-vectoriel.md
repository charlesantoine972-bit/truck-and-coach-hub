# F10 — Logo vectoriel net à la taille du template

**PROPOSITION.** Ordre conseillé : 4. Idée tirée de Painter (une image vectorielle SVG ou AI se charge comme une image et
reste redessinée à la résolution voulue, sans perte, tant que le fichier source ne change pas).

## Pour le créateur

Importer le logo de sa VTC en SVG (ou PDF) et qu'il reste parfaitement net, quelle que soit la taille où on le pose sur
le camion, jusqu'à 4096 pixels.

## Parcours

1. Fichier → « Importer un logo ou une image (SVG, PDF, PSD…)… ».
2. Choix du fichier. Le logo arrive comme calque (Dessin, Peinture) ou comme image de décalcomanie (3D, avec F01).
3. Quand on le grandit, il est redessiné à la nouvelle taille (pas d'escaliers). Le panneau Propriétés montre « vectoriel,
   redessiné à la taille ».
4. À la sortie (F03), il est rendu une dernière fois à la taille exacte de la pièce.

## Place dans l'interface figée

Menu Fichier → « Importer un logo ou une image (SVG, PDF, PSD…)… » (déjà là, `nr`) ; panneau Calques ; panneau
Propriétés. **Pas de changement de disposition.**

## Moteur

- **Existe** (VectorCraft, brique choisie en premier par l'option A) : lecture SVG `crates/svg/src/import.rs`,
  `crates/svg/src/import/importer.rs`, `crates/svg/src/import/convert.rs` (avec un budget de taille,
  `crates/svg/src/import/budget.rs`) ; dessin en pixels `crates/effects/src/raster.rs`, `crates/render/src/encode/png.rs` ;
  PDF : `crates/pdf/src/import.rs`. Rien de tel dans TextureCraft.
- **À écrire** : commande du pont « rendre ce SVG à L × H » (Rust → PNG RGBA), relue à chaque changement de taille et à
  l'export ; garde des limites (taille du fichier, nombre d'éléments, pas de lien externe ni de script dans le SVG).
- **Jeu** : rien de propre au vectoriel ; le logo finit en pixels dans la texture de couleur.

## Critères d'acceptation

1. Un SVG de logo rendu à 4096 px de large a des bords nets (pas de pixel en escalier : comparaison à un rendu de
   référence, écart borné).
2. Grandir le logo de 10 % à 100 % de la pièce le redessine (pas d'agrandissement de pixels).
3. Un SVG piégé (énorme, lien vers un fichier ou une adresse, script) est refusé avec une phrase claire, sans plantage ni
   accès réseau (tests).
4. Le PDF d'un logo d'une page s'importe de la même façon.
5. Le PSD, aussi annoncé par ce menu, n'est **pas** dans cette fiche : il vient de PhotoCraft (inventaire, espace
   Peinture). Tant qu'il n'est pas relié, choisir un PSD affiche « format pas encore relié » sans rien importer.
6. Les crédits de VectorCraft sont ajoutés à `THIRD_PARTY_NOTICES.txt`.

## Estimation et inconnues

1 à 2 lots. Inconnues : question déjà posée dans l'inventaire (les logos des VTC arrivent-ils en PNG ou en SVG ?) ; écarts
de rendu de VectorCraft sur des SVG réels (polices non vectorisées, filtres) : essayer 10 logos de VTC.
