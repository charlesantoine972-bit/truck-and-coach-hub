# Atelier livrée : mesure des pinceaux PhotoCraft et TextureCraft (10 décembre 2026)

**Statut** : mesure DEMANDÉE par Charles (« Oui » aux mesures, option C de `rust-refactoring-specialist`, puis « Allez, soyons fous, on avance » pour télécharger et compiler leurs dépôts). La recommandation de la fin est une **PROPOSITION**.

But : choisir quel moteur de **peinture en pixels** brancher en premier (le Dessin vectoriel, VectorCraft d'abord selon l'option A, n'est pas concerné) derrière la toile web de l'Atelier (option A, VALIDÉE : interface web, moteurs ArtCraft en Rust derrière). La toile WebGL elle-même est déjà mesurée : 164 images/s en n'envoyant que la zone modifiée (`atelier-test-toile.md`, branche `claude/atelier-interface-277916`). Il restait à savoir combien coûte le moteur qui calcule cette zone.

## Méthode

- Les dépôts ont été copiés et compilés hors de la Diamond, dans le dossier temporaire de la session : PhotoCraft @ `5353054`, TextureCraft 0.7.3 @ `e29ea4d`. Compilation avec Rust 1.100 (déjà installé), en mode `--release`, avec le `Cargo.lock` d'origine (`--locked`). **Rien de compilé n'entre dans la Diamond.**
- Un petit banc a été ajouté dans chaque copie, sur le modèle de leur propre banc `photocraft/crates/paint/examples/stroke_bench.rs` :
  - **PhotoCraft : le moteur de pinceau seul.** Il s'agit de `photocraft-paint` (`StrokeRenderer`) et `photocraft-raster` (`Surface` RGBA 8 bits). À chaque échantillon, le banc appelle `push` (le moteur pose le tampon), puis `composite` (le trait est fondu dans l'image, et le moteur renvoie le rectangle modifié). La pile de calques et l'historique (`photocraft-engine`) **ne sont pas dans ce banc**.
  - **TextureCraft : leur session complète.** Il s'agit de `texturecraft-engine` (`Session`), avec un plan texturé en 4096 × 4096 et une **peinture dans la vue 2D** (`begin/continue_stroke_uv`), pinceau sur le processeur. Seule la couleur de base est peinte (`solo`), mais le matériau garde tous ses canaux en mémoire. À chaque échantillon, le banc appelle `continue_stroke_uv` (moteur), puis `update`. Cet appel recompose les tuiles salies, avec la pile de calques et les caches ; c'est ce que fait leur boucle d'image. Leur aperçu `display_stroke_pixels` n'est pas appelé. La zone renvoyée est la liste des tuiles de 64 px à envoyer à la carte graphique.
- Le trait est le même pour les deux : un zigzag sur toute la toile de **4096 × 4096**, avec un pinceau rond de **300 px** de diamètre. Le diamètre a été vérifié des deux côtés : le banc TextureCraft affiche un rayon réel de 150,0 px. Dureté 0,5, espacement de 25 % du diamètre (75 px), soit un tampon par échantillon, et environ 1 500 tampons par trait.
- Pour chaque tampon, on relève la médiane, le 95e centile (p95) et le maximum. Il y a eu **5 essais** par cas, sans tour de chauffe : les premiers tampons paient la copie des tuiles, ce qui pèse sur le p95 et le maximum.
- La mémoire est la pointe de l'ensemble de travail du processus, relevée de l'extérieur pendant le banc.
- Le « PC modeste » est simulé avec **4 fils de calcul** : `RAYON_NUM_THREADS=4` et une affinité Windows `0xF` (processeurs logiques 0 à 3, soit 2 cœurs rapides avec leurs 2 fils chacun). Seuls le processeur et le nombre de fils sont limités, pas la mémoire.
- Repère : un tampon n'est pas une image. À 60 images par seconde, une image dispose de **16,7 ms** en tout (moteur, envoi et affichage). Un geste rapide pose plusieurs tampons par image : à 75 px d'espacement, un geste de 300 px pose 4 tampons dans la même image. Le coût d'une image vaut donc **le nombre de tampons par image multiplié par le coût d'un tampon**.

