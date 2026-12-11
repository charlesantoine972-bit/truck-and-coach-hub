# Truck & Coach Hub Diamond

**Truck & Coach Hub Diamond** est l'édition Tauri / Rust de Truck & Coach Hub : télémétrie, HUD par-dessus le jeu, carte tirée de tes fichiers du jeu, feuille de route, entreprise, modes de jeu, santé et éditeur de partie pour **Euro Truck Simulator 2** et **American Truck Simulator**.

📥 **Télécharger :** [Releases de ce dépôt](https://github.com/charlesantoine972-bit/truck-and-coach-hub/releases) (fichier `Truck-and-Coach-Hub-Diamond-Setup-….exe`, Windows).

## Quelle version choisir ?

| Version | Technologie | Dépôt |
|---|---|---|
| **Truck & Coach Hub Diamond** | Tauri / Rust | **ici** |
| Truck & Coach Hub (officielle) | Electron | [telemetrie-entreprise](https://github.com/charlesantoine972-bit/telemetrie-entreprise) |
| Truck & Coach Hub Bêta | Electron | [telemetrie-entreprise](https://github.com/charlesantoine972-bit/telemetrie-entreprise) (pré-versions) |

Diamond a quitté le dépôt historique avec la version 1.1.4 (7 décembre 2026) pour que chaque version soit facile à trouver. Les trois applis sont indépendantes : identifiants, dossiers de données et mises à jour séparés. Elles partagent seulement le plugin de télémétrie installé dans le jeu.

## Contenu du dépôt

```
diamond/       l'appli Diamond : coquille Tauri, fonctionnalités Rust, launcher (voir diamond/README.md)
app/           l'interface (HTML / CSS / JS) affichée par Diamond
tch-map/       TCH Map, la carte : programme séparé sous licence GNU GPL v3 (voir tch-map/LICENSE)
tch-mods/      l'analyse des mods : programme séparé sous licence GNU GPL v3 (voir tch-mods/LICENSE)
plugin/        le plugin de télémétrie du jeu (C++, SDK SCS) ; DLL compilée dans resources/plugin/
tests/, tools/ tests de l'interface, simulateur de télémétrie, outils d'accessibilité
```

## Développer

- `cd diamond && npm ci && npm run dev` : lancer Diamond.
- `cd diamond && cargo test --workspace` : tests des fonctionnalités Rust.
- `npm test` (à la racine) : tests de l'interface.
- `npm run simulateur` : faux jeu qui envoie de la télémétrie.

Le workflow `.github/workflows/diamond.yml` construit l'installeur Windows à chaque push sur `main`. Une Release (Release complète depuis la 1.2.1 ; les brouillons restent en pré-version) n'est publiée que par une étiquette `vX.Y.Z-diamond.N` ou par « Run workflow » avec « Publier » coché. Le message de la Release vient de `diamond/notes-release/<étiquette>.md` s'il existe.

## Signaler un problème

[Signalements de ce dépôt](https://github.com/charlesantoine972-bit/truck-and-coach-hub/issues).

Licences des composants tiers : `THIRD_PARTY_NOTICES.txt`.
