# Carte du pont `window.tel` — Diamond (audit 1.2, 9 décembre 2026)

Source : `diamond/coquille/src/pont.js` (CONTRAT / PRETES / EVENEMENTS), appels cherchés dans `app/**` (hors `vendor/`) et `diamond/fonctionnalites/*/ecran/**` : `tel.x`, `window.tel.x.y`, `plTel('x.y')`, `accCall('x')` / `accApi().x` (compte.js, demarrage.js). Lignes de commentaires ignorées.

## Totaux

- Fonctions déclarées dans `CONTRAT` : **94** (88 appels branchés sur Rust, 6 abonnements, 0 renvoyant « Pas encore disponible dans Diamond »).
- Appelées par l'interface : **93** ; jamais appelées : **1** (`testHud`).
- Appels de l'interface vers des fonctions absentes du pont : **0** (aucun).
- Entrées de PRETES / EVENEMENTS non exposées par CONTRAT : 0 (aucune).
- Commandes Rust : generate_handler 88, build.rs 88, capabilities 88, pont.js 88. Différences : aucune (les quatre listes sont identiques).
- Fonctions du pont sans ligne dans CONTRAT-NOYAU.md : aucune.

## Fonction par fonction

| Fonction `tel.` | Type dans pont.js | Commande / événement Rust | Appelée par (fichier:ligne) |
|---|---|---|---|
| `snapshot` | appel | `telemetrie_instantane` | app/demarrage.js:508, app/demarrage.js:517, app/fonctionnalites/parametres/locaux/avance.js:51, app/fonctionnalites/parametres/locaux/avance.js:56 (+3) |
| `journal` | appel | `telemetrie_journal` | app/fonctionnalites/feuille-de-route/depenses.js:3, app/fonctionnalites/feuille-de-route/journal.js:2, app/fonctionnalites/feuille-de-route/journal.js:14, app/fonctionnalites/feuille-de-route/journal.js:15 |
| `pluginStatus` | appel | `plugin_etat` | app/demarrage.js:505, app/demarrage.js:507, app/fonctionnalites/choix-du-jeu/choix-du-jeu.js:33, app/fonctionnalites/parametres/locaux/avance.js:52 (+1) |
| `installPlugin` | appel | `plugin_installer` | app/demarrage.js:500 |
| `chooseGameFolder` | appel | `plugin_choisir` | app/demarrage.js:503 |
| `getSettings` | appel | `parametres_lire` | app/demarrage.js:352, app/demarrage.js:359, app/demarrage.js:387, app/demarrage.js:422 (+2) |
| `setSettings` | appel | `parametres_ecrire` | app/commun/navigation.js:250, app/demarrage.js:191, app/demarrage.js:334, app/demarrage.js:358 (+6) |
| `setGame` | appel | `parametres_jeu` | app/fonctionnalites/parametres/parametres.js:44, app/fonctionnalites/parametres/parametres.js:45 |
| `setGameKey` | appel | `parametres_cle_jeu` | app/demarrage.js:333, app/demarrage.js:333 |
| `copyGameSettings` | appel | `parametres_copier_jeu` | app/demarrage.js:198 |
| `steamNews` | appel | `steam_actus` | app/fonctionnalites/news/news.js:20, app/fonctionnalites/news/news.js:22 |
| `integrationStatus` | appel | `integration_etat` | app/fonctionnalites/parametres/parametres.js:183 |
| `setSteamApiKey` | appel | `steam_cle_ecrire` | app/demarrage.js:476 |
| `clearSteamApiKey` | appel | `steam_cle_effacer` | app/demarrage.js:485, app/fonctionnalites/parametres/locaux/donnees.js:116, app/fonctionnalites/parametres/locaux/donnees.js:121, app/fonctionnalites/parametres/locaux/donnees.js:121 |
| `steamProfile` | appel | `steam_profil` | app/demarrage.js:477 |
| `testDiscordPresence` | appel | `discord_tester` | app/demarrage.js:496 |
| `systemAccent` | appel | `accent_systeme` | app/demarrage.js:414, app/demarrage.js:415 |
| `updateStatus` | appel | `version_etat` | app/fonctionnalites/mises-a-jour/mises-a-jour.js:10, app/fonctionnalites/mises-a-jour/mises-a-jour.js:30, app/fonctionnalites/parametres/locaux/notifications.js:94, app/fonctionnalites/parametres/locaux/notifications.js:95 (+1) |
| `checkUpdate` | appel | `version_verifier` | app/fonctionnalites/mises-a-jour/mises-a-jour.js:34 |
| `downloadUpdate` | appel | `version_telecharger` | app/fonctionnalites/mises-a-jour/mises-a-jour.js:32, app/fonctionnalites/parametres/locaux/mises-a-jour.js:27, app/fonctionnalites/parametres/locaux/notifications.js:98, app/fonctionnalites/parametres/locaux/notifications.js:98 |
| `installUpdate` | appel | `version_installer` | app/fonctionnalites/mises-a-jour/mises-a-jour.js:41 |
| `launchGame` | appel | `jeu_lancer` | app/fonctionnalites/accueil/accueil.js:7 |
| `openLink` | appel | `lien_ouvrir` | app/demarrage.js:444 |
| `testHud` | appel | `hud_test` | **jamais appelée** |
| `gameContent` | appel | `jeu_contenu` | app/game-content-ui.js:9, app/game-content-ui.js:12 |
| `telemetryCapabilities` | appel | `telemetrie_capacites` | app/fonctionnalites/hud/hud.js:47, app/fonctionnalites/hud/hud.js:48, app/game-content-ui.js:32 |
| `onSettingsChanged` | événement | `settings-changed` | app/demarrage.js:200, app/demarrage.js:200 |
| `onSystemAccent` | événement | `system-accent` | app/demarrage.js:416 |
| `onHud` | événement | `hud` | app/hud.html:89, app/hud.html:89 |
| `mods.analyser` | appel | `mods_analyser` | app/demarrage.js:301 |
| `mods.ouvrir` | appel | `mods_ouvrir` | app/demarrage.js:307, app/fonctionnalites/mods/mods.js:40 |
| `mods.onProgression` | événement | `mods-progression` | app/demarrage.js:306 |
| `tchMap.start` | appel | `tchmap_demarrer` | app/fonctionnalites/carte/carte.js:21 |
| `tchMap.visible` | appel | `tchmap_visible` | app/commun/navigation.js:156, app/demarrage.js:276, app/demarrage.js:277, app/fonctionnalites/carte/carte.js:20 (+1) |
| `tchMap.theme` | appel | `tchmap_theme` | app/fonctionnalites/carte/carte.js:26 |
| `tchMap.jeuStatut` | appel | `tchmap_statut` | app/fonctionnalites/carte/carte.js:88, app/fonctionnalites/carte/carte.js:90 |
| `tchMap.preparer` | appel | `tchmap_preparer` | app/demarrage.js:287 |
| `tchMap.annuler` | appel | `tchmap_annuler` | app/demarrage.js:290 |
| `tchMap.onProgression` | événement | `tchmap-progression` | app/demarrage.js:278, app/demarrage.js:279 |
| `acces.info` | appel | `acces_info` | app/fonctionnalites/compte/compte.js:12 |
| `acces.session` | appel | `acces_session` | app/fonctionnalites/compte/compte.js:13 |
| `acces.ranks` | appel | `acces_rangs` | app/fonctionnalites/compte/compte.js:21 |
| `acces.saveRank` | appel | `acces_rang_ecrire` | app/demarrage.js:220 |
| `acces.deleteRank` | appel | `acces_rang_supprimer` | app/fonctionnalites/compte/compte.js:36 |
| `acces.keys` | appel | `acces_cles` | app/fonctionnalites/compte/compte.js:48 |
| `acces.createKeys` | appel | `acces_cles_creer` | app/demarrage.js:228 |
| `acces.revokeKey` | appel | `acces_cle_revoquer` | app/fonctionnalites/compte/compte.js:56 |
| `acces.redeem` | appel | `acces_cle_utiliser` | app/demarrage.js:205 |
| `acces.previewAs` | appel | `acces_apercu` | app/demarrage.js:212 |
| `acces.reset` | appel | `acces_effacer` | app/demarrage.js:215 |
| `acces.vtc` | appel | `acces_vtc` | app/demarrage.js:235 |
| `map.info` | appel | `carte_info` | app/fonctionnalites/carte/carte.js:244 |
| `map.selectTileset` | appel | `carte_choisir` | app/fonctionnalites/carte/carte.js:144 |
| `map.useLegacy` | appel | `carte_ancienne` | app/fonctionnalites/carte/carte.js:151 |
| `map.history` | appel | `carte_historique` | app/fonctionnalites/carte/carte.js:233 |
| `map.cache` | appel | `carte_cache` | app/fonctionnalites/carte/carte.js:237, app/fonctionnalites/parametres/locaux/gestion.js:94, app/fonctionnalites/parametres/locaux/gestion.js:94 |
| `map.clearCache` | appel | `carte_vider_cache` | app/fonctionnalites/carte/carte.js:141, app/fonctionnalites/parametres/locaux/gestion.js:141, app/fonctionnalites/parametres/locaux/gestion.js:143 |
| `atelier.status` | appel | `atelier_etat` | app/fonctionnalites/choix-du-jeu/choix-du-jeu.js:32, app/fonctionnalites/choix-du-jeu/choix-du-jeu.js:33, app/fonctionnalites/sauvegardes/sauvegardes.js:42 |
| `atelier.profiles` | appel | `atelier_profils` | app/demarrage.js:342, app/demarrage.js:422, app/fonctionnalites/outils/outils.js:16, app/fonctionnalites/outils/outils.js:181 (+6) |
| `atelier.duplicate` | appel | `atelier_dupliquer` | app/fonctionnalites/sauvegardes/sauvegardes.js:66 |
| `atelier.analyze` | appel | `atelier_analyser` | app/fonctionnalites/sauvegardes/sauvegardes.js:31 |
| `atelier.backup` | appel | `atelier_copier` | app/fonctionnalites/sauvegardes/sauvegardes.js:70 |
| `atelier.restore` | appel | `atelier_restaurer` | app/fonctionnalites/sauvegardes/sauvegardes.js:74, app/fonctionnalites/sauvegardes/sauvegardes.js:107 |
| `atelier.deleteBackup` | appel | `atelier_supprimer_copie` | app/fonctionnalites/parametres/locaux/gestion.js:16, app/fonctionnalites/parametres/locaux/gestion.js:21, app/fonctionnalites/sauvegardes/sauvegardes.js:80, app/fonctionnalites/sauvegardes/sauvegardes.js:113 |
| `atelier.deleteProfile` | appel | `atelier_supprimer_profil` | app/fonctionnalites/sauvegardes/sauvegardes.js:87 |
| `atelier.deletedProfiles` | appel | `atelier_profils_supprimes` | app/fonctionnalites/sauvegardes/sauvegardes.js:95 |
| `atelier.purgeDeleted` | appel | `atelier_purger` | app/fonctionnalites/sauvegardes/sauvegardes.js:119 |
| `atelier.openBackups` | appel | `atelier_ouvrir_copies` | app/demarrage.js:347, app/fonctionnalites/parametres/locaux/gestion.js:123, app/fonctionnalites/parametres/locaux/gestion.js:123 |
| `atelier.consoleState` | appel | `atelier_console` | app/fonctionnalites/atelier/atelier.js:34 |
| `atelier.editorInfo` | appel | `atelier_editeur` | app/fonctionnalites/outils/outils.js:15 |
| `atelier.slots` | appel | `atelier_sauvegardes` | app/fonctionnalites/outils/outils.js:23 |
| `atelier.summary` | appel | `atelier_bilan` | app/fonctionnalites/entreprise/entreprise.js:3, app/fonctionnalites/entreprise/entreprise.js:41, app/fonctionnalites/outils/outils.js:30 |
| `atelier.apply` | appel | `atelier_modifier` | app/fonctionnalites/outils/outils.js:179, app/fonctionnalites/outils/outils.js:402 |
| `atelier.setConsole` | appel | `atelier_regler_console` | app/fonctionnalites/atelier/atelier.js:42 |
| `atelier.cams` | appel | `atelier_cams` | app/fonctionnalites/outils/outils.js:284 |
| `atelier.copyConfig` | appel | `atelier_copier_reglages` | app/fonctionnalites/outils/outils.js:380 |
| `atelier.convoy` | appel | `atelier_convoi` | app/fonctionnalites/atelier/atelier.js:45 |
| `atelier.setConvoy` | appel | `atelier_regler_convoi` | app/fonctionnalites/atelier/atelier.js:50 |
| `locaux.preferences` | appel | `locaux_preferences` | app/fonctionnalites/parametres/locaux/locaux.js:7, app/fonctionnalites/parametres/locaux/locaux.js:43, app/fonctionnalites/parametres/locaux/notifications.js:97 |
| `locaux.setPreferences` | appel | `locaux_preferences_ecrire` | app/fonctionnalites/parametres/locaux/avance.js:20, app/fonctionnalites/parametres/locaux/locaux.js:48, app/fonctionnalites/parametres/locaux/mises-a-jour.js:9, app/fonctionnalites/parametres/locaux/raccourcis.js:111 |
| `locaux.notifier` | appel | `locaux_notifier` | app/fonctionnalites/parametres/locaux/notifications.js:35, app/fonctionnalites/parametres/locaux/notifications.js:109 |
| `locaux.alerteHud` | appel | `locaux_alerte_hud` | app/fonctionnalites/parametres/locaux/notifications.js:30, app/fonctionnalites/parametres/locaux/notifications.js:54, app/fonctionnalites/parametres/locaux/notifications.js:110 |
| `locaux.stockage` | appel | `locaux_stockage` | app/fonctionnalites/parametres/locaux/donnees.js:47, app/fonctionnalites/parametres/locaux/donnees.js:66, app/fonctionnalites/parametres/locaux/gestion.js:81, app/fonctionnalites/parametres/locaux/gestion.js:99 |
| `locaux.nettoyer` | appel | `locaux_nettoyer` | app/fonctionnalites/parametres/locaux/gestion.js:129 |
| `locaux.ouvrirDossier` | appel | `locaux_ouvrir_dossier` | app/fonctionnalites/parametres/locaux/avance.js:35, app/fonctionnalites/parametres/locaux/donnees.js:76, app/fonctionnalites/parametres/locaux/donnees.js:108 |
| `locaux.exporter` | appel | `locaux_exporter` | app/fonctionnalites/parametres/locaux/donnees.js:66, app/fonctionnalites/parametres/locaux/donnees.js:83 |
| `locaux.importer` | appel | `locaux_importer` | app/fonctionnalites/parametres/locaux/donnees.js:88 |
| `locaux.importerConfirmer` | appel | `locaux_importer_confirmer` | app/fonctionnalites/parametres/locaux/donnees.js:93 |
| `locaux.copies` | appel | `locaux_copies` | app/fonctionnalites/parametres/locaux/donnees.js:55, app/fonctionnalites/parametres/locaux/donnees.js:66 |
| `locaux.restaurer` | appel | `locaux_copie_restaurer` | app/fonctionnalites/parametres/locaux/donnees.js:106 |
| `locaux.journal` | appel | `locaux_journal` | app/fonctionnalites/parametres/locaux/avance.js:20, app/fonctionnalites/parametres/locaux/locaux.js:55, app/fonctionnalites/parametres/locaux/locaux.js:163 |
| `locaux.diagnostic` | appel | `locaux_diagnostic` | app/fonctionnalites/parametres/locaux/avance.js:20, app/fonctionnalites/parametres/locaux/avance.js:42 |
| `locaux.onRaccourci` | événement | `raccourci-jeu` | app/fonctionnalites/parametres/locaux/raccourcis.js:4, app/fonctionnalites/parametres/locaux/raccourcis.js:67 |
| `locaux.exporterTableau` | appel | `locaux_exporter_tableau` | app/fonctionnalites/parametres/locaux/tableau.js:182, app/fonctionnalites/parametres/locaux/tableau.js:183 |

