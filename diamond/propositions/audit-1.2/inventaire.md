# Inventaire des fonctionnalités visibles — Truck & Coach Hub Diamond (audit 1.2, 9 décembre 2026)

Référence « rien de perdu » pour la revue de l'application. Établi en lecture seule à partir de `diamond/README.md` (§ Détail de l'application), `diamond/INVENTAIRE.md`, du code (`app/`, `diamond/`) et de la carte des liens (`carte-des-liens.md`), puis de vérifications Playwright avec un faux pont `window.tel` (scripts de la session, non gardés).

**États** : **marche** = code complet et branché (au pont Rust quand il le faut) ; **partiel** = une partie marche, le reste est grisé, « Bientôt » ou en préparation ; **à venir** = visible mais inactif (Bientôt, désactivé, dépend du serveur ou de contenus à créer).
**Vérifié ici** : *nav* = ouverture et liens vérifiés dans Chromium (sans pont ou faux pont) ; *code* = lu dans le code seulement ; *Windows* = effet réel vérifiable seulement avec le pont Tauri / Windows / le vrai jeu.
Les numéros de ligne sont ceux du 9 décembre 2026.

## 1. Démarrage, navigation, cadre commun

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 1 | Écran de choix du jeu (ETS2 / ATS, état de chaque jeu) | `#launcher`, `[data-game]` | `app/fonctionnalites/choix-du-jeu/choix-du-jeu.js`, `index.html:85-148` | marche | nav ; état « Jeu en cours » : Windows | |
| 2 | Nouveautés de la version (fenêtre sur le choix du jeu, « Toutes les notes », « J'ai compris ») | `#lNews` | `choix-du-jeu.js:59`, `diamond/fonctionnalites/mises-a-jour/ecran/mises-a-jour-diamond.js` | marche | nav | Sans pont la fenêtre montre les notes classiques 0.12.0.4 (`app/data/notes-version.js`) ; dans Diamond, notes Diamond injectées |
| 3 | Pied du choix du jeu : « Nouveautés », version, « À propos » | `#lfNotes`, `#lfAbout` | `demarrage.js:73-74` | marche | nav | Nouveautés à 3 endroits (TdB l. 180) |
| 4 | Bouton profil / pseudo | `#profileChip` (masqué) | `index.html:89` | à venir | code | Masqué jusqu'à la page Profil (serveur) |
| 5 | Barre globale : Game, News, Market, Map, Settings, Support + logo | `#rail` | `demarrage.js:49-67`, `commun/navigation.js:86-90` | marche | nav | Masquée dans les espaces (TdB l. 181) |
| 6 | Barre globale en mode Paramètres : Retour, Compte, Appli, Jeu, Liens, Données, Aide | `.rail-settings` | `parametres/parametres.js:82-112` | marche | nav | « Compte » masqué si Pages en préparation éteint |
| 7 | Liste des espaces (titre ▾) : Espace ETS2/ATS, Santé de la partie, Éditeur de partie, Changer de jeu, Paramètres du jeu | `#spaceTitleBtn`, `#spaceMenu` | `navigation.js:42-66`, `demarrage.js:10-33` | marche | nav (scénario P) | Entrée Market masquée en Diamond (`structure.css:8`) |
| 8 | Bouton jeu « Changer » du menu | `#gameChip` | `demarrage.js:47` | — (masqué) | nav | Toujours masqué : `commun/barre-globale.css:21` (`display:none!important`) ; remplacé par « Changer de jeu » de la liste des espaces |
| 9 | Menu latéral réductible, largeur glissable, menu centré en hauteur | `#navToggle`, `#sideResize`, Paramètres → Interface | `navigation.js:94-143`, `demarrage.js:85-134` | marche | code | Réglage aussi dans Interface (doublon voulu) |
| 10 | Fil d'Ariane + titre qui apparaît au défilement | `#pageBar` (`aria-hidden`) | `navigation.js:212-242` | marche | nav (H) | Non cliquable ; décision en attente (TdB l. 68) |
| 11 | Barre d'état : Jeu · Plugin · HUD · Mode réaliste | `#barreEtat` | `commun/barre-etat.js` | marche | nav (Q) | Lecture seule, rien de cliquable |
| 12 | Fenêtre de confirmation commune | `#modal` | `commun/utilitaires.js` | marche | code | |
| 13 | Annonces lecteur d'écran, lien d'évitement | `#srLive`, `.skip` | `utilitaires.js`, `demarrage.js:78` | marche | code | |
| 14 | Pages en préparation (masquées par défaut) | Paramètres → Interface → `#soonSwitch` | `navigation.js:244-251`, `commun/structure.css:3-9` | partiel | nav | En Diamond le Market reste visible même éteint (constat 8) |
| 15 | Raccourcis clavier dans l'appli : Ctrl+F (recherche des réglages), Ctrl+G (choix du jeu), Ctrl+M (carte), Échap (quitter Paramètres) | partout | `parametres/locaux/raccourcis.js:7-60`, `demarrage.js:245-252` | marche | nav (G) | Ctrl+F puis Échap ramène au choix du jeu (constat 4) |
| 16 | Alt + ← (retour) | Entreprise seulement | `demarrage.js:174-176` | partiel | nav (F) | README l. 23 le présente comme général (constat 6) |
| 17 | Raccourcis en jeu : HUD (Ctrl+Alt+H), bandeau suivant (Ctrl+Alt+B) | Paramètres → Raccourcis | `raccourcis.js`, crate `parametres-locaux` (global-shortcut) | marche | Windows | |
| 18 | Bannière « Mise à jour disponible » du menu | `#updBanner` | `mises-a-jour/mises-a-jour.js` | marche | Windows | |
| 19 | Ouverture automatique du Suivi de flotte au lancement du jeu | Paramètres → Général → `#autoTelSwitch` | `telemetrie/telemetrie.js:5-18` | marche | Windows | |
| 20 | Petit indicateur « préparation de la carte » sur toutes les pages | `#tchPrepMini` | `carte/carte.js:41-49` | marche | Windows | |
| 21 | Fenêtre principale, une seule instance, navigation verrouillée, permissions refusées | coquille | `diamond/coquille/src/main.rs` | marche | Windows | |

## 2. Espace du jeu (Espace ETS2 / ATS) — groupe « Général »

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 22 | Accueil : bandeau du jeu, pastilles d'état (jeu, plugin, mises à jour, HUD) | `#v-accueil` | `accueil/accueil.js`, `accueil.css` | marche | nav | |
| 23 | Bouton « LANCER … » (plugin vérifié puis Steam) | `#btnLaunch` | `accueil.js:5-21`, `diamond/fonctionnalites/jeu` | marche | faux pont ; Windows | |
| 24 | Lien « Lancer l'autre jeu » | `#lnkAts` | `accueil.js:13,19` | marche | faux pont (K) | Lance l'autre jeu sans changer d'espace ; id trompeur |
| 25 | Liens TruckersMP, Trucky, TrucksBook, HaulMP, Dossier des mods | `[data-link]` | `demarrage.js:443-446`, `jeu/src/lib.rs` (`lien`), `coquille/src/commandes/jeu.rs:51` | marche | faux pont (K) ; ouverture réelle : Windows | |
| 26 | Mission en cours, dernier trajet + débrief, résumé de l'entreprise (liens Carte, Suivi de flotte, Feuille de route, Vue d'ensemble) | `.acc-resume` | `accueil.js:23-50` | marche | nav (k.js) | Carte / Suivi seulement pendant une mission |
| 27 | Guide de démarrage rapide | `details.acc` | `index.html:546-551` | marche | nav | Texte « Lancer le jeu » ≠ bouton « LANCER EURO TRUCK… » |
| 28 | Carte du jeu (TCH Map, fichiers du jeu + DLC, GPL séparé) | `#v-cartePerso` (menu « Carte », barre « Map », Ctrl+M) | `carte/carte.js`, `diamond/fonctionnalites/carte`, `tch-map/` | marche | Windows (WebGL) | 3 entrées pour la même page |
| 29 | Préparation de la carte (lecture des .scs), annuler | `#tchPrep` | `demarrage.js:278-292`, `carte::CarteJeu` | marche | Windows | |
| 30 | Ancienne carte de secours (tuiles TsMap, import, cache, vider) | `#mapEngine`, `#mapImport`, `#mapClear` | `carte/carte.js`, `carte::Tuiles` | marche | Windows | « Vider » aussi dans Gestion (doublon) |
| 31 | Fichiers du jeu et DLC (« Vérifier les jeux ») | `#contentScan` | `game-content-ui.js`, `jeu::contenu` | marche | Windows | |
| 32 | Calques de la carte : trace, trajets terminés, villes ; suivre mon camion ; Europe / Amérique | `#mapShow*`, `#mapFollow`, `[data-mapgame]` | `carte/carte.js` | marche | nav (sans données) | |
| 33 | HUD (page) : aperçus camion / car, « Tester », « Réglages du HUD », « Ouvrir la tuile HUD », « ← Modes de jeu » | `#v-hud` (via tuile HUD → Personnaliser) | `hud/hud.js`, `hud-*.js`, `demarrage.js:362-391` | marche | nav (M) ; test réel : Windows | Petit titre « HUB · ENTREPRISE » (TdB l. 123) ; pas d'entrée de menu propre |
| 34 | HUD par-dessus le jeu (fenêtre transparente) | `app/hud.html` | `diamond/coquille/src/hud.rs`, crate `hud` | marche | Windows | |
| 35 | Modes de jeu : page de tuiles + bandeau « Mode réaliste activé » + fenêtre « Détails » | `#v-modes` | `modes/page.js`, `modes.css` | marche | nav | Message « Activé — Annuler » pas fait (TdB l. 109) |
| 36 | Tuile Mode réaliste (chrono, vitesse, permis, surcharge, entretien, pneus, batterie, panne sèche, coûts ; masque l'Éditeur) | `#v-modes` | `modes/modes.js`, `regles.js`, `chrono.js`, `conduite.js`, `economie.js` | marche | code ; seuils : vrai jeu | |
| 37 | Tuile Éco-conduite | `#v-modes` | `modes/page.js:101`, `suivi.js` | marche | code | |
| 38 | Tuile Confort des passagers | `#v-modes` | `modes/page.js:105` | marche | code | |
| 39 | Tuile Annonces vocales | `#v-modes` | `modes/page.js:109`, `modes.js:52-55` | marche | code | **Doublon** : même interrupteur que Paramètres → Audio → « Lire les alertes à voix haute » (`audio.annonces`) |
| 40 | Tuile Carrière / comptabilité (charges fixes, bilan dans Finances) | `#v-modes` | `modes/page.js:113` | marche | code | |
| 41 | Tuile HUD (seul interrupteur du HUD, « Personnaliser ») | `#modeCarte-hud`, `#hudOnNav` | `index.html:404-410`, `demarrage.js:370-373` | marche | nav | Décision VALIDÉE (TdB k) |
| 42 | Actus / News : ETS2, ATS (Steam), L'appli (notes) | `#v-news` (menu « Actus » ou barre « News ») | `news/news.js` | marche | nav ; Steam : réseau | 2 entrées, titres différents (TdB l. 182) |
| 43 | Aide / Support : aide, signalements GitHub, à propos, notes, Discord | `#v-support` (menu « Aide » ou barre « Support ») | `index.html:377-394`, `demarrage.js:314-315` | partiel | nav (C, E, L) | « Discord et contact » : BIENTÔT ; 2 entrées |
| 44 | Débrief de fin de mission (note A-E) | Accueil, Feuille de route, annonce | `modes/` + `feuille-de-route/` | marche | vrai jeu | |

## 3. Espace Entreprise (gelé)

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 45 | Entrée « Entreprise › » et menu propre avec Retour (et Alt+←) | `#navEntBtn`, `#navEntreprise`, `#entBack` | `navigation.js:11-15`, `demarrage.js:170-176` | marche | nav (F, k.js) | |
| 46 | Vue d'ensemble (lue dans la sauvegarde, liens « Ouvrir la Feuille de route », « Voir la flotte ») | `#v-entreprise` | `entreprise/entreprise.js:80-130` | marche | code ; données : Windows | |
| 47 | Feuille de route — Trajets (mission, dépenses, pleins, trajets récents Tous / Camion / Car, depuis le début) | `#v-feuilleRoute`, `#frTab-trajets` | `feuille-de-route/feuille-de-route.js`, `journal.js` | marche | Windows | |
| 48 | Feuille de route — Calendrier | `#frTab-calendrier` | `feuille-de-route.js` | marche | Windows | |
| 49 | Feuille de route — Rapport de la semaine / du mois | `#frTab-semaine`, `#frTab-mois` | `feuille-de-route.js` | marche | Windows | |
| 50 | Feuille de route — Dépenses + Rentabilité | `#frTab-depenses` | `depenses.js`, `rentabilite.js` | partiel | Windows | Prix carburant / réparations et pays : le jeu ne les donne pas |
| 51 | Flotte & chauffeurs | `#v-flotte` | `entreprise.js` | marche | Windows | |
| 52 | Garages | `#v-garages` | `entreprise.js` | marche | Windows | |
| 53 | Finances (+ bilan comptable du mode Carrière) | `#v-finances` | `entreprise.js` | marche | Windows | |
| 54 | Suivi de flotte (direct camion / car, bascule auto, km chargés / à vide, plein, usure, voyageurs, forces G) | `#v-telemetrie` | `telemetrie/telemetrie.js`, crate `telemetrie` | marche | Windows | Lien « Paramètres → Jeu & plugin » (`#waitOpenPlugin`) |

## 4. Santé de la partie (toujours visible)

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 55 | Sauvegardes : profils locaux / Steam Cloud, Tout analyser, Actualiser, copies, restauration, duplication, suppression, profils supprimés | `#v-at-saves` | `sauvegardes/sauvegardes.js`, `demarrage.js:339-347`, crate `atelier` | marche | Windows | « Ouvrir le dossier des sauvegardes » aussi dans Gestion (doublon) |
| 56 | Mods : analyse (à vérifier, actifs, utilisés par la sauvegarde), dossier | `#v-at-mods` | `mods/mods.js`, `demarrage.js:297-309`, crate `mods` + Node GPL | marche | Windows | |
| 57 | Jeu : console de développement, convoi 128 | `#v-at-jeu` | `atelier/atelier.js:26-50`, `atelier::config` | marche | Windows | |
| 58 | Profil : bilan (finances, flotte, alertes « Ouvrir … »), noms du profil et de l'entreprise, copie des réglages entre profils | `#v-at-profil` | `outils/outils.js:55-105`, `atelier/src/bilan.rs` | marche | faux pont (J) | Alertes : constats 5 et 7 |
| 59 | Barre flottante Profil / Sauvegarde / Charger (partagée) | `#atFloat` | `outils.js:8-12, 34-41` | marche | faux pont (J) | |
| 60 | Page d'entrée « Vue d'ensemble » de Santé de la partie | — | — | à venir | — | Demandée, pas faite (TdB l. 116) |

## 5. Éditeur de partie (réglage « Éditeur de partie », masqué par le Mode réaliste)

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 61 | Carrière : argent, XP, compétences, villes, concessionnaires, agences, garages | `#v-at-carriere` | `outils/outils.js:94-103`, `atelier/src/edition.rs` | marche | Windows (vraie sauvegarde) | |
| 62 | Camions : réparer, carburant, kilométrage, plaque, changer de camion, moteur / boîte, badge, téléportation | `#v-at-camion` | `outils.js`, `edition.rs` | marche | Windows | |
| 63 | Remorques : poids, autoriser partout, réparer, plaque, changer | `#v-at-remorque` | `outils.js`, `edition.rs` | marche | Windows | |
| 64 | Coach Tools / Road Trip Tools : XP et compétences car, arrêts, réparer, carburant, plaque | `#v-at-coach` | `outils.js`, `edition.rs` | marche | Windows | |
| 65 | Cadenas du Mode réaliste (argent, XP, compétences, réparer, carburant) + refus à l'envoi | Carrière, Profil | `outils.js:136-150`, `modes/modes.js` | marche | code | |
| 66 | Interrupteurs « Éditeur de partie · ETS2 / · ATS » | Paramètres → Interface | `atelier/atelier.js:10-27`, `demarrage.js:325-336` | marche | nav | Contourné par les alertes du bilan (constat 5) |

## 6. Market (Marketplace, en préparation)

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 67 | Vitrine : recherche, catégories, Tous / Installés / Mises à jour, ETS2 / ATS, 2 contenus « Bientôt » | `#v-mk-discover` (barre « Market ») | `marketplace/marketplace.js`, `marketplace.css` | partiel | nav (A, N) | Les contenus ne s'installent pas encore |
| 68 | Fiche d'un contenu (aperçu, Installer = « Bientôt disponible », Informations) | `#v-mk-item` (`mk-item:gps`, `mk-item:tablette`) | `marketplace.js`, `tablette.js` | à venir | nav (N) | Bouton désactivé |
| 69 | Créer une livrée (4 étapes, « Ouvrir mon dossier de mods », Publier : BIENTÔT) | `#v-mk-create` | `index.html:326-338` | partiel | nav (N) | |
| 70 | À la une & news (page orpheline) | `#v-mk-news` | `marketplace.js` (`renderMkNews`) | à venir | nav (N) | Seulement par l'ancien menu `#navMarket` (constat 1) |
| 71 | Mes contenus (orpheline) | `#v-mk-installed` | `index.html:485-488` | à venir | nav (N) | idem |
| 72 | Mises à jour du Market (orpheline) | `#v-mk-updates` | `index.html:489-492` | à venir | nav (N) | idem |
| 73 | Catégories Modules / Camions / Cars & bus (orphelines) | `#v-mk-cat` | `marketplace.js` (`renderMkCat`) | à venir | nav (N) | idem ; même filtre que les pastilles de la vitrine (doublon) |
| 74 | Tablette in-game (aperçu, page orpheline) | `#v-tablette` | `index.html:991-1031`, `marketplace/tablette.js` | à venir | nav (N) | Aucun lien n'y mène ; recopiée dans la fiche du module |
| 75 | Ancien menu Market (9 entrées + Retour Diamond) | `#navMarket` | `index.html:206-217`, `navigation.js:21,28` | — (code mort qui réapparaît) | nav (A) | Décision « code mort » en attente (TdB l. 67) |

## 7. Paramètres (Settings) — par catégorie

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 76 | Entrées : barre « Settings », menu « Paramètres », liste des espaces « Paramètres du jeu », liens internes, Ctrl+F | `#v-reglages` | `parametres.js:21-40`, `demarrage.js:188` | marche | nav (O) | 4 entrées ; barre → Appli/Général, menu → Jeu |
| 77 | Retour / Échap (revenir d'où l'on vient) | `#optBack`, `[data-srail=back]` | `demarrage.js:157-166, 245-252` | partiel | nav (B, C, D, G) | Mauvaise destination depuis Market, Ctrl+F, Aide/Actus du menu (constats 2-4) |
| 78 | Recherche d'un réglage | `#optQuery` | `parametres.js:113-155`, `demarrage.js:254-264` | marche | nav (I, v2) | « plugin » ne trouve pas Jeu & plugin (constat 9) |
| 79 | Compte & accès (rang, « voir comme », clés, VTC TruckersMP, rangs / clés en aperçu local) | Compte → `oc-compte` (is-soon) | `compte/compte.js`, `demarrage.js:203-241`, `bientot/page-compte.js`, crate `acces` | à venir | code | Masqué par défaut ; groupes Profil / Connexion « Bientôt » (serveur) |
| 80 | Général : ouvrir le Suivi de flotte au lancement | Appli → `oc-general` | `index.html:766-771` | marche | nav | |
| 81 | Interface : thème, accent (+ Windows, roue), taille du texte, menu réduit, menu centré, pages en préparation, Éditeur de partie ETS2 / ATS, programme bêta | Appli → `oc-affichage` | `parametres/apparence.js`, `index.html:817-845` | marche | nav | Programme bêta masqué en Diamond (`mises-a-jour-diamond.js`) ; son lien vise l'ancien dépôt (`demarrage.js:541`) |
| 82 | Accessibilité : vision des couleurs, contraste renforcé, réduire les animations | Appli → `oc-acces` | `apparence.js` | marche | nav | |
| 83 | Notifications : Windows (MAJ, pause, carburant, livraison, ne pas déranger, Essayer), alertes HUD, sons d'alerte | Appli → `oc-notifs` | `locaux/notifications.js`, crate `parametres-locaux` | partiel | Windows | Grisé sans pont ; « Envoyer un essai » à décider (TdB l. 124) |
| 84 | Raccourcis clavier (appli et en jeu, Réinitialiser) | Appli → `oc-raccourcis` | `locaux/raccourcis.js` | marche | nav (G) ; en jeu : Windows | |
| 85 | Langue & région : formats date, nombres, heure, semaine | Appli → `oc-langue` | `locaux/langue.js` | partiel | code | Langue, noms des villes, monnaie : grisés |
| 86 | Audio : sons, volume, son des notifications, annonces vocales, voix, sortie | Appli → `oc-audio` | `locaux/audio.js` | partiel | code | Voix / sortie selon le système ; doublon annonces (n° 39) |
| 87 | Jeu & plugin : vérifier / réinstaller, choisir le dossier du jeu, copier depuis l'autre jeu | Jeu → `oc-jeu` | `parametres.js:156-171`, `demarrage.js:500-507`, crate `jeu` | marche | Windows | |
| 88 | Conduite : pseudo, profil de carrière, unités, seuils camion / car, part de la distance | Jeu → `oc-conduite` | `demarrage.js:189-193, 450-466` | marche | nav ; enregistrement : Windows | Pseudo aussi prévu dans Compte « Pseudo public » (Bientôt) |
| 89 | HUD : état (lien vers la tuile), profil actif, style, blocs affichés, taille, position, opacité, logo (camion et car) | Jeu → `oc-hud` | `hud/hud.js`, `demarrage.js:374-386` | marche | nav (M) | |
| 90 | Steam & Discord : SteamID64, clé API chiffrée, test ; Discord Rich Presence | Liens → `oc-integrations` | `demarrage.js:469-499`, crates `steam`, `discord` | marche | Windows | « Effacer mes liens » aussi dans Données (doublon) |
| 91 | Mises à jour : version, vérifier / installer, notes de version ; préférences (télécharger auto ; canal, recherche, installer à la fermeture grisés) | Données → `oc-maj` | `mises-a-jour/mises-a-jour.js`, `notes-version/`, `locaux/mises-a-jour.js`, crate `mises-a-jour` | partiel | Windows | |
| 92 | Données & confidentialité : tailles, dossier, export / import, copies auto, restauration, effacer liens | Données → `oc-donnees` | `locaux/donnees.js` | partiel | Windows | Effacer l'historique, Tout effacer : grisés |
| 93 | Gestion : profil suivi par jeu, Steam Cloud, copies gardées, dossier des copies, place utilisée, nettoyage, cache de la carte | Données → `oc-gestion` | `locaux/gestion.js` | partiel | Windows | « Préparer la carte au démarrage » grisé |
| 94 | Aide & infos : TCH Map (code source), données du jeu, données car reçues (copier) | Aide → `oc-aide` | `index.html:919-937`, `demarrage.js:362-369` | marche | nav | |
| 95 | Avancé : numéro de version (7 clics = mode développeur), journaux, rapport de diagnostic, test de connexion | Aide → `oc-avance` | `locaux/avance.js`, `bientot/bientot.js:112-141` | partiel | Windows | Groupe Mode développeur : contrôles inactifs |
| 96 | Tableau de bord du développement (mode développeur) + Exporter | Avancé | `locaux/tableau.js`, `diamond/fonctionnalites/tableau-de-bord/ecran/tableau-diamond.js` | marche | Windows | « Exporter » à vérifier sous Windows (TdB f) |
| 97 | Copier les réglages de l'autre jeu | `#optCopyGame` (barre du jeu) | `demarrage.js:194-199` | marche | nav (confirmation) | |

## 8. Hors interface principale

| # | Fonctionnalité | Page / accès | Fichiers principaux | État | Vérifié ici | Remarques |
|---|---|---|---|---|---|---|
| 98 | Launcher portable (3 versions, lancement, test de vitesse) | `Truck-and-Coach-Hub-Launcher.exe` | `diamond/launcher/` | marche | Windows | Couleurs de l'appli : à faire (U7) |
| 99 | Mises à jour automatiques canal Diamond (SHA-256) | — | `diamond/fonctionnalites/mises-a-jour` | marche | Windows | Signature : plus tard (T5) |
| 100 | Plugin du jeu (DLL installée automatiquement) | — | crate `jeu` | marche | Windows | Plugin Rust prévu en 1.2.0 |
| 101 | Reprise de l'historique de la bêta / version normale au premier lancement | — | crates `telemetrie`, `parametres` | marche | Windows | |
| 102 | Couleur d'accent de Windows suivie | Interface → « Windows » | `coquille/src/boucles.rs`, `apparence.js` | marche | Windows | |
| 103 | News Steam, profil Steam, TruckersMP (VTC) | News, Liens, Compte | crates `steam`, `acces::vtc` | marche | réseau / Windows | |

## Décompte par état

| État | Nombre |
|---|---|
| marche | 78 |
| partiel | 14 |
| à venir | 9 |
| masqué / code mort (n° 8 `#gameChip`, n° 75 `#navMarket`) | 2 |
| **Total** | **103** |
