# Fiches de fonctionnalités tirées de la documentation Substance 3D

**Statut : PROPOSITION en entier**, à faire valider par Charles avant tout code. Date : 10 décembre 2026.

## La demande (DEMANDÉ, Charles, 10 décembre, transmise par la session principale)

> « Relancer la tâche pour la comparaison des fonctionnalités des logiciels Substance, en se basant sur les références
> d'Adobe, vu qu'on n'a pas l'interface. Si on se base juste sur la documentation, on peut travailler sur des
> fonctionnalités, c'est ça ? »

Oui : on reprend les **idées et le fonctionnement** décrits dans la documentation. Règle de base, transmise par la
session principale : on ne reprend **jamais** le code, les textes, les icônes, les matières ou préréglages fournis par
Adobe, ni leurs noms de marque, ni leur interface. Les moteurs viennent d'ArtCraft (MIT OR Apache-2.0) ou sont écrits par
nous ; l'interface est celle, figée, de l'Atelier.

## Références

- Comparaison et choix des 10 fonctions : `diamond/propositions/atelier-substance-comparaison.md` (commit `ff771a3`).
- Interface figée : `REFERENTIEL-UI.md` § 18 et `app/fonctionnalites/livree/espace-atelier.js` (tables `ATELIER_OUTILS`,
  `ATELIER_OPTIONS`, `ATELIER_MENUS`, `ATELIER_MENU_BANDEAU`), lus sur la branche `claude/atelier-interface-277916`
  @ `d265f2e`. Cette branche n'est pas encore fusionnée dans celle-ci.
- Moteurs : clones en lecture seule de `storytold/texturecraft` @ `e29ea4d` et `storytold/vectorcraft` @ `f12c652`.
  Chemins des fiches relatifs à chaque dépôt.
- Jeu : définitions de livrées du DLC Holland Style et matériau de cabine Scania R (ETS2 1.62, lus sans rien
  redistribuer) ; documentation officielle SCS `accessory_paint_job_data`, relayée par la session principale.
- Notre sortie au format du jeu : `diamond/fonctionnalites/livree/src/scs.rs` (lot L0, commit `3a8aa25`) : une DDS BC3 avec
  mipmaps par pièce, mode aérographe.

## Ordre conseillé pour coder

L'ordre suit trois idées : d'abord ce qui rend **toute** sortie juste (export), puis ce qui a sa place toute prête dans
l'interface figée, enfin ce qui demande un essai en jeu ou un changement de disposition (à décider par Charles).

| Ordre | Fiche | Place dans l'interface figée | Taille | Bloqué par |
|---|---|---|---|---|
| 1 | [F02 — Débord aux coutures](F02-debord-coutures.md) | aucune (export) | 1 lot | — |
| 2 | [F03 — Sortie ETS2 prête pour le jeu](F03-sortie-ets2.md) | fenêtre « Créer le mod .scs », Pièces | 1 lot | F02 |
| 3 | [F10 — Logo vectoriel net à la taille du template](F10-logo-vectoriel.md) | Fichier → « Importer un logo ou une image (SVG, PDF, PSD…)… » | 1 à 2 lots | — |
| 4 | [F01 — Décalcomanie avec copie en miroir](F01-decalcomanie-miroir.md) | outil Décalcomanie (K), options `decal`, bandeau 3D | 2 à 3 lots | moteur 3D (E1) |
| 5 | [F06 — Un calque pour la cabine et ses accessoires](F06-calque-toutes-pieces.md) | Pièces (case des accessoires peints), Calques | 1 à 2 lots | F01, F03 |
| 6 | [F04 — Masques par pièce](F04-masques-par-piece.md) | Sélection → « Sélectionner la pièce », panneau Pièces | 2 lots | données `tch-livree` (I6) |
| 7 | [F05 — Projection à plat et pochoir](F05-projection-pochoir.md) | options `decal` et `peinture` | 1 à 2 lots | F01 ; **PROPOSITION de disposition** |
| 8 | [F09 — Dégradé qui suit le camion en 3D](F09-degrade-3d.md) | outil Dégradé (D) | 1 à 2 lots | **PROPOSITION de disposition** |
| 9 | [F07 — Livrée aux couleurs choisies en jeu](F07-couleurs-en-jeu.md) | fenêtre « Créer le mod .scs », Calques | 2 lots | essai en jeu (I2) ; **PROPOSITION de disposition** |
| 10 | [F08 — Modèle de livrée de VTC](F08-modele-vtc.md) | Fichier → « Nouveau projet de livrée… », « Format du projet… » | 3 lots ou plus | projet enregistré ; **PROPOSITION de disposition** |