## Appels de l'interface vers des fonctions absentes du pont

Aucun.

## Commandes Rust (generate_handler / build.rs / capabilities / pont.js)

- 88 commandes dans `diamond/coquille/src/main.rs:99-122` (generate_handler!), 88 dans `diamond/coquille/build.rs:137-154` (COMMANDES), 88 permissions `allow-*` dans `capabilities/principale.json`, 88 commandes appelées par `pont.js` (PRETES). Les quatre listes sont identiques (même contrôle que `src/coherence.rs`, refait ici en Node).
- Commande Rust jamais appelée par pont.js : **aucune**.
- Commande branchée dans le pont mais jamais utilisée par l'interface : **`hud_test`** (`tel.testHud`, pont.js:15, main.rs:102, principale.json:336). Surface exposée sans usage.
- `capabilities/hud.json` : seulement `core:event:allow-listen` / `allow-unlisten` (aucune commande) — conforme. Le pont est injecté aussi dans le HUD (hud.rs:26) : toutes les fonctions y existent mais seront refusées par Tauri, sauf `onHud`, seule utilisée (`app/hud.html:89`).
- Plugins Tauri montés sans aucune permission côté interface : opener, dialog, notification, global-shortcut, single-instance (appels uniquement depuis Rust). **Effet de bord** : `tauri_plugin_opener::init()` injecte un script qui intercepte les clics sur les liens `<a target="_blank">` et appelle `plugin:opener|open_url` ; sans permission, ces liens ne font rien (voir constat « liens externes morts »).

## Événements (Rust → interface)

| Événement | Émis par | Vers | Abonnement du pont | Utilisé par |
|---|---|---|---|---|
| `settings-changed` | boucles.rs:133, locaux.rs:159 | principale | `onSettingsChanged` | app (2 appels) |
| `system-accent` | boucles.rs:98 | principale | `onSystemAccent` | app (1) |
| `hud` | hud.rs:66 | hud | `onHud` | app/hud.html:89 |
| `mods-progression` | commandes/mods.rs:104 | principale | `mods.onProgression` | app/demarrage.js:306 |
| `tchmap-progression` | commandes/carte.rs:82 | principale | `tchMap.onProgression` | app/demarrage.js:278-279 |
| `raccourci-jeu` | locaux.rs:102 | principale | `locaux.onRaccourci` | app (1) |

Aucun événement émis sans abonné, aucun abonné sans émetteur.

## Documentation

Les 94 fonctions du pont ont chacune leur ligne dans `CONTRAT-NOYAU.md`, et inversement (aucun écart).
