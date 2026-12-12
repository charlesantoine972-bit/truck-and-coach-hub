# Tri des menus de l'Atelier : contradicteur (`designer-parcours`, étape 3)

**Statut : PROPOSITION**, 11 décembre 2026. Relecture de `verif/menus/tri-ux-researcher.md`. Aucun fichier du dépôt modifié, pas de navigateur.

**Ce qui fonde l'avis** : les deux essais d'utilisateur (designer de livrée habitué d'Illustrator / Photoshop), empreintes vérifiées (`sha256sum -c` : OK pour les deux) :
- M = `verif/parcours/2026-12-11-designer-livree-maquette-atelier/1-utilisateur.md` (P1 à P8) ;
- L = `verif/parcours/2026-12-11-designer-livree-atelier-lotA/1-utilisateur.md` (P1 à P12).

Puis le code : `ATELIER_MENUS` (`app/fonctionnalites/livree/espace-atelier.js:117-185`), `REFERENTIEL-UI.md` § 18.2, 18.4, 18.7, 18.8, consigne `diamond/propositions/atelier-facon-vectorcraft.md` § 1 et § 3.

Ce qu'aucun essai ne couvre : personne n'a encore ouvert un menu Objet, Texte, Sélection ou Effet long. Les avis sur ces menus viennent de la logique du profil, pas d'un essai filmé : **NON VÉRIFIABLE** tant qu'un essai n'a pas été fait sur les menus construits.

---

## 1. Avis tenus

- **Critères de tri** (impression, CMJN, PDF, web, perspective, 3D vectorielle, marque : retirés). Le designer vient faire une texture du jeu, pas une affiche. Tenu.
- **Fusions dans les entrées de l'Atelier** (Annuler, Copier, Grouper, Zoom, Quitter…) sous leur nom actuel. Tenu.
- **Remontées utiles à la livrée** (Vectorisation de l'image, Dégradé de formes, Enveloppe, Trame de demi-teintes, Symboles, Recadrer l'image), en « plus tard ». Ce sont exactement les commandes qu'un habitué d'Illustrator utilise pour une livrée. Tenu (voir H8).
- **Descentes** : Informations sur le fichier, Tout fermer, Propriétés CSS, Convertir en RVB, Paramètres de couleur. Tenu.
- **Sélection › Identique**, gardée maintenant : « toutes les bandes jaunes d'un coup », c'est le geste d'un designer qui change la couleur d'une flotte. Tenu. Ça répond aussi au moment M-P1 (« lequel est le jaune ? »), mieux qu'un renommage de calque.
- **Les 53 filtres de pixels retirés**. Tenu.
- **« Supprimer le calque » manque** (PROPOSITION hors tri). Tenu, avec plus de poids : c'est le premier réflexe d'un habitué de Photoshop dans un menu Calque. Le menu Calque est VALIDÉ, donc **seul Charles décide**.
- **Ordre de VectorCraft** dans Objet et Affichage : pour un habitué d'Adobe, Transformation, Disposition et Alignement en haut, c'est là qu'il les cherche. Tenu (voir H2 pour la réserve).

## 2. Avis contestés : objections majeures

### O1. Le menu Fenêtre du tri efface celui du lot A, qui est VALIDÉ

- **Avis contesté** : `ux-researcher`, § 9 « Fenêtre », liste finale.
- **Pour l'utilisateur** : la liste « finale, dans l'ordre » ne contient pas « Aller à la barre contextuelle (F6) », « Seconde vue : Aperçu 3D (F9) », « Seconde vue repliée », « Réduire les panneaux en icônes » ni « Masquer tous les panneaux ». Elle remplace les trois choix « Options de l'outil en haut / en bas / masquées » par une seule coche, et nomme « Bandeau contextuel » une entrée dont le nom actuel est « Barre contextuelle ». Or « Aller à la barre contextuelle » est justement la réponse aux deux essais : en M-P4, il a fallu deviner F6 ; en L-P8, la barre était à environ 35 Tab, sans raccourci visible. Si on construit cette liste telle quelle, le designer perd le seul chemin visible vers la barre, et il retrouve en plus deux noms pour une même barre (M-P2 et L-P2 montrent déjà qu'il bute sur les doubles noms).
- **Preuve** : `espace-atelier.js:163-177` (menu Fenêtre actuel) ; `REFERENTIEL-UI.md` § 18.2 « Menu Fenêtre » (VALIDÉ le 11 décembre, lot A) ; tri, ligne 260 (« Bandeau contextuel… Atelier = VC ») et ligne 280 (« relèvent du lot A », mais ces entrées sont absentes de la liste finale).
- **Contre-proposition** : partir du menu Fenêtre du § 18.2 tel quel et n'y **ajouter** que les entrées de VectorCraft : « Espace de travail › » en tête ; « Outils » et « Barre d'état » à côté de la barre contextuelle et des options ; « Nuancier », « Fond et contour » et « Roue chromatique » dans les coches des panneaux ; « Autres panneaux › » avant « Rétablir la disposition ». Afficher **F7** sur Calques (§ 3 de la consigne : « F7 gardé »), absent du tri.
- **VALIDÉ touché** : non avec cette contre-proposition. Oui (§ 18.2) si on suit le tri.

