# Tri des menus de l'Atelier livrée façon VectorCraft : avis `ux-researcher`

**Statut : PROPOSITION**, 11 décembre 2026. Décision de Charles : « Les agents trient (Recommandé) ». Ce tri sera contesté par `designer-parcours`, puis la liste finale sera relue par Charles. Aucun fichier du dépôt n'a été modifié.

Sources lues : `diamond/propositions/atelier-menus-vectorcraft.md` (442 entrées), `diamond/propositions/atelier-facon-vectorcraft.md` § 1 et § 3, `REFERENTIEL-UI.md` § 18 (dont 18.2, 18.5, 18.7), la table actuelle `ATELIER_MENUS` (`app/fonctionnalites/livree/espace-atelier.js`), la liste blanche `COMMANDES` (`diamond/fonctionnalites/atelier-dessin/src/lib.rs`), le catalogue d'effets de VectorCraft (`crates/effects/src/catalog.rs`, `f12c652`, copie locale de cargo) et les menus de la maquette v2.

## 0. Comment lire ce tri

| Code | Sens |
|---|---|
| **R** | Gardée maintenant, **reliée** : la commande marche déjà dans l'appli (ou par le pont, commande déjà dans `COMMANDES`). |
| **N** | Gardée maintenant, **pas encore reliée** : affichée à sa place définitive, avec le message du § 18.7. Le moteur est prêt ou la fenêtre est prévue dans les lots A à E. |
| **P** | Gardée **plus tard** : utile à une livrée mais secondaire, ou dépend d'un panneau ou d'une fenêtre qui n'est pas prévu dans les lots A à E. **Pas affichée** tant qu'elle n'est pas reliée ; elle reste dans la table avec `plus tard` pour réapparaître le jour où on la branche. |
| **X** | Retirée. |
| *Atelier* | Entrée actuelle de l'Atelier (`ATELIER_MENUS`, figée au § 18) : **toujours gardée, sous son nom actuel**. Quand une entrée de VectorCraft fait la même chose, elle est **fusionnée** dans l'entrée de l'Atelier (« = VC … »). |

Critères appliqués (consigne VALIDÉE § 1 et écarts du § 3) :

1. Une livrée est une texture RVB de 4096 px exportée en mod : tout ce qui sert l'impression, le PDF, le CMJN, les plans de travail multiples, la perspective, le web ou la 3D vectorielle est retiré.
2. Une entrée **sans effet** dans l'Atelier est retirée (exemple : « Convertir en RVB », le document est toujours en RVB).
3. Un **doublon** est retiré ou fusionné (VectorCraft répète le magnétisme en haut du menu et dans un sous-menu ; « Tout ajuster à la fenêtre » = « Ajuster la pièce » quand il n'y a qu'une pièce).
4. Ce qui sert une livrée reste, même si le classement automatique disait 3 (exemples : vectoriser un logo JPG, fondus de bandes, damier, texte en arc).
5. « Plan de travail » = **la pièce** dans l'Atelier : les entrées qui visent le plan de travail actif sont renommées vers la pièce au lieu d'être retirées quand elles servent.
6. Les entrées de marque (site, Discord, GitHub, « Aide de VectorCraft », « À propos de VectorCraft ») sont **toujours retirées** (licence de marque).

**Constat sur l'annexe** : le menu Effet de l'annexe ne compte que 5 entrées, parce que VectorCraft le construit à l'exécution depuis son catalogue d'effets. Le vrai menu a **environ 110 entrées de plus** (Stylisation, Déformation, 3D, filtres de pixels…). Elles sont triées au § 6, **hors du compte des 442**.

**Ordre** : l'ordre proposé suit VectorCraft (consigne VALIDÉE : « organisation » de VectorCraft), avec les entrées de l'Atelier placées à côté de leur équivalent. L'ordre relatif des entrées de l'Atelier est gardé partout, sauf dans Affichage (voir hésitations).

---

## 1. Fichier

**Liste finale, dans l'ordre**

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Nouveau projet de livrée… | Ctrl + N | Atelier = VC « Nouveau… » | N | fusion |
| 2 | Ouvrir un projet… | Ctrl + O | Atelier = VC « Ouvrir… » | N | fusion |
| 3 | Projets récents › (liste) / Effacer les projets récents | | Atelier = VC « Ouvrir les fichiers récents › » | N | fusion ; la ligne « Fichier récent » (classée 3) est le corps de la liste, pas une entrée à retirer |
| 4 | Afficher le projet dans l'Explorateur | | VC « Afficher dans le dossier » | N | renommé (Windows) |
| — | | | | | |
| 5 | Enregistrer le projet | Ctrl + S | Atelier = VC « Enregistrer » | N | fusion |
| 6 | Enregistrer le projet sous… | Ctrl + Maj + S | VC | N | |
| — | | | | | |
| 7 | Importer ma livrée… | Ctrl + I | Atelier | R | |
| 8 | Retirer ma livrée | | Atelier | R | |
| 9 | Importer un logo ou un dessin (SVG)… | | Atelier = VC « Importer… » (Ctrl + Maj + P) | R | fusion |
| — | | | | | |
| 10 | Exporter le template (PNG)… | | Atelier = VC « Exporter au format PNG… » | R | fusion |
| 11 | Exporter tout le véhicule (PNG)… | | Atelier | R | |
| — | | | | | |
| 12 | Créer le mod .scs… | Ctrl + E | Atelier | R | |
| — | | | | | |
| 13 | Format du projet… | | Atelier = VC « Format de document… » | N | fusion (VC classé 3, mais l'entrée existe déjà dans l'Atelier) |
| 14 | Quitter l'atelier | | Atelier = VC « Quitter » | R | fusion |

