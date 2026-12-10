# Atelier livrée : audit de VectorCraft et PhotoCraft (base solide)

**Statut : PROPOSITION.** Rien de ce document n'est décidé. Seules les citations de Charles sont ses paroles.

Demande de Charles (10 décembre 2026, DEMANDÉ au tableau de bord) :

> « Est-ce que de cette session, tu peux mettre une sous-tâche en création, c'est amélioration de l'atelier, et qu'elle
> audite du coup les Photocraft et Vectorcraft, surtout Vectorcraft pour le moteur vectoriel, les outils, tu vois,
> vraiment qu'on prépare une base solide. »

Précision de Charles (10 décembre, transmise par la session principale) :

> « Qu'elle analyse bien les moteurs de décodage, JPEG, donc les pixels, le moteur vectoriel, très important pour le SVG,
> et tout ça. »

**Organisation de ce rapport** (pour suivre cette précision) : la **partie A** traite des **moteurs**, la couche sous l'interface (décodage des images, moteur vectoriel et SVG, rendu) : c'est la brique technique de l'Atelier. La **partie B** traite des **outils et de l'interface**, appli par appli (sections 2 et 3). Dans les sections 2 et 3, les tableaux « Architecture » et « Moteur vectoriel » relèvent aussi de la partie A ; « Outils », « Peinture et calques », « Imports et export » et « Autour » relèvent de la partie B.

Le mini-site qui présente le même contenu, filtrable : `diamond/propositions/atelier-site/index.html` (double-clic).

## 0. Méthode et limites