### O2. On ne peut plus poser une image : l'Importer de VectorCraft est fusionné dans une entrée réservée au SVG

- **Avis contesté** : `ux-researcher`, Fichier n° 9 (« Importer un logo ou un dessin (SVG)… = VC Importer… », fusion).
- **Pour l'utilisateur** : le cas le plus courant pour un designer de livrée, c'est le logo du client reçu en PNG ou en JPG, ou une photo pour une remorque. L'Importer de VectorCraft (l'équivalent de « Importer » dans Illustrator) pose une image comme objet. L'entrée de l'Atelier ne prend que le SVG, et « Importer ma livrée… » remplace la texture entière. Après la fusion, rien ne permet de poser une image comme objet. Le tri garde pourtant « Recadrer l'image » et « Vectorisation de l'image » (Objet, plus tard), qui n'ont rien sur quoi agir.
- **Preuve** : tri, lignes 48 et 133 ; nom figé de l'entrée dans `espace-atelier.js:123`.
- **Contre-proposition** : garder l'entrée de l'Atelier (VALIDÉE) et ajouter juste en dessous « Importer une image (PNG, JPG)… » (N), Ctrl + Maj + P comme dans VectorCraft. Si Charles préfère une seule entrée, élargir celle de l'Atelier : « Importer un logo ou une image… ».
- **VALIDÉ touché** : non pour l'ajout ; oui (nom figé) pour la variante à une seule entrée.

### O3. Ce qui est « maintenant » et « plus tard » n'est pas cohérent pour un habitué d'Illustrator

- **Avis contesté** : `ux-researcher`, Objet (Répartir en P), Fichier (Exporter au format SVG en P), Sélection (Commencer la modification globale et Enregistrer la sélection en N).
- **Pour l'utilisateur** :
  - **Répartir** (espacer également des lettres, des bandes ou des rivets) passe « plus tard » alors que l'Alignement est gardé maintenant. Dans Illustrator, les deux vont ensemble (même panneau, mêmes gestes). Un designer qui trouve Aligner mais pas Répartir conclut que l'outil ne sait pas le faire.
  - **Exporter au format SVG** : le profil vient pour « passer à son logiciel de dessin sans se perdre ». Reprendre dans Illustrator un logo dessiné dans l'Atelier, c'est cet aller-retour. Le PNG du template ne le permet pas pour du vectoriel.
  - À l'inverse, « Commencer la modification globale », « Enregistrer / Mettre à jour / Modifier la sélection… » et « Masquer le widget d'angle » sont gardés maintenant. Ce sont des mots que le nouveau joueur ne comprend pas, et des gestes rares même pour le designer. Ils allongent des menus où la plupart des entrées ne sont pas encore reliées.