Taille : un lot = un commit testé (`npm test`, `cargo test --workspace`), comme le reste de la Diamond. Estimation à la
louche, sans mesure : elle dépend surtout de l'inconnue E1.

F10 passe avant F01 (relecture `ux-researcher`) : il n'est bloqué par rien et donne un gain visible tout de suite, alors
que F01 est le plus gros lot et dépend de l'inconnue E1. Mesurer I6 tôt (avant F04), car remplir une partie du camion d'un
clic est très attendu.

**Changements de disposition** (aucun n'est fait ; à décider par Charles) : F05 (réglage « Projection », réglage
« Pochoir », choix d'un motif pour le Remplissage), F09 (Dégradé en mode 3D, ou un réglage « Suivre le camion » : les deux
changent la disposition), F07 (choix du mode de couleur dans la fenêtre du
mod, trois couleurs dans Calques), F08 (commandes « Exposer dans le modèle » et « Enregistrer comme modèle de VTC », réglages exposés dans Propriétés). Chaque fiche dit exactement quoi.

## Règles communes à toutes les fiches (PROPOSITION)

- **Annuler** : chaque action d'une fiche (pose, remplissage, dégradé, masque) doit pouvoir s'annuler et se rétablir
  (Édition → Annuler / Rétablir, Ctrl + Z / Ctrl + Y, panneau Historique : tous déjà à leur place, encore `nr`). Prérequis
  de F01 et des suivantes ; aucun critère n'est accepté si l'action ne s'annule pas.
- **Message dans la zone d'état** (`role="status"`, § 18.7) après chaque action : ce qui a été fait, ou pourquoi rien
  ne s'est passé.
- **Vocabulaire** : dans ces fiches, une **pièce** est une texture du mod (la cabine, ou un accessoire à texture propre,
  panneau Pièces) ; une **partie** est un morceau d'une pièce (porte, toit, calandre). L'interface figée emploie « pièce »
  pour les deux (« Sélectionner la pièce », « Toute la pièce ») : risque de confusion relevé par `ux-researcher`. Changer
  ces libellés est un changement de l'interface figée : PROPOSITION à Charles, non faite.

## Inconnues communes

- **E1. Le moteur de peinture 3D derrière une interface web.** TextureCraft peint sur la carte graphique par wgpu
  (`crates/render/`, shaders WGSL). L'option A (VALIDÉE) garde l'interface en web et met les moteurs en Rust derrière.
  Deux voies, à départager par un essai court : (a) TextureCraft calcule côté Rust et renvoie la zone modifiée de la
  texture à la vue WebGL ; (b) on réécrit la projection en WebGL dans `vue3d.js`, avec la logique (cadres, miroir) reprise
  des fichiers Rust. Le test de fluidité de la toile (`diamond/propositions/atelier-test-toile.md`) donne une première
  mesure côté web.
- **E2. Le projet de livrée** (« Enregistrer le projet », `nr` aujourd'hui) n'existe pas encore : les calques, décalques et
  réglages doivent être gardés quelque part. Plusieurs fiches en dépendent (F01, F06, F08).
- Inconnues du jeu reprises de la comparaison : I1 (transparence en aérographe), I2 (masque de couleurs dans un mod),
  I3 (paillettes), I5 (couleur exacte), I6 (pièces et carte d'ID), I12 (brillance par la texture de base).

## Relectures (10 décembre)

- **`ux-researcher`** : F10 avant F01 ; Annuler et message d'état exigés partout ; vocabulaire « pièce » / « partie » ;
  F01 (reprendre ou supprimer une décalcomanie, avertir pour I8, symétries synchronisées) ; F04 (Baguette seulement en
  Peinture) ; F06 (contradiction sur l'affichage levée, pièces touchées annoncées) ; F09 (parcours selon la variante) ;
  F05 (choix d'un motif : changement de disposition de plus) ; F08 (entrée « Enregistrer comme modèle de VTC… » à créer) ;
  F10 (PSD hors fiche) ; F03 et F07 (critères plus précis). Tout est intégré.
- **`gardien-brief-app`** : CONFORME ; deux écarts mineurs corrigés (F01 : touches + et − seulement quand le cadre a le
  focus ; F04 : la commande de menu puis un clic sur la partie).
