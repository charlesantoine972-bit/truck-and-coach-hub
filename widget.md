# À faire — Truck & Coach Hub Diamond

Liste de ce qui reste à faire, lue chaque matin par le widget iPhone « Suivi des projets ».

- Une ligne par tâche : `- [ ] **Titre court** — ce qui reste`.
- Fini : remplacer `[ ]` par `[x]`. La tâche quitte le widget au relevé suivant.
- Nouvelle tâche : ajouter une ligne dans la bonne partie.
- Le détail et les règles restent dans `diamond/TABLEAU-DE-BORD.md`, qui fait foi. Les cases qui se répètent là-bas sont réunies ici en une seule ligne.

État relevé le 24 décembre 2026.

## Urgent

- [ ] **Diamond bloquée au 2e lancement** — à vérifier sur le PC de Charles : la 1.2 vise ce cas (appli restée ouverte sans fenêtre).

## En cours

- [ ] **Mode réaliste** — reste : vitesse moins énervante, état des modes dans les réglages, dépenses et prix du carburant.
- [ ] **Véhicule entier en 3D** — reste : accessoires peignables de l'intérieur, remorques doubles.
- [ ] **Fonctions façon Substance 3D** — comparaison faite, reste le choix de Charles.
- [ ] **Interface figée de l'Atelier** — reste : garder le brouillon à la fermeture de l'appli et relier la page Crédits.

## À essayer par Charles

- [ ] **Plugin 100 % Diamond, en Rust** — essai en jeu.
- [ ] **Vérifier la passerelle 1.1.3 vers 1.1.4** — mise à jour installée, réglages intacts, bouton GitHub vers le nouveau dépôt.
- [ ] **Copilote des pauses et des pleins** — essai en vrai jeu, et sur ATS.
- [ ] **Outils de l'Atelier livrée** — dessin relié au moteur, roue chromatique, import SVG, moins de texte à l'écran.
- [ ] **Vue 3D de l'Atelier** — accessoires des camions, choix du véhicule à droite, messages d'état masqués.
- [ ] **Changer d'espace depuis l'Atelier** — le bouton doit mener droit à l'espace choisi.
- [ ] **Seuils du Mode réaliste** — les régler en vrai jeu (semaine, masses à vide, prix estimés).
- [ ] **Modifier une vraie sauvegarde** — comparer le résultat avec l'ancienne version.
- [ ] **Carburant d'un trajet** — trois valeurs différentes affichées, à relever en vraie partie.
- [ ] **Côtes de la carte** — à vérifier sur un vrai jeu, avec captures.

## À faire — Atelier livrée

- [ ] **Présentation façon Adobe** — barre de menus et barre contextuelle qu'on peut masquer ou détacher.
- [ ] **Projets de livrée** — Nouveau, Ouvrir, Enregistrer ; définir d'abord le format de fichier.
- [ ] **Barre d'outils et icônes détachables** — ancrées au départ, place retenue.
- [ ] **Menus complets (lots D, E, F)** — menus triés, dialogues avec aperçu, espaces de travail enregistrés.
- [ ] **Panneau du bas repliable** — compris dans la refonte de l'Atelier.
- [ ] **Zones protégées du véhicule** — poignées et zones d'exclusion ; à étudier avant de coder.
- [ ] **Opal en Rust comme ArtCraft** — egui et craft-libs, si c'est possible.
- [ ] **Bandeau contextuel** — les actions utiles près de la sélection ; maquette à valider.
- [ ] **Bulles d'aide de l'Atelier** — expliquer chaque zone au créateur.
- [ ] **Mode Matières** — le relier au moteur de MaterialCraft.
- [ ] **Pinceaux en pixels** — étudier et relier le moteur PhotoCraft.
- [ ] **Peinture sur le camion en 3D** — étudier le moteur TextureCraft, sans le brancher.

## À faire — appli