## Machine

MSI Katana 17 B12VGK, sous Windows 11 Professionnel pour les Stations de travail. Processeur Intel Core i7-12650H (10 cœurs, 16 fils), 32 Go de mémoire. Cartes graphiques NVIDIA GeForce RTX 4070 Laptop et Intel UHD, non utilisées : les deux bancs peignent sur le processeur. D'autres sessions compilaient sur le même PC pendant une partie des essais à 16 fils (voir les limites).

## Résultats

### Temps par tampon, pinceau de 300 px, en millisecondes (médiane / p95 / max)

| Cas | PhotoCraft, pinceau seul | TextureCraft, session complète |
|---|---|---|
| 16 fils, essai 1 | 1,6 / 2,0 / 10,3 | 10,3 / 14,0 / 45,5 |
| 16 fils, essai 2 | 1,6 / 2,0 / 5,4 | 9,9 / 17,4 / 47,2 |
| 16 fils, essai 3 | *perturbé* (24,7 / 78 / 228) | *perturbé* (81 / 155 / 264) |
| 16 fils, essai 4 | 3,0 / 5,6 / 116 | 15,5 / 19,7 / 60,9 |
| 16 fils, essai 5 | 2,1 / 2,9 / 5,5 | 13,1 / 16,5 / 23,3 |
| **4 fils**, essais 1 à 5 | **2,3 à 2,5** / 2,8 à 3,1 / 3,9 à 6,3 | **14,9 à 15,7** / 17,0 à 18,7 / 24 à 39 |

L'essai 3 à 16 fils est dix fois plus lent pour les deux moteurs à la fois : le PC était occupé par autre chose. Il n'est pas compté. Les essais à 4 fils sont les plus réguliers (écart d'environ 10 %), parce qu'ils gênent moins les autres programmes et en sont moins gênés.

Une première série de deux essais, avant la relecture, avait donné le même ordre de grandeur : PhotoCraft entre 1,8 et 2,0 ms, TextureCraft entre 11,4 et 13,6 ms. Elle avait aussi testé deux autres cas :

- **TextureCraft avec 25 calques** : 14,4 / 18,3 / 68 ms, contre 11,4 à 13,6 ms avec un seul calque. Les calques ralentissent un peu la recomposition, pas le pinceau.
- **Pinceau de 30 px** : PhotoCraft 0,09 / 0,20 ms, TextureCraft 0,62 / 1,14 ms. Les deux sont fluides.

### Détail à 300 px

| | PhotoCraft | TextureCraft |
|---|---|---|
| Moteur (poser le tampon) | `push` 0,4 à 0,5 ms | `continue_stroke_uv` 6,4 à 7,6 ms |
| Fondre dans l'image | `composite` 1,4 à 1,8 ms | `update` 4,9 à 9,1 ms (pile de calques et caches compris) |
| Zone renvoyée par tampon | rectangle de 0,21 Mpx (≈ 460 × 460 px, 0,8 Mo) | tuiles de 64 px, 0,11 Mpx en tout (0,4 Mo en RGBA 8 bits) |
| Mémoire de pointe | **131 Mo** (une image ; voir les limites) | **~700 Mo** (un matériau complet) |
| Fin du trait | rien à faire | 2 à 7 ms, puis 0,6 à 1,6 s de recomposition |
| Annuler (avec recomposition) | non mesuré (hors du moteur de pinceau) | 0,4 à 1,2 s |

### Ce qu'on en lit

1. **Le pinceau de PhotoCraft est fluide avec un gros pinceau.** Un tampon coûte environ 2 ms, 2,3 à 2,5 ms sur 4 fils, et 3 ms au p95. Sur 4 fils, une image de 16,7 ms laisse la place à 5 ou 6 tampons, en gardant de la marge pour l'envoi de la zone (0,1 ms dans le test de la toile) et l'affichage.
2. **TextureCraft n'a plus de marge, même pour un seul tampon.** Sur 4 fils, il faut 15 à 16 ms en médiane et 17 à 19 ms au p95 pour un tampon. Dès que le geste est un peu rapide (deux tampons par image ou plus), l'image dépasse 30 ms : **ça saccade avec un pinceau de 300 px sur un PC modeste**. Même sur ce PC rapide, la médiane est de 10 à 15 ms. Le moteur seul de TextureCraft (6 à 8 ms) coûte déjà 3 fois le total de PhotoCraft.
3. **Avec un petit pinceau (30 px), les deux sont fluides.**
4. **Mémoire.** Il faut comparer une image (PhotoCraft) à un matériau complet (TextureCraft), ce qui n'est pas la même chose. Avec une vraie image de départ, PhotoCraft monterait à environ 260 Mo (voir les limites) ; TextureCraft en prend 550 à 700, même avec un petit pinceau.
5. **Fin du trait et Annuler chez TextureCraft : 0,4 à 1,6 s de recomposition.** Leur interface étale ce travail sur plusieurs images, donc ce n'est pas forcément un gel. Mais l'image finale arrive avec un retard visible.
6. **Zone renvoyée.** Les deux moteurs annoncent ce qu'ils ont modifié, ce qu'exige la toile web. Les unités diffèrent : un rectangle englobant chez PhotoCraft, des tuiles serrées chez TextureCraft. Pour le passage vers l'interface, la taille utile est de 0,4 à 0,8 Mo par tampon des deux côtés.

## Limites (à lire avant de conclure)

- **Les deux bancs ne mesurent pas la même chose.**
  - Chez PhotoCraft, c'est le moteur de pinceau seul : un trait fondu sur une image.
  - Chez TextureCraft, c'est leur session complète : matériau, calques, caches. C'est aussi ce qu'il faudrait brancher pour peindre en 2D avec TextureCraft (`code-reviewer` l'a vérifié dans le code).
  - La pile de 20 à 30 calques, le changement d'opacité et l'Annuler de PhotoCraft (`photocraft-engine`) **ne sont pas mesurés**.
