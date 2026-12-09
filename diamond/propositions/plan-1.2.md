# PROPOSITION — Plan de la Diamond 1.2 (audit complet du 9 décembre 2026)

Demande de Charles : « Revoir l'entièreté de l'application, un truc propre. Beaucoup de code en commun avec la version Electron : remettre à plat, refaire ce qu'il y a à refaire, proposer de nouvelles fonctionnalités. Vraiment une 1.2. » Il précise aussi : « Des fonctionnalités en double qui ne pointent plus vers les bons trucs, des trucs mal alloués, complexes. » Condition : ne casser **aucune** fonctionnalité.

**Statut : PROPOSITION.** Seul le lot 1 a été fait, sur la branche `claude/v1.2`, non fusionnée dans `main`. Le reste attend les décisions de Charles (section 5).

Ont relu l'appli, en lecture seule, deux tours chacun (le second après lecture des avis des autres) : evidence-collector, ux-researcher, rust-refactoring-specialist, code-reviewer (Rust), desktop-app-engineer, code-reviewer (restes Electron, 2e passage), accessibility-auditor, ui-designer.

Documents joints, dans `audit-1.2/` :
- `inventaire.md` : 103 fonctionnalités, la référence « rien de perdu » ;
- `carte-des-liens.md` : chaque élément cliquable et la page où il mène ;
- `carte-du-pont.md` : chaque fonction de `window.tel` et qui l'appelle.

## 1. Verdict de chaque agent (une ligne)

| Agent | Verdict |
|---|---|
| evidence-collector | 103 fonctionnalités : 78 marchent, 14 partielles, 9 à venir, 2 masquées. La navigation est saine, sauf 4 retours qui mènent au mauvais endroit (Market, Ctrl+F, Aide / Actus). |
| ux-researcher | Pas de fonctionnalité perdue, mais des doublons de chemins (Paramètres, Nouveautés, choix du profil) et d'anciens noms encore visibles. Le Market est visible alors qu'il est censé être masqué. |
| rust-refactoring-specialist | Socle Rust sain : 247 tests verts, aucune panique sur les données du joueur. Il faut ranger (doublons, coquille trop épaisse, frontière noyau / ETS), pas réécrire. |
| code-reviewer (Rust) | Sécurité solide (aucun chemin libre, CSP stricte, mise à jour vérifiée). Il reste un risque de perte d'historique après une restauration au démarrage, et deux erreurs mal remontées au joueur. |
| desktop-app-engineer | Pont parfait : 94 fonctions, 88 commandes, 0 appel absent. Défaut haut : avec le HUD activé, fermer la fenêtre laisse un processus invisible. Les liens externes de l'interface ne s'ouvrent pas. |
| code-reviewer (restes Electron) | Aucune fonction morte au sens strict, mais environ 400 lignes de restes Electron, de pages orphelines et de CSS inutilisé. Deux de ces restes ont un effet visible (Préversions cachées, Nouveautés sur la mauvaise version). |
| accessibility-auditor | Pas encore conforme AA : focus caché sous la barre d'état, texte invisible en contraste élevé de Windows, annonces trop bavardes. Les bases sont bonnes (noms, fenêtres, contrastes des pages). |
| ui-designer | Les tokens sont sains, mais les composants ne les suivent pas (arrondis, tailles, interrupteurs). Les styles en ligne augmentent : 552 hors HUD. On commence par les trois décisions en attente. |

## 2. Carte des liens et doublons

### 2.1 Liens qui mènent au mauvais endroit (vérifiés par un robot, puis à la main)

