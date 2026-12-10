# Atelier livrée : audit de MaterialCraft (mode « Matières »)

**Statut : PROPOSITION.** Rien de ce document n'est décidé. Seules les citations de Charles sont ses paroles.

Question de Charles (10 décembre 2026, transmise par la session principale) :

> « Est-ce qu'elle est foutue comme PhotoCraft, ou plutôt en bloc et du coup plus facile comme VectorCraft ? »

Cadre VALIDÉ (tableau de bord, branche `claude/atelier-interface-277916`, non réécrit ici) :
« VALIDÉ — Option A : l'Atelier reste en web dans la Diamond » (moteurs ArtCraft branchés derrière en Rust,
interface egui non reprise) et « VALIDÉ — Mode « Matières » dans le sélecteur de modes » (place réservée,
« pas encore relié »).

## 0. Méthode et limites

- **Lecture du code seulement.** Rien n'a été compilé ni lancé. Les chiffres de qualité et de compatibilité
  cités viennent **des documents des auteurs**, pas de nos mesures.
- Dépôt lu : `storytold/materialcraft`, commit `689b9da` (10 décembre 2026), version **0.5.0**. Copie légère
  (sans historique) faite avec l'accord de Charles dans le dossier temporaire de la session, hors du dépôt.
  Charles a aussi installé l'appli (`C:\Program Files\MaterialCraft`) : l'installation ne contient que
  les programmes (`materialcraft.exe` 128 Mo, `materialcraft-cli.exe` 46 Mo) et les licences, pas le code.
- TextureCraft n'a pas été relu ici : ce qui est dit de sa lecture des `.mcmat` vient de l'inventaire et
  du code de MaterialCraft.
- Tailles : comptage des fichiers `.rs` (tests compris), `vendor/` exclu. Tests : nombre de `#[test]`.

## 1. En bref — réponse à la question

**MaterialCraft est construite « en bloc », comme VectorCraft, et c'est même plus simple.**

- Le moteur (graphe de nœuds, cuisson des images, format, vue 3D) est **séparé d'egui par une règle
  contrôlée** : `xtask/src/layers.rs` interdit egui, eframe, winit et rfd à toute crate sous `ui-egui`.
  Le moteur tourne déjà **sans fenêtre** : outil en ligne de commande (`materialcraft-cli.exe`, installé
  chez Charles), serveur sans écran (`crates/automation/src/headless.rs`), version navigateur (WebAssembly).
- Toute action passe par un **registre de commandes à paramètres JSON** :
  `execute(session, "graph.node.add", json) -> json` (`crates/engine/src/commands.rs:106`). C'est presque
  déjà la forme d'un pont Tauri.
- Elle est **15 fois plus petite que VectorCraft** (environ 124 000 lignes contre 1,8 million) et le
  moteur seul fait environ 76 000 lignes.

**Mais elle est très jeune** (premier jour le 2 novembre 2026, 0.5.0) et trois points sont à vérifier
avant d'en faire la base du mode Matières (§ 7) : droits sur la bibliothèque de saleté / usure / rouille
fournie, absence de « générateurs à partir du maillage » (courbure, occlusion du camion), et ce que le jeu
garde réellement d'une matière (probablement la seule couleur).

**Le gros du travail n'est pas le moteur, c'est l'éditeur de nœuds en web** (§ 6) : dessin des nœuds et
des fils, vignettes, panneau des paramètres. Chez eux, cette partie fait environ 5 300 lignes d'egui
(`crates/ui-egui/src/graph/`).

## 2. Crates et dépendances (qui dépend d'egui ?)

Couches contrôlées par `cargo xtask layers` (`xtask/src/layers.rs`, niveaux L0 à L5, décrits dans
`docs/architecture.md`).

