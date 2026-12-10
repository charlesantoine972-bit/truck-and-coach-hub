# Appli bêta séparée — étude de faisabilité

**Statut : PROPOSITION.** Rien dans ce document n'est VALIDÉ. Aucun code n'a été modifié.
Étude menée le 10 décembre 2026 (rôle `desktop-app-engineer`), à la demande de Charles :
le Diamond devient **la bêta**, une appli séparée installée à côté de l'appli stable, comme à l'époque Electron.
Le launcher qui choisit entre les deux est abandonné.

Dans ce document, « stable » désigne la future édition Rust stable. La version officielle Electron
(`telemetrie-entreprise`) peut encore être installée sur le même PC : elle est prise en compte.

Sources lues : `diamond/coquille/tauri.conf.json`, `diamond/fonctionnalites/mises-a-jour/src/{canal,service}.rs`,
`diamond/fonctionnalites/{plugin,telemetrie,jeu}`, `diamond/fonctionnalites/banc/src/versions.rs`,
`.github/workflows/diamond.yml`, et en lecture seule dans `telemetrie-entreprise` : `electron-builder-beta.js`,
`package.json` (`build`), `.github/workflows/release.yml`.

---

## 0. Ce que faisait Electron (archive, à garder comme modèle)

`electron-builder-beta.js` construisait la bêta depuis la branche `beta` en changeant **seulement** :

| Réglage | Officielle | Bêta |
|---|---|---|
| Identifiant (`appId`) | `fr.telemetrie.entreprise` | `fr.telemetrie.entreprise.beta` |
| Nom (`productName`) | Truck and Coach Hub | Truck and Coach Hub Beta |
| Raccourci | Truck & Coach Hub | Truck & Coach Hub (Bêta) |
| Installeur | `Truck-and-Coach-Hub-Setup-x.exe` | `Truck-and-Coach-Hub-Beta-Setup-x.exe` |
| Fiche de mise à jour | `latest.yml` (Release) | `beta.yml` (pré-version) |

**À garder** : le principe « un seul code, deux fichiers de réglages », la fiche de mise à jour propre à chaque canal,
la bêta toujours en pré-version GitHub. **À ne pas reprendre** : la branche `beta` séparée (deux branches à tenir à jour),
et le plugin partagé (même DLL, même port pour les deux, voir point 3).

---

## 1. Les deux applis sur le même PC

### Ce qui sépare deux applis Tauri sous Windows

| Élément | Dépend de | Aujourd'hui (Diamond) |
|---|---|---|
| Dossier de données (`app_data_dir`) | identifiant | `%APPDATA%\fr.telemetrie.entreprise.diamond` |
| Données WebView2 (stockage de la page) | identifiant | `%LOCALAPPDATA%\fr.telemetrie.entreprise.diamond` |
| Une seule fenêtre ouverte (`single-instance`) | identifiant | — |
| Groupement barre des tâches, notifications (AppUserModelID) | identifiant | — |
| Dossier d'installation | `productName` | `%LOCALAPPDATA%\Truck and Coach Hub Diamond` |
| Entrée « Applications installées » et désinstalleur | `productName` | Truck and Coach Hub Diamond |
| Raccourcis menu Démarrer / bureau | `productName` | idem |
| Nom du `.exe` | `mainBinaryName` | `truck-coach-hub-diamond.exe` |

Deux applis coexistent proprement si **identifiant ET `productName` diffèrent**. Un seul des deux ne suffit pas :
même identifiant = données mélangées et la 2ᵉ appli refuse de s'ouvrir (instance unique) ; même `productName` = la 2ᵉ
installation écrase la 1ʳᵉ.

### Options pour les identifiants

