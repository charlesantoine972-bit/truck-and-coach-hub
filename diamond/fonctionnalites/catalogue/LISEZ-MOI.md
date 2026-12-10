# Catalogue du jeu (`tch-catalogue`)

Bloc 4 de la 1.2. Lit ce que contient le jeu installé, **en lecture seule** : rien n'est écrit dans le dossier du jeu, rien du jeu n'est copié ni redistribué. **Aucun code GPL** : le lecteur d'archives est écrit pour Diamond (CityHash64 1.0.3 réécrit d'après l'algorithme MIT de Google, voir `THIRD_PARTY_NOTICES.txt`).

| Rust | Rôle |
|---|---|
| `hashfs::Archive::ouvrir(chemin)` | ouvre une archive `.scs` (HashFS version 2) |
| `Archive::lire(chemin)` / `lister(dossier)` / `existe(chemin)` | un fichier, le contenu d'un dossier (« / » devant les sous-dossiers) |
| `lister_dlc(dossier_jeu, langue)` | DLC installés (ETS2 ou ATS) : `dlc_*.scs` (manifeste à leur racine) et `dlc_*.manifest.sii` posés à côté ; genres de chaque DLC |
| `CatalogueDlc::vers_json()` | `{ dlc: [{ fichier, id, nom, jeu, steamAppId, fonctions, source, contenus }], illisibles: [{ fichier, erreur }], libelles: { vehicules, remorques, carte, cargaisons, accessoires, peintures }, libellesDuJeu }` |
| `contenus::reconnaitre(archive, features)` | genres apportés par une archive : véhicules, remorques, carte, cargaisons, accessoires, peintures |
| `locale::traductions_du_jeu(dossier_jeu, langue, cles)` | textes voulus de `locale/<langue>/localization.sui` (langue `fr_fr`, `en_us`… vérifiée) |
| `accessoires::vehicules(dossier_jeu)` | véhicules qui ont des accessoires : `truck/<id>`, `trailer_owned/<id>` (jeu, DLC, dossier `def/` posé à côté) |
| `accessoires::accessoires(dossier_jeu, vehicule, langue)` | accessoires d'un véhicule : `{ vehicule, accessoires: [{ id, emplacement, genre, nom, nomTraduit, propose, prix, niveau, origine, interieur, peint, couleurParDefaut: [r, g, b] (linéaire), icone, compatibleAvec, incompatibleAvec, source }], illisibles }` ; un fichier remplace celui d'une source plus ancienne (`def.scs` < DLC par nom < dossier posé) (pour le panneau des accessoires de l'Atelier) |
| `sii::lire_blocs(texte)` | blocs `type : nom { … }` d'un fichier de définition du jeu |

- `secret_key` des manifestes : jamais gardée ni renvoyée.
- Le jeu ne traduit pas le nom des DLC : `nom` est le nom officiel du manifeste. Les genres et les accessoires sont nommés avec les mots du jeu dans la langue demandée, sinon avec les textes anglais du jeu (`en_us`, décision de Charles du 11 décembre), sinon avec les noms de secours (`libellesDuJeu: false`, raison dans `illisibles`). Un dossier d'archive illisible est signalé dans `illisibles` (genre peut-être manquant).
- Fichiers lus en mémoire jusqu'à 64 Mo ; archive abîmée, version 1 ou autre format : erreur, jamais de plantage.
- Pas encore branché dans la coquille (lot 4.5, emplacement de la page à décider avec Charles).

## Tests

```
cd diamond && cargo test -p tch-catalogue                                             # archives fabriquées
TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue -- --ignored --nocapture        # + vrai jeu
```

## Origine de la description du format

Le format HashFS v2 (en-tête, tables, types 128 / 129, blocs de 16 octets) a été relevé sur les archives du jeu elles-mêmes (`D:\ETS2 - copie`, décembre 2026) et sur sa description publique. Aucun code n'a été repris de `tch-map/lecteur/` (GPL-3) ; ce programme a seulement servi de référence extérieure pour quelques valeurs d'empreinte (tests `empreintes_de_reference`).