| Élément | Mène aujourd'hui à | Devrait mener à | Lot |
|---|---|---|---|
| **Game** (barre globale), depuis le Market (`demarrage.js:57`) | Reste sur le Market et **ressort l'ancien menu Market** (9 entrées retirées le 3 décembre) | La dernière page de l'espace du jeu | **1 (fait)** |
| **Retour** des Paramètres ouverts depuis le Market (`demarrage.js:65`, `:158-163`) | Choix du jeu | Le Market | **1 (fait)** |
| **Ctrl+F** (rechercher un réglage) depuis un espace, puis Échap ou Retour | Choix du jeu | La page de départ | **1 (fait)** |
| Aide ou Actus ouvertes depuis le menu, puis « Ouvrir Settings → … », puis Retour | Aide ou Actus « hors espace » (menu de l'espace disparu) | La même page, dans l'espace | **1 (fait)** |
| Bilan (Santé → Profil) : « Ouvrir Camions » / « Ouvrir Remorques » (`outils.js:66`, `:125`) | L'Éditeur de partie, même quand son réglage est éteint | Bouton masqué, ou renvoi vers le réglage (**à décider**) | 5 |
| Liens `target="_blank"` : « Lire sur Steam » (Actus), signalements GitHub, **Code source TCH Map (obligation GPL)**, Générateur TsMap | Rien : le plugin opener n'a pas de permission | Le navigateur, en passant par `openLink` (table fixe) | 3 |
| « Personnaliser » (tuile HUD) | Page HUD (aperçus) | Garder : décision VALIDÉE k. L'ux-researcher proposait Paramètres → HUD, ce qui reste une PROPOSITION | — |
| Paramètres → HUD, phrase « Les aperçus sont dans la page HUD du Hub » | Aucun lien | Un lien vers la page HUD | 5 |
| Settings, après « Toutes les notes de version » | Retient « Mises à jour » pour la suite | Appli → Général, comme les dossiers | 5 |
| Alt + ← | Ne marche que dans Entreprise (alors que le README le présente comme général) | À décider : l'étendre, ou corriger le README | 5 |
| Recherche des réglages « plugin » | Ne trouve pas Jeu & plugin | La catégorie Jeu & plugin | 5 |

**Pages orphelines** : aucun clic n'y mène, sauf le bug Game → Market corrigé au lot 1.
- `v-mk-news`, `v-mk-installed`, `v-mk-updates`, `v-mk-cat` et l'ancien menu `#navMarket`.
- `v-tablette` sert de modèle à la fiche du module : **à garder**, en le transformant en `<template>`.

**Pont interface ↔ Rust** : aucun lien cassé. Une seule commande n'est jamais appelée : `testHud`.

### 2.2 Doublons : lequel garder (recommandation de l'équipe)

| Doublon | Recommandation |
|---|---|
| « Paramètres » (menu) et « Paramètres du jeu » (liste des espaces) : même fonction | Garder les deux, mais « Paramètres » ouvre le dernier dossier utilisé (Appli ou Jeu) et « Paramètres du jeu » ouvre Jeu. |
| Nouveautés à 3 endroits sur le choix du jeu | Garder l'encart (une fois par version) et le lien du pied de page. Retirer la pastille « NOUVEAU » toujours affichée, ou ne l'afficher que s'il reste des notes non lues. |
| Actus / Aide (menu) et News / Support (titres) | Titres de page en français (« Actus », « Aide ») ; la barre globale reste en anglais (VALIDÉ). Le dossier « Aide » des Paramètres devient « Infos ». |
| HUD : tuile, page HUD, Paramètres → HUD | Décision VALIDÉE k : un seul interrupteur (fait en phase 1). Tout reste en place. |
| Annonces vocales dans Modes de jeu **et** Paramètres → Audio | Pas un doublon : on active à un endroit et on règle à l'autre (principe VALIDÉ). Ajouter un lien entre les deux. |
| Mises à jour du Market et de Paramètres | Ce ne sont pas les mêmes objets. Garder Paramètres → Mises à jour pour l'appli ; dans le Market, le filtre « Mises à jour » de la vitrine (à renommer « À mettre à jour ») ; retirer la page `v-mk-updates`. |
| Pages Market orphelines et `#navMarket` | Les retirer (elles doublent les filtres de la vitrine), après avoir mis `v-tablette` en `<template>`. |
| Profil du jeu choisi à 3 endroits (Gestion, barre flottante, Entreprise) | Un seul état partagé. Le texte de Gestion dit que c'est le même choix que la barre flottante. |
| Gestion et Données & confidentialité | Gestion pour les copies des profils du jeu, Données pour les données de l'appli. |
| « Dossier des mods » à 3 endroits | Garder Santé → Mods et Créer une livrée. Sur l'Accueil, le lien reste (style VALIDÉ) : le déplacer serait une PROPOSITION. |
| Ouvrir le dossier des copies (Santé + Gestion), effacer la clé Steam (Liens + Données), vider le cache de la carte (Carte + Gestion) | Doublons utiles (chaque fois dans le contexte) : à garder, avec le même libellé partout. |
| Chiffres du bilan (Santé → Profil) et de l'Entreprise | PROPOSITION : le bilan garde le verdict et les alertes, avec un lien « Voir l'entreprise ». L'Entreprise ne bouge pas. |
| Mots à plusieurs sens (« Carrière », « Profil », « Copier les réglages ») | À ajouter au glossaire (décision « libellés » en attente). |

## 3. Lots, dans l'ordre conseillé

Chaque lot = un commit testé, relu par l'expert du domaine et par le gardien. « Test Windows » = ce que Charles doit vérifier sur son PC ou en jeu.

**Lot 1 — Nettoyage sûr et liens faux (FAIT sur `claude/v1.2`)**
- Pour le joueur :
  - « Game » depuis le Market ramène à son jeu ;
  - Retour revient d'où l'on vient (Market, Ctrl+F, Aide, Actus) ;
  - rien d'autre ne change à l'écran.
- Fichiers : `app/demarrage.js`, `app/fonctionnalites/news/news.js`, CSS jamais utilisé, alias `statBox`, branches Electron mortes, commentaires et `app/LISEZ-MOI.md`, nouveau test `tests/liens.test.js`.
- Effort : 1 lot. Risque : très faible.
- Test Windows : Market → Game ; Market → Settings → Retour ; Ctrl+F dans un espace puis Échap ; Aide → « Ouvrir Settings → Aide & infos » → Retour.

**Lot 2 — Sûreté des données et cycle de vie de l'appli** (avant tout rangement : priorité de quatre agents)
- Historique restauré au démarrage : aujourd'hui gardé seulement en mémoire. Le récrire tout de suite, et ne jamais reprendre l'historique Electron s'il existe une copie de secours ou un fichier mis de côté. Un test recharge le dossier.
- Fermeture de la fenêtre avec le HUD activé : quitter vraiment, au lieu de laisser un processus invisible.
- « Installer et fermer » :
  - lancer l'installateur avant d'arrêter quoi que ce soit ;
  - en cas d'échec, message et journal ;
  - refuser un second appel ;
  - corriger « vDiamond ».
- Processus Node de l'analyse des mods arrêté (g bis) et `%TEMP%` nettoyé au démarrage.
- `mods.ouvrir` : refuser un nom comme « C:x ».
- Import ou restauration : distinguer « valeur refusée » et « écriture impossible ».
- Fichiers illisibles (préférences locales, aperçu des rangs, launcher) mis de côté au lieu d'être écrasés.
- Fichiers : `telemetrie`, `coquille/src/main.rs`, `commandes/mise_a_jour.rs`, `mods`, `coquille/src/locaux.rs`, `parametres-locaux`, `acces`, `launcher`.
- Effort : 2 à 3 lots. Risque : moyen (cycle de vie).
- Test Windows : fermer avec le HUD activé ; mise à jour réelle, carte ouverte, pendant une analyse des mods ; reprise d'un `donnees.json` abîmé.

**Lot 3 — Liens externes, notes de version, Market**
- Liens `target="_blank"` branchés sur `openLink` (table fixe ; pour les actus, une commande qui ouvre l'adresse gardée par Rust).
- Version affichée sur trois chiffres pour les notes : « Diamond 1.1 » comparé à « Diamond 1.1.4 » montre la mauvaise note, puis plus aucune (**à décider**).
- Notes de la version classique (`app/data/notes-version.js`) retirées : elles cachent la rubrique « Préversions » (**à décider**).
- Market visible ou masqué avec « Pages en préparation » (**à décider**).
- Balise CSP de `index.html` alignée sur `tauri.conf.json`.
- Effort : 1 lot. Risque : faible.
- Test Windows : chaque lien externe, la fenêtre Nouveautés après une mise à jour, la carte de secours.

**Lot 4 — Accessibilité AA**
- Focus jamais caché sous la barre d'état (`scroll-padding` sur `.main`).
- Contraste élevé de Windows : texte sur orange lisible.
- `<main tabindex="-1">`.
- Zones annoncées réduites (Accueil « En cours », Actus).
- Bulle « ? » de la barre flottante lisible au clavier.
- Résultats de la recherche annoncés.
- HUD : alertes avec un signe ou un mot, pas seulement la couleur.
- Points mineurs : Carte, `tabpanel`, « Détails » nommés, poignée du menu, nom accessible égal au texte visible.
- Effort : 2 lots. Risque : faible.
- Test Windows : NVDA, thèmes de contraste Windows 11, HUD en jeu.

**Lot 5 — Parcours, doublons et libellés** (après les décisions de la section 5)
- Les recommandations du § 2.2.
- Anciens noms encore visibles : « Truck & Coach Tools », « Options → », « Settings → » dans un texte français, « l'Atelier » (dans l'Entreprise, gelée : accord nécessaire).
- « Bientôt » visible dans Aide.
- Bilan → Éditeur, texte du bilan « l'argent juste en dessous », lien Paramètres → HUD → page HUD, Settings qui retient Mises à jour, recherche « plugin », Alt + ←.
- Effort : 2 lots. Risque : faible à moyen (habitudes).

**Lot 6 — Nettoyage décidé par Charles**
- `#navMarket` et pages orphelines ; `v-tablette` en `<template>` (minuterie inutile arrêtée).
- Chaîne « Programme bêta », à retirer d'un seul coup.
- Couche « Bientôt » écrasée à 26 sur 29.
- Accroches `data-edition` / `.seulement-*` : décision de méthode, le README change aussi.
- Commande `testHud` (retirer, ou rebrancher un bouton).
- Effort : 1 à 2 lots. Risque : faible si fait en bloc.

**Lot 7 — Rangement Rust, noyau et socle**
- Nettoyage rapide :
  - 3 avertissements clippy ;
  - code public jamais appelé : `hud_active`, `quand_message`, et deux fonctions d'`acces` selon le futur serveur ;
  - documents périmés : napi-rs, « Diamond 1.0 », `panic = abort`, arborescence.
- Une seule écriture atomique avec `sync_all`, aujourd'hui en 5 copies plus 2 sans `sync_all`.
- Un seul client HTTPS (T4 élargi : 4 copies).
- Sortir de la coquille l'import, la restauration et le diagnostic, avec des tests sous Linux.
- Découpe noyau / ETS (décision en attente) : rubriques déclarées par chaque fonctionnalité, `jeux.rs` sorti de `parametres`, `struct Noyau` de la coquille renommée, test « aucune dépendance ETS ».
- `atelier/src/edition.rs` (726 lignes) découpé, avec les 15 cas comparés au JS comme garde-fou.
- `banc` : une seule recherche de fenêtre.
- Effort : 4 à 5 lots. Risque : moyen, couvert par les 247 tests.

**Lot 8 — Interface et direction artistique** (Entreprise et Accueil exclus)
1. Décisions : arrondis, tailles, test anti-styles, et le sort de D1, D5, D6, D7 et des tuiles Modes face aux décisions validées.
2. Tokens complétés.
3. Test qui fixe un plafond de styles en ligne par fichier (le compte ne peut que baisser).
4. Composants communs : un interrupteur, un bouton, une carte.
5. Corrections globales : D2 hors Accueil, fil d'Ariane aligné sur le contenu, D3, D4.
6. Migration U2 page par page : Paramètres, Santé, Éditeur (fin d'U6), Modes et HUD, Aide et Actus, Market.
7. D8, puis U7 (launcher).

- Effort : 5 à 8 lots. Risque : visuel. Captures avant / après à chaque page.

**Lot 9 — Plugin 100 % Rust (Diamond 1.2.0, déjà demandé)**
- Écriture atomique de la DLL.
- Crate `plugin` compilée avec `crt-static`, chaque fonction appelée par le jeu protégée par `catch_unwind`, compilée dans `diamond.yml`.
- Nouveau nom de DLL, nouveau port.
- Workflow : une publication n'est plus annulable, et la fiche est exigée à la relance.
- Signature Authenticode (décision).
- Il ne dépend ni de la découpe du noyau ni de `edition.rs` (désaccord résolu en faveur du desktop-app-engineer).
- Effort : 3 à 4 lots. Risque : élevé (code chargé par le jeu).
- Test en jeu par Charles obligatoire.

**Lot 10 — Visualiseur des livrées** (voir `visualiseur-3d-livrees.md`)
- Générateur de mod de livrée.
- Lecteur d'archives qui sort les textures, avec des plafonds (protège aussi la carte).
- Gabarit à plat avec rechargement automatique.
- 3D pour FH et R.
- Effort : 9 à 10 lots.

**Lot 11 — Nouvelles fonctionnalités** (section 4)

**Lot 12 — Contrôle final de toutes les pages** (lot 9 de l'ancien plan, Q14).

## 4. Cinq nouvelles fonctionnalités (PROPOSITIONS de l'ux-researcher, revues par l'équipe)

1. **Rapport de livraison vers le Discord de la VTC (webhook).**
   - Chaque livraison (trajet, cargaison, km, note A à E, bénéfice) et le rapport de la semaine sont envoyés dans le salon de l'entreprise.
   - Sans serveur du Hub : c'est le joueur qui colle l'adresse ; elle est chiffrée comme la clé Steam, et rien n'est envoyé sans activation.
   - Effort : 2 lots. Dépend du client HTTPS unique (lot 7).
2. **« Prêt pour le convoi ».**
   - Avant un événement, la liste des mods requis (collée ou fournie par l'organisateur) est comparée aux mods actifs ; les 128 places, le profil et le plugin sont vérifiés.
   - Effort : 1 à 2 lots. S'appuie sur l'analyse des mods existante.
3. **Fiche chauffeur exportable**, une sorte de « CV » pour candidater à une VTC.
   - Km chargés / à vide, livraisons, note moyenne, régularité, en image ou en PDF.
   - Marquée « déclaratif » tant qu'il n'y a pas de serveur.
   - Effort : 1 lot.
4. **Boîte noire** : les 60 dernières secondes avant un choc ou une amende.
   - Courbes vitesse / freinage / limitation, et tracé sur la Carte.
   - Effort : 3 lots. Dépend du plugin Rust.
5. **Copilote des pauses et des pleins** (Mode réaliste).
   - Propose l'aire où s'arrêter avant la limite de 4 h 30 et la réserve, dans le HUD et le Suivi de flotte.
   - Effort : 3 lots. Dépend de l'extraction des aires dans `tch-map` et d'essais en jeu.

Ordre conseillé : 3, 1 et 2 d'abord (ni serveur ni plugin), puis 4 et 5 après le plugin Rust.

## 5. Décisions de Charles (avec la recommandation de l'équipe)

1. **Market visible ou masqué** quand « Pages en préparation » est éteint. Aujourd'hui il est visible, contrairement au texte du réglage. Reco : **masqué** tant qu'il n'y a que du « Bientôt », sauf « Créer une livrée » (voir 14).
2. **Ancien menu Market et pages orphelines** (`#navMarket`, `v-mk-news`, `v-mk-installed`, `v-mk-updates`, `v-mk-cat`). Reco : **retirer**, `v-tablette` gardée en `<template>`.
3. **Notes de la version classique** (`app/data/notes-version.js`), qui cachent les « Préversions ». Reco : **retirer**.
4. **Notes « Diamond 1.1 » comparées à « 1.1.4 »**. Reco : **comparer sur trois chiffres** dans la fenêtre Nouveautés, en gardant l'affichage « Diamond 1.1 » ailleurs.
5. **Programme bêta** (chaîne morte dans Diamond). Reco : **retirer d'un seul coup**.
6. **Bilan → Éditeur quand son réglage est éteint**. Reco : **masquer les boutons** et écrire « Active l'Éditeur de partie dans Paramètres → Interface ».
7. **« Paramètres » et « Paramètres du jeu »**. Reco : **B** — « Paramètres » ouvre le dernier dossier utilisé, « Paramètres du jeu » ouvre Jeu.
8. **Titres de page News / Support**. Reco : **titres en français** (Actus, Aide), barre globale en anglais (VALIDÉ), dossier « Aide » des Paramètres renommé « Infos ».
9. **Pastille « NOUVEAU » toujours affichée** sur le choix du jeu. Reco : **l'afficher seulement s'il reste des notes non lues**.
10. **Lot 2 d'abord** (sûreté des données et cycle de vie), avant tout rangement. Reco : **oui**.
11. **Liens externes** : passer par `openLink` (table fixe) plutôt que d'ouvrir la permission opener. Reco : **`openLink`**.
12. **Signature Authenticode** de l'installeur (SignPath gratuit pour les projets libres, ou Azure Trusted Signing). Reco : **oui avant la 1.2 publique**.
13. **Les 3 décisions d'interface déjà en attente**. Reco : arrondis **garder l'actuel 10 / 16 px** et l'écrire dans les tokens ; **une taille** d'interrupteur, de bouton et de carte ; **oui** au test anti-styles avec plafond.
14. **Visualiseur des livrées** (phase 2). Reco : **commencer par le générateur de mod**, et une tuile Outil « Atelier livrée » visible même si le Market est masqué.
15. **Accroches `data-edition` / `.seulement-*`**. Reco : **les garder pour l'instant**, car elles ont un effet visible ; à revoir au lot 6.
16. **Alt + ←**. Reco : **l'étendre** à toutes les pages qui ont un Retour.
17. **Nouvelles fonctionnalités**. Reco : **fiche chauffeur, puis webhook Discord, puis « Prêt pour le convoi »**.

## 6. Ce qu'il ne faut PAS refaire

- **L'espace Entreprise** (gelé), **le style de l'Accueil**, **la barre globale en anglais**, **les réglages du HUD dans Paramètres → HUD** avec un seul interrupteur dans la tuile : décisions VALIDÉES.
  - Les points D1, D5, D6 et D7 de la direction artistique les contredisent : ce sont des PROPOSITIONS.
  - L'idée de mettre les aperçus HUD dans Paramètres est écartée par l'équipe.
- **Le pont interface ↔ Rust** : complet et documenté (94 fonctions, 0 écart). On n'y touche que pour une fonction nouvelle.
- **La sécurité des commandes** : aucun chemin libre, capabilities et CSP strictes, mise à jour vérifiée par empreinte.
- **Le socle Rust** : 247 tests, aucune panique sur les données du joueur. On range, on ne réécrit pas.
- **Les modes de jeu en tuiles, la barre d'état, le menu des espaces** (validés le 3 décembre).
- **L'écriture des sauvegardes** : identique au JS, vérifiée. On découpe `edition.rs` sans changer un octet écrit.
- **Ne rien retirer de l'inventaire** (`audit-1.2/inventaire.md`) sans décision de Charles.