**Plus tard (P)** : Nouveau d'après un modèle… *(1 → P : n'a de sens qu'avec « Enregistrer comme modèle » ; à renommer « Nouveau d'après un projet modèle… » pour ne pas confondre avec les templates du jeu)* ; Fermer le projet *(1 → P : un seul projet ouvert, rien à fermer tant que les projets n'existent pas)* ; Enregistrer une copie… *(1 → P : proche d'« Enregistrer sous »)* ; Enregistrer comme modèle… *(1 → P)* ; Revenir à la version enregistrée *(VC « Version précédente », 3 → P : utile dès qu'on enregistre ; ne pas garder F12, qui ouvre les outils de développement de la WebView)* ; Exporter au format SVG… *(1 → P : réutiliser un logo dessiné ailleurs ; le jeu ne lit pas le SVG)* ; Exporter la sélection… *(1 → P)*.

**Retirées (X)** : Ouvrir avec › (modules externes) ; Tout fermer *(1 → X : un seul projet à la fois)* ; Enregistrer au format PDF… (PDF) ; Enregistrer pour Microsoft Office… ; Exporter pour les écrans… (web, plans de travail multiples) ; Exporter sous… *(1 → X : le seul format utile du jeu est déjà là, PNG, et le mod)* ; Enregistrer pour le web (hérité)… ; Assembler… (impression) ; Scripts › (scripts écartés) ; Mode colorimétrique CMJN / RVB (toujours RVB) ; Use Profile Defaults › (profils d'impression, libellé anglais) ; Informations sur le fichier… *(1 → X : nom, auteur et description sont demandés par « Créer le mod .scs… » ; deux endroits pour la même chose)* ; Imprimer… ; Cut… (découpe vinyle).

## 2. Édition

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Annuler | Ctrl + Z | Atelier = VC | R | |
| 2 | Rétablir | Ctrl + Y (Atelier) | Atelier = VC (Ctrl + Maj + Z) | R | voir hésitation H3 sur le raccourci |
| — | | | | | |
| 3 | Couper | Ctrl + X | Atelier = VC | R | |
| 4 | Copier | Ctrl + C | Atelier = VC | R | |
| 5 | Coller | Ctrl + V | Atelier = VC | R | |
| 6 | Coller devant | Ctrl + F | VC | N | |
| 7 | Coller derrière | Ctrl + B | VC | N | |
| 8 | Coller sur place | Ctrl + Maj + V | VC | N | utile pour reposer un logo au même endroit sur une autre pièce |
| 9 | Supprimer | Suppr | VC « Effacer » | R | commande `supprimer` déjà dans `COMMANDES` (Suppr marche sur la toile) ; il manque seulement l'entrée de menu ; renommé « Supprimer » comme la touche |
| — | | | | | |
| 10 | Transformation libre | Ctrl + T | Atelier | N | |
| — | | | | | |
| 11 | Modifier les couleurs › Redéfinir les couleurs de l'illustration… | | VC | N | fenêtre prévue au lot E ; sert à décliner une livrée dans d'autres couleurs |
| 12 | Modifier les couleurs › Dégradé de l'avant vers l'arrière / Dégradé horizontal / Dégradé vertical | | VC | N | branchement direct |
| 13 | Modifier les couleurs › Convertir en niveaux de gris | | VC | N | |
| 14 | Modifier les couleurs › Inverser les couleurs | | VC | N | |
| — | | | | | |
| 15 | Préférences de l'atelier… | | Atelier = VC « Préférences… » | N | fusion |

**Plus tard (P)** : Coller sans mise en forme *(1 → P : rare, du texte collé depuis ailleurs)* ; Rechercher et remplacer… *(2, garde P : le même numéro de téléphone sur les deux flancs et l'arrière)* ; Rechercher le suivant *(1 → P : n'a pas de sens sans « Rechercher et remplacer »)* ; Redéfinir les couleurs avec un paramètre prédéfini › Travail en 1 / 2 / 3 couleurs…, Bibliothèque de couleurs… *(1 → P : la fenêtre principale suffit d'abord)* ; Régler la balance des couleurs… *(1 → P : fenêtre hors lot E)* ; Saturation… *(1 → P : idem)* ; Raccourcis clavier… *(1 → P : la liste des raccourcis est déjà dans l'Aide, F1 ; les personnaliser viendra avec `atelier-outils-personnalisables.md`)*.

**Retirées (X)** : Coller dans tous les plans de travail ; Orthographe › Vérification automatique, Vérifier l'orthographe… ; Modifier le dictionnaire personnalisé… ; Convertir en CMJN ; Convertir en couleurs indexées… ; **Convertir en RVB** *(1 → X : sans effet, le document est toujours en RVB)* ; Surimpression du noir… ; Modifier l'original (liens) ; Paramètres prédéfinis d'aplatissement, d'impression, PDF, de vectorisation, de grille de perspective ; **Paramètres de couleur…** *(1 → X : gestion des profils ICC, sert l'impression ; le jeu lit du sRGB)* ; Attribuer un profil… ; Actualiser le profil du moniteur.

## 3. Objet

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Transformation › Répéter la transformation | Ctrl + D | VC | N | |
| | › Déplacer… / Rotation… / Mise à l'échelle… | Ctrl + Maj + M (Déplacer) | VC | N | fenêtres du lot E |
| | › Refléter… | | VC « Miroir… » | N | renommé : même mot que l'entrée « Refléter » de l'Atelier (deux mots pour une même idée prêtent à confusion) |
| | › Cisaillement… | | VC | N | bandes inclinées « de vitesse » |
| | › Transformation répartie… | Ctrl + Alt + Maj + D | VC | N | **2 → N** : prévue au lot E (« Transformation individuelle ») |
| | › Réinitialiser le cadre de sélection | | VC | N | |
| 2 | Disposition › Premier plan / En avant / En arrière / Arrière-plan | Ctrl + Maj + ] … | VC | N | indispensable ; voir H7 (raccourcis AZERTY) |
| | › Envoyer sur le calque actif | | VC | N | |
| 3 | Alignement › à gauche / au centre / à droite (horizontal) | | VC | R | commandes `aligner-gauche`, `aligner-centre-h`, `aligner-droite` déjà reliées dans la barre d'options |
| | › en haut / au centre / en bas (vertical) | | VC | N | |
| | › Référence : la pièce | | VC « Aligner sur le plan de travail » | N | **3 → N** : le plan de travail est la pièce ; renommé |
| | › Référence : la sélection | | VC « Aligner sur la sélection » | N | **2 → N** : aligner deux objets entre eux est une base |
| — | | | | | |
| 4 | Grouper | Ctrl + G | Atelier = VC « Associer » | R | fusion, nom de l'Atelier gardé |
| 5 | Dissocier | Ctrl + Maj + G | Atelier = VC | R | |
| 6 | Verrouiller › Sélection / Toute l'illustration au-dessus / Autres calques | Ctrl + 2 | VC | N | |
| 7 | Tout déverrouiller | Ctrl + Alt + 2 | VC | N | voir H7 |
| 8 | Masquer › Sélection / Toute l'illustration au-dessus / Autres calques / Illustration non sélectionnée | Ctrl + 3 | VC | N | |
| 9 | Tout afficher | Ctrl + Alt + 3 | VC | N | voir H7 |
| — | | | | | |
| 10 | Refléter (symétrie gauche / droite) | | Atelier | R | |
| 11 | Aligner sur la pièce | | Atelier = VC « Alignement horizontal et vertical au centre » | R | fusion ; retiré du sous-menu Alignement pour ne pas l'avoir deux fois |
| 12 | Décalage de tracé (liseré)… | | Atelier = VC « Tracé › Décalage… » | N | fusion ; premier dialogue du lot E |
| — | | | | | |
| 13 | Unir les formes | | Atelier | R | |
| 14 | Soustraire les formes | | Atelier | R | |
| 15 | Intersection des formes | | Atelier | R | |
| — | | | | | |
| 16 | Tracé › Joindre | Ctrl + J | VC | N | **2 → N** : fermer un tracé de la Plume, branchement direct |
| | › Vectoriser le contour | | VC | N | |
| | › Simplifier… | | VC | N | déjà dans le bandeau de la maquette |
| 17 | Forme › Convertir en forme / Décomposer la forme | | VC | N | |
| 18 | Répétition › Symétrie / Grille / Radial / Annuler / Options… | | VC | N | **3 → N** : le lot E prévoit la Répétition avec aperçu ; la symétrie en direct sert les faces avant et arrière |
| 19 | Remplissage de zones › Créer / Fusionner / Annuler / Décomposer | Ctrl + Alt + X | VC « Peinture dynamique » | N | renommé (terme propre à Adobe, déjà relevé par `ui-designer`) |
| — | | | | | |
| 20 | Masque d'écrêtage › Créer / Annuler / Modifier le contenu / Modifier le tracé d'écrêtage | Ctrl + 7 | Atelier (« Créer », R) + VC (3 autres, N) | R / N | l'entrée de l'Atelier devient le sous-menu ; voir H2 |
| 21 | Tracé transparent › Créer / Annuler | Ctrl + 8 | VC | N | **2 → N** : percer une forme (lettre, découpe dans une bande) |
| 22 | Vectoriser le texte | | Atelier | R | |

**Plus tard (P)** : Transformation › Pas et répétition… *(VC « Step and Repeat… », 3 → P : série de bandes ou de rivets ; libellé anglais à traduire)*, Faire pivoter le cadre de sélection… *(1 → P, rare)* ; Alignement › Référence : l'objet clé ; Répartir › (8 entrées : lettres ou bandes espacées également) ; Décomposer… *(1 → P : l'export PNG pixellise déjà ; utile seulement pour retoucher un contour)* ; Décomposer l'aspect ; **Recadrer l'image** *(3 → P : une photo posée sur une remorque se recadre ; le masque d'écrêtage suffit en attendant)* ; Pixelliser… *(1 → P : l'export pixellise déjà)* ; **Trame de demi-teintes vectorielle…** *(3 → P : le dégradé de points est un motif classique de livrée de camion, ce n'est pas de l'impression)* ; Aligner sur les pixels *(1 → P : la texture est filtrée sur le modèle 3D, gain faible)* ; Tracé › Alignement…, Alignement et jonction…, Inverser le sens du tracé, Lisser…, Ajouter / Supprimer des points d'ancrage, **Découper en grille…** *(2 garde P : damier des véhicules de secours)* ; Motif › Créer, Modifier le motif ; Entrelacer › Créer, Modifier, Annuler *(1 → P : logos à anneaux entrelacés, rare)* ; Objets sur tracé › Attacher, Décomposer ; **Dégradé de formes ›** 7 entrées *(3 → P : bandes qui s'affinent, fondus de lignes, très courants sur les livrées)* ; **Distorsion de l'enveloppe ›** 9 entrées *(3 → P : lettrage en arc ou en drapeau sur la calandre)* ; Remplissage de zones › Options d'espacement… ; **Vectorisation de l'image ›** Créer, Créer et décomposer, Annuler, Décomposer *(3 → P : transformer le logo JPG d'une entreprise en vecteur est un besoin fréquent ; il faut le panneau de réglages pour un résultat propre)*.

