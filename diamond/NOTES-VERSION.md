# Notes de version — Truck & Coach Hub Diamond

Diamond est une appli séparée, en préparation. Ses notes sont ici, jamais dans celles de la version classique. Rubriques, dans cet ordre : Nouveautés, Améliorations, Changements, Corrections.

Numérotation : un numéro = une vraie étape ; les retouches prennent un troisième chiffre (1.0.1, 1.0.2…).

## Diamond 1.2.5 — 31 décembre 2026 · Tournées HaulMP

**Nouveautés**

- Feuille de route : une tournée HaulMP à plusieurs livraisons (ETS2) est suivie comme une mission, avec les livraisons faites, celles qui restent et les kilomètres de toute la tournée (environ). Le Suivi de flotte l'annonce aussi. La partie doit être lancée par HaulMP ; le revenu de la tournée n'est pas connu.

**Corrections**

- Télémétrie : les kilomètres d'une tournée HaulMP comptent comme chargés jusqu'à la dernière livraison, plus à vide. Les kilomètres déjà enregistrés ne changent pas.

## Diamond 1.2.4 — 12 décembre 2026 · Toute la 1.2 : Atelier livrée, Boîte noire, Catalogue du jeu, carte

Cette page réunit toute la série 1.2, rangée par thème (demande de Charles, 12 décembre). En tête de chaque rubrique : ce qui arrive avec la 1.2.4. Le détail par version est juste en dessous, et le suivi dans `TABLEAU-DE-BORD.md`.

**Nouveautés**

- Boîte noire, un nouvel espace (nouveau dans la 1.2.4) : Diamond garde la minute autour d'un choc, d'une amende, d'un freinage brusque, d'un coup de volant, d'un excès de vitesse ou d'une livraison ; tu retrouves ensuite la vitesse, le freinage et le tracé.
- Boîte noire : « Marquer ce moment », sur la page ou en conduisant (Ctrl + Alt + M, modifiable, si les raccourcis en jeu sont activés). Un moment marqué par toi n'est jamais effacé tout seul.
- Boîte noire : en option, OBS enregistre la vidéo du moment avec son tampon de relecture. Éteint par défaut.
- HUD (bandeau camion) : deux cases en plus, « Prochaine aire » (aire de repos devant toi, ou station quand le carburant baisse, une fois la carte préparée) et « Modes ». Éteintes au départ : à activer dans Paramètres → HUD (nouveau dans la 1.2.4).
- Atelier livrée : panneau Calques avec recherche, filtre, couleur, vignette, œil, cadenas, groupes, opacité et fusion (nouveau dans la 1.2.4).
- Atelier livrée : panneaux Fond et contour, Propriétés (position, taille, rotation) et Historique, pour revenir à une étape d'un clic (nouveau dans la 1.2.4).
- Atelier livrée : « Aucune » couleur pour le fond ou le contour, pipette, fenêtre Sélecteur de couleurs, vue Palette, et Nuancier rangé en palettes, les tiennes et quatre fournies (nouveau dans la 1.2.4).
- Atelier livrée, un espace à part : choisis ton véhicule, prépare ses templates tirés de ton jeu, vois-le en 3D avec ses vraies textures, sa cabine, son châssis et ses accessoires, importe ta livrée (PNG, JPEG, WebP), puis « Créer le mod .scs » la met dans le jeu.
- Atelier livrée : dessin vectoriel sur la pièce (moteur de VectorCraft) avec la sélection, la plume, le rectangle et le texte ; grouper, aligner, unir, soustraire, masque d'écrêtage, vectoriser le texte ; import d'un logo SVG en formes modifiables.
- Atelier livrée : panneaux à onglets, ancrés, flottants ou réduits en icônes, barre contextuelle déplaçable, aperçu 3D masquable (F9) ; ta disposition est retrouvée à la réouverture.
- Atelier livrée : roue des couleurs, curseurs, code hexadécimal, « Échanger » et couleurs récentes.
- Catalogue du jeu, un nouvel espace : tes DLC et ce que chacun apporte, les livrées et les accessoires de chaque camion ou remorque ; « Ouvrir dans l'Atelier livrée » y choisit le même modèle.
- Images de ton jeu dans l'Atelier et le Catalogue : logos des marques, icônes des pièces, bannières des DLC. Elles sont lues sur ton PC, jamais dans l'installeur.
- VTC, dans Entreprise : fiche chauffeur, rapport Discord de la VTC et « Prêt pour le convoi ».
- Plugin du jeu propre à Diamond, écrit en Rust, installé depuis Paramètres du jeu → Jeu & plugin.

