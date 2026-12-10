# Atelier livrée : test de fluidité de la toile (10 décembre 2026)

Demandé par les quatre experts (`desktop-app-engineer`, `ui-designer`, `ux-researcher`, `rust-refactoring-specialist`) avant de brancher VectorCraft derrière l'interface web (option A, VALIDÉE par Charles le 10 décembre). **Ce n'est pas le moteur VectorCraft** : c'est une preuve qu'une toile WebGL de la taille d'un template tient, avec un pinceau simple.

## Ce qui est mesuré

Banc : `tools/banc-toile/index.html` (outil de développement, jamais livré dans l'appli ; s'ouvre dans un navigateur Chromium, même moteur que WebView2).

- Toile de **4096 × 4096** pixels RGBA (64 Mo en mémoire, la taille des plus grands templates : cabines, cars), copiée dans une texture WebGL 2 de même taille.
- Pinceau rond à bord doux, peint côté processeur (comme le fera un moteur de dessin en Rust), en trait continu en zigzag sur toute la toile, une portion de trait par image, pendant 240 images.
- Deux façons de renvoyer la toile à la carte graphique après chaque portion de trait :
  - **zone** : seulement le rectangle modifié (`texSubImage2D` sur la zone salie) ;
  - **tout** : la toile entière (64 Mo par image), pour comparer.
- Pour chaque image : intervalle entre deux images (fluidité ressentie), travail total (pinceau + envoi + affichage, `gl.finish()` compris, donc au pire), envoi + affichage seul.

## Machine

- PC portable MSI Katana 17 B12VGK, Windows 11 Professionnel pour les Stations de travail.
- Processeur Intel Core i7-12650H (10 cœurs, 16 fils), 32 Go de mémoire.
- Carte graphique utilisée par le navigateur : NVIDIA GeForce RTX 4070 Laptop (pilote 32.0.16.1656), par ANGLE / Direct3D 11. Écran à 165 Hz.
- Navigateur : volet de navigation de l'appli Claude (Chromium 156). Toile affichée en petit (281 × 774 px CSS, zoom 1,5) : l'affichage coûte peu, l'envoi des pixels est ce qu'on mesure.

## Résultats

| Pinceau | Envoi | Images par seconde | Intervalle médian / p95 (ms) | Travail par image, médiane / p95 (ms) | Envoi + affichage, médiane (ms) | Zone envoyée en moyenne |
|---|---|---|---|---|---|---|
| 20 px | zone | **164** (limite de l'écran) | 6,1 / 6,2 | 0,5 / 0,7 | 0,1 | 0,005 Mpx |
| 20 px | tout | 89 | 11,3 / 15,3 | 11,1 / 15,1 | 10,6 | 16,8 Mpx |
| 80 px | zone | **164** | 6,1 / 6,2 | 1,6 / 2,6 | 0,1 | 0,018 Mpx |
| 80 px | tout | 83 | 12,0 / 16,3 | 11,8 / 16,1 | 10,3 | 16,8 Mpx |
| 200 px | zone | **164** | 6,1 / 6,2 | 3,1 / 3,5 | 0,1 | 0,064 Mpx |
| 200 px | tout | 75 | 13,4 / 17,6 | 13,2 / 17,4 | 10,0 | 16,8 Mpx |

## Ce qu'on en tire

1. **La toile tient** : en ne renvoyant que la zone modifiée, chaque image coûte moins de 3,5 ms au pire (p95) même avec un pinceau de 200 px, et l'affichage suit l'écran à 164 images par seconde. Il reste plus de 10 ms par image pour le moteur de dessin à 60 Hz.
2. **Renvoyer toute la toile à chaque image est la mauvaise méthode** : environ 10 ms rien que pour l'envoi de 64 Mo, et plus de 17 ms au p95 avec un gros pinceau (au-delà d'une image à 60 Hz). Sur une carte graphique intégrée, ce serait pire. Le moteur devra donc annoncer, à chaque pas, le rectangle qu'il a modifié (ou des tuiles), et l'interface n'enverra que lui.
3. La mémoire tient : 64 Mo pour une toile de 4096 × 4096 ; avec quelques calques et l'historique, il faudra des calques par tuiles plutôt qu'une copie entière par calque (à voir avec le moteur).

## Ce qui n'est pas mesuré (à faire avant de conclure pour tous les joueurs)

- **Dans l'appli installée (WebView2)** : même moteur Chromium, mais pas mesuré ici. Le banc s'ouvre tel quel dans un navigateur Edge pour une première idée.
- **Sur une carte graphique intégrée ou un PC modeste** (par exemple l'Intel UHD de ce même PC, ou un portable sans carte dédiée) : à refaire, c'est là que le renvoi de toute la toile casserait d'abord.
- **Le passage des pixels du moteur Rust vers l'interface** : ici le pinceau est en JavaScript, dans la même mémoire que la texture. Avec VectorCraft en Rust, la zone modifiée devra traverser le pont Tauri ; le coût de ce passage (copie, encodage) est la prochaine mesure à faire, avec un vrai rectangle de pixels venu de Rust.
- **Toile affichée en grand** (plein écran 4K) : l'affichage de la texture coûtera un peu plus ; l'envoi des pixels, lui, ne change pas.