**Retirées (X)** : Créer un filet de dégradé… ; **Créer une mosaïque d'objets…** *(1 → X : effet graphique sans besoin de livrée)* ; Créer des traits de coupe ; Cutting › Add Registration Marks ; Aplatir la transparence… *(2 → X : sert l'impression ; l'export PNG aplatit déjà)* ; Tranche › 10 entrées (web) ; Tracé › Diviser les objets inférieurs (Soustraire et Intersection suffisent), Nettoyer… ; Motif › Couleur du bord du carreau… ; Perspective › 4 entrées ; Concept to Vector… ; Habillage de texte › 3 entrées ; Plans de travail › 4 entrées ; Graphe › 5 entrées ; **Rassembler pour l'exportation › En une seule ressource, En plusieurs ressources** *(1 → X : sert « Exporter pour les écrans », retiré)* ; Modules externes ›.

## 4. Calque (menu propre à l'Atelier, absent de VectorCraft)

| # | Entrée | Statut |
|---|---|---|
| 1 | Nouveau calque | N |
| 2 | Dupliquer le calque | N |
| 3 | Dupliquer et retourner (autre flanc) | N |
| — | | |
| 4 | Ajouter un masque de calque | N |
| 5 | Opacité et mode de fusion… | N |
| 6 | Fusionner avec le dessous | N |
| 7 | Verrouiller le calque | N |

