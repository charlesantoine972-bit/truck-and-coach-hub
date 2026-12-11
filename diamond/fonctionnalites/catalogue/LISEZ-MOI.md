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
| `accessoires::accessoires(dossier_jeu, vehicule, langue)` | accessoires d'un véhicule : `{ vehicule, accessoires: [{ id, emplacement, genre, nom, nomTraduit, propose, prix, niveau, origine, interieur, peint, couleurParDefaut: [r, g, b] (linéaire), icone, compatibleAvec, incompatibleAvec, source }], illisibles, nomsEmplacements: { b_grill: "Protège-calandre", … } }` ; un fichier remplace celui d'une source plus ancienne (`def.scs` < DLC par nom < dossier posé) (pour le panneau des accessoires de l'Atelier) |
| `livrees::livrees(dossier_jeu, vehicule, langue)` | livrées d'un véhicule (`def/vehicle/<véhicule>/paint_job`, réglages `@include` dépliés) : `{ vehicule, livrees: [{ id, nom, nomTraduit, prix, niveau, origine, icone, modes: [texture | airbrush | colormask | flipflake | base_override], couleurs: [{ role: base | masque_r | masque_g | masque_b | paillettes | reflet, valeur: [r, g, b] (linéaire), verrouillee: true | false | null }], variantes, masque, uvAlternatives, dUsine, compatibleAvec, masquesAccessoires: [{ masque, accessoires }], remplacableParMod: { definition, textures }, source }], illisibles }` ; même priorité que les accessoires (pour l'Atelier livrée) |
| `vehicules::vehicules_nommes(dossier_jeu, langue)` | modèles du jeu qui ont des accessoires, nommés comme dans le garage du jeu : `{ vehicules: [{ id, groupe, nom, nomTraduit }], illisibles }` (`info[]` de `data.sii`, textes `locale/<langue>/` puis `locale/common.sui`) |
| `cache::empreinte_du_jeu(dossier_jeu)` / `cache::Cache::obtenir(cle, empreinte, calcul)` | empreinte du jeu installé (archives, manifestes, dossier `def/` posé) ; résultat gardé en mémoire (32 au plus) et en JSON dans le dossier donné, relu si l'empreinte change ; un résultat avec des illisibles n'est pas écrit sur le disque |
| `hashfs::Archive::lire_texture(chemin)` | texture `.tobj` (types 1, 130, 132 des métadonnées) : largeur, hauteur, format DXGI, mips, alignement des lignes, surface de la plus grande mip ; compression zlib ou GDeflate |
| `gdeflate::decompresser(flux, taille)` | flux GDeflate (tuiles de 64 Kio, 32 sous-flux, deflate64) |
| `images::ImagesDuJeu::ouvrir(dossier_jeu)` / `png(chemin)` | images de l'interface du jeu (emplacements A, B, C) : `material/ui/<dossier permis>/…/nom` (`images::chemin_valide`), matériau `.mat` puis texture ; formats BGRA, BGRX, RGBA, R8, BC1, BC2, BC3 ; champ de distance (`ui.sdf.rfx`) rendu en masque R / V / B ; seules les entrées des dossiers permis restent en mémoire |
| `images::CacheImages::png(jeu, dossier_jeu, chemin)` | même chose par le cache : `<dossier>/<jeu>/<empreinte du jeu>/*.png` (`.absente` pour une image que le jeu n'a pas ; une image illisible n'est pas notée) ; archives ouvertes seulement si l'image n'y est pas |
| `sii::lire_blocs(texte)` | blocs `type : nom { … }` d'un fichier de définition du jeu |

- `secret_key` des manifestes : jamais gardée ni renvoyée.
- Le jeu ne traduit pas le nom des DLC : `nom` est le nom officiel du manifeste. Les genres et les accessoires sont nommés avec les mots du jeu dans la langue demandée, sinon avec les textes anglais du jeu (`en_us`, décision de Charles du 11 décembre), sinon avec les noms de secours (`libellesDuJeu: false`, raison dans `illisibles`). Un dossier d'archive illisible est signalé dans `illisibles` (genre peut-être manquant).
- Fichiers lus en mémoire jusqu'à 64 Mo ; archive abîmée, version 1 ou autre format : erreur, jamais de plantage.
- Livrées : les modes sont **déduits** des réglages (`airbrush`, `mask_*_color`, `flipflake`, `base_texture_override` ; « texture » = masque seul) ; sur ETS2 (22 400 livrées lues), `base_texture_override` n'apparaît jamais (nom de clé à vérifier sur ATS ou dans la documentation SCS) et « texture » seul non plus sur les véhicules essayés ; masques d'accessoires lus dans `paint_job/accessory/<nom court de la livrée>.sii` ; liste vide = couleur unie. `verrouillee: null` = verrou non écrit (le jeu la verrouille alors d'après ses fichiers : à vérifier en jeu). Le jeu ne traduit pas les noms des livrées (`locale/fr_fr/paintjobs.sui` les donne en anglais). Un mod remplace une livrée en posant un fichier au chemin de `definition`, ou ses textures aux chemins de `textures`.
- Branché dans la coquille par `catalogue.*` (lot 4.5a, `CONTRAT-NOYAU.md`) ; page dans l'espace « Catalogue du jeu » (lot 4.5b).

## Tests

```
cd diamond && cargo test -p tch-catalogue                                             # archives fabriquées
TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue -- --ignored --nocapture        # + vrai jeu
```

## Images du jeu (11 décembre 2026)

Sur ETS2 1.62 (`D:\ETS2 - copie`) : 11 529 images dans les dossiers permis, 11 522 lues (56 masques), 2 absentes (texture du matériau introuvable dans les archives), 5 refusées (fonds de 2048 × 512 de `truck_service`, plus grands que 1024 pixels). Formats non lus : BC4 à BC7 et les autres (aucun rencontré dans ces dossiers), textures cube.

Décodeur GDeflate écrit pour Diamond d'après la description publique du format (`GDeflate/README.md` et `TileStream.h` de Microsoft DirectStorage, Apache-2.0) et l'ordre de lecture des bits du décodeur de référence (libdeflate de NVIDIA, MIT / Apache-2.0) ; aucun code recopié, aucun code GPL consulté (`tch-livree/gdeflate.js` n'a pas servi). Encodeur PNG et BC1 / BC2 / BC3 écrits ici (formats publics).

```
TCH_JEU="D:\ETS2 - copie" TCH_IMAGES_SORTIE=<dossier> cargo test -p tch-catalogue vraies_images -- --ignored --nocapture
```

## Origine de la description du format

Le format HashFS v2 (en-tête, tables, types 128 / 129, blocs de 16 octets) a été relevé sur les archives du jeu elles-mêmes (`D:\ETS2 - copie`, décembre 2026) et sur sa description publique. Aucun code n'a été repris de `tch-map/lecteur/` (GPL-3) ; ce programme a seulement servi de référence extérieure pour quelques valeurs d'empreinte (tests `empreintes_de_reference`).
