# Atelier livrée : outils, menus, panneaux et affichages de VectorCraft, PhotoCraft et TextureCraft

**Statut : relevé fait à la demande de Charles (10 décembre 2026). Rien n'est classé ni décidé ici.**

> « Une seconde sous-tâche, que tu m'appelles outil. Le listing de tous les outils que les applis proposent. Et aussi tous les affichages, affichage, outils, comme on a vu sur les panneaux, pour vraiment avoir tous les détails. » (Charles)

Date : 10 décembre 2026. Relevé **en lisant le code source** ; rien n'a été compilé ni lancé. Versions lues : `vectorcraft` @ `f12c652` (plus récente que les `3279b9d` de l'inventaire), `photocraft` @ `5353054` (inventaire : `e4ffb9b`), `texturecraft` @ `e29ea4d`.

## Comment lire les tableaux

- **Livrée ?** renvoie au niveau 1 / 2 / 3 de la PROPOSITION `atelier-applis-artcraft.md` (point 3), quand la fonction y est nommée ; sinon « non classé ». La correspondance est faite **par le nom** : à vérifier ligne par ligne avant de s'en servir pour décider.
- **Interface figée ?** dit à quoi l'élément correspond dans l'écran figé de l'Atelier (`REFERENTIEL-UI.md` § 18, branche `claude/atelier-interface-277916` @ `d265f2e`). « non » = pas trouvé sous ce nom ; « ? » = rapprochement approximatif. Être dans l'écran figé ne veut pas dire « relié à un moteur ».
- **Français** : celui du dépôt quand il existe ; « — » = aucune traduction pour ce texte ; « à vérifier » = pas lisible dans les clones (le français de PhotoCraft est dans le dépôt séparé `storytold/craft-i18n`, non cloné).
- **Raccourci** : écrit pour Windows (« Cmd » du code = Ctrl). Case vide = aucun raccourci trouvé là où on a cherché.
- **Menus** : un sous-menu est écrit « Menu › Sous-menu ». Les listes fabriquées pendant l'exécution (fichiers récents, extensions, bibliothèques, espaces enregistrés) ne sont pas toutes dépliées.
- **Textes et réglages des panneaux / barres** : textes tirés automatiquement du fichier de code du panneau. C'est un aperçu, pas la liste exacte de l'écran ; les 14 à 18 premiers seulement (« … » = il y en a d'autres).

## Sommaire

1. [Les chiffres](#1-les-chiffres)
2. [VectorCraft (Dessin)](#2-vectorcraft-dessin)
3. [PhotoCraft (Peinture)](#3-photocraft-peinture)
4. [TextureCraft (3D)](#4-texturecraft-3d)
5. [Outils présents dans plusieurs applis](#5-outils-présents-dans-plusieurs-applis)
6. [Non classés qui pourraient servir à une livrée](#6-non-classés-qui-pourraient-servir-à-une-livrée)
7. [Ce qui reste à vérifier](#7-ce-qui-reste-à-vérifier)

## 1. Les chiffres

| | VectorCraft | PhotoCraft | TextureCraft |
|---|---|---|---|
| Outils | 112 (dont 10 d'extensions, hors barre) | 71 | 9 |
| Menus de premier niveau | 9 (+ 1 menu « VectorCraft » propre au Mac) | 9 relevés + Aide | 6 |
| Entrées de menu relevées | 563 | 673 (+ Aide) | 64 |
| Panneaux | 49 | 32 (dont la barre d'outils) | 17 |
| Espaces de travail prédéfinis | 10 | 6 | 3 modes (pas d'espaces nommés d'origine) |

## 2. VectorCraft (Dessin)

### 2.1. Outils

« Case » = position dans la barre d'outils : les outils d'une même case sont des sous-outils, le premier est montré par défaut. Les cases 29 à 31 sont des extensions, ajoutées depuis le tiroir « All Tools ». La barre simple ou avancée ne montre pas forcément toutes les cases (à vérifier). Fichiers : `crates/tools/src/catalog.rs` et `addons.rs`.

| Case (groupe) | Anglais | Français | Raccourci | Livrée ? | Interface figée ? | Source |
|---|---|---|---|---|---|---|
| 1 | Selection Tool | Outil Sélection | V | niveau 1 | Sélection (V) | tools/src/catalog.rs |
| 2 | Direct Selection Tool | Outil Sélection directe | A | niveau 1 | Sélection directe (A) | tools/src/catalog.rs |
| 2 | Group Selection Tool | Outil Sélection directe progressive |  | non classé | non | tools/src/catalog.rs |
| 2 | Select by Path Tool | — |  | non classé | non | tools/src/catalog.rs |
| 3 | Magic Wand Tool | Outil Baguette magique | Y | non classé | Baguette magique (W) | tools/src/catalog.rs |
| 4 | Lasso Tool | Outil Lasso | Q | non classé | Lasso (L) | tools/src/catalog.rs |
| 4 | Enclosing Lasso Tool | Outil Lasso englobant |  | non classé | non | tools/src/catalog.rs |
| 4 | Polygonal Lasso Tool | Outil Lasso polygonal |  | non classé | non | tools/src/catalog.rs |
| 5 | Pen Tool | Outil Plume | P | niveau 1 | Plume (P) | tools/src/catalog.rs |
| 5 | Add Anchor Point Tool | Outil Ajout de point d’ancrage | + | non classé | non | tools/src/catalog.rs |
| 5 | Delete Anchor Point Tool | Outil Suppression de point d’ancrage | - | non classé | non | tools/src/catalog.rs |
| 5 | Anchor Point Tool | Outil Point d’ancrage | Shift+C | non classé | non | tools/src/catalog.rs |
| 5 | Quick Pen Tool | Outil Plume rapide | Alt+P | non classé | non | tools/src/catalog.rs |
| 5 | Smart Pen Tool | Outil Plume intelligente |  | non classé | non | tools/src/catalog.rs |
| 6 | Curvature Tool | Outil Courbure | Shift+~ | non classé | non | tools/src/catalog.rs |
| 7 | Type Tool | Outil Texte | T | niveau 1 | Texte (T) | tools/src/catalog.rs |
| 7 | Area Type Tool | Outil Texte captif |  | non classé | non | tools/src/catalog.rs |
| 7 | Type on a Path Tool | Outil Texte curviligne |  | niveau 2 | non | tools/src/catalog.rs |
| 7 | Vertical Type Tool | Outil Texte vertical |  | non classé | non | tools/src/catalog.rs |
| 7 | Vertical Area Type Tool | Outil Texte captif vertical |  | non classé | non | tools/src/catalog.rs |
| 7 | Vertical Type on a Path Tool | Outil Texte curviligne vertical |  | niveau 3 | non | tools/src/catalog.rs |
| 7 | Touch Type Tool | Outil Retouche de texte | Shift+T | non classé | non | tools/src/catalog.rs |
| 8 | Line Segment Tool | Outil Trait | \ | niveau 1 | Formes (M) | tools/src/catalog.rs |
| 8 | Arc Tool | Outil Arc |  | non classé | non | tools/src/catalog.rs |
| 8 | Three-Point Arc Tool | Outil Arc par trois points |  | non classé | non | tools/src/catalog.rs |
| 8 | Spiral Tool | Outil Spirale |  | non classé | non | tools/src/catalog.rs |
| 8 | Rectangular Grid Tool | Outil Grille rectangulaire |  | non classé | non | tools/src/catalog.rs |
| 8 | Polar Grid Tool | Outil Grille à coordonnées polaires |  | non classé | non | tools/src/catalog.rs |
| 9 | Rectangle Tool | Outil Rectangle | M | niveau 1 | Formes (M) | tools/src/catalog.rs |
| 9 | Rounded Rectangle Tool | Outil Rectangle arrondi |  | niveau 1 | non | tools/src/catalog.rs |
| 9 | Ellipse Tool | Outil Ellipse | L | niveau 1 | Formes (M) | tools/src/catalog.rs |
| 9 | Circle Tool | Outil Cercle |  | non classé | non | tools/src/catalog.rs |
| 9 | Curvature Circle Tool | Outil Cercle de courbure |  | non classé | non | tools/src/catalog.rs |
| 9 | Polygon Tool | Outil Polygone |  | niveau 1 | Formes (M) | tools/src/catalog.rs |
| 9 | Star Tool | Outil Étoile |  | niveau 1 | Formes (M) | tools/src/catalog.rs |
| 9 | Flare Tool | Outil Halo |  | non classé | non | tools/src/catalog.rs |
| 10 | Paintbrush Tool | Outil Pinceau | B | niveau 2 | Pinceau (B) | tools/src/catalog.rs |
| 10 | Blob Brush Tool | Outil Forme de tache | Shift+B | niveau 2 | non | tools/src/catalog.rs |
| 11 | Shaper Tool | Outil Shaper | Shift+N | non classé | non | tools/src/catalog.rs |
| 11 | Pencil Tool | Outil Crayon | N | non classé | Crayon (N) | tools/src/catalog.rs |
| 11 | Smooth Tool | Outil Arrondi |  | non classé | non | tools/src/catalog.rs |
| 11 | Path Eraser Tool | Outil Gomme de tracé |  | non classé | non | tools/src/catalog.rs |
| 11 | Join Tool | Outil Jonction |  | non classé | non | tools/src/catalog.rs |
| 12 | Eraser Tool | Outil Gomme | Shift+E | non classé | Gomme (E) | tools/src/catalog.rs |
| 12 | Scissors Tool | Outil Ciseaux | C | non classé | non | tools/src/catalog.rs |
| 12 | Knife | Cutter |  | non classé | non | tools/src/catalog.rs |
| 12 | Trim at Crossings Tool | Outil Rogner aux croisements |  | non classé | non | tools/src/catalog.rs |
| 12 | Mirror & Cut Tool | Outil Symétrie et découpe |  | non classé | non | tools/src/catalog.rs |
| 12 | Line Cut Tool | Outil Coupe de ligne |  | non classé | non | tools/src/catalog.rs |
| 12 | Rectangle Cut Tool | Outil Découpe rectangulaire |  | non classé | non | tools/src/catalog.rs |
| 13 | Rotate Tool | Outil Rotation | R | niveau 1 | non | tools/src/catalog.rs |
| 13 | Reflect Tool | Outil Miroir | O | niveau 1 | non | tools/src/catalog.rs |
| 14 | Scale Tool | Outil Mise à l’échelle | S | niveau 1 | non | tools/src/catalog.rs |
| 14 | Shear Tool | Outil Cisaillement |  | non classé | non | tools/src/catalog.rs |
| 14 | Reshape Tool | Outil Modelage |  | non classé | non | tools/src/catalog.rs |
| 15 | Width Tool | Outil Largeur | Shift+W | niveau 2 | non | tools/src/catalog.rs |
| 15 | Warp Tool | Outil Déformation | Shift+R | non classé | non | tools/src/catalog.rs |
| 15 | Twirl Tool | Outil Tourbillon |  | non classé | non | tools/src/catalog.rs |
| 15 | Pucker Tool | Outil Contraction |  | non classé | non | tools/src/catalog.rs |
| 15 | Bloat Tool | Outil Dilatation |  | non classé | non | tools/src/catalog.rs |
| 15 | Scallop Tool | Outil Feston |  | non classé | non | tools/src/catalog.rs |
| 15 | Crystallize Tool | Outil Cristallisation |  | non classé | non | tools/src/catalog.rs |
| 15 | Wrinkle Tool | Outil Fronces |  | non classé | non | tools/src/catalog.rs |
| 16 | Free Transform Tool | Outil Transformation manuelle | E | non classé | non | tools/src/catalog.rs |
| 16 | Puppet Warp Tool | Outil Déformation de la marionnette |  | non classé | non | tools/src/catalog.rs |
| 17 | Shape Builder Tool | Outil Concepteur de forme | Shift+M | niveau 2 | non | tools/src/catalog.rs |
| 17 | Live Paint Bucket | Pot de peinture dynamique | K | niveau 2 | non | tools/src/catalog.rs |
| 17 | Fill Area Tool | Outil Remplir la zone |  | non classé | non | tools/src/catalog.rs |
| 17 | Live Paint Selection Tool | Outil Sélection de peinture dynamique | Shift+L | niveau 2 | non | tools/src/catalog.rs |
| 18 | Perspective Grid Tool | Outil Grille de perspective | Shift+P | niveau 3 | non | tools/src/catalog.rs |
| 18 | Perspective Selection Tool | Outil Sélection d’une perspective | Shift+V | niveau 3 | non | tools/src/catalog.rs |
| 19 | Mesh Tool | Outil Maillage | U | non classé | non | tools/src/catalog.rs |
| 20 | Gradient Tool | Outil Dégradé de couleurs | G | niveau 1 | Dégradé (D) | tools/src/catalog.rs |
| 21 | Eyedropper Tool | Outil Pipette | I | niveau 1 | Pipette (I) | tools/src/catalog.rs |
| 21 | Measure Tool | Outil Mesure |  | non classé | non | tools/src/catalog.rs |
| 22 | Blend Tool | Outil Dégradé de formes | W | niveau 2 | non | tools/src/catalog.rs |
| 22 | Objects on Path Tool | Outil Objets sur tracé |  | non classé | non | tools/src/catalog.rs |
| 23 | Dimension Tool | Outil Cotation |  | niveau 3 | non | tools/src/catalog.rs |
| 24 | Symbol Sprayer Tool | Outil Pulvérisation de symboles | Shift+S | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Shifter Tool | Outil Glissement de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Scruncher Tool | Outil Espacement de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Sizer Tool | Outil Redimensionnement de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Spinner Tool | Outil Rotation de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Stainer Tool | Outil Coloration de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Screener Tool | Outil Transparence de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 24 | Symbol Styler Tool | Outil Stylisation de symboles |  | niveau 2 | non | tools/src/catalog.rs |
| 25 | Column Graph Tool | Outil Graphe à barres verticales | J | niveau 3 | non | tools/src/catalog.rs |
| 25 | Stacked Column Graph Tool | Outil Graphe à barres verticales empilées |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Bar Graph Tool | Outil Graphe à barres |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Stacked Bar Graph Tool | Outil Graphe à barres empilées |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Line Graph Tool | Outil Graphe linéaire |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Area Graph Tool | Outil Graphe à couches |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Scatter Graph Tool | Outil Graphe à nuage de points |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Pie Graph Tool | Outil Graphe sectoriel |  | niveau 3 | non | tools/src/catalog.rs |
| 25 | Radar Graph Tool | Outil Graphe radar |  | niveau 3 | non | tools/src/catalog.rs |
| 26 | Artboard Tool | Outil Plan de travail | Shift+O | non classé | non | tools/src/catalog.rs |
| 26 | Slice Tool | Outil Tranche | Shift+K | niveau 3 | non | tools/src/catalog.rs |
| 26 | Slice Selection Tool | Outil Sélection de tranche |  | niveau 3 | non | tools/src/catalog.rs |
| 27 | Hand Tool | Outil Main | H | non classé | Main (H) | tools/src/catalog.rs |
| 27 | Rotate View Tool | Outil Faire pivoter l’affichage | Shift+H | non classé | non | tools/src/catalog.rs |
| 27 | Print Tiling Tool | Outil Limites d’impression |  | niveau 3 | non | tools/src/catalog.rs |
| 28 | Zoom Tool | Outil Zoom | Z | non classé | Zoom (Z) | tools/src/catalog.rs |
| 29 | Anchor Eraser Brush | Pinceau effaceur de points d’ancrage |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Extend Path Tool | Outil Prolonger le tracé |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Measure & Inspect Tool | Outil Mesurer et inspecter |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Parametric Shape Tool | Outil Forme paramétrique |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Corner Tool | Outil Angles |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Slide Anchor Along Path | Faire glisser le point d’ancrage le long du tracé |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Shared Edge Merge Tool | Outil Fusion d’arête partagée |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 29 | Tangent Circle Tool | Outil Cercle tangent |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 30 | Contour Tool | Outil Pourtour |  | non classé | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |
| 31 | 3D Box Tool | Outil Boîte 3D |  | niveau 3 | non | tools/src/addons.rs (hors barre : tiroir « All Tools ») |


### 2.2. Options des outils et bandeau de contrôle

- Le **bandeau de contrôle** (`ui-egui/src/chrome/control_bar.rs`) change selon la **sélection**, pas selon l'outil : points d'ancrage (convertir en angle ou en courbe, supprimer, relier, couper), rayon des coins, fond et contour, épaisseur du contour, opacité, style graphique, recoloration, caractère (texte), isolation et symboles, magnétisme (repères commentés, point, grille, pixel, glyphe, guides d'alignement, tangente, perpendiculaire).
- **Rectangle, Ellipse, Rectangle arrondi, Polygone, Étoile** : un simple clic sur la toile ouvre leur fenêtre de dimensions (`dialogs/tools.rs`).
- Un **double-clic sur le bouton de l'outil** ouvre ses options (`toolbar.rs`, `open_options`) : Ligne, Arc, grilles, outils de sélection (fenêtre Déplacer), Rotation, Miroir, Échelle, Cisaillement, Main (ajuste le plan de travail), Zoom (100 %), Crayon, Pinceau, Lissage, Forme de tache, Gomme, Concepteur de forme, Objets sur tracé, Pipette, Dégradé, Baguette, Transitions, Plan de travail, Cotation, entre autres.
- Le détail champ par champ des réglages de chaque outil (taille, tolérance, lissage…) : **à vérifier** (dispersé dans `ui-egui/src/dialogs/`).

### 2.3. Menus

| Menu / sous-menu | Anglais | Français | Raccourci | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| VectorCraft | Automatic | Automatique |  | non classé | non |
| VectorCraft | About VectorCraft | À propos de VectorCraft |  | non classé | non |
| VectorCraft | Join Our Discord | Rejoignez notre Discord |  | non classé | non |
| File | New… | Nouveau… | Ctrl+N | non classé | Fichier › Nouveau projet |
| File | New from Template… | Nouveau d’après un modèle… | Ctrl+Shift+N | non classé | non |
| File | Open… | Ouvrir… | Ctrl+O | non classé | Fichier › Ouvrir un projet |
| File › Open Recent Files | Recent File | Fichier récent |  | non classé | non |
| File › Open Recent Files | Clear Recent Files | Effacer les fichiers récents |  | non classé | non |
| File | Show in Folder | Afficher dans le dossier |  | non classé | non |
| File | Close | Fermer | Ctrl+W | non classé | non |
| File | Close All | Tout fermer | Ctrl+Alt+W | non classé | non |
| File | Save | Enregistrer | Ctrl+S | non classé | Fichier › Enregistrer |
| File | Save As… | Enregistrer sous… | Ctrl+Shift+S | non classé | non |
| File | Save a Copy… | Enregistrer une copie… | Ctrl+Alt+S | non classé | non |
| File | Save as Template… | Enregistrer comme modèle… |  | non classé | non |
| File | Save as PDF… | Enregistrer au format PDF… |  | non classé | non |
| File | Save for Office Documents… | Enregistrer pour Microsoft Office… |  | non classé | non |
| File | Revert | Version précédente | F12 | non classé | non |
| File | Place… | Importer… | Ctrl+Shift+P | niveau 1 | Fichier › Importer un logo |
| File › Export | Export for Screens… | Exporter pour les écrans… | Ctrl+Alt+E | niveau 3 | non |
| File › Export | Export As… | Exporter sous… |  | non classé | non |
| File › Export | Export As SVG… | Exporter au format SVG… |  | non classé | non |
| File › Export | Export As PNG… | Exporter au format PNG… |  | non classé | non |
| File › Export | Save for Web (Legacy)… | Enregistrer pour le web (hérité)… | Ctrl+Alt+Shift+S | non classé | non |
| File | Export Selection… | Exporter la sélection… |  | non classé | non |
| File | Package… | Assembler… | Ctrl+Alt+Shift+P | non classé | non |
| File | Document Setup… | Format de document… | Ctrl+Alt+P | non classé | non |
| File › Document Color Mode | CMYK Color | Couleur CMJN |  | non classé | non |
| File › Document Color Mode | RGB Color | Couleur RVB |  | non classé | non |
| File | File Info… | Informations sur le fichier… | Ctrl+Alt+Shift+I | non classé | non |
| File | Print… | Imprimer… | Ctrl+P | niveau 3 | non |
| File | Cut… | — |  | niveau 3 | non |
| File | Exit | Quitter | Ctrl+Q | non classé | non |
| Edit | Undo | Annuler | Ctrl+Z | niveau 1 | Édition › Annuler |
| Edit | Redo | Rétablir | Ctrl+Shift+Z | niveau 1 | Édition › Rétablir |
| Edit | Cut | Couper | Ctrl+X | non classé | Édition › Couper |
| Edit | Copy | Copier | Ctrl+C | non classé | Édition › Copier |
| Edit | Paste | Coller | Ctrl+V | non classé | Édition › Coller |
| Edit | Paste in Front | Coller devant | Ctrl+F | non classé | non |
| Edit | Paste in Back | Coller derrière | Ctrl+B | non classé | non |
| Edit | Paste in Place | Coller sur place | Ctrl+Shift+V | non classé | non |
| Edit | Paste on All Artboards | Coller dans tous les plans de travail | Ctrl+Alt+Shift+V | non classé | non |
| Edit | Paste without Formatting | Coller sans mise en forme | Ctrl+Alt+V | non classé | non |
| Edit | Clear | Effacer | Delete | non classé | non |
| Edit | Find and Replace… | Rechercher et remplacer… |  | non classé | non |
| Edit | Find Next | Rechercher le suivant |  | non classé | non |
| Edit › Spelling | Auto Spell Check | Vérification orthographique automatique |  | non classé | non |
| Edit › Spelling | Check Spelling… | Vérifier l’orthographe… |  | non classé | non |
| Edit | Edit Custom Dictionary… | Modifier le dictionnaire personnalisé… |  | non classé | non |
| Edit › Edit Colors | Recolor Artwork… | Redéfinir les couleurs de l’illustration… |  | niveau 2 | non |
| Edit › Edit Colors › Recolor with Preset | 1 Color Job… | Travail en 1 couleur… |  | non classé | non |
| Edit › Edit Colors › Recolor with Preset | 2 Color Job… | Travail en 2 couleurs… |  | non classé | non |
| Edit › Edit Colors › Recolor with Preset | 3 Color Job… | Travail en 3 couleurs… |  | non classé | non |
| Edit › Edit Colors › Recolor with Preset | Color Library… | Bibliothèque de couleurs… |  | non classé | non |
| Edit › Edit Colors | Adjust Color Balance… | Régler la balance des couleurs… |  | non classé | non |
| Edit › Edit Colors | Blend Front to Back | Dégradé de l’avant vers l’arrière |  | non classé | non |
| Edit › Edit Colors | Blend Horizontally | Dégradé horizontal |  | non classé | non |
| Edit › Edit Colors | Blend Vertically | Dégradé vertical |  | non classé | non |
| Edit › Edit Colors | Convert to CMYK | Convertir en CMJN |  | non classé | non |
| Edit › Edit Colors | Convert to Grayscale | Convertir en niveaux de gris |  | non classé | non |
| Edit › Edit Colors | Convert to Indexed Color… | Convertir en couleurs indexées… |  | non classé | non |
| Edit › Edit Colors | Convert to RGB | Convertir en RVB |  | non classé | non |
| Edit › Edit Colors | Invert Colors | Inverser les couleurs |  | non classé | non |
| Edit › Edit Colors | Overprint Black… | Surimpression du noir… |  | non classé | non |
| Edit › Edit Colors | Saturate… | Saturation… |  | non classé | non |
| Edit | Edit Original | Modifier l’original |  | non classé | non |
| Edit | Transparency Flattener Presets… | Paramètres prédéfinis d’aplatissement des transparences… |  | niveau 3 | non |
| Edit | Print Presets… | Paramètres prédéfinis d’impression… |  | niveau 3 | non |
| Edit | PDF Presets… | Paramètres prédéfinis PDF… |  | non classé | non |
| Edit | Tracing Presets… | Paramètres prédéfinis de vectorisation… |  | non classé | non |
| Edit | Perspective Grid Presets… | Paramètres prédéfinis de grille de perspective… |  | niveau 3 | non |
| Edit | Color Settings… | Paramètres de couleur… | Ctrl+Shift+K | non classé | non |
| Edit | Assign Profile… | Attribuer un profil… |  | non classé | non |
| Edit | Refresh Monitor Profile | Actualiser le profil du moniteur |  | non classé | non |
| Edit | Keyboard Shortcuts… | Raccourcis clavier… | Ctrl+Alt+Shift+K | non classé | non |
| Edit | Preferences… | Préférences… | Ctrl+K | non classé | Édition › Préférences |
| Object › Transform | Transform Again | Répéter la transformation | Ctrl+D | non classé | non |
| Object › Transform | Move… | Déplacer… | Ctrl+Shift+M | niveau 1 | non |
| Object › Transform | Rotate… | Rotation… |  | niveau 1 | non |
| Object › Transform | Reflect… | Miroir… |  | niveau 1 | Objet › Refléter |
| Object › Transform | Scale… | Mise à l’échelle… |  | niveau 1 | non |
| Object › Transform | Shear… | Cisaillement… |  | non classé | non |
| Object › Transform | Transform Each… | Transformation répartie… | Ctrl+Alt+Shift+D | non classé | non |
| Object › Transform | Step and Repeat… | — |  | non classé | non |
| Object › Transform | Reset Bounding Box | Réinitialiser le cadre de sélection |  | non classé | non |
| Object › Transform | Rotate Bounding Box… | Faire pivoter le cadre de sélection… |  | non classé | non |
| Object › Arrange | Bring to Front | Premier plan | Ctrl+Shift+] | non classé | non |
| Object › Arrange | Bring Forward | En avant | Ctrl+] | non classé | non |
| Object › Arrange | Send Backward | En arrière | Ctrl+[ | non classé | non |
| Object › Arrange | Send to Back | Arrière-plan | Ctrl+Shift+[ | non classé | non |
| Object › Arrange | Send to Current Layer | Envoyer sur le calque actif |  | non classé | non |
| Object › Align | Horizontal Align Left | Alignement horizontal à gauche |  | niveau 1 | Objet › Aligner |
| Object › Align | Horizontal Align Center | Alignement horizontal au centre |  | niveau 1 | Objet › Aligner |
| Object › Align | Horizontal Align Right | Alignement horizontal à droite |  | niveau 1 | Objet › Aligner |
| Object › Align | Horizontal & Vertical Align Center | Alignement horizontal et vertical au centre |  | niveau 1 | Objet › Aligner |
| Object › Align | Vertical Align Top | Alignement vertical en haut |  | niveau 1 | Objet › Aligner |
| Object › Align | Vertical Align Center | Alignement vertical au centre |  | niveau 1 | Objet › Aligner |
| Object › Align | Vertical Align Bottom | Alignement vertical en bas |  | niveau 1 | Objet › Aligner |
| Object › Align | Align to Selection | Aligner sur la sélection |  | niveau 1 | non |
| Object › Align | Align to Key Object | Aligner sur l’objet clé |  | niveau 1 | non |
| Object › Align | Align to Artboard | Aligner sur le plan de travail |  | niveau 1 | non |
| Object › Distribute | Horizontal Distribute Left | Répartition horizontale à gauche |  | niveau 1 | non |
| Object › Distribute | Horizontal Distribute Center | Répartition horizontale au centre |  | niveau 1 | non |
| Object › Distribute | Horizontal Distribute Right | Répartition horizontale à droite |  | niveau 1 | non |
| Object › Distribute | Vertical Distribute Top | Répartition verticale en haut |  | niveau 1 | non |
| Object › Distribute | Vertical Distribute Center | Répartition verticale au centre |  | niveau 1 | non |
| Object › Distribute | Vertical Distribute Bottom | Répartition verticale en bas |  | niveau 1 | non |
| Object › Distribute | Horizontal Distribute Space | Répartition horizontale de l’espacement |  | niveau 1 | non |
| Object › Distribute | Vertical Distribute Space | Répartition verticale de l’espacement |  | niveau 1 | non |
| Object | Group | Associer | Ctrl+G | niveau 1 | Objet › Grouper |
| Object | Ungroup | Dissocier | Ctrl+Shift+G | niveau 1 | Objet › Dissocier |
| Object › Lock | Selection | Sélection | Ctrl+2 | non classé | non |
| Object › Lock | All Artwork Above | Toute l’illustration au-dessus |  | non classé | non |
| Object › Lock | Other Layers | Autres calques |  | non classé | non |
| Object | Unlock All | Tout déverrouiller | Ctrl+Alt+2 | non classé | non |
| Object › Hide | Selection | Sélection | Ctrl+3 | non classé | non |
| Object › Hide | All Artwork Above | Toute l’illustration au-dessus |  | non classé | non |
| Object › Hide | Other Layers | Autres calques |  | non classé | non |
| Object › Hide | Unselected Artwork | Illustration non sélectionnée | Ctrl+Alt+Shift+3 | non classé | non |
| Object | Show All | Tout afficher | Ctrl+Alt+3 | non classé | non |
| Object | Expand… | Décomposer… |  | non classé | non |
| Object | Expand Appearance | Décomposer l’aspect |  | non classé | non |
| Object | Crop Image | Recadrer l’image |  | non classé | non |
| Object | Rasterize… | Pixelliser… |  | non classé | non |
| Object | Create Gradient Mesh… | Créer un filet de dégradé… |  | non classé | non |
| Object | Create Object Mosaic… | Créer une mosaïque d’objets… |  | non classé | non |
| Object | Vector Halftone… | Trame de demi-teintes vectorielle… |  | non classé | non |
| Object | Create Trim Marks | Créer des traits de coupe |  | non classé | non |
| Object › Cutting | Add Registration Marks | — |  | non classé | non |
| Object | Flatten Transparency… | Aplatir la transparence… |  | niveau 3 | non |
| Object | Make Pixel Perfect | Aligner sur les pixels |  | non classé | non |
| Object › Slice | Make | Créer |  | niveau 3 | non |
| Object › Slice | Release | Annuler |  | niveau 3 | non |
| Object › Slice | Create from Guides | Créer à partir des repères |  | niveau 3 | non |
| Object › Slice | Create from Selection | Créer à partir de la sélection |  | niveau 3 | non |
| Object › Slice | Duplicate Slice | Dupliquer la tranche |  | niveau 3 | non |
| Object › Slice | Combine Slices | Combiner les tranches |  | niveau 3 | non |
| Object › Slice | Divide Slices… | Diviser les tranches… |  | niveau 3 | non |
| Object › Slice | Delete All | Tout supprimer |  | niveau 3 | non |
| Object › Slice | Slice Options… | Options de tranche… |  | niveau 3 | non |
| Object › Slice | Clip to Artboard | Écrêter au plan de travail |  | niveau 3 | non |
| Object › Path | Join | Joindre | Ctrl+J | non classé | non |
| Object › Path | Average… | Alignement… | Ctrl+Alt+J | non classé | non |
| Object › Path | Average & Join… | Alignement et jonction… | Ctrl+Alt+Shift+J | non classé | non |
| Object › Path | Outline Stroke | Vectoriser le contour |  | non classé | non |
| Object › Path | Offset Path… | Décalage… |  | niveau 1 | Objet › Décalage de tracé |
| Object › Path | Reverse Path Direction | Inverser le sens du tracé |  | non classé | non |
| Object › Path | Simplify… | Simplifier… |  | non classé | non |
| Object › Path | Smooth… | Lisser… |  | non classé | non |
| Object › Path | Add Anchor Points | Ajouter des points d’ancrage |  | non classé | non |
| Object › Path | Remove Anchor Points | Supprimer les points d’ancrage |  | non classé | non |
| Object › Path | Divide Objects Below | Diviser les objets inférieurs |  | non classé | non |
| Object › Path | Split Into Grid… | Découper en grille… |  | non classé | non |
| Object › Path | Clean Up… | Nettoyer… |  | non classé | non |
| Object › Shape | Convert to Shape | Convertir en forme |  | non classé | non |
| Object › Shape | Expand Shape | Décomposer la forme |  | non classé | non |
| Object › Pattern | Make | Créer |  | non classé | non |
| Object › Pattern | Edit Pattern | Modifier le motif | Ctrl+Shift+F8 | non classé | non |
| Object › Pattern | Tile Edge Color… | Couleur du bord du carreau… |  | non classé | non |
| Object › Repeat | Radial | Radial |  | non classé | non |
| Object › Repeat | Grid | Grille |  | non classé | non |
| Object › Repeat | Mirror | Symétrie |  | non classé | non |
| Object › Repeat | Release | Annuler |  | non classé | non |
| Object › Repeat | Options… | Options… |  | non classé | non |
| Object › Intertwine | Make | Créer |  | non classé | non |
| Object › Intertwine | Edit | Édition |  | non classé | non |
| Object › Intertwine | Release | Annuler |  | non classé | non |
| Object › Objects on Path | Attach | Attacher |  | non classé | non |
| Object › Objects on Path | Expand | Décomposer |  | non classé | non |
| Object › Blend | Make | Créer | Ctrl+Alt+B | niveau 2 | non |
| Object › Blend | Release | Annuler | Ctrl+Alt+Shift+B | niveau 2 | non |
| Object › Blend | Blend Options… | Options de dégradé de formes… |  | niveau 2 | non |
| Object › Blend | Expand | Décomposer |  | niveau 2 | non |
| Object › Blend | Replace Spine | Remplacer la dorsale |  | niveau 2 | non |
| Object › Blend | Reverse Spine | Inverser la dorsale |  | niveau 2 | non |
| Object › Blend | Reverse Front to Back | Inverser l’avant et l’arrière |  | niveau 2 | non |
| Object › Envelope Distort | Make with Warp… | Créer avec une déformation… | Ctrl+Alt+Shift+W | niveau 2 | non |
| Object › Envelope Distort | Reset with Warp… | Réinitialiser avec une déformation… |  | niveau 2 | non |
| Object › Envelope Distort | Make with Mesh… | Créer avec un filet… | Ctrl+Alt+M | niveau 2 | non |
| Object › Envelope Distort | Reset with Mesh… | Réinitialiser avec un filet… |  | niveau 2 | non |
| Object › Envelope Distort | Make with Top Object | Créer avec l’objet au premier plan | Ctrl+Alt+C | niveau 2 | non |
| Object › Envelope Distort | Release | Annuler |  | niveau 2 | non |
| Object › Envelope Distort | Envelope Options… | Options d’enveloppe… |  | niveau 2 | non |
| Object › Envelope Distort | Expand | Décomposer |  | niveau 2 | non |
| Object › Envelope Distort | Edit Contents | Modifier le contenu |  | niveau 2 | non |
| Object › Perspective | Attach to Active Plane | Associer au plan actif |  | non classé | non |
| Object › Perspective | Release with Perspective | Annuler avec la perspective |  | niveau 3 | non |
| Object › Perspective | Move Plane to Match Object | Déplacer le plan pour l’aligner sur l’objet |  | non classé | non |
| Object › Perspective | Edit Text | Modifier le texte |  | non classé | non |
| Object › Live Paint | Make | Créer | Ctrl+Alt+X | niveau 2 | non |
| Object › Live Paint | Merge | Fusionner |  | niveau 2 | non |
| Object › Live Paint | Release | Annuler |  | niveau 2 | non |
| Object › Live Paint | Gap Options… | Options d’espacement… |  | niveau 2 | non |
| Object › Live Paint | Expand | Décomposer |  | niveau 2 | non |
| Object › Image Trace | Make | Créer |  | niveau 2 | non |
| Object › Image Trace | Make and Expand | Créer et décomposer |  | niveau 2 | non |
| Object › Image Trace | Release | Annuler |  | niveau 2 | non |
| Object › Image Trace | Expand | Décomposer |  | niveau 2 | non |
| Object | Concept to Vector… | — |  | non classé | non |
| Object › Text Wrap | Make | Créer |  | non classé | non |
| Object › Text Wrap | Release | Annuler |  | non classé | non |
| Object › Text Wrap | Text Wrap Options… | Options d’habillage de texte… |  | non classé | non |
| Object › Clipping Mask | Make | Créer | Ctrl+7 | niveau 1 | Objet › Masque d’écrêtage |
| Object › Clipping Mask | Release | Annuler | Ctrl+Alt+7 | niveau 1 | non |
| Object › Clipping Mask | Edit Contents | Modifier le contenu |  | niveau 1 | non |
| Object › Clipping Mask | Edit Clipping Path | Modifier le tracé d’écrêtage |  | niveau 1 | non |
| Object › Compound Path | Make | Créer | Ctrl+8 | non classé | non |
| Object › Compound Path | Release | Annuler | Ctrl+Alt+Shift+8 | non classé | non |
| Object › Artboards | Convert to Artboards | Convertir en plans de travail |  | non classé | non |
| Object › Artboards | Rearrange All Artboards… | Réorganiser tous les plans de travail… |  | non classé | non |
| Object › Artboards | Fit to Artwork Bounds | Ajuster aux limites de l’illustration |  | non classé | non |
| Object › Artboards | Fit to Selected Art | Ajuster à l’illustration sélectionnée |  | non classé | non |
| Object › Graph | Type… | Texte… |  | niveau 3 | non |
| Object › Graph | Data… | Données… |  | niveau 3 | non |
| Object › Graph | Design… | Conception… |  | niveau 3 | non |
| Object › Graph | Column… | Colonne… |  | niveau 3 | non |
| Object › Graph | Marker… | Marqueur… |  | niveau 3 | non |
| Object › Collect for Export | As Single Asset | En une seule ressource |  | non classé | non |
| Object › Collect for Export | As Multiple Assets | En plusieurs ressources |  | non classé | non |
| Type › Recent Fonts | Recent Font | Police récente |  | non classé | non |
| Type › Size | Other… | Autre… |  | non classé | non |
| Type | Bold | Gras |  | non classé | non |
| Type | Italic | Italique |  | non classé | non |
| Type | Glyphs | Glyphes |  | non classé | non |
| Type | Convert To Area Type | Convertir en texte captif |  | non classé | non |
| Type | Convert To Point Type | Convertir en texte de point |  | non classé | non |
| Type | Area Type Options… | Options de texte captif… |  | non classé | non |
| Type › Type on a Path | Center on Top | Centrer en haut |  | non classé | non |
| Type › Type on a Path | Center on Bottom | Centrer en bas |  | non classé | non |
| Type › Type on a Path | Type on a Path Options… | Options de texte curviligne… |  | niveau 2 | non |
| Type | Dynamic Text | Texte dynamique |  | non classé | non |
| Type › Dynamic Text Presets | Circle | Cercle |  | non classé | non |
| Type › Dynamic Text Presets | Arch | Voûte |  | non classé | non |
| Type › Dynamic Text Presets | Bow | Arc |  | non classé | non |
| Type › Threaded Text | Create | Créer |  | non classé | non |
| Type › Threaded Text | Release Selection | Libérer la sélection |  | non classé | non |
| Type › Threaded Text | Remove Threading | Supprimer le chaînage |  | non classé | non |
| Type | Fit Headline | Ajuster le titre |  | non classé | non |
| Type | Find Font… | Rechercher une police… |  | non classé | non |
| Type | Composite Fonts… | Polices composites… |  | non classé | non |
| Type | Kinsoku Shori Settings… | Paramètres de kinsoku shori… |  | non classé | non |
| Type › Change Case | UPPERCASE | MAJUSCULES |  | non classé | non |
| Type › Change Case | lowercase | minuscules |  | non classé | non |
| Type › Change Case | Title Case | Majuscule à chaque mot |  | non classé | non |
| Type › Change Case | Sentence case | Majuscule en début de phrase |  | non classé | non |
| Type | Smart Punctuation… | Ponctuation typographique… |  | non classé | non |
| Type › Bullets and Numbering | Apply Bullets | Appliquer les puces |  | non classé | non |
| Type › Bullets and Numbering | Apply Numbers | Appliquer la numérotation |  | non classé | non |
| Type › Bullets and Numbering | Convert to Text | Convertir en texte |  | non classé | non |
| Type | Create Outlines | Vectoriser | Ctrl+Shift+O | niveau 1 | Objet › Vectoriser le texte |
| Type | Retype | Retaper |  | non classé | non |
| Type | Scale Text Attributes | Mettre à l’échelle les attributs de texte |  | non classé | non |
| Type | Optical Margin Alignment | Alignement optique des marges |  | non classé | non |
| Type | Fill with Placeholder Text | Remplir avec un texte de substitution |  | non classé | non |
| Type | Insert Inline Symbol | Insérer un symbole dans le texte |  | niveau 2 | non |
| Type | Show Hidden Characters | Afficher les caractères masqués | Ctrl+Alt+I | non classé | non |
| Type › Type Orientation | Horizontal | Horizontal |  | non classé | non |
| Type › Type Orientation | Vertical | Vertical |  | non classé | non |
| Select | All | Tout | Ctrl+A | non classé | Sélection › Tout sélectionner |
| Select | All on Active Artboard | Tout sur le plan de travail actif | Ctrl+Alt+A | non classé | non |
| Select | Deselect | Désélectionner | Ctrl+Shift+A | non classé | Sélection › Désélectionner |
| Select | Reselect | Resélectionner | Ctrl+6 | non classé | non |
| Select | Inverse | Inverser la sélection |  | non classé | Sélection › Inverser |
| Select | Next Object Above | Objet suivant au-dessus | Ctrl+Alt+] | non classé | non |
| Select | Next Object Below | Objet suivant au-dessous | Ctrl+Alt+[ | non classé | non |
| Select › Same | Appearance | Aspect |  | non classé | non |
| Select › Same | Appearance Attribute | Attribut d’aspect |  | non classé | non |
| Select › Same | Blending Mode | Mode de fusion |  | non classé | non |
| Select › Same | Fill & Stroke | Fond et contour |  | non classé | non |
| Select › Same | Fill Color | Couleur de fond |  | non classé | non |
| Select › Same | Opacity | Opacité |  | non classé | non |
| Select › Same | Stroke Color | Couleur du contour |  | non classé | non |
| Select › Same | Stroke Weight | Épaisseur du contour |  | non classé | non |
| Select › Same | Graphic Style | Style graphique |  | non classé | non |
| Select › Same | Shape | Forme |  | non classé | non |
| Select › Same | Symbol Instance | Instance de symbole |  | niveau 2 | non |
| Select › Same | Link Block Series | Série de blocs liés |  | non classé | non |
| Select › Same | Font Family | Famille de polices |  | non classé | non |
| Select › Same | Font Family & Style | Famille et style de police |  | non classé | non |
| Select › Same | Font Family, Style & Size | Famille, style et taille de police |  | non classé | non |
| Select › Same | Font Size | Taille de police |  | non classé | non |
| Select › Same | Text Fill Color | Couleur de fond du texte |  | non classé | non |
| Select › Same | Text Stroke Color | Couleur de contour du texte |  | non classé | non |
| Select › Same | Text Fill & Stroke Color | Couleur de fond et de contour du texte |  | non classé | non |
| Select › Object | All on Same Layers | Tout sur les mêmes calques |  | non classé | non |
| Select › Object | Direction Handles | Poignées de direction |  | non classé | non |
| Select › Object | Brush Strokes | Contours de forme |  | niveau 2 | non |
| Select › Object | Bristle Brush Strokes | Contours de forme Soies |  | niveau 2 | non |
| Select › Object | Clipping Masks | Masques d’écrêtage |  | non classé | non |
| Select › Object | Slices | Tranches |  | niveau 3 | non |
| Select › Object | Stray Points | Points isolés |  | non classé | non |
| Select › Object | Hairline Slivers… | — |  | non classé | non |
| Select › Object | Open Paths | Tracés ouverts |  | non classé | non |
| Select › Object | Not Aligned to Pixel Grid | Non aligné sur la grille de pixels |  | non classé | non |
| Select › Object | All Text Objects | Tous les objets texte |  | non classé | non |
| Select › Object | Point Text Objects | Objets texte de point |  | non classé | non |
| Select › Object | Area Text Objects | Objets texte captif |  | non classé | non |
| Select | Start Global Edit | Commencer la modification globale |  | non classé | non |
| Select | Save Selection… | Enregistrer la sélection… |  | non classé | non |
| Select | Update Selection | Mettre à jour la sélection |  | non classé | non |
| Select | Edit Selection… | Modifier la sélection… |  | non classé | non |
| Select | Saved Selection | — |  | non classé | non |
| Effect | Apply Last Effect | Appliquer le dernier effet | Ctrl+Shift+E | non classé | non |
| Effect | Last Effect… | Dernier effet… | Ctrl+Alt+Shift+E | non classé | non |
| Effect | Document Raster Effects Settings… | Paramètres des effets de pixellisation du document… |  | non classé | non |
| Effect | Refresh Deferred Effects | Actualiser les effets différés |  | non classé | non |
| Effect | Extrude & Bevel… (grisé : pas fait) | Extrusion et biseautage… |  | non classé | non |
| Effect | Revolve… (grisé : pas fait) | Révolution… |  | niveau 3 | non |
| Effect | Inflate… (grisé : pas fait) | Gonfler… |  | non classé | non |
| Effect | Rotate… (grisé : pas fait) | Rotation… |  | non classé | non |
| Effect | Materials… (grisé : pas fait) | Matières… |  | non classé | non |
| Effect | Materials… (grisé : pas fait) | Matières… |  | non classé | non |
| Effect | Effect Gallery… | Galerie d’effets… |  | non classé | non |
| Effect › 3D and Materials | Revolve… | Révolution… |  | niveau 3 | non |
| Effect › 3D and Materials | Extrude & Bevel… | Extrusion et biseautage… |  | non classé | non |
| Effect › 3D and Materials | Inflate… | Gonfler… |  | non classé | non |
| Effect › 3D and Materials | Rotate… | Rotation… |  | non classé | non |
| Effect › 3D and Materials › 3D (Classic) | Extrude & Bevel (Classic)… | Extrusion et biseautage (classique)… |  | non classé | non |
| Effect › 3D and Materials › 3D (Classic) | Revolve (Classic)… | Révolution (classique)… |  | niveau 3 | non |
| Effect › 3D and Materials › 3D (Classic) | Rotate (Classic)… | Rotation (classique)… |  | non classé | non |
| Effect › Artistic | Colored Pencil… | Crayon de couleur… |  | non classé | non |
| Effect › Artistic | Cutout… | Découpage… |  | non classé | non |
| Effect › Artistic | Dry Brush… | Pinceau sec… |  | niveau 2 | non |
| Effect › Artistic | Film Grain… | Grain photographique… |  | non classé | non |
| Effect › Artistic | Fresco… | Fresque… |  | non classé | non |
| Effect › Artistic | Neon Glow… | Néon… |  | niveau 2 | non |
| Effect › Artistic | Paint Daubs… | Empâtements… |  | non classé | non |
| Effect › Artistic | Palette Knife… | Couteau à palette… |  | non classé | non |
| Effect › Artistic | Plastic Wrap… | Emballage plastique… |  | non classé | non |
| Effect › Artistic | Poster Edges… | Bords d’affiche… |  | non classé | non |
| Effect › Artistic | Rough Pastels… | Pastels secs… |  | non classé | non |
| Effect › Artistic | Smudge Stick… | Estompe… |  | non classé | non |
| Effect › Artistic | Sponge… | Éponge… |  | non classé | non |
| Effect › Artistic | Underpainting… | Sous-peinture… |  | non classé | non |
| Effect › Artistic | Watercolor… | Aquarelle… |  | non classé | non |
| Effect › Blur | Gaussian Blur… | Flou gaussien… |  | non classé | non |
| Effect › Blur | Radial Blur… | Flou radial… |  | non classé | non |
| Effect › Blur | Smart Blur… | Flou optimisé… |  | non classé | non |
| Effect › Brush Strokes | Accented Edges… | Contours accentués… |  | non classé | non |
| Effect › Brush Strokes | Angled Strokes… | Traits obliques… |  | non classé | non |
| Effect › Brush Strokes | Crosshatch… | Croisillons… |  | non classé | non |
| Effect › Brush Strokes | Dark Strokes… | Traits sombres… |  | non classé | non |
| Effect › Brush Strokes | Ink Outlines… | Contours à l’encre… |  | non classé | non |
| Effect › Brush Strokes | Spatter… | Éclaboussures… |  | non classé | non |
| Effect › Brush Strokes | Sprayed Strokes… | Traits pulvérisés… |  | non classé | non |
| Effect › Brush Strokes | Sumi-e… | Sumi-e… |  | non classé | non |
| Effect › Color Adjustments | Brightness/Contrast… | Luminosité/contraste… |  | non classé | non |
| Effect › Color Adjustments | Curves… | Courbes… |  | non classé | non |
| Effect › Color Adjustments | Hue/Saturation… | Teinte/saturation… |  | non classé | non |
| Effect › Color Adjustments | Levels… | Niveaux… |  | non classé | non |
| Effect › Color Adjustments | Shift to Color… | Décaler vers la couleur… |  | non classé | non |
| Effect › Color Adjustments | Temperature/Tint… | Température/teinte… |  | non classé | non |
| Effect › Convert to Shape | Rectangle… | Rectangle… |  | non classé | non |
| Effect › Convert to Shape | Rounded Rectangle… | Rectangle arrondi… |  | non classé | non |
| Effect › Convert to Shape | Ellipse… | Ellipse… |  | non classé | non |
| Effect › Distort | Diffuse Glow… | Lueur diffuse… |  | niveau 2 | non |
| Effect › Distort | Glass… | Verre… |  | non classé | non |
| Effect › Distort | Ocean Ripple… | Océan… |  | non classé | non |
| Effect › Distort & Transform | Free Distort… | Distorsion manuelle… |  | non classé | non |
| Effect › Distort & Transform | Pucker & Bloat… | Contraction et dilatation… |  | non classé | non |
| Effect › Distort & Transform | Roughen… | Rugosité… |  | non classé | non |
| Effect › Distort & Transform | Transform… | Transformer… |  | non classé | non |
| Effect › Distort & Transform | Tweak… | Retoucher… |  | non classé | non |
| Effect › Distort & Transform | Twist… | Torsion… |  | non classé | non |
| Effect › Distort & Transform | Zig Zag… | Zigzag… |  | non classé | non |
| Effect › Path | Offset Path… | Décalage… |  | niveau 1 | Objet › Décalage de tracé |
| Effect › Path | Outline Object | Vectoriser l’objet |  | non classé | non |
| Effect › Path | Outline Stroke | Vectoriser le contour |  | non classé | non |
| Effect › Pathfinder | Trap… | Recouvrement… |  | non classé | non |
| Effect › Pixelate | Color Halftone… | Demi-teintes couleur… |  | non classé | non |
| Effect › Pixelate | Crystallize… | Cristallisation… |  | non classé | non |
| Effect › Pixelate | Mezzotint… | Mezzo-tinto… |  | non classé | non |
| Effect › Pixelate | Pointillize… | Pointillisme… |  | non classé | non |
| Effect › Sharpen | Unsharp Mask… | Accentuation… |  | non classé | non |
| Effect › Sketch | Bas Relief… | Bas-relief… |  | non classé | non |
| Effect › Sketch | Chalk & Charcoal… | Craie et fusain… |  | non classé | non |
| Effect › Sketch | Charcoal… | Fusain… |  | non classé | non |
| Effect › Sketch | Chrome… | Chrome… |  | non classé | non |
| Effect › Sketch | Conté Crayon… | Crayon Conté… |  | non classé | non |
| Effect › Sketch | Graphic Pen… | Plume graphique… |  | non classé | non |
| Effect › Sketch | Halftone Pattern… | Trame de demi-teintes… |  | non classé | non |
| Effect › Sketch | Note Paper… | Papier gaufré… |  | non classé | non |
| Effect › Sketch | Photocopy… | Photocopie… |  | non classé | non |
| Effect › Sketch | Plaster… | Plâtre… |  | non classé | non |
| Effect › Sketch | Reticulation… | Réticulation… |  | non classé | non |
| Effect › Sketch | Stamp… | Tampon… |  | non classé | non |
| Effect › Sketch | Torn Edges… | Bords déchirés… |  | non classé | non |
| Effect › Sketch | Water Paper… | Papier humide… |  | non classé | non |
| Effect › Stylize | Round Corners… | Arrondis… |  | non classé | non |
| Effect › Stylize | Scribble… | Gribouillage… |  | non classé | non |
| Effect › Stylize | Drop Shadow… | Ombre portée… |  | niveau 2 | non |
| Effect › Stylize | Inner Glow… | Lueur interne… |  | niveau 2 | non |
| Effect › Stylize | Outer Glow… | Lueur externe… |  | niveau 2 | non |
| Effect › Stylize | Feather… | Contour progressif… |  | non classé | Sélection › Adoucir le bord |
| Effect › Stylize | Glowing Edges… | Contour lumineux… |  | niveau 2 | non |
| Effect › Texture | Craquelure… | Craquelure… |  | non classé | non |
| Effect › Texture | Grain… | Grain… |  | non classé | non |
| Effect › Texture | Mosaic Tiles… | Effet mosaïque… |  | non classé | non |
| Effect › Texture | Patchwork… | Patchwork… |  | non classé | non |
| Effect › Texture | Stained Glass… | Vitrail… |  | non classé | non |
| Effect › Texture | Texturizer… | Placage de texture… |  | non classé | non |
| Effect › Video | De-Interlace… | Désentrelacement… |  | non classé | non |
| Effect › Video | NTSC Colors | Couleurs NTSC |  | non classé | non |
| Effect › Warp | Arc… | Arc… |  | non classé | non |
| Effect › Warp | Arc Lower… | Arc inférieur… |  | non classé | non |
| Effect › Warp | Arc Upper… | Arc supérieur… |  | non classé | non |
| Effect › Warp | Arch… | Arche… |  | non classé | non |
| Effect › Warp | Bulge… | Renflement… |  | non classé | non |
| Effect › Warp | Shell Lower… | Coquillage inférieur… |  | non classé | non |
| Effect › Warp | Shell Upper… | Coquillage supérieur… |  | non classé | non |
| Effect › Warp | Flag… | Drapeau… |  | non classé | non |
| Effect › Warp | Wave… | Vague… |  | non classé | non |
| Effect › Warp | Fish… | Poisson… |  | non classé | non |
| Effect › Warp | Rise… | Élévation… |  | non classé | non |
| Effect › Warp | Fisheye… | Fish-eye… |  | non classé | non |
| Effect › Warp | Inflate… | Gonfler… |  | non classé | non |
| Effect › Warp | Squeeze… | Compression… |  | non classé | non |
| Effect › Warp | Twist… | Torsion… |  | non classé | non |
| View | Outline | Tracés | Ctrl+Y | non classé | non |
| View | Overprint Preview | Aperçu de la surimpression | Ctrl+Alt+Shift+Y | non classé | non |
| View | Pixel Preview | Aperçu en pixels | Ctrl+Alt+Y | non classé | non |
| View | Trim View | Affichage rogné |  | non classé | non |
| View | Presentation Mode | Mode Présentation | Shift+F | non classé | non |
| View › Screen Mode | Normal Screen Mode | Mode Écran normal |  | non classé | non |
| View › Screen Mode | Full Screen Mode with Menu Bar | Mode Plein écran avec barre de menus |  | non classé | non |
| View › Screen Mode | Full Screen Mode | Mode Plein écran |  | non classé | non |
| View › Proof Setup | Working CMYK | CMJN de travail |  | non classé | non |
| View › Proof Setup | Legacy Macintosh RGB (Gamma 1.8) | RVB Macintosh hérité (gamma 1,8) |  | non classé | non |
| View › Proof Setup | Internet Standard RGB (sRGB) | RVB standard Internet (sRGB) |  | non classé | non |
| View › Proof Setup | Monitor RGB | RVB du moniteur |  | non classé | non |
| View › Proof Setup | Color blindness – Protanopia-type | Daltonisme – type protanopie |  | non classé | non |
| View › Proof Setup | Color blindness – Deuteranopia-type | Daltonisme – type deutéranopie |  | non classé | non |
| View › Proof Setup | Color blindness – Tritanopia-type | Daltonisme – type tritanopie |  | non classé | non |
| View › Proof Setup | Customize… | Personnaliser… |  | non classé | non |
| View | Proof Colors | Couleurs d’épreuve |  | non classé | non |
| View | Zoom In | Zoom avant | Ctrl+= | non classé | Affichage › Zoom avant |
| View | Zoom Out | Zoom arrière | Ctrl+- | non classé | Affichage › Zoom arrière |
| View | Fit Artboard in Window | Ajuster le plan de travail à la fenêtre | Ctrl+0 | non classé | non |
| View | Fit All in Window | Tout ajuster à la fenêtre | Ctrl+Alt+0 | non classé | non |
| View | Actual Size | Taille réelle | Ctrl+1 | non classé | Affichage › Taille réelle |
| View | Rotate View to Selection | Faire pivoter l’affichage selon la sélection |  | non classé | non |
| View | Reset Rotate View | Réinitialiser la rotation de l’affichage | Ctrl+Shift+1 | non classé | non |
| View | Hide Edges | Masquer les contours | Ctrl+H | non classé | non |
| View | Hide Artboards | Masquer les plans de travail | Ctrl+Shift+H | non classé | non |
| View | Show Print Tiling | Afficher les limites d’impression |  | niveau 3 | non |
| View | Hide Slices | Masquer les tranches |  | niveau 3 | non |
| View | Lock Slices | Verrouiller les tranches |  | niveau 3 | non |
| View | Hide Template | Masquer le modèle | Ctrl+Shift+W | non classé | non |
| View › Rulers | Show Rulers | Afficher les règles | Ctrl+R | non classé | Affichage › Règles |
| View › Rulers | Change to Global Rulers | Passer aux règles globales | Ctrl+Alt+R | non classé | non |
| View › Rulers | Show Video Rulers | Afficher les règles vidéo |  | non classé | non |
| View | Hide Bounding Box | Masquer le cadre de sélection | Ctrl+Shift+B | non classé | non |
| View | Show Transparency Grid | Afficher la grille de transparence | Ctrl+Shift+D | non classé | non |
| View | Show Missing Links | — |  | non classé | non |
| View | Hide Text Threads | Masquer les liens de texte | Ctrl+Shift+Y | non classé | non |
| View | Hide Gradient Annotator | Masquer l’annotateur de dégradé | Ctrl+Alt+G | non classé | non |
| View | Hide Corner Widget | Masquer le widget d’angle |  | non classé | non |
| View | Show Live Paint Gaps | Afficher les espaces de peinture dynamique |  | niveau 2 | non |
| View | Show Curvature Comb | — |  | non classé | non |
| View › Guides | Hide Guides | Masquer les repères | Ctrl+; | niveau 1 | non |
| View › Guides | Lock Guides | Verrouiller les repères | Ctrl+Alt+; | niveau 1 | non |
| View › Guides | Make Guides | Créer des repères | Ctrl+5 | niveau 1 | non |
| View › Guides | Release Guides | Annuler les repères | Ctrl+Alt+5 | niveau 1 | non |
| View › Guides | Clear Guides | Effacer les repères |  | niveau 1 | non |
| View | Smart Guides | Repères commentés | Ctrl+U | niveau 1 | non |
| View › Perspective Grid | Show Grid | Afficher la grille | Ctrl+Shift+I | niveau 3 | non |
| View › Perspective Grid | Show Rulers | Afficher les règles |  | niveau 3 | non |
| View › Perspective Grid | Snap to Grid | Magnétisme de la grille |  | niveau 3 | non |
| View › Perspective Grid | Lock Grid | Verrouiller la grille |  | niveau 3 | non |
| View › Perspective Grid | Lock Station Point | Verrouiller le point d’observation |  | niveau 3 | non |
| View › Perspective Grid | Define Grid… | Définir la grille… |  | niveau 3 | non |
| View › Perspective Grid | Save Grid as Preset… | Enregistrer la grille comme paramètre prédéfini… |  | niveau 3 | non |
| View | Show Grid | Afficher la grille | Ctrl+' | non classé | Affichage › Grille |
| View | Snap to Grid | Magnétisme de la grille | Ctrl+Shift+' | niveau 1 | non |
| View | Snap to Pixel | Magnétisme du pixel |  | niveau 1 | non |
| View | Snap to Point | Magnétisme du point | Ctrl+Alt+' | niveau 1 | non |
| View | Snap to Glyph | Magnétisme du glyphe |  | niveau 1 | non |
| View › Snapping | Smart Guides | Repères commentés | Ctrl+U | niveau 1 | non |
| View › Snapping | Snap to Point | Magnétisme du point | Ctrl+Alt+' | niveau 1 | non |
| View › Snapping | Snap to Grid | Magnétisme de la grille | Ctrl+Shift+' | niveau 1 | non |
| View › Snapping | Snap to Pixel | Magnétisme du pixel |  | niveau 1 | non |
| View › Snapping | Snap to Glyph | Magnétisme du glyphe |  | niveau 1 | non |
| View › Snapping | Pixel Snapping Options… | Options de magnétisme du pixel… |  | niveau 1 | non |
| View | New View… | Nouvelle vue… |  | non classé | non |
| View | Edit Views… | Modifier les vues… |  | non classé | non |
| View | Saved View | — |  | non classé | non |
| Window | New Window | Nouvelle fenêtre |  | non classé | non |
| Window › Arrange | Cascade | Cascade |  | non classé | non |
| Window › Arrange | Tile | Mosaïque |  | non classé | non |
| Window › Arrange | Tile All Vertically | Tout en mosaïque verticale |  | non classé | non |
| Window › Arrange | Tile All Horizontally | Tout en mosaïque horizontale |  | non classé | non |
| Window › Arrange | 2-Up Layout | Disposition par 2 |  | non classé | non |
| Window › Arrange | 3-Up Layout | Disposition par 3 |  | non classé | non |
| Window › Arrange | 4-Up Layout | Disposition par 4 |  | non classé | non |
| Window › Arrange | 6-Up Layout | Disposition par 6 |  | non classé | non |
| Window › Arrange | Float in Window | Flottant dans une fenêtre |  | non classé | non |
| Window › Arrange | Float All in Windows | Tout flottant dans des fenêtres |  | non classé | non |
| Window › Arrange | Consolidate All Windows | Regrouper toutes les fenêtres |  | non classé | non |
| Window | Control | Contrôle |  | non classé | non |
| Window | Help Bar | Barre d’aide |  | non classé | non |
| Window | Contextual Task Bar | Barre des tâches contextuelle |  | non classé | non |
| Window | Quick Pen Toolbar | Barre d’outils Plume rapide |  | non classé | non |
| Window | Tools | Outils |  | non classé | non |
| Window | 3D and Materials | 3D et matières |  | niveau 3 | non |
| Window | Actions | Scripts |  | non classé | non |
| Window | Align | Alignement | Shift+F7 | niveau 1 | non |
| Window | Appearance | Aspect | Shift+F6 | non classé | non |
| Window | Artboards | Plans de travail |  | non classé | non |
| Window | Asset Export | Exportation de ressources |  | non classé | non |
| Window | Attributes | Options d’objet | Ctrl+F11 | non classé | non |
| Window | Blend | Dégradé de formes |  | niveau 2 | non |
| Window | Brushes | Formes | F5 | niveau 2 | non |
| Window | Color | Couleur | F6 | niveau 1 | Panneau Couleur |
| Window | Color Guide | Guide des couleurs | Shift+F3 | non classé | non |
| Window | Color Themes | Thèmes de couleurs |  | non classé | non |
| Window | Color Wheel | Roue chromatique |  | non classé | non |
| Window | Concept to Vector | — |  | non classé | non |
| Window | CSS Properties | Propriétés CSS |  | non classé | non |
| Window | Document Info | Informations sur le document |  | non classé | non |
| Window | Flattener Preview | Aperçu de l’aplatissement |  | niveau 3 | non |
| Window | Gradient | Dégradé | Ctrl+F9 | niveau 1 | non |
| Window | Graphic Styles | Styles graphiques | Shift+F5 | non classé | non |
| Window | History | Historique |  | niveau 1 | Panneau Historique |
| Window | Image Trace | Vectorisation de l’image |  | niveau 2 | non |
| Window | Info | Informations | Ctrl+F8 | non classé | non |
| Window | Layers | Calques | F7 | niveau 1 | Panneau Calques |
| Window | Learn | Apprendre |  | non classé | non |
| Window | Libraries | Bibliothèques |  | non classé | non |
| Window | Links | Liens |  | non classé | non |
| Window | Magic Wand | Baguette magique |  | non classé | non |
| Window | Navigator | Navigation |  | non classé | non |
| Window | Pathfinder | Pathfinder | Ctrl+Shift+F9 | niveau 1 | non |
| Window | Pattern Options | Options de motif |  | non classé | non |
| Window | Properties | Propriétés |  | non classé | Panneau Propriétés |
| Window | Production Preflight | — |  | non classé | non |
| Window | Retype | Retaper |  | non classé | non |
| Window | Script Console | Console de scripts |  | non classé | non |
| Window | Separations Preview | Aperçu des séparations |  | niveau 3 | non |
| Window | Stroke | Contour | Ctrl+F10 | niveau 1 | non |
| Window | SVG Interactivity | Interactivité SVG |  | non classé | non |
| Window | Swatch Strip | — |  | non classé | non |
| Window | Swatches | Nuancier |  | niveau 1 | non |
| Window | Symbols | Symboles | Ctrl+Shift+F11 | niveau 2 | non |
| Window | Transform | Transformation | Shift+F8 | non classé | non |
| Window | Transparency | Transparence | Ctrl+Shift+F10 | non classé | non |
| Window › Type | Character | Caractère | Ctrl+T | niveau 1 | non |
| Window › Type | Character Styles | Styles de caractère |  | non classé | non |
| Window › Type | Glyphs | Glyphes |  | non classé | non |
| Window › Type | OpenType | — | Ctrl+Alt+Shift+T | non classé | non |
| Window › Type | Paragraph | Paragraphe | Ctrl+Alt+T | non classé | non |
| Window › Type | Paragraph Styles | Styles de paragraphe |  | non classé | non |
| Window › Type | Tabs | Tabulations | Ctrl+Shift+T | non classé | non |
| Window | Variables | Variables |  | niveau 3 | non |
| Help | Search Commands… | Rechercher des commandes… | Ctrl+Shift+/ | non classé | non |
| Help | Join Our Discord | Rejoignez notre Discord |  | non classé | non |
| Help | ArtCraft Website | Site web d’ArtCraft |  | non classé | non |
| Help | VectorCraft on getartcraft.com | VectorCraft sur getartcraft.com |  | non classé | non |
| Help | VectorCraft on GitHub | VectorCraft sur GitHub |  | non classé | non |
| Help | VectorCraft Help… | Aide de VectorCraft… | F1 | non classé | non |
| Help | Safe Mode… | Mode sans échec… |  | non classé | non |
| Help | Copy Troubleshooting Info | Copier les informations de dépannage |  | non classé | non |
| Help | Check for Updates… | — |  | non classé | non |
| Help | About VectorCraft | À propos de VectorCraft |  | non classé | non |


Les effets viennent de `effects/src/catalog.rs` (ceux qui agissent sur les pixels sont rangés dans les mêmes sous-menus ici, l'appli les sépare). **Sous-menus ou listes non dépliés** : Ouvrir avec, Scripts, extensions (Objet, Effet, Fenêtre), filtres SVG, réglages d'épreuve enregistrés ; Window › Workspace, Toolbars, bibliothèques (formes, styles, nuanciers, symboles) ; Type › Font, tailles de Size, caractères spéciaux / espaces / sauts à insérer, effets de Type on a Path ; View › angles de Rotate View, Perspective Grid à un, deux ou trois points. D'autres listes courtes peuvent manquer : à vérifier.

### 2.4. Panneaux

| Panneau (anglais) | Français | Raccourci | Textes et réglages relevés dans son code | Livrée ? | Interface figée ? | Source |
|---|---|---|---|---|---|---|
| 3D and Materials | 3D et matières |  | Finish the active edit first. · Plane · Extrude · Revolve · Inflate · Object type · Graphics · Quick Actions · Expand as Wireframes · Export 3D Object · Render Settings · Wireframe · Rendered · Low Quality · … | niveau 3 | non | panels/three_d.rs |
| Actions | Scripts |  | à vérifier | non classé | non | panels/actions.rs |
| Align | Alignement | Shift+F7 | Align To: · Align To · Align to Selection · Align to Key Anchor · Align to Key Object · Align to Artboard · Align Objects: · Distribute Objects: · Distribute Spacing: · Distribute Spacing · Align to Glyph Bounds · Show Options · Hide Options · Use Preview Bounds · … | niveau 1 | non | panels/align.rs |
| Appearance | Aspect | Shift+F6 | Safe Mode · Default · Add New Effect · Appearance · Clear Appearance · Reduce to Basic Appearance · Duplicate Items · Delete Items · Duplicate Stroke · Delete Stroke · Duplicate Fill · Delete Fill · Hide Stroke · Show Stroke · … | non classé | non | panels/appearance.rs |
| Artboards | Plans de travail |  | Move Artwork with Artboard · Scale Artwork with Artboard · Name: · New Artboard · Delete Artboard · Artboard Options · Rearrange All Artboards · No document · Open a document to see its artboards. · Artboards · Artboard · Rename · Duplicate Artboards · Delete Artboards · … | non classé | non | panels/artboards.rs |
| Asset Export | Exportation de ressources |  | Double-click to rename · Format: · Export Asset… · Remove Asset · Rename · Select Artwork on Canvas · Add Selected Artwork as One Asset · No document · Export Settings · Export · Remove Selected Assets · Export for Screens… · Asset Export · No assets · … | non classé | non | panels/asset_export.rs |
| Attributes | Options d’objet | Ctrl+F11 | Overprint Fill · Overprint Stroke · Don't Show Center · Show Center · Reverse Path Direction Off · Reverse Path Direction On · Reverse Path Direction · Use Non-Zero Winding Fill Rule · Use Even-Odd Fill Rule · Fill Rule · Image Map: · Browser · Open the URL in the web browser · URL: · … | non classé | non | panels/attributes.rs |
| Blend | Dégradé de formes |  | Spacing: · Distance: · Steps: · Align to Page · Align to Path · Orientation: · Ease In · Ease Out · Ease In Out · Ease Out In · Type: · Ramp: · Shift: · Auto · … | niveau 2 | non | panels/blend.rs |
| Brushes | Formes | F5 | Duplicate Brushes · Delete Brushes · Brush Options… · Duplicate Brush · Delete Brush · Remove Brush Stroke · Expand Brush Strokes · New Brush · No brushes · Brushes · Open Brush Library · Other Library… · Save Brushes… | niveau 2 | non | panels/brushes.rs |
| Character | Caractère | Ctrl+T | Character · No text selected · Snap to Glyph · Baseline · Glyph Bounds · Proximity Guides · Angular Guides · Anchor Point · Character: · Character options · Font Size · Default · Left to Right · Right to Left · … | niveau 1 | non | panels/character.rs |
| Character Styles | Styles de caractère |  | Character Styles · Paragraph Styles | non classé | non | panels/text_styles.rs |
| Color | Couleur | F6 | Fill · Stroke · No document | niveau 1 | Panneau Couleur | panels/color.rs |
| Color Guide | Guide des couleurs | Shift+F3 | None · Limit colors to swatch library · Color Guide · Save color group to Swatch panel · Save selected colors as swatches · Edit or Apply Colors · Add This Color to Swatches · Save Color Group to Swatches · No document | non classé | non | panels/color_guide.rs |
| Color Themes | Thèmes de couleurs |  | CMYK · RGB · Lab · HSB · Color Mode: · Create · My Themes · Color Themes · Save theme to My Themes · New theme from the current color · Add to Swatches · Rule: · Harmony wheel · Theme colors · … | non classé | non | panels/color_themes.rs |
| Color Wheel | Roue chromatique |  | Hue · Saturation · Brightness · Red · Green · Blue · Wheel View · Box View · Show Out-of-Gamut Colors · HSL Sliders · OKLCH Sliders · Show Harmony · Show Opacity · Show Hex Field · … | non classé | non | panels/color_wheel.rs |
| Concept to Vector | — |  | Styles · Detail · Offline styles do not use prompts · Making the Concept to Vector styles · Cancel · Generate · Insert Selected | non classé | non | panels/concept_vector.rs |
| CSS Properties | Propriétés CSS |  | No document · Export All… · Export Selected CSS… · Copy All Styles · Copy Selected Style · Notes · CSS Properties · CSS code · No CSS · No selection · Generate CSS · Absolute Position · Width and Height · Unnamed Objects · … | non classé | non | panels/css_properties.rs |
| Document Info | Informations sur le document |  | Copy · No document · None · Calligraphic Brush · Scatter Brush · Art Brush · Pattern Brush · Bristle Brush · Small · Medium · Large · On · Off · High Resolution · … | non classé | non | panels/doc_info.rs |
| Flattener Preview | Aperçu de l’aplatissement |  | No document · Refresh · Preview the document as it is now · Highlight · Overprints: · Overprints · Preset: · Flattener options · Changed since the last Refresh. · Flattener Preview · Show Options · Fit in Window · Save Transparency Flattener Preset… | niveau 3 | non | panels/flattener_preview.rs |
| Glyphs | Glyphes |  | Ligatures · Swash · Stylistic Alternates · Small Caps · Ornaments · Fractions · Figures · No fonts are available. · Double-click to replace · Glyphs · Insert Glyph · Apply Alternate · Click to replace · Double-click to insert · … | non classé | non | panels/glyphs.rs |
| Gradient | Dégradé | Ctrl+F9 | Linear Gradient · Radial Gradient · Conic Gradient · Diamond Gradient · Freeform Gradient · Type: · Type · Draw: · Draw · Points · Lines · Edit Gradient · Gradient within stroke · Gradient along stroke · … | niveau 1 | non | panels/gradient.rs |
| Graphic Styles | Styles graphiques | Shift+F5 | No document · Break Link to Graphic Style · Graphic Style Options… · Duplicate Graphic Style · Redefine Graphic Style · Graphic Styles · Open Graphic Style Library | non classé | non | panels/graphic_styles.rs |
| History | Historique |  | Open · No document · Open a document to see its history. · Create New Document from Current State · History · New Document from State · Step to This State · Clear History · Step Backward · Step Forward · Set History Limit… · History Options… | niveau 1 | Panneau Historique | panels/history.rs |
| Image Trace | Vectorisation de l’image |  | Full Tone · Automatic · Document Library · Limited · Tracing Result · Tracing Result with Outlines · Outlines · Outlines with Source Image · Source Image · Split View · Divider · View · High Color · Low Color · … | niveau 2 | non | panels/image_trace.rs |
| Info | Informations | Ctrl+F8 | Shear · Zoom · Show Options · Hide Options | non classé | non | panels/info.rs |
| Layers | Calques | F7 | New Layer… · New Sublayer… · Duplicate Selection · Delete Selection · Options for Selection… · Make/Release Clipping Mask · Exit Isolation Mode · Enter Isolation Mode · Locate Layer · Locate Object · Select Art of Highlighted Rows · Merge Selected · Flatten Artwork · Collect in New Layer · … | niveau 1 | Panneau Calques | panels/layers.rs |
| Libraries | Bibliothèques |  | Name · This library is empty · No results · Drop here to take it out of its group · Rename Group… · Delete Group · Click to apply to the selected type · Place · Apply Character Style · Add to Character Styles · Move to Group · No Group · New Group… · Rename… · … | non classé | non | panels/libraries.rs |
| Links | Liens |  | Symbols · Graph Design · Pattern · Brushes · Opacity Mask · Embedded · Links · No document · Show Link Info · No images · No matching images · Nothing matches the Show filter. · Link · Link Info · … | non classé | non | panels/links.rs |
| Magic Wand | Baguette magique |  | Tolerance: · Fill Color · Stroke Color · Stroke Weight · Opacity · Blending Mode · Show · Hide · Reset | non classé | non | panels/magic_wand.rs |
| Navigator | Navigation |  | View Artboard Contents Only · Panel Options… · No document · Open a document to navigate it. · Navigator | non classé | non | panels/navigator.rs |
| OpenType | — | Ctrl+Alt+Shift+T | Figure: · Position: · Stylistic Sets · Turn Off · Turn On · Reset OpenType Features · Standard Ligatures · Contextual Alternates · Discretionary Ligatures · Swash · Stylistic Alternates · Titling Alternates · Small Caps · Ordinals · … | non classé | non | panels/opentype.rs |
| Paragraph | Paragraphe | Ctrl+Alt+T | Paragraph: · Paragraph options · Paragraph · None · Filled Dot · Dash · Hollow Circle · Filled Square · Bullets · Numbered List · More Options · Hyphenate · Short · Medium · … | non classé | non | panels/paragraph.rs |
| Paragraph Styles | Styles de paragraphe |  | Character Styles · Paragraph Styles | non classé | non | panels/text_styles.rs |
| Pathfinder | Pathfinder | Ctrl+Shift+F9 | Select two or more objects, or a group · Shape Modes: · Expand · Expand Compound Shape · Pathfinders: · Trap… | niveau 1 | non | panels/pathfinder.rs |
| Pattern Options | Options de motif |  | Open a document to edit its patterns. · No document · Pattern Options · Name: · Tile Type: · Brick Offset: · Width: · Height: · Size Tile to Art · Move Tile with Art · H Spacing: · V Spacing: · Overlap: · Copies: · … | non classé | non | panels/pattern_options.rs |
| Production Preflight | — |  | Fonts · Text Overflow · Linked Files · Image Resolution · Missing font; fallback will be used · Text past the frame will be left out · Linked file is missing · Image resolution is below the minimum · Passed · Needs attention · Not checked · Find Font… · Relink… · Update Link · … | non classé | non | panels/preflight.rs |
| Properties | Propriétés |  | Properties · No document open · Open a document to see its properties. · Edit Clipping Path · Edit Contents · Gradient · Align · More Align options · Pathfinder · Unite · Minus Front · Intersect · Exclude · More Pathfinder options · … | non classé | Panneau Propriétés | panels/properties.rs |
| Retype | Retaper |  | Find Matching Fonts · Type your text to preview · No font matches the selected shapes. · Matching fonts · Apply Font · Reset Retype Panel · Find more font matches · Small · Medium · Large | non classé | non | panels/retype.rs |
| Script Console | Console de scripts |  | Finished · Ended with an error · Out of fuel · Ended at a host limit · Ended at a limit · Stopped · Ended by an internal fault · Clear · Copy Selected · Copy All · Script Console · Copy Line | non classé | non | panels/script_console.rs |
| Separations Preview | Aperçu des séparations |  | Overprint Preview (separations) · No document open. · CMYK · Plates · Show all plates · Hide Plate · Show Plate · Show Only This Plate · Show All Plates · RGB: · CMYK: · Intent: · Use Black Point Compensation · RGB Policy: · … | niveau 3 | non | panels/separations.rs |
| Stroke | Contour | Ctrl+F10 | Custom · Weight · Stroke Weight · Stroke options · Stroke · Stroke Options · Profile · Start arrowhead · End arrowhead · Arrowheads · Swap start and end arrowheads · Scale · Align · Flip Along · … | niveau 1 | non | panels/stroke.rs |
| SVG Interactivity | Interactivité SVG |  | Remove Selected Entry · Link JavaScript Files… · No Selection · Events · Remove Event · Clear Events | non classé | non | panels/svg_interactivity.rs |
| Swatch Strip | — |  | None · No document · Open a document to see its swatches. | non classé | non | panels/swatch_strip.rs |
| Swatches | Nuancier |  | No document · Open a document to see its swatches. · Swatches · Swatch Options… · Duplicate Swatch · Delete Swatch · Edit or Apply Color Group… · Color Group Options… · Ungroup Color Group · Spot Color · Global Process Color · Process Color · Pattern · None · … | niveau 1 | non | panels/swatches.rs |
| Symbols | Symboles | Ctrl+Shift+F11 | Edit Symbol · Replace: · Reset · Reset Transformation · Place Symbol Instance · Break Link to Symbol · Symbol Options · Delete Symbol · New Symbol · Symbols · No symbols in this document · Open Symbol Library · No unused symbols | niveau 2 | non | panels/symbols.rs |
| Tabs | Tabulations | Ctrl+Shift+T | Left-Justified Tab · Top-Justified Tab · Center-Justified Tab · Right-Justified Tab · Bottom-Justified Tab · Decimal-Justified Tab · First-line Left Indent · Left Indent · No text selected · Above Text · Position Panel Above Text · Y: · X: · Leader: · … | non classé | non | panels/tabs.rs |
| Transform | Transformation | Shift+F8 | Transform · Rotate · Shear · Vertical Shear · No document · Shape Properties: · Scale Corners · Scale Strokes & Effects · Align to Pixel Grid · Transform options · Show Options · Hide Options · Show on Shape Creation · Flip Horizontal · … | non classé | non | panels/transform.rs |
| Transparency | Transparence | Ctrl+Shift+F10 | Opacity Mask · Unlink the mask · Link the mask · Opacity mask thumbnails · Blend Mode · Opacity · Release · Make Mask · Clip · Invert Mask · Isolate Blending · Knockout Group · Opacity & Mask Define Knockout Shape · No Selection · … | non classé | non | panels/transparency.rs |
| Variables | Variables |  | Multiple objects · New Variable… · Variable Options… · Make Text Dynamic · Make Visibility Dynamic · Make Image Dynamic · Make Graph Dynamic · Unbind Variable · Delete Variable · Unlock Variables · Lock Variables · Capture Data Set · Update Data Set · New Data Set… · … | niveau 3 | non | panels/variables.rs |


### 2.5. Affichages, espaces de travail, ancrage

- **Modes d'affichage** : menu View (tracé « Outline », aperçu de surimpression, aperçu des pixels, règles, guides, grille, repères commentés, magnétisme, zoom…) : voir les lignes « View » du § 2.3. La vue 3D n'existe que comme effet (menu Effect, panneau 3D and Materials).
- **Espaces de travail prédéfinis** (`workspaces.rs`) : Essentials, Essentials Classic, Automation, Layout, Painting, Printing and Proofing, Tracing, Typography, Web, Touch. Chacun choisit les panneaux mis devant, la présence du bandeau de contrôle, des règles et de la barre avancée ; on peut enregistrer les siens et verrouiller.
- **Organisation** : panneaux ancrés en colonne, flottants ou repliés en icônes (`panel_docking.rs`) ; barres d'outils personnalisées (`custom_toolbars.rs`). Détail des gestes : à vérifier.
- **Raccourcis** : modifiables (`shortcut_editor.rs`).

## 3. PhotoCraft (Peinture)

### 3.1. Outils

« Case » = position dans la barre d'outils, ordre de `panels/toolbar.rs` ; les outils d'une même case sont des sous-outils. La lettre est commune à la case (`state/tool.rs`) ; avec Maj on passe de l'un à l'autre. Définition : `ui-egui/src/state/tool.rs`. La barre se personnalise (Edit › Toolbar).

| Case (groupe) | Anglais | Français | Raccourci | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| 1 | Move Tool | à vérifier | V | non classé | Sélection (V) ? (outil Déplacer) |
| 1 | Artboard Tool | à vérifier | V | non classé | non |
| 2 | Rectangular Marquee Tool | à vérifier | M | niveau 1 | Sélection rectangulaire (R) |
| 2 | Elliptical Marquee Tool | à vérifier | M | niveau 1 | Sélection elliptique (O) |
| 2 | Single Row Marquee Tool | à vérifier |  | non classé | non |
| 2 | Single Column Marquee Tool | à vérifier |  | non classé | non |
| 3 | Selection Brush Tool | à vérifier | L | non classé | non |
| 3 | Lasso Tool | à vérifier | L | niveau 1 | Lasso (L) |
| 3 | Polygonal Lasso Tool | à vérifier | L | niveau 1 | non |
| 3 | Magnetic Lasso Tool | à vérifier | L | non classé | non |
| 4 | Object Selection Tool | à vérifier | W | non classé | non |
| 4 | Quick Selection Tool | à vérifier | W | niveau 2 | non |
| 4 | Magic Wand Tool | à vérifier | W | niveau 1 | Baguette magique (W) |
| 5 | Crop Tool | à vérifier | C | non classé | non |
| 5 | Perspective Crop Tool | à vérifier | C | non classé | non |
| 5 | Slice Tool | à vérifier | C | niveau 3 | non |
| 5 | Slice Select Tool | à vérifier | C | niveau 3 | non |
| 6 | Frame Tool | à vérifier | K | non classé | non |
| 7 | Eyedropper Tool | à vérifier | I | niveau 1 | Pipette (I) |
| 7 | Color Sampler Tool | à vérifier | I | non classé | non |
| 7 | Ruler Tool | à vérifier | I | non classé | non |
| 7 | Note Tool | à vérifier | I | non classé | non |
| 7 | Count Tool | à vérifier | I | non classé | non |
| 8 | Spot Healing Brush Tool | à vérifier | J | niveau 3 | non |
| 8 | Remove Tool | à vérifier | J | niveau 3 | non |
| 8 | Healing Brush Tool | à vérifier | J | niveau 3 | non |
| 8 | Patch Tool | à vérifier | J | niveau 3 | non |
| 8 | Content-Aware Move Tool | à vérifier | J | niveau 3 | non |
| 8 | Red Eye Tool | à vérifier | J | niveau 3 | non |
| 9 | Brush Tool | à vérifier | B | niveau 1 | Pinceau (B) |
| 9 | Pencil Tool | à vérifier | B | niveau 1 | Crayon (N) |
| 9 | Color Replacement Tool | à vérifier | B | non classé | non |
| 9 | Mixer Brush Tool | à vérifier | B | non classé | non |
| 10 | Clone Stamp Tool | à vérifier | S | niveau 2 | non |
| 10 | Pattern Stamp Tool | à vérifier | S | non classé | non |
| 11 | History Brush Tool | à vérifier | Y | non classé | non |
| 11 | Art History Brush Tool | à vérifier | Y | non classé | non |
| 12 | Eraser Tool | à vérifier | E | niveau 1 | Gomme (E) |
| 12 | Background Eraser Tool | à vérifier | E | non classé | non |
| 12 | Magic Eraser Tool | à vérifier | E | non classé | non |
| 13 | Gradient Tool | à vérifier | G | niveau 1 | Dégradé (D) |
| 13 | Paint Bucket Tool | à vérifier | G | niveau 1 | Remplissage (G) |
| 14 | Blur Tool | à vérifier |  | niveau 2 | non |
| 14 | Sharpen Tool | à vérifier |  | niveau 2 | non |
| 14 | Smudge Tool | à vérifier |  | non classé | non |
| 15 | Adjustment Brush Tool | à vérifier |  | non classé | non |
| 16 | Dodge Tool | à vérifier | O | non classé | non |
| 16 | Burn Tool | à vérifier | O | non classé | non |
| 16 | Sponge Tool | à vérifier | O | non classé | non |
| 17 | Pen Tool | à vérifier | P | non classé | Plume (P) |
| 17 | Freeform Pen Tool | à vérifier | P | non classé | non |
| 17 | Curvature Pen Tool | à vérifier | P | non classé | non |
| 17 | Add Anchor Point Tool | à vérifier |   | non classé | non |
| 17 | Delete Anchor Point Tool | à vérifier |   | non classé | non |
| 17 | Convert Point Tool | à vérifier |   | non classé | non |
| 18 | Horizontal Type Tool | à vérifier | T | niveau 1 | Texte (T) |
| 18 | Vertical Type Tool | à vérifier | T | non classé | non |
| 18 | Vertical Type Mask Tool | à vérifier | T | non classé | non |
| 18 | Horizontal Type Mask Tool | à vérifier | T | non classé | non |
| 19 | Path Selection Tool | à vérifier | A | non classé | non |
| 19 | Direct Selection Tool | à vérifier | A | non classé | Sélection directe (A) |
| 20 | Rectangle Tool | à vérifier | U | niveau 1 | Formes (M) |
| 20 | Ellipse Tool | à vérifier | U | niveau 1 | Formes (M) |
| 20 | Triangle Tool | à vérifier | U | niveau 1 | non |
| 20 | Polygon Tool | à vérifier | U | niveau 1 | Formes (M) |
| 20 | Star Tool | à vérifier | U | niveau 1 | Formes (M) |
| 20 | Line Tool | à vérifier | U | niveau 1 | Formes (M) |
| 20 | Custom Shape Tool | à vérifier | U | non classé | non |
| 21 | Hand Tool | à vérifier | H | non classé | Main (H) |
| 21 | Rotate View Tool | à vérifier | R | non classé | non |
| 22 | Zoom Tool | à vérifier | Z | non classé | Zoom (Z) |


### 3.2. Options des outils (barre sous les menus)

Point d'entrée : `panels/options_bar.rs`.

| Famille d’outils | Réglages relevés (barre d’options) | Source |
|---|---|---|
| Pinceau, Crayon, Mélangeur | Mode de peinture · Opacité · Débit (Flow) · pression du stylet pour l’opacité ; sélecteur de pinceau (préréglage ; taille et dureté : à vérifier) | panels/options_bar.rs, tools/brush_picker.rs, tools/brush_resize.rs |
| Pot de peinture, remplissages, sélections (communs) | Behind · Clear · Replace · Threshold · Mode · Foreground · Pattern · Source · Set source for fill area · Fill Mode · Opacity · Set opacity for fill · Tolerance · Range of colors to fill · Anti-alias · Smoothes edge transition · Contiguous · Fill only contiguous pixels · … | panels/options_bar/fill.rs, panels/options_bar/selection.rs, panels/options_bar/paint.rs |
| Déplacer, navigation | Auto-Select: · Group · Layer · Show Transform Controls · Options · Show layer bounds on hover · Expand layer group on click · Show hover bounds from Layers | panels/options_bar/navigate.rs, tools/align_bar.rs |
| Gommes | Tolerance: · Anti-alias · Contiguous · Sample All Layers · Opacity: · Sampling: Continuous · Sampling: Once · Sampling: Background Swatch · Sampling · Discontiguous · Find Edges · Limits: · How far to let the erasing spread · Erase range of similar colors · Angle · Set the brush angle · Protect Foreground Color · Always use pressure for size | tools/eraser_ui.rs |
| Dégradé | Gradient · Classic gradient · Gradient mode · Gradient picker · Gradient style · Mode · Blend Mode · Opacity · Reverse · Dither · Gradient presets | tools/gradient_ui/bar.rs |
| Plume et tracés | Drag to move the selected path · W: · H: · Set additional pen and path options · Auto Add/Delete · Curve Fit: · Make: · Selection… · Mask · Shape · Shape properties | tools/vector_ui/options.rs |
| Formes | Radius · Sides · Weight · W: · Maintain aspect ratio · H: · Fill: · Stroke: | tools/shape_options.rs |
| Texte | Police, style, taille, lissage, alignement, couleur, déformation du texte, unités (barre fournie par la brique craft `TypeBar`) | tools/type_tool/options_bar.rs, tools/type_tool.rs |
| Recadrage | à vérifier (barre dans `tools/crop_ui/bar.rs` : supprimer les pixels rognés, etc. ; libellés non relevés) | tools/crop_ui, tools/perspective_crop_ui.rs |
| Transformation | Free Transform · Anti-alias · Pixels · Inches · Centimeters · Millimeters · Points · Picas · Percent | tools/transform_tool/options_bar.rs, tools/transform_tool.rs |
| Réglage au pinceau | Choose an object rectangle · Contextual Task Bar · Adjustment · Apply to object · Size: · Adjustment: · Mask mode · Always use pressure for size · Overlay · Show or hide the painted mask areas · Opacity: · Always use pressure for opacity · Flow: · Enable airbrush-style build-up effects | tools/adjustment_brush.rs |
| Retouche (correcteurs, flou, doigt, densité) | Add to brushed area · Subtract from brushed area · Brushed area · Sample all layers · Sample content from all visible layers · Remove after each stroke · Remove area after a single stroke · Create new layer · Create new layer with results · Auto · Generative AI on · Generative AI off · Generative AI mode · Mode · May use generative AI · Generative AI processing · Cloud · Device · … | tools/retouch_ui |
| Pipette, règle, note, comptage | Rename… · Group · Count Group · Toggle visibility of count group · Hide count group · Show count group · Create a new count group · Clear · Count group color · Count Color · Marker Size · Label Size · Author · Color · Clear All · Show or hide the Notes panel · Color samplers · Count markers · … | tools/analysis, tools/eyedropper_ui.rs |
| Cadre, plan de travail, tranches | Artboards · Add artboard · Slices are locked (View › Lock Slices) | tools/frame_tool.rs, tools/artboard_tool.rs, tools/slice_ui.rs |


### 3.3. Menus

Source : `ui-egui/src/menu_catalog.rs`. Des entrées du catalogue peuvent être **grisées** (pas encore faites) : à vérifier. Le menu **Help** est ajouté à l'exécution (`menus/items.rs`) : Discord, site de l'appli, site ArtCraft, GitHub, signaler un problème, chercher une mise à jour, informations système, à propos (libellés exacts : à vérifier).

| Menu / sous-menu | Anglais | Français | Raccourci | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| File | New… | à vérifier | Ctrl+N | non classé | Fichier › Nouveau projet |
| File | Open… | à vérifier | Ctrl+O | non classé | Fichier › Ouvrir un projet |
| File | Open As… | à vérifier | Ctrl+Alt+Shift+O | non classé | non |
| File | Open as Smart Object… | à vérifier |  | niveau 2 | non |
| File | Open EXR Parts… | à vérifier |  | niveau 3 | non |
| File | Close | à vérifier | Ctrl+W | non classé | non |
| File | Close All | à vérifier | Ctrl+Alt+W | non classé | non |
| File | Close Others | à vérifier | Ctrl+Alt+P | non classé | non |
| File | Save | à vérifier | Ctrl+S | non classé | Fichier › Enregistrer |
| File | Save As… | à vérifier | Ctrl+Shift+S | non classé | non |
| File | Save a Copy… | à vérifier | Ctrl+Alt+S | non classé | non |
| File | Revert | à vérifier | F12 | non classé | non |
| File › Export | Quick Export as PNG | à vérifier |  | niveau 1 | non |
| File › Export | Export As… | à vérifier | Ctrl+Alt+Shift+W | non classé | non |
| File › Export | Export Preferences… | à vérifier |  | non classé | non |
| File › Export | Save for Web (Legacy)… | à vérifier | Ctrl+Alt+Shift+S | non classé | non |
| File › Export | Artboards to Files… | à vérifier |  | non classé | non |
| File › Export | Artboards to PDF… | à vérifier |  | non classé | non |
| File › Export | Layers to Files… | à vérifier |  | non classé | non |
| File › Export | Layer Comps to Files… | à vérifier |  | non classé | non |
| File › Export | Color Lookup Tables… | à vérifier |  | non classé | non |
| File › Export | Data Sets as Files… | à vérifier |  | non classé | non |
| File › Export | Paths to Illustrator… | à vérifier |  | non classé | non |
| File › Export | Render Video… | à vérifier |  | niveau 3 | non |
| File › Generate | Image Assets | à vérifier |  | non classé | non |
| File | Share | à vérifier |  | non classé | non |
| File | Place Embedded… | à vérifier |  | niveau 1 | Fichier › Importer un logo |
| File | Place Linked… | à vérifier |  | non classé | non |
| File | Package… | à vérifier |  | non classé | non |
| File › Automate | Batch… | à vérifier |  | non classé | non |
| File › Automate | Create Droplet… | à vérifier |  | non classé | non |
| File › Automate | Crop and Straighten Photos | à vérifier |  | non classé | non |
| File › Automate | Contact Sheet II… | à vérifier |  | non classé | non |
| File › Automate | Conditional Mode Change… | à vérifier |  | non classé | non |
| File › Automate | Fit Image… | à vérifier |  | non classé | non |
| File › Automate | Lens Correction… | à vérifier |  | non classé | non |
| File › Automate | Merge to HDR Pro… | à vérifier |  | niveau 3 | non |
| File › Automate | Photomerge… | à vérifier |  | non classé | non |
| File › Scripts | Image Processor… | à vérifier |  | non classé | non |
| File › Scripts | Delete All Empty Layers | à vérifier |  | non classé | non |
| File › Scripts | Flatten All Layer Effects | à vérifier |  | non classé | non |
| File › Scripts | Flatten All Masks | à vérifier |  | non classé | non |
| File › Scripts | Script Events Manager… | à vérifier |  | non classé | non |
| File › Scripts | Load Files into Stack… | à vérifier |  | non classé | non |
| File › Scripts | Load Multiple DICOM Files… | à vérifier |  | non classé | non |
| File › Scripts | Statistics… | à vérifier |  | non classé | non |
| File › Scripts | Browse… | à vérifier |  | non classé | non |
| File › Import | Variable Data Sets… | à vérifier |  | non classé | non |
| File › Import | Video Frames to Layers… | à vérifier |  | niveau 3 | non |
| File › Import | Notes… | à vérifier |  | non classé | non |
| File › Import | WIA Support… | à vérifier |  | non classé | non |
| File | File Info… | à vérifier | Ctrl+Alt+Shift+I | non classé | non |
| File | Print… | à vérifier | Ctrl+P | niveau 3 | non |
| File | Print One Copy | à vérifier | Ctrl+Alt+Shift+P | niveau 3 | non |
| File | Exit | à vérifier | Ctrl+Q | non classé | non |
| Edit | Undo | à vérifier |  | niveau 1 | Édition › Annuler |
| Edit | Redo | à vérifier |  | niveau 1 | Édition › Rétablir |
| Edit | Toggle Last State | à vérifier | Ctrl+Alt+Z | non classé | non |
| Edit | Fade… | à vérifier | Ctrl+Shift+F | non classé | non |
| Edit | Cut | à vérifier |  | non classé | Édition › Couper |
| Edit | Copy | à vérifier |  | non classé | Édition › Copier |
| Edit | Copy Merged | à vérifier | Ctrl+Shift+C | non classé | non |
| Edit | Paste | à vérifier |  | non classé | Édition › Coller |
| Edit › Paste Special | Paste in Place | à vérifier | Ctrl+Shift+V | non classé | non |
| Edit › Paste Special | Paste Into | à vérifier | Ctrl+Alt+Shift+V | non classé | non |
| Edit › Paste Special | Paste Outside | à vérifier |  | non classé | non |
| Edit | Clear | à vérifier |  | non classé | non |
| Edit | Search… | à vérifier | Ctrl+F | non classé | non |
| Edit | Check Spelling… | à vérifier |  | non classé | non |
| Edit | Find and Replace Text… | à vérifier |  | non classé | non |
| Edit | Fill… | à vérifier | Shift+F5 | non classé | non |
| Edit | Stroke… | à vérifier |  | niveau 1 | non |
| Edit | Content-Aware Fill… | à vérifier |  | niveau 3 | non |
| Edit | Content-Aware Scale | à vérifier | Ctrl+Alt+Shift+C | niveau 3 | non |
| Edit | Puppet Warp | à vérifier |  | non classé | non |
| Edit | Perspective Warp | à vérifier |  | non classé | non |
| Edit | Free Transform | à vérifier | Ctrl+T | niveau 1 | Édition › Transformation libre |
| Edit › Transform | Again | à vérifier | Ctrl+Shift+T | non classé | non |
| Edit › Transform | Scale | à vérifier |  | non classé | non |
| Edit › Transform | Rotate | à vérifier |  | non classé | non |
| Edit › Transform | Skew | à vérifier |  | non classé | non |
| Edit › Transform | Distort | à vérifier |  | non classé | non |
| Edit › Transform | Perspective | à vérifier |  | non classé | non |
| Edit › Transform | Warp | à vérifier |  | non classé | non |
| Edit › Transform | Split Warp Horizontally | à vérifier |  | non classé | non |
| Edit › Transform | Split Warp Vertically | à vérifier |  | non classé | non |
| Edit › Transform | Split Warp Crosswise | à vérifier |  | non classé | non |
| Edit › Transform | Remove Warp Split | à vérifier |  | non classé | non |
| Edit › Transform | Rotate 180° | à vérifier |  | non classé | non |
| Edit › Transform | Rotate 90° Clockwise | à vérifier |  | non classé | non |
| Edit › Transform | Rotate 90° Counter Clockwise | à vérifier |  | non classé | non |
| Edit › Transform | Flip Horizontal | à vérifier |  | niveau 1 | non |
| Edit › Transform | Flip Vertical | à vérifier |  | niveau 1 | non |
| Edit | Auto-Align Layers… | à vérifier |  | non classé | non |
| Edit | Auto-Blend Layers… | à vérifier |  | non classé | non |
| Edit | Define Brush Preset… | à vérifier |  | niveau 2 | non |
| Edit | Define Pattern… | à vérifier |  | niveau 2 | non |
| Edit | Define Custom Shape… | à vérifier |  | non classé | non |
| Edit › Purge | Undo | à vérifier |  | non classé | non |
| Edit › Purge | Clipboard | à vérifier |  | non classé | non |
| Edit › Purge | Histories | à vérifier |  | non classé | non |
| Edit › Purge | Video Cache | à vérifier |  | non classé | non |
| Edit › Purge | All | à vérifier |  | non classé | non |
| Edit › Presets | Preset Manager… | à vérifier |  | non classé | non |
| Edit › Presets | Migrate Presets | à vérifier |  | non classé | non |
| Edit | Color Settings… | à vérifier | Ctrl+Shift+K | niveau 3 | non |
| Edit | Assign Profile… | à vérifier |  | niveau 3 | non |
| Edit | Convert to Profile… | à vérifier |  | niveau 3 | non |
| Edit | Keyboard Shortcuts… | à vérifier | Ctrl+Alt+Shift+K | non classé | non |
| Edit | Menus… | à vérifier | Ctrl+Alt+Shift+M | non classé | non |
| Edit | Toolbar… | à vérifier |  | non classé | non |
| Edit › Preferences | General… | à vérifier | Ctrl+K | non classé | non |
| Edit › Preferences | AI Integrations… | à vérifier |  | non classé | non |
| Edit › Preferences | Interface… | à vérifier |  | non classé | non |
| Edit › Preferences | Workspace… | à vérifier |  | non classé | non |
| Edit › Preferences | Tools… | à vérifier |  | non classé | non |
| Edit › Preferences | History Log… | à vérifier |  | non classé | non |
| Edit › Preferences | File Handling… | à vérifier |  | non classé | non |
| Edit › Preferences | Export… | à vérifier |  | non classé | non |
| Edit › Preferences | Performance… | à vérifier |  | non classé | non |
| Edit › Preferences | Scratch Disks… | à vérifier |  | non classé | non |
| Edit › Preferences | Cursors… | à vérifier |  | non classé | non |
| Edit › Preferences | Transparency & Gamut… | à vérifier |  | non classé | non |
| Edit › Preferences | Units & Rulers… | à vérifier |  | non classé | non |
| Edit › Preferences | Guides, Grid & Slices… | à vérifier |  | niveau 3 | non |
| Edit › Preferences | Plugins… | à vérifier |  | non classé | non |
| Edit › Preferences | Type… | à vérifier |  | non classé | non |
| Edit › Preferences | Enhanced Controls… | à vérifier |  | non classé | non |
| Edit › Preferences | RAW Defaults… | à vérifier |  | non classé | non |
| Edit | Customize Save Dialog File Formats… | à vérifier |  | non classé | non |
| Image › Mode | Bitmap | à vérifier |  | non classé | non |
| Image › Mode | Grayscale | à vérifier |  | non classé | non |
| Image › Mode | Duotone | à vérifier |  | non classé | non |
| Image › Mode | Indexed Color | à vérifier |  | non classé | non |
| Image › Mode | RGB Color | à vérifier |  | non classé | non |
| Image › Mode | CMYK Color | à vérifier |  | niveau 3 | non |
| Image › Mode | Lab Color | à vérifier |  | niveau 3 | non |
| Image › Mode | Multichannel | à vérifier |  | non classé | non |
| Image › Mode | 8 Bits/Channel | à vérifier |  | non classé | non |
| Image › Mode | 16 Bits/Channel | à vérifier |  | niveau 3 | non |
| Image › Mode | 32 Bits/Channel | à vérifier |  | niveau 3 | non |
| Image › Mode | Color Table… | à vérifier |  | non classé | non |
| Image › Adjustments | Brightness/Contrast… | à vérifier |  | niveau 1 | non |
| Image › Adjustments | Levels… | à vérifier | Ctrl+L | niveau 1 | non |
| Image › Adjustments | Curves… | à vérifier | Ctrl+M | niveau 2 | non |
| Image › Adjustments | Exposure… | à vérifier |  | non classé | non |
| Image › Adjustments | Vibrance… | à vérifier |  | non classé | non |
| Image › Adjustments | Hue/Saturation… | à vérifier | Ctrl+U | niveau 1 | non |
| Image › Adjustments | Color Balance… | à vérifier | Ctrl+B | non classé | non |
| Image › Adjustments | Black & White… | à vérifier | Ctrl+Alt+Shift+B | non classé | non |
| Image › Adjustments | Photo Filter… | à vérifier |  | non classé | non |
| Image › Adjustments | Channel Mixer… | à vérifier |  | non classé | non |
| Image › Adjustments | Color Lookup… | à vérifier |  | non classé | non |
| Image › Adjustments | Invert | à vérifier | Ctrl+I | non classé | non |
| Image › Adjustments | Posterize… | à vérifier |  | non classé | non |
| Image › Adjustments | Threshold… | à vérifier |  | non classé | non |
| Image › Adjustments | Gradient Map… | à vérifier |  | niveau 2 | non |
| Image › Adjustments | Selective Color… | à vérifier |  | non classé | non |
| Image › Adjustments | Shadows/Highlights… | à vérifier |  | non classé | non |
| Image › Adjustments | HDR Toning… | à vérifier |  | niveau 3 | non |
| Image › Adjustments | Desaturate | à vérifier | Ctrl+Shift+U | non classé | non |
| Image › Adjustments | Match Color… | à vérifier |  | non classé | non |
| Image › Adjustments | Replace Color… | à vérifier |  | non classé | non |
| Image › Adjustments | Equalize | à vérifier |  | non classé | non |
| Image | Auto Tone | à vérifier | Ctrl+Shift+L | non classé | non |
| Image | Auto Contrast | à vérifier | Ctrl+Alt+Shift+L | non classé | non |
| Image | Auto Color | à vérifier | Ctrl+Shift+B | non classé | non |
| Image | Image Size… | à vérifier | Ctrl+Alt+I | non classé | non |
| Image | Canvas Size… | à vérifier | Ctrl+Alt+C | non classé | non |
| Image › Image Rotation | 180° | à vérifier |  | non classé | non |
| Image › Image Rotation | 90° Clockwise | à vérifier |  | non classé | non |
| Image › Image Rotation | 90° Counter Clockwise | à vérifier |  | non classé | non |
| Image › Image Rotation | Arbitrary… | à vérifier |  | non classé | non |
| Image › Image Rotation | Flip Canvas Horizontal | à vérifier |  | non classé | non |
| Image › Image Rotation | Flip Canvas Vertical | à vérifier |  | non classé | non |
| Image | Crop | à vérifier |  | non classé | non |
| Image | Trim… | à vérifier |  | non classé | non |
| Image | Reveal All | à vérifier |  | non classé | non |
| Image | Duplicate… | à vérifier |  | non classé | non |
| Image | Apply Image… | à vérifier |  | non classé | non |
| Image | Calculations… | à vérifier |  | non classé | non |
| Image › Variables | Define… | à vérifier |  | non classé | non |
| Image › Variables | Data Sets… | à vérifier |  | non classé | non |
| Image | Apply Data Set… | à vérifier |  | non classé | non |
| Image | Trap… | à vérifier |  | non classé | non |
| Image › Analysis › Set Measurement Scale | Default | à vérifier |  | non classé | non |
| Image › Analysis › Set Measurement Scale | Custom… | à vérifier |  | non classé | non |
| Image › Analysis › Select Data Points | Custom… | à vérifier |  | non classé | non |
| Image › Analysis | Record Measurements | à vérifier |  | non classé | non |
| Image › Analysis | Ruler Tool | à vérifier |  | non classé | non |
| Image › Analysis | Count Tool | à vérifier |  | non classé | non |
| Image › Analysis | Place Scale Marker… | à vérifier |  | non classé | non |
| Layer › New | Layer… | à vérifier | Ctrl+Shift+N | non classé | Calque › Nouveau calque |
| Layer › New | Layer from Background… | à vérifier |  | non classé | non |
| Layer › New | Background from Layer | à vérifier |  | non classé | non |
| Layer › New | Group… | à vérifier |  | non classé | non |
| Layer › New | Group from Layers… | à vérifier |  | non classé | non |
| Layer › New | Artboard… | à vérifier |  | non classé | non |
| Layer › New | Artboard from Group | à vérifier |  | non classé | non |
| Layer › New | Artboard from Layers… | à vérifier |  | non classé | non |
| Layer › New | Frame from Layers… | à vérifier |  | non classé | non |
| Layer › New | Convert to Frame | à vérifier |  | non classé | non |
| Layer › New | Layer Via Copy | à vérifier | Ctrl+J | non classé | non |
| Layer › New | Layer Via Cut | à vérifier | Ctrl+Shift+J | non classé | non |
| Layer | Copy CSS | à vérifier |  | non classé | non |
| Layer | Duplicate Layer… | à vérifier |  | niveau 1 | Calque › Dupliquer |
| Layer › Delete | Layer | à vérifier |  | non classé | non |
| Layer › Delete | Hidden Layers | à vérifier |  | non classé | non |
| Layer | Quick Export as PNG | à vérifier | Ctrl+Shift+' | niveau 1 | non |
| Layer | Export As… | à vérifier | Ctrl+Alt+Shift+' | non classé | non |
| Layer | Rename Layer… | à vérifier |  | non classé | non |
| Layer › Layer Style | Blending Options… | à vérifier |  | non classé | non |
| Layer › Layer Style | Bevel & Emboss… | à vérifier |  | non classé | non |
| Layer › Layer Style | Stroke… | à vérifier |  | niveau 1 | non |
| Layer › Layer Style | Inner Shadow… | à vérifier |  | non classé | non |
| Layer › Layer Style | Inner Glow… | à vérifier |  | non classé | non |
| Layer › Layer Style | Satin… | à vérifier |  | non classé | non |
| Layer › Layer Style | Color Overlay… | à vérifier |  | non classé | non |
| Layer › Layer Style | Gradient Overlay… | à vérifier |  | non classé | non |
| Layer › Layer Style | Pattern Overlay… | à vérifier |  | non classé | non |
| Layer › Layer Style | Outer Glow… | à vérifier |  | non classé | non |
| Layer › Layer Style | Drop Shadow… | à vérifier |  | niveau 1 | non |
| Layer › Layer Style | Copy Layer Style | à vérifier |  | non classé | non |
| Layer › Layer Style | Paste Layer Style | à vérifier |  | non classé | non |
| Layer › Layer Style | Clear Layer Style | à vérifier |  | non classé | non |
| Layer › Layer Style | Global Light… | à vérifier |  | non classé | non |
| Layer › Layer Style | Create Layer | à vérifier |  | non classé | non |
| Layer › Layer Style | Hide All Effects | à vérifier |  | non classé | non |
| Layer › Layer Style | Scale Effects… | à vérifier |  | non classé | non |
| Layer › Smart Filter | Disable Smart Filters | à vérifier |  | non classé | non |
| Layer › Smart Filter | Delete Filter Mask | à vérifier |  | non classé | non |
| Layer › Smart Filter | Disable Filter Mask | à vérifier |  | non classé | non |
| Layer › Smart Filter | Blending Options… | à vérifier |  | non classé | non |
| Layer › Smart Filter | Clear Smart Filters | à vérifier |  | non classé | non |
| Layer › New Fill Layer | Solid Color… | à vérifier |  | non classé | non |
| Layer › New Fill Layer | Gradient… | à vérifier |  | non classé | non |
| Layer › New Fill Layer | Pattern… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Brightness/Contrast… | à vérifier |  | niveau 1 | non |
| Layer › New Adjustment Layer | Levels… | à vérifier |  | niveau 1 | non |
| Layer › New Adjustment Layer | Curves… | à vérifier |  | niveau 2 | non |
| Layer › New Adjustment Layer | Exposure… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Vibrance… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Hue/Saturation… | à vérifier |  | niveau 1 | non |
| Layer › New Adjustment Layer | Color Balance… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Black & White… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Photo Filter… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Channel Mixer… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Color Lookup… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Invert… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Posterize… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Threshold… | à vérifier |  | non classé | non |
| Layer › New Adjustment Layer | Gradient Map… | à vérifier |  | niveau 2 | non |
| Layer › New Adjustment Layer | Selective Color… | à vérifier |  | non classé | non |
| Layer | Layer Content Options… | à vérifier |  | non classé | non |
| Layer › Layer Mask | Reveal All | à vérifier |  | non classé | non |
| Layer › Layer Mask | Hide All | à vérifier |  | non classé | non |
| Layer › Layer Mask | Reveal Selection | à vérifier |  | non classé | non |
| Layer › Layer Mask | Hide Selection | à vérifier |  | non classé | non |
| Layer › Layer Mask | From Transparency | à vérifier |  | non classé | non |
| Layer › Layer Mask | Delete | à vérifier |  | non classé | non |
| Layer › Layer Mask | Apply | à vérifier |  | non classé | non |
| Layer › Layer Mask | Enable Layer Mask | à vérifier |  | niveau 1 | non |
| Layer › Layer Mask | Link Layer Mask | à vérifier |  | niveau 1 | non |
| Layer | Mask All Objects | à vérifier |  | non classé | non |
| Layer › Vector Mask | Reveal All | à vérifier |  | non classé | non |
| Layer › Vector Mask | Hide All | à vérifier |  | non classé | non |
| Layer › Vector Mask | Current Path | à vérifier |  | non classé | non |
| Layer › Vector Mask | Delete | à vérifier |  | non classé | non |
| Layer › Vector Mask | Enable Vector Mask | à vérifier |  | non classé | non |
| Layer › Vector Mask | Link Vector Mask | à vérifier |  | non classé | non |
| Layer | Create Clipping Mask | à vérifier | Ctrl+Alt+G | non classé | non |
| Layer › Smart Objects | Convert to Smart Object | à vérifier |  | niveau 2 | non |
| Layer › Smart Objects | New Smart Object via Copy | à vérifier |  | niveau 2 | non |
| Layer › Smart Objects | Reveal in Finder | à vérifier |  | non classé | non |
| Layer › Smart Objects | Update Modified Content | à vérifier |  | non classé | non |
| Layer › Smart Objects | Update All Modified Content | à vérifier |  | non classé | non |
| Layer › Smart Objects | Edit Contents | à vérifier |  | non classé | non |
| Layer › Smart Objects | Reset Transform | à vérifier |  | non classé | non |
| Layer › Smart Objects | Relink to File… | à vérifier |  | non classé | non |
| Layer › Smart Objects | Replace Contents… | à vérifier |  | non classé | non |
| Layer › Smart Objects | Export Contents… | à vérifier |  | non classé | non |
| Layer › Smart Objects | Embed Linked | à vérifier |  | non classé | non |
| Layer › Smart Objects | Embed All Linked | à vérifier |  | non classé | non |
| Layer › Smart Objects | Convert to Linked… | à vérifier |  | non classé | non |
| Layer › Smart Objects | Convert to Layers | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | None | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Entropy | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Kurtosis | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Maximum | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Mean | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Median | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Minimum | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Range | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Skewness | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Standard Deviation | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Summation | à vérifier |  | non classé | non |
| Layer › Smart Objects › Stack Mode | Variance | à vérifier |  | non classé | non |
| Layer › Smart Objects | Rasterize | à vérifier |  | non classé | non |
| Layer › Video Layers | New Blank Video Layer | à vérifier |  | niveau 3 | non |
| Layer › Video Layers | New Video Layer from File… | à vérifier |  | niveau 3 | non |
| Layer › Video Layers | Insert Blank Frame | à vérifier |  | non classé | non |
| Layer › Video Layers | Duplicate Frame | à vérifier |  | non classé | non |
| Layer › Video Layers | Delete Frame | à vérifier |  | non classé | non |
| Layer › Video Layers | Replace Footage… | à vérifier |  | non classé | non |
| Layer › Video Layers | Interpret Footage… | à vérifier |  | non classé | non |
| Layer › Video Layers | Show Altered Video | à vérifier |  | niveau 3 | non |
| Layer › Video Layers | Restore Frame | à vérifier |  | non classé | non |
| Layer › Video Layers | Restore All Frames | à vérifier |  | non classé | non |
| Layer › Video Layers | Reload Frame | à vérifier |  | non classé | non |
| Layer › Video Layers | Rasterize | à vérifier |  | non classé | non |
| Layer › Rasterize | Type | à vérifier |  | non classé | non |
| Layer › Rasterize | Shape | à vérifier |  | non classé | non |
| Layer › Rasterize | Fill Content | à vérifier |  | non classé | non |
| Layer › Rasterize | Vector Mask | à vérifier |  | non classé | non |
| Layer › Rasterize | Smart Object | à vérifier |  | niveau 2 | non |
| Layer › Rasterize | Video | à vérifier |  | niveau 3 | non |
| Layer › Rasterize | Layer Style | à vérifier |  | non classé | non |
| Layer › Rasterize | Layer | à vérifier |  | non classé | non |
| Layer › Rasterize | All Layers | à vérifier |  | non classé | non |
| Layer | New Layer Based Slice | à vérifier |  | niveau 3 | non |
| Layer | Group Layers | à vérifier |  | non classé | Objet › Grouper |
| Layer | Ungroup Layers | à vérifier |  | non classé | Objet › Dissocier |
| Layer | Hide Layers | à vérifier |  | non classé | non |
| Layer › Arrange | Bring to Front | à vérifier | Ctrl+Shift+] | non classé | non |
| Layer › Arrange | Bring Forward | à vérifier | Ctrl+] | non classé | non |
| Layer › Arrange | Send Backward | à vérifier | Ctrl+[ | non classé | non |
| Layer › Arrange | Send to Back | à vérifier | Ctrl+Shift+[ | non classé | non |
| Layer › Arrange | Reverse | à vérifier |  | non classé | non |
| Layer › Combine Shapes | Unite Shapes | à vérifier |  | non classé | Objet › Unir |
| Layer › Combine Shapes | Subtract Front Shape | à vérifier |  | non classé | Objet › Soustraire |
| Layer › Combine Shapes | Unite Shapes at Overlap | à vérifier |  | non classé | Objet › Unir |
| Layer › Combine Shapes | Subtract Shapes at Overlap | à vérifier |  | non classé | Objet › Soustraire |
| Layer › Combine Shapes | Merge Shape Components | à vérifier |  | non classé | non |
| Layer › Align | Top Edges | à vérifier |  | non classé | Objet › Aligner |
| Layer › Align | Vertical Centers | à vérifier |  | non classé | Objet › Aligner |
| Layer › Align | Bottom Edges | à vérifier |  | non classé | Objet › Aligner |
| Layer › Align | Left Edges | à vérifier |  | non classé | Objet › Aligner |
| Layer › Align | Horizontal Centers | à vérifier |  | non classé | Objet › Aligner |
| Layer › Align | Right Edges | à vérifier |  | non classé | Objet › Aligner |
| Layer › Distribute | Top Edges | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Vertical Centers | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Bottom Edges | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Left Edges | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Horizontal Centers | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Right Edges | à vérifier |  | non classé | Objet › Aligner ? |
| Layer › Distribute | Horizontally | à vérifier |  | non classé | non |
| Layer › Distribute | Vertically | à vérifier |  | non classé | non |
| Layer | Lock Layers… | à vérifier | Ctrl+/ | non classé | Calque › Verrouiller |
| Layer | Link Layers | à vérifier |  | non classé | non |
| Layer | Select Linked Layers | à vérifier |  | non classé | non |
| Layer | Merge Layers | à vérifier | Ctrl+E | non classé | non |
| Layer | Merge Visible | à vérifier | Ctrl+Shift+E | non classé | non |
| Layer | Flatten Image | à vérifier |  | non classé | non |
| Layer › Matting | Color Decontaminate… | à vérifier |  | non classé | non |
| Layer › Matting | Defringe… | à vérifier |  | non classé | non |
| Layer › Matting | Remove Black Matte | à vérifier |  | non classé | non |
| Layer › Matting | Remove White Matte | à vérifier |  | non classé | non |
| Type › Panels | Character Panel | à vérifier |  | non classé | non |
| Type › Panels | Paragraph Panel | à vérifier |  | non classé | non |
| Type › Panels | Glyphs Panel | à vérifier |  | non classé | non |
| Type › Panels | Character Styles Panel | à vérifier |  | non classé | non |
| Type › Panels | Paragraph Styles Panel | à vérifier |  | non classé | non |
| Type › Anti-Alias | None | à vérifier |  | non classé | non |
| Type › Anti-Alias | Sharp | à vérifier |  | non classé | non |
| Type › Anti-Alias | Crisp | à vérifier |  | non classé | non |
| Type › Anti-Alias | Strong | à vérifier |  | non classé | non |
| Type › Anti-Alias | Smooth | à vérifier |  | non classé | non |
| Type › Anti-Alias | Windows LCD | à vérifier |  | non classé | non |
| Type › Anti-Alias | Windows | à vérifier |  | non classé | non |
| Type › Orientation | Horizontal | à vérifier |  | non classé | non |
| Type › Orientation | Vertical | à vérifier |  | non classé | non |
| Type › OpenType | Standard Ligatures | à vérifier |  | non classé | non |
| Type › OpenType | Contextual Alternates | à vérifier |  | non classé | non |
| Type › OpenType | Discretionary Ligatures | à vérifier |  | non classé | non |
| Type › OpenType | Swash | à vérifier |  | non classé | non |
| Type › OpenType | Oldstyle | à vérifier |  | non classé | non |
| Type › OpenType | Stylistic Alternates | à vérifier |  | non classé | non |
| Type › OpenType | Titling Alternates | à vérifier |  | non classé | non |
| Type › OpenType | Ornaments | à vérifier |  | non classé | non |
| Type › OpenType | Ordinals | à vérifier |  | non classé | non |
| Type › OpenType | Fractions | à vérifier |  | niveau 2 | non |
| Type › OpenType › Numerals | Default | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Lining | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Oldstyle | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Proportional | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Tabular | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Proportional Lining | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Tabular Lining | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Proportional Oldstyle | à vérifier |  | non classé | non |
| Type › OpenType › Numerals | Tabular Oldstyle | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 1 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 2 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 3 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 4 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 5 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 6 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 7 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 8 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 9 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 10 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 11 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 12 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 13 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 14 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 15 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 16 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 17 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 18 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 19 | à vérifier |  | non classé | non |
| Type › OpenType › Stylistic Sets | Set 20 | à vérifier |  | non classé | non |
| Type | Create Work Path | à vérifier |  | non classé | non |
| Type | Convert to Shape | à vérifier |  | non classé | Objet › Vectoriser le texte ? |
| Type | Rasterize Type Layer | à vérifier |  | non classé | non |
| Type | Convert to Paragraph Text | à vérifier |  | non classé | non |
| Type | Convert to Point Text | à vérifier |  | non classé | non |
| Type | Warp Text… | à vérifier |  | non classé | non |
| Type › Font Preview Size | Small | à vérifier |  | non classé | non |
| Type › Font Preview Size | Medium | à vérifier |  | non classé | non |
| Type › Font Preview Size | Large | à vérifier |  | non classé | non |
| Type › Font Preview Size | Extra Large | à vérifier |  | non classé | non |
| Type › Font Preview Size | Huge | à vérifier |  | non classé | non |
| Type › Language Options | Default Features | à vérifier |  | non classé | non |
| Type › Language Options | East Asian Features | à vérifier |  | non classé | non |
| Type › Language Options | Middle Eastern Features | à vérifier |  | non classé | non |
| Type › Language Options | Middle Eastern & South Asian Composer | à vérifier |  | non classé | non |
| Type | Update All Text Layers | à vérifier |  | non classé | non |
| Type | Replace All Missing Fonts | à vérifier |  | non classé | non |
| Type | Resolve Missing Fonts… | à vérifier |  | non classé | non |
| Type | Paste Lorem Ipsum | à vérifier |  | non classé | non |
| Type | Load Default Type Styles | à vérifier |  | non classé | non |
| Type | Save Default Type Styles | à vérifier |  | non classé | non |
| Select | All | à vérifier | Ctrl+A | non classé | Sélection › Tout sélectionner |
| Select | Deselect | à vérifier | Ctrl+D | non classé | Sélection › Désélectionner |
| Select | Reselect | à vérifier | Ctrl+Shift+D | non classé | non |
| Select | Inverse | à vérifier |  | non classé | Sélection › Inverser |
| Select | Convert to Shape | à vérifier |  | non classé | non |
| Select | All Layers | à vérifier | Ctrl+Alt+A | non classé | non |
| Select | Deselect Layers | à vérifier |  | non classé | Sélection › Désélectionner ? |
| Select | Find Layers | à vérifier | Ctrl+Alt+Shift+F | non classé | non |
| Select | Isolate Layers | à vérifier |  | non classé | non |
| Select | Color Range… | à vérifier |  | non classé | non |
| Select | Focus Area… | à vérifier |  | non classé | non |
| Select | Subject | à vérifier |  | niveau 2 | non |
| Select | Sky | à vérifier |  | non classé | non |
| Select | Select and Mask… | à vérifier |  | non classé | non |
| Select › Modify | Border… | à vérifier |  | non classé | non |
| Select › Modify | Smooth… | à vérifier |  | non classé | non |
| Select › Modify | Expand… | à vérifier |  | non classé | non |
| Select › Modify | Contract… | à vérifier |  | non classé | non |
| Select › Modify | Feather… | à vérifier | Shift+F6 | non classé | Sélection › Adoucir le bord |
| Select | Grow | à vérifier |  | non classé | non |
| Select | Similar | à vérifier |  | non classé | non |
| Select | Transform Selection | à vérifier |  | non classé | non |
| Select | Edit in Quick Mask Mode | à vérifier | Q | non classé | non |
| Select | Load Selection… | à vérifier |  | non classé | non |
| Select | Save Selection… | à vérifier |  | non classé | non |
| Filter | Last Filter | à vérifier | Ctrl+Alt+F | non classé | non |
| Filter | Convert for Smart Filters | à vérifier |  | non classé | non |
| Filter | Filter Gallery… | à vérifier |  | non classé | non |
| Filter | RAW Develop Filter… | à vérifier | Ctrl+Shift+A | non classé | non |
| Filter | Adaptive Wide Angle… | à vérifier | Ctrl+Alt+Shift+A | non classé | non |
| Filter | Lens Correction… | à vérifier | Ctrl+Shift+R | non classé | non |
| Filter | Liquify… | à vérifier | Ctrl+Shift+X | non classé | non |
| Filter | Vanishing Point… | à vérifier | Ctrl+Alt+V | non classé | non |
| Filter › Blur | Average | à vérifier |  | non classé | non |
| Filter › Blur | Blur | à vérifier |  | non classé | non |
| Filter › Blur | Blur More | à vérifier |  | non classé | non |
| Filter › Blur | Box Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Gaussian Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Lens Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Motion Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Radial Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Shape Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Smart Blur… | à vérifier |  | non classé | non |
| Filter › Blur | Surface Blur… | à vérifier |  | non classé | non |
| Filter › Blur Gallery | Field Blur… | à vérifier |  | non classé | non |
| Filter › Blur Gallery | Iris Blur… | à vérifier |  | non classé | non |
| Filter › Blur Gallery | Tilt-Shift… | à vérifier |  | non classé | non |
| Filter › Blur Gallery | Path Blur… | à vérifier |  | non classé | non |
| Filter › Blur Gallery | Spin Blur… | à vérifier |  | non classé | non |
| Filter › Distort | Displace… | à vérifier |  | non classé | non |
| Filter › Distort | Pinch… | à vérifier |  | non classé | non |
| Filter › Distort | Polar Coordinates… | à vérifier |  | non classé | non |
| Filter › Distort | Ripple… | à vérifier |  | non classé | non |
| Filter › Distort | Shear… | à vérifier |  | non classé | non |
| Filter › Distort | Spherize… | à vérifier |  | non classé | non |
| Filter › Distort | Twirl… | à vérifier |  | niveau 2 | non |
| Filter › Distort | Wave… | à vérifier |  | niveau 2 | non |
| Filter › Distort | ZigZag… | à vérifier |  | non classé | non |
| Filter › Noise | Add Noise… | à vérifier |  | non classé | non |
| Filter › Noise | Despeckle | à vérifier |  | non classé | non |
| Filter › Noise | Dust & Scratches… | à vérifier |  | non classé | non |
| Filter › Noise | Median… | à vérifier |  | non classé | non |
| Filter › Noise | Reduce Noise… | à vérifier |  | non classé | non |
| Filter › Pixelate | Color Halftone… | à vérifier |  | non classé | non |
| Filter › Pixelate | Crystallize… | à vérifier |  | non classé | non |
| Filter › Pixelate | Facet | à vérifier |  | non classé | non |
| Filter › Pixelate | Fragment | à vérifier |  | non classé | non |
| Filter › Pixelate | Mezzotint… | à vérifier |  | non classé | non |
| Filter › Pixelate | Mosaic… | à vérifier |  | non classé | non |
| Filter › Pixelate | Pointillize… | à vérifier |  | non classé | non |
| Filter › Render | Flame… | à vérifier |  | non classé | non |
| Filter › Render | Picture Frame… | à vérifier |  | non classé | non |
| Filter › Render | Tree… | à vérifier |  | non classé | non |
| Filter › Render | Clouds | à vérifier |  | non classé | non |
| Filter › Render | Difference Clouds | à vérifier |  | non classé | non |
| Filter › Render | Fibers… | à vérifier |  | non classé | non |
| Filter › Render | Lens Flare… | à vérifier |  | non classé | non |
| Filter › Render | Lighting Effects… | à vérifier |  | non classé | non |
| Filter › Sharpen | Sharpen | à vérifier |  | non classé | non |
| Filter › Sharpen | Sharpen Edges | à vérifier |  | non classé | non |
| Filter › Sharpen | Sharpen More | à vérifier |  | non classé | non |
| Filter › Sharpen | Smart Sharpen… | à vérifier |  | non classé | non |
| Filter › Sharpen | Unsharp Mask… | à vérifier |  | non classé | non |
| Filter › Stylize | Diffuse… | à vérifier |  | non classé | non |
| Filter › Stylize | Emboss… | à vérifier |  | non classé | non |
| Filter › Stylize | Extrude… | à vérifier |  | non classé | non |
| Filter › Stylize | Find Edges | à vérifier |  | non classé | non |
| Filter › Stylize | Oil Paint… | à vérifier |  | non classé | non |
| Filter › Stylize | Solarize | à vérifier |  | non classé | non |
| Filter › Stylize | Tiles… | à vérifier |  | non classé | non |
| Filter › Stylize | Trace Contour… | à vérifier |  | non classé | non |
| Filter › Stylize | Wind… | à vérifier |  | non classé | non |
| Filter › Video | De-Interlace… | à vérifier |  | non classé | non |
| Filter › Video | NTSC Colors | à vérifier |  | non classé | non |
| Filter › Other | Custom… | à vérifier |  | non classé | non |
| Filter › Other | HSB/HSL | à vérifier |  | non classé | non |
| Filter › Other | High Pass… | à vérifier |  | non classé | non |
| Filter › Other | Maximum… | à vérifier |  | non classé | non |
| Filter › Other | Minimum… | à vérifier |  | non classé | non |
| Filter › Other | Offset… | à vérifier |  | non classé | non |
| View › Proof Setup | Custom… | à vérifier |  | non classé | non |
| View › Proof Setup | Working CMYK | à vérifier |  | niveau 3 | non |
| View › Proof Setup | Working Cyan Plate | à vérifier |  | non classé | non |
| View › Proof Setup | Working Magenta Plate | à vérifier |  | non classé | non |
| View › Proof Setup | Working Yellow Plate | à vérifier |  | non classé | non |
| View › Proof Setup | Working Black Plate | à vérifier |  | non classé | non |
| View › Proof Setup | Working CMY Plates | à vérifier |  | non classé | non |
| View › Proof Setup | Legacy Macintosh RGB (Gamma 1.8) | à vérifier |  | non classé | non |
| View › Proof Setup | Internet Standard RGB (sRGB) | à vérifier |  | non classé | non |
| View › Proof Setup | Monitor RGB | à vérifier |  | non classé | non |
| View › Proof Setup | Color Blindness - Protanopia-type | à vérifier |  | non classé | non |
| View › Proof Setup | Color Blindness - Deuteranopia-type | à vérifier |  | non classé | non |
| View | Proof Colors | à vérifier | Ctrl+Y | niveau 3 | non |
| View | Gamut Warning | à vérifier | Ctrl+Shift+Y | non classé | non |
| View › Pixel Aspect Ratio | Custom Pixel Aspect Ratio… | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | Square | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | D1/DV NTSC (0.91) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | D1/DV PAL (1.09) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | D1/DV NTSC Widescreen (1.21) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | HDV 1080/DVCPRO HD 720 (1.33) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | D1/DV PAL Widescreen (1.46) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | DVCPRO HD 1080/HDV 1080 (1.5) | à vérifier |  | non classé | non |
| View › Pixel Aspect Ratio | Anamorphic 2:1 (2) | à vérifier |  | non classé | non |
| View | Pixel Aspect Ratio Correction | à vérifier |  | non classé | non |
| View | 32-bit Preview Options… | à vérifier |  | non classé | non |
| View | Zoom In | à vérifier | Ctrl+= | non classé | Affichage › Zoom avant |
| View | Zoom Out | à vérifier | Ctrl+- | non classé | Affichage › Zoom arrière |
| View | Fit on Screen | à vérifier | Ctrl+0 | non classé | non |
| View | Fit Layer(s) on Screen | à vérifier |  | non classé | non |
| View | Fit Artboard on Screen | à vérifier |  | non classé | non |
| View | 100% | à vérifier | Ctrl+1 | non classé | Affichage › Taille réelle |
| View | 200% | à vérifier |  | non classé | non |
| View | Print Size | à vérifier |  | niveau 3 | non |
| View | Actual Size | à vérifier |  | non classé | Affichage › Taille réelle |
| View | Flip Horizontal | à vérifier |  | niveau 1 | non |
| View › Screen Mode | Standard Screen Mode | à vérifier |  | non classé | non |
| View › Screen Mode | Full Screen Mode With Menu Bar | à vérifier |  | non classé | non |
| View › Screen Mode | Full Screen Mode | à vérifier |  | non classé | non |
| View | Extras | à vérifier | Ctrl+H | non classé | non |
| View › Show | Layer Edges | à vérifier |  | non classé | non |
| View › Show | Selection Edges | à vérifier |  | non classé | non |
| View › Show | Target Path | à vérifier | Ctrl+Shift+H | non classé | non |
| View › Show | Grid | à vérifier | Ctrl+' | niveau 1 | Affichage › Grille |
| View › Show | Guides | à vérifier | Ctrl+; | niveau 1 | Affichage › Guides |
| View › Show | Canvas Guides | à vérifier |  | niveau 1 | non |
| View › Show | Artboard Guides | à vérifier |  | niveau 1 | non |
| View › Show | Artboard Names | à vérifier |  | non classé | non |
| View › Show | Count | à vérifier |  | non classé | non |
| View › Show | Smart Guides | à vérifier |  | niveau 1 | non |
| View › Show | Slices | à vérifier |  | niveau 3 | non |
| View › Show | Notes | à vérifier |  | non classé | non |
| View › Show | Pixel Grid | à vérifier |  | non classé | non |
| View › Show | Brush Preview | à vérifier |  | non classé | non |
| View › Show | Mesh | à vérifier |  | non classé | non |
| View › Show | Edit Pins | à vérifier |  | non classé | non |
| View › Show | All | à vérifier |  | non classé | non |
| View › Show | Show Extras Options… | à vérifier |  | non classé | non |
| View | Rulers | à vérifier | Ctrl+R | niveau 1 | Affichage › Règles |
| View | Snap | à vérifier | Ctrl+Shift+; | niveau 1 | Affichage › Magnétisme |
| View › Snap To | Guides | à vérifier |  | niveau 1 | Affichage › Guides |
| View › Snap To | Grid | à vérifier |  | niveau 1 | Affichage › Grille |
| View › Snap To | Layers | à vérifier |  | niveau 1 | Panneau Calques |
| View › Snap To | Slices | à vérifier |  | niveau 3 | non |
| View › Snap To | Document Bounds | à vérifier |  | non classé | non |
| View › Snap To | All | à vérifier |  | non classé | non |
| View › Snap To | None | à vérifier |  | non classé | non |
| View › Guides | Edit Selected Guides | à vérifier |  | niveau 1 | non |
| View › Guides | Lock Guides | à vérifier | Ctrl+Alt+; | niveau 1 | non |
| View › Guides | Clear Guides | à vérifier |  | niveau 1 | non |
| View › Guides | Clear Selected Guides | à vérifier |  | niveau 1 | non |
| View › Guides | Clear Selected Artboard Guides | à vérifier |  | niveau 1 | non |
| View › Guides | Clear Canvas Guides | à vérifier |  | niveau 1 | non |
| View › Guides | New Guide… | à vérifier |  | non classé | non |
| View › Guides | New Guide Layout… | à vérifier |  | non classé | non |
| View › Guides | New Guides From Shape | à vérifier |  | niveau 1 | non |
| View | Lock Slices | à vérifier |  | niveau 3 | non |
| View | Clear Slices | à vérifier |  | niveau 3 | non |
| View | Pattern Preview | à vérifier |  | non classé | non |
| View | Pixel Art Preview | à vérifier |  | non classé | non |
| Window › Arrange | Tile All Vertically | à vérifier |  | non classé | non |
| Window › Arrange | Tile All Horizontally | à vérifier |  | non classé | non |
| Window › Arrange | 2-up Horizontal | à vérifier |  | non classé | non |
| Window › Arrange | 2-up Vertical | à vérifier |  | non classé | non |
| Window › Arrange | 3-up Horizontal | à vérifier |  | non classé | non |
| Window › Arrange | 3-up Vertical | à vérifier |  | non classé | non |
| Window › Arrange | 3-up Stacked | à vérifier |  | non classé | non |
| Window › Arrange | 4-up | à vérifier |  | non classé | non |
| Window › Arrange | 6-up | à vérifier |  | non classé | non |
| Window › Arrange | Consolidate All to Tabs | à vérifier |  | non classé | non |
| Window › Arrange | Cascade | à vérifier |  | non classé | non |
| Window › Arrange | Tile | à vérifier |  | non classé | non |
| Window › Arrange | Float in Window | à vérifier |  | non classé | non |
| Window › Arrange | Float All in Windows | à vérifier |  | non classé | non |
| Window › Arrange | Match Zoom | à vérifier |  | non classé | non |
| Window › Arrange | Match Location | à vérifier |  | non classé | non |
| Window › Arrange | Match Rotation | à vérifier |  | non classé | non |
| Window › Arrange | Match All | à vérifier |  | non classé | non |
| Window › Arrange | New Window | à vérifier |  | non classé | non |
| Window › Workspace | Essentials | à vérifier |  | non classé | non |
| Window › Workspace | Photography | à vérifier |  | non classé | non |
| Window › Workspace | Painting | à vérifier |  | non classé | non |
| Window › Workspace | Pixel Art | à vérifier |  | non classé | non |
| Window › Workspace | Graphic and Web | à vérifier |  | non classé | non |
| Window › Workspace | Motion | à vérifier |  | non classé | non |
| Window › Workspace | Reset Workspace | à vérifier |  | non classé | non |
| Window › Workspace | New Workspace… | à vérifier |  | non classé | non |
| Window › Workspace | Delete Workspace… | à vérifier |  | non classé | non |
| Window › Workspace | Keyboard Shortcuts… | à vérifier | Ctrl+Alt+Shift+K | non classé | non |
| Window › Workspace | Lock Workspace | à vérifier |  | non classé | non |
| Window | Actions | à vérifier | Alt+F9 | niveau 2 | non |
| Window | Adjustments | à vérifier |  | non classé | non |
| Window | Brush Settings | à vérifier | F5 | niveau 2 | non |
| Window | Brushes | à vérifier |  | non classé | non |
| Window | Channels | à vérifier |  | non classé | non |
| Window | Character | à vérifier |  | non classé | non |
| Window | Character Styles | à vérifier |  | non classé | non |
| Window | Clone Source | à vérifier |  | non classé | non |
| Window | Color | à vérifier | F6 | non classé | Panneau Couleur |
| Window | Glyphs | à vérifier |  | non classé | non |
| Window | Gradients | à vérifier |  | non classé | non |
| Window | Histogram | à vérifier |  | non classé | non |
| Window | History | à vérifier |  | niveau 1 | Panneau Historique |
| Window | Info | à vérifier | F8 | non classé | non |
| Window | Layer Comps | à vérifier |  | non classé | non |
| Window | Layers | à vérifier | F7 | niveau 1 | Panneau Calques |
| Window | Measurement Log | à vérifier |  | non classé | non |
| Window | Modifier Keys | à vérifier |  | non classé | non |
| Window | Navigator | à vérifier |  | non classé | non |
| Window | Notes | à vérifier |  | non classé | non |
| Window | Paragraph | à vérifier |  | non classé | non |
| Window | Paragraph Styles | à vérifier |  | non classé | non |
| Window | Paths | à vérifier |  | non classé | non |
| Window | Patterns | à vérifier |  | non classé | non |
| Window | Properties | à vérifier |  | non classé | Panneau Propriétés |
| Window | Shapes | à vérifier |  | non classé | non |
| Window | Styles | à vérifier |  | non classé | non |
| Window | Swatches | à vérifier |  | non classé | non |
| Window | Timeline | à vérifier |  | niveau 3 | non |
| Window | Tool Presets | à vérifier |  | non classé | non |
| Window | Options | à vérifier |  | non classé | non |
| Window | Tools | à vérifier |  | non classé | non |
| Window | Contextual Task Bar | à vérifier |  | non classé | non |


### 3.4. Panneaux

Source : `panels/registry.rs`.

| Panneau | Français | Textes et réglages relevés dans son code | Flottant par défaut ? | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| Tools | à vérifier | à vérifier | non | non classé | non |
| Color | à vérifier | à vérifier | non | non classé | Panneau Couleur |
| Swatches | à vérifier | Swatch color · Name: · Color Swatch Name · Enter a name for the swatch. | non | non classé | non |
| Gradients | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | non | non classé | non |
| Patterns | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | non | non classé | non |
| Properties | à vérifier | Adjustments | non | non classé | Panneau Propriétés |
| Adjustments | à vérifier | Adjustments | non | non classé | non |
| Character | à vérifier | à vérifier (code commun à plusieurs panneaux : type_tool) | non | non classé | non |
| Paragraph | à vérifier | à vérifier (code commun à plusieurs panneaux : type_tool) | non | non classé | non |
| Navigator | à vérifier | No document · Navigator | non | non classé | non |
| Histogram | à vérifier | No document · Calculating… · Entire Image · Selected Layer · Adjustment Composite | non | non classé | non |
| Info | à vérifier | Click image to choose new color · Info · Drag to move the layer or selection. · Shift and Alt change the move options. · Click to choose a new foreground color · Zoom in · Zoom out | non | non classé | non |
| History | à vérifier | Content-Aware Move Tool · Content-Aware Move Selection | non | niveau 1 | Panneau Historique |
| Actions | à vérifier | Name: · New Set · Select an action first · Message: · Allow Continue · Insert Stop · The dialog names no action · Message · Continue · Stop · Wait for the Actions library to load. · The Actions file is too large. · Answer the open question first. · Select an action first. · … | non | niveau 2 | non |
| Layer Comps | à vérifier | Layer Comps · No document | non | non classé | non |
| Layers | à vérifier | Delete layer | non | niveau 1 | Panneau Calques |
| Channels | à vérifier | No document | non | non classé | non |
| Paths | à vérifier | Align Edges · Locked · The path was kept as the Work Path · The path was discarded · Drag to move the selected path · W: · H: · Set additional pen and path options · Auto Add/Delete · Curve Fit: · Make: · Selection… · Mask · Shape · … | non | non classé | non |
| Brushes | à vérifier | Brushes | non | non classé | non |
| Brush Settings | à vérifier | Stroke preview · Brush Settings | non | niveau 2 | non |
| Styles | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | oui | non classé | non |
| Shapes | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | oui | non classé | non |
| Tool Presets | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | oui | non classé | non |
| Clone Source | à vérifier | à vérifier (code commun à plusieurs panneaux : preset_panels) | oui | non classé | non |
| Character Styles | à vérifier | à vérifier (code commun à plusieurs panneaux : type_panels_ui/styles) | oui | non classé | non |
| Paragraph Styles | à vérifier | à vérifier (code commun à plusieurs panneaux : type_panels_ui/styles) | oui | non classé | non |
| Glyphs | à vérifier | Regular · Glyphs | oui | non classé | non |
| Timeline | à vérifier | Open a document to use the timeline. · Create Video Timeline · Transport · Delete Timeline · Playhead · Audio Track | non | niveau 3 | non |
| Modifier Keys | à vérifier | à vérifier | oui | non classé | non |
| Gradient Editor | à vérifier | Save As Preset · Gradients · Gradient stops | oui | non classé | non |
| Measurement Log | à vérifier | Record Measurements · Select All · Deselect All · Delete selected measurements · Export selected measurements (CSV) | oui | non classé | non |
| Notes | à vérifier | Notes · Click a note to view or edit · Previous note · Next note · Delete note | oui | non classé | non |


### 3.5. Affichages, espaces de travail, ancrage

- **Modes d'affichage** : menu View (zoom, règles, guides, grille, repères commentés, magnétisme, épreuve des couleurs, aperçu 32 bits, rapport de pixels, modes d'écran…) : voir les lignes « View » du § 3.3.
- **Espaces de travail prédéfinis** (`menus/workspace_ui.rs`) : Essentials, Photography, Painting, Pixel Art, Graphic and Web, Motion. On peut en créer, supprimer, réinitialiser, verrouiller ; un espace peut aussi retenir raccourcis, menus et barre d'outils.
- **Organisation** : panneaux ancrés, flottants, ou réduits à une icône ; la barre d'outils s'ancre, flotte et se redimensionne comme un panneau (`panels/registry.rs`, `panels/panel_docking.rs`). Certains panneaux flottent par défaut (colonne du § 3.4).

## 4. TextureCraft (3D)

### 4.1. Outils

Les 9 outils de la barre, dans l'ordre affiché (`ui-egui/src/toolbar.rs`, définition `engine/src/session.rs`, raccourcis `engine/src/tool_cmds.rs`). Pas de sous-outils. En mode « cuisson » (Baking), seuls Paint, Eraser et Polygon fill restent ; en mode « rendu » (Rendering), aucun.

| Place | Anglais | Français | Raccourci | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| 1 | Paint | Peinture | 1 | niveau 1 | Pinceau (B) |
| 2 | Eraser | Gomme | 2 | niveau 1 | Gomme (E) |
| 3 | Path | Tracé | 7 | non classé | non |
| 4 | Projection | Projection | 3 | niveau 2 | non |
| 5 | Polygon fill | Remplissage de polygones | 4 | niveau 2 | non |
| 6 | Smudge | Barbouillage | 5 | non classé | non |
| 7 | Clone | Clonage | 6 | non classé | non |
| 8 | Material picker | — | P | non classé | Pipette (I) ? (prend une matière, pas une couleur) |
| 9 | Geometry mask | Masque de géométrie | 8 | non classé | non |


### 4.2. Options des outils (barre du haut, `toolbar.rs`)

| Outil | Réglages |
|---|---|
| Paint, Eraser, Projection, Smudge, Clone, Path | Taille, Débit (Flow), Opacité du trait, Espacement, Souris paresseuse (+ Distance), symétrie |
| Smudge (en plus) | Force (Strength) |
| Clone (en plus) | message : maintenir V et cliquer le modèle pour choisir la source |
| Path (en plus) | tracé fermé, remplir le tracé, point d'angle, retirer un point, appliquer |
| Polygon fill | mode de remplissage : triangle, polygone, maillage entier, îlot UV ; symétrie |
| Material picker | cliquer le modèle pour prendre sa matière |
| Geometry mask | cliquer une pièce du modèle pour y montrer ou cacher le calque |

Les autres réglages du pinceau (dureté, forme, alpha, pochoir…) sont dans le panneau Properties.

### 4.3. Menus

Source : `ui-egui/src/menus.rs`. Sont grisées « Not available yet » (`UNAVAILABLE`) : réduire et enregistrer (« Save and Reduce File Size »), console Python, ressources en ligne, barre des extensions.

| Menu / sous-menu | Anglais | Français | Raccourci | Livrée ? | Interface figée ? |
|---|---|---|---|---|---|
| File | New Project | — | Ctrl+N | non classé | Fichier › Nouveau projet |
| File | Open | — | Ctrl+O | non classé | Fichier › Ouvrir un projet |
| File › Recent Projects | Clear | Effacer |  | non classé | non |
| File | Open Sample Project | — |  | non classé | Fichier › Ouvrir un projet |
| File | Close | Fermer | Ctrl+F4 | non classé | non |
| File | Save | Enregistrer | Ctrl+S | non classé | Fichier › Enregistrer |
| File | Save As | — | Ctrl+Shift+S | non classé | non |
| File › More Save Options | Save As Template | — |  | non classé | non |
| File › More Save Options | Save and Reduce File Size | — |  | non classé | non |
| File › More Save Options | Save As Copy | — |  | non classé | non |
| File | Remove Unused Resources | — |  | non classé | non |
| File | Import Resources | — |  | non classé | non |
| File | Export Textures | — | Ctrl+Shift+E | niveau 1 | non |
| File | Export Mesh | — |  | non classé | non |
| File | Quit | Quitter | Ctrl+Q | non classé | non |
| Edit | Undo | Annuler | Ctrl+Z | niveau 1 | Édition › Annuler |
| Edit | Redo | Rétablir | Ctrl+Y | niveau 1 | Édition › Rétablir |
| Edit | Project Configuration | — |  | non classé | non |
| Edit | Reimport Mesh | — | Ctrl+Shift+R | non classé | non |
| Edit | Settings | Paramètres |  | non classé | non |
| Mode | Bake Mesh Maps | Précalculer les cartes de maillage | F8 | niveau 3 | non |
| Mode | Painting | Peinture | F9 | non classé | non |
| Mode | Rendering | Rendu | F10 | niveau 3 | non |
| Window › Views | Assets | Ressources |  | non classé | non |
| Window › Views | Baking Log | — |  | niveau 3 | non |
| Window › Views | Common Settings | Paramètres communs |  | non classé | non |
| Window › Views | Display Settings | Paramètres d'affichage |  | non classé | non |
| Window › Views | Export | Exporter |  | non classé | non |
| Window › Views | History | Historique |  | niveau 1 | Panneau Historique |
| Window › Views | Layers | Calques |  | niveau 1 | Panneau Calques |
| Window › Views | Log | Journal |  | non classé | non |
| Window › Views | Mesh Map Bakers | Précalculateurs de cartes de maillage |  | niveau 3 | non |
| Window › Views | Mesh Map Settings | Paramètres des cartes de maillage |  | niveau 3 | non |
| Window › Views | Properties | Propriétés |  | non classé | Panneau Propriétés |
| Window › Views | Renderer Settings | — |  | niveau 3 | non |
| Window › Views | Shader Settings | Paramètres du shader |  | non classé | non |
| Window › Views | Texture Set List | — |  | non classé | non |
| Window › Views | Texture Set Settings | Paramètres de l'ensemble de textures |  | non classé | non |
| Window › Toolbars | Docks | — |  | non classé | non |
| Window › Toolbars | Tools | Outils |  | non classé | non |
| Window › Save UI Layout | Painting Mode | — |  | non classé | non |
| Window › Save UI Layout | Rendering Mode | — |  | niveau 3 | non |
| Window › Save UI Layout | Baking Mode | — |  | niveau 3 | non |
| Window | Load UI Layout | Charger une disposition |  | non classé | non |
| Window | Hide UI | Masquer l'interface | Tab | non classé | non |
| Window | Reset UI | Réinitialiser l'interface |  | non classé | non |
| Viewport | Display Material | — | M | non classé | non |
| Viewport | Display Next Channel | — | C | non classé | non |
| Viewport | Display Previous Channel | — | Shift+C | non classé | non |
| Viewport | Display Next Mesh Map | — | B | niveau 3 | non |
| Viewport | Display Previous Mesh Map | — | Shift+B | niveau 3 | non |
| Viewport | Show Entire Mesh/Path | — | F | non classé | non |
| Viewport | Enable Quick Mask | — | Y | non classé | non |
| Viewport | Edit Quick Mask | — | U | non classé | non |
| Viewport | Invert Quick Mask | — | Ctrl+Shift+I | non classé | non |
| Help | Release Notes | — |  | non classé | non |
| Help | Documentation | — |  | non classé | non |
| Help | Shortcuts List | — |  | non classé | non |
| Help | Discord | — |  | non classé | non |
| Help | Report a Bug | — |  | non classé | non |
| Help | Show Log | — |  | non classé | non |
| Help | Export Log | — |  | non classé | non |
| Help | Check for Updates | — |  | non classé | non |
| Help | About TextureCraft | À propos de TextureCraft |  | non classé | non |


### 4.4. Panneaux

Source : `ui-egui/src/docking.rs`.

| Panneau | Français | Textes et réglages relevés dans son code | Livrée ? | Interface figée ? | Source |
|---|---|---|---|---|---|
| Viewport | Affichage | No GPU renderer available · Save view as camera · View camera · Place path points on the mesh · Size · Hardness · Flow · Angle · Projection paints in the 3D view | non classé | non | viewport.rs, viewport |
| Assets | Ressources | Search · Clear · My smart masks · My smart materials · Rescan the library folder · Favorite · My brushes · Use this brush (with its size) · Delete this brush · Replace with the current brush · Rename this brush · Brush name · Save current brush · Import resources... · … | non classé | non | shelf.rs, shelf_toolbar.rs, shelf_tabs.rs |
| Assets (second panneau) | — | à vérifier | non classé | non | shelf_second.rs |
| Mesh Map Settings | Paramètres des cartes de maillage | No Parameters · Color Source · Vertex Color · Material Color · File ID · Mesh ID / Polygroup · Submesh · Color Generator · Random · Hue Shift · Grayscale · Secondary Rays · Min Occluder Distance · Max Occluder Distance · … | niveau 3 | non | bake_mode/map_settings.rs |
| Common Settings | Paramètres communs | Common Settings · Output Settings · Antialiasing · Dilation Width · Apply Diffusion · High-Poly Parameters · Use Low Poly Mesh as High Poly Mesh · Ignore Backface · Match · Always · By Mesh Name · Low Poly Mesh Suffix · High Poly Mesh Suffix · Ignore Backface Suffix · … | non classé | non | bake_mode/common_settings.rs |
| Mesh Map Bakers | Précalculateurs de cartes de maillage | Common Settings · Synchronize Common Settings · Presets · Preset name · Save Preset · No saved presets · Apply to All Texture Sets · Check All · Mesh Map Bakers Menu · Check All Mesh Maps · Uncheck All Mesh Maps · Invert Checked Mesh Maps · Apply Checked to More Texture Sets... · Apply Checked to All Texture Sets · … | niveau 3 | non | bake_mode/mesh_map_bakers.rs |
| Texture Sets | Ensembles de textures | Show or hide texture sets · Visibility · Show only the selected texture set · Texture set list settings · Descriptions · Hide texture set · Show texture set · Show UV tiles · Hide UV tiles · No description | non classé | non | texture_set_list.rs, texture_set_list |
| Layers | Calques | Add effect · Add mask · Add paint layer · Add fill layer · Add smart material · Add folder · Remove layer · Material · Textures · Alphas · Resources · Smart materials · Your assets | niveau 1 | Panneau Calques | layer_panel.rs, layer_toolbar.rs |
| Texture Set Settings | Paramètres de l'ensemble de textures | General Properties · Name · Description · Size · Lock Size · UV tiles (UDIM) · Shader Instance · Channels · Add or remove channels · Normal mixing · Height to normal method · Height to normal strength · Needs an Ambient occlusion mesh map · Ambient occlusion mixing · … | non classé | non | texture_set_settings.rs, channel_manager.rs |
| Properties | Propriétés | Grayscale · Material · Fill · Symmetry · Hide projection gizmos · Show projection gizmos · Projection · Tiling · Physical size · Scale · Filtering and edges · Filtering · UV Wrap · Shape crop · … | non classé | Panneau Propriétés | fill_panel.rs, paint_section.rs, mask_paint_panel.rs, filter_properties.rs |
| Display Settings | Paramètres d'affichage | View mode · Environment · Override environment map color space · Auto · Environment Opacity · Environment Exposure (EV) · Environment Blur · Environment Rotation · Environment Alignment · Cast shadows · Computation mode · Shadows opacity · Preset · Restore · … | non classé | non | display_settings.rs |
| Shader Settings | Paramètres du shader | Undo · Redo · Instance name · Reset · Base Surface · AO Intensity · Specular · Enable anisotropy · Index of refraction · Use IOR for specular reflection · Enable specular color · Transmission · Enable transmission · Subsurface · … | non classé | non | shader_settings.rs |
| History | Historique | Show or hide the layer · Expand or collapse the folder · Select the layer content · Mask on · Mask off · Add mask · Blending mode of the displayed channel · Enable or disable the effect · Remove effect · Blending mode of the effect · Rename effect · Copy effect · Cut effect · Paste effect · … | niveau 1 | Panneau Historique | dock.rs |
| Log | Journal | Copy to clipboard · Clear · Clear all · Clear selected · Warnings · Log horizontal scrollbar · Log vertical scrollbar | non classé | non | log_panel.rs |
| Baking Log | — | Waiting · Loading · Loaded · Not loaded · Canceled · No match · Show only rows with an issue · Every high poly file so far loaded. · Every part so far has its partner. · Match · By Mesh Name · Baking · Baked · Not baked | niveau 3 | non | baking_log, baking_log.rs |
| Export | Exporter | Export · Export Mesh... · Export Textures... | non classé | non | export_panel.rs |
| Renderer Settings | — | à vérifier | niveau 3 | non | render_mode.rs, render_mode |


### 4.5. Affichages, modes, ancrage

- **Vues** : 3D et 2D (UV) côte à côte, 3D seule ou 2D seule (`ViewLayout` ; touches F1 à F4 d'après `docs/features.md`).
- **Ce qu'on peut afficher** (`view_mode_picker.rs`, `ViewMode` de `engine/src/session.rs`) : matière éclairée, un seul canal, une carte cuite du modèle (occlusion, courbure, position…), damier UV (densité et coutures), masque d'un calque, normale ; matière neutre.
- **Trois modes** : Painting (peindre), Baking (cuisson des cartes), Rendering (rendu en lancer de rayons).
- **Organisation** : panneaux séparés, empilés en onglets ou flottants, panneaux fermés rouverts à leur place ; dispositions enregistrables et chargeables, une par mode (`docking.rs`, `named_layouts.rs`). Pas d'espaces de travail nommés fournis d'origine (à vérifier).

## 5. Outils présents dans plusieurs applis

Les mêmes besoins existent dans deux ou trois applis : ce sont des **doublons possibles entre les espaces** Dessin, Peinture et 3D. Les noms sont ceux du code ; un même nom ne veut pas dire un même comportement (vecteur, pixels ou 3D).

| Besoin | VectorCraft | PhotoCraft | TextureCraft | Interface figée |
|---|---|---|---|---|
| Sélectionner / déplacer | Selection, Direct Selection | Move, Path Selection, Direct Selection | — | Sélection (V), Sélection directe (A) |
| Zone à main levée / couleur voisine | Lasso (3), Magic Wand | Lasso (3), Magic Wand, Quick Selection | — (menu des masques : à vérifier) | Lasso (L), Baguette (W) |
| Plume et points d'ancrage | Pen, Add / Delete Anchor Point, Anchor Point, Curvature | Pen, Add / Delete Anchor Point, Convert Point, Curvature Pen | Path | Plume (P) |
| Formes | Rectangle, Ellipse, Polygon, Star, Line Segment… | Rectangle, Ellipse, Triangle, Polygon, Star, Line, Custom Shape | — | Formes (M) |
| Texte | Type (7 variantes) | Horizontal / Vertical Type (+ masques) | texte en décalcomanie (menus / ressources : à vérifier) | Texte (T) |
| Pinceau | Paintbrush, Blob Brush | Brush, Mixer Brush | Paint | Pinceau (B) |
| Crayon | Pencil | Pencil | — | Crayon (N) |
| Gomme | Eraser, Path Eraser | Eraser (3) | Eraser | Gomme (E) |
| Cloner | — | Clone Stamp | Clone | — |
| Étaler | (Symbol et déformation, autre chose) | Smudge | Smudge | — |
| Dégradé | Gradient | Gradient | dégradé en remplissage : à vérifier | Dégradé (D) |
| Remplir | Live Paint Bucket, Fill Area | Paint Bucket | Polygon fill | Remplissage (G) |
| Prendre une couleur | Eyedropper | Eyedropper | Material picker (une matière) | Pipette (I) |
| Se déplacer dans la vue | Hand, Zoom, Rotate View | Hand, Zoom, Rotate View | caméra à la souris | Main (H), Zoom (Z) |
| Calques, historique, couleur | panneaux Layers, History, Color, Swatches | idem | Layers, History (couleur dans Properties) | Couleur, Calques, Historique |

## 6. Non classés qui pourraient servir à une livrée

**PROPOSITION de lecture, rien n'est classé : Charles décide.** Éléments marqués « non classé » dans les tableaux, qui touchent de près à la fabrication d'une livrée :

- **VectorCraft** : Lasso et Magic Wand ; Eraser, Scissors et Knife (couper une bande) ; Free Transform (ajuster un logo) ; Mirror & Cut ; Objects on Path (répéter un motif le long d'une ligne) ; Rectangular Grid, Arc, Spiral ; panneaux Color Guide, Color Themes et Color Wheel (harmonies de couleurs d'une VTC) ; Asset Export.
- **PhotoCraft** : Move (déplacer) ; Smudge ; Dodge / Burn (ombres et reflets) ; Custom Shape ; panneaux Color, Swatches, Navigator, Patterns, Gradients, Glyphs ; menu Select › Color Range (à vérifier dans le tableau).
- **TextureCraft** : Path (peindre le long d'une courbe, pour un liseré) ; Geometry mask (limiter un calque à une pièce) ; Material picker ; damier UV et vue des coutures ; panneaux Texture Set Settings (taille de la texture) et Export.

## 7. Ce qui reste à vérifier

- Le **français de PhotoCraft** (dépôt `craft-i18n` non cloné).
- Ce qui est **réellement actif** à l'écran : entrées grisées, outils cachés dans la barre simple, extensions absentes d'une version allégée. Seul un essai de l'appli compilée le dirait.
- Le **détail champ par champ** des options d'outils de VectorCraft et des fenêtres de réglages des trois applis (filtres, effets, styles) : seuls leurs noms de menu sont ici.
- Les colonnes **Livrée ?** et **Interface figée ?** : rapprochements par le nom.
