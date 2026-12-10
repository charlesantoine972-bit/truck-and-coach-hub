# F06 — Un calque pour la cabine et ses accessoires

**PROPOSITION.** Ordre conseillé : 5. Idée tirée de « l'instanciation de calques » de Painter : un calque réglé une fois
s'applique à plusieurs textures, chacune avec son propre résultat selon sa forme.

## Pour le créateur

Une bande, une couleur de fond ou un logo posé en 3D se retrouve aussi sur les accessoires peints qui ont leur propre
texture (jupes, pare-soleil, déflecteurs), sans refaire le travail pièce par pièce.

## Parcours

1. Panneau Pièces : case « Montrer les accessoires peints (3D) » cochée (déjà là).
2. En 3D, le créateur peint ou pose une décalcomanie (F01) : le résultat tombe sur la cabine **et** sur les accessoires
   qui se trouvent sous le pinceau ou dans le cadre (la case sert seulement à les voir).
3. La zone d'état dit quelles pièces ont été touchées (« cabine, jupe gauche, jupe droite »).
4. La seconde vue (patron à plat) montre la pièce choisie dans le bandeau de contrôle (« Pièce ») ; changer de pièce
   montre le même calque sur son patron.
5. « Créer le mod .scs » écrit une texture par pièce, chacune avec sa part du calque (F03).

## Place dans l'interface figée

Panneau Pièces (case des accessoires peints, déjà reliée pour l'affichage), sélecteur « Pièce » du bandeau de contrôle,
panneau Calques. Le comportement par défaut (« un calque s'applique à toutes les pièces du véhicule touchées par le pinceau ou le cadre,
affichées ou non ») ne demande **aucune nouvelle commande**. Le panneau Pièces dit quelles pièces ont reçu de la peinture
(liste existante, « Livrées importées » et pièces du véhicule). **Pas de changement de disposition.**

*PROPOSITION de disposition, seulement si Charles veut pouvoir exclure une pièce d'un calque* : une entrée « Pièces
concernées… » dans le menu Calque. Non faite.

## Moteur

- **Existe** (TextureCraft) : calques d'instance `crates/engine/src/instance_cmds.rs`, `crates/core/src/layer.rs`
  (contenu partagé, un résultat par jeu de textures) ; masque de géométrie
  `crates/render/src/gpu_composite/geometry_masks.rs` (une pièce incluse ou non).
- **Existe** (Diamond) : `tch-livree` écrit un template et un modèle `.tch3d` par cabine et par accessoire à texture
  propre (`acc` dans `tch-pieces.json`) ; L0 écrit leurs `simple_paint_job_data`.
- **À écrire** : charger ensemble, dans la vue 3D, la cabine et ses accessoires à texture propre (aujourd'hui une pièce à la
  fois) ; rendre chaque calque dans chaque texture concernée ; l'index des pièces du projet (E2).
- **Jeu** : chaque accessoire à texture propre a son `paint_job_mask` ; la cabine a le sien. Un accessoire qui **partage**
  la texture de la cabine n'a rien à faire : il prend déjà la texture de la cabine.

## Critères d'acceptation

1. Une bande peinte en 3D sur une Volvo FH6 avec jupes latérales continue de la cabine aux jupes sans décalage visible
   dans la vue 3D.
2. Le mod écrit contient une DDS pour la cabine et une pour chaque accessoire touché, chacune à sa taille (F03).
3. Décocher « Montrer les accessoires peints » n'efface rien : les accessoires gardent leur part (le calque ne dépend pas
   de l'affichage).
4. En jeu (Charles) : la bande est continue entre la cabine et les jupes achetées au garage.

## Estimation et inconnues

1 à 2 lots, après F01 et F03. Inconnues : position exacte des accessoires par rapport à la cabine dans les modèles (les
modèles d'accessoires ont-ils leur propre origine ? `tch-livree` doit les placer comme le jeu) ; inconnue 3 de
l'inventaire (accessoires qui partagent la texture de la cabine).
