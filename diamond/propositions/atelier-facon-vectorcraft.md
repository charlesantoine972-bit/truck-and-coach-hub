# Atelier livrée façon VectorCraft : faisabilité, effort, lots

**Statut : PROPOSITION**, 11 décembre 2026. Rien n'est codé dans l'appli. La consigne de la maquette est VALIDÉE (ci-dessous) ; le plan par lots reste à valider avant tout code.

Maquette interactive (canevas privé, bouton Lecture) : <https://claude.ai/artifact/Q39zxiceHedj4CBeL54jLH>
Annexe : arbre complet des menus de VectorCraft et état de chaque entrée, `atelier-menus-vectorcraft.md`.

## 1. La demande

Charles rouvre l'interface de l'Atelier, figée le 10 décembre (`REFERENTIEL-UI.md` § 18). Ses mots, abrégés :

- « pour la barre de menu, je la veux un peu comme sur les logiciels Adobe. La barre contextuelle permet d'être soit masquée soit pas masquée et d'être déplacée surtout. Et quand elle est fermée, elle disparaît de la vue. Pour les outils, c'est parfait. »
- « affichage, dans fenêtre […] reprendre le truc de calque et le mettre sur l'application […] Est-ce que c'est possible de reprendre les outils et l'interface de VectorCraft ? Vraiment avoir la même présentation, mais en HTML. »
- « Je sais que précédemment on avait dit qu'elle était bloquée, mais à l'usage je me rends compte qu'il y a des problématiques. »
- Reprendre toutes les entrées des menus (« vu que c'est que du texte rattaché à des fonctionnalités et que l'application est libre ») ; « J'aime bien ».
- « elle est redivisible mais pas masquable » (la seconde vue, Aperçu 3D : doit aussi se replier, se masquer et se rouvrir).
- Décrire l'interface dans un fichier de configuration (disposition retenue, dispositions toutes faites) : « idée. […] J'aime bien ».
- « qu'elle prenne l'entièreté […] tout ce qui est présentation de la roue chromatique. On prend la majorité des trucs qui peuvent nous servir. Comme ça, on a une interface à nous, mais qui est quand même assez correcte. »

**Consigne de la maquette, VALIDÉE par Charles** (réponse « Oui, relance » à la reformulation de la session de pilotage, 11 décembre) :

- garder la présentation de VectorCraft : densité, police plus petite, organisation, menus complets, panneaux, roue chromatique, nuancier, barre contextuelle déplaçable et masquable, panneaux ancrables ou flottants, aperçu 3D repliable ; garder tout ce qui sert à une livrée ; n'adapter que là où c'est nécessaire ;
- l'Atelier a **son propre langage visuel**, plus doux et plus dense que le reste de l'appli ; le reste de l'appli ne bouge pas (« un langage un peu plus doux que sur l'application générale, ça fait du bien […] si on modifie trop, ça sert à quoi d'avoir pris une base ? […] si finalement la police en plus petit me plaît, c'est aussi pour tester. ») ;
- seuls minimums : cibles d'au moins 24 px ; contraste 4,5:1 (texte) et 3:1 (bordures utiles) ; tout au clavier, y compris ancrer ou déplacer un panneau par menu ;
- une seule base d'interface pour les modes Dessin, Peinture, 3D, Matières : seuls les outils changent ;
- « Rétablir la disposition » toujours disponible ; le fichier de disposition peut venir dans un second temps ;
- « Voir en 3D » et « Créer le mod » restent en évidence.

## 2. Réponse : possible

On peut avoir la même présentation que VectorCraft, refaite en HTML / CSS / JS dans la WebView, avec les moteurs Rust déjà branchés derrière (option A du 10 décembre, inchangée).

