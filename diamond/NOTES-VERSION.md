# Notes de version — Truck & Coach Hub Diamond

Diamond est une appli séparée, en préparation. Ses notes sont ici, jamais dans celles de la version classique. Rubriques, dans cet ordre : Nouveautés, Améliorations, Changements, Corrections.

Numérotation : un numéro = une vraie étape ; les retouches prennent un troisième chiffre (1.0.1, 1.0.2…).

## Diamond 1.2.3 — 11 décembre 2026 · VTC dans Entreprise, images du jeu

Mise à jour de la 1.2.2 : le groupe VTC rejoint Entreprise, et l'Atelier livrée comme le Catalogue du jeu montrent les images de ton jeu. Suivi détaillé : `TABLEAU-DE-BORD.md`.

**Nouveautés**

- Images de ton jeu, lues dans ses fichiers, puis gardées dans le dossier de données de Diamond (jamais dans l'installeur) et refaites si le jeu change : logo de la marque au choix du véhicule et icônes des pièces et des accessoires dans l'Atelier livrée ; bannières et pastilles des DLC, icônes des genres et des accessoires dans le Catalogue du jeu. Si une image manque, l'affichage reste comme avant.

**Changements**

- Le groupe VTC (fiche chauffeur, Discord de la VTC, « Prêt pour le convoi ») est maintenant dans Entreprise : ouvre « Entreprise » dans le menu de l'espace du jeu, il est en bas. Ses pages ne changent pas. Menu réduit : l'entrée s'appelle « Entreprise et VTC ».
- Discord de la VTC : la page précise que le salon et l'interrupteur sont les mêmes pour ETS2 et ATS.

**Corrections**

- « Prêt pour le convoi » : plus de cadre vide avant la première vérification.

## Diamond 1.2.2 — 11 décembre 2026 · Catalogue du jeu, nouvel Atelier livrée

Mise à jour de la 1.2.1 : le Catalogue du jeu et la nouvelle présentation de l'Atelier livrée. Suivi détaillé : `TABLEAU-DE-BORD.md`.

**Nouveautés**

- Catalogue du jeu, un nouvel espace (menu des espaces, après Santé de la partie) : les DLC installés et ce que chacun apporte ; pour chaque camion ou remorque du jeu, ses livrées (façon de peindre, couleurs à choisir dans le jeu, prix, DLC d'origine, fichiers qu'un mod remplace) et ses accessoires rangés par emplacement ; « Ouvrir dans l'Atelier livrée » y choisit le même modèle. Lu dans les fichiers du jeu, sans rien y changer, puis gardé jusqu'à la prochaine mise à jour du jeu.
- Atelier livrée, nouvelle présentation : panneaux en groupes à onglets, ancrés ou flottants (menu ≡), réduits en icônes avec un volet ; barre contextuelle qu'on déplace par sa poignée (souris ou flèches) ou qu'on masque ; aperçu 3D repliable ou masquable (F9) ; options de l'outil en haut, en bas ou masquées ; menu Fenêtre complet et « Rétablir la disposition » (Ctrl + Alt + 0). La disposition est retrouvée à la réouverture.
- Atelier livrée : panneau Couleur avec une roue (anneau de teinte et carré), curseurs Teinte, Saturation, Luminosité, champs hexadécimal et R V B, fond et contour, « Échanger » et couleurs récentes ; nouveau panneau Nuancier pour garder les couleurs de ta société.

**Améliorations**

- Atelier livrée : un style propre, plus doux et plus dense, en clair comme en sombre, avec des boutons d'au moins 24 px ; tout se fait au clavier.
- Atelier livrée : Tab ne change plus l'objet sélectionné ; les messages ne décalent plus le dessin ; « Créer le mod .scs » reste visible dans une petite fenêtre.

**Changements**

- Atelier livrée : la roue chromatique en fenêtre est remplacée par celle du panneau Couleur ; les pastilles Fond et Contour des options ouvrent ce panneau.

## Diamond 1.2.1 — 11 décembre 2026 · Atelier livrée, carte fidèle au jeu, appli plus sûre

Première version publiée de la série 1.2 (la 1.2.0 n'a circulé qu'en essai). Elle sort sur décision de Charles du 11 décembre, avec ce qui est prêt ; le catalogue du jeu, la nouvelle présentation de l'Atelier et la suite arriveront dans les mises à jour suivantes. Suivi détaillé : `TABLEAU-DE-BORD.md`.

**Nouveautés**

- Atelier livrée, un espace à part (menu des espaces) : choisis ton véhicule, prépare ses templates tirés de ton jeu, vois-le en 3D avec ses vraies textures, sa cabine, son châssis et ses accessoires, importe ta livrée (PNG, JPEG, WebP) et vois-la sur le véhicule.
- Atelier livrée : bloc « Véhicule et accessoires » en tête des Pièces, avec les noms d'emplacements du jeu (calandres, pare-buffles, rampes de toit…) ; change un accessoire et vois-le aussitôt en 3D.
- Atelier livrée : dessin vectoriel sur la pièce (moteur de VectorCraft) avec la sélection, la sélection directe, la plume, le rectangle, le texte, la main et le zoom ; annuler, couper, copier, coller, grouper, refléter, aligner, unir, soustraire, intersection, masque d'écrêtage, vectoriser le texte. Ton dessin est gardé pièce par pièce.
- Atelier livrée : roue chromatique pour la couleur du fond et du contour, et import d'un logo ou d'un dessin SVG en formes modifiables.
- Atelier livrée : « Créer le mod .scs » met ta livrée dans le jeu.
- Atelier livrée : les outils pas encore reliés restent visibles, avec un message qui le dit.
- Plugin du jeu propre à Diamond, écrit en Rust, installé depuis Paramètres du jeu → Jeu & plugin.
- Groupe VTC dans le menu de l’espace du jeu : fiche chauffeur, rapport Discord de la VTC et « Prêt pour le convoi ».

**Améliorations**

- Carte : le fond ne montre plus que les terres du jeu. Plus de grandes zones de terre loin de toute route (à l'est de la Finlande et des pays baltes, au nord de la Norvège, autour des îles britanniques) ; lacs et mers intérieures restent reconnus. La carte se refait toute seule au premier lancement de cette version.
- Carte : de loin, une autoroute à deux chaussées est dessinée en un seul trait, comme sur la carte du jeu ; les deux chaussées réapparaissent en zoomant. Fini les trous dans les autoroutes vues de loin.
- Accessibilité : le focus du clavier n'est plus caché sous la barre d'état, le contraste élevé de Windows reste lisible, les annonces sont plus courtes, une bulle d'aide s'ouvre au clavier, la carte est nommée et son zoom est en français, et les alertes du HUD ont un signe en plus de la couleur.
- Page Mods : l'état est écrit en mots à côté de la pastille, et les couleurs suivent le thème et les modes de vision des couleurs.
- La fenêtre « Nouveautés » tient compte du numéro complet de la version.
- Atelier livrée : les messages de confirmation ne remplissent plus l'écran ; ils restent lus par le lecteur d'écran, et les erreurs restent visibles.

**Changements**

- Le HUD n'a plus qu'un seul interrupteur, le même sur la tuile de Modes de jeu et sur la page HUD ; ses réglages restent dans Paramètres → HUD.
- Le Market est masqué quand « Pages en préparation » est éteint.
- Les liens vers l'extérieur s'ouvrent par une liste fixe de l'appli.
- Les notes de la version Electron ne sont plus dans l'appli.
- La tuile « Atelier livrée » quitte Modes de jeu : l'Atelier s'ouvre depuis le menu des espaces.

**Corrections**

- Fermer la fenêtre arrête bien l'appli et son HUD.
- « Installer et fermer » plus fiable : refusé pendant une analyse des mods, pas de double lancement ni de message en boucle, et la carte est arrêtée avant l'installation.
- Tes données sont mieux protégées : un fichier de réglages ou d'historique abîmé est mis de côté au lieu d'être écrasé, les écritures sont forcées sur le disque, et la copie d'origine de `config.cfg` n'est plus jamais écrasée.
- La télémétrie ne se tait plus après une erreur interne.
- Des boutons « Retour » et des liens qui menaient au mauvais endroit sont réparés.
- Depuis l'Atelier livrée, changer d'espace mène directement à l'espace choisi.

## Diamond 1.1.4 — 7 décembre 2026 · Diamond a sa propre maison

**Changements**

- Diamond a désormais son propre dépôt GitHub : **truck-and-coach-hub**. Les mises à jour de Diamond viennent maintenant de là ; il n'y a rien à faire, l'appli suit toute seule.
- La version officielle et la bêta de Truck & Coach Hub (Electron) restent sur le dépôt historique **telemetrie-entreprise**, qui n'est pas abandonné.
- Les liens de l'appli (GitHub, signalements, code source de la carte) pointent vers le nouveau dépôt. Tes réglages, ta feuille de route et tes copies de sauvegarde ne changent pas.

## Diamond 1.1.3 — 6 décembre 2026 · Menu au choix

**Améliorations**

- Paramètres → Interface → « Menu centré en hauteur » : au choix, les pages du menu de gauche se placent au milieu, entre le titre de l'espace et Paramètres, comme sur l'écran principal. Éteint par défaut (pages en haut, comme avant).

## Diamond 1.1.2 — 3 décembre 2026 · Marketplace

**Améliorations**

- Marketplace refaite en vitrine : grand bandeau avec la recherche, catégories et « Tous / Installés / Mises à jour » en pastilles, couvertures en grand ; chaque contenu a sa fiche avec une grande image, le bouton d'installation et les informations à droite. Plus de menu Market à 9 entrées : la barre globale suffit. « Créer une livrée » reste accessible sous le catalogue. (Le Market reste une page « en préparation » : Paramètres → Interface → « Pages en préparation ».)

## Diamond 1.1.1 — 3 décembre 2026 · Retouches

**Corrections**

- Menu de gauche : quand on le rétrécit en glissant son bord, il se replie en icônes dès qu'il passe sous sa largeur minimale, sans rester bloqué jusqu'au relâchement ; il se redéplie de la même façon.
- Éditeur de partie : la barre Profil / Sauvegarde / Charger est de nouveau une seule barre pour tout l'espace, flottante en bas au-dessus de la barre d'état, la même sur Carrière, Camions, Remorques et Coach Tools : on choisit une fois et on passe d'une page à l'autre.

## Diamond 1.1 — 3 décembre 2026 · Nouvelle interface

Première partie de la refonte de l'interface, dessinée avec Charles sur le canevas « Refonte interface Diamond ». Aucune fonction ajoutée ni retirée.

**Nouveautés**

- Accueil avec son propre style : l'illustration du jeu choisi (Europe pour ETS2, Amérique du Nord pour ATS), comme sur l'écran de choix du jeu, avec le nom du jeu, l'état en pastilles et le bouton Lancer.
- Modes de jeu en tuiles, comme les outils : état écrit, interrupteur et bouton « Détails » qui ouvre les options et le suivi dans une fenêtre.
- Barre d'état en bas des pages : jeu, plugin, HUD et Mode réaliste, visibles partout.

**Améliorations**

- Pages centrées, avec la même marge en haut et en bas ; Accueil et Modes de jeu centrés en hauteur.
- Éditeur de partie : « Mode expérimental » en petite étiquette, choix du profil et de la sauvegarde en haut de la page au lieu d'une barre flottante.
- Santé de la partie → Sauvegardes : un profil par ligne.

**Changements**

- Menu « En jeu » renommé « Général », avec Actus et Aide.
- Truck & Coach Tools séparé en deux espaces : Santé de la partie (toujours visible) et Éditeur de partie (réglage « Éditeur de partie », masqué en Mode réaliste). On change d'espace depuis le titre du menu ; le menu ☰ est retiré.
- En bas du menu, seul le bouton maison ramène au choix du jeu ; le logo et le nom ne sont plus cliquables.
- Bouton profil masqué sur l'écran de choix du jeu (il reviendra avec le serveur).

## Diamond 1.0 — 1er décembre 2026 · Première version

La première version de Diamond : une appli à part, en Rust (Tauri), qui s'installe à côté de la version normale et de la bêta, avec ses propres données. Elle reprend tout ce qui a été fait pendant les préversions.

**Nouveautés**

- Une appli à part, en Rust (Tauri) : l'écran d'accueil habituel, avec le choix entre ETS2 et ATS.
- Télémétrie complète : mission en cours, kilomètres chargés et à vide, historique des trajets, Feuille de route avec calendrier, rapports et dépenses.
- HUD par-dessus le jeu, comme dans la version normale.
- Espace Entreprise lu depuis ta sauvegarde : Vue d'ensemble, Flotte, Garages, Finances.
- Truck & Coach Tools : profils, bilan et vérification des sauvegardes, copies de secours, restauration, duplication, console, convoi, caméras, analyse des mods.
- Modification des sauvegardes : argent, XP, compétences, réparation, carburant, plaques, camion, garages, téléportation… Une copie de secours est faite juste avant.
- Page « Modes de jeu » (menu En jeu), six cartes à activer :
  - **Mode réaliste** : bloque Réparer, Carburant, Argent, XP et Compétences dans Truck & Coach Tools (pages Camions et Coach Tools cachées) ; chronotachygraphe complet, vitesse poids lourd, permis à points, surcharge, entretien, pneus, batterie, panne sèche, coûts estimés ;
  - **HUD** : afficher ou non le bandeau, et le personnaliser ;
  - **Éco-conduite**, **Confort des passagers** (car), **Annonces vocales**, **Carrière / comptabilité**.
- Dépenses : bloc « Rentabilité » (bénéfice, revenu et frais au km, consommation, amendes par type et par lieu).
- Débrief de fin de mission : note de conduite de A à E, bénéfice, trajet et durée.
- Paramètres locaux : Notifications, Raccourcis clavier, Langue & région, Audio, Gestion, Données & confidentialité, Avancé, préférences de mise à jour.
- Carte tirée des fichiers de ton jeu, avec ses DLC ; l'ancienne carte revient en secours si elle ne peut pas démarrer, avec la raison affichée.
- Plugin du jeu installé tout seul, bouton « Lancer » par Steam.
- News Steam, profil Steam, Discord, TruckersMP et compte (aperçu).
- Marketplace (aperçu), seulement dans la barre de gauche (Market).
- L'espace du jeu s'appelle « Espace ETS2 » ou « Espace ATS ».
- Annonces vocales pour le car : « Prochain arrêt : … » à chaque arrêt, « Terminus : … » au dernier.
- Mise à jour automatique depuis GitHub, sur un canal à part : Diamond ne prend jamais une version officielle ou bêta, et l'inverse non plus.
- Au premier lancement, l'historique de tes trajets est repris de la bêta (sinon de la version normale), sans toucher au fichier d'origine.
- Launcher à part (`Truck-and-Coach-Hub-Launcher.exe`) : les trois versions installées et leur test de vitesse.

**Améliorations**

- Paramètres : une seule entrée, et Retour ramène à la page d'où tu viens.
- Accessibilité : contrastes, textes indicatifs, couleurs des modes daltonisme et formes (✓ Réel, ⚑ Course, hachures) revus.
- Bilan d'une sauvegarde environ 7 fois plus rapide, sans programme extérieur.
- Fichiers (réglages, historique, clé Steam) protégés contre les coupures de courant.
- Sur le PC de Charles (benchmark, 3 essais) : fenêtre prête en 0,19 s au lieu de 0,65 s, 364 Mo de mémoire au lieu de 419 Mo, 113 Mo sur le disque au lieu de 272 Mo.

**Changements**

- Télémétrie s'appelle maintenant « Suivi de flotte » (espace Entreprise).
- L'interrupteur du HUD est dans la carte HUD de Modes de jeu.
- La clé Steam Web API est à ressaisir une fois dans Diamond.
- L'installateur fait environ 27 Mo : il contient Node, qui fait tourner la carte et l'analyse des mods.

**Corrections**

- Côtes de la carte tracées à partir du jeu lui-même : plus de route dans la mer ni de terre qui dépasse.
- Retour depuis Entreprise ne renvoie plus vers Paramètres en boucle.
- « Jeu en cours » s'affiche sur l'écran de choix du jeu ; pseudo lisible en thème clair.
- Boutons des outils (+1 M€, Tout au maximum…) qui ne faisaient rien.
- Fenêtre de confirmation : le reste de l'écran ne réagit plus pendant qu'elle est ouverte.
- Message clair quand la carte ne peut pas s'afficher, et quand le choix du dossier du jeu est annulé.
- État des mises à jour de nouveau affiché dans Settings → Mises à jour.
- Marketplace revenue par erreur dans le menu ☰ sous Windows.

**Préversions**

- Préversions 0.1 à 0.7, du 28 novembre au 1er décembre 2026 : tout ce qui est listé ci-dessus a d'abord été essayé dans ces sept préversions de test.