- **L'image de départ de PhotoCraft est d'une couleur unie.** Une couleur unie partage une seule tuile pour toute l'image (`raster/src/lib.rs:1398-1406`). Avec une vraie image, il faut compter environ 64 Mo de plus par image 4096 en RGBA 8 bits, soit environ 260 Mo pour l'image de départ et l'image peinte. Les temps de `composite` sont aussi un peu optimistes, car cette tuile unique reste dans la mémoire rapide du processeur.
- **Le pinceau de TextureCraft sur carte graphique n'est pas mesuré** (`crates/render/src/gpu_brush.rs`, wgpu). D'après `code-reviewer`, pendant un trait il ne fournit pas d'image en pixels à une interface web (voir plus bas).
- **Le pont Rust → interface n'est mesuré nulle part** : la copie de la zone modifiée vers la toile WebGL n'est ni ici ni dans le test de la toile.
- **Pas mesuré ici** : la vue 2D de TextureCraft avec son vrai aperçu à l'écran (`display_stroke_pixels`, qui coûte plus cher que `update`), et le démarrage de VectorCraft sous Windows 11. Les deux étaient dans le premier brief, remplacé ensuite par la seule comparaison des pinceaux.
- **Un seul PC, rapide.** Le « PC modeste » limite les fils de calcul, pas la mémoire ni la carte graphique.
- **Mesures faites alors que d'autres sessions compilaient sur le même PC.** Un essai a été écarté. Les p95 et les maximums des essais à 16 fils restent fragiles. L'écart entre PhotoCraft et TextureCraft (environ 5 à 7 fois) dépasse de loin la variation entre essais : l'ordre de branchement n'en dépend pas.
- **Les deux applis sont en alpha** : les chiffres peuvent changer d'une version à l'autre.

## Recommandation (PROPOSITION)