Tout est gardé tel quel (VALIDÉ). Rien de VectorCraft n'y est ajouté : ses commandes de calques sont dans Objet (Envoyer sur le calque actif, Verrouiller / Masquer › Autres calques) et Sélection (Tout sur les mêmes calques), où elles restent. **PROPOSITION hors tri** : il manque « Supprimer le calque » (et éventuellement « Renommer le calque… ») ; à décider par Charles, ce n'est pas une entrée de VectorCraft.

## 5. Texte (nouveau menu dans la barre, au titre de « menus complets »)

| # | Entrée | Raccourci | Statut | Raison ou changement |
|---|---|---|---|---|
| 1 | Police › (liste des polices) | | N | **2 → N** : choisir la police du nom de l'entreprise est la base du lettrage |
| 2 | Taille › (liste) / Autre… | | N | **2 → N** pour le sous-menu |
| 3 | Gras | | N | |
| 4 | Italique | | N | |
| — | | | | |
| 5 | Texte curviligne › Centrer en haut / Centrer en bas / Options de texte curviligne… | | N | logos ronds, texte sur un arc |
| 6 | Ajuster le titre | | N | faire tenir un nom dans une bande |
| 7 | Modifier la casse › MAJUSCULES / minuscules / Majuscule à chaque mot / Majuscule en début de phrase | | N | |
| 8 | Mettre à l'échelle les attributs de texte | | N | |
| — | | | | |
| 9 | Vectoriser le texte | Ctrl + Maj + O | R | même commande que l'entrée de l'Atelier dans Objet (`vectoriser`) ; **2 → R** ; voir H4 (doublon volontaire) |

