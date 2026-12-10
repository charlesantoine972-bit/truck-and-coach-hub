# F04 — Masques par pièce

**PROPOSITION.** Ordre conseillé : 6. Idée tirée de Painter : « masque de géométrie » (un calque ne s'applique qu'aux
morceaux du modèle choisis) et « masque par couleur d'ID » (choisir une zone par sa couleur dans une carte où chaque
morceau a la sienne).

## Pour le créateur

Peindre ou remplir une seule partie du camion (toit, portes, calandre, bas de caisse) d'un clic, sans déborder, sans
avoir à repérer ses contours dans le patron.

## Parcours

1. Sélection → « Sélectionner la pièce » puis clic sur une partie (en 3D ou sur le patron) ; ou, en mode Peinture
   seulement, clic avec la Baguette magique sur le patron. La partie est sélectionnée et nommée dans la zone d'état.
2. Remplissage (G), option « Toute la pièce » ; ou pinceau : la peinture reste dans la sélection.
3. Calque → « Ajouter un masque de calque » : la sélection devient le masque du calque, modifiable ensuite.

## Place dans l'interface figée

Menu Sélection → « Sélectionner la pièce » ; outil Remplissage (G), option « Toute la pièce » ; menu Calque → « Ajouter un
masque de calque » ; Baguette magique (W). Tout est déjà là (`nr`). **Pas de changement de disposition** ; le mot « pièce » de ces libellés désigne ici une **partie** (voir le vocabulaire du
README, PROPOSITION de libellé à Charles).

## Moteur

- **Existe** (TextureCraft) : `crates/render/src/gpu_composite/geometry_masks.rs` (masque par morceau du modèle),
  `crates/core/src/color_selection.rs` et `crates/engine/src/color_selection_cmds.rs` (masque par couleur d'ID),
  `crates/core/src/bake/id_color_generator.rs` (carte d'ID : une couleur par morceau), `crates/engine/src/fill_mode.rs`
  (remplir un îlot UV ou un morceau).
- **Existe** (Diamond) : `tch-livree` lit les pièces peintes et leurs parties (`.pmd` / `.pmg`) ; le format `.tch3d`
  (version 1) ne garde que des groupes « peint », « accessoire », « verre ».
- **À écrire** : `.tch3d` version 2 avec un identifiant de partie par groupe (nom de la partie du modèle quand il existe,
  sinon îlots UV connexes) ; la carte d'ID à la taille de la pièce ; la sélection par partie dans la vue 3D et sur la toile.
- **Jeu** : rien de nouveau dans le mod ; le résultat est cuit dans la texture de couleur.

## Critères d'acceptation

1. Sur trois cabines (Volvo FH6, Scania R, DAF XG), « Sélectionner la pièce » sur la porte ne prend que la porte, ou le
   plus petit ensemble que le modèle permet (noté par cabine).
2. Un remplissage « Toute la pièce » ne déborde pas d'un pixel hors de la partie choisie, débord aux coutures (F02) mis à
   part.
3. Le masque garde la forme après changement de taille de la texture.
4. Ctrl + Z annule le remplissage et la sélection.
5. Clavier : la partie sélectionnée est annoncée par son nom (« porte gauche », ou « partie 3 » si le modèle ne la nomme
   pas).

## Estimation et inconnues

2 lots. Inconnue **I6** : les modèles SCS découpent-ils la cabine en parties utiles (portes, toit, calandre) ou en une
seule pièce ? Si c'est une seule pièce, les îlots UV connexes sont le repli, moins précis. À mesurer avec `tch-livree`
sur 3 cabines avant d'écrire.