**Pour la peinture en pixels, brancher en premier le pinceau de PhotoCraft** (`photocraft-paint` et `photocraft-raster`) derrière la toile web, pour trois raisons :

- **Il est plus rapide et tient sur un PC modeste.** Par tampon, il est environ 5 à 7 fois plus rapide (6 à 7 fois sur 4 fils) que la session de TextureCraft. Sur 4 fils, il reste fluide avec un pinceau de 300 px, et même avec plusieurs tampons par image.
- **Il prend moins de mémoire.** Une image 4096 tient en 130 à 260 Mo, contre environ 700 Mo pour un matériau TextureCraft.
- **Il se branche facilement.** Ce sont deux petites briques sans interface : `push` pose le tampon et `composite` renvoie déjà le rectangle modifié. On peut les mettre derrière une commande Tauri sans reprendre une session 3D complète.

TextureCraft reste la référence pour **peindre en 3D** directement sur le camion, avec la projection, les coutures et le miroir : il est le seul des deux à savoir le faire. En revanche, sa vue 2D sur le processeur est trop lente aujourd'hui pour une toile 4096 sur un PC modeste.

Avant le premier lot de peinture, il faudrait encore mesurer :
1. la pile de 20 à 30 calques, l'opacité d'un calque et l'Annuler, avec `photocraft-engine`, sur une vraie image (pas une couleur unie) ;
2. le passage d'une zone de 0,2 Mpx de Rust vers la toile WebGL, par le pont Tauri.

## Analyse du code de TextureCraft (`code-reviewer`, demande de Charles)