| Crate | Niveau | Lignes | Tests | Rôle | egui ? |
|---|---|---:|---:|---|---|
| `crates/core` | L0 | 2 400 | 9 | Modèle du document : paquet → graphe → nœuds, liens, cadres, valeurs | non |
| `crates/geom` | L0 | 3 200 | 32 | Maillages, primitives (cube arrondi, sphère…), BVH, caméra (glam, rayon, mikktspace) | non |
| `crates/nodes` | L1 | 30 600 | 515 | 29 entrées du graphe principal (25 primitives + 4 entrées / sorties), 85 opérations de fonction, 4 nœuds de motif ; texte (harfrust) | non |
| `crates/eval` | L2 | 6 000 | 102 | Cuisson : ordre topologique, tailles, paramètres, **cache par contenu**, sous-graphes | non |
| `crates/formats` | L2 | 10 400 | 177 | `.sbs`, `.mcraft` (ZIP), `.mcmat`, décodage d'images et SVG, export PNG / JPEG / TGA / BMP / WEBP / EXR / HDR, écritures atomiques | non |
| `crates/engine` | L3 | 21 600 | 331 | `Session` (paquets ouverts, sélection, annuler par instantanés), **registre de commandes**, aperçus, matières d'exemple | non |
| `crates/render` | L3 | 2 200 | 32 | Vue 3D **sur le processeur** (lancer de rayons BVH, déplacement par la hauteur, OpenPBR, ombres) | non |
| `crates/automation` | L4 | 3 800 | 55 | Serveur MCP (`rmcp`, `tokio`), canal JSON (stdio / TCP + jeton), mode sans écran | non |
| `crates/ui-egui` | L5 | 40 600 | 484 | Toute l'interface egui | **oui** |
| `apps/materialcraft` | appli | 1 600 | 43 | Bureau (eframe + wgpu, mises à jour, nightly) | oui |
| `apps/materialcraft-cli` | appli | 700 | 8 | Ligne de commande et serveur MCP | non |
| `apps/materialcraft-web` | appli | 200 | 2 | Version navigateur (WebAssembly) | oui |
| `xtask` | outil | 700 | 15 | Contrôles (couches, CI) | non |
| **Total** | | **≈ 124 000** | **≈ 1 800** | | |

Moteur utile pour nous (`core`, `geom`, `nodes`, `eval`, `formats`, `engine`, `render`) : environ
**76 000 lignes et 1 200 tests**, sans egui, sans wgpu, **sans accès réseau** (aucune dépendance HTTP
dans ces crates).

## 3. Points demandés