- **L'interface egui ne peut pas tourner dans la WebView** : egui dessine seul dans une fenêtre native (ou un canevas WebGL en WebAssembly), sans HTML ni composants accessibles. On **refait** la présentation, on ne copie pas l'interface.
- **Licence** : code MIT OR Apache-2.0 : on peut reprendre la disposition, la structure des menus, les noms des commandes, et même leurs libellés français (`crates/ui-egui/src/i18n/fr.tsv`, même licence), en gardant l'avis de licence. **Interdits** (`docs/brand/LICENSE-brand.txt`, `NOTICE`) : le nom et les logos ArtCraft / VectorCraft dans l'interface, et toute présentation qui laisserait croire que l'Atelier *est* VectorCraft. Permis dans Crédits : « fondé sur VectorCraft de l'équipe ArtCraft ». Les entrées d'aide de marque (site, Discord, GitHub, « À propos ») ne se reprennent pas.
- **Fonctions** : chaque entrée de menu de VectorCraft est un texte relié à un identifiant de commande ; le pont de l'Atelier exécute déjà ces commandes par identifiant (`diamond/fonctionnalites/atelier-dessin/src/lib.rs`, `commande()` → `session.execute`, liste blanche `COMMANDES`). Sur **442 entrées** : **205** se branchent telles quelles, **59** ont le moteur prêt mais une fenêtre de réglages à refaire en HTML, **172** vivent dans le code egui et sont à réécrire (surtout Fenêtre et Affichage, qui sont l'interface elle-même). Détail entrée par entrée dans l'annexe.
- Aucun code GPL n'est repris.

## 3. Ce que VectorCraft propose (étude du code, `f12c652`)

Lecture de `crates/ui-egui/src` ; la géométrie fine (tailles, dessin des onglets et de la roue) est dans le dépôt `craft-libs` (`color-ui`), non lu. VectorCraft n'a pas été lancé : pas de capture.

