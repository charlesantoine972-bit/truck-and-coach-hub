# Atelier livrée : reprise de VectorCraft, PhotoCraft et TextureCraft

**Statut : PROPOSITION, à faire valider par Charles avant le premier lot de code.**
Seules les paroles de Charles (point 1, « Précisions de Charles », « Ordre de départ ») sont VALIDÉES ; tout le reste (mesures, classement, lots, architecture, mise en œuvre) est une proposition.

Date : 10 décembre 2026. Rédigé à partir des dépôts publics, lus sans rien compiler :

- `storytold/vectorcraft` @ `3279b9d` ;
- `storytold/photocraft` @ `e4ffb9b` ;
- `storytold/texturecraft` @ `e29ea4d`.

Sources lues : README, ROADMAP, `docs/features.md` (TextureCraft), les tableaux de parité, `Cargo.toml`, `rust-toolchain.toml`.
Relu le 10 décembre par `ux-researcher` (hypothèses non testées) et `desktop-app-engineer` (vérifié dans le code des trois applis). Leurs corrections sont intégrées ci-dessous ; leurs idées hors demande sont au point 11.

## 1. Décision (VALIDÉE, Charles, 10 décembre)

> « Non, on va reprendre les 3. […] Pour les 2 plus grosses, on va les mettre en plusieurs lots de fonctionnalités : les
> fonctionnalités très importantes, celles qu'on pourrait vraiment se passer, et ce qui n'est pas du tout important.
> Utiliser la méthode de Donald Rumsfeld et se dire : voilà, qu'est-ce qui est super important ? »

| Espace | Appli reprise |
|---|---|
| Dessin | VectorCraft |
| Peinture | PhotoCraft |
| 3D | TextureCraft |

**PROPOSITION de mise en œuvre** (relayée par la session principale, pas dite par Charles, à valider) :