| Point | Constat (avec chemins) |
|---|---|
| Moteur sans fenêtre | Oui. `crates/automation/src/headless.rs` : « synchrone et sans interface », pilote la `Session`, les fichiers et les rendus sans fenêtre. CLI : `new`, `render`, `export` (`README.md`, « Quick start »). Le moteur compile aussi en WebAssembly (`docs/architecture.md`). |
| Registre de commandes | Oui. `crates/engine/src/commands.rs` : chaque action a un identifiant stable, un libellé, une place de menu, un raccourci et des paramètres JSON ; les menus, raccourcis, CLI, canal de contrôle et MCP passent tous par lui. Environ **140 commandes** (comptage des `cmd!(` dans 43 fichiers `crates/engine/src/*`) : `graph.*` 65, `view.*` 20, `file.*` 14, `edit.*` 13, `library.*` 8… Pour comparer : VectorCraft ≈ 710. |
| Cuisson (évaluation) | Fonction pure par nœud (`CookContext` → images) ; **cache adressé par contenu** : une modification ne recuit que l'aval ; tous les cœurs du processeur (rayon) ; un nœud en erreur sort une image magenta et les suivants cuisent quand même (`docs/architecture.md`, « Cooking »). Aperçus plafonnés à 512 px par défaut, export en pleine taille par le même cache. Le fil de travail séparé est dans l'interface (`crates/ui-egui/src/cook.rs`, 252 lignes) : **à refaire côté Diamond**, c'est petit. |
| Rendu | **Processeur** pour les images et pour la vue 3D (`crates/render`, rayon, pas de wgpu). wgpu ne sert qu'à afficher l'interface egui. Les auteurs notent eux-mêmes une vue 3D lente sur gros maillage (`docs/gaps.md`, n° 2). |
| Format `.mcmat` | Archive ZIP (brique `craft-mcmat`, version 3) contenant `source.sbs` (le graphe au format SBS) et les ressources ; plafonds de taille et de nombre d'entrées ; références externes refusées (`crates/formats/src/material/archive.rs`). « Envoyer à TextureCraft » écrit le `.mcmat` dans `Documents/TextureCraft/library` (`crates/engine/src/material_cmds.rs:93`). TextureCraft le lit et fait **recuire la matière par le CLI de MaterialCraft** avec les cartes de son maillage (`ROADMAP.md`, 2 novembre) : le moteur est donc déjà utilisé « de l'extérieur ». |
| Version de craft-libs | `b8c2995` pour toutes les briques (`Cargo.toml`). Différente de la sortie L0 de la Diamond (`dc2aee1`, `diamond/fonctionnalites/livree/Cargo.toml`), de VectorCraft (`91e4160`) et de PhotoCraft (`16bddc3`). egui et winit sont des **copies modifiées** (`storytold/egui`, `storytold/winit`), sans effet si on ne prend pas l'interface. |
| Licence | Code « MIT OR Apache-2.0 » (`NOTICE`, `Cargo.toml`) — GitHub n'affiche qu'Apache-2.0. Nom, logos ArtCraft : marque, hors licence (`docs/brand/LICENSE-brand.txt`). Icône (rhinocéros) : MIT OR Apache-2.0, mais c'est leur identité, à ne pas reprendre. |
| Robustesse | Aussi stricte que VectorCraft : pas de `unsafe`, et chaque crate du moteur interdit `unwrap`, `expect`, `panic!`, `todo!` (`#![deny(clippy::unwrap_used, …)]`, par exemple `crates/engine/src/lib.rs:2`) ; `clippy.toml` ne les permet que dans les tests. Filet `catch_unwind` dans `crates/formats/src/guard.rs` (et dans la cuisson de l'interface). |
| Bibliothèque compilée dans le programme | `crates/formats/build.rs` compresse **tout `assets/sbs`** (97 Mo sur disque) et l'inclut par `include_bytes!`, sans option pour l'exclure. Prendre le moteur, c'est donc embarquer et redistribuer cette bibliothèque (voir § 7 n° 1) et alourdir l'installeur (cela explique sans doute une bonne part des 46 Mo de `materialcraft-cli.exe`). L'enlever demande de modifier `formats`. |
| Antivirus (blocage vu sur VectorCraft) | Le moteur emporte `constant_time_eq` (`formats` → `craft-zip` → `zip` → `constant_time_eq`) ; `muda` n'y est pas (seulement via `craft-window`, interface). **Rien de nouveau** pour la Diamond, qui a déjà les deux (`craft-zip` de la sortie L0, Tauri). Le risque reste celui des programmes de construction en général, dont celui de `formats` (`build.rs`). À vérifier à la première compilation (lot M0). |
| Brancher dans le workspace `diamond/` | Le `[patch.crates-io]` de MaterialCraft ne s'applique pas chez nous : seul `kurbo` (copie de craft-libs `b8c2995`) compte vraiment, à recopier dans `diamond/Cargo.toml` ; aucun patch egui nécessaire. Doublons sans blocage : `glam` 0.15 / 0.25 / 0.30, `harfrust` ×2, `read-fonts` ×3 ; `image 0.25` et `png` compatibles avec la Diamond. Crates en **édition 2024** (rustc 1.85 ou plus). |

## 4. À retirer (ou à ne pas prendre)

| Élément | Où | Comment |
|---|---|---|
| Interface egui entière | `crates/ui-egui`, `apps/materialcraft`, `apps/materialcraft-web`, `vendor/egui-phosphor` | Ne pas en dépendre (option A). |
| Serveur MCP, canal de contrôle JSON / TCP, agents | `crates/automation`, `apps/materialcraft-cli`, `craft-automation`, `craft-control` | Ne pas en dépendre : on appelle `engine::commands::execute` directement depuis la coquille Tauri. |
| Mises à jour automatiques, nightly | `craft-update`, `craft-nightly` (`apps/materialcraft`) | Pas pris (appli seulement). |
| Cache disque des aperçus de la bibliothèque | Le chemin est fourni par l'appli (`craft_update::Paths`, cité par `docs/architecture.md`, absent des crates du moteur) | Rien à retirer : c'est la Diamond qui passera son propre dossier de données. |
| « Envoyer à TextureCraft » | `file.sendToTextureCraft` (`crates/engine/src/material_cmds.rs`) | Ne pas l'exposer : écrit dans `Documents/TextureCraft`. |
| IA, cloud, comptes | — | **Aucun** trouvé dans le moteur (pas de client HTTP). L'« IA » se limite à MCP, déjà retiré ci-dessus. |
| Nom, logos, icône | `docs/brand/`, `assets/app-icon/` | Pas repris ; crédits dans `THIRD_PARTY_NOTICES.txt`. |

## 5. Comparaison point par point avec l'audit VectorCraft / PhotoCraft

Audit de référence : `diamond/propositions/atelier-audit-vectorcraft-photocraft.md`
(branche `claude/atelier-amelioration-d6498f`).

| Point | VectorCraft | PhotoCraft | MaterialCraft |
|---|---|---|---|
| Moteur séparé d'egui | Oui, couches contrôlées (26 crates) | Oui | **Oui, couches contrôlées** (9 crates, `xtask/src/layers.rs`) |
| Moteur sans fenêtre | Oui (CLI, tests) | Oui | **Oui** (CLI installée chez Charles, mode sans écran, WebAssembly) |
| Registre de commandes | ≈ 710 commandes | — | **≈ 140**, paramètres et réponses en JSON |
| Taille | ≈ 1,8 M lignes, ≈ 31 900 tests | ≈ 1,1 M lignes, ≈ 21 400 tests | **≈ 124 000 lignes, ≈ 1 800 tests** (moteur ≈ 76 000) |
| Rendu | `vello_cpu` (processeur) | Processeur + GPU (composition lente, plantage GPU à 150 calques) | **Processeur seulement** (rayon), y compris la 3D |
| Risque principal | Taille, démarrage Windows 11, polices par Internet | **Vitesse** (22 scénarios sur 25 hors budget) | **Jeunesse** (5 semaines), droits de la bibliothèque, pas de générateurs depuis le maillage |
| Jamais de plantage | `unwrap` / `expect` / `panic!` interdits | — | **Pareil** : `unwrap` / `expect` / `panic!` interdits hors tests, `unsafe` interdit |
| Accès réseau dans le moteur | Oui (polices, `craft-font-store`) | — | **Non** |
| craft-libs | `91e4160` | `16bddc3` | `b8c2995` (Diamond L0 : `dc2aee1`) |
| Licence | MIT OR Apache-2.0 | MIT OR Apache-2.0 | MIT OR Apache-2.0 (+ bibliothèque `.sbs` : voir § 7) |
| Partie à réécrire en web | Toile vectorielle, outils | Toile de peinture, pinceaux | **Éditeur de nœuds** (nœuds, fils, vignettes, paramètres) |

Réponse courte à Charles : **comme VectorCraft (en bloc, moteur propre), en environ 15 fois plus petit ; pas comme
PhotoCraft (dont le problème est la vitesse)**. Son risque à lui est d'être neuve.

## 6. Le gros du travail : l'éditeur de nœuds en web

Côté moteur, le branchement ressemble à celui de VectorCraft, en plus simple : une crate
`diamond/fonctionnalites/atelier-matieres` qui garde une `Session`, des commandes Tauri limitées à une
**liste fermée**, un fil de cuisson avec annulation (sur le modèle de `cook.rs`, 252 lignes), le dossier
de cache et l'envoi des vignettes (encodage PNG et passage par le pont à chaque cuisson). Estimation :
**5 à 8 jours**, première compilation Windows sous l'antivirus, patch `kurbo` et bibliothèque embarquée
compris (relectures `desktop-app-engineer` et `rust-refactoring-specialist`).

**Règle de sécurité du pont** : `file.open`, `file.saveAs`, `file.export`, `file.importBitmap`… reçoivent
un chemin `{path}` donné par l'appelant. Aucune commande `file.*` à chemin ne doit être ouverte à
l'interface : le chemin est choisi côté Rust (boîte de dialogue, dossier de la Diamond), sinon le pont
permettrait d'écrire n'importe où. *PROPOSITION* (`desktop-app-engineer`) : une commande Tauri par verbe
métier (par exemple « cuire une recette avec ces réglages ») plutôt qu'un `execute` générique, au moins
pour le niveau 1 à curseurs.

Côté interface web (`app/`), ce qui n'existe pas encore et fait l'essentiel :

| Morceau | Ce qu'il faut | Effort estimé |
|---|---|---|
| Toile du graphe | Déplacer / zoomer, placer les nœuds, sélection au lasso, aimantation à la grille ; SVG ou canvas | 3-4 j |
| Nœuds et ports | Boîte, titre, ports typés (gris / couleur), état erreur (magenta) | 2 j |
| Fils | Courbes de Bézier entre ports, tirer un fil, refuser un lien de mauvais type, couper un fil | 2-3 j |
| Vignettes en direct | Petite image cuite par nœud, mise à jour quand l'amont change, sans bloquer l'interface (le cache du moteur évite de tout recuire) | 2-3 j |
| Panneau des paramètres | Curseurs, couleurs, listes, dégradés, courbes ; un champ par type de valeur du moteur | 3-4 j |
| Bibliothèque de nœuds | Liste filtrée (recherche, « Espace » chez eux), glisser vers la toile | 1-2 j |
| Vue 2D et seconde vue 3D | Image de sortie ; la matière posée sur la livrée dans la vue 3D existante de la Diamond | 2-3 j |
| Accessibilité | Navigation au clavier entre nœuds et ports, noms lus (WCAG 2.2 AA) : difficile pour un graphe | 2-3 j |

Total indicatif : **environ 20 à 25 jours** pour un éditeur de nœuds utilisable, plus les tests. Une
PROPOSITION pour réduire : un **niveau 1 sans éditeur de nœuds**, avec des recettes toutes faites
(« saleté », « usure des bords », « rouille ») réglées par quelques curseurs — le moteur sait déjà
exposer les paramètres d'un graphe (`material.info`, `material.cook` dans `crates/engine/src/material_bake.rs`).
L'éditeur de nœuds complet viendrait au niveau 2.

## 7. À vérifier avant d'en faire la base du mode Matières

| # | Point | Pourquoi | Vérification proposée |
|---|---|---|---|
| 1 | **Droits sur la bibliothèque `.sbs`** (521 paquets dans `assets/sbs`, dont 45 « grunge », `mg_edge_wear`, `mg_dirt`, `mg_dripping_rust`, `rust_weathering_material`…) | `ATTRIBUTION.md` les déclare œuvre originale (« le mainteneur a confirmé »), mais leurs propres documents disent que les droits de redistribution des fonctions reprises « ne sont pas établis » (`docs/gaps.md`, `ROADMAP.md`, « Next steps » n° 3). Les noms reprennent ceux d'une bibliothèque commerciale connue. La bibliothèque est compilée dans `formats` (§ 3) : ne livrer que les primitives (code MIT) demande de modifier `formats/build.rs`. **Décision de Charles** avant tout lot livré. |
| 2 | **Pas de générateurs depuis le maillage** (courbure, occlusion, position) | L'usure des bords et la saleté dans les creux ont besoin des cartes du **camion**. Les auteurs : « Mesh-based generators and bakers : None » (`docs/gaps.md`, n° 3). Chez eux, ces cartes viennent de TextureCraft. | Voir qui les calcule : TextureCraft (déjà prévu pour la 3D) ou la Diamond depuis le modèle du jeu. |
| 3 | **Ce que le jeu garde d'une matière** | MaterialCraft sort couleur, normale, rugosité, métal, hauteur, occlusion. La sortie actuelle (`scs.rs`) n'écrit qu'une texture de couleur par cabine ; le jeu ajoute peut-être sa propre saleté. | Probablement : on « cuit » la matière dans la couleur de la livrée. À vérifier en jeu par Charles. |
| 4 | Jeunesse et compatibilité | 0.5.0, premier jour le 2 novembre 2026 ; « 494 cas exacts sur 546 mesurés » (`docs/gaps.md`) ; réécriture complète du catalogue le 5 novembre. | Figer un commit, et avancer par paliers testés (règle des deux versions, VALIDÉE). |
| 5 | Vitesse à 4096² | Cuisson processeur, aperçus à 512 px ; non mesuré sur nos tailles. | Mesurer la cuisson d'une matière « usure + saleté » à 4096² sur un PC modeste. |
| 6 | Version de craft-libs | `b8c2995` ≠ `dc2aee1` (L0) : `craft-zip` et `craft-dds` en deux versions dans le même programme. | Aligner au premier lot. |
| 7 | Réglage d'optimisation | La Diamond compile en `opt-level = "s"` (taille) ; la cuisson calcule pixel par pixel. MaterialCraft passe ses crates de calcul en `opt-level = 3` pour sa version navigateur. | *PROPOSITION* (`rust-refactoring-specialist`) : en tenir compte dans la mesure de vitesse du lot M0. |

## 8. Proposition de suite (à valider par Charles)

1. Répondre aux points 1 et 3 du § 7 (droits de la bibliothèque, ce que le jeu garde).
2. Lot M0, petit et jetable : crate `atelier-matieres` qui cuit une matière d'exemple en PNG depuis la
   Diamond (aucune interface), pour mesurer la compilation, l'antivirus, la vitesse et la taille du
   programme avec et sans la bibliothèque incluse.
3. Lot M1 : recettes à curseurs dans le mode Matières (niveau 1), aperçu dans la vue 3D.
4. Niveau 2 : l'éditeur de nœuds web complet (§ 6).

## 9. Relectures

- `desktop-app-engineer` : a confirmé le registre, le fil de cuisson, craft-libs ; a montré que la
  bibliothèque `.sbs` est compilée dans le programme (`formats/build.rs`), que les commandes `file.*`
  à chemin ne doivent pas passer par le pont, que le cache disque est fourni par l'appli ; estimation du
  pont relevée de 3-5 à 5-8 jours.
- `rust-refactoring-specialist` : a confirmé tailles, couches, registre, `.mcmat`, rendu processeur ; a
  corrigé deux erreurs de la première version (les `unwrap` / `expect` sont interdits hors tests ;
  `constant_time_eq` est bien dans le moteur, via `craft-zip`, comme déjà dans la Diamond) ; a ajouté le
  patch `kurbo`, les doublons, l'édition 2024, `craft-dds` en double et le réglage d'optimisation.
