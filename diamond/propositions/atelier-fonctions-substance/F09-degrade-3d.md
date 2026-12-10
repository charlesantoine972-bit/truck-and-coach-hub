# F09 — Dégradé qui suit le camion en 3D

**PROPOSITION.** Ordre conseillé : 8. Idée tirée des générateurs de Painter « dégradé linéaire 3D » et « position » : un
dégradé calculé selon la place de chaque point dans l'espace, pas selon le patron.

## Pour le créateur

Un fondu de couleur (de l'avant vers l'arrière, du bas vers le haut) qui reste continu sur tout le camion, même quand le
patron est découpé en morceaux dans tous les sens.

## Parcours

1. Outil **Dégradé (D)**, deux couleurs (panneau Couleur).
2. Réglage **Suivre le camion en 3D** coché.
3. Variante (a), outil en mode 3D : glisser sur le camion dans la vue 3D. Variante (b), outil en Dessin ou Peinture :
   choisir un sens dans le réglage (avant → arrière, bas → haut, gauche → droite) et voir le résultat dans la seconde vue
   (3D).
4. Le dégradé apparaît continu dans la vue 3D ; la toile montre comment il tombe sur le patron. Ctrl + Z l'annule ;
   la zone d'état dit le sens choisi.

## Place dans l'interface figée

Outil `degrade` (D) : aujourd'hui modes `dessin peinture` seulement, options `remplissage` (Tolérance, Opacité, Toute la
pièce). **Changement de disposition nécessaire — PROPOSITION à Charles, non faite**, au choix :
- (a) ajouter le mode `3d` à l'outil Dégradé dans `ATELIER_OUTILS` ;
- (b) ou ajouter un réglage « Suivre le camion en 3D » aux options de l'outil Dégradé (en Dessin et Peinture, avec la
  vue 3D en seconde vue pour voir le résultat).
Les deux variantes changent la disposition ; la (b) ne touche pas la colonne d'outils, mais ajoute un réglage.

## Moteur

- **Existe** (TextureCraft) : `crates/core/src/layer.rs` (`GeneratorKind::ThreeDLinearGradient` et générateurs de
  distance 3D) ; carte de position `crates/bake/src/map/position_projection.rs`, `crates/core/src/bake/position_settings.rs`.
- **À écrire** : la carte de position de chaque pièce (pour chaque pixel du patron, le point 3D correspondant), calculée
  une fois depuis le `.tch3d` ; le dégradé = couleur selon la projection de ce point sur le sens choisi. Calcul simple, sur
  le processeur ou en WebGL.
- **Jeu** : cuit dans la texture de couleur. Combiné à F06, le dégradé continue sur les accessoires.

## Critères d'acceptation

1. Sur une Volvo FH6, un dégradé avant → arrière ne montre aucune marche de couleur entre deux morceaux voisins du patron,
   dans la vue 3D (écart de couleur au raccord inférieur à 2 niveaux sur 255).
2. Le même réglage donne le même dégradé sur la cabine et les jupes (avec F06).
3. Les pixels hors des pièces (débord F02 mis à part) ne sont pas touchés.

## Estimation et inconnues

1 à 2 lots, après la décision de disposition. Inconnue : pièces à UV partagés (I8) : un pixel partagé par deux endroits du
camion ne peut avoir qu'une couleur ; le dégradé y prend celle du premier endroit (à signaler au créateur).