- **Lecture du code seulement.** Rien n'a été compilé ni lancé. Les mesures de performances citées sont **celles des auteurs** (leurs documents), pas les nôtres.
- Les tickets GitHub n'ont pas pu être lus directement (pas de connexion GitHub dans cette session). Les bugs connus viennent des documents des auteurs (`docs/gaps.md`, `docs/scorecard.md`, tableaux de parité), qui citent leurs numéros de tickets.
- Dépôts lus (clones du 9 décembre 2026, plus récents que ceux de l'inventaire) :

| Dépôt | Commit lu | craft-libs figé | Remarque |
|---|---|---|---|
| `storytold/vectorcraft` | `f12c652` (9 déc.) | `91e4160` | l'inventaire citait `3279b9d` |
| `storytold/photocraft` | `5353054` (9 déc.) | `16bddc3` | l'inventaire citait `e4ffb9b` |
| `storytold/texturecraft` | `e29ea4d` (0.7.3) | `31eba2a` | inchangé |
| `storytold/craft-libs` | `1ec2fbf` (9 déc.) | — | la sortie L0 de la Diamond est figée sur `dc2aee1` |

- **Taille réelle** (compte des fichiers `.rs`, tests compris) : VectorCraft environ **1,8 million de lignes** et environ **31 900 tests** ; PhotoCraft environ **1,1 million de lignes** et environ **21 400 tests**. Le chiffre de l'inventaire (« environ 190 000 lignes ») venait d'une copie partielle : il est à corriger.
- Effort estimé en **jours de travail** pour nous (adapter, brancher, vérifier). Quand le défaut est dans le moteur lui-même, on cite l'estimation des auteurs en heures.

Légende des états :

- **Solide** : présent, testé par les auteurs, utilisable tel quel pour une livrée.
- **Fragile** : présent, mais avec des défauts connus, non mesuré sur nos cas, ou à adapter.
- **Manquant** : absent du code.

## 1. En bref

**VectorCraft est une base solide pour l'espace Dessin.** Moteur propre et très testé, conçu pour ne jamais planter, avec tout ce qu'il faut pour un logo ou une bande de livrée : plume, booléens, décalage de tracé, texte, symétrie, calque modèle exclu de l'export, export PNG à la taille voulue. Ses faiblesses sont **autour** du moteur : démarrage sur certains PC Windows 11, fichiers `.ai` réels, machines faibles, accessibilité du canevas, polices téléchargées par Internet, pas de DDS.

**PhotoCraft a la largeur fonctionnelle, mais pas encore la fluidité.** Tous les outils de niveau 1 existent (calques, masques, sélections, symétrie de peinture, motifs, guides, DDS), mais les auteurs mesurent eux-mêmes **22 scénarios sur 25 au-dessus de leur budget de réactivité** et **579 tickets ouverts**. À 4096 × 4096 avec 20 à 30 calques, c'est le premier risque.

**Ce qui manque aux deux pour une livrée ETS2** : la connaissance des coutures UV (débord), le calque template « toujours au-dessus, verrouillé, mode Produit », le bouton « Terminer » et le format PNG imposé. La proposition est de faire ces points **une seule fois, côté Diamond ou dans une brique commune**, plutôt que trois fois.

## A. Moteurs (brique technique sous l'interface)

### A.1 Décodage des images (briques communes craft-libs)

Code lu : `craft-libs` à `1ec2fbf`. **Attention** : chaque appli fige craft-libs à une version plus ancienne (VectorCraft `91e4160`, PhotoCraft `16bddc3`) ; le comportement réel est celui de ces versions, à revérifier au lot S2.

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Organisation | Solide | Une brique unique `craft-image-codecs` (≈ 48 000 lignes, 974 tests) pour tous les formats plats : « tout format écrit se relit », profondeur (8/16 bits entiers, 16/32 bits flottants), profils ICC et métadonnées gardés ; elle annonce à l'interface ce qu'un export va perdre (`fidelity_warnings`). Aucun accès direct au disque. | Rien : c'est la bonne base pour la brique technique. | 0 |
| JPEG | Solide | Décodage par `zune-jpeg` (gris, YCbCr, **CMJN**, YCCK) ; fichiers progressifs ; codage arithmétique et 12 bits par une brique maison (`craft-jpeg`) ; marqueurs (EXIF, XMP, ICC en plusieurs segments, Photoshop, Adobe) lus par un lecteur maison, indépendant du décodeur. **Orientation EXIF appliquée** au chargement, réécrite à 1 à l'enregistrement (`orientation.rs`) ; résolution choisie comme Photoshop. | Un logo JPEG en CMJN doit arriver en sRGB : vérifier la conversion par le profil (`craft-cms`). | 0,5 j |
| PNG | Solide | Brique `png` directe : 8 et 16 bits, entrelacement Adam7, palette développée, transparence `tRNS` ; les blocs `gAMA` / `cHRM` sont lus par la sonde (`png_probe.rs`). | Vérifier qu'un PNG à palette ou 16 bits est **ramené en RGBA 8 bits** avant la sortie vers le jeu (`decoder_png` de la Diamond refuse les palettes). | 0,5 j |
| WebP, TIFF, GIF, BMP, TGA | Solide | `image-webp`, `tiff` (+ `craft-tiff`), `image` ; TIFF géants lus par bandes (PhotoCraft). | Rien. | 0 |
| PSD | Fragile | Brique `craft-psd` (≈ 37 000 lignes, 734 tests). Fidélité mesurée par les auteurs de PhotoCraft : 74 à 87 % selon les jeux de fichiers ; export pas toujours accepté par Photoshop. | Voir § 3.3. | — |
| DDS | Fragile | `craft-dds` (≈ 4 100 lignes, 50 tests) : lit BC1 à BC5 (les blocs BC6H et BC7 savent se décoder, `bptc.rs`, mais la lecture d'un fichier ne s'en sert pas encore), écrit BC1 à BC5 avec mipmaps. | Voir § 4. | — |
| Justesse des pixels | Fragile | Composition en alpha **prémultiplié** dans PhotoCraft (`compose`) ; export en alpha **non prémultiplié** (PNG). Couleur par le moteur ICC maison (`craft-cms`). Rien d'anormal relevé, mais **non mesuré** sur nos cas : bords semi-transparents d'un logo, arrondis après plusieurs allers-retours. | Test « aller-retour » : PNG RGBA avec bords doux → appli → PNG ; comparer pixel à pixel (écart ≤ 1/255). | 1 j |
| Fichiers abîmés ou piégés | Solide | Plafonds de décodage (`Limits` : 262 144 px de côté, 2^30 pixels, budget mémoire) appliqués à tous les décodeurs ; **tests à l'aveugle** (« fuzz ») sur JPEG, PNG, TIFF, WebP, GIF et « tout format » (`image-codecs/fuzz`, `jpeg/fuzz`). | Les plafonds par défaut sont larges (**8 Go** de mémoire autorisés pour une image) : un fichier piégé peut saturer un PC de 8 ou 16 Go. **Fixer nos plafonds** pour l'Atelier (par exemple 16 384 px de côté et 1 Go). | 0,5 j |
| Vitesse et mémoire | Fragile | Décodeurs parallèles quand c'est possible (DDS, JPEG via zune) ; pas de mesure des auteurs sur nos tailles. | Mesurer l'ouverture d'un PNG et d'un PSD 4096² (temps, mémoire). | 0,5 j |

### A.2 Moteur vectoriel et SVG (VectorCraft)

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Import SVG | Solide | Lecture par `usvg` (référence de l'écosystème Rust), arbre normalisé converti en objets, transformations « cuites » dans la géométrie (`crates/svg/src/lib.rs`). Gérés : dégradés (avec répétition / reflet), `<mask>` (masque d'opacité), `<clipPath>` imbriqués, `<pattern>`, `<symbol>` + `<use>`, CSS (feuilles, `style`, transformations CSS), texte gardé en texte, unités physiques. 633 tests (`crates/svg`). | **Limites connues** (documentées par les auteurs) : filtres autres que flou, ombre portée, lueur et contour progressif ignorés (avec avertissement) ; texte : lignes suivantes calées sur la première, positions absolues sur un tracé ignorées. Sans gravité pour un logo. | 0 |
| SVG piégé | Solide | Budget mesuré **avant** usvg (`import/budget.rs`) contre les fichiers qui se multiplient par `<use>` en chaîne ; images `data:` décodées avec une limite d'octets. | Rien. | 0 |
| Export SVG | Solide | Écrivain maison SVG 1.1 / Tiny 1.2 ; approximations documentées (contour intérieur ou extérieur → masque ; dégradés libres → image). | Sert à l'échange vers l'espace 3D ; vérifier l'aller-retour Dessin → 3D. | 0,5 j |
| Courbes et précision | Solide | Voir § 2.2 (kurbo, craft-geom, tolérances explicites, tests par propriétés). | — | — |
| Rendu et lissage vers le PNG du template | Solide | `vello_cpu` (lissage analytique), trois modes d'export : `none` (bords durs), `art` (lisse, par défaut), `type` (texte calé au pixel) ; suréchantillonnage pour que deux formes jointives ne laissent pas de liseré (#983, #1037). | « Terminer » doit imposer `art` ; vérifier qu'aucun liseré clair n'apparaît entre deux aplats jointifs sur un template 4096². | 0,5 j |

### A.3 Moteurs de PhotoCraft

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Composition des calques | Fragile | Compositeur CPU de référence (`compose`) et compositeur GPU (`gpu`, écart ≤ 1/255 avec le CPU). Justes, mais lents en interaction (§ 3.4) ; plantage GPU à 150 calques. | Mesurer ; repli CPU. | voir § 3.4 |
| Tuiles et mémoire | Solide | Voir § 3.1. | — | — |
| Pinceau (moteur) | Fragile | Voir § 3.2. | — | — |
| Fichiers de travail abîmés | Solide | Format natif `.pcraft` testé à l'aveugle (`crates/format/fuzz`), enregistrements atomiques. | Rien. | 0 |

## B. Outils et interface, appli par appli

Les sections 2 et 3 ci-dessous.

## 2. VectorCraft (espace Dessin) — prioritaire

### 2.1 Architecture et qualité du code

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Couches du code | Solide | 26 crates en couches contrôlées par `cargo xtask layers` : aucune crate sous l'interface ne dépend d'egui (`docs/architecture.md`). Le moteur tourne sans fenêtre (CLI, tests). | Rien. On peut retirer `mcp`, `js`, `plugins`, `scriptcheck` sans toucher au moteur. | inclus dans S2 |
| « Tout est commande » | Solide | Environ 710 commandes dans un registre unique (`crates/engine/src/cmd/`) ; menus, raccourcis et scripts passent par lui. | Masquer le niveau 3 = retirer des commandes des menus, sans toucher au moteur. Faciliter le bouton « Terminer » (une commande de plus). | 1 j |
| Jamais de plantage | Solide | `unwrap`, `expect`, `panic!` interdits par Clippy dans le code livré (`Cargo.toml`, `[workspace.lints]`) ; `engine::guard` rattrape une panique et remet le document en l'état ; récupération automatique. | Garder ces règles dans notre copie (ne pas les assouplir). | 0 |
| Annuler | Solide | Annulation illimitée par partage de structure (moteur `engine`). | Rien. | 0 |
| Tests | Solide | Environ 31 900 tests ; imports testés à l'aveugle (« fuzz », `crates/engine/tests/import_fuzz.rs`). | Ajouter **nos** tests : un template ETS2 réel, export 4096², PNG relu par `decoder_png`. | 2 j |
| Dette visible | Solide | 12 `TODO`/`FIXME` seulement dans tout le code (4 fichiers de `ui-egui`). | Rien. | 0 |
| Taille | Fragile | ~1,8 M lignes, ~710 commandes : très au-delà de ce qu'une livrée demande. Coût de compilation et de maintenance, synchronisation avec l'amont lourde. | Retirer le niveau 3 **des menus** d'abord, du code seulement quand c'est sans risque (règle déjà proposée au point 6 de l'inventaire). | voir S2 |
| Dépendances craft-libs | Fragile | Figée sur `91e4160`, différente de PhotoCraft (`16bddc3`), TextureCraft (`31eba2a`) et de la sortie L0 (`dc2aee1`). | Une seule version de `craft-dds` pour tout l'Atelier (voir § 4). | 1-2 j |

### 2.2 Moteur vectoriel

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Géométrie | Solide | Courbes sur `kurbo` et `craft-geom` (craft-libs) ; assertions géométriques et tests par propriétés (`craft-testkit`, fonction `geom`). | Rien. | 0 |
| Booléens (Pathfinder : unir, soustraire, intersection, diviser, Shape Builder) | Solide | `crates/pathops` (≈ 25 600 lignes tests compris, 488 tests) sur `linesweeper` (balayage robuste). Bugs de précision corrigés et testés (#937 : art de plus de 4 096 segments ; petits éclats sur hachures denses, 24 oct.). | Plafond volontaire de 4 194 304 paires de segments : au-delà, l'opération est refusée (pas de plantage). Vérifier sur un logo vectorisé très dense. | 0,5 j |
| Décalage de tracé (liserés) et vectorisation du contour | Solide | `pathops/src/offset.rs` : contour par `kurbo` puis union planaire ; plafond de 524 288 paires pour éviter les blocages (#4145). | Tester sur un lettrage réel avec des liserés de 3 à 20 px à 4096². | 0,5 j |
| Texte vectoriel | Solide | Mise en forme HarfRust, polices `skrifa`, bidi ; texte sur tracé, vectorisation du texte. Typographie avancée (CJK vertical) incomplète (G4), sans effet pour une livrée. | **Les polices peuvent venir d'Internet** (`craft-font-store` apporte un client HTTP) : à couper en S2 (règle « aucun accès réseau »), garder les polices installées et un jeu de polices libres embarqué. | 2 j |
| Rendu | Solide | `vello_cpu` sur plusieurs fils, hors du fil de l'interface ; cache par objet et par effet ; la carte graphique ne fait que composer. | Rien pour l'export. | 0 |
| Précision | Solide | Tolérances explicites (1e-9 pt pour l'alignement, 0,01 pt pour le maillage planaire), régressions testées. | Unités : le document est en points ; un template de 4096 px doit être un plan de travail de 4096 × 4096 **px** (72 ppi) pour que 1 px = 1 pt. À imposer à l'ouverture d'une session. | inclus dans V1 |
| Performances sur gros documents | Fragile | Selon les auteurs (G15) : budgets tenus à 25 000 tracés sur leur machine, **manqués à 20 000 tracés sur un Linux à 4 cœurs** (#1172) ; pas encore d'index spatial pour le zoom ni de rendu des seules zones modifiées. | Une livrée dépasse rarement quelques milliers de tracés, sauf un logo vectorisé. **Mesurer** sur un PC modeste avec un template ETS2 et un logo vectorisé (inconnue 10). | 1 j de mesure |

### 2.3 Outils

| Outil | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Plume, courbure, ciseaux, ajout / suppression de points | Solide | `crates/tools/src/pen`, `quickpen`, `curvature_circle` ; suppression d'un point intérieur sans recoller (#3380). | Fidélité des modificateurs et curseurs incomplète (G1, 60-90 h selon les auteurs) : un habitué d'Illustrator le sentira. On ne vise pas la copie d'Illustrator. | 0 |
| Formes (rectangle, ellipse, polygone, étoile, ligne, arc) | Solide | `shape`, `three_point_arc`, `pie`. | Rien. | 0 |
| Sélection et sélection directe | Solide | `select`, `direct` ; segment choisi sans ses points (#1278). | Rien. | 0 |
| Aligner et répartir | Solide | Y compris sur des points choisis (#1641). | Rien. | 0 |
| Symétrie | Solide | Refléter, « Répétition miroir » en direct avec son axe sur le canevas (`tools/src/mirror.rs`, `RepeatSpec`). | Proposer un axe **calé au milieu du template** à l'ouverture (côtés gauche et droit de la cabine), si les deux côtés sont symétriques sur le template. | 1 j |
| Contours (épaisseur, extrémités, tirets, profils) | Solide | Contours et profils d'épaisseur (`pathops/thickness.rs`). | Rien. | 0 |
| Guides, grille, magnétisme | Solide | Repères intelligents, magnétisme au point, au pixel, à la grille ; barre d'état avec raccourcis (#8687). | Rien. | 0 |
| Image Trace (logo PNG → tracés) | Fragile | Crate `trace` (25 600 lignes, 414 tests), corrections récentes de bords lissés ; qualité suivie dans `docs/image-trace-quality.md`. | À tester sur 10 logos de VTC réels (inconnue 6). | 1 j |
| Calque modèle (template) | Fragile | Les calques modèles existent, sont estompés (« Dim Images ») et **jamais exportés en image** (`render/src/encode.rs`, `skip_templates`). | Il manque : un calque template **créé, verrouillé et gardé au-dessus** à l'ouverture, en mode Produit, avec opacité réglable (niveau 1 commun). | 2 j |

### 2.4 Imports et export

| Format | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| SVG | Solide | Le format le plus solide selon les auteurs (tests dans `crates/svg/tests`). | Rien. | 0 |
| PDF | Solide | Lecteur partagé `craft-pdf`, avec limites de décodage ; calques, masques, texte éditable. | Rien. | 0 |
| AI (Illustrator) | Fragile | Lu, mais **pas de corpus de vrais fichiers** ; structure des calques infidèle (#951 : 109 calques au lieu de 14), lenteur sur gros fichiers (#758) (G9). | Tester sur les logos `.ai` que des VTC fourniront ; sinon conseiller le PDF ou le SVG. | 1 j de test |
| PNG / JPEG (placer une image) | Solide | Ouvert et placé, PNG `.png` et `.pns`. | Rien. | 0 |
| Export PNG à la taille du template | Fragile | Options `WIDTH`, `HEIGHT`, `BACKGROUND`, `ANTI_ALIAS`, `EMBED_ICC` (`engine/src/cmd/fileio/formats.rs`). La taille exacte est possible. | Le bouton « Terminer » doit **imposer** : taille du template, RGBA 8 bits, sRGB **sans profil** (`EMBED_ICC` coupé), fond transparent, template exclu. | 1 j (dans S3-V) |
| DDS | Manquant | Aucune trace dans le code. | Voir § 4. | 2-3 j |

### 2.5 Autour du moteur (risques pour nos joueurs)

| Point | État | Constat (auteurs) | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Démarrage sur Windows 11 | Fragile | G10 : l'appli **ne démarre pas ou reste en arrière-plan sur certains Windows 11** (#858, #620, #818 ; #964 corrigé). | C'est notre plateforme principale. Tester sur deux ou trois PC Windows différents dès S2-V ; consigner la carte graphique et le pilote. | 1-2 j |
| Machines faibles (carte graphique) | Fragile | wgpu (DX12 / Vulkan / GL) pour la composition seulement. | Mesurer (inconnue 10). | voir 2.2 |
| Accessibilité | Fragile | G19 : AccessKit actif, mais **canevas et panneaux personnalisés non décrits**, rien testé avec Narrateur ; pas d'usage du canevas au clavier seul. | Position et taille au clavier (déjà proposé par `ux-researcher`) ; audit Narrateur au premier build. | 3-5 j |
| Réglages sans effet | Fragile | G12 : deux réglages enregistrés sans effet. | Masquer ce qui ne marche pas. | 0,5 j |

## 3. PhotoCraft (espace Peinture)

### 3.1 Architecture

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Moteur séparé de l'interface | Solide | 24 crates et 4 applis, couches contrôlées ; ~700 commandes ; moteur sans fenêtre (`docs/architecture.md`). | Rien. | 0 |
| Pixels en tuiles 256² partagées | Solide | Instantanés pour l'annulation à coût O(calques), copie à l'écriture. | Rien. | 0 |
| Mémoire | Solide | Tuiles froides envoyées sur disque, plafond à 70 % de la RAM par défaut (`docs/scratch-disks.md`). | **Le dossier de débordement doit aller sous les données de la Diamond** (règle 7 de l'inventaire). | 0,5 j |
| Jamais de plantage | Fragile | Règles anti-panique sur les 27 crates comptées par le `scorecard`, **mais** un document de 150 calques fait planter le compositeur GPU sur un déplacement au clavier (P12, erreur wgpu). | Vérifier à 30 calques ; prévoir le repli sur le compositeur CPU. | 1 j |
| Tests et dette | Solide | ~21 400 tests ; 1 seul `TODO`/`FIXME`. | Ajouter nos tests (template réel, export). | 2 j |
| Traductions | Fragile | Le français est dans un autre dépôt (`craft-i18n`) ; sans lui, compilation en anglais avec un simple avertissement. | Embarquer et faire échouer la compilation s'il manque (déjà proposé, S2). | inclus S2 |

### 3.2 Peinture et calques

| Point | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| Moteur de pinceau | Fragile | Pinceau, crayon, gomme, pinceau mélangeur, pression par dynamique (#3294), forme importée (#3279). **Mais** (G4, 100-180 h selon les auteurs) : retard avec les gros pinceaux (#2619, #1994) et sous le curseur (#2566), pression saccadée sur Windows (#2046), marches d'escalier sur l'épaisseur (#1776), lissage (#2138). | C'est **le** cœur de l'espace Peinture. Mesurer à 4096² avec un pinceau de 300 px ; si le retard est là, c'est le premier chantier à remonter aux auteurs ou à corriger nous-mêmes. | 1 j de mesure ; correction : plusieurs semaines |
| Calques, groupes, opacité, modes de fusion | Solide | Complet. | Rien. | 0 |
| Masques de calque | Solide | Présents, y compris masques de filtres. | Rien. | 0 |
| Sélections (rectangle, ellipse, lasso, baguette, sélection rapide) | Solide | Outils présents (`state/tool.rs`) ; dilatation, contraction et contour accélérés (26-27 oct.). | Rien. | 0 |
| Symétrie de peinture | Solide | Verticale, horizontale, double, diagonale, depuis un tracé (`docs/brush-parity.md`). | Axe calé au milieu du template par défaut. | 0,5 j |
| Motifs (remplissage, tampon de motif) | Solide | Pot de peinture avec motif, tampon de motif, définition de motif. | Rien. | 0 |
| Règles, guides, grille, magnétisme | Solide | Présents (`docs/guide-edit-interactions.md`). | Rien. | 0 |
| Texte | Fragile | Présent ; profondeur typographique incomplète (G8). | Suffisant pour une livrée ; pour un lettrage soigné, renvoyer vers Dessin. | 0 |
| Transformation libre | Fragile | Présente ; poignées et modificateurs en retrait (G5, 60-110 h). | Rien d'urgent. | 0 |
| Template au-dessus | Manquant | Pas de calque « modèle » au sens de VectorCraft. | Calque template verrouillé, au-dessus, mode Produit, **jamais exporté**. | 2 j |

### 3.3 Fichiers

| Format | État | Constat | À améliorer pour nous | Effort |
|---|---|---|---|---|
| PNG, JPEG, TIFF | Solide | Lus et écrits ; TIFF géant lu par bandes (#8456). | Rien. | 0 |
| PSD (import, niveau 1) | Fragile | Fidélité mesurée par les auteurs : 190/258 fichiers Photoshop (74 %), 148/170 (87 %), 249/309 (81 %). | Suffisant pour reprendre un travail ; tester sur 5 PSD de templates de livrées réels. | 1 j |
| PSD (export, niveau 2) | Fragile | **Pas toujours accepté par Photoshop** (#1281, #2469) ; aucun test d'ouverture dans un autre logiciel. | Rester au niveau 2 (inconnue 5). | 0 |
| DDS | Fragile | Lit le premier niveau (BC1 à BC3, non compressé) ; écrit BC1 à BC3 avec mipmaps en option (fenêtre « Options DDS ») ; **BC4 à BC7 refusés** (`docs/file-format-parity.md`). | Si des textures du jeu sont en BC7, PhotoCraft ne les ouvrira pas. Le décodage d'un bloc BC7 existe déjà dans `craft-dds` récent (`bptc.rs`, exposé par `pixels.rs`), mais il n'est pas branché sur la lecture d'un fichier (qui s'arrête à BC5) : à brancher. Voir § 4. | 1-2 j |

### 3.4 Performances à 4096² avec 20 à 30 calques

**Fragile.** Ce sont les chiffres des auteurs (`docs/scorecard.md`, base du 5 octobre, machine chargée) sur des images de 12 Mpx ; un template 4096² fait 16,8 Mpx :

| Scénario | Visé (p95) | Mesuré médiane | Mesuré p95 |
|---|---|---|---|
| Changer l'opacité d'un calque | 20 ms | 276 ms | 443 ms |
| Masquer / afficher un calque | 10 ms | 178 ms | 425 ms |
| Annuler un déplacement | 25 ms | 256 ms | 530 ms |
| Dupliquer un calque de 12 Mpx | 100 ms | 508 ms | 699 ms |
| Coller un calque de 12 Mpx | 100 ms | 1 232 ms | 3 136 ms |

(p95 : 95 % des essais sont plus rapides que cette valeur.)

Au total, 22 scénarios sur 25 au-dessus du budget (G2, 200-350 h selon les auteurs). En mémoire : un calque 4096² plein pèse 64 Mo, 30 calques environ 2 Go, d'où le débordement sur disque.

**À améliorer (PROPOSITION)** : mesurer nous-mêmes au premier build (inconnue 14), sur le PC de Charles et un PC modeste ; si c'est confirmé, limiter le nombre de calques conseillé, garder le compositeur GPU, et remonter les cas aux auteurs. Effort : 1 à 2 jours de mesure.

### 3.5 Autour de l'appli

| Point | État | Constat | Effort |
|---|---|---|---|
| Tickets ouverts | Fragile | 579 au 10 octobre (≈ 150 interface, 94 fichiers, 87 calques, 54 peinture, 54 sélection, 24 Windows) (G3). | — |
| Stylet | Fragile | Pression saccadée sur Windows (#2046), rotation du stylet ignorée (#1301) (G12). | à tester avec une tablette |
| Mise à jour automatique | À retirer | `craft-update` présent (déjà prévu en S2). | inclus S2 |

## 4. DDS dans les trois applis (DEMANDÉ, interprétation à confirmer)

Charles, sur le DDS : « Ouais, il faudrait qu'il le fasse. Impérativement. » La session principale comprend : lecture et écriture du DDS dans les trois applis. **À confirmer par Charles.**

Constats :

- PhotoCraft le fait déjà (BC1 à BC3), par son propre code d'images.
- `craft-dds` (craft-libs) écrit BC1 à BC5 avec mipmaps, en parallèle ; il lit BC1 à BC5 ; BC6H et BC7 ne sont pas écrits. La sortie L0 de la Diamond l'utilise déjà (figée sur `dc2aee1`).
- VectorCraft et TextureCraft : rien.

PROPOSITION :

1. **Une seule version de `craft-dds` pour tout l'Atelier**, la même que la sortie L0 (sinon trois encodeurs BC3 donnent trois résultats légèrement différents).
2. VectorCraft : **export** DDS (BC3 + mipmaps, comme le mod) dans la fenêtre d'export, **import** comme image placée. 2 à 3 jours.
3. TextureCraft : ouvrir un DDS comme texture de couleur sur le modèle, exporter en DDS. 2 à 3 jours.
4. PhotoCraft : brancher la lecture BC7 si les textures du jeu en contiennent (**inconnue à vérifier sur les fichiers du jeu** : aucun DDS du jeu n'était disponible dans cette session). 1 à 2 jours.
5. Le mod `.scs` continue de passer par la sortie L0 : le DDS des applis sert à l'échange (Paint.NET, reprise d'une livrée), pas à fabriquer le mod.

## 5. Ce qui manque aux deux pour une livrée ETS2

| Besoin (niveau 1 commun) | VectorCraft | PhotoCraft | PROPOSITION | Effort |
|---|---|---|---|---|
| Débord aux coutures UV | Manquant | Manquant | TextureCraft sait déjà étendre la couleur au-delà des îlots UV (« UV padding », dilatation, `docs/features.md`). Pour Dessin et Peinture, faire **le débord une seule fois, dans la sortie L0 de la Diamond** (`scs.rs`), avant le DDS, avec le masque des îlots fourni par `tch-livree`. Les trois applis en profitent. | 3-4 j |
| Template au-dessus, verrouillé, mode Produit, jamais exporté | Fragile (calque modèle existe) | Manquant | Ouvrir chaque session avec ce calque déjà en place. | 2 j par appli |
| Bouton « Terminer » et PNG imposé (RGBA 8 bits, sRGB sans profil, taille du template) | Manquant | Manquant | Même bouton, même dossier, même message dans les deux (déjà proposé par `ux-researcher`). | 1-2 j par appli |
| Couleur en hexadécimal / RVB | Solide | Solide | Rien. | 0 |
| Symétrie | Solide | Solide | Axe au milieu du template par défaut. | 0,5-1 j |
| Aucun accès réseau | Fragile (polices) | Fragile (mise à jour) | Retrait en S2. | inclus |

## 6. Les améliorations les plus importantes (classées)

1. **Mesurer avant de construire** (PhotoCraft) : 4096², 20-30 calques, pinceau de 300 px, sur deux PC Windows. C'est le plus gros risque de l'Atelier. 2 j.
2. **Démarrage de VectorCraft sur Windows 11** : vérifier sur plusieurs PC dès le premier build (G10). 1-2 j.
3. **Débord aux coutures dans la sortie L0**, une fois pour les trois applis. 3-4 j.
4. **Template au-dessus, verrouillé, jamais exporté** dans Dessin et Peinture. 4 j.
5. **« Terminer » et PNG imposé** (RGBA 8 bits, sRGB sans profil, taille exacte) dans les deux. 2-4 j.
6. **Une seule version de `craft-dds`** et DDS dans les trois applis (si Charles confirme). 5-8 j.
7. **Couper les polices téléchargées** de VectorCraft et embarquer un jeu de polices libres. 2 j.
8. **Moteur de pinceau de PhotoCraft** : si la mesure du point 1 confirme le retard, c'est le premier chantier de correction (plusieurs semaines, ou remonté aux auteurs).
9. **Nos propres tests** : un template ETS2 réel ouvert, peint, exporté, relu par `decoder_png`, dans chaque appli. 2 j par appli.
10. **Accessibilité du canevas** (position et taille au clavier, Narrateur). 3-5 j par appli.

## 7. Ce qui n'a pas pu être vérifié

- Moteurs de décodage : lus à la dernière version de craft-libs (`1ec2fbf`), pas aux versions figées par chaque appli ; aucun fichier décodé pour de vrai.

- Aucune appli compilée ni lancée : aucun chiffre de performances n'est à nous.
- Tickets GitHub non lus directement (pas de connexion GitHub).
- Pas de texture DDS du jeu disponible : le format BC des textures d'origine (BC3, BC7 ?) reste à vérifier.
- Fichiers `.ai` et PSD réels de VTC : non testés.
- TextureCraft : seulement ses points de contact (DDS, débord aux coutures).