**Plus tard (P)** : Polices récentes › (et son corps « Police récente ») ; Insérer un caractère spécial › (™, ®) ; Convertir en texte captif, **Convertir en texte de point** *(1 → P : va avec le texte captif)*, Options de texte captif… ; **Texte dynamique** *(1 → P)* et Paramètres prédéfinis › Cercle, Voûte, Arc *(3 → P)* : le texte en arc sert une livrée, mais c'est une fonction propre à VectorCraft à essayer avant de l'exposer, et le classement automatique était incohérent (fonction en 1, ses préréglages en 3) ; Rechercher une police… *(1 → P : remplacer une police manquante d'un projet partagé)*.

**Retirées (X)** : Glyphes ; Insérer une espace › ; Insérer un caractère de saut › ; **Texte lié ›** 3 entrées *(2 → X : chaînage de blocs, mise en page de texte long)* ; Polices composites… ; Paramètres de kinsoku shori… ; **Ponctuation typographique…** *(2 → X)* ; **Puces et numérotation ›** 3 entrées *(1 → X : listes, mise en page)* ; Retaper ; **Alignement optique des marges** *(1 → X : typographie de paragraphe)* ; Remplir avec un texte de substitution ; Insérer un symbole dans le texte ; **Afficher les caractères masqués** *(2 → X : texte long)* ; Orientation du texte › Horizontal, Vertical (une rotation de 90° fait la même chose à l'œil).

## 6. Sélection

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Tout sélectionner | Ctrl + A | Atelier = VC « Tout » | R | |
| 2 | Désélectionner | Ctrl + Maj + A | Atelier = VC | R | le raccourci de VC peut être ajouté |
| 3 | Resélectionner | Ctrl + 6 | VC | N | |
| — | | | | | |
| 4 | Inverser la sélection | | Atelier = VC | N | |
| 5 | Sélectionner la pièce | | Atelier | N | |
| 6 | Adoucir le bord… | | Atelier | N | |
| — | | | | | |
| 7 | Objet suivant au-dessus / au-dessous | Ctrl + Alt + ] / [ | VC | N | voir H7 |
| — | | | | | |
| 8 | Identique › Fond et contour / Couleur de fond / Couleur du contour / Épaisseur du contour / Opacité / Mode de fusion / Forme | | VC | N | « changer toutes les bandes jaunes d'un coup » |
| | › Famille de polices / Famille et style / Famille, style et taille / Taille de police | | VC | N | |
| | › Couleur de fond du texte / Couleur de contour du texte / Fond et contour du texte | | VC | N | |
| 9 | Objet › Tout sur les mêmes calques / Masques d'écrêtage / Points isolés / Tracés ouverts / Tous les objets texte / Objets texte de point | | VC | N | |
| 10 | Commencer la modification globale | | VC | N | |
| — | | | | | |
| 11 | Enregistrer la sélection… / Mettre à jour la sélection / Modifier la sélection… / (sélections enregistrées) | | VC | N | la ligne « Saved Selection » (classée 3) est le corps de la liste ; libellé à traduire |

**Plus tard (P)** : Identique › **Instance de symbole** *(3 → P : va avec le panneau Symboles, voir Fenêtre)* ; Objet › Poignées de direction *(1 → P : retouche fine de courbes, rare)*, Non aligné sur la grille de pixels *(2, va avec « Aligner sur les pixels »)*, Objets texte captif *(va avec le texte captif)*.

**Retirées (X)** : Tout sur le plan de travail actif *(doublon : un seul plan de travail, la pièce)* ; **Identique › Aspect, Attribut d'aspect** *(2 → X : doublons de « Fond et contour » ; « Aspect » est déjà renommé)* ; Identique › Style graphique *(2 → X : styles graphiques retirés)* ; **Identique › Série de blocs liés** *(1 → X : texte lié retiré)* ; **Objet › Contours de forme, Contours de forme Soies** *(2 → X : panneau Formes retiré)* ; Objet › Tranches ; Objet › Hairline Slivers… (impression).

## 7. Effet (nouveau menu dans la barre)

### 7.1. Entrées de l'annexe (5, comptées dans les 442)

| Entrée | Statut | Raison |
|---|---|---|
| Appliquer le dernier effet / Dernier effet… | P | n'ont d'objet qu'avec des effets reliés |
| Galerie d'effets… | P | porte d'entrée des filtres de pixels (voir 7.2) |
| Paramètres des effets de pixellisation du document… | X | **2 → X** : la résolution est celle du template, fixée par le jeu |
| Actualiser les effets différés | X | **2 → X** : réglage interne |
| 3D (classique) › | X | 3D vectorielle écartée (§ 3) |

### 7.2. Catalogue d'effets de VectorCraft (environ 110 entrées, absent de l'annexe)

**Liste finale, dans l'ordre**

| # | Entrée | Statut | Raison |
|---|---|---|---|
| 1 | Stylisation › Ombre portée… | N | lettrage lisible sur fond chargé ; PROPOSITION `ux-researcher` déjà faite en v2 |
| 2 | Stylisation › Lueur externe… | N | idem |

**Plus tard (P)** : Stylisation › Lueur interne…, Arrondis…, Contour progressif… ; **Déformation ›** les 15 styles (Arc, Arc inférieur, Arc supérieur, Arche, Renflement, Coquille inférieure, Coquille supérieure, Drapeau, Vague, Poisson, Montée, Fisheye, Gonflement, Pression, Torsion : lettrage en arc ou en drapeau, non destructif) ; Déformation et transformation › Transformation…, Zigzag, Distorsion libre… ; Réglages colorimétriques › Luminosité / Contraste…, Courbes…, Teinte / Saturation…, Niveaux…, Décaler vers la couleur…, Température / Teinte… (retouche d'une photo ou d'une livrée importée) ; Flou › Flou gaussien….

**Retirées (X)** : 3D et matières › Révolution, Extrusion et biseau, Gonflement, Rotation, Matières (3D vectorielle écartée ; la 3D de l'Atelier est le vrai véhicule, et « Matières » se confondrait avec le mode Matières) ; Convertir en forme › 3 entrées ; Déformation et transformation › Contraction et dilatation, Rugosité, Retouche, Tordre (l'usure passe par le mode Matières) ; Tracé › Décalage (effet), Vectoriser l'objet, Vectoriser le contour (doublons d'Objet) ; Stylisation › Gribouillage, Contours lumineux ; Effets de couleur › Désaturer, Inverser les couleurs, Bichromie, Trame de demi-teintes vectorielle (doublons d'Édition › Modifier les couleurs et d'Objet) ; Pathfinder › Recouvrement… (impression) ; Traits de coupe ; Pixelliser… (doublon d'Objet) ; Filtres SVG › (web) ; Modules externes ; Flou › Flou radial, Flou intelligent ; **les 53 filtres de pixels** (Artistiques 15, Contours 8, Distorsion 3, Netteté 1, Croquis 14, Pixellisation 4, Texture 6, Vidéo 2) retirés du menu : sans rapport avec une texture de livrée, ou couverts par le mode Matières ; s'ils servent un jour, ils passent par la « Galerie d'effets… » (P). Voir H5.

## 8. Affichage

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Mode Dessin / Mode Peinture / Mode 3D / Mode Matières | 1 / 2 / 3 / 4 | Atelier | R | |
| — | | | | | |
| 2 | Recentrer la vue 3D | 0 | Atelier | R | |
| — | | | | | |
| 3 | Zoom avant (toile) | Ctrl + + | Atelier = VC « Zoom avant » | R | fusion |
| 4 | Zoom arrière (toile) | Ctrl + - | Atelier = VC « Zoom arrière » | R | fusion |
| 5 | Ajuster la pièce à la fenêtre | | VC « Ajuster le plan de travail à la fenêtre » | N | **3 → N** : le plan de travail est la pièce ; voir la pièce entière est une base |
| 6 | Taille réelle (toile) | | Atelier = VC « Taille réelle » | R | fusion |
| — | | | | | |
| 7 | Masquer les contours | | VC | N | |
| 8 | Masquer le template du jeu | | VC « Masquer le modèle » | N | renommé ; voir le dessin sans le quadrillage du template, sans changer sa place au-dessus |
| 9 | Masquer le cadre de sélection | | VC | N | |
| 10 | Masquer le widget d'angle | | VC | N | libellé à franciser (« les poignées d'arrondi ») |
| 11 | Afficher les espaces de remplissage de zones | | VC « … peinture dynamique » | N | suit le renommage de l'Objet 19 |
| — | | | | | |
| 12 | Règles | | Atelier = VC « Règles › Afficher les règles » | R | fusion |
| 13 | Guides › Masquer / Verrouiller / Effacer | Ctrl + Alt + ; (Verrouiller) | Atelier « Guides » = VC « Repères › » | N | fusion : l'entrée de l'Atelier devient un sous-menu ; **2 → N** ; voir H6 (« Guides » ou « Repères ») |
| 14 | Grille | | Atelier = VC « Afficher la grille » | N | fusion |
| 15 | Magnétisme › Repères commentés / Point / Grille | | Atelier « Magnétisme » = VC « Magnétisme › » | N | fusion : l'entrée de l'Atelier devient un sous-menu ; **2 → N** |
| (16) | Thème clair | | maquette v2 | N | entrée de la maquette, hors annexe, gardée |

**Plus tard (P)** : Tracés *(vue fil de fer)* ; **Aperçu en pixels** *(3 → P : montre le PNG tel qu'il sortira)* ; Faire pivoter l'affichage ›, **Faire pivoter l'affichage selon la sélection, Réinitialiser la rotation de l'affichage** *(1 → P : sans le premier, les deux autres n'ont pas d'objet)* ; Afficher la grille de transparence ; Masquer l'annotateur de dégradé ; Guides › Créer des repères, Annuler les repères ; Magnétisme › Pixel, Glyphe, Options de magnétisme du pixel… ; **Nouvelle vue…, Modifier les vues…** *(1 → P : confort, une seule pièce à l'écran)* et le corps « Saved View ».

**Retirées (X)** : Aperçu de la surimpression ; Affichage rogné (le template cadre déjà) ; Mode Présentation ; Mode d'affichage › 3 entrées (l'Atelier est déjà en pleine largeur) ; Format d'épreuve › 8 entrées et Couleurs d'épreuve (épreuvage d'impression) ; **Tout ajuster à la fenêtre** *(1 → X : doublon d'« Ajuster la pièce » quand il n'y a qu'une pièce)* ; Masquer les plans de travail ; Afficher les limites d'impression ; Masquer / Verrouiller les tranches ; **Règles › Passer aux règles globales** *(2 → X : un seul plan de travail, règles globales = locales)* ; Règles vidéo ; Show Missing Links ; Masquer les liens de texte (texte lié retiré) ; Show Curvature Comb ; Grille de perspective › 10 entrées ; **Magnétisme de la grille / du pixel / du point / du glyphe (en haut du menu)** *(2 → X : doublons exacts du sous-menu Magnétisme)*.

