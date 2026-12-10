# TCH Livrée

**TCH Livrée** fabrique les templates de livrée (gabarits de paint job) d'ETS2 / ATS à partir de **l'installation du joueur**. C'est un **logiciel libre sous licence GNU GPL v3 ou ultérieure** (voir `LICENSE`), comme TCH Map dont il réutilise le lecteur d'archives (`../tch-map/lecteur/`).

Truck & Coach Hub n'est pas libre : les deux sont des **programmes séparés**. Hub ne contient aucun code de TCH Livrée.

## Utilisation

```
node tch-livree/gabarits.js "<dossier du jeu>" "<dossier de sortie>" [--vehicule volvo.fh_2024] [--taille 4096] [--langue fr_fr]
```

Lecture seule des archives `.scs` du jeu ; il écrit seulement des PNG (et, avec `--3d`, leur modèle `.tch3d` à côté) dans le dossier de sortie, rangés ainsi :

- `Camions/`, `Cars/`, `Remorques/` → un dossier par véhicule (nom traduit dans la langue du jeu) ;
- un PNG par **cabine** (ou **caisse** / **châssis** de remorque), nommé `<nom> (<modèle>).png` :
  - en **noir** : les pièces peintes de la cabine ;
  - en **bleu** : les accessoires qui partagent sa texture de peinture (pare-chocs, déflecteurs, grilles…), tous les modèles prévus pour cette cabine superposés ;
  - une variante autre que celle par défaut est ajoutée au nom (ex. `chassis, hook_var`) ;
- `Accessoires/` : un PNG par accessoire qui a **sa propre texture** de peinture (jupes, pare-soleil, rétroviseurs…).

Avec `--json`, une ligne JSON par message sur la sortie standard (`debut`, `vehicule`, `template`, `erreur`, `fin` ; détail en tête de `gabarits.js`) ; `--3d` écrit aussi, à côté de chaque PNG, le modèle 3D du template (`.tch3d`, annoncé par `modele3d` ; format en tête de `enregistrer3d`) pour la vue 3D de l'appli. Pour le véhicule entier, `--3d` écrit aussi, une fois par véhicule, `3d/vehicule.tch3d` (catalogue : châssis, cabines ou caisses, intérieurs, accessoires et roues des configurations de série des concessionnaires du jeu, `def/vehicle/*_dealer`) et `3d/m<n>.tch3d` (chaque pièce dans son propre repère, avec ses points d'attache) ; l'appli assemble la configuration choisie (`ensemble.js`, et `app/fonctionnalites/livree/config3d.js`). Les pièces non peintes portent leur vraie texture du jeu (« texture_base » de leur matériau, réduite à 512 px, écrite une fois par véhicule : 3d/t<n>.tch3d, envoyée telle quelle à la carte graphique en BC1, BC3 ou BC7) et la teinte de leur matériau ; une couleur simple sert quand la texture manque. Les textures des archives HashFS v2 sont lues par textures.js et décompressées par gdeflate.js (GDeflate de Microsoft DirectStorage, écrit d'après le décodeur de référence NVIDIA/libdeflate, licences MIT et Apache-2.0, sans en reprendre le code); chaque `template` annonce aussi les unités du jeu de sa pièce (`fiches` pour une cabine, caisse ou châssis, `acc` pour un accessoire à texture propre), dont l'appli se sert pour écrire le mod de la livrée ; `--liste` donne seulement la liste des véhicules (`node tch-livree/gabarits.js "<dossier du jeu>" --liste --json`). C'est ainsi que Truck & Coach Hub Diamond le lance (page « Atelier livrée ») : comme programme séparé, avec un dossier de sortie imposé et un délai maximal.

Fond transparent, PNG aux proportions de la texture du jeu (lues dans le nom du masque de livrée : carré pour une cabine de FH6, 2:1 pour un car, 8:1 pour un pare-soleil ; carré si inconnu), plus grand côté à 4096 px par défaut (de 256 à 8192 avec `--taille`) : à ouvrir comme calque dans un logiciel de dessin, la livrée se peint dessous.

Le FH6 complet prend moins d'une minute ; tout ETS2 avec ses DLC quelques minutes.

## Comment c'est fait

- Les véhicules, cabines, accessoires et livrées sont lus dans `def/vehicle/{truck,bus,trailer_owned}/`.
- Une pièce est retenue si son matériau est de la famille `truckpaint` dans au moins une finition (look), et si elle est visible dans la variante utilisée (EU / UK).
- Le jeu d'UV de la peinture est donné par le masque de la pièce (emplacement 1).
- Un accessoire a sa propre texture s'il apparaît dans une liste `acc_list` d'une livrée du véhicule ; sinon il partage celle de la cabine.

Codes de sortie : `0` au moins un template écrit sans erreur, `1` rien écrit, véhicule inconnu ou véhicule en erreur (les autres continuent), `2` arguments invalides.

Sécurité : les noms de fichiers tirés du jeu ou d'un mod sont assainis et aucune écriture n'est faite hors du dossier de sortie ; les fichiers malformés (comptes, indices, UV aberrants, `@include` en boucle) sont ignorés au lieu de bloquer le programme.

Formats `.pmd` (0x04) et `.pmg` (0x15) écrits d'après la documentation des formats de ConverterPIX (LGPL-3) et de SCS Blender Tools (GPL-2), **sans en reprendre le code**. Une autre version de format est refusée avec un message clair.

## Règles

- Rien n'est redistribué : les templates sont produits chez le joueur, à partir de son propre jeu.
- Les packs de templates communautaires (sans licence) ne sont jamais intégrés ; ils ont seulement servi de comparaison locale.

## Vérification

- `node --test tch-livree/essais.test.js` : essais sur des fichiers fabriqués.
- ETS2 1.62, Volvo FH6, comparé au pack communautaire 1.59 : 100 % des traits de cabine retrouvés sur 6 cabines sur 8. Sur les deux Globetrotter XXL, les déflecteurs latéraux ont désormais leur propre texture (rangés dans `Accessoires`).

## Crédits

- Données du jeu : © SCS Software.
- Documentation des formats : ConverterPIX (mwl4), SCS Blender Tools (SCS Software).
