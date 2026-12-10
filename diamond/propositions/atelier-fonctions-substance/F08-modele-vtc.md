# F08 — Modèle de livrée de VTC

**PROPOSITION.** Ordre conseillé : 10. Idée tirée de Designer (une recette dont on n'expose que quelques réglages, publiée
pour d'autres) et des « matières intelligentes » de Painter (une pile de calques enregistrée, qui se repose sur un autre
modèle et s'y adapte).

## Pour le créateur

La VTC prépare sa livrée une fois et la partage en **modèle** ; un chauffeur l'ouvre, change seulement ce qui est permis
(couleurs, logo, son nom ou son numéro), choisit son camion, et obtient son mod sans rien redessiner.

## Parcours

**Côté VTC**
1. Livrée terminée. Sur un calque ou un réglage (couleur d'un calque, image d'une décalcomanie, texte), « Exposer dans le
   modèle » avec un nom (« Couleur principale », « Nom du chauffeur »).
2. Une commande « Enregistrer comme modèle de VTC… » (nouvelle, voir la place) : un fichier unique à partager.

**Côté chauffeur**
1. Fichier → « Nouveau projet de livrée… » → « Depuis un modèle de VTC » → le fichier reçu.
2. Choix du véhicule (bandeau de contrôle) ; le panneau Propriétés n'affiche que les réglages exposés.
3. « Créer le mod .scs ».

## Place dans l'interface figée

Fichier → « Nouveau projet de livrée… » (déjà là, `nr`), panneau Propriétés. « Format du projet… » ne convient pas (il
règle le format, il n'enregistre pas). **Changement de disposition nécessaire — PROPOSITION à Charles, non faite** : une
entrée « Enregistrer comme modèle de VTC… » dans le menu Fichier, la commande « Exposer dans le modèle » (menu Calque ou
Propriétés) et une partie « Réglages du modèle » dans le panneau Propriétés.

## Moteur

- **Existe** (TextureCraft, idée et format à étudier) : bibliothèque de matières et masques enregistrés
  `crates/engine/src/material_lib.rs`, `crates/engine/src/smart_masks.rs` (« Create smart material » : une pile de calques
  sauvée, pixels et images compris) ; entrées exposées des matières MaterialCraft, lues par `crates/formats/src/mcmat.rs`.
- **À écrire** : le projet de livrée (E2) ; le format du modèle (fichier unique, liste des réglages exposés, calques
  posés en 3D plutôt qu'en pixels pour qu'ils se reposent sur un autre camion) ; la relecture sûre d'un fichier venu
  d'ailleurs (taille, contenu, aucun chemin ni lien extérieur).
- **Jeu** : comme F01, F03 et F06 ; rien de nouveau dans le mod.

## Critères d'acceptation

1. Un modèle fait sur une Volvo FH6 se rouvre sur une Scania R : les décalcomanies posées en 3D retombent aux mêmes
   endroits relatifs (portes, flancs), signalées quand elles ne tombent pas sur la carrosserie.
2. Le chauffeur ne voit et ne change que les réglages exposés ; le reste est verrouillé.
3. Un fichier de modèle abîmé ou piégé est refusé avec une phrase claire (tests).
4. Le mod produit par le chauffeur passe les mêmes contrôles que F03.

## Estimation et inconnues

3 lots ou plus, en dernier. Inconnues : E2 (format du projet) ; transposer une livrée d'un camion à l'autre (besoin
signalé par `ux-researcher` : « une même livrée sur plusieurs camions ») est le cœur du risque ; intérêt réel des VTC (à
demander au sondage de l'inventaire).