## 9. Fenêtre

| # | Entrée | Raccourci | Origine | Statut | Raison ou changement |
|---|---|---|---|---|---|
| 1 | Espace de travail › (Livrée, Calques seuls, Peinture, Vue dégagée…) | | VC | N | dispositions toutes faites (lot A), enregistrées au lot F |
| — | | | | | |
| 2 | Options de l'outil | | VC « Contrôle » | N | renommé avec le nom de la barre de l'Atelier (§ 18.2) ; masquable (consigne) |
| 3 | Barre d'état | | VC « Barre d'aide » | N | renommé avec le nom de l'Atelier |
| 4 | Bandeau contextuel | Ctrl + . | Atelier = VC « Barre des tâches contextuelle » | R | fusion |
| 5 | Outils | | VC | N | colonne d'outils masquable |
| — | | | | | |
| 6 | Couleur | | Atelier = VC | R | |
| 7 | Calques | | Atelier = VC | R | |
| 8 | Pièces | | Atelier | R | |
| 9 | Propriétés | | Atelier = VC | R | |
| 10 | Historique | | Atelier = VC | R | |
| 11 | Nuancier | | VC | N | panneau de la maquette (lot B) |
| 12 | Fond et contour | | VC « Aspect » | N | **3 → N** : c'est le panneau « Fond et contour » de la maquette (lot C) |
| 13 | Roue chromatique | | VC | N | ouvre la roue (§ 18.5) |
| — | | | | | |
| 14 | Autres panneaux › Alignement / Contour / Dégradé / Transformation | | VC | N | panneaux filtrés (§ 3 : « Autres panneaux et commandes ») |
| — | | | | | |
| 15 | Rétablir la disposition | | Atelier | R | |