| Partie | Dans VectorCraft | Pour une livrée |
|---|---|---|
| Barre de l'appli | Menus Fichier, Édition, Objet, Texte, Sélection, Effet, Affichage, Fenêtre, Aide ; à droite, sélecteur d'espace de travail | **Gardé** ; « Calque » de l'Atelier ajouté (VALIDÉ § 18.2) |
| Fenêtre | Espaces de travail (10 prédéfinis, enregistrés, réinitialiser), barres (Contrôle, Barre de tâches contextuelle, Outils), une coche par panneau (~45) | **Gardé** pour nos barres et panneaux ; les ~45 autres dans « Autres panneaux et commandes » (filtrés) |
| Outils | Colonne à gauche, sous-outils en menu volant | **Inchangé** : nos 18 outils (Charles : « parfait ») |
| Barre Contrôle (options de l'outil) | En haut, en bas ou flottante ; fermée, elle n'est plus dessinée | **Gardé** (haut / bas / masquée) |
| Barre de tâches contextuelle | Sous la sélection, contenu selon ce qui est choisi (texte, groupe, tracé, image…), poignée qui la décale, « Épingler la position », « Remettre la barre à sa place », « Masquer la barre », actions cochables | **Gardé**, contenu adapté à la livrée ; elle n'est jamais posée sur la sélection |
| Panneaux | Colonne d'icônes + colonne de groupes à onglets ; ancrer, détacher, replier, réduire en icônes ; disposition enregistrée | **Gardé** (groupes à onglets, menu ≡ de groupe pour tout faire au clavier) |
| Couleur | Proxy fond / contour (échanger, aucun), curseurs par modèle, spectre, hex, récentes ; panneau **Roue chromatique** (anneau de teinte autour d'un carré) ; sélecteur en fenêtre | **Gardé** : roue + curseurs T / S / L + Hex + R V B + récentes + pipette. **Écarté** : CMJN, couleurs web, alerte hors gamme, guide d'harmonies (plus tard) |
| Nuancier | Grille ou liste, groupes, nouvelle nuance, supprimer, bibliothèques, nuances globales / tons directs | **Gardé** : groupes, grille, nouvelle nuance, supprimer. **Plus tard** : bibliothèques, nuances globales. **Écarté** : tons directs (impression) |
| Aspect | Lignes Contour, Fond, Opacité, effets ; ajouter fond / contour ; effacer l'aspect | **Gardé** sans effets (plus tard), renommé **« Fond et contour »** (« Aspect » est un terme propre à Adobe, avis `ui-designer` et `ux-researcher`) |
| Propriétés | Titre selon la sélection ; Transformation, Aspect, Aligner, Pathfinder, Actions rapides ; sans sélection : document, règles, repères | **Gardé** (Transformation, Aspect, Actions rapides adaptées) |
| Historique | Liste des états, clic pour y revenir, pas d'instantanés | **Gardé** |
| Calques | Imbriqués, œil, cadenas, couleur du calque, vignette, glisser dedans / autour, recherche ; opacité et fusion dans Transparence | **Gardé** ; opacité et fusion restent dans Calques (pas de panneau Transparence à part) |
| Dialogues | ~150 ; aperçu en direct pour Décalage de tracé, Déplacer / Rotation / Échelle, Transformation individuelle, Répétition, Redéfinir les couleurs | **Gardés** ceux-là + Export PNG, Importer, Préférences, Raccourcis. **Écartés** : impression, PDF, EPS, DXF, perspective, graphiques, 3D vectorielle, scripts, modules |
| Raccourcis | Tab / Maj + Tab masquent les panneaux, F6 Couleur, F7 Calques… | F7 gardé. **F6 reste** « aller au bandeau » (VALIDÉ § 18.8). **Tab** sert au clavier : « Masquer tous les panneaux » passe par Fenêtre |

Pourquoi écarter : une livrée est une texture du jeu (4096 px, RVB) exportée en mod ; tout ce qui sert l'impression, le PDF, la couleur CMJN, les plans de travail multiples, la perspective ou le web n'y sert pas, et des entrées sans effet font perdre confiance (avis `ux-researcher`).

## 4. Ce que montre la maquette

Données d'exemple (livrée « Transports Martin »). La disposition, la roue, le nuancier, « Fond et contour », l'historique, les calques et le dialogue « Décalage de tracé » marchent ; les autres commandes affichent « « … » : commande pas encore reliée — affichée pour l'essai de l'interface. » (règle § 18.7, jamais « bientôt »).

- **Langage de l'Atelier** : tokens propres `--a-*` (sombre doux et clair), police 12 px, cibles 24 px, accent orange seulement pour les actions (« Importer ma livrée… », « Créer le mod .scs »). Thème clair dans Affichage et en haut à droite.
- **Inchangé** : bouton scindé « ← Accueil | ▾ », bandeau de contrôle (modes, jeu, véhicule, « Préparer les templates », pièce), colonne d'outils ; « Voir en 3D » ajouté à côté de « Créer le mod .scs » pour rester en évidence.
- **Menus complets** sans les entrées inutiles à une livrée (niveau 3 de l'annexe) ; sous-menus dépliables ; raccourcis du moteur (Ctrl + Maj + Z…).
- **Espace de travail** : Livrée (Couleur | Nuancier, Calques | Fond et contour | Historique, Pièces | Propriétés : les panneaux VALIDÉS Couleur, Calques, Pièces devant), Calques seuls, Peinture, Vue dégagée ; « Rétablir la disposition » dans ce menu, dans Fenêtre et en bas de la bande d'icônes (↺) ; « Voir le fichier de disposition… » montre le futur `atelier-disposition.json`.
- **Barre contextuelle** : sans sélection, en bas de la vue (Importer ma livrée…, Importer un logo…, Retirer ma livrée, Ajouter du texte, Remplir la pièce, Voir en 3D) ; avec une sélection, sous elle, contenu selon l'objet (forme : Décalage de tracé…, Simplifier, Dupliquer, Refléter G/D, Aligner sur la pièce, Verrouiller ; texte : Vectoriser, Police… ; groupe : Dissocier, Isoler…) ; poignée ⋮⋮ (souris ou flèches) ; « … » : Épingler la position, Remettre la barre à sa place, Placer en haut de la vue, Masquer ; × la fait disparaître (Fenêtre ou Ctrl + . pour la rouvrir ; F6 y va).
- **Seconde vue** : séparateur réglable (souris, flèches, double-clic 300 px), repliable, masquable (×), rouverte par F9, le bouton de l'onglet ou Fenêtre ; Aperçu 3D en Dessin / Peinture, Template à plat en 3D.
- **Groupes de panneaux** : onglets (flèches), replier, menu ≡ (Détacher / Ancrer, Monter, Descendre, Replier, Fermer un panneau) ; groupe flottant déplaçable (poignée, flèches) ; bande d'icônes et « » » pour réduire en icônes.

## 5. Faisable, facile, difficile : effort par partie

Une session ≈ une demi-journée de travail de Claude avec tests, relectures et gardien.

| Partie | Difficulté | Effort |
|---|---|---|
| Tokens et langage de l'Atelier (sombre + clair), densité 12 px / 24 px | Facile | 0,5 |
| Fenêtre, barres (contextuelle, options), seconde vue repliable, Rétablir | Facile | 1 |
| Groupes de panneaux à onglets, ancrer / détacher / déplacer (souris + clavier), réduire en icônes | Moyen | 1,5 |
| Fichier de disposition (lu au démarrage, écrit à chaque changement, espaces de travail) | Moyen | 1 (second temps) |
| Panneau Couleur avec roue, Nuancier, Fond et contour, Propriétés, Historique **reliés au moteur** | Moyen | 2 |
| Panneau Calques relié au moteur (arbre, vignettes `layer.png`, glisser, groupes) | Moyen à difficile | 1,5 à 2 |
| Barre contextuelle selon la sélection, jamais sur la sélection | Moyen | 1 |
| Menus complets (table française, liste blanche élargie) | Facile pour la table | 1 (205 commandes directes) |
| Dialogues avec aperçu (Décalage de tracé, Transformations, Répétition, Redéfinir les couleurs, Export PNG) | Moyen | 0,25 à 0,5 chacun, 2 à 3 au total |
| Vrais onglets glissés entre groupes, colonnes multiples | Difficile | 2 (optionnel) |
| Panneaux en vraies fenêtres Windows | Difficile | déconseillé |

**Total réaliste** : **12 à 15 sessions** pour l'ensemble, livrable en lots ; **4 à 5 sessions** pour une première version utilisable (lots A et B).

## 6. Plan par lots (PROPOSITION)

Chaque lot : un commit poussé, `npm test` et `cargo test --workspace` verts, captures avant / après, contrastes, gardien, experts. À commencer **après** la fusion de la session `atelier-outils-reels` (mêmes fichiers `app/fonctionnalites/livree/` ; sa roue chromatique simple sera remplacée par celle-ci).

1. **Lot A — Coquille de l'Atelier** : tokens `--a-*` sombre / clair limités à `#v-livree`, barre de l'appli, Fenêtre, barres masquables et déplaçables, seconde vue repliable / masquable, groupes de panneaux à onglets ancrés / flottants, Rétablir la disposition. Met à jour `REFERENTIEL-UI.md` § 18 après accord.
2. **Lot B — Couleur** : roue + curseurs + Hex / RVB, proxy fond / contour, nuancier, récentes, pipette ; reliés au moteur (`dessin_couleur`).
3. **Lot C — Calques, Fond et contour, Propriétés, Historique** reliés au moteur ; `CONTRAT-NOYAU.md` mis à jour.
4. **Lot D — Menus complets** et barre contextuelle selon la sélection ; liste blanche `COMMANDES` élargie.
5. **Lot E — Dialogues avec aperçu** (Décalage de tracé d'abord, pour les liserés).
6. **Lot F — Fichier de disposition** et espaces de travail enregistrés.
7. **Lot G (optionnel)** — onglets glissés d'un groupe à l'autre, colonnes multiples.

## 7. Questions pour Charles

1. Valider le plan par lots (A à F, G en option) et l'ordre ?
2. Le classement des menus de l'annexe (1 utile, 2 plus tard, 3 inutile) est automatique : le relire ensemble ou le laisser trier par les agents ?
3. Ctrl + . (barre contextuelle, VALIDÉ) demande Maj sur un clavier AZERTY : le garder ou en choisir un autre ?
4. F9 pour la seconde vue (proposé) : d'accord ?

## 8. Revue de l'équipe

- **v1** (avant la consigne validée) : `ui-designer`, `ux-researcher`, `accessibility-auditor`, puis `designer-parcours` étape 3 (joué par un agent généraliste qui suit sa fiche : l'agent n'est pas chargé dans cette session ; pas d'étape 1 séparée). Corrigé : éléments VALIDÉS remis (bouton scindé, « Préparer les templates », « Retirer ma livrée », panneaux Couleur, Calques, Pièces), contrastes, focus, rôles des menus. Contesté par `designer-parcours` : filtrer les menus contre le « J'aime bien » de Charles ; bouton « Rouvrir la barre » permanent (retiré) ; « Verrouiller la position » (redevenu « Épingler »).
- **v2** (consigne validée) : `ui-designer` (pastille 24 px, cadenas à 2,9:1, barre non bornée, libellés anglais, termes propres à Adobe « Aspect » et « Peinture dynamique »), `ux-researcher` (menus encore trop larges, doublons dans Fichier, Ctrl + S, « Importer un logo… », Aligner / Refléter dans Objet, classement de 11 entrées corrigé), `accessibility-auditor` (retour du focus après dialogue et menu ≡, Échap de la barre, séparateur visible, alternatives à un clic au glisser, nom du bouton de thème, onglets Début / Fin). **Tout a été corrigé dans la maquette** (version `1796951564-c081`), sauf : focus roulant de la bande d'icônes déjà en place, `--a-ctl-strong` (PROPOSITION), « Ombre portée » / « Lueur externe » dans Effet (PROPOSITION `ux-researcher`).
- **`designer-parcours` sur la v2** (reprise du 11 décembre ; joué par un agent généraliste qui suit sa fiche ; rapports dans `verif/parcours/2026-12-11-designer-livree-maquette-atelier/`, non versionnés).
  - **Étape 1** (designer de livrée, sans le code, navigateur intégré, captures seulement) : couleur en hexadécimal gardée dans le nuancier : réussi (5 actions) ; fermer un panneau, déplacer la barre, tout rétablir : réussi avec difficulté (~28 touches) ; au clavier seul : réussi avec difficulté. Moments difficiles : P1 calque nommé d'après l'ancienne couleur (« Bande jaune » devenue bleue) ; P2 coche de Fenêtre = « onglet devant », pas « panneau ouvert » ; P3 Tab dans la planche change la sélection ; P4 F6 à deviner ; P5 poignée de la barre : seule la flèche droite agit, sans retour ; P6 pas de sortie de la barre (≈ 20 Maj + Tab) ; P7 beaucoup de flèches jusqu'à « Rétablir la disposition » ; P8 messages en petit en bas à gauche.
  - **Étape 3 (contradicteur)** : tenus : la plupart des avis des trois agents. **Contestés** : `ui-designer` « barre non bornée » (la correction crée P5 ; décalage qui s'accumule sans effet, bornes fixes 640 / 470 px ; à 1024 × 768 la barre passe sous la seconde vue, « … » et × cachés) ; `ux-researcher` « menus trop larges » (la gêne vient de la navigation : pas de première lettre, § 18.8) ; `accessibility-auditor` alternatives au glisser (poignée horizontale seulement) et Début / Fin sans première lettre. **Ratés par les trois** : P2, P3, P4, P8, et l'affichage à 1024 × 768 (onglets qui se chevauchent, « Préparer les templates » coupé). **Contre-propositions** (PROPOSITIONS, VALIDÉ touché : non, sauf mention) : borner la barre sur la taille réelle de la vue et annoncer sa position ; planche = un seul arrêt de tabulation, le focus ne sélectionne rien ; afficher « F6 » dans l'aide et l'info-bulle, F10 pour aller à « Fichier » (variante « F6 une seconde fois ramène d'où l'on vient » : **VALIDÉ touché : oui**) ; première lettre dans les menus et raccourci pour « Rétablir la disposition » ; coche de Fenêtre = panneau présent ; messages remis au-dessus de la toile sans troncature (retour au VALIDÉ § 18.7, que la v2 avait déplacé). Non vérifiable : contrastes du thème clair de la maquette, mission 1 au clavier, vrai lecteur d'écran, tout ce qui dépend du jeu et du pont Rust.
  - Pas d'étape 2 : la maquette n'a pas encore de code dans l'appli où chercher des causes ; les causes citées viennent des sources de la maquette.
  - **Non tranché** (règle de la revue de l'équipe) : ces objections sont présentées à Charles à côté des avis des agents ; la maquette n'a pas été modifiée après l'étape 3.

## 9. Note de reprise (pause du 11 décembre, demandée par Charles)

**Fait**
- Étude du code de VectorCraft (menus, couleur, panneaux, barre contextuelle, dialogues), réponse « possible », effort, plan par lots (sections 2 à 6).
- Annexe `atelier-menus-vectorcraft.md` : 442 entrées, état et classement (classement corrigé après `ux-researcher`).
- Maquette v2 sur la consigne validée, publiée en privé : <https://claude.ai/artifact/Q39zxiceHedj4CBeL54jLH> (version `1796951564-c081`, relue par `ui-designer`, `ux-researcher`, `accessibility-auditor` et corrigée). Une version `1796949975-8664` publiée par quelqu'un d'autre entre deux envois a été remplacée ; elle reste dans l'historique de l'artifact.
- Sources de la maquette (gabarit, script, construction, lecteur local, extraction des menus) : dossier de notes partagé de la session de pilotage, `atelier-maquette-vc-sources/` (le dossier temporaire de la session peut être vidé).
- Tableau de bord : entrée « Charles rouvre l'interface de l'Atelier » avec ses citations et la consigne VALIDÉE.

**Reprise du 11 décembre (session « reprise »)** : `designer-parcours` étapes 1 et 3 faites (section 8), gardien lancé, présentation à Charles. **Prochaine étape** : réponse de Charles sur les questions de la section 7 et sur les objections du contradicteur (section 8) ; aucun lot A à G commencé.