- [ ] **Vue d'ensemble de Santé de la partie** — première page : sauvegardes, mods à vérifier, dernière copie de secours.
- [ ] **Infos des modes pendant la conduite** — reste : bloc « Modes actifs » dans le Suivi de flotte, chronotachygraphe dans le HUD.
- [ ] **Message « Activé — Annuler »** — quand on allume un mode de jeu.
- [ ] **Direction artistique commune** — D1 à D8 : cabine, orange pour les actions, majuscules, chiffres, Accueil, repères métier.
- [ ] **Styles en tokens** — migration page par page (U2), gabarits de `outils.js` (U6), launcher aux couleurs de l'appli (U7).
- [ ] **Navigation plus simple** — carte de toute l'appli, relue par un regard extérieur avant de coder.
- [ ] **Petits défauts d'interface** — nouveautés à trois endroits, barre globale qui disparaît, titres News / Support, « MARKETPLACE » en double.
- [ ] **Contrôle final de chaque page** — avec le test automatique qui clique dans les pages (T1).
- [ ] **Message si la carte ne s'affiche pas** — à vérifier sous Windows (T2).

## À faire — technique et dépôt

- [ ] **Noyau et interface génériques** — les séparer d'ETS2 et ATS.
- [ ] **Noyau dans un dépôt privé** — après la séparation ; nom à choisir.
- [ ] **Une seule crate pour `http.rs`** — doublon entre steam et accès (T4).
- [ ] **Mises à jour signées** — quand Charles aura une clé (T5).
- [ ] **Agent contradicteur** — son étape 3 est écrite, à vérifier au premier vrai lancement.
- [ ] **Avertissement Clippy** — ligne de documentation de `atelier/src/edition.rs`.
- [ ] **Lien de téléchargement fixe** — lien permanent vers le dernier installateur, en haut du README.
- [ ] **« La Diamond a déménagé »** — une ligne dans le README de `telemetrie-entreprise`, accord à confirmer.
- [ ] **Supprimer `diamond-passerelle`** — après la vérification de la passerelle.
- [ ] **Ranger le tableau de bord** — une partie Fonctions, une partie Demandes, et une archive ; forme à valider.

## À décider par Charles

- [ ] **Images du jeu, emplacements D à H** — choisir ; A, B et C sont faits.
- [ ] **Annonce vocale « Destination »** — pour le camion : au départ, à 10 km et à 1 km ?
- [ ] **Bouton « Envoyer un essai »** — Notifications : le garder ou le retirer ?
- [ ] **Titre « HUB · ENTREPRISE »** — page HUD : le remplacer ou le retirer ?
- [ ] **Nom de l'appli** — garder « Diamond » ou devenir « Truck & Coach Hub » ?
- [ ] **Diamond à la place de l'officielle** — seulement si Charles le décide : ancien nom, bêta Rust, données, circuit des publications.
- [ ] **DDS dans les trois applis** — confirmer que c'est bien la demande.
- [ ] **Visualiseur 3D des livrées** — proposition : périmètre et place de l'outil.
- [ ] **Lots des trois applis de dessin** — proposition : classement et ordre à valider.
- [ ] **Audit de MaterialCraft** — proposition : droits de la bibliothèque et lot d'essai.
- [ ] **Outils et panneaux déplaçables** — proposition : option A conseillée.
- [ ] **« Petite case »** — proposition : passer d'un moteur à l'autre, à étudier.

## Plus tard

- [ ] **Pleins et réparations visibles** — afficher les litres et « réparation faite », sans montant.
- [ ] **Prix du carburant et pays des amendes** — à lire dans les fichiers du jeu, marqués « estimé ».
- [ ] **Choix de version** — installer une ancienne version ou rester dessus.
- [ ] **Feux, clignotants, essuie-glaces** — à ajouter au plugin Rust, puis essai en jeu.
- [ ] **Report de corrections dans la version classique** — seulement si Charles le demande.

## Bloqué de l'extérieur

- [ ] **Serveur du Hub** — comptes, profil, télémétrie anonyme, classements, partage de livrées.
- [ ] **Contenus de la Marketplace** — modules à créer (tablette, mini-GPS).
- [ ] **Demande à SCS** — message à poster sur leur forum par Charles (carburant, réparations, pays).
- [ ] **HaulMP** — pas d'API publique pour l'instant.
- [ ] **Traduction et monnaie affichée** — options grisées pour l'instant.