**Améliorations**

- Atelier livrée : les carrés Fond et Contour sont aussi sous les outils, toujours visibles, avec « Échanger » et « Aucun » (nouveau dans la 1.2.4).
- Atelier livrée : un style plus doux et plus dense, en clair comme en sombre ; tout se fait au clavier ; les messages ne décalent plus le dessin.
- Carte : seulement les terres du jeu, sans grandes zones vides ; autoroutes en un seul trait de loin, sans trous.
- Accessibilité : focus du clavier toujours visible, contraste élevé de Windows lisible, annonces plus courtes, alertes du HUD avec un signe en plus de la couleur.
- Mods : l'état est écrit en mots à côté de la pastille.

**Changements**

- Atelier livrée : une nouvelle forme n'a plus de contour noir au départ ; choisis une couleur de contour pour l'activer (nouveau dans la 1.2.4).
- Carte : elle se prépare de nouveau une fois, pour ajouter les aires de repos et les stations (nouveau dans la 1.2.4).
- Le groupe VTC est dans Entreprise, en bas du menu. Menu réduit : « Entreprise et VTC ».
- Le HUD n'a plus qu'un seul interrupteur ; ses réglages restent dans Paramètres → HUD.
- Le Market est masqué quand « Pages en préparation » est éteint.

**Corrections**

- Atelier livrée : « Créer le mod .scs » n'échoue plus quand une pièce est dessinée sans livrée importée, et n'oublie plus les pièces dessinées un autre jour (corrigé dans la 1.2.4).
- Atelier livrée : les règles de la toile suivent le zoom et le déplacement (corrigé dans la 1.2.4).
- Fermer la fenêtre arrête bien l'appli et son HUD ; « Installer et fermer » est plus fiable.
- Un fichier de réglages ou d'historique abîmé est mis de côté au lieu d'être écrasé, et la copie d'origine de `config.cfg` n'est plus jamais écrasée.
- La télémétrie ne se tait plus après une erreur interne.
- Des boutons « Retour » et des liens qui menaient au mauvais endroit sont réparés.

## Diamond 1.2.3 — 11 décembre 2026 · VTC dans Entreprise, images du jeu

**Nouveautés**

- Images de ton jeu dans l'Atelier livrée et le Catalogue du jeu.

**Changements**

- Le groupe VTC rejoint Entreprise ; Discord de la VTC précise que le salon et l'interrupteur sont les mêmes pour ETS2 et ATS.

**Corrections**

- « Prêt pour le convoi » : plus de cadre vide avant la première vérification.

## Diamond 1.2.2 — 11 décembre 2026 · Catalogue du jeu, nouvel Atelier livrée

**Nouveautés**

- Catalogue du jeu : DLC, livrées et accessoires.
- Atelier livrée : nouvelle présentation en panneaux, roue des couleurs et Nuancier.

## Diamond 1.2.1 — 11 décembre 2026 · Première version publiée de la 1.2

**Nouveautés**

- Atelier livrée : véhicule en 3D, dessin vectoriel, import de livrée et de logo SVG, création du mod.
- Plugin du jeu propre à Diamond et groupe VTC.

**Améliorations**

- Carte fidèle au jeu et accessibilité.

**Corrections**

- Données mieux protégées, fermeture et mises à jour plus fiables.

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