- **Preuve** : tri, lignes 133, 58, 190, 192, 239. Ratio du tri : 28 entrées reliées sur 158 affichées (lignes 310 et 312). Le nouveau joueur tombera donc environ 4 fois sur 5 sur « pas encore reliée ». La consigne § 3 le dit elle-même : « des entrées sans effet font perdre confiance ».
- **Contre-proposition** : Répartir › (au moins les 6 répartitions d'objets) → N, juste sous Alignement. Exporter au format SVG… → N. Commencer la modification globale, Enregistrer la sélection… (et ses 3 voisines), Masquer le widget d'angle → P.
- **VALIDÉ touché** : non.

### O4. Des mots en double qui égarent, à l'intérieur même du tri

- **Avis contesté** : `ux-researcher`, Affichage n° 13 et 15, Objet n° 1 (Refléter…) et 19 (Remplissage de zones), Objet n° 18 (Répétition › Symétrie).
- **Pour l'utilisateur** :
  - **Repères et guides** : Affichage montrerait « Guides › » puis, deux lignes plus bas, « Magnétisme › Repères commentés ». Deux mots pour la même idée dans le même menu. L'habitué d'Adobe en français dit « repères » ; le nouveau joueur ne sait pas que c'est la même chose. On retrouve le défaut vécu en L-P2 (« Aperçu 3D » et « Seconde vue »).
  - **Remplissage de zones** (nouveau nom de « Peinture dynamique ») a le même mot que l'outil « Remplissage (G) », le pot de peinture des pixels (§ 18.4). Le nouveau joueur pensera que ce menu règle le pot de peinture.
  - **Quatre symétries** : Objet › Transformation › « Refléter… » (fenêtre), Objet › « Refléter (symétrie gauche / droite) » (Atelier), Objet › Répétition › « Symétrie », et Calque › « Dupliquer et retourner (autre flanc) ». Il y a aussi « Symétrie G/D » dans la barre contextuelle. Pour le geste central d'une livrée (reporter le flanc gauche sur le flanc droit), le designer ne sait pas laquelle choisir.
- **Preuve** : tri, lignes 96, 126, 127, 243, 245 ; § 18.4 et § 18.6.
- **Contre-proposition** : un seul mot pour guides et repères (voir H6). Renommer Remplissage de zones en « Coloriage par zones » ou garder « Peinture dynamique », à choisir par `ux-researcher`, mais jamais « Remplissage ». Renommer Répétition › Symétrie en « Symétrie en direct ». Ranger Transformation › Refléter… juste à côté de l'entrée Atelier « Refléter (symétrie gauche / droite) » ou la nommer « Refléter (angle au choix)… ».
- **VALIDÉ touché** : non, sauf si « Guides » devient « Repères » (oui, § 18 Affichage).

### O5. La recherche de commandes arrive trop tard pour des menus de cette taille

- **Avis contesté** : `ux-researcher`, Aide, « Rechercher des commandes… » en P.
- **Pour l'utilisateur** : l'avis cite lui-même M-P7 (au clavier, plusieurs erreurs de menu et de ligne pour atteindre « Rétablir la disposition », dans un menu Fenêtre d'une quinzaine de lignes). Le tri fait passer Objet à 22 lignes et une douzaine de sous-menus, et Sélection à environ 30 entrées. Le navigateur au clavier en sortira encore plus perdu. La recherche, c'est seulement de l'interface (chercher dans `ATELIER_MENUS`), sans moteur à relier.
- **Preuve** : M-P7, L-P8 et L-P11 (trop d'appuis pour atteindre une commande) ; tri, ligne 289.
- **Contre-proposition** : la sortir de P et la prévoir avec le lot qui allonge les menus. Raccourci à choisir : **pas** Ctrl + Maj + P, que le tri donne déjà à l'Importer de VectorCraft (ligne 48).
- **VALIDÉ touché** : non (ajout en tête du menu Aide ; à confirmer par Charles, le menu Aide étant figé).

## 3. Hésitations H1 à H9 : position du contradicteur

| | Position |
|---|---|
| **H1** | D'accord : « plus tard » **absent** du menu. Avec déjà 130 entrées non reliées affichées, en montrer 108 de plus noierait les 28 qui marchent. Mais il faut corriger la frontière N / P (O3). |
| **H2** | Sous-menus et ordre de VectorCraft : d'accord pour le designer (ordre d'Adobe). Réserve : dans Objet, les entrées qui marchent (Grouper, Refléter, Unir…) passent sous neuf entrées non reliées ; à vérifier par un essai sur le menu construit. VALIDÉ touché : Charles confirme. |
| **H3** | Ctrl + Y affiché et Ctrl + Maj + Z accepté : d'accord. Dans Illustrator, Ctrl + Y = Tracés (mis en P) : pas de conflit tant que Tracés n'est pas relié ; à revoir ce jour-là. |
| **H4** | Garder les deux « Vectoriser le texte » (même commande) : d'accord. Le designer le cherche dans Texte, l'ancien utilisateur dans Objet. |
| **H5** | Menu Effet maintenant, d'accord, mais avec **Déformation › Arc, Drapeau…** à côté d'Ombre portée et Lueur externe si ces effets passent par la même commande du moteur : c'est la façon Illustrator de cintrer le nom sur la calandre. Sinon le menu reste trop maigre pour être cherché. 53 filtres : retirés. |
| **H6** | Un seul mot. « Repères » est le mot d'Adobe en français et il est déjà dans « Repères commentés » (O4). Mais « Guides » est VALIDÉ : Charles tranche. |
| **H7** | D'accord, à élargir : dans la fenêtre de l'appli (WebView2), Ctrl + F, Ctrl + J, Ctrl + D et Ctrl + P peuvent être pris par le navigateur intégré (rechercher, téléchargements, favoris, impression). Ctrl + E (mod, VALIDÉ) = « Fusionner avec le dessous » dans Photoshop : sans danger (une fenêtre s'ouvre), à noter dans l'aide. **NON VÉRIFIABLE** ici : à essayer sur le PC Windows de Charles. |
| **H8** | Remontées tenues. Pas trop larges, puisqu'elles restent cachées (P). |
| **H9** | Texte dynamique en P : d'accord. Le texte en arc est couvert par Texte curviligne (N) et, si H5 est retenu, par Effet › Déformation. |

## 4. NON VÉRIFIABLE

- Les menus longs (Objet, Sélection, Texte, Effet) n'ont été essayés par aucun utilisateur : il faut un essai d'étape 1 sur les menus construits (souris et clavier, 1280 × 720 et 1024 × 768 : un menu de 22 lignes plus ses sous-menus tient-il en hauteur ? cf. L-P12).
- Les raccourcis pris par WebView2 et par AZERTY (H7) : PC Windows de Charles.
- Si Déformation et Répartir sont vraiment « moteur prêt » : à confirmer dans `COMMANDES` et dans le catalogue d'effets.
