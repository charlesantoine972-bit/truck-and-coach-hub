# Tableau de bord — Diamond

Fil conducteur de Diamond jusqu'à la 1.0 : la refonte et les deux audits du 29 novembre 2026 (test « QA », puis interface / direction artistique / accessibilité), plus les fonctionnalités décidées avec Charles. Rapport complet : le doc « Diamond — audit et feuille de route ».

**Règles**

- Ne faire que ce que Charles a demandé ; ne pas changer ce qui existe déjà dans l'appli sans son accord.
- Refonte de l'interface : l'espace **Entreprise** (Vue d'ensemble, Feuille de route, Flotte & chauffeurs, Garages, Finances, Suivi de flotte) ne bouge pas. Ni déplacement, ni réorganisation ; seulement des corrections si Charles le demande.

- **Ce fichier est la référence pour travailler sur Diamond.** Quand Charles dit « base-toi sur le tableau de bord », partir d'ici : règles, puis « Prochaines tâches », puis « État complet ».
- **Demande absente du tableau → l'ajouter ici, tout de suite**, avant de coder : dans la bonne section, au format « Pourquoi / Comment / Où », avec la date. Puis dire à Charles si elle est **faisable maintenant** ou **quelles étapes viennent avant** (et les noter comme prérequis sous la tâche).
- Dépôt `truck-and-coach-hub`, branche `main` (depuis Diamond 1.1.4, 7 décembre 2026). Le dépôt `telemetrie-entreprise` (officielle et bêta Electron) ne se modifie pas depuis ici, sauf demande de Charles.
- Un lot = un commit poussé, avec `cargo test --workspace` (dans `diamond/`) et `npm test` (à la racine) verts. Chaque point fait est coché ici, avec le commit.
- Une version n'est publiée que sur demande de Charles (étiquette `vX.Y.Z-diamond.N`, message dans `diamond/notes-release/<étiquette>.md`).
- **Numéros de version** (décision de Charles, 9 décembre) : une version « point » (1.1, 1.2, 1.3…) annonce de **vraies nouveautés** et sort avec toutes celles prévues pour elle ; pas de version intermédiaire faite seulement de correctifs avant elle (« Rien avant la 1.2 »). Une version point **n'est pas bloquée par des problèmes mineurs** : ce qui reste (petit défaut, contrôle secondaire en échec) est noté ici et corrigé dans les **mises à jour de correction** qui suivent (1.2.1, 1.2.2…), comme les patchs réguliers d'un jeu. Charles : « si jamais tu as des fonctionnalités ou des trucs qui bloquent, ils peuvent être corrigés et portés sur les prochaines mises à jour ». Seuls bloquants (validé par Charles : « Oui, garde-les ») : la perte ou l'abîme des données du joueur, une faille de sécurité, une appli qui ne démarre plus ou ne se met plus à jour.
- Quand Charles dit « fais les fonctionnalités pas encore faites », partir de « Prochaines tâches » puis de « État complet » (cases non cochées, dans l'ordre de priorité).
- `app/` n'est plus partagée avec la version classique : une correction faite ici ne s'y reporte que si Charles le demande.
- Noyau et socle d'interface (dès qu'ils existent) : ils ne doivent jamais dépendre d'ETS2 / ATS, pour pouvoir être exportés tels quels vers une autre appli.
- Repères : **Q** = test (QA), **U** = interface (front-end), **D** = direction artistique, **A** = accessibilité, **N** = navigation et textes, **F** = fonctionnalité, **T** = technique Diamond.

Décision de Charles (1er décembre) : tout ce qui est fait jusqu'ici, préversions 0.1 à 0.7 comprises, est publié comme **Diamond 1.0** ; les lots 8 et 9 deviennent Diamond 1.1.

## Prochaines tâches (mises à jour le 7 décembre 2026)

Ordre décidé avec Charles : d'abord le rangement noyau / interface, puis le plugin Rust.

- [x] **Agents spécialisés et méthode de travail** (demande de Charles, 8 décembre). Pourquoi : éviter les modifications non demandées et vérifier chaque changement. Comment : `BRIEF.md` (VALIDÉ / DEMANDÉ / PROPOSITION), `CLAUDE.md` (cycle de modification), agents dans `.claude/agents/` (UI Designer, UX Researcher, Desktop App Engineer, Rust Refactoring Specialist, Minimal Change Engineer, Code Reviewer, Accessibility Auditor, Evidence Collector, tirés d'agency-agents ; contrôleur distinct `gardien-brief-app`), captures avant / après de l'interface (`.claude/outils/captures_avant_apres.py`). Où : racine et `.claude/`. Branche `claude/agents-et-methode`.
- [x] **Déménagement vers le dépôt `truck-and-coach-hub`** (7 décembre, Diamond 1.1.4) : historique gardé, version Electron retirée, liens et mises à jour repointés, passerelle publiée sur les deux dépôts. Commits `3fd7bee`, `efa60a6` ; passerelle `b2a5af0` sur `telemetrie-entreprise` (branche `diamond`).
- [ ] **Vérifier la passerelle 1.1.3 → 1.1.4 sur le PC de Charles.** Pourquoi : seul un vrai poste prouve que les Diamond installées suivent le nouveau dépôt. Comment : Mises à jour dans la 1.1.3 → 1.1.4 proposée, installée, réglages intacts, bouton GitHub vers `truck-and-coach-hub`. Faisable maintenant (Charles).
- [ ] **Noyau et socle d'interface génériques** (demande de Charles, 7 décembre). Pourquoi : pouvoir exporter plus tard « le noyau et l'interface » vers une autre appli sans tout refaire, et rendre la Diamond plus simple à faire évoluer. Comment : `diamond/noyau/` (fenêtre, launcher, paramètres, copies, mises à jour, notifications, pont interface ↔ Rust) et `app/socle/` (tokens, composants, mise en page, menu, thèmes, accessibilité) séparés de `fonctionnalites/` (tout ce qui est ETS2 / ATS) ; un test refuse toute dépendance du noyau ou du socle vers ETS ; un test ouvre une « appli vide » (noyau + socle, sans fonctionnalité). Rien ne change à l'écran. Ne rendre générique que ce qui est déjà commun, rien « au cas où ». Où : `diamond/coquille/`, `diamond/fonctionnalites/parametres*`, `mises-a-jour`, `launcher/`, `app/commun/`, `app/styles/`. Faisable maintenant.
- [ ] **Noyau et socle d'interface dans un dépôt GitHub privé** (demande de Charles, 7 décembre). Pourquoi : un seul endroit pour le noyau et l'interface, accessible seulement à Charles ; les applis s'en servent sans se copier des fonctions entre elles. Comment : dépôt privé (nom à choisir), sans aucune fonctionnalité de jeu ; noyau en crates Rust, interface en dossier versionné ; publié par étiquettes (`v1.0.0`…) ; chaque appli l'utilise à une version fixée (dépendance Git dans `Cargo.toml`, interface copiée au build) et y branche ses fonctionnalités (pages, entrées du menu, commandes) par un point d'entrée unique. Le build de la Diamond (dépôt public) a besoin d'une clé de lecture du dépôt privé, rangée dans les secrets GitHub. Où : nouveau dépôt ; `diamond/Cargo.toml`, `diamond/coquille/tauri.conf.json`, `.github/workflows/diamond.yml`. Prérequis : la tâche « Noyau et socle d'interface génériques » faite et stable dans la Diamond ; Charles crée le dépôt privé et me donne l'accès ; une clé de lecture ajoutée par Charles dans les secrets du dépôt `truck-and-coach-hub`.
- [ ] **Plugin 100 % Diamond, en Rust — Diamond 1.2.0** (la 1.2.0 est publiée sans le plugin, sur demande de Charles du 9 décembre ; le plugin viendra dans une version suivante, numéro à décider) (demande de Charles, 7 décembre : « trêve technique », plus aucune base de l'ancienne version). Pourquoi : l'officielle et la Diamond partagent la même DLL (`telemetrie_entreprise.dll`, C++ 1.5.0) et le même port (47311) ; elles se remplacent le plugin et ne peuvent pas tourner en même temps. Comment : nouvelle crate `plugin` (bibliothèque Windows en Rust, fonctions `scs_telemetry_init` / `scs_telemetry_shutdown` du SDK SCS), DLL `truck_coach_hub_diamond.dll`, port propre à Diamond ; mêmes messages au début (les tests de la télémétrie restent valables), format plus rapide ensuite ; Diamond n'installe plus que son plugin et ne touche jamais à l'ancien (proposer de le retirer seulement si Charles le décide). Où : `diamond/fonctionnalites/plugin/` (nouveau), `jeu/src/installation.rs` (`DLL_NAME`), `telemetrie/src/lib.rs` (`PORT`), `diamond.yml` (compilation de la DLL), `coquille/tauri.conf.json` (chemin de la DLL dans `resources`, constat des agents du 8 décembre). Prérequis : le rangement noyau / interface (conseillé, pas obligatoire). Essai en vrai jeu par Charles obligatoire avant publication.
- [ ] **Ligne « La Diamond a déménagé » dans le README de `telemetrie-entreprise`.** Pourquoi : les visiteurs de l'ancien dépôt doivent trouver la Diamond. Comment : une ligne et un lien en haut du README de `main` (accord de Charles à confirmer). Faisable maintenant.
- [ ] **Supprimer la branche `diamond-passerelle`** de `telemetrie-entreprise`. Pourquoi : identique à `diamond`, plus utile. Comment : après la vérification de la passerelle par Charles.
- [ ] **Titre complet des Releases** (« Diamond 1.1.4 » au lieu de « Diamond 1.1 »). Pourquoi : le workflow ne garde que deux chiffres. Comment : `$titre` dans `.github/workflows/diamond.yml`. Faisable maintenant, si Charles le veut.

- [ ] **Plan de la Diamond 1.2 — DEMANDÉ** (plan accepté par Charles le 9 décembre au soir ; audit complet demandé le 9 décembre : « revoir l'entièreté de l'application… des fonctionnalités en double qui ne pointent plus vers les bons trucs »). Pourquoi : remettre l'appli à plat sans casser aucune fonctionnalité. Comment : `diamond/propositions/plan-1.2.md` (verdicts des 8 agents, carte des liens et doublons, 12 lots dans l'ordre, 17 décisions avec recommandation) ; inventaire de référence « rien de perdu » `diamond/propositions/audit-1.2/inventaire.md` (103 fonctionnalités). Où : toute l'appli. Lot 1 (nettoyage sûr et liens faux) fait sur `claude/v1.2`, fusionné dans `main` le 9 décembre à la demande de Charles. Charles demande les lots 2, 3 et 4 maintenant (« aux 4 lots du moins »).
  - [x] **Lot 2 de la 1.2 — sûreté des données et fermeture propre** (demande de Charles, 9 décembre ; commit `beaadca`). Pourquoi : risques de perte de données et appli qui reste ouverte sans fenêtre (audit du 9 décembre). Comment : historique et réglages restaurés au démarrage écrits tout de suite ; plus jamais de reprise de l'historique Electron par-dessus un historique Diamond (copie de secours ou fichier abîmé présent) ; fenêtre principale fermée → l'appli s'arrête (plus de processus invisible avec le HUD) ; « Installer et fermer » : refusé pendant une analyse des mods ou en double, historique enregistré et carte arrêtée avant, installateur lancé, puis seulement s'il démarre télémétrie arrêtée et fermeture, sinon message clair (sans boucle) et journal, « vDiamond » corrigé ; restes d'analyse des mods (`%TEMP%\tch-mods-*`) et `.tmp` de plus d'une heure effacés au démarrage ; `mods.ouvrir` refuse un nom avec « : » ; import / restauration : une écriture impossible n'est plus présentée comme « valeur refusée », jeu actif remis, message honnête ; préférences locales, aperçu des rangs et fichiers du launcher abîmés mis de côté (`.corrompu-<ms>.json`) au lieu d'être écrasés. Où : `telemetrie` (etat, reprise, lib), `parametres` (reglages, lib), `parametres-locaux/preferences.rs`, `acces/fournisseur.rs`, `mods`, `coquille` (main, locaux, commandes/mise_a_jour, commandes/mods), `launcher/src/main.rs`, `app/fonctionnalites/mises-a-jour/mises-a-jour.js`. Tests ajoutés (7, chacun échoue sans son correctif). La coquille compile et se teste maintenant aussi sous Linux (paquets GTK installés dans la session). Reste noté : « Installer à la fermeture » ne vérifie pas une analyse des mods en cours ; le calque « Installation… » dit « l'appli restera fermée » alors que « Installer et fermer » la relance (texte, lot 5) ; écritures sans `sync_all` (DLL, reprise, launcher : lot 7).
  - [x] **Lot 3 de la 1.2 — liens externes, notes de version, Market, page HUD** (demande de Charles, 9 décembre ; décisions 1, 2, 4, 5, 12 ; commit `4742b8d`). Pourquoi : liens externes morts (dont le code source de la carte exigé par la GPL), notes de l'ancienne version encore chargées, fenêtre Nouveautés sur la mauvaise version, Market visible malgré le réglage, choix de Charles pour la page HUD. Comment : tous les liens externes passent par `openLink` (nouvelles clés `signalements`, `code-carte`, `tsmap` ; actus Steam : `actu:<jeu>:<adresse>`, ouverte seulement si Rust a reçu cette adresse de Steam), ouverture automatique des liens par le plugin coupée ; `app/data/notes-version.js` (version Electron) retiré, la rubrique « Préversions » revient ; la coquille passe aussi le numéro complet (`?n=1.1.4`) et la fenêtre Nouveautés montre la note de cette version ; Market masqué quand « Pages en préparation » est éteint (si on est dans les Paramètres, on y reste) ; balises CSP de `index.html` / `hud.html` alignées sur `tauri.conf.json` (tuiles `tchmap.localhost`, IPC) ; page HUD : l'interrupteur revient, synchronisé avec celui de la tuile de Modes de jeu (Paramètres → HUD garde l'état écrit). Où : `diamond/coquille/src/main.rs`, `commandes/jeu.rs`, `fonctionnalites/jeu`, `fonctionnalites/steam/src/actus.rs`, `app/index.html`, `hud.html`, `demarrage.js`, `commun/navigation.js`, `commun/structure.css`, `news/news.js`, `hud/hud.js`, `choix-du-jeu/choix-du-jeu.js`, `mises-a-jour-diamond.js`, `CONTRAT-NOYAU.md`, test `tests/liens.test.js` (3e test). Reste noté : lien « TruckSim Maps » dans l'iframe de la carte (attribution GPL) toujours sans effet → lot 5 ; badge « Ta version » des notes jamais affiché (numéro sur deux chiffres) → lot 5 ; `raw.githubusercontent.com` dans la balise CSP mais bloqué par Tauri (sans effet).
  - [x] **Lot 4 de la 1.2 — accessibilité AA** (demande de Charles, 9 décembre ; commit `2c94827`). Pourquoi : audit du 9 décembre (non conforme AA). Comment : focus clavier jamais caché sous la barre d'état ni sous la barre de page (`scroll-padding` sur `.main`) ; contraste élevé de Windows : texte sur l'accent lisible (boutons principaux, Lancer, option choisie, lien d'évitement, logo, badge) ; `<main tabindex="-1">` (plus d'arrêt de tabulation invisible) ; zones annoncées réduites (Accueil « En cours » : focus gardé, nouvelle mission annoncée ; Actus : « N actualités ») ; bulle « ? » de la barre flottante visible au survol et au clavier ; recherche des réglages : nombre de résultats annoncé, rôles corrigés ; `tabpanel` orphelins des Paramètres → `region` ; « Détails : <mode> » ; nom accessible de « Ouvrir le Suivi de flotte… » égal au texte visible ; Carte : zone nommée, zoom en français, choix du jeu en `aria-pressed` ; HUD en jeu : alertes avec ⚠ / ‼ en plus de la couleur, étiquettes plus claires (lisibles sur décor clair). Où : `commun/cadre.css`, `commun/accessibilite.css`, `index.html`, `accueil/accueil.js`, `news/news.js`, `outils/outils.js` et `.css`, `parametres/parametres.js`, `bientot/bientot.js`, `demarrage.js`, `modes/page.js`, `carte/carte.js`, `hud-truck.css`, `hud-coach.css`, test `tests/liens.test.js` (4e test). Ajout de l'équipe : étiquettes du HUD plus claires (#c9ccd2). Poignée de largeur du menu : vérifiée, déjà correcte (valeur exposée dès le chargement). Reste noté : reflow à 320 px (décision « textes 150 / 200 % ») ; essais NVDA, thèmes de contraste Windows 11 et HUD en jeu par Charles ; Feuille de route : la flèche droite ne change pas d'onglet.
  - **Décisions de Charles du 9 décembre (§ 5 du plan, réponse « du 1 au 17 ») — toutes les recommandations de l'équipe acceptées :**
    1. Page HUD : l'interrupteur revient en haut de la page HUD (choix A), synchronisé avec celui de la tuile de Modes de jeu (change la décision k du matin). → lot 3
    2. Market masqué quand « Pages en préparation » est éteint. → lot 3
    3. Ancien menu Market et pages orphelines retirés ; aperçu de la tablette gardé (en `<template>`). → lot 6
    4. Notes de la version Electron (`app/data/notes-version.js`) retirées. → lot 3
    5. Fenêtre Nouveautés comparée sur trois chiffres (1.1.4). → lot 3
    6. Programme bêta retiré d'un coup. → lot 6
    7. Bilan → Éditeur : boutons masqués quand l'Éditeur est éteint. → lot 5
    8. « Paramètres » ouvre le dernier dossier utilisé ; « Paramètres du jeu » ouvre Jeu (choix B). → lot 5
    9. Titres des pages en français (Actus, Aide), barre globale en anglais ; dossier « Aide » des Paramètres renommé « Infos ». → lot 5
    10. Pastille « NOUVEAU » affichée seulement s'il reste des notes non lues. → lot 5
    11. Lot 2 (sûreté des données) avant tout rangement. → fait dans l'ordre
    12. Liens externes par la table fixe de l'appli (`openLink`), pas par une permission du système. → lot 3
    13. Signature de l'installeur avant la 1.2 publique (certificat à obtenir par Charles). → lot 9 **Changée par Charles le 9 décembre : « 1.2.0 sans signature »** — la 1.2.0 est publiée sans signature ; la signature reste à faire au lot 9 pour une version suivante.
    14. Interface : arrondis actuels 10 / 16 px gardés (écrits dans les tokens), une seule taille d'interrupteur, de bouton et de carte, test anti-styles en dur avec plafond. → lot 8
    15. Livrées : commencer par le générateur de mod, avec une tuile « Atelier livrée » (Charles : « c'est absolument ce que je voulais, les gabarits »). → lot 10
    16. Alt + ← partout où il y a un Retour. → lot 5
    17. Nouvelles fonctionnalités dans l'ordre : fiche chauffeur, Discord, convoi. → lot 11
  - [x] **Lot 1 de la 1.2 — nettoyage sûr et liens faux** (branche `claude/v1.2`, commit `4a80a8d`, 9 décembre ; à fusionner sur demande de Charles). Pourquoi : liens qui menaient au mauvais endroit et restes de la version Electron prouvés inutiles. Comment : « Game » depuis le Market ramène à l'espace du jeu (plus d'ancien menu Market) ; Retour des Paramètres ramène au Market, à la page de départ après Ctrl+F, à Aide / Actus dans l'espace ; focus rendu à l'entrée du menu après Retour ; CSS jamais utilisé retiré ; alias `statBox` → `kpi` ; trois branches Electron retirées ; commentaires et `app/LISEZ-MOI.md` à jour ; nouveau test `tests/liens.test.js` (chaque entrée de menu et lien interne mène à une page existante ; retours). Où : `app/demarrage.js`, `news/news.js`, `parametres/parametres.js`, `outils/outils.js`, 7 feuilles CSS, `tests/liens.test.js`, `package.json`. Rien de visible ne change (captures avant / après : 0 pixel) ; 43 fonctionnalités de l'inventaire vérifiées sans perte. Reste noté : `lastView.market` jamais mis à jour (Retour vers la vitrine, pas la fiche).
- [ ] **PROPOSITION — Visualiseur 3D des livrées** (atelier d'idées demandé par Charles le 9 décembre). Pourquoi : voir si une livrée tombe bien sur le camion (Volvo FH, Scania R) sans la boucle exporter → jeu → concessionnaire. Comment : voir `diamond/propositions/visualiseur-3d-livrees.md` (ordre conseillé : générateur de mod de livrée → lecteur d'archives qui sort les textures, avec plafonds → gabarit exact à plat avec rechargement automatique → 3D pour FH et R ; « OpenIV complet » écarté). Où : programme séparé `tch-livree/` (GPL), `tch-map/lecteur/`, Market → Créer une livrée. Prérequis : décisions de Charles (périmètre, écriture dans `Documents/<jeu>/mod`, place de l'outil tant que le Market est masqué), licences et EULA vérifiées, contrat de sécurité.
- [ ] **BLOQUANT — Diamond ne se lance plus au 2e lancement** (signalé par Charles le 9 décembre). Constat : « depuis la 1.1.4, au 1er lancement ça va ; au 2e lancement, l'application ne se lance pas ». Classement : bloquant selon la règle des numéros de version (appli qui ne démarre plus) — à régler avant la sortie de la 1.2.0. Pourquoi : un joueur qui ne peut plus relancer l'appli perd tout (HUD, télémétrie, carte). Comment : reproduire chez Charles (journal de l'appli, processus restés ouverts — appli, HUD, carte Node —, verrou d'instance unique, état laissé par la mise à jour 1.1.3 → 1.1.4 ou par la fermeture), puis corriger et ajouter un test ; vérifier aussi que la 1.2.0 ne l'a pas déjà corrigé (lot 2 : « fenêtre fermée = appli arrêtée », fermeture propre). Où : à déterminer (`diamond/coquille/`, `fonctionnalites/mises-a-jour`, `launcher`). Constat sur le PC de Charles (9 décembre, 21 h, Diamond 1.1.4 installée) : `truck-coach-hub-diamond.exe` tourne encore depuis 19 h 12 avec deux `node.exe` (carte), **sans fenêtre principale** (seule la fenêtre cachée de l'instance unique, `…-siw`) ; le journal ne note que les démarrages. Hypothèse forte : la fenêtre fermée laisse l'appli tourner en arrière-plan ; au lancement suivant, l'instance unique renvoie vers ce processus qui n'a plus de fenêtre à montrer → rien ne s'affiche. Le lot 2 de la 1.2 (`beaadca`, « fenêtre fermée = appli arrêtée ») vise ce cas : à vérifier en vrai avec un build de `main`. Contournement en attendant : terminer « Truck and Coach Hub Diamond » dans le Gestionnaire des tâches, puis relancer.
- [ ] **Release en brouillon** (demande de Charles, 9 décembre : « Peux-tu me faire le push d'une release ? Comme ça j'ai la release 1.1 et 1.2 », puis « Brouillon » plutôt qu'une 1.2.0 publiée pour tous). Pourquoi : avoir la 1.2.0 rangée dans les Releases et pouvoir la tester sans la sortir (décision « Rien avant la 1.2 ») : un brouillon n'est visible que des propriétaires du dépôt et la mise à jour automatique l'ignore (`canal.rs`, filtre `draft`). Comment : étiquette `brouillon-vX.Y.Z-diamond.N` ou case « Brouillon » du bouton « Run workflow » ; Release créée avec `--draft` ; un nouveau brouillon du même numéro remplace l'ancien ; une Release déjà publiée n'est jamais remplacée ; la vraie publication du même numéro remplace le brouillon par une Release neuve. **Ne jamais cliquer « Publish release » sur le brouillon** : il partirait chez tous les joueurs (avertissement écrit en tête de ses notes). Refaire un brouillon du même numéro : supprimer puis repousser l'étiquette `brouillon-…` (ou la forcer). Relu : desktop-app-engineer (aucun bloquant). Où : `.github/workflows/diamond.yml`.
- [ ] **Publication de la Diamond 1.2.0** (demande de Charles, 9 décembre : « mettre la mise à jour en public », « 1.2.0 sans signature » ; **puis, le même jour : « Rien avant la 1.2 »** — pour Charles, un numéro « point » annonce de vraies nouveautés : la 1.2.0 ne sort qu'avec toutes les fonctionnalités prévues — lots 5 à 11, Atelier livrée étapes 2 et 3, catalogue du jeu —, et sans aucun des trois bloquants (règle « Numéros de version ») ; aucune version intermédiaire, pas de 1.1.5 ; étiquette non posée). Pourquoi : `main` contient les lots 1 à 4 de la 1.2, les constats a à l, la carte fidèle au jeu et le mode développeur, mais aucune version publiée depuis la 1.1.4. Comment : numéro 1.2.0 (package.json, diamond/package.json, tauri.conf.json, Cargo workspace), notes dans `NOTES-VERSION.md` et `notes-release/v1.2.0-diamond.1.md`, étiquette `v1.2.0-diamond.1` (le workflow construit et publie la pré-version). Installeur non signé (décision 13 changée). Où : fichiers cités, `.github/workflows/diamond.yml` inchangé (mode brouillon ajouté à part, voir « Release en brouillon »). Correction en route : le build GitHub échouait depuis le lot 2 (« Tests des fonctionnalités ») — deux tests de `tch-acces` partageaient le dossier temporaire « abime » en parallèle ; nom distinct dans `fournisseur_tests.rs`. L'étiquette n'est posée qu'une fois le build de `main` vert.
- [~] **Templates de livrées à jour, tirés du jeu** (étape 1 faite : commit `e869bfe`, 9 décembre — 2 123 templates générés sans erreur sur ETS2 1.62 ; **étape 2 faite** le 9 décembre, lot 10 de la 1.2, commit `COMMIT_ETAPE2` : tuile Outil « Atelier livrée » dans Modes de jeu et page « Atelier livrée » (jeu → véhicule → « Préparer les templates » → cabine ou accessoire → aperçu à plat → export PNG d'un template ou de tout le véhicule dans un dossier choisi, sans rien écraser) ; `tch-livree` lancé comme programme séparé avec sortie `--json` et `--liste`, délai maximal (2 min liste, 15 min véhicule), dossier de sortie imposé (`<données>/Atelier livrée`, seul le dernier véhicule gardé), `--vehicule` et `--langue` vérifiés par Rust, jamais d'écriture dans `Documents/<jeu>/mod`, Node arrêté à la fermeture et avant une mise à jour ; crate `fonctionnalites/livree`, fonctions `livree.*` dans `CONTRAT-NOYAU.md`, `tch-livree/` dans l'installeur ; à vérifier par Charles : la page dans l'appli installée (essai réel fait côté Rust sur ETS2 1.62, interface vérifiée avec un pont simulé) ; étape 3 à faire) (demande de Charles, 9 décembre : « Dans le Hub », « Oui, templates d'abord » ; passe avant le générateur de mod de la décision 15, sur sa demande). Pourquoi : le pack communautaire de Charles date de la 1.59 (Carsmaniac) ; il n'a aucun car (MAN Lion's Coach, Scania Touring, Volvo 9700) et il lui manque une quinzaine de remorques. Comment : programme séparé `tch-livree/` (GPL-3, comme la carte, car il réutilise `tch-map/lecteur`) ; il lit les modèles (`.pmd` / `.pmg`) de l'installation du joueur, garde les pièces peintes et dessine leurs contours UV en PNG, un dossier par véhicule et par cabine. Produit chez le joueur à partir de son jeu, jamais redistribué ; formats documentés d'après ConverterPIX et SCS Blender Tools sans en reprendre le code ; gabarits communautaires jamais intégrés (comparaison locale seulement). Ordre : Volvo FH6 comparé au pack 1.59, puis cars, puis remorques et autres camions ; branchement dans l'appli (tuile « Atelier livrée ») ensuite. Où : `tch-livree/`. Faisable maintenant ; à vérifier par Charles : une livrée faite sur ces templates, en jeu. **Précision de Charles (9 décembre) : il veut un outil façon OpenIV dans l'appli** (voir la 3D, exporter l'UV déplié, importer sa texture) ; ordre validé (« Oui, cet ordre ») : 1) lecteur de modèles et export des templates (`tch-livree/`) ; 2) page « Atelier livrée » (choisir véhicule et cabine, voir et exporter l'UV) ; 3) visualiseur 3D, avec une option pour importer une texture et la voir sur le modèle (précision de Charles : pas de création de mod à cette étape, et la livrée Maywood Logistique n'y est pas importée ; le générateur de mod reste la décision 15). Reste écarté : l'explorateur qui exporte modèles et textures du jeu (proposition du visualiseur, § 2).
- [ ] **Catalogue du jeu : DLC, accessoires et livrées lus et décrits** (demande de Charles, 9 décembre : « Oui, inscris-le » ; après les lots 9 à 11 ; **fait partie de la 1.2.0**, décision « Rien avant la 1.2 »). Pourquoi : que toutes les DLC, récentes ou anciennes, soient lues, comprises et décrites dans l'appli, avec ce qui est modifiable. Comment (étude ux-researcher + desktop-app-engineer du 9 décembre) : 1) noms officiels en français (`locale/<langue>`) et DLC installés (manifestes `dlc_*.manifest.sii` : nom, `features[]` ; ne jamais lire ni afficher `secret_key`) ; 2) catalogue des DLC, accessoires et livrées par véhicule (prix, niveau, emplacements, `suitable_for`), avec ce qui est réglable en jeu (couleurs libres ou verrouillées des livrées, accessoires peints) et ce qui est remplaçable par mod (renvoi vers l'Atelier livrée). Les changements dans la sauvegarde (couleurs, accessoires) ne font pas partie de cette demande : PROPOSITION à part, à tester en vrai jeu. Lecture chez le joueur seulement, rien de redistribué ; lecture des archives dans un programme séparé GPL-3 (à côté de `tch-livree/`), cache JSON local lié à la version du jeu ; lire aussi un `def/` posé hors archive dans le dossier du jeu (cas Holland Style chez Charles). Où : programme séparé à créer ou `tch-livree/` élargi ; page à placer (PROPOSITION ux-researcher : nouvel espace « Catalogue du jeu », une page par question ; espace Entreprise non touché) — à décider avec Charles. Prérequis : lots 9 à 11 ; ETS2 seul ou ETS2 et ATS ensemble, à décider. Autres idées de l'étude, PROPOSITIONS non demandées : guide d'achat des camions, planificateur de cargaisons, entreprises et ferries sur la carte ; « lignes de car » à reformuler (le jeu génère les lignes).
- [x] **Fond de la carte tiré du jeu seulement** (demande de Charles, 9 décembre : « code les deux » ; commit `73b3f03`). Pourquoi : le jeu n'a pas de fond de carte ; les côtes réelles (Natural Earth, recalées sur les villes) dessinées au-delà du contenu du jeu peuvent paraître décalées. Comment : les terres réelles ne sont plus dessinées ; le fond = silhouette du contenu du jeu (routes, carrefours, zones, villes) et ses vides fermés ; les terres réelles recalées servent seulement, en interne, à décider si un vide fermé est de la terre ou un lac / une mer. Où : `tch-map/outils/extraction/terre.ts`, `tuiles.ts` (`FORMAT` 5), `diamond/fonctionnalites/carte/src/jeu.rs` (`CARTE_FORMAT`). Faisable maintenant.
- [x] **Autoroutes de la carte en un seul trait aux zooms éloignés** (PROPOSITION inscrite le 9 décembre après sa remarque « le fond de carte et les routes ne sont pas à la même distance, il y a des décalages », puis demandée par Charles le même jour : « code les deux » ; commit `73b3f03`). Limite : les autoroutes faites de deux routes à sens unique (sans axe dans le jeu) restent en deux traits. À vérifier en vrai par Charles : carte du jeu (touche M) aux mêmes endroits, lacs et mers intérieures restés de l'eau, seuil du zoom 11. Pourquoi : comparaison du 9 décembre entre les 170 954 nœuds de routes d'ETS2 1.62.3.3 et les routes de TCH Map : 88 % tombent à 0 m, le découpage en tuiles ajoute 1,5 m en médiane ; les ~20 000 écarts de 100 à 290 m sont tous des routes à 2 × 2 voies ou plus : TruckSim Maps dessine les deux chaussées décalées de l'écart du jeu (`offset / 2 + voies × 4,5 / 4`, environ 5 à 8 m de jeu), soit ~105 à 150 m une fois l'échelle du jeu (~1/19) ramenée à la carte réelle. Les chaussées sont justes à l'échelle du jeu, mais une autoroute apparaît en deux traits bien séparés, plus écartés que sur la carte du jeu : c'est l'impression de décalage. Comment : aux zooms éloignés, une autoroute = un seul trait plus épais sur l'axe du jeu (sans décalage) ; les deux chaussées seulement en zoomant (seuil à régler sur captures). Où : `tch-map/outils/extraction/` (garder l'axe des routes à deux chaussées dans les tuiles, `build.mjs` pour le code TruckSim Maps), `tch-map/viewer/carte.js` (couches par zoom), `tuiles.ts` (`FORMAT` 5) et `CARTE_FORMAT` dans `diamond/fonctionnalites/carte/src/jeu.rs`. Faisable maintenant. Vérification : capture de la carte du jeu (touche M) comparée au même endroit.
- [x] **Mode développeur plus facile à ouvrir, toujours caché** (demande de Charles, 9 décembre : « la rendre plus accessible, mais tout en étant cachée » ; options de l'ux-researcher, Charles choisit A + B ; commit `c35393c`). Pourquoi : 7 clics à moins de 3 s d'écart dans Paramètres → Avancé, c'est trop exigeant. Comment : deux portes en plus, les 7 clics restent : le mot « tchdev » tapé **en entier** dans « Rechercher un réglage » (un seul résultat, rien pendant la frappe) et **Ctrl + Maj + F12** depuis n'importe quel écran (sans effet si le joueur a donné cette touche à une autre action, ou pendant une fenêtre ouverte) ; les deux ouvrent Paramètres → Avancé sur le groupe, l'annoncent et mettent le focus sur « Masquer ». Une seule fonction `pbActiverModeDev`. Aucune protection de sécurité touchée. Où : `app/fonctionnalites/parametres/bientot/bientot.js`, `bientot/page-avance.js` (texte de « Masquer »), `parametres/parametres.js` (`runOptSearch`). Question laissée à Charles : s'il **perd** le mode (mise à jour, réinstallation), l'option D (activation automatique sur son PC) réglerait la cause.

### Constats des agents (8 décembre)

Relecture du 8 décembre par les agents spécialisés ; lot de corrections demandé par Charles le 9 décembre (phase 1). Les numéros de ligne sont indicatifs.

**À corriger (demande de Charles du 9 décembre)**

- [x] **a. Jeton GitHub rangé après le checkout.** Pourquoi : `actions/checkout` laisse le jeton d'écriture dans `.git/config` pour toutes les étapes suivantes (npm, build, programmes lancés). Comment : `persist-credentials: false` ; l'étape Release garde son `GH_TOKEN`. Où : `.github/workflows/diamond.yml`.
- [x] **b. Copie d'origine de `config.cfg` jamais écrasée.** Pourquoi : `config.cfg.avant-truck-coach-hub` est réécrite à chaque modification ; la vraie copie d'origine est perdue dès la deuxième. Comment : l'écrire seulement si elle n'existe pas encore ; test. Où : `diamond/fonctionnalites/atelier/src/config.rs` (~l. 44-46).
- [x] **c. Réglages abîmés impossibles à mettre de côté.** Pourquoi : si le renommage du `reglages.json` abîmé échoue, l'appli repart et peut l'écraser à la première écriture. Comment : bloquer l'écriture comme `telemetrie/src/historique.rs` (~l. 78-90), avec une erreur honnête ; test. Où : `diamond/fonctionnalites/parametres/src/stockage.rs` (~l. 96).
- [x] **d. Écriture atomique des réglages forcée sur le disque.** Pourquoi : sans `sync_all`, une coupure juste après le renommage peut laisser un fichier vide. Comment : `sync_all` du `.tmp` avant le renommage. Où : même fichier, `ecrire_atomique` (~l. 117).
- [x] **e. Verrou de la télémétrie « empoisonné ».** Pourquoi : après une erreur dans un fil, le verrou refuse tout et la télémétrie se tait (plus de relevés, plus de sauvegarde finale). Comment : `unwrap_or_else(|p| p.into_inner())`. Où : `diamond/fonctionnalites/telemetrie/src/lib.rs` (~l. 121-123, `Drop` ~l. 42, fil UDP ~l. 75).
- [x] **f. Export du tableau de bord introuvable dans l'appli.** Pourquoi : `exporterTableau` est branché côté Rust mais absent de la liste `locaux` du pont : le bouton ne fait rien. Comment : l'ajouter à `CONTRAT.locaux`. Où : `diamond/coquille/src/pont.js` (~l. 85-86).
- [x] **g. Carte arrêtée avant l'installation d'une mise à jour.** Pourquoi : les programmes de la carte (Node) restent ouverts et peuvent bloquer l'installateur. Comment : `EtatCarte::arreter` après la télémétrie. Où : `diamond/coquille/src/commandes/mise_a_jour.rs` (~l. 68-75, `version_installer`).
- [x] **h. Test de cohérence des commandes lancé sous Windows.** Pourquoi : `coherence.rs` (main.rs / build.rs / capabilities / pont.js d'accord) ne tourne jamais : la coquille ne compile pas sous Linux. Comment : étape `cargo test -p truck-coach-hub-diamond` dans le workflow, après l'étape qui prépare Node. Où : `.github/workflows/diamond.yml`. À vérifier au premier build Windows.
- [x] **i. Test réseau moins fragile.** Pourquoi : `mission_par_udp_puis_sauvegarde_finale` échoue parfois sur une machine chargée (100 essais de 20 ms). Comment : 500 essais. Où : `diamond/fonctionnalites/telemetrie/src/lib.rs` (~l. 254-266).
- [x] **j. Page Mods : couleurs en tokens et état écrit.** Pourquoi : couleurs en dur (#e5534b, #e0a030, #3fb27f) qui ignorent le thème clair et les modes daltonisme ; l'état n'est donné que par la couleur de la pastille. Comment : `--danger` / `--warn` / `--ok`, l'état en mots à côté de la pastille (« À corriger », « À vérifier », « OK ») ; « Ta sauvegarde en a besoin : ne pas retirer » ≥ 4,5:1 en sombre et en clair. Où : `app/fonctionnalites/mods/mods.css` (~l. 9 et 14), `mods.js` (~l. 25-37).
- [x] **k. HUD : un seul interrupteur** (décision VALIDÉE par Charles : les réglages restent dans Paramètres → HUD). Pourquoi : trois interrupteurs pour la même chose (tuile HUD de Modes de jeu, page HUD, Paramètres → HUD). Comment : la tuile HUD de Modes de jeu garde le seul interrupteur ; la page HUD et Paramètres → HUD affichent « HUD activé / désactivé » avec un lien vers la tuile ; phrase d'aide périmée corrigée ; « ← Modes de jeu » en haut de la page HUD. Rien d'autre. Où : `app/index.html` (~l. 419 et ~l. 799), `fonctionnalites/hud/hud.js`, `demarrage.js`, `parametres/locaux/raccourcis.js` (raccourci HUD).
- [x] **l. Accessibilité.** Pourquoi : focus perdu ou fenêtres fermées par erreur au clavier. Comment : la barre flottante de l'éditeur rend le focus après redessin ; `scroll-padding-bottom` sur `main.with-atfloat` (« Appliquer à la sauvegarde » n'est plus caché dessous) ; Échap dans Paramètres ignoré dans un champ de saisie ; Échap dans une confirmation ouverte depuis « Détails » ne ferme plus « Détails ». Où : `outils/outils.js` (~l. 78-81), `commun/cadre.css`, `demarrage.js` (~l. 245-250), `commun/utilitaires.js` (~l. 22), `modes/page.js` (~l. 50).

Fait le 9 décembre (phase 1, commit `e5012bb`). Points restant à vérifier sous Windows : h (premier build), g (mise à jour réelle avec la carte ouverte), f (bouton « Exporter » du tableau de bord).

- [x] **g bis. Analyse des mods en cours pendant une mise à jour** (fait au lot 2 de la 1.2 : « Installer et fermer » refusé pendant une analyse, restes `tch-mods-*` effacés au démarrage ; reste « Installer à la fermeture ») (signalé par l'agent desktop-app-engineer à la relecture du 9 décembre). Pourquoi : l'analyse des mods lance son propre `node.exe`, arrêté ni avant l'installation ni à la fermeture : l'installateur peut ne pas remplacer `node.exe`. Comment : refuser « Installer » tant qu'une analyse tourne (`EN_COURS` de `coquille/src/commandes/mods.rs`), ou garder une poignée sur le processus pour l'arrêter. Où : `coquille/src/commandes/mise_a_jour.rs`, `commandes/mods.rs`, `fonctionnalites/mods/src/lib.rs`. Pas fait : hors de la demande et la coquille ne compile pas ici (à décider par Charles).
- [ ] **Clippy refuse `atelier/src/edition.rs:7`** (`doc_lazy_continuation`, défaut antérieur, vu à la relecture). Comment : corriger la ligne de documentation. Pas fait : hors demande.

**Décisions de Charles en attente (notées seulement, rien n'est fait)**

- Arrondis : maquette 4 / 8 px, appli 10 / 16 px. Recommandation des agents : garder l'actuel. — décision de Charles en attente
- Effacement des anciennes copies de secours (règle, nombre, âge). — décision de Charles en attente
- Textes agrandis à 150 / 200 % (pages qui débordent). — décision de Charles en attente
- Code mort (`#navMarket`, `.mkcard`). — décision de Charles en attente
- Fil d'Ariane (garder, simplifier ou retirer). — décision de Charles en attente
- Libellés du menu et des titres, et « bus » → « car » partout. — décision de Charles en attente
- Tailles des interrupteurs, des boutons et des cartes (unifier). — décision de Charles en attente
- Test qui refuse les styles en dur (U2). — décision de Charles en attente
- Découpe noyau / ETS de `parametres` et `parametres-locaux`. — décision de Charles en attente
- Crate http commune (T4). — décision de Charles en attente
- Chemin de la DLL dans `coquille/tauri.conf.json` : ajouté au « Où » de la tâche « Plugin 100 % Diamond, en Rust ». — noté
- Délai maximal de l'analyse des mods. — décision de Charles en attente
- Taille maximale de décompression (`tch-map/lecteur/archive.js`). — décision de Charles en attente
- Verrou contre deux modifications simultanées d'un même profil. — décision de Charles en attente
- Version de la fiche / étiquette dans `mises-a-jour`. — décision de Charles en attente
- Publication seulement depuis `main` (contrôle dans le workflow). — décision de Charles en attente
- Jamais touchés : espace Entreprise, style de l'Accueil, barre globale en anglais.

## État complet des fonctionnalités (mis à jour le 2 décembre 2026)

Légende : `[x]` fait et publié · `[~]` fait, pas encore publié · `[ ]` à faire. Pour chaque case vide : **pourquoi** ce n'est pas fait, **comment** le faire, **où** dans le code.

### Fait (Diamond 1.0)

- [x] Appli Rust (Tauri) à part, avec ses propres données ; écran de choix ETS2 / ATS ; barre globale en anglais (Game, News, Market, Map, Settings, Support).
- [x] Télémétrie : mission en direct, km chargés / à vide, Suivi de flotte, historique, Feuille de route (trajets, calendrier, rapports, dépenses).
- [x] HUD par-dessus le jeu, réglages et aperçu.
- [x] Entreprise lue dans la sauvegarde : Vue d'ensemble, Flotte, Garages, Finances.
- [x] Truck & Coach Tools : profils, analyse, copies, restauration, duplication, console, convoi, caméras, mods.
- [x] Modification des sauvegardes (22 outils), identique au JS, nombres vérifiés, écriture atomique.
- [x] Modes de jeu : Mode réaliste (blocages, pages Camions / Coach Tools masquées, chronotachygraphe complet, vitesse, permis, surcharge, entretien, pneus, batterie, panne sèche, coûts estimés), HUD, Éco-conduite, Confort des passagers, Annonces vocales, Carrière / comptabilité.
- [x] Rentabilité des missions et débrief de fin de mission (note A à E).
- [x] Paramètres locaux : Notifications, Raccourcis, Langue & région, Audio, Gestion, Données, Avancé, préférences de mise à jour.
- [x] Carte du jeu (fichiers du jeu + DLC) et carte de secours.
- [x] Mise à jour automatique (canal Diamond), launcher avec test de vitesse.
- [x] Accessibilité (contrastes mesurés, modes daltonisme, clavier, lecteur d'écran).
- [~] Marketplace seulement dans la barre globale ; espace « Espace ETS2 / Espace ATS » ; annonces vocales « Prochain arrêt / Terminus » (car). Publiés dans la 1.0.
- [~] **Truck & Coach Tools en deux espaces** (demande de Charles, 2 décembre) : menu ☰ à trois tuiles — Espace ETS2 / ATS, **Santé de la partie** (Sauvegardes, Mods, Jeu, Profil réduit au bilan, aux noms et à la copie des réglages) et **Éditeur de partie** (Carrière — nouvelle page : argent, XP, compétences, villes, concessionnaires, agences, garages —, Camions, Remorques, Coach Tools). Mode réaliste : tout l'Éditeur de partie est masqué (retour à Santé de la partie → Sauvegardes), cadenas gardés en sécurité. Le réglage « Truck & Coach Tools » de Settings → Interface affiche les deux espaces. Où : `app/index.html`, `commun/navigation.js` (`EDITEUR_VIEWS`, côté `editeur`), `atelier/atelier.js`, `outils/outils.js`, `modes/modes.js`, `modes/page.js`.
- [~] **Changer d'espace depuis le titre** (demande de Charles, 2 décembre) : le titre en haut du menu (« ESPACE ETS2 ») devient un bouton ▾ ; la liste s'ouvre juste en dessous (glissement court, supprimé par « Réduire les animations ») avec les espaces visibles, l'espace courant coché, puis « Changer de jeu » et « Paramètres du jeu ». Clavier (Entrée, Espace, flèches, Début / Fin, Échap qui rend le focus), clic dehors, annonce au changement. Menu réduit : icône en haut, la liste s'ouvre à côté. Le bouton ☰ et la grande fenêtre des espaces sont retirés. Dans Paramètres, le titre reste un simple titre. Où : `app/index.html` (`#spaceTitleBtn`, `#spaceMenu`), `commun/navigation.js` (`openSpaces`, `closeSpaces`), `demarrage.js`, `commun/menu-lateral.css`.
- [~] **Santé de la partie toujours visible** (demande de Charles, 2 décembre) : pour tout le monde, dès l'installation, réglage allumé ou non. Où : `atelier/atelier.js` (`applyAtelier`).
- [~] **Réglage renommé « Éditeur de partie »** (ex-« Truck & Coach Tools » / « Truck & Road Trip Tools », Settings → Interface, clé `atelier` par jeu) : il ne commande plus que l'espace Éditeur de partie. Description : « Affiche l'espace de triche : argent, XP, compétences, camions, remorques et cars (Road Trip pour ATS). Masqué quand le Mode réaliste est actif. » Réglage éteint pendant qu'on est dans l'Éditeur : retour à Santé de la partie → Sauvegardes. Où : `app/index.html`, `atelier/atelier.js`, `demarrage.js`.
- [~] **Bouton profil masqué sur l'écran de choix du jeu** (« Choisis ton pseudo » ; la page Profil dépend du futur serveur) : masqué (classe `hidden`), pas supprimé ; revient avec le serveur. Où : `app/index.html` (`#profileChip`).

### À faire — décidé avec Charles (priorité 1)

- [~] **Modes de jeu en tuiles** (fait le 3 décembre, refonte validée sur le canevas). Six tuiles au style des outils : icône, catégorie, titre, phrase, état écrit, interrupteur, « Détails » (fenêtre par-dessus : explication, options, suivi en direct ; Échap ou Fermer) ; bandeau « Mode réaliste activé » en haut. Reste : message « Activé — Annuler ». Ancienne note : Pourquoi : la page actuelle défile trop. Comment : grille de tuiles comme Truck & Coach Tools (image, titre, état, interrupteur, bouton « Info »), message « Activé — Annuler » en bas, bandeau discret en haut tant que le Mode réaliste est actif, bandeau dans Truck & Coach Tools qui explique les pages masquées, options dans une fenêtre par-dessus. Où : `app/fonctionnalites/modes/page.js`, `modes.css`, `outils.js`.
- [ ] **Infos des modes là où l'on roule.** Pourquoi : on ne change pas de page en conduisant. Comment : bloc « Modes actifs » dans le Suivi de flotte (chrono, permis, batterie, éco…) et bloc « Mode réaliste » optionnel dans le HUD (Settings → HUD). Où : `app/fonctionnalites/telemetrie/`, `app/hud-render.js`, crate `hud`.
- [ ] **État des modes dans le fichier de réglages.** Pourquoi : aujourd'hui dans la mémoire de la fenêtre, perdu si on efface les données. Comment : clé `modes` par jeu dans `reglages.json` (crate `parametres`, liste des clés autorisées), reprise de l'ancien stockage au premier lancement. Où : `diamond/fonctionnalites/parametres`, `app/fonctionnalites/modes/modes.js`.
- [ ] **Vitesse moins énervante.** Pourquoi : alerte à +3 km/h, répétée, et limite poids lourd fausse en voiture (HaulMP) et en convoi. Comment : retirer la limite poids lourd (seulement la limitation du jeu), seuil 5 km/h, excès compté après quelques secondes, délai pour freiner quand la limite change, une annonce par minute au plus, case « couper l'annonce de vitesse », case « Je joue en multijoueur » avec tolérance réglable. Où : `app/fonctionnalites/modes/regles.js`, `page.js`.
- [ ] **Téléchargement rapide sur GitHub.** Pourquoi : la Diamond n'était pas visible en page d'accueil du dépôt (en partie réglé le 7 décembre : dépôt `truck-and-coach-hub` à elle, README avec lien vers les Releases). Comment : publication fixe « diamond » dont le fichier est remplacé à chaque version (lien permanent), ignorée par la mise à jour ; bouton en haut du README de `main` (accord de Charles donné). Où : `.github/workflows/diamond.yml`, `README.md` de `main`.
- [~] **Tableau de bord dans l'appli.** Pourquoi : Charles veut voir ce qui est fait / reste à faire sans revenir à GitHub. Comment : ce fichier converti à la compilation (comme les notes de version), affiché et modifiable dans Paramètres → Avancé (mode développeur) ; changements exportés puis reportés ici par `node tools/tableau-sync.mjs <fichier> [--appliquer]`. Où : `diamond/coquille/build.rs`, `app/fonctionnalites/parametres/locaux/tableau.js`, `tools/tableau-sync.mjs`.

- [ ] **Page d'entrée « Vue d'ensemble » de Santé de la partie.** Pourquoi : aujourd'hui l'espace s'ouvre sur la liste des sauvegardes ; il manque un état général en un coup d'œil. Comment : première page de l'espace avec l'état des sauvegardes (OK / abîmées), les mods à vérifier, la dernière copie de secours et des boutons pour corriger ; données existantes : analyse des sauvegardes (`atelier.analyze`) et analyse des mods ; rien de nouveau côté Rust. Où : `app/fonctionnalites/sauvegardes/`, `app/fonctionnalites/mods/`, `app/fonctionnalites/outils/outils.js` (et `lastView.atelier` dans `commun/navigation.js` pour en faire la page d’arrivée).
- [~] **Indicateur d'état permanent** (fait le 3 décembre, en barre d'état en bas des pages : Jeu · Plugin · HUD · Mode réaliste, texte en plus de la couleur ; `commun/barre-etat.js`, `commun/cadre.css`). Ancienne note : Pourquoi : savoir d'un coup d'œil, depuis n'importe quel espace, si le Mode réaliste est actif, si le HUD est allumé et si le jeu est connecté. Comment : petite ligne « Réaliste · HUD · Jeu connecté » dans le menu latéral, visible dans tous les espaces, mise à jour avec les relevés et les réglages ; texte et forme en plus de la couleur. Où : `app/commun/navigation.js`, `app/index.html`.

### À faire — à décider ou à vérifier

- [ ] **Bascule Rust ↔ Electron.** Pourquoi : en attente (nom de l'ancienne version, nom de la version Rust, moment). Comment : voir « En attente — décisions de Charles ».
- [ ] **Annonce vocale « Destination » pour le camion.** Pourquoi : pas de réponse de Charles. Comment : annonce au départ et à 10 km / 1 km, avec `navDistance`. Où : `modes.js` (comme `annonceArret`).
- [ ] **Petit titre « HUB · ENTREPRISE » de la page HUD.** Pourquoi : ancien libellé, pas encore demandé. Comment : le remplacer ou le retirer.
- [ ] **Bouton « Envoyer un essai » (Notifications).** Pourquoi : ajouté sans demande. Comment : garder ou retirer selon Charles.
- [ ] **Seuils du Mode réaliste en vrai jeu** (semaine supposée commencer un lundi, masses à vide, prix estimés). Comment : session de jeu avec Charles, ajuster les constantes de `regles.js` / `economie.js`.
- [ ] **Modification d'une vraie sauvegarde** comparée au JS. Comment : `node tools/edition-reference.cjs --sauvegarde <game.sii en clair> --sortie x.json` puis le test `vraie_sauvegarde`.
- [ ] **Carburant d'un trajet affiché avec trois valeurs (Q14).** Comment : relevé en vraie partie.

### À faire — Diamond 1.1 (interface)

- [ ] Direction artistique unifiée (D1 à D8), styles en tokens (U2), gabarits de `outils.js` (fin d'U6), launcher aux couleurs de l'appli (U7). Voir les sections Interface et Direction artistique plus bas.
- [ ] Carte de toute l'appli et simplification de la navigation (trop d'entrées, trop de niveaux), relue par un regard extérieur avant de coder.
- [ ] Contrôle final de chaque page, test qui clique dans les pages (T1).

### Plus tard — améliorations possibles

- [ ] **Dépenses : pleins et réparations visibles.** Pourquoi : le jeu ne donne pas leur prix. Comment : afficher les litres et « réparation faite » sans montant. Où : `depenses.js`, `rentabilite.js`.
- [ ] **Prix du carburant estimé et pays des amendes.** Pourquoi : ni prix ni pays dans les données du jeu. Comment : lire villes, pays et prix dans les fichiers du jeu (comme la carte), marquer « estimé ». Où : extraction `tch-map`, crate `carte`.
- [ ] **Chronotachygraphe dans le HUD** (compris dans « Infos des modes là où l'on roule »).
- [ ] **Choix de version** (comme un launcher de jeu) : liste des versions publiées, installer une ancienne, « rester sur cette version », copie des données avant. Où : launcher ou Mises à jour.
- [ ] **Feux, clignotants, essuie-glaces** (règles « feux éteints la nuit »…). Pourquoi : le plugin ne les transmet pas. Comment : à ajouter au plugin Rust de Diamond (prérequis : « Plugin 100 % Diamond, en Rust ») + essai en jeu.
- [ ] **Doublon `http.rs`** (crates steam et acces) → une seule crate (T4).
- [ ] **Mises à jour signées** (T5) quand Charles aura une clé.
- [ ] **Report de corrections de `app/` dans la version classique** (bêta Electron) : seulement sur demande de Charles, depuis le déménagement (7 décembre) ; à faire dans le dépôt `telemetrie-entreprise`.

### Bloqué par quelque chose d'extérieur

- [ ] **Serveur / API du Hub** : Compte (connexion Steam, pseudo public, rang, clés), télémétrie anonyme, page Profil, publication de livrées, règles de convoi partagées, classements.
- [ ] **Contenus de la Marketplace** (tablette, mini-GPS…) : modules à créer.
- [ ] **SCS (SDK)** : prix du carburant et des réparations, pays, distance chargé / à vide officielle. Message prêt à poster sur le forum SCS (par Charles).
- [ ] **HaulMP** : pas d'API publique (voitures, règles de vitesse des serveurs) ; TruckersMP a une API publique utilisable plus tard.
- [ ] **Traduction** (autres langues) et **monnaie affichée** (pas de taux de change) : options grisées.

## Refonte de l'interface (Diamond 1.1)

**Principes fixés avec Charles**

- Un espace = un contexte, avec son menu court et son nom visible.
- Activer à un endroit, régler à un autre.
- Tuiles avec le détail au clic ; deux variantes : **Outil** et **Mode**.
- Info non bloquante : bandeau, et message « Activé — Annuler ».
- Nommer d'après l'usage le plus fréquent.
- Infos de conduite dans le HUD et le Suivi de flotte.
- Entreprise gelée.
- Refonte progressive : carte de l'appli + maquettes validées → squelette et composants → pages une par une, en commençant par Santé de la partie et Modes de jeu → retrait de l'ancienne interface.

**Fait le 3 décembre (validé par Charles sur le canevas « Refonte interface Diamond ») — publié dans Diamond 1.1.0 (`v1.1.0-diamond.1`, demande de Charles)**

- [~] Un seul menu à gauche (pas de deuxième barre). Pied du menu : logo, nom et version en simple texte ; **seul le bouton maison est cliquable** (retour au choix du jeu) pour éviter les clics par erreur. Où : `app/index.html` (`.brandfoot`, `#brandBtn`), `commun/menu-lateral.css`.
- [~] Cadre commun : contenu centré (1040 px au plus), même marge en haut et en bas, pages courtes (Accueil, Modes de jeu) centrées en hauteur ; carte et tablette gardent toute la largeur. Où : `commun/cadre.css` (nouvelle feuille, chargée après les autres).
- [x] Accueil avec **son propre style** (Charles : l'harmonisation la rendait « corporate », sans charme) : grand bandeau avec l'illustration du jeu choisi reprise de l'écran de choix du jeu (Europe / Amérique du Nord), nom du jeu, état en pastilles, bouton Lancer ; liens, guide et résumé dessous. Mêmes éléments, mêmes identifiants. Où : `app/index.html`, `accueil/accueil.css`, `parametres/parametres.js` (`applyGameLabels`). Canevas : R7. Règle : l'Accueil a son langage, les pages de travail restent sobres.
- [~] Éditeur de partie et Santé de la partie : « Mode expérimental » en petite étiquette ; Profil / Sauvegarde / Charger : une seule barre pour l'espace, flottante en bas au-dessus de la barre d'état, la même sur les quatre pages (corrigé le 3 décembre à la demande de Charles : la mettre dans chaque page obligeait à refaire la manipulation et chargeait la page) ; Sauvegardes : un profil par ligne. Où : `commun/cadre.css`, `outils/outils.js` (`atFloatShow`).
- [~] Entreprise : seul le cadre change (centrage), contenu identique.
- Tests : `tests/pages.test.js` (pied du menu, tuiles, fenêtre « Détails », barre d'état) ; 141 tests verts.

- [~] **Market refait en vitrine** (3 décembre, maquettes M1 et M2 du canevas, pas encore publié) : une page catalogue (bandeau, recherche, catégories et états en pastilles, couvertures) et une fiche par contenu (grande image, panneau Installer, Informations) ; plus de menu Market (9 entrées, 7 pages pour 2 modules). Données, aperçus de la tablette et du mini-GPS et page « Créer une livrée » gardés. Pas de notes, commentaires ni tri « Populaires » : il faut le serveur. Où : `app/index.html` (`#v-mk-discover`, `#v-mk-item`), `marketplace/marketplace.js`, `marketplace.css`, `demarrage.js`. Le Market reste une page « en préparation » (réglage Pages en préparation).

**Points repérés, pas encore décidés**

- [ ] Nouveautés à trois endroits sur l'écran d'accueil.
- [ ] Barre globale qui disparaît dans les espaces.
- [ ] « Actus / Aide » dans le menu, mais titres « News / Support » sur les pages.
- [ ] Petit titre « HUB · ENTREPRISE » de la page HUD.
- [ ] Titre « MARKETPLACE » en double.

## Avancement

| Lot | Contenu | État |
|---|---|---|
| 1 | Tableau de bord, notes regroupées | fait |
| 2 | Corrections du test (Q) | fait (Q14 vérifié au lot 9, N1 passe au lot 4) |
| 3 | Accessibilité (A) | fait (N2 annulé : barre globale gardée en anglais) |
| 4 | Paramètres réunis, composants communs, accroches Diamond (N1, N3 à N5, U1, U3 à U5) | fait (U2 et la fin d'U6 passent au lot 8) |
| 5 | Édition de sauvegarde (F1) | fait (blocages : lot 6) |
| 6 | Modes de jeu + Mode réaliste (F2 à F4) | fait |
| 7 | Dépenses « rentabilité » + débrief de fin de mission (F5, F6) | fait |
| 8 | Refonte, 1re partie (cadre, Accueil, Modes en tuiles, barre d'état) — Diamond 1.1 | fait, publié le 3 décembre |
| 8 bis | Direction artistique du reste des pages + launcher (D) — Diamond 1.2 | à faire |
| 9 | Contrôle final de toutes les pages — Diamond 1.2 | à faire |

## Test (QA)

- [x] **Q1** · Gênant — Entreprise → Retour peut ouvrir Paramètres, en boucle (`app/commun/navigation.js`, `lastEnJeu` mis à `reglages`). (lot 2)
- [x] **Q2** · Gênant — Paramètres : le lien « Paramètres généraux » disparaît après Settings → Données → Mises à jour → Retour, jusqu'au redémarrage. (lot 2)
- [x] **Q3** · Gênant — Écran de choix du jeu : toujours « Pas de profil trouvé », jamais « Jeu en cours » (`choix-du-jeu.js` lit `st[g]` au lieu de `st.data[g]`). (lot 2)
- [x] **Q4** · Gênant — « vDiamond 0.5 » dans Mises à jour (et « vDiamond 0.6 disponible »). (lot 2)
- [x] **Q5** · Gênant — Les notes de Diamond n'apparaissent nulle part dans l'appli (Nouveautés, Support, News → L'appli). (lot 2)
- [x] **Q6** · Gênant — « Appliquer à la sauvegarde » confirme puis répond « Pas encore disponible » (→ F1). (lot 5)
- [x] **Q7** · Gênant — Boutons `onclick` des outils sans effet dans Diamond (`outils.js` : « +10 000 », « Tout au maximum », préréglages de masse). (lot 2)
- [x] **Q8** · Mineur — La fenêtre de confirmation (`ask()`) laisse cliquer la barre globale et le launcher (`utilitaires.js`). (lot 2)
- [x] **Q9** · Mineur — Carte du jeu vide sans message quand WebGL manque ; texte « Paramètres → Jeu » à remplacer par « Paramètres → Jeu & plugin ». (lot 2)
- [x] **Q10** · Mineur — « Choisir le dossier du jeu » : aucun message si la fenêtre ne s'ouvre pas ou est annulée. (lot 2)
- [x] **Q11** · Mineur — Pseudo invisible sur l'écran de choix du jeu en thème clair (`#profileChip`, `all:unset`). (lot 2)
- [x] **Q12** · Mineur — « Programme bêta » renvoie vers la dernière pré-version, qui peut être une Release Diamond. (lot 2)
- [x] **Q13** · Mineur — Paramètres → « Appli » ouvre Notifications au lieu de Général. (lot 2)
- [ ] **Q14** · Mineur — Carburant d'un même trajet affiché avec trois valeurs (à vérifier avec un seul simulateur ; reporté au contrôle final, lot 9).
- [x] **Q15** · Mineur — `INVENTAIRE.md` dit encore « Diamond 0.2 ». (lot 1)

## Interface (front-end)

- [x] **U1** · Haute — Titres de page collés au bloc suivant (`.tch-typo h1{margin:0}`) : en-tête de page commun `.page-tete` avec un espace en token. (lot 4 : espace `--sp-20` sous le titre de chaque page, classe `.page-tete`)
- [ ] **U2** · Haute (lot 8, avec la direction artistique) — Règle « tokens uniquement » étendue à `fonctionnalites/` (269 `style=""` dans `index.html`, 19 arrondis, 21 `font-size:13px`) : migration page par page + test.
- [x] **U3** · Moyenne — Écrans Diamond (`carte-diamond.js`, `marketplace-diamond.js`) : remplacer les déplacements de nœuds et les recherches de textes par des points d'accroche (`data-edition="diamond"`, événements `tch:*`). (lot 4 : `html[data-edition="diamond"]` + `.seulement-diamond` pour la Marketplace, événement `tch:carte` pour la carte ; plus aucune recherche de texte. Les blocs de la carte restent déplacés par leur id.)
- [x] **U4** · Moyenne — Un seul composant « chiffre clé » (`.kpi`) au lieu de cinq (`.stat`, `.fr-stats`, `.ent-stats`, `.atbody .stat`, `statBox()`). (lot 4 : `.stat` + grille `.kpis`, fonction `kpi()`)
- [x] **U5** · Moyenne — Un seul composant « état vide » (icône, titre, phrase, action), un seul message par espace. (lot 4 : `etatVide()` et `.empty` / `.empty.compact`)
- [ ] **U6** · Basse — `demarrage.js` : `openOptCat` enveloppé 3 fois (corrigé, lot 4) ; gabarits de 700 caractères dans `outils.js` (lot 8).
- [ ] **U7** · Basse — Launcher : reprendre `tokens.css` et `typographie.css` de l'appli (police, accent, focus, case à cocher).

## Navigation et textes

- [x] **N1** · Haute — Paramètres : une seule entrée « Paramètres », deux groupes (Appli, Jeu ETS2 / ATS), même nom partout (fini Options / Settings / Paramètres ETS2). (lot 4 : une seule présentation, dossiers de la barre globale, `ouvrirParametres()` ; Retour ramène d'où l'on vient)
- [ ] **N2** ~~· Moyenne — Libellés de la barre globale en français : Jeux, Actus, Marketplace, Carte, Paramètres, Aide.~~ Annulé : Charles garde la barre globale en anglais (Game, News, Market, Map, Settings, Support).
- [x] **N3** · Moyenne — Glossaire (`REFERENTIEL-UI.md`) : un seul libellé par donnée (« Distance restante (GPS) », « Temps restant », « car »). (lot 4 : glossaire §9.1 du référentiel, libellés alignés)
- [x] **N4** · Moyenne — Marketplace : « Bientôt » visible alors que « Pages en préparation » est désactivé ; description de cette option à mettre à jour ; « Changer d'espace » parle encore de « Carrière ». (lot 4 : « À venir » pour les contenus, description de l'option, menu des espaces sans « Carrière »)
- [x] **N5** · Décision de Charles — Télémétrie reste dans Entreprise, renommée « Suivi de flotte ». (lot 4)

## Direction artistique

- [ ] **D1** · Haute — Une seule direction : « tableau de bord de cabine ». Hub sobre, ambiance dans les blocs de données ; retirer rayures et halo de l'Accueil.
- [ ] **D2** · Haute — Orange réservé aux actions (boutons, liens, onglet actif) ; fil d'Ariane et petits titres en `--muted`.
- [ ] **D3** · Moyenne — Majuscules : seulement « HUB ».
- [ ] **D4** · Moyenne — Chiffres : même rendu partout (zéro pointé de Mona Sans en `tabular-nums` à neutraliser).
- [ ] **D5** · Moyenne — Accueil : jeu connecté → bandeau réduit à une ligne, mission en premier.
- [ ] **D6** · Moyenne — Repères métier : lettre de voiture pour la mission, plaque en tête de Flotte, progression en bornes, pictogrammes ADR.
- [ ] **D7** · Basse — Calendrier plus compact, « Record » à partir de 3 jours ; chiffres de la Feuille de route sur une ligne de 4.
- [ ] **D8** · Basse — Icône Market au trait comme les autres.

## Accessibilité (WCAG 2.2 AA)

- [x] **A1** · Haute — Contrastes réels : texte indicatif (2,12:1), km chargés de l'Accueil (4,15:1), cartes d'outils désactivées (~3,4:1), bordures du launcher ; étendre `tools/contrastes.mjs` à ces cas. (lot 3 : `tests/pages.test.js` mesure chaque texte visible, textes indicatifs compris ; launcher : contours `--ctl`, texte sur orange lisible en sombre)
- [x] **A2** · Haute — Fenêtre de confirmation complète (= Q8). (lot 2)
- [x] **A3** · Moyenne — Modes vision : forme en plus de la couleur (✓ réel, drapeau course, hachures à vide, ⚠ alertes), palette rouge-vert recalculée (ΔE ≥ 40). (lot 3 : `tools/vision.mjs`, ΔE ≥ 40 en vision simulée ; ✓ Réel, ⚑ Course, hachures « à vide »)
- [ ] **A4** ~~· Moyenne — Libellés anglais dans une page `lang="fr"` (= N2).~~ Annulé avec N2 (choix de Charles).
- [x] **A5** · Moyenne — Ouverture automatique de la Télémétrie annoncée dans `#srLive`. (lot 3)
- [x] **A6** · Basse — Infobulles qui restent affichées, anneau de focus des interrupteurs, cible HUD du menu à 24 px, espaces insécables avant « » ». (lot 3 : bulle du menu réduit au survol et au clavier, Échap la ferme ; anneau visible sur interrupteur allumé ; cibles ≥ 24 px vérifiées par le test ; espaces insécables dans « »)

## Fonctionnalités Diamond 1.0

- [x] **F1** — Édition de sauvegarde (`atelier.apply`, 22 outils), S10 et S17 corrigés, écriture atomique, comparée au JS sur de vraies sauvegardes ; outils bloqués par le Mode réaliste. (lot 5 : `edition.rs`, 15 cas identiques au JS ; essayée dans Diamond sur un profil d'essai ; sur une vraie sauvegarde de Charles : `node tools/edition-reference.cjs --sauvegarde …` puis le test `vraie_sauvegarde`. Le blocage par le Mode réaliste est F3, lot 6.)
- [x] **F2** — Panneau « Modes de jeu » (menu « En jeu ») : cartes de réglage, étiquettes « Règles » / « Affichage », état écrit, liste « Bloque » / « Ajoute », confirmation. (lot 6 : `fonctionnalites/modes/`, réglage par jeu ; une seule carte pour l'instant, « Règles »)
- [x] **F3** — Mode réaliste : bloque Réparer, Carburant, Argent, XP, Compétences dans Truck & Coach Tools (grisés, cadenas, raison, lien vers le réglage). (lot 6 : cartes d'outils et champs du profil, refus aussi à l'envoi ; essayé dans Diamond)
- [x] **F4** — Mode réaliste, premières règles : chronotachygraphe (conduite / pause / journée, alertes, infractions) et usure de la batterie (modèle de l'appli, remise à neuf à la réparation). (lot 6 : 4 h 30 / 45 min / 9 h / repos 9 h en temps du jeu, alertes à 15 min, annonces lecteur d'écran ; batterie 0,0005 %/km + 0,01 %/démarrage, neuve quand l'usure du moteur baisse ; testés dans `tools/verify.test.js`. À régler en vrai jeu avec Charles.)
- [x] **F5** — Dépenses « rentabilité » : bénéfice par mission, coût au km, consommation, amendes par type et par pays. (lot 7 : `rentabilite.js` ; le jeu ne donne pas le pays d'une amende : position notée, ville la plus proche affichée)
- [x] **F6** — Débrief de fin de mission : note de conduite, bénéfice, trajet. (lot 7 : Accueil, détail du trajet, annonce à la livraison)

## Lot 7 bis — demandes du 1er décembre (Diamond 0.7)

- [x] Modes de jeu en cartes (Règles / Affichage) : Mode réaliste complet, HUD (interrupteur déplacé ici), Éco-conduite, Confort des passagers, Annonces vocales, Carrière / comptabilité. Pas de Défis (choix de Charles).
- [x] Mode réaliste actif : pages Camions et Coach Tools cachées ; cadenas gardés sur Profil (argent, XP, compétences) et Remorques (Réparer).
- [x] Paramètres locaux fonctionnels (Notifications, Raccourcis, Langue & région, Audio, Gestion, Données, Avancé, préférences de mise à jour). Compte et télémétrie anonyme : restent « Bientôt » (serveur).
- [x] Marketplace revenue dans le menu ☰ sous Windows (marque « Diamond » posée trop tôt) : corrigé.
- [x] État des mises à jour cassé (`vNum` dans un commentaire, lot 2) : corrigé.
- [x] Marketplace seulement dans la barre globale (Market) ; espace du jeu renommé « Espace ETS2 » / « Espace ATS » ; annonces vocales « Prochain arrêt » / « Terminus » pour le car. (après 0.7, pas encore publié)
- [ ] À régler en vrai jeu : seuils du Mode réaliste, semaine de jeu (supposée commencer un lundi), masses à vide, prix estimés.

## En attente — décisions de Charles

### Bascule Rust ↔ Electron (« chaise musicale »)

À revoir depuis le déménagement (7 décembre) : la Diamond a désormais son propre dépôt et l'officielle n'est pas abandonnée. Les points ci-dessous restent valables seulement si Charles décide un jour que la Diamond remplace l'officielle.

Objectif : la version Rust devient l'appli principale (canaux officielle + bêta) ; la version Electron passe en ancienne version (nom à choisir : « Classique », « Ruby »…), corrections seulement, puis arrêt.

- [ ] Choisir le nom de l'ancienne version Electron.
- [ ] Décider si la version Rust garde le nom « Diamond » (nom de code) ou devient « Truck & Coach Hub ».
- [ ] Dernière mise à jour Electron « passerelle » : annonce et installe la version Rust, historique repris.
- [ ] Renommer Diamond, canal bêta Rust, sort des données (garder celles de Diamond ou reprendre l'officielle).
- [ ] Circuit des publications : Rust en « Latest » (officielle) et préversion (bêta) ; Electron ne publie plus en « Latest ».
- [ ] Page GitHub : version Rust en premier, lien de téléchargement fixe.
- Moment conseillé : après Diamond 1.1 et quelques jours d'usage sans problème.

### Modes de jeu en tuiles + infos là où l'on roule

- [ ] Grille de tuiles (3 à 4 par ligne selon la fenêtre), même style que Truck & Coach Tools : image, titre, phrase, état, bouton.
- [ ] Activer → fenêtre « Attention » (ce que ça bloque / ajoute) → fenêtre « Options » par-dessus ; plus de longue page.
- [ ] Infos des modes actifs remontées dans le Suivi de flotte (bloc « Modes actifs ») et en option dans le HUD (bloc « Mode réaliste »).

### Téléchargement rapide sur GitHub

- [ ] Publication fixe « Diamond » (fichier remplacé à chaque version, lien permanent) + bouton en haut du README. Depuis le 7 décembre : README du dépôt `truck-and-coach-hub` (déjà un lien vers les Releases) ; reste le lien permanent vers le dernier installateur.

## Technique Diamond

- [ ] **T1** — Test de parcours automatique (clics dans les pages) dans `npm test`. Lot 3 : `tests/pages.test.js` ouvre déjà chaque page (erreurs JS, contrastes, cibles) ; reste les clics.
- [ ] **T2** — Message clair quand la carte du jeu ne peut pas s'afficher (= Q9), vérifié sous Windows.
- [ ] **T3** — Côtes de la carte vérifiées sur un vrai jeu (captures de Charles).
- [ ] **T4** — `http.rs` en double (steam, accès) → une seule crate.
- [ ] **T5** — Mises à jour signées (`tauri-plugin-updater`) quand Charles aura une clé de signature.