**Plus tard (P)** : Barre d'outils Plume rapide *(1 → P : barre propre à VectorCraft ; la Plume a déjà ses options)* ; Barres d'outils › (barres personnalisées, voir `atelier-outils-personnalisables.md`) ; **Guide des couleurs** *(1 → P : le guide d'harmonies est « plus tard » au § 3)* ; **Thèmes de couleurs** *(1 → P : avec les bibliothèques)* ; Dégradé de formes, Vectorisation de l'image, Options de motif (vont avec leurs commandes d'Objet, P) ; **Navigation** *(3 → P : vue d'ensemble d'une texture de 4096 px quand on zoome)* ; **Symboles** *(3 → P : un même logo répété sur les deux flancs et l'arrière, modifié une fois)* ; Bibliothèques de nuances › ; Bibliothèques de symboles › ; **Caractère** *(3 → P : approche des lettres d'un nom ; police et taille sont déjà dans les options de l'outil Texte)*.

**Retirées (X)** : Nouvelle fenêtre ; Disposition › Cascade, Flottant dans une fenêtre, Tout flottant, Regrouper (fenêtres de documents multiples) ; 3D et matières (3D vectorielle ; se confondrait avec le mode Matières) ; Scripts ; Plans de travail ; Exportation de ressources ; Options d'objet ; Formes ; Concept to Vector ; **Propriétés CSS** *(1 → X : web, écarté au § 3)* ; Informations sur le document ; Aperçu de l'aplatissement ; Styles graphiques ; Informations ; Apprendre ; Bibliothèques (bibliothèques en nuage) ; Liens ; Baguette magique (ses réglages sont dans les options de l'outil) ; Pathfinder (doublon d'Objet et de Propriétés) ; Production Preflight ; Retaper ; Console de scripts ; Aperçu des séparations ; Interactivité SVG ; Swatch Strip ; **Transparence** (décision du § 3 : opacité et fusion restent dans Calques) ; Texte › Styles de caractère, Glyphes, OpenType, Paragraphe, Styles de paragraphe, Tabulations ; Variables ; Bibliothèques de formes › ; Bibliothèques de styles graphiques › ; Modules externes ›.

Les entrées de la maquette v2 hors annexe (seconde vue F9, « Masquer tous les panneaux », « Voir le fichier de disposition… ») ne sont pas triées ici : elles relèvent du lot A.

## 10. Aide

| # | Entrée | Raccourci | Origine | Statut |
|---|---|---|---|---|
| 1 | Aide de l'atelier et raccourcis | F1 | Atelier | R |
| 2 | Crédits des briques libres | | Atelier (« fondé sur VectorCraft de l'équipe ArtCraft », permis) | R |

**Plus tard (P)** : **Rechercher des commandes…** *(3 → P : avec environ 300 entrées gardées, une palette de recherche est la meilleure réponse au repérage difficile relevé par `designer-parcours` (P7) ; à placer en tête du menu quand elle existe)*.

**Retirées (X)** : **marque, toujours retirées** : Rejoignez notre Discord, Site web d'ArtCraft, VectorCraft sur getartcraft.com, VectorCraft sur GitHub, Aide de VectorCraft…, À propos de VectorCraft ; Mode sans échec… ; Copier les informations de dépannage (relève de l'appli, pas de l'Atelier) ; Check for Updates… (les mises à jour sont celles de l'appli).

---

## 11. Résumé chiffré

Sur les **442 entrées de l'annexe** (les lignes « liste remplie à l'exécution » sont hors compte, comme dans l'annexe) :

| Menu | Entrées | Maintenant, reliée (R) | Maintenant, pas encore reliée (N) | Plus tard (P) | Retirée (X) |
|---|---:|---:|---:|---:|---:|
| Fichier | 30 | 3 | 8 | 7 | 12 |
| Édition | 43 | 6 | 10 | 10 | 17 |
| Objet | 143 | 7 | 47 | 52 | 37 |
| Texte | 39 | 1 | 12 | 9 | 17 |
| Sélection | 44 | 2 | 29 | 4 | 9 |
| Effet | 5 | 0 | 0 | 3 | 2 |
| Affichage | 68 | 4 | 14 | 14 | 36 |
| Fenêtre | 60 | 5 | 10 | 8 | 37 |
| Aide | 10 | 0 | 0 | 1 | 9 |
| **Total** | **442** | **28** | **130** | **108** | **176** |

- **Gardées maintenant : 158** (28 reliées, 130 pas encore reliées), **plus tard : 108**, **retirées : 176**.
- Les « reliées » de VectorCraft le sont parce qu'elles sont fusionnées dans une entrée de l'Atelier qui marche déjà (Importer, Exporter PNG, Quitter, Annuler…) ou parce que la commande est déjà dans `COMMANDES` (alignements, Supprimer, Vectoriser).
- Lignes remplies à l'exécution (23, hors compte) : 4 gardées maintenant (Police, Taille, Texte curviligne, Espace de travail), 6 plus tard, 13 retirées.
- Entrées de l'Atelier (`ATELIER_MENUS`) : **toutes gardées**, 34 fusionnées avec une entrée de VectorCraft, les autres ajoutées à côté (Calque entier, Retirer ma livrée, Créer le mod .scs, modes…).
- Catalogue d'effets hors annexe (environ 110) : 2 maintenant (Ombre portée, Lueur externe), environ 28 plus tard, environ 80 retirées.
- Par rapport au classement automatique : 131 entrées sur 442 changent de niveau (1 utile → R ou N, 2 → P, 3 → X), dans les deux sens, fusions comprises (exemples qui remontent : Vectorisation de l'image, Dégradé de formes, Enveloppe, Répétition, Trame de demi-teintes, Recadrer l'image, Ajuster la pièce à la fenêtre ; qui descendent : Propriétés CSS, Paramètres de couleur, Convertir en RVB, Puces et numérotation, Rassembler pour l'exportation, Informations sur le fichier, Tout fermer).

## 12. Hésitations, à trancher par Charles

- **H1. « Plus tard » affiché ou non ?** J'ai lu « plus tard » comme **absent du menu** jusqu'au jour où l'entrée est reliée (une entrée sans effet fait perdre confiance, § 3). Si Charles préfère voir **toutes** les entrées gardées tout de suite (son « J'aime bien » à l'idée de reprendre toutes les entrées), les 108 « plus tard » passent en « pas encore reliée » : le menu Objet passerait d'environ 50 à environ 100 entrées affichées.
- **H2. Forme des entrées VALIDÉES.** Trois entrées figées de l'Atelier deviennent des sous-menus pour accueillir leurs voisines de VectorCraft : « Masque d'écrêtage » (Objet), « Guides » et « Magnétisme » (Affichage). Le nom et la place restent ; la forme change. Et l'ordre suit maintenant VectorCraft (Transformation, Disposition, Alignement avant Grouper ; dans Affichage, le zoom remonte avant Règles, Guides, Grille, Magnétisme). Le § 18 étant figé, c'est un changement de VALIDÉ : à confirmer.
- **H3. Rétablir : Ctrl + Y (Atelier, VALIDÉ) ou Ctrl + Maj + Z (VectorCraft, maquette) ?** Recommandation : garder Ctrl + Y affiché et accepter aussi Ctrl + Maj + Z, sans rien retirer.
- **H4. « Vectoriser le texte » dans Objet (VALIDÉ) et dans Texte (VectorCraft).** Doublon volontaire : on le cherche dans Texte, mais il est figé dans Objet. Garder les deux (même commande) ou seulement celui d'Objet ?
- **H5. Effets.** Faut-il un menu Effet dès maintenant avec seulement Ombre portée et Lueur externe (pas encore reliées), ou cacher le menu jusqu'au lot des effets ? Et les 53 filtres artistiques de pixels : retirés (mon avis) ou gardés « plus tard » derrière la Galerie d'effets ?
- **H6. « Guides » (Atelier) ou « Repères » (VectorCraft, vocabulaire français d'Adobe) ?** Même notion sous deux mots. Je garde « Guides » parce qu'il est VALIDÉ, mais il faudra un seul mot partout (menu, aide, panneau Propriétés).
- **H7. Raccourcis et clavier AZERTY** (hors tri, mais à savoir avant le lot D) : sur un clavier français, Ctrl + Alt = AltGr. Ctrl + Alt + 2, 3, 5, 7 et 8 produisent ~, #, [, ` et \ dans un champ ; Ctrl + ] et Ctrl + [ (Disposition, Objet suivant) demandent AltGr et ne marchent pas tels quels. Même question que Ctrl + . (question 3 du § 7). F12 (Version précédente) ouvre les outils de développement. À revoir avant d'afficher ces raccourcis.
- **H8. Remontées discutables.** Vectorisation de l'image, Dégradé de formes, Distorsion de l'enveloppe, Symboles et Trame de demi-teintes sont passés de « inutile » à « plus tard » parce qu'ils servent des livrées réelles (logo JPG, bandes qui s'affinent, lettrage en arc, logo répété, dégradé de points). `designer-parcours` peut juger que c'est trop large ; dans l'autre sens, « Informations sur le fichier » et « Tout fermer » descendent à « retirée ».
- **H9. Texte dynamique** (fonction propre à VectorCraft) : « plus tard » par prudence, alors que le texte en arc est un vrai besoin de livrée. Texte curviligne (gardé maintenant) couvre une partie du besoin.