| Option | Avantages | Inconvénients | Effort |
|---|---|---|---|
| **A. La bêta garde `fr.telemetrie.entreprise.diamond`** ; la stable prend un identifiant neuf (ex. `fr.telemetrie.entreprise.hub`) | Joueurs Diamond actuels : données, réglages, historique repris **sans rien copier** ; aucun code de migration | Le mot « diamond » reste dans l'identifiant (invisible pour le joueur : seulement le nom d'un dossier caché) | Faible |
| B. Deux identifiants neufs (`….stable` / `….beta`) | Nomenclature propre partout | Il faut copier les données de l'ancien dossier au 1ᵉʳ lancement (code + tests + risque de perte) | Moyen |
| C. Stable = `fr.telemetrie.entreprise` (celui d'Electron) | « Continuité » apparente | Même AppUserModelID que l'officielle Electron : icônes groupées, notifications mélangées si les deux sont installées | À éviter |

**Recommandation : A.** L'identifiant ne se voit pas ; le garder évite toute migration risquée. Ne jamais
réutiliser `fr.telemetrie.entreprise` ni `fr.telemetrie.entreprise.beta` (Electron).
L'identifiant de la stable doit être choisi **une fois pour toutes** et ne pas contenir le futur nom de l'appli
(un nom peut changer, un identifiant non).

### Raccourcis, désinstallation, signature

- **Raccourcis** : nom tiré du `productName` ; « (Bêta) » dans le nom comme avant, et une icône différente
  (bandeau « BÊTA » sur l'icône) pour qu'on ne lance pas la mauvaise. Effort faible (un jeu d'icônes en plus).
- **Désinstallation** : chaque appli a sa propre entrée. La case « supprimer les données » du désinstalleur Tauri
  ne vise que le dossier de **son** identifiant : la stable et la bêta ne s'effacent pas l'une l'autre.
- **Signature** : aucune aujourd'hui (Authenticode et clé de mise à jour absentes, voir T5). Deux applis ne changent
  rien au problème : un même certificat signerait les deux. SmartScreen juge chaque `.exe` séparément : la bêta,
  moins téléchargée, aura l'avertissement plus longtemps. À noter, pas à traiter maintenant.
- **Mise en œuvre** : un seul `tauri.conf.json` (stable) + un petit `tauri.beta.conf.json` qui ne remplace que
  `productName`, `mainBinaryName`, `identifier`, `shortDescription`, `icon` et la ressource du plugin ; construction
  avec `tauri build --config tauri.beta.conf.json` (fusion native de Tauri 2). Pas de 2ᵉ branche.
- **Le programme doit savoir qui il est** (canal, port du plugin, nom de la DLL) : le plus simple est de le lire à
  l'exécution dans l'identifiant (`app.config().identifier`), sans option de compilation.

---

## 2. Canal de mise à jour séparé

Aujourd'hui `canal.rs` n'accepte que `vX.Y.Z-diamond.N` et lit `diamond-latest.json` ; le workflow refuse toute
autre étiquette. Charles veut quitter « diamond » et le suffixe « .N ».

### Options d'étiquettes

| Option | Stable | Bêta | Avantages | Inconvénients |
|---|---|---|---|---|
| **A.** | `vX.Y.Z` (Release « Latest ») | `vX.Y.Z-beta` (pré-version) | Lisible, sans « .N », standard (semver) | Pas de republication du même numéro : on monte toujours Z (1.3.0-beta, 1.3.1-beta…) |
| B. | `vX.Y.Z` | `vX.Y.Z-beta.N` | Plusieurs bêtas d'un même numéro | Garde le « .N » que Charles veut quitter ; ressemble aux étiquettes Electron (`v0.13.36-beta.11`) |
| C. | `stable-vX.Y.Z` | `beta-vX.Y.Z` | Canal visible en premier | Non standard, moins lisible sur GitHub |

**Recommandation : A.** Sans risque de confusion avec Electron : `canal.rs` ne lit que le dépôt `truck-and-coach-hub`.
Une stable reprend le code d'une bêta déjà essayée, avec le même X.Y.Z ou un supérieur.

### Fiche JSON

Même contenu qu'aujourd'hui (`version`, `fichier`, `sha256`, `taille`, `notes`), deux noms :
`latest.json` (stable) et `beta.json` (bêta), chacune jointe à sa Release. Installeurs :
`<Nom>-Setup-X.Y.Z.exe` et `<Nom>-Beta-Setup-X.Y.Z.exe` (`lire_fiche` les accepte déjà).
Si un jour Charles passe à `tauri-plugin-updater` (T5), ces fiches seront à remplacer par son format ; rien ne bloque.

### Modifications à prévoir (pas faites)

- **`canal.rs`** : un `Canal { Stable, Beta }` déduit de l'identifiant ; `lire_etiquette(canal, t)` (stable = exactement
  `vX.Y.Z`, bêta = `vX.Y.Z-beta`) ; `FICHE` selon le canal. La stable n'accepte jamais une bêta et inversement
  (mêmes tests qu'aujourd'hui, règle G19 de `diamond/RAPPORT.md`). Effort faible, ~1 h avec tests.
- **`service.rs`** : `user_agent` sans « Diamond », message « Diamond x.y ». Faible.
- **`.github/workflows/diamond.yml`** (à renommer, ex. `appli.yml`) :
  - déclencheurs `v*-beta`, `v[0-9]*.[0-9]*.[0-9]*` (+ brouillons) à la place de `v*-diamond.*` ;
  - une étape « canal » : bêta → `--config tauri.beta.conf.json`, fiche `beta.json`, `--prerelease --latest=false` ;
    stable → fiche `latest.json`, `--latest` ;
  - contrôle de l'étiquette réécrit (`^v\d+\.\d+\.\d+(-beta)?$`), même vérification « numéro = programme construit » ;
  - les chemins écrits en dur `%LOCALAPPDATA%\Truck and Coach Hub Diamond` (contrôle de la carte, benchmark) tirés du
    `productName` du canal ; le titre de Release et le nom de l'installeur aussi.
  - Effort moyen (une demi-journée, essais compris : seul GitHub Actions peut le prouver).
- **`banc/src/versions.rs`** (launcher) : chemin `Truck and Coach Hub Diamond` en dur. Le launcher étant abandonné,
  rien à faire tant qu'il n'est pas retiré (décision séparée).

---

## 3. Le plugin du jeu

Constat dans le code :

- Diamond installe `truck_coach_hub_diamond.dll` dans `bin\win_x64\plugins` et écoute `127.0.0.1:47321` ;
  la version classique Electron a `telemetrie_entreprise.dll` et le port `47311`. Les deux ne se gênent pas.
- Le plugin **envoie** en UDP à une seule adresse. L'écoute est ouverte avec `SO_REUSEADDR` pour que deux applis
  puissent s'ouvrir sur le même port, mais sous Windows un paquet UDP envoyé à une adresse précise n'est remis
  **qu'à une seule** des deux écoutes. Le test `deux_applis_sur_le_meme_port_reuseaddr` prouve que les deux
  s'ouvrent, pas que les deux reçoivent. (À confirmer sur un vrai PC, mais c'est le comportement documenté de Windows.)

Donc si stable et bêta gardent **la même DLL et le même port** : l'une des deux ne reçoit rien quand les deux tournent,
et chacune réécrit la DLL de l'autre à chaque « Installer le plugin » (une bêta plus récente remplacée par une stable
plus ancienne, puis l'inverse).

| Option | Avantages | Inconvénients | Effort |
|---|---|---|---|
| **A. Une DLL et un port par appli** : bêta `truck_coach_hub_diamond.dll` / `47321` (ceux d'aujourd'hui), stable un nom neuf (ex. `truck_coach_hub.dll`) / `47331` | Indépendance totale ; chaque appli ne touche que sa DLL ; bêta et stable peuvent tourner ensemble ; le plugin bêta peut évoluer sans casser la stable | Le jeu charge deux plugins si les deux applis sont installées (charge négligeable, deux lignes dans `game.log.txt`) ; deux DLL à construire | Faible à moyen : port et nom lus à la compilation de la DLL (variable d'environnement dans `npm run plugin`), construction lancée deux fois |
| B. Une DLL commune qui envoie aux deux ports | Un seul plugin dans le jeu | Qui l'installe ? Il faut une règle « ne remplacer que par plus récent » et un format compatible entre bêta et stable : la bêta ne peut plus changer le plugin librement | Moyen, et fragile |
| C. Statu quo (même DLL, même port) | Rien à faire | Une appli muette quand les deux tournent ; DLL qui change de version au gré des installations | — |

**Recommandation : A**, en gardant pour la bêta le nom de DLL et le port actuels (`truck_coach_hub_diamond.dll`,
`47321`) : les joueurs Diamond n'ont rien à réinstaller ; c'est la stable qui reçoit un nom et un port neufs.
Le nom de la DLL se voit seulement dans le dossier du jeu, comme l'identifiant.
À vérifier en jeu par Charles (comme le lot 9) : deux plugins chargés, fenêtre SDK, deux applis qui reçoivent.

---

## 4. Le nom et la passerelle des joueurs Diamond

Le nom n'est pas décidé : ce document utilise `<Nom>` (stable) et `<Nom> Bêta`. Il suffit de connaître le nom pour
remplir `productName`, `mainBinaryName` (sans espace, ex. `truck-coach-hub` / `truck-coach-hub-beta`), le raccourci
et les noms d'installeur.

### Ce qui bloque une passerelle simple

Une Diamond installée (1.1.x, 1.2.0) ne sait lire que `vX.Y.Z-diamond.N` et `diamond-latest.json`, et lance
l'installeur reçu avec `/S /UPDATE /R`. Ce code est déjà chez les joueurs : il ne peut pas changer.

### Options de passerelle

| Option | Avantages | Inconvénients | Effort |
|---|---|---|---|
| **A. Dernière Release « diamond »** (ex. `v1.2.1-diamond.1`) dont `diamond-latest.json` pointe vers l'installeur `<Nom>-Beta-Setup-1.2.1.exe` ; cet installeur désinstalle en silence l'ancienne Diamond (crochet NSIS `NSIS_HOOK_PREINSTALL` : `uninstall.exe /S`, sans effacer les données) | Automatique pour le joueur ; données reprises gratuitement (même identifiant, point 1-A) ; même mécanisme que la passerelle 1.1.3 → 1.1.4 | Un crochet NSIS à écrire et à essayer ; le comportement de `/UPDATE` avec un nouveau `productName` (raccourcis recréés ou non) est à vérifier sur un vrai PC | Moyen |
| B. Même chose sans désinstaller l'ancienne | Plus simple | Deux entrées dans « Applications installées », deux raccourcis, l'ancienne Diamond reste et peut être relancée par erreur (même identifiant → elle prend la place de la nouvelle) | Faible, mais confus |
| C. Pas de passerelle : annonce « téléchargez la bêta » | Rien à coder | Les joueurs Diamond restent bloqués en 1.2.0 sans le savoir | Nul |

**Recommandation : A.** Ordre conseillé :
1. Charles choisit le nom ; on écrit `tauri.beta.conf.json`, le canal, le workflow (point 2), sans rien publier.
2. Brouillon de la bêta `<Nom> Bêta 1.2.1` essayé sur le PC de Charles : installation par-dessus une Diamond 1.2.0,
   réglages et historique intacts, ancienne Diamond retirée, raccourci « (Bêta) » présent.
3. Publication de la passerelle `v1.2.1-diamond.1` + Release `v1.2.1-beta` (même installeur).
4. Après quelques jours, `canal.rs` n'accepte plus `-diamond` ; plus aucune étiquette « diamond » publiée.

La stable n'a pas de passerelle : c'est une nouvelle appli, installée à part depuis la page GitHub
(« Latest » + lien fixe, tâche « Téléchargement rapide »).

---

## 5. Ce qu'il faut garder de l'époque Electron

- Le modèle « une config de base + une surcouche bêta » (`electron-builder-beta.js`) → `tauri.beta.conf.json`.
- « (Bêta) » dans le nom du raccourci, l'installeur `…-Beta-Setup-…`, la pré-version GitHub, une fiche par canal.
- La règle déjà dans le code : un canal ne prend jamais la mise à jour d'un autre (G19, `diamond/RAPPORT.md`).
- **Pas** la branche `beta` séparée : ici, le canal se choisit par l'étiquette, sur `main`.
- **Pas** le plugin partagé.
- Le dépôt `telemetrie-entreprise` n'a pas été modifié (clone en lecture, hors du dépôt).

---

## Résumé des recommandations

| Sujet | Recommandation | Effort |
|---|---|---|
| Identifiants | Bêta garde `fr.telemetrie.entreprise.diamond` ; stable : identifiant neuf, jamais celui d'Electron | Faible |
| Construction | `tauri.beta.conf.json` + `--config`, une seule branche | Faible |
| Étiquettes | `vX.Y.Z` (stable) / `vX.Y.Z-beta` (bêta), fiches `latest.json` / `beta.json` | Moyen (workflow) |
| Plugin | Une DLL et un port par appli ; la bêta garde ceux d'aujourd'hui | Faible à moyen |
| Passerelle | Dernière Release `-diamond` qui installe la bêta et retire l'ancienne Diamond | Moyen |

Au total : environ 2 à 3 jours de travail, dont une bonne part d'essais sur un vrai PC (installation, passerelle,
plugin en jeu) que ni les tests ni GitHub Actions ne peuvent remplacer.

**Décisions à prendre par Charles** : le nom de l'appli ; garder l'identifiant `….diamond` pour la bêta (recommandé)
ou tout renommer avec migration des données ; le moment de la passerelle (avant ou après la fin de la 1.2).