- Licence d'origine MIT, reprise dans un **programme séparé sous GPL v3** (comme `tch-livree`). La Diamond le lance et échange avec lui par fichiers.
- **Retirer** :
  - les noms, logos et icônes (`docs/brand/LICENSE-brand.txt` impose de les enlever d'une version modifiée) ;
  - la mise à jour automatique, le cloud et les comptes ;
  - l'IA ;
  - le serveur de pilotage et le MCP ;
  - les greffons wasmi ;
  - l'import DWG (MPL).
- **Garder** `LICENSE-MIT` et la NOTICE de chaque appli.

> **Précision technique (à confirmer par Charles)** — ajoutée après relecture, la décision ci-dessus n'est pas modifiée :
>
> - La licence d'origine est en fait **« MIT OR Apache-2.0 »** (au choix) : chaque dépôt contient `LICENSE-MIT` **et** `LICENSE-APACHE`. On peut reprendre le code sous MIT, comme prévu, mais il faut l'écrire noir sur blanc. La reprise sous GPL v3 reste possible.
> - Les greffons **wasmi** n'existent que dans VectorCraft et PhotoCraft, pas dans TextureCraft.
> - Le serveur de pilotage et le MCP portent ces noms dans le code : `vectorcraft-mcp`, `rmcp`, `craft-control`, `craft-automation` (TextureCraft), `photocraft-automation` (PhotoCraft). L'import DWG passe par `craft-dwg` / `acadrust` (MPL).
> - La mise à jour automatique (`craft-update`) est dans PhotoCraft et TextureCraft ; dans TextureCraft, c'est la toute première action au démarrage.

### Précisions de Charles (VALIDÉES, 10 décembre)

1. **Des bases en alpha, c'est accepté** : « C'est de l'alpha, ils ne sont pas encore sortis, je les utilise comme base, OK. »
2. **La rupture d'interface est voulue** : « Pour une cassure, c'est une cassure, c'est ce que je veux. Ce morceau de l'application est vraiment une zone pour le créateur de livrée. »
3. **On reste sur ETS pour le moment** : « Ça peut devenir un logiciel à tout faire, mais non, non. On va rester sur ETS pour le moment. »
4. **Une brique réutilisable**, à côté du noyau et de l'interface. Charles : « Faire une librairie technique : d'un côté le noyau, de l'autre l'interface et ses règles, et de l'autre, une fois terminé, le logiciel de création. Au cas où je dois le réutiliser. »
5. **Deux versions de l'Atelier** : « La branche technique est celle qui est raccordée aux mises à jour des outils qu'on utilise. La version officielle n'est pas raccordée avant test. Avoir 2 versions du logiciel. »

**PROPOSITION de mise en œuvre des précisions** (pas dite par Charles, à valider) :

- Habiller l'Atelier de nos couleurs quand c'est simple (`craft-theme`).
- Documenter le contrat Diamond ↔ Atelier dans `CONTRAT-NOYAU.md`.
- Isoler ce qui est propre au jeu (véhicules, templates, `.scs`) dans un module branché sur la brique.
- Garder la GPL v3 de l'Atelier séparée du noyau non libre : fichiers et arguments, jamais de code lié.
- La version technique suit ArtCraft ; la version officielle, livrée avec la Diamond, reste figée sur une version testée et n'avance qu'après les tests et l'accord de Charles.

### Ordre de départ (VALIDÉ, Charles, 10 décembre)

> « Je mets mon veto et on fait les 3 d'un coup pour le début. Pourquoi en faire 2 quand on peut en faire 3. »

Les trois applis avancent ensemble dès le premier lot. *(PROPOSITION : concrètement, les lots S1, S2 et S3 du point 6 se font pour les trois applis en même temps.)*

## 2. Ce qu'on a mesuré

| | VectorCraft | PhotoCraft | TextureCraft |
|---|---|---|---|
| Rôle d'origine | Illustration vectorielle | Retouche et peinture d'images | Peinture de textures en 3D |
| Maturité annoncée par ses auteurs | alpha ; environ 77 % pour un usage « essentiel » | alpha ; environ 61 % pour un usage « essentiel » | non chiffrée ; fonctions listées en détail |
| craft-libs (commit figé) | `91e4160` | `16bddc3` | `31eba2a` |
| egui (fork storytold, 0.37) | `6efc317` | `c455004` | `c455004` |
| winit | `3fd7ae6` (le même pour les trois) | | |
| Rust demandé | 1.100.0, édition 2024 | 1.100.0, édition 2024 | édition 2024 |
| Rust de l'appli seule, hors craft-libs (copie partielle) | environ 190 000 lignes | environ 87 000 lignes | environ 78 000 lignes |
| Ouvre un fichier passé au lancement | oui | oui (`photocraft [fichiers…]`) | oui (`texturecraft <fichier>`) |
| Une seule fenêtre à la fois (instance unique) | oui | oui | non relevée |
| Français | oui, traductions dans le dépôt | dans un **autre dépôt** (`storytold/craft-i18n`) | dans un **autre dépôt** (`storytold/craft-i18n`) |
| AccessKit (lecteurs d'écran) | présent | présent | présent |
| DDS (format des textures du jeu) | non trouvé | **lit et écrit** : lecture du premier niveau, BC1 à BC3 ou non compressé ; écriture non compressée ou BC1 à BC3, mipmaps en option (fenêtre « Options DDS ») ; BC4 à BC7 refusés | non trouvé |
| Taille d'un programme compilé | inconnue | inconnue | environ 27 à 31 Mo (seul chiffre connu) |

Pour Charles :

- Chaque appli suit son propre commit de craft-libs, et la sortie L0 suit encore un autre commit (`dc2aee1`). Les trois applis ne peuvent donc pas partager un même programme sans travail de réalignement.
- La Diamond est en édition Rust 2021 ; VectorCraft et PhotoCraft imposent Rust 1.100.0 et l'édition 2024. Il faut donc **un projet de compilation (espace de travail Cargo) séparé par appli**, sans mélange avec celui de la Diamond.
- **Le français de PhotoCraft et TextureCraft n'est pas dans leur dépôt.** Il vient d'un dépôt à part (`storytold/craft-i18n`, version notée dans `craft-i18n.rev`). Sans lui, la compilation réussit quand même, mais en anglais, avec un simple avertissement. Il faut donc l'embarquer nous-mêmes et faire échouer la compilation s'il manque.
- **Instance unique** (VectorCraft et PhotoCraft) : si l'appli est déjà ouverte, le nouveau lancement passe la main à la fenêtre existante et se ferme aussitôt. La Diamond croirait alors que le travail est fini. À traiter au lot S3.
- **TextureCraft fait déjà l'essentiel d'une livrée** :
  - peindre directement sur le modèle 3D ;
  - poser une image ou un logo comme décalcomanie, avec miroir X ;
  - écrire du texte avec les polices installées ;
  - symétrie ;
  - vue 2D des UV (le « patron » à plat de la carrosserie) à côté de la vue 3D.

  C'est la plus petite des trois, et peut-être l'espace qui apporte le plus. Mais cela reste à prouver sur de vraies cabines (inconnues 2 et 3).
- **DDS** (vérifié dans les clones le 10 décembre) : seul PhotoCraft lit et écrit le DDS (`docs/file-format-parity.md`, ligne « DirectDraw Surface », par les codecs de craft-libs). Aucune trace de DDS dans le code ni les `Cargo.toml` de VectorCraft et TextureCraft. La brique `craft-dds` existe dans craft-libs (la sortie L0 s'en sert déjà pour écrire le mod), ce qui rendrait l'ajout possible. Voir l'inconnue 16 et le point 11.
- **Ce que la sortie L0 fait déjà** : vue 3D, import d'un PNG, création du mod. Ce qui manque au joueur, c'est un **éditeur** pour fabriquer ce PNG.

## 3. Grille de Charles, appli par appli

Légende :

- **1** : indispensable pour une livrée (premiers lots).
- **2** : important, mais on peut s'en passer au début (lots suivants).
- **3** : pas important pour une livrée (retiré ou masqué).

### Pour les trois applis (niveau 1)

- **Template du jeu en calque verrouillé, toujours au-dessus** du dessin, avec réglage d'opacité et mode « Produit » (on voit les traits du template sans cacher la peinture). **Il n'est jamais exporté.**
- **Symétrie gauche / droite** : « refléter » dans Dessin, « dupliquer et retourner le calque ou la sélection » dans Peinture, symétrie X dans 3D.
- **Saisie d'une couleur en hexadécimal ou en RVB** (reprendre exactement la couleur d'une VTC).
- **Débord aux coutures** : à l'export, la couleur est étendue de quelques pixels au-delà des bords de chaque îlot UV (sinon un liseré apparaît aux coutures et de loin dans le jeu). En 2D, un rappel « peindre au-delà du trait » s'affiche.
- **Export PNG** à la taille exacte du template (voir les règles du point 5).

### VectorCraft (Dessin : logos, lettrage, bandes, formes nettes)

| Niveau | Fonctions |
|---|---|
| **1** | Plume et courbes de Bézier ; sélection et sélection directe ; formes (rectangle, ellipse, polygone, étoile, ligne) ; déplacer, tourner, mettre à l'échelle, aligner ; **refléter** ; calques et groupes ; remplissage, contour, dégradés ; nuancier et pipette ; texte avec police, taille, approche, et texte vectorisé ; Pathfinder (unir, soustraire, intersection) ; **décalage de tracé** (contour parallèle, pour les liserés) ; masque d'écrêtage ; guides et magnétisme ; annuler et historique ; template au-dessus (voir « Pour les trois ») ; **import SVG, PDF, AI, PNG et JPEG** (les logos des VTC sont surtout en PNG) ; export PNG à la taille exacte du template |
| **2** | Import EPS ; Shape Builder et Live Paint ; formes répétées en miroir ou en cercle ; texte sur un tracé ; effets (ombre portée, lueur, contour multiple) ; formes, pinceaux et profils d'épaisseur ; symboles ; déformation par enveloppe ; transitions (blends) ; masques d'opacité ; recoloration de l'illustration ; vectorisation d'une image (Image Trace, voir inconnue 6) |
| **3** | Plusieurs plans de travail ; 3D Revolve et matériaux ; grille de perspective ; cotations ; graphiques ; CAO (DXF, DWG) ; impression, séparations, PDF/X ; export pour écrans et tranches ; variables et données ; texte vertical CJK ; outils de découpe (couture, plotter) ; import Affinity et CorelDraw ; greffons, MCP, IA |

### PhotoCraft (Peinture : à main levée, photos, textures, retouches)

| Niveau | Fonctions |
|---|---|
| **1** | Calques (pixels, groupes, opacité, modes de fusion) ; masques de calque ; pinceau, crayon, gomme ; pot de peinture, **remplissage par motif** et dégradé ; pipette ; sélections (rectangle, ellipse, lasso, baguette magique) ; transformation libre (échelle, rotation, perspective, déformation) ; **dupliquer et retourner un calque ou une sélection** ; texte ; formes simples ; **guides, règles, grille et magnétisme** ; annuler et historique ; réglages simples (teinte et saturation, luminosité et contraste, niveaux) ; contour et ombre portée sur un calque ; template au-dessus (voir « Pour les trois ») ; **import PNG, JPEG, PSD avec calques, TIFF** ; export PNG à la taille du template |
| **2** | **Export PSD** (voir inconnue 5) ; courbes, mappage de dégradé ; objets dynamiques ; création de motifs ; tampon de duplication ; flou et netteté ; filtres de déformation (onde, torsion) ; sélection du sujet et sélection rapide ; moteur de pinceau complet avec pression du stylet ; styles de calque complets ; actions ; import Paint.NET, GIMP, Krita |
| **3** | Camera Raw et photo de calcul ; retouche photo (correcteur, yeux rouges, remplissage selon le contenu) ; modes CMYK et Lab, 16 et 32 bits ; gestion ICC avancée et épreuvage ; impression ; vidéo et montage ; tranches web ; HDR, EXR, FITS ; import Affinity ; greffons, MCP, IA |

### TextureCraft (3D : voir et peindre sur le véhicule)

| Niveau | Fonctions |
|---|---|
| **1** | Ouvrir le modèle du véhicule (OBJ ou glTF, fourni par `tch-livree`) avec ses UV ; une seule texture, à la taille du template ; pinceau et gomme sur la couleur ; **décalcomanie** (logo ou image posé sur la carrosserie, avec miroir X) ; **texte en décalcomanie** ; **importer un PNG ou un SVG comme calque ou décalcomanie depuis le dossier de session** (ce qu'on a fait dans Dessin ou Peinture) ; symétrie X ; calques de peinture et de remplissage ; vue 3D et vue 2D UV côte à côte ; export de la couleur en PNG à la taille du template |
| **2** | Masques de calque ; filtres (teinte, niveaux, flou) ; outil de projection d'image ; pochoir ; remplissage par îlot UV ; préréglages de pinceau ; garder ses propres pinceaux |
| **3** | Les autres canaux de matière (métal, rugosité, relief, normale, émissif…) : la livrée du jeu ne prend que la couleur ; cuisson des cartes du modèle ; matières et masques intelligents (rouille, usure) ; rendu en lancer de rayons ; tuiles UDIM ; exports Unreal, Unity, USD, MaterialX ; import FBX, Alembic, USD ; lien MaterialCraft ; CLI et MCP |

### Retiré du code (en plus de la décision du point 1)

Relevé par `desktop-app-engineer` :

- VectorCraft : `vectorcraft-thumbnail-handler` (une extension de l'Explorateur Windows qui s'installe dans le système), `vectorcraft-plugin-worker`, `crates/js`, `scriptcheck` ;
- PhotoCraft et TextureCraft : `craft-nightly` ;
- les trois : les versions web (`*-web`) et en ligne de commande (`*-cli`).

## 4. Ce qu'on ne sait pas encore (à la Rumsfeld)

Les décisions qui reviennent à Charles sont au point 10. Ici, seulement ce qu'il faut vérifier.

### Bloquant avant la 3D (à vérifier avant T1)

- **2. Le côté qui semble en miroir** : sur certaines cabines, des UV partagés ou retournés font qu'un trait peint d'un côté apparaît aussi de l'autre côté. On l'a déjà vu à l'étape 3. Il faut tester TextureCraft sur deux cabines réelles avant de promettre la peinture en 3D.
- **3. Accessoires qui partagent la texture de la cabine** : TextureCraft peint par matière. Il faut vérifier qu'on peut lui donner « cabine + accessoires partagés » comme une seule texture.
- **4. Vectoriel ou peinture d'abord** : les créateurs de livrées commencent-ils plutôt par un logo vectoriel (Dessin) ou par de la peinture (Peinture) ? La réponse aide à décider l'ordre des lots du niveau 1, après S3 (point 6).

### À vérifier avec des créateurs de livrées

- **5. PSD** : les PSD écrits par PhotoCraft ne sont pas encore toujours acceptés par Photoshop (selon ses auteurs). Compte-t-on sur l'échange de PSD avec d'autres graphistes ?
- **6. Image Trace** (passer d'un logo flou à des tracés nets) : niveau 1 ou 2 ?
- **7. Stylet et tablette graphique** : combien de joueurs en ont un ?
- **11. Le canal de transparence de la texture** : la couleur de fond se choisit en jeu. La transparence du PNG a-t-elle un effet en jeu, et lequel ?
- **12. Les outils actuels des créateurs** (Photoshop, GIMP, Paint.NET, Photopea) : c'est la référence à laquelle ils compareront l'Atelier.
- **16. Le DDS dans les trois applis** : Charles cite Paint.NET, qui lit et écrit le DDS, comme l'outil de référence des créateurs. Faut-il que chaque appli ouvre et enregistre le DDS (reprendre une texture du jeu, échanger avec Paint.NET) ? Aujourd'hui seul PhotoCraft le fait (point 2).

### Mesurable par nous, sans Charles

- **9. Accessibilité** : egui passe par AccessKit, mais le niveau réel avec NVDA ou Narrateur n'est pas connu. À mesurer par `accessibility-auditor` sur la première version compilée.
- **10. Machines faibles** : les trois applis passent par wgpu (la carte graphique). Leur tenue sur les PC des joueurs n'est pas connue.
- **13. Les UV sortis par `tch-livree` collent-ils au template ?** Et l'extraction locale du modèle 3D du jeu vers un fichier OBJ est-elle permise par la licence du jeu ?
- **14. Taille réelle des templates** (2048 ou 4096 pixels) et tenue de chaque appli à 4096 × 4096 avec 20 à 30 calques.
- **15. Taille de l'installeur** : le chiffre « 0,5 à 1 Go de plus » n'a **pas été mesuré**. Le seul chiffre connu : environ 27 à 31 Mo pour le programme TextureCraft. À mesurer dès le lot S2-T.

(Les numéros 1 et 8 de la version précédente, noms des applis et taille acceptable de l'installeur, sont des décisions : point 10.)

### Vérifications peu chères, dans l'ordre

1. **Quatre questions à Charles** : les logos des VTC arrivent-ils en PNG ou en SVG ? Vise-t-on des débutants ou des habitués de Photoshop ? Peint-on aussi le châssis et les accessoires ? Échange-t-on des PSD ?
2. **Étude de 15 à 20 livrées publiées** : ce qui est vectoriel, peint, photo ; ce qui est sur les accessoires.
3. **Sondage de 5 questions sur un Discord VTC**, posté par Charles lui-même.
4. **Test technique T0, une demi-journée** : TextureCraft d'origine, sans modification, avec un OBJ exporté à la main pour deux cabines, dont une à UV partagés. Il répond aux inconnues 2, 3 et 13. Le code de T0 est jeté ensuite.

## 5. Règles techniques indispensables (relevées dans le code)

Sans elles, on perd du travail du joueur ou on ouvre une faille. Elles entrent dans les lots du socle.

1. **Ne jamais tuer une appli de dessin.** Aujourd'hui, « Installer et fermer » (`version_installer`) appelle `tch_livree::fermer()`, qui arrête le programme de force. Avec une appli de dessin ouverte, le joueur perdrait son travail. Et sans la fermer, l'installeur ne peut pas remplacer le programme encore ouvert.
   Règle : tant qu'une appli de l'Atelier est ouverte, « Installer et fermer » est refusé, ou bien demande au joueur d'enregistrer et de fermer. Jamais d'arrêt forcé.
2. **Instance unique** (VectorCraft, PhotoCraft) : la désactiver quand c'est la Diamond qui lance l'appli, ou faire signaler la fin par un fichier dans le dossier de session plutôt que par la fermeture du programme.
3. **Action « Terminer » dans chaque appli** : aucune des trois ne sait écrire dans `sortie/`. Il faut coder dans chacune un bouton qui écrit le PNG et un petit fichier qui le décrit (pièce, taille, empreinte du fichier).
4. **L'interface ne donne jamais de chemin.** La variante de `livree.creerMod` qui lit des fichiers reçoit seulement un identifiant de session. Le Rust en déduit le dossier `<données>/Atelier livrée/sessions/<identifiant>/` et refuse tout le reste.
5. **La session garde sa copie** de l'index du véhicule et des templates. Aujourd'hui, `creer_mod` lit l'index du dernier véhicule préparé : si le joueur en a préparé un autre entre-temps, le mod serait faux. L0 vérifie que la session et l'index correspondent.
6. **Format du PNG** : `decoder_png` refuse les PNG à palette. Chaque appli exporte en RGBA 8 bits, sRGB, sans profil de couleur, une image par pièce ; le fichier de description dit quelle pièce correspond à quel fichier.
7. **Données des applis rangées dans la Diamond** : TextureCraft enregistre ses sauvegardes automatiques dans son propre dossier. Les trois applis doivent ranger leurs données sous `<données>` de la Diamond.

### Risques notés

- **Signature** : `diamond.yml` ne signe rien. Trois programmes graphiques de plus, non signés, risquent de fausses alertes d'antivirus. À traiter avec le socle.
- **Durée de compilation** dans GitHub : craft-libs compilé trois fois, à trois versions différentes. À chiffrer au lot S2.
- **Mises à jour** : sans `craft-update`, l'Atelier n'est mis à jour que par l'installeur de la Diamond. La Diamond vérifie la version de l'Atelier avant de le lancer.

## 6. Découpage proposé en lots

Ce découpage suit l'ordre de priorité : socle d'abord, puis le niveau 1, puis le niveau 2. Le niveau 3 est retiré dès le socle quand c'est simple (menus masqués), sinon plus tard.

### Socle commun (avant toute fonction)

- **S1. Dépôt séparé sous GPL v3**, par exemple `tch-atelier/` à côté de `tch-livree/`, programme distinct.
  - Les trois applis y entrent à leur commit actuel ; le README indique leur origine et la licence choisie (MIT, point 1).
  - On garde `LICENSE-MIT`, `LICENSE-APACHE` et la NOTICE de chacune.
  - **Un espace de travail Cargo par appli**, avec sa propre version de Rust (point 2).
- **S2. Compilation sans réseau ni marque** :
  - retirer les noms, logos et icônes ;
  - retirer `craft-update`, le cloud et les comptes, l'IA, le serveur de pilotage et le MCP, les greffons wasmi (V et P), l'import DWG, et ce qui est listé au point 3 « Retiré du code » ;
  - **embarquer les traductions** (`craft-i18n`) et faire échouer la compilation si le français manque ;
  - compiler hors ligne (`cargo vendor`) ;
  - mesurer la taille du programme et la durée de compilation.

  Un lot par appli : **S2-V, S2-P, S2-T**.
- **S3. Lancement depuis la Diamond et échange par fichiers** :
  - la Diamond prépare un **dossier de session commun aux trois applis** : template PNG, copie de l'index du véhicule et, pour la 3D, le modèle exporté par `tch-livree`. Chaque appli lit et écrit dans ce même dossier les PNG et SVG des autres (un logo fait dans Dessin se pose ensuite dans 3D) ;
  - elle lance l'appli sur ce dossier ;
  - l'appli enregistre son travail et, par « Terminer », un PNG par pièce dans `sortie/` avec son fichier de description (règles 3 et 6 du point 5) ;
  - la Diamond reprend ces PNG et les passe à la sortie L0 (`.scs`), par la variante de `livree.creerMod` qui reçoit un identifiant de session (règles 4 et 5) ;
  - instance unique et données rangées dans la Diamond (règles 2 et 7).

  Un lot par appli (**S3-V, S3-P, S3-T**), plus un **lot Diamond** qui contient aussi la règle de mise à jour (règle 1).
- **S4. Export du modèle 3D en OBJ ou glTF par `tch-livree`** (GPL, comme lui). Il faut pour TextureCraft.
- **T0. Test jetable de TextureCraft** (une demi-journée, point 4). Il ne livre rien ; il dit si la 3D tient sur de vraies cabines.

### Niveau 1, par appli

| Lot | Appli | Contenu |
|---|---|---|
| T1 | TextureCraft | Projet ouvert directement sur le véhicule et le template ; menus réduits aux fonctions de niveau 1 ; export PNG au format du template. Dépend de S4 et des inconnues 2, 3 et 13 |
| T2 | TextureCraft | Décalcomanie et texte avec miroir, import depuis le dossier de session, vérifiés sur des cabines réelles |
| V1 | VectorCraft | Plan de travail à la taille du template, template au-dessus verrouillé ; menus et outils réduits au niveau 1 |
| V2 | VectorCraft | Imports SVG, PDF, AI, PNG et JPEG vérifiés sur des logos réels ; export PNG |
| P1 | PhotoCraft | Document à la taille du template, template au-dessus verrouillé ; outils réduits au niveau 1 |
| P2 | PhotoCraft | Imports PSD et TIFF avec calques, vérifiés ; export PNG |

### Ordre des lots

**VALIDÉ (Charles, 10 décembre, point 1)** : les trois applis ensemble dès le premier lot. **PROPOSITION** qui en découle : S1, S2 et S3 pour les trois applis en même temps (S2-V, S2-P, S2-T ensemble, puis S3-V, S3-P, S3-T et le lot Diamond).

**Risques connus** (relevés par `desktop-app-engineer` ; Charles a maintenu son veto) :

- **Protocole non prouvé** : l'échange par dossier de session est construit trois fois avant d'avoir marché une seule fois ; une erreur de conception se corrige alors dans trois applis.
- **Travail immobilisé** : trois applis sont en chantier en même temps, et rien n'arrive au joueur tant que la boucle S3 ne marche pas pour elles.

**Ensuite (PROPOSITION)** : S4 et le test jetable T0 avant T1, pour lever les inconnues 2, 3 et 13. L'ordre des lots du niveau 1 (T, V, P) reste à choisir par Charles après S3, avec la réponse à l'inconnue 4.

### Niveau 2

Un lot par groupe de fonctions du tableau du point 3, dans l'ordre que Charles choisira après les premiers retours de créateurs.

### Niveau 3

Masqué dès les lots S2, V1, P1 et T1 (menus et outils), et retiré du code quand c'est simple et sans risque.

## 7. Architecture de la brique (PROPOSITION)

- **Dépôt** : un dépôt à part, sous GPL v3 (nom à choisir par Charles), troisième pilier à côté du dépôt privé « noyau et socle d'interface » (entrée du tableau de bord du 7 décembre). Le dépôt de la Diamond le référence à un commit figé : c'est la version officielle.
- **Modules** :
  - `atelier-coeur` : lancement, dossier de session, lecture de la demande, écriture du résultat. Rien de propre au jeu.
  - `atelier-dessin`, `atelier-peinture`, `atelier-3d` : les trois applis reprises, renommées et allégées, chacune dans son espace de travail Cargo.
  - `atelier-scs` : le module du jeu (véhicules, templates, modèle 3D, mod `.scs`).
    Le module du jeu reste là où il vit aujourd'hui : `tch-livree` (GPL) pour la lecture du jeu, et le Rust de la Diamond (`scs.rs`) pour l'écriture du mod.
    Le dépôt de l'Atelier n'a besoin que du format de la demande.
- **Contrat** (à ajouter dans `CONTRAT-NOYAU.md`, section « Atelier de création ») :
  - **Lancement** : `<programme> --session <dossier> --espace dessin|peinture|3d`.
  - **Dossier de session** : `<données>/Atelier livrée/sessions/<identifiant>/`, créé par la Diamond ; commun aux trois applis.
  - **`demande.json`** :
    - `version` du contrat ;
    - `jeu` et `vehicule` (pour l'affichage seulement) ;
    - `template` : chemin du PNG, largeur, hauteur ;
    - `modele` : chemin OBJ ou glTF, facultatif ;
    - `livree` : travail déjà commencé, facultatif ;
    - `langue`.
  - **`resultat.json`**, écrit en dernier (par « Terminer ») :
    - `version` ;
    - `images` : une entrée par pièce, avec la pièce, le fichier PNG (RGBA 8 bits, sRGB, sans profil), la taille et l'empreinte du fichier ;
    - `projet` : fichier de travail de l'appli, pour reprendre plus tard ;
    - `etat` : `enregistre`, `annule` ou `erreur`.
  - **Règles** :
    - aucun accès réseau ;
    - aucune écriture hors du dossier de session ;
    - la fin du travail est signalée par `resultat.json`, pas par la fermeture du programme ;
    - jamais d'arrêt forcé par la Diamond : en cas de mise à jour, elle demande d'enregistrer et de fermer.
- **Sortie vers le jeu** : la Diamond reçoit de l'interface un identifiant de session (jamais un chemin), relit `resultat.json`, vérifie chaque image (taille, empreinte, chemin dans la session, correspondance avec la copie de l'index) et la passe à la sortie L0. L'Atelier n'écrit jamais le `.scs` lui-même.

## 8. Deux versions de l'Atelier : schéma (PROPOSITION)

- **Branches du dépôt de l'Atelier** :
  - `amont/vectorcraft`, `amont/photocraft`, `amont/texturecraft` : copies exactes des dépôts ArtCraft, sans aucune modification de notre part ;
  - `technique` : nos retraits (réseau, marque, IA, MCP, greffons, DWG) et nos ajouts, refaits sur l'amont le plus récent ;
  - `officielle` : la version testée, livrée avec la Diamond, avec une étiquette par version (`atelier-1.0.0`…).
- **Synchronisation** : une fois par mois, ou plus tôt sur demande de Charles (correctif de sécurité, fonction attendue).
  On met à jour `amont/*` (et la version de `craft-i18n`), puis on fusionne dans `technique`.
  Un **journal amont** (`AMONT.md`) note, pour chaque synchronisation :
  - les commits ArtCraft repris ;
  - ce qui a changé pour nous ;
  - les conflits avec nos retraits ;
  - ce qui reste à tester.
- **Passage à l'officielle**, seulement après :
  - compilation hors ligne sans erreur, traductions comprises ;
  - aucun nom, logo, appel réseau ou fonction retirée revenu (vérification automatique sur les dépendances et les chaînes) ;
  - les tests de l'Atelier verts ;
  - un aller-retour complet sur deux véhicules réels (un camion, une remorque) jusqu'au mod `.scs` chargé dans le jeu ;
  - une relecture par `accessibility-auditor` et le gardien ;
  - **l'accord de Charles**.

  Puis la Diamond pointe vers le nouveau commit officiel, dans une version de la Diamond qui le dit dans ses notes.
- **Mises à jour chez le joueur** : l'Atelier n'a pas de mise à jour à lui ; il arrive et change seulement avec l'installeur de la Diamond. La Diamond vérifie sa version avant de le lancer.
- **Retour arrière** : l'étiquette officielle précédente reste disponible. Revenir en arrière, c'est repointer la Diamond vers elle.

## 9. Ce qui ne change pas

- La sortie L0 (mod `.scs`) reste la seule sortie vers le jeu.
- La page Atelier livrée actuelle (vue 3D, import et export, mod) reste en place jusqu'à ce que les nouveaux espaces la remplacent.
- La décision « espace de création en pleine largeur » (rail global masqué, un bouton scindé pour changer d'espace) s'appliquera à la fenêtre de ces applis. Sa forme exacte dans egui est à proposer au lot S3.

## 10. À trancher par Charles

1. **Nom et icône des trois applis** (obligatoire avant toute version distribuée), et nom du dépôt de l'Atelier.
2. **Licence de reprise** : confirmer qu'on reprend le code sous MIT (l'origine est « MIT ou Apache-2.0 », point 1).
3. **Où livrer l'Atelier** : dans l'installeur principal, ou en téléchargement à part depuis l'Atelier ? (à décider une fois la taille mesurée au lot S2-T).
4. **Ordre du niveau 1** (après S1 à S3, faits pour les trois ensemble) : quelle appli reçoit ses lots T, V ou P en premier — point 6.
5. **Public visé** : des débutants, ou des créateurs habitués de Photoshop ? Cela change ce qui est niveau 1.
6. **Les quatre questions** du point 4 (PNG ou SVG, débutants ou Photoshop, châssis et accessoires, échange de PSD), et le **sondage Discord** : le poster ou non (c'est Charles qui le poste).
7. **Extraction du modèle 3D du jeu** : si la vérification de l'inconnue 13 laisse un doute sur la licence du jeu, décider si on la fait quand même en local.
8. **Retraits supplémentaires** : confirmer la liste « Retiré du code » du point 3, qui va au-delà de la décision du point 1.
9. **DDS dans les trois applis** (inconnue 16 et point 11) : niveau 1, 2 ou pas du tout.

## 11. PROPOSITIONS hors demande (relecteurs)

Idées des relecteurs, qui vont au-delà de la demande. Rien n'est fait sans l'accord de Charles.

Suite à une remarque de Charles (Paint.NET, outil de référence des créateurs, lit et écrit le DDS) :

- **Lecture et écriture DDS dans les trois applis**, avec la brique `craft-dds` déjà utilisée par la sortie L0 : PhotoCraft le fait déjà ; il faudrait l'ajouter à VectorCraft (au moins l'export) et à TextureCraft (ouvrir une texture du jeu sur le modèle, exporter).

De `ux-researcher` :

- Position et taille au clavier (valeurs chiffrées) pour les calques et les décalcomanies.
- Modèles prêts à l'emploi : bandes, damier, dégradé, cartouche.
- « Reprendre une livrée existante » (import d'un DDS ou d'un mod) au niveau 2.
- Une sortie identique dans les trois applis : même bouton, même dossier, même avertissement de taille.

De `desktop-app-engineer` :

- Lot S4 : partir du fichier `.tch3d` que `tch-livree --3d` écrit déjà, et le convertir en glTF.
- Remplacer `demande.json` / `resultat.json` par un seul `session.json` (version du protocole, pièce, taille, sortie, jeton) et un `fin.json` en réponse, même contrat pour les trois applis.
- Un test automatique par appli : `appli --session <dossier de test> --exporter-et-quitter`, qui doit produire un PNG accepté par `decoder_png`.
