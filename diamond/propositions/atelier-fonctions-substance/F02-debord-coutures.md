# F02 — Débord aux coutures

**PROPOSITION.** Ordre conseillé : 1. Idée tirée de la documentation de Painter (remplissage des bords d'îlots UV à
l'export, « infini » ou limité).

## Pour le créateur

La couleur de chaque morceau du patron déborde de quelques pixels au-delà de son bord, pour qu'aucun liseré clair ou
foncé n'apparaisse aux coutures de la carrosserie, de près comme de loin dans le jeu.

## Parcours

Rien à faire : c'est automatique à chaque sortie (« Exporter le template (PNG)… », « Exporter tout le véhicule (PNG)… »,
« Créer le mod .scs… »). Le créateur voit seulement, dans la fenêtre du mod, la ligne de résumé dire « bords des pièces
prolongés ». En mode Dessin et Peinture, rien ne change à l'écran : la toile montre ce qu'il a peint.

## Place dans l'interface figée

Aucune nouvelle commande. Résumé dans la fenêtre « Créer le mod .scs » (`#livreeModResume`, déjà là). Le réglage de
largeur reste interne (pas d'option visible). **Pas de changement de disposition.**

## Moteur

- **Existe** (TextureCraft) : `crates/texel/src/dilate.rs` — `DilationMap::new(couverts, largeur, hauteur, distance_max)`
  calcule une fois, pour un patron, quel pixel couvert copier dans chaque pixel vide ; `apply` remplit une image RGBA. Code
  Rust pur (sans carte graphique), petit, reprenable tel quel avec ses crédits.
- **À écrire** :
  - la carte des pixels couverts : remplir les triangles UV des groupes peints du modèle `.tch3d` (déjà écrit par
    `tch-livree --3d`) à la taille de la texture ; ou la tirer du template PNG (pixels des pièces) ;
  - l'appel dans `diamond/fonctionnalites/livree/src/scs.rs` juste avant `dds(…)` (fonction existante), et dans l'export
    PNG ;
  - distance : « jusqu'au voisin » (comme le mode infini de la doc) pour le DDS, car les mipmaps mélangent des pixels de
    plus en plus loin.
- **Jeu** : en aérographe, la texture est lue telle quelle par pièce (une DDS BC3 par pièce dans L0) ; les mipmaps du jeu
  font apparaître le fond des zones vides si elles ne sont pas remplies. La DDS du DLC lue est en BC1 sRGB avec mipmaps.

## Critères d'acceptation

1. Sur une image d'essai rouge sur fond transparent, après débord, aucun pixel du fond n'est transparent ni noir à moins
   de N pixels d'un bord de pièce (test Rust sur un patron fabriqué de deux triangles).
2. Les pixels couverts sont identiques octet par octet avant et après (test).
3. Les mipmaps de la DDS écrite par L0 n'ont plus de liseré : au niveau 3, la couleur moyenne d'un îlot rouge reste rouge
   (test sur la DDS décodée).
4. Temps ajouté pour un template 4096 × 4096 : mesuré et noté ; la carte des pixels couverts est calculée une fois par
   pièce.
5. En jeu (Charles) : aucune ligne visible aux coutures du toit et des portes d'une cabine Volvo FH6, de près et à 50 m.

## Estimation et inconnues

1 lot. Inconnue : les accessoires qui partagent la texture de la cabine (drapeau « accessoire » dans `.tch3d`) doivent
compter comme pixels couverts (sinon on écrase leur peinture) : à vérifier sur deux cabines (inconnue 3 de l'inventaire).
