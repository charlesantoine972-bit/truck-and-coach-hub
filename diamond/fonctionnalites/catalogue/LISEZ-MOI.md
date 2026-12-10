# Catalogue du jeu (`tch-catalogue`)

Bloc 4 de la 1.2. Lit ce que contient le jeu installé, **en lecture seule** : rien n'est écrit dans le dossier du jeu, rien du jeu n'est copié ni redistribué. **Aucun code GPL** : le lecteur d'archives est écrit pour Diamond (CityHash64 1.0.3 réécrit d'après l'algorithme MIT de Google, voir `THIRD_PARTY_NOTICES.txt`).

| Rust | Rôle |
|---|---|
| `hashfs::Archive::ouvrir(chemin)` | ouvre une archive `.scs` (HashFS version 2) |
| `Archive::lire(chemin)` / `lister(dossier)` / `existe(chemin)` | un fichier, le contenu d'un dossier (« / » devant les sous-dossiers) |
| `lister_dlc(dossier_jeu)` | DLC installés : `dlc_*.scs` (manifeste à leur racine) et `dlc_*.manifest.sii` posés à côté |
| `CatalogueDlc::vers_json()` | `{ dlc: [{ fichier, id, nom, jeu, steamAppId, fonctions, source }], illisibles: [{ fichier, erreur }] }` |

- `secret_key` des manifestes : jamais gardée ni renvoyée.
- Fichiers lus en mémoire jusqu'à 64 Mo ; archive abîmée, version 1 ou autre format : erreur, jamais de plantage.
- Pas encore branché dans la coquille (lot 4.5, emplacement de la page à décider avec Charles).

## Tests

```
cd diamond && cargo test -p tch-catalogue                                             # archives fabriquées
TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue -- --ignored --nocapture        # + vrai jeu
```

## Origine de la description du format

Le format HashFS v2 (en-tête, tables, types 128 / 129, blocs de 16 octets) a été relevé sur les archives du jeu elles-mêmes (`D:\ETS2 - copie`, décembre 2026) et sur sa description publique. Aucun code n'a été repris de `tch-map/lecteur/` (GPL-3) ; ce programme a seulement servi de référence extérieure pour quelques valeurs d'empreinte (tests `empreintes_de_reference`).
