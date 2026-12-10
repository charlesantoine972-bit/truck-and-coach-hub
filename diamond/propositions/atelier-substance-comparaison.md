# Atelier livrée : les fonctions de la suite Substance 3D comparées à TextureCraft

**Statut : PROPOSITION en entier.** Rien ici n'est décidé. Les paroles de Charles (sa demande ci-dessous, et deux phrases reprises du tableau de bord ou relayées par la session principale) sont citées telles quelles.

Date : 10 décembre 2026.

## 0. La demande (DEMANDÉ, Charles, 10 décembre)

> « C'est inspiré encore une fois d'Adobe, j'ai pas pu le tester, mais sur les outils qu'ils proposent pour les
> concepteurs 3D, pour les textures, sur leur suite logicielle faite pour ça. Tu as des fonctions assez sympathiques. »

Puis, une fois vérifié que la documentation se lit sans compte : « Oui pour la sous-tâche ».

## 1. Sources et méthode

- **Documentation Adobe** lue dans le navigateur intégré (Experience League, cookies non essentiels refusés) :
  Substance 3D Painter (en français, priorité), Substance 3D Sampler et Substance 3D Designer (en anglais).
  Rien n'est copié : chaque fonction est décrite avec nos mots. Aucune image ni icône Adobe. Aucun logiciel Adobe
  essayé (Charles non plus : « j'ai pas pu le tester »).
- **TextureCraft** : clone en lecture seule `storytold/texturecraft` @ `e29ea4d` (version 0.7.3) : `docs/features.md`,
  `docs/parity.md`, `ROADMAP.md`, et recherche dans le code. Les chemins de la colonne « TextureCraft » sont relatifs à
  ce dépôt.
- **Jeu** (ETS2 1.62, lecture seule, rien de copié ni redistribué) : définitions de livrées laissées hors archive par le
  DLC Holland Style (`def/vehicle/truck/daf.2021/paint_job/`), une texture de livrée du même DLC
  (`vehicle/truck/upgrade/paintjob/daf_2021/dutch_1/`), et le matériau de peinture d'une cabine Scania R
  (`vehicle/truck/scania_2016/cabin/cab_r_high.pmd`), lu dans `base_vehicle.scs` avec notre lecteur `tch-map/lecteur`.
- **Notre sortie L0** : `diamond/fonctionnalites/livree/src/scs.rs` (commit `3a8aa25`).

## 2. Ce que le jeu accepte vraiment dans une livrée (vérifié)

C'est ce qui décide de l'utilité de chaque fonction Adobe.

1. **Une seule texture par pièce.** Une livrée donne, pour chaque pièce, une seule image (`paint_job_mask`). La cabine a
   la sienne ; chaque accessoire à texture propre (jupes, pare-soleil…) a la sienne (`simple_paint_job_data`, `acc_list`).
2. **Pas de métal, de rugosité ni de relief PBR.** Le matériau de peinture de la cabine (effet
   `eut2.truckpaint.rfx`, lu sur la Scania R) n'a qu'une texture de base grise et un reflet d'environnement ; la
   brillance (`shininess`), le reflet (`specular`) et l'effet de bord (`fresnel`) y sont des **nombres fixes**. Les
   canaux PBR de Substance (métal, rugosité, normale, hauteur) ne passent donc pas tels quels dans le jeu.
   *Nuance tirée de la documentation officielle SCS* (`accessory_paint_job_data`, relayée par la session principale le
   10 décembre, non encore essayée) : une livrée peut aussi remplacer la texture de base de la pièce
   (`base_texture_override`), dont la **transparence règle la brillance** ; des zones mates et brillantes seraient donc
   possibles par ce biais. Le relief (carte de normales, variantes `tsnmap` du shader) est porté par le modèle, pas par la
   livrée, en règle générale (à vérifier).
3. **Plusieurs façons de peindre**, vues dans les définitions du DLC et décrites par la documentation SCS :
   - **aérographe** (`airbrush: true`, ce que fait notre sortie L0) : la couleur de l'image est mélangée à la couleur de
     base, et sa **transparence sert de dosage** (selon la documentation SCS) ;
   - **masque de couleurs** : l'image n'est qu'un masque à trois zones (rouge, vert, bleu), et le **joueur choisit en jeu
     la couleur de chaque zone** (`mask_r_color`, `mask_g_color`, `mask_b_color`, chacune verrouillable par `*_locked`),
     plus une couleur de fond (`base_color`). La texture du DLC est en DDS BC1 sRGB, sans transparence. Priorité
     rouge > vert > bleu ; la documentation SCS conseille de faire déborder le canal le moins prioritaire sous l'autre
     pour éviter un liseré à la compression.
4. **Métallisé réglé par nombres** (mode « flipflake »), pas par texture : `flake_color`, `flake_density`,
   `flip_color`, `flip_strength`, `flake_clearcoat_rolloff`. C'est le seul « métal » d'une livrée, valable pour toute la
   pièce ; selon la documentation SCS, il ne se combine pas avec le masque de couleurs.
5. **Le jeu n'ajoute pas de saleté ni d'usure sur la peinture des camions** (confirmé par Charles : « les salissures, il
   y en a pas » ; la documentation SCS n'en parle pas). Poussière, usure ou rouille ne peuvent venir **que** de la texture
   de livrée. Une livrée « camion de chantier » ou « vieux camion » se peint donc à la main, ou avec les générateurs et
   matières de vieillissement de Painter, qui deviennent utiles. *(Une première version de ce document disait le
   contraire, d'après une erreur de la consigne transmise par la session principale ; corrigée le 10 décembre.)*

## 3. Tableau des fonctions

Légende de la colonne TextureCraft : **existe**, **partiel**, **absent**.
Légende de l'utilité : **utile pour une livrée**, **utile si le jeu le permet**, **pas utile**. Ce n'est pas un
classement : l'ordre et les niveaux restent à Charles.

### 3.1 Peindre (Painter)

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Pinceau sur le modèle 3D | Painter | Peint sur la surface du camion avec taille, flux, dureté, pression du stylet, formes de pointe | existe — `crates/paint/src/brush.rs`, `crates/paint/src/alpha_params.rs` | utile pour une livrée |
| Gomme | Painter | Efface la peinture d'un calque | existe — `docs/features.md` (Tools) | utile pour une livrée |
| Ligne droite et retard de souris | Painter | Trait droit en deux clics ; trait lissé qui suit le pointeur avec un retard | existe — `crates/paint/src/stroke.rs` | utile pour une livrée |
| Symétrie miroir et radiale | Painter | Le même trait est peint de l'autre côté de l'axe | existe — `crates/core/src/mirror.rs`, `crates/core/src/symmetry_kind.rs` | utile pour une livrée (à prouver sur les UV partagés, inconnue I8) |
| Projection d'image depuis la vue | Painter | Plaque une image vue de face sur la carrosserie, comme un projecteur | existe — `crates/render/src/gpu_composite_projection.rs` | utile pour une livrée |
| Pochoir | Painter | Une image en niveaux de gris masque le pinceau (bandes, damier, lettres) ; on la déplace et la tourne à la volée | existe — `crates/render/src/gpu_stencil.rs`, `crates/compose/src/stencil_samples.rs` | utile pour une livrée |
| Remplissage par polygone, îlot UV ou pièce | Painter | Remplit en un clic un triangle, un morceau du patron UV ou toute la pièce | existe — `crates/engine/src/fill_mode.rs`, `crates/engine/src/polygon_fill.rs` | utile pour une livrée |
| Peinture le long d'un tracé | Painter | On pose des points sur la surface, le pinceau suit la courbe | existe — `crates/engine/src/path_tool/surface_path.rs`, `crates/paint/src/path.rs` | utile pour une livrée (liserés, bandes courbes) |
| Ruban le long d'un tracé | Painter | Une image ou un texte se déforme pour suivre la courbe | absent | utile pour une livrée (texte qui épouse une courbe de carrosserie) |
| Tracé rempli | Painter | Une forme fermée posée sur la surface, remplie d'une couleur | partiel — remplissage au lasso (`docs/features.md`, Tools) | utile pour une livrée |
| Doigt (étaler) | Painter | Étire et mélange la peinture déjà posée | existe — `crates/paint/src/pickup/smudge_source.rs` | pas utile (rare sur une livrée) |
| Tampon de duplication | Painter | Recopie une zone peinte ailleurs | existe — `crates/paint/src/pickup/clone_source.rs` | pas utile pour une livrée dessinée ; utile pour une livrée tirée de la photo d'un vrai camion (relecture ux-researcher) |
| Pipette de matière | Painter | Reprend la couleur sous le pointeur | existe — `docs/features.md` (material picker) | utile pour une livrée |
| Masque rapide | Painter | Masque temporaire : on peint seulement dans la zone choisie | existe — `crates/engine/src/quick_mask.rs` | utile pour une livrée |
| Traits dynamiques et particules | Painter | Pinceaux qui changent à chaque tampon, ou qui « coulent » comme une matière physique | absent | pas utile |
| Peinture des canaux avancés (hauteur, normale, occlusion) | Painter | Peindre du relief ou de l'ombre en plus de la couleur | existe — tous les canaux (`docs/features.md`, Every channel at once) | pas utile (le jeu ne les lit pas, point 2) |
| Texte avec les polices installées | Painter | Écrit un texte dans la texture, avec approche et ligatures | existe — `crates/paint/src/text.rs` | utile pour une livrée |
| Logo vectoriel (SVG, AI) re-rasterisé | Painter | L'image vectorielle reste nette quelle que soit la taille de la texture | absent (aucun import SVG dans le code ; VectorCraft le fait) | utile pour une livrée (logos de VTC) |
| Préréglages d'outils, pinceaux Photoshop (.abr) | Painter | Garder ses réglages de pinceau ; importer les pinceaux Photoshop | partiel — préréglages oui (`crates/paint/src/presets.rs`), .abr non | utile pour une livrée (.abr : selon les créateurs, inconnue I10) |
| Peindre dans la vue 2D du patron UV | Painter | Peindre à plat, avec un réglage pour ne pas déborder sur les îlots voisins | existe — `docs/features.md` (2D UV view) | utile pour une livrée |
| Sélecteur de couleur | Painter | Choisir une couleur, avec saisie exacte | existe — `crates/ui-egui/src/color_picker/mod.rs` (saisie hexadécimale présente) | utile pour une livrée |

### 3.2 Calques, masques, effets (Painter)

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Pile de calques, dossiers, modes de fusion, opacité | Painter | Superposer et ranger les éléments de la livrée | existe — `crates/core/src/layer.rs`, `crates/core/src/blend.rs` | utile pour une livrée |
| Calques de remplissage | Painter | Un calque de couleur unie, de motif ou d'image, sans peindre | existe — `crates/ui-egui/src/fill_panel.rs` | utile pour une livrée |
| Masques de calque et pile d'effets | Painter | Montrer un calque seulement à certains endroits | existe — `crates/engine/src/add_mask_cmds.rs` | utile pour une livrée |
| Masque par couleur d'ID | Painter | Choisir une zone par sa couleur dans une carte d'identifiants (une couleur par pièce) | existe — `crates/core/src/color_selection.rs`, `crates/engine/src/color_selection_cmds.rs` | utile pour une livrée, **si** `tch-livree` fournit la carte d'ID des pièces (inconnue I6) |
| Masque de géométrie | Painter | Un calque ne s'applique qu'aux pièces du maillage cochées | existe — `crates/render/src/gpu_composite/geometry_masks.rs` | utile pour une livrée (cabine ou accessoire qui partage sa texture) |
| Instanciation de calques | Painter | Le même calque, réglé une fois, sur plusieurs textures | existe — `docs/features.md` (instance layers) | utile pour une livrée (même logo sur la cabine et les accessoires à texture propre) |
| Points d'ancrage | Painter | Réutiliser le résultat d'un calque comme entrée d'un autre | existe — `crates/compose/src/micro_detail/anchor_entry.rs` | pas utile (usage avancé ; utile seulement pour une usure très travaillée) |
| Générateurs d'usure, saleté, rouille | Painter | Masques calculés à partir de la forme : arêtes usées, creux sales | existe — `crates/compose/src/generator_maps.rs`, `crates/compose/src/dripping_rust.rs` | utile pour une livrée « vieillie » (poussière, rouille, arêtes usées : le jeu n'en ajoute pas, point 2.5) |
| Générateurs de dégradé 3D et de position | Painter | Un dégradé qui suit l'espace (de l'avant à l'arrière, du bas vers le haut), sans tenir compte du patron UV | existe — `crates/core/src/layer.rs` (16 générateurs) | utile pour une livrée (dégradé continu à travers les îlots) |
| Distance aux bords UV | Painter | Masque qui part des bords de chaque îlot | existe — `crates/compose/src/generator_maps.rs` | pas utile |
| Filtres simples (teinte, niveaux, contraste, flou) | Painter | Retoucher un calque ou un masque | existe — `crates/engine/src/filter_lib.rs` (31 filtres) | utile pour une livrée |
| Contour, ombre portée, lueur | Painter | Liseré ou ombre autour d'un logo ou d'un texte | existe — `crates/core/src/mask_outline.rs`, `crates/engine/src/filter_lib.rs` | utile pour une livrée |
| Remplacement de couleur | Painter / Sampler | Changer une couleur par une autre dans tout un calque | existe — filtre « replace color » (`docs/features.md`) | utile pour une livrée (décliner une livrée en plusieurs couleurs) |
| Remplir les zones fermées | Painter | Transforme des contours dessinés en formes pleines | absent | utile pour une livrée |
| Finitions de matière (brossé, galvanisé, écaillé…) | Painter | Filtres qui imitent une finition de surface | partiel — 4 finitions (`docs/features.md`) | pas utile (l'effet de finition passe surtout par la rugosité, absente du jeu ; seule la couleur resterait) |
| Matières et masques intelligents (rouille, peinture usée…) | Painter | Une pile toute faite qui s'adapte à la forme du modèle | existe — 21 matières, 24 masques (`crates/engine/src/smart_masks.rs`, `crates/engine/src/material_lib.rs`) | utile pour une livrée « vieillie » (point 2.5) ; **utile** aussi détourné en « mes modèles de livrée » (enregistrer sa pile et la reposer sur un autre camion) |
| Aplatir les calques | Painter | Fond plusieurs calques en un seul | existe — `docs/features.md` (Flatten folder) | utile pour une livrée |

### 3.3 Projection, modèle, aperçu (Painter)

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Projections de remplissage (UV, triplanaire, planaire, cylindrique, sphérique) | Painter | Choisir comment un motif ou une image se pose : selon le patron, ou à plat depuis un côté | existe — `crates/ui-egui/src/projection_kind.rs` | utile pour une livrée (un logo sur le flanc qui traverse plusieurs îlots sans coupure) |
| Projection par déformation | Painter | Déformer l'image avec des poignées | partiel — filtres de déformation (`docs/features.md`) | pas utile |
| Décalcomanie (image posée sur la surface, avec copie en miroir) | Painter (projection) / Sampler (filtre Decal) | Poser un logo, le déplacer, le tourner, et le recopier de l'autre côté du camion | existe — `crates/engine/src/decal_cmds.rs`, `crates/core/src/layer/decal_symmetry.rs` | utile pour une livrée |
| Taille physique | Painter | Les motifs gardent une taille réelle (en cm) sur tout le modèle | partiel — `crates/ui-egui/src/fill_panel.rs` | utile pour une livrée (damier ou carbone à la même échelle partout) |
| Reprojection après un nouveau maillage | Painter | La peinture suit quand le modèle change | existe — `docs/features.md` (Reimport a changed mesh) | utile pour une livrée (une cabine modifiée par une mise à jour du jeu) |
| Dépliage UV automatique | Painter | Fabrique un patron UV si le modèle n'en a pas | existe — `crates/geom/src/unwrap.rs` | pas utile (le patron est imposé par le jeu) |
| Tuiles UV (UDIM) | Painter | Plusieurs textures pour un même objet | existe — `docs/features.md` (UDIM) | pas utile |
| Superposition dynamique de matériaux | Painter | Mélange des matières dans le shader | absent | pas utile |
| Éclairage d'aperçu (environnements HDR) | Painter | Voir la livrée sous différents ciels | existe — `docs/features.md` (The viewport) | utile pour une livrée |
| Rendu photo-réaliste (Iray / lancer de rayons) et post-traitement | Painter | Belle image de présentation | existe — mode Rendering (`docs/features.md`) | utile pour une livrée : la vignette pour la publier (Workshop, forums, page de la VTC), pas pour la texture elle-même |
| Gestion des couleurs (ACE, OpenColorIO) | Painter | Couleurs justes d'un logiciel à l'autre | partiel — `docs/features.md` (Color management ~35 % dans `ROADMAP.md`) | pas utile en entier ; seule compte la fidélité sRGB jusqu'au DDS (inconnue I5) |

### 3.4 Cuisson des cartes du modèle (Painter, Designer)

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Occlusion ambiante, courbure, épaisseur | Painter / Designer | Calcule, à partir de la forme, les creux, arêtes et zones fines | existe — `crates/bake/src/map/curvature.rs`, `crates/bake/src/bake_passes.rs` | utile pour une livrée « vieillie » (alimente les générateurs de saleté et d'usure) |
| Carte d'ID | Painter / Designer | Une couleur par pièce ou par matière | existe — `crates/core/src/bake/id_color_generator.rs` | utile pour une livrée (alimente le masque par ID) |
| Position et normales monde | Painter / Designer | Où est chaque pixel dans l'espace | existe — `crates/bake/src/map/position_projection.rs` | utile pour une livrée (alimente les dégradés 3D) |
| Normales et hauteur depuis un modèle détaillé, cage, correction de déviation | Painter / Designer | Transfert de détails d'un modèle lourd vers un léger | existe — `crates/bake/src/cage.rs`, `crates/bake/src/skew.rs` | pas utile |

### 3.5 Export (Painter, Sampler, Designer)

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Modèles de sortie et préréglages d'export | Painter / Sampler | Choisir d'un coup les canaux, leur assemblage, le nom des fichiers et le format selon le logiciel cible | partiel — système présent (`crates/ui-egui/src/export_templates.rs`, `crates/formats/src/presets.rs` : Unreal, Unity, Blender, glTF…), préréglage du jeu absent | utile pour une livrée, avec un préréglage « ETS2 » (ATS plus tard : « On va rester sur ETS pour le moment », VALIDÉ) |
| Débord aux coutures (dilatation, remplissage infini) | Painter | Étend la couleur au-delà des bords des îlots pour éviter un liseré dans le jeu | existe — `crates/texel/src/dilate.rs`, `crates/compose/src/seam_padding.rs` | utile pour une livrée |
| Export DDS | — | Le format des textures du jeu | absent (la brique `craft-dds` existe ; notre sortie L0 l'utilise) | utile pour une livrée (déjà couvert par L0) |
| Export PSD | Designer | Garder les calques pour un autre graphiste | existe — liste des formats d'export (`docs/features.md`) | utile pour une livrée (selon les créateurs, inconnue 5 de l'inventaire) |
| Export du maillage | Painter | Réécrire le modèle 3D | existe — `crates/formats/src/mesh_export.rs` | pas utile |

### 3.6 Sampler : d'une photo à une matière

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Image vers matière (IA ou procédé classique) | Sampler | Fabrique couleur, relief, rugosité à partir d'une seule photo | absent | pas utile (le jeu ne lit que la couleur) |
| Délumination | Sampler | Retire ombres et reflets d'une photo pour ne garder que la couleur | absent | utile pour une livrée (photo d'un vrai camion de la VTC ; mais c'est de l'IA, dont le retrait est proposé : à trancher, I9) |
| Correction de perspective | Sampler | Redresse une photo prise de biais | absent dans TextureCraft (outil de perspective prévu dans PhotoCraft, inventaire niveau 1) | utile pour une livrée |
| Rendre raccordable (Make it Tile, Tiling) | Sampler | Un motif qui se répète sans couture | absent (seulement des motifs générés : « Tile Generator ») | utile pour une livrée (motif répété tiré d'une image : carbone, camouflage, damier, sans couture visible) |
| Accorder les couleurs (Match) | Sampler | Ramène une matière vers une couleur cible | partiel — filtre « color match » (`crates/core/src/color_match.rs`) | utile pour une livrée (coller à la couleur exacte d'une VTC) |
| Remplissage selon le contenu | Sampler | Efface un objet d'une photo en devinant le fond | absent | pas utile |
| Agrandissement par IA | Sampler | Passe une image de 1024 à 4096 px | absent | utile pour une livrée (logo trop petit), mais c'est de l'IA, dont le retrait est proposé (I9) |
| Filtres d'usure (rouille, poussière, neige, rayures) | Sampler | Vieillir une matière | partiel — matières intelligentes | utile pour une livrée « vieillie » (point 2.5) |

### 3.7 Designer : matières par nœuds

| Fonction | Produit | Ce qu'elle fait | TextureCraft | Utilité livrée |
|---|---|---|---|---|
| Graphes de nœuds procéduraux | Designer | Construire une image en reliant des briques (bruits, motifs, filtres) | absent dans TextureCraft ; c'est le rôle d'une autre appli ArtCraft, MaterialCraft, reliée par les fichiers `.mcmat` (`crates/formats/src/mcmat.rs`) | pas utile pour un créateur de livrée (trop technique) |
| Paramètres exposés, matière publiée (.sbsar) | Designer | Une recette dont on ne montre que quelques réglages (couleur, logo, texte) | partiel — les entrées d'une matière MaterialCraft s'affichent dans les propriétés du calque | utile pour une livrée, sous forme de **modèle de livrée de VTC** (le chauffeur change la couleur, le logo et son nom) |
| Édition vectorielle (SVG) | Designer | Dessiner et modifier des formes vectorielles | absent (c'est VectorCraft) | utile pour une livrée (espace Dessin) |
| Export bitmaps par lots | Designer | Sortir plusieurs images d'un coup | existe — export de plusieurs jeux de textures (`docs/features.md`) | utile pour une livrée (cabine et accessoires d'un coup) |

### 3.8 Fonctions propres au jeu, sans équivalent Adobe direct

| Fonction | Ce qu'elle fait | TextureCraft / Diamond | Utilité livrée |
|---|---|---|---|
| Livrée « masque de couleurs » | Trois zones R, V, B que le joueur recolore en jeu, comme les livrées des DLC | absent (TextureCraft n'en sait rien ; L0 ne fait que l'aérographe) | utile si le jeu le permet (format décrit par la documentation SCS et vu dans les DLC ; inconnue I2 pour un mod) |
| Paillettes et reflet changeant | Réglages `flake_*` et `flip_*` de la livrée | absent ; aperçu impossible dans TextureCraft (pas de shader du jeu) | utile si le jeu le permet (mode « flipflake », réglage global, pas avec le masque de couleurs ; inconnue I3) |

## 4. Les 10 fonctions les plus intéressantes à greffer (PROPOSITION)

Ordre de lecture, pas une priorité : c'est à Charles de classer (grille 1 / 2 / 3 de l'inventaire).

1. **Décalcomanie avec copie en miroir, et texte en décalcomanie** — existe dans TextureCraft. Probablement le geste
   le plus courant (hypothèse, à vérifier par le sondage de l'inventaire) : un logo sur la portière, recopié de l'autre côté. À régler pour les cabines (côté droit du patron, UV
   retournés).
2. **Débord aux coutures à l'export** — existe (`crates/texel/src/dilate.rs`). Pourrait être branché sur la sortie PNG / DDS
   de l'Atelier ; c'est déjà dans le niveau 1 commun de l'inventaire.
3. **Préréglage d'export « ETS2 »** (ATS plus tard, selon la décision VALIDÉE « On va rester sur ETS pour le moment ») — partiel. Le système de préréglages existe ; il manque celui du jeu : couleur
   seule, sRGB, taille exacte du template, une image par pièce, passage au DDS par L0. Il cacherait les dizaines de
   préréglages PBR inutiles.
4. **Masques par pièce** (masque de géométrie et masque par couleur d'ID) — existe. Il resterait à ce que `tch-livree`
   donne les pièces de la cabine (portes, calandre, toit, accessoires peints) avec le modèle 3D.
5. **Projection planaire et pochoir** — existe. Une bande ou un logo posé « vu de côté » traverse les morceaux du patron
   sans cassure ; à plat dans Photoshop, il faut raccorder les morceaux à la main (pénibilité à confirmer auprès des
   créateurs).
6. **Instanciation de calques entre la cabine et les accessoires à texture propre** — existe. Le mod a une texture par
   pièce (point 2.1) ; un même logo ou une même couleur se règle une fois pour toutes les pièces.
7. **Livrée « masque de couleurs », recolorable en jeu** — *idée propre au jeu, hors comparaison Adobe* (le plus proche
   chez Adobe : les masques par couleur d'ID) — absent. Permettrait de faire une livrée de VTC
   dont chaque chauffeur choisit les couleurs en jeu, comme celles des DLC. À vérifier d'abord (inconnue I2).
8. **Modèle de livrée de VTC à réglages exposés** (idée tirée de Designer et des matières intelligentes) — partiel. La VTC
   prépare la livrée une fois ; un chauffeur ne change que la couleur, le logo et son nom, et l'applique à son camion.
9. **Dégradés 3D** (générateurs de position et de dégradé 3D) — existe. Un fondu de l'avant vers l'arrière, continu même
   quand le patron est découpé en morceaux.
10. **Logo vectoriel (SVG) importé et redessiné net à la taille du template** — absent dans TextureCraft. Les logos des
    VTC arrivent peut-être souvent en vectoriel (hypothèse, question déjà posée dans l'inventaire : PNG ou SVG ?) ; aujourd'hui il faudrait passer par l'espace Dessin (VectorCraft) puis importer un
    PNG.

**Besoins des créateurs signalés par la relecture (hors suite Adobe, PROPOSITION)**, qui pourraient passer avant
certains points ci-dessus (par exemple le n° 9, jugé « de niche » par `ux-researcher`) :

- le **template en calque**, avec les repères du jeu (bords de panneaux, poignées, feux) : déjà au niveau 1 commun de
  l'inventaire ;
- **reprendre une livrée existante** : importer un PSD, un PNG ou un DDS (d'un autre mod ou de Photoshop) ;
- **une même livrée sur plusieurs camions** : une VTC la décline sur plusieurs marques, chacune avec son patron ; la
  reprojection ne couvre pas ce cas.

Juste derrière : **saleté et usure peintes** (générateurs, matières intelligentes, cuisson de l'occlusion et de la courbure : le jeu n'en ajoute pas, point 2.5), **zones mates et brillantes** par la texture de base (si `base_texture_override` tient ses promesses, inconnue I12), ruban (texte qui suit une courbe), remplir les zones fermées, correction de perspective d'une photo,
reprojection quand une cabine change avec une mise à jour du jeu.

## 5. Ce que TextureCraft a déjà, ce qui manque

**Déjà là** (pour une livrée) : peinture 3D et 2D, symétrie, projection, pochoir, remplissage par îlot, tracé, texte,
décalcomanie en miroir, calques, masques (peints, géométrie, ID, rapide), instanciation, dégradés 3D, filtres utiles
(teinte, niveaux, contour, ombre portée, remplacement de couleur), préréglages d'export, débord aux coutures, export
PSD, aperçu avec éclairage. TextureCraft couvre la plupart des fonctions de Painter, souvent avec les mêmes noms de
menus (`docs/parity.md` : 63 menus sur 64).

**Manque** : préréglage d'export du jeu, DDS, import SVG, ruban, remplir les zones fermées, livrée « masque de
couleurs », aperçu des paillettes, outils photo de Sampler (délumination, perspective, agrandissement), modèles de
livrée à réglages exposés.

**Peu utiles pour une livrée** (à masquer ou non : à Charles, selon sa grille) : métal, rugosité, relief et les autres canaux,
cuisson avancée (cage, modèle détaillé), UDIM, dépliage automatique, rendu photo-réaliste,
graphes de nœuds.

## 6. Inconnues à vérifier

Les inconnues 2, 3, 5, 11, 13 et 16 de `atelier-applis-artcraft.md` restent valables. En plus :

- **I1. Transparence de l'image en aérographe.** Selon la documentation SCS, elle sert de dosage entre la livrée et la
  couleur de base. Notre sortie L0 écrit du DDS BC3 (avec transparence) ; la texture de masque du DLC vue est en BC1
  sRGB, sans transparence. Réponse probable à l'inconnue 11 de l'inventaire, **à confirmer en jeu** (un PNG avec une zone
  transparente).
- **I2. Un mod peut-il faire une livrée « masque de couleurs »** (`airbrush` absent, `mask_*_color`) ? Le format existe
  dans les définitions des DLC ; reste à le prouver avec un mod. **À tester en jeu.**
- **I3. Les paillettes** (`flake_*`, `flip_*`) se combinent-elles à une livrée en aérographe ? **À tester en jeu.**
- **I4. Ombre (occlusion) sur la peinture** : le matériau de cabine lu (Scania R) n'a pas de carte d'occlusion, et le jeu
  n'ajoute pas de saleté (point 2.5). Une occlusion peinte dans la livrée assombrirait les creux pour de bon : à juger sur
  une capture en jeu, et à vérifier sur 2 ou 3 autres cabines.
- **I5. Couleur exacte** : la couleur choisie dans l'Atelier est-elle la même en jeu après PNG → DDS sRGB et l'éclairage
  du jeu ? **À mesurer** (capture en jeu d'un aplat connu).
- **I6. Pièces et carte d'ID** : `tch-livree` lit déjà les pièces peintes et leurs matériaux ; peut-il les donner à
  TextureCraft comme pièces séparées ou comme carte d'ID ? **Mesurable par nous**, avec le test T0 de l'inventaire.
- **I7. Remplacer le matériau de la cabine** (pour ajouter du relief ou des zones mates) est techniquement possible dans
  un mod, mais ce n'est plus une livrée : conflit avec d'autres mods, à refaire à chaque mise à jour du jeu. Proposé :
  hors périmètre, sauf décision de Charles.
- **I8. Symétrie sur les cabines à UV partagés** : la symétrie de TextureCraft peint dans l'espace 3D ; sur un patron où
  gauche et droite partagent les mêmes pixels, le résultat peut se superposer (inconnue 2 de l'inventaire).
- **I9. IA** : délumination et agrandissement sont faits par IA chez Adobe ; le retrait de l'IA est une PROPOSITION de mise en œuvre de l'inventaire, pas encore validée par Charles.
  Garder ces besoins sans IA (outils classiques) ou les laisser de côté : à Charles.
- **I10. Pinceaux Photoshop (.abr)** : les créateurs de livrées en utilisent-ils ? À demander (sondage de l'inventaire).
- **I12. Brillance par `base_texture_override`** : remplacer la texture de base d'une pièce par une livrée, pour régler la
  brillance par sa transparence, marche-t-il sur toutes les cabines, et sans casser l'aspect d'origine ? **À tester en
  jeu.** Source : documentation officielle SCS (`accessory_paint_job_data`), relayée par la session principale.
- **I11. Noms** (PROPOSITION) : ne donner à aucune fonction de l'Atelier le nom d'un produit Adobe (« Substance »,
  « Painter »…), pour rester clair sur ce qui est repris d'ArtCraft et ce qui n'est qu'inspiré.

## 7. Relectures

Relu le 10 décembre :

- **Session principale** : correction du brief — le jeu n'ajoute **pas** de saleté (Charles : « les salissures, il y en a
  pas ») ; apport de la documentation SCS (dosage par la transparence en aérographe, masque de couleurs, métallisé
  « flipflake », brillance par `base_texture_override`). Points 2.2 à 2.5, lignes d'usure et de cuisson, I1, I4, I12
  réécrits.
- **`ux-researcher`** : « Rendre raccordable », « Rendu », « Tampon de duplication » et « Occlusion » reclassés ; trois
  besoins oubliés ajoutés au point 4 ; phrases trop affirmatives ramenées à des hypothèses. Sa proposition : valider les
  besoins avec 5 à 8 créateurs avant que Charles classe.
- **`gardien-brief-app`** : CONFORME avec trois écarts, corrigés — préréglage « ETS2 » (ATS plus tard), statut « partiel »
  unique pour les préréglages d'export, n° 7 signalé comme idée propre au jeu.