Lecture seule de TextureCraft 0.7.3 (rien compilé ni exécuté par l'agent ; les liens entre code et chiffres sont des déductions).

- **Qualité : bonne.** Le code « dangereux » (`unsafe`) est interdit partout sauf à un endroit côté carte graphique (`render/src/pipeline_cache.rs:64`). Les tests sont nombreux (environ 1 200 dans `engine`) et les erreurs sont propres (un trait annulé si la carte graphique échoue, message clair si la mémoire manque). En revanche, le code est très gros : environ 40 000 lignes pour `engine`, 23 000 pour `compose`, dont un seul fichier `compose/src/eval.rs` de 9 260 lignes.
- **Réutilisable :**
  - les tuiles de 64 px avec copie à la demande (`texel/src/tile.rs`), qui rendent Annuler bon marché en mémoire ;
  - l'espacement des tampons et les formes de pinceau ;
  - `paint`, `engine`, `compose` et `texel` ne dépendent ni d'egui ni de wgpu.
- **Lié à la 3D :** même en vue 2D, le pinceau lit pour chaque pixel quel triangle du modèle il recouvre (`paint/src/raster.rs:1707`). Ce n'est possible qu'à travers la session complète.
- **Ce qui explique la lenteur, d'après le code :**
  1. Le tampon est calculé sur un seul fil, pixel par pixel, sur tout le carré du pinceau (`raster.rs:1693-1719`). Correction moyenne.
  2. Chaque pixel fait deux écritures dans une liste triée pour noter les tuiles touchées (`raster.rs:67-71`, `102-106`). Correction facile.
  3. L'aperçu de leur interface (`display_stroke_pixels`, `engine/src/painting.rs:913-945`) réapplique toutes les tuiles du trait depuis le début. Son coût grandit donc avec la longueur du trait. *Notre banc n'appelle pas cet aperçu, seulement `update` : dans leur appli, l'affichage coûte sans doute plus que nos chiffres.*
  4. En fin de trait, la peinture est appliquée à chaque couche du matériau, puis tout passe par le calcul des calques (`commit.rs:397-404`). C'est ce qui donne 0,6 à 1,6 s.
  5. La table « quel triangle sous chaque pixel » coûte environ 200 Mo pour une toile 4096 (`geom/src/gbuffer.rs:20-22`). Ajoutée aux couches du matériau en 16 bits, elle explique les 700 Mo. Difficile à réduire.
- **Pinceau sur carte graphique :** il est bien séparé du reste, mais pendant un trait il ne fournit aucune image en pixels (`painting.rs:917-919`). Derrière une WebView, il faudrait relire les tuiles depuis la carte graphique à chaque image, en attendant la fin de son calcul, ce qui ferait perdre une grande partie du gain. Déconseillé pour un premier lot.
- **Verdict de l'agent :** pas une bonne base pour la peinture en pixels de l'Atelier. Ce n'est pas une question de qualité : il est conçu pour la 3D et les matériaux à plusieurs couches. PhotoCraft (tampons répartis sur plusieurs fils, seule la partie couverte de chaque ligne parcourue, `photocraft/crates/paint/src/render.rs:76-101`) est le bon choix pour les pixels. TextureCraft pourra servir plus tard pour la peinture ou l'aperçu en 3D.

## Relectures

### `rust-refactoring-specialist` (méthode et lecture des chiffres)

L'agent n'a relevé aucun point bloquant. Il a vérifié que le pinceau mesure bien 300 px des deux côtés et qu'il y a bien un tampon par échantillon, et il a confirmé la recommandation. Ses points À CORRIGER ont tous été repris dans ce rapport :

- **Ce que chaque banc mesure** : on était parti de « PhotoCraft 5 à 7 fois plus rapide » ; l'agent a montré que le banc PhotoCraft mesure le pinceau seul, et celui de TextureCraft la session complète. Le rapport dit maintenant « pinceau seul de PhotoCraft face à la session de TextureCraft », et ajoute que le moteur seul de TextureCraft coûte déjà 3 fois le total de PhotoCraft.
- **Mémoire** : l'image unie de PhotoCraft tient en une seule tuile partagée, et TextureCraft garde tout le matériau en mémoire. Le rapport compte maintenant environ 260 Mo pour une vraie image et parle d'« une image face à un matériau complet ».
- **PC modeste** : on était parti d'une limite aux 4 premiers fils posée après le démarrage, alors que leurs moteurs avaient déjà créé 16 fils de calcul. Les essais sont refaits avec `RAYON_NUM_THREADS=4` et l'affinité `0xF` indiquée. Le maximum de 127 ms de TextureCraft vu au premier passage disparaît : on obtient 24 à 39 ms.
- **Tampon et image** : le rapport disait « image » là où le banc mesure un tampon. Il distingue maintenant les deux, et explique qu'un geste rapide pose plusieurs tampons dans la même image.
- **Nombre d'essais** : 5 essais par cas au lieu de 2. Il n'y a toujours pas de tour de chauffe ; c'est indiqué dans la méthode.
- **Lanceur** : la mémoire étiquetée « privée » était en fait la mémoire « paginée ». L'étiquette est corrigée ; le rapport ne s'en servait pas.

### `code-reviewer`

Voir la section précédente. L'agent confirme par le code que PhotoCraft convient mieux à la peinture en pixels, et que l'aperçu de TextureCraft dans sa vraie interface coûte probablement plus cher que ce qu'on a mesuré.

### `gardien-brief-app`

Verdict **CONFORME**, avec des réserves mineures, toutes corrigées : chiffres harmonisés (fin du trait de 0,6 à 1,6 s ; « environ 5 à 7 fois ») ; recommandation limitée à la **peinture en pixels**, pour qu'on ne la lise pas contre l'option A, où VectorCraft passe d'abord pour le Dessin ; titre de l'entrée VALIDÉE du tableau de bord rapproché des mots de Charles ; tension signalée avec l'entrée VALIDÉE « Reprise des trois applis ». Les citations exactes de Charles restent NON VÉRIFIABLES par le gardien, faute de transcription d'origine. Tests : aucun échec ne vient de ce lot, qui ne touche que de la documentation. `npm test` a 1 échec déjà connu (fins de ligne CRLF) ; `cargo test --workspace` ne compile pas la coquille (binaire Node absent du worktree) et a 1 échec qui dépend du PC (`tch-banc`, `versions::tests::detection_et_taille`).
