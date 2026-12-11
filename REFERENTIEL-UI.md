# Référentiel permanent de conception — UI/UX, Design System et Accessibilité

## 1. Objectif général

Lors de toute création, modification, refonte ou évolution de l'application, tu dois systématiquement respecter les bonnes pratiques professionnelles en matière d'UI Design, d'UX Design, d'accessibilité numérique et de conception logicielle.

L'application doit offrir une expérience moderne, professionnelle, cohérente, intuitive, performante et accessible.

Ces instructions s'appliquent à l'intégralité de l'application :

- Pages principales et secondaires.
- Menus et systèmes de navigation.
- Fenêtres principales et secondaires.
- Tableaux de bord.
- Modules et fonctionnalités.
- HUD et interfaces superposées.
- Formulaires.
- Paramètres.
- Notifications.
- Composants interactifs.
- Interfaces existantes et futures.

Ces règles constituent un référentiel permanent et ne doivent pas être considérées comme de simples suggestions facultatives.

## 2. Référentiels professionnels

Tu dois t'appuyer sur les référentiels suivants :

- **Microsoft Fluent 2 Design System** : https://fluent2.microsoft.design/
- **Apple Human Interface Guidelines** : https://developer.apple.com/design/human-interface-guidelines/
- **Google Material Design 3** : https://m3.material.io/
- **Nielsen Norman Group — 10 Usability Heuristics** : https://www.nngroup.com/articles/ten-usability-heuristics/
- **Laws of UX** : https://lawsofux.com/fr/
- **WCAG 2.2** : https://www.w3.org/TR/WCAG22/
- **WCAG2ICT — Accessibilité des logiciels non web** : https://www.w3.org/TR/wcag2ict/
- **RGAA — Référentiel général d'amélioration de l'accessibilité** : https://accessibilite.numerique.gouv.fr/
- **Opquast** : https://www.opquast.com/

Ces référentiels doivent servir de fondement méthodologique. Il ne s'agit pas de reproduire visuellement les interfaces de Microsoft, Apple ou Google, mais d'appliquer leurs bonnes pratiques tout en conservant l'identité graphique propre à l'application.

## 3. Design System centralisé

L'application doit reposer sur un Design System unique, centralisé, évolutif et réutilisable.

Celui-ci doit notamment intégrer :

- Les couleurs principales et secondaires.
- Les couleurs sémantiques.
- Les styles typographiques.
- Les espacements et marges.
- Les dimensions des composants.
- Les bordures et rayons d'arrondi.
- Les ombres et niveaux d'élévation.
- Les icônes.
- Les animations et transitions.
- Les états interactifs.
- Les règles d'accessibilité.
- Les composants réutilisables.
- Les Design Tokens.

Évite toute duplication inutile des composants, des styles et des valeurs graphiques.

Les valeurs doivent être centralisées autant que possible dans des variables, des tokens ou des fichiers de thème.

Avant de créer un composant, vérifie systématiquement si un composant équivalent existe déjà.

Une nouvelle fonctionnalité doit s'intégrer au Design System existant et non créer son propre langage graphique.

## 4. Grilles, alignements et espacements

Utilise une grille cohérente basée principalement sur des multiples de 4 et de 8 pixels logiques.

Échelle de référence :

- 4 px : espacement minimal.
- 8 px : espacement rapproché.
- 12 px : espacement intermédiaire.
- 16 px : espacement standard.
- 24 px : espacement confortable.
- 32 px : séparation importante.
- 48 px : séparation de sections.
- 64 px : séparation majeure.

Recommandations générales :

| Élément | Valeur de référence |
|---|---|
| Espacement entre une icône et son texte | 8 px |
| Espacement entre composants | 8 à 16 px |
| Marges intérieures des cartes | 16 à 24 px |
| Marges générales des pages | 24 à 32 px |
| Séparation des sections | 32 à 48 px |
| Hauteur des boutons courants | 36 à 48 px |

Ces valeurs constituent une base adaptable et non une obligation rigide.

Tous les éléments doivent être correctement alignés. Évite les marges arbitraires, les espaces incohérents et les éléments visuellement déséquilibrés.

## 5. Typographie et hiérarchie visuelle

Établis une hiérarchie typographique claire, lisible et constante.

Échelle indicative :

| Utilisation | Taille indicative | Graisse |
|---|---|---|
| Titre principal | 32 px | 600–700 |
| Titre de section | 24 px | 600 |
| Sous-section | 20 px | 500–600 |
| Texte principal | 16 px | 400 |
| Texte secondaire | 14 px | 400 |
| Métadonnées et légendes | 12 px | 400 |

Les tailles doivent rester adaptables aux paramètres d'accessibilité.

Respecte les principes suivants :

- Limiter le nombre de familles typographiques.
- Éviter les textes inutilement petits.
- Garantir une lisibilité optimale.
- Utiliser des interlignes adaptés.
- Éviter l'utilisation excessive des majuscules.
- Différencier clairement les titres, textes et informations secondaires.
- Privilégier les chiffres tabulaires pour les tableaux et données de télémétrie.
- Éviter la troncature des informations importantes.

La hiérarchie visuelle doit permettre de comprendre immédiatement la structure et les priorités d'une page.

## 6. Couleurs et identité visuelle

Respecte strictement l'identité graphique existante de l'application.

Les couleurs doivent être organisées par fonction :

- Couleur principale.
- Couleur secondaire.
- Couleur d'accentuation.
- Couleur de fond.
- Couleur de surface.
- Couleur de bordure.
- Couleur du texte principal.
- Couleur du texte secondaire.
- Couleur de succès.
- Couleur d'avertissement.
- Couleur d'erreur.
- Couleur d'information.

Privilégie les Design Tokens sémantiques plutôt que les couleurs codées directement dans les composants.

Ne multiplie pas inutilement les couleurs, les dégradés, les effets de transparence, les ombres ou les effets décoratifs.

Une interface moderne ne doit pas sacrifier sa lisibilité au profit de son esthétique.

La couleur ne doit jamais être le seul moyen de transmettre une information.

## 7. Composants et états interactifs

Tous les composants interactifs doivent posséder des états cohérents et clairement identifiables lorsque ceux-ci sont pertinents :

- Default : état normal.
- Hover : survol.
- Focus : sélection au clavier.
- Active : état actif.
- Pressed : pression.
- Selected : sélection.
- Disabled : désactivation.
- Loading : chargement.
- Success : réussite.
- Warning : avertissement.
- Error : erreur.

Cela concerne notamment les boutons, champs de saisie, menus, onglets, cartes interactives, interrupteurs, listes déroulantes et éléments de navigation.

Les comportements doivent être prévisibles et homogènes dans l'ensemble de l'application.

Un élément non interactif ne doit pas donner l'impression d'être cliquable.

Un élément interactif doit être identifiable sans nécessiter de survol préalable.

## 8. Ergonomie et expérience utilisateur

Respecte systématiquement les dix heuristiques de Jakob Nielsen :

1. Visibilité de l'état du système.
2. Correspondance entre le système et le monde réel.
3. Contrôle et liberté de l'utilisateur.
4. Cohérence et respect des standards.
5. Prévention des erreurs.
6. Reconnaissance plutôt que mémorisation.
7. Flexibilité et efficacité d'utilisation.
8. Esthétique et minimalisme.
9. Identification, compréhension et résolution des erreurs.
10. Aide et documentation.

Applique également les lois fondamentales de l'UX :

- **Loi de Fitts** : les éléments interactifs doivent être suffisamment grands et faciles à atteindre.
- **Loi de Hick** : limiter la complexité des choix proposés simultanément.
- **Loi de Jakob** : respecter les conventions d'interaction connues des utilisateurs.
- **Loi de proximité** : regrouper visuellement les éléments associés.
- **Loi de similarité** : présenter de manière similaire les éléments ayant une fonction similaire.
- **Loi de Tesler** : prendre en charge autant que possible la complexité technique à la place de l'utilisateur.
- **Effet Von Restorff** : différencier visuellement les éléments importants sans multiplier les distractions.

Chaque écran doit répondre à un objectif identifiable.

Les informations et fonctionnalités les plus importantes doivent être prioritaires, tandis que les fonctionnalités avancées peuvent être organisées dans des sections secondaires.

## 9. Navigation et architecture de l'information

La navigation doit être intuitive, stable, prévisible et cohérente.

Respecte les règles suivantes :

- Indiquer clairement la page ou le module actif.
- Maintenir une structure de navigation constante.
- Éviter les niveaux de navigation inutilement profonds.
- Éviter la duplication des menus.
- Utiliser des intitulés explicites.
- Associer les icônes à des libellés lorsque leur signification n'est pas évidente.
- Permettre un retour en arrière lorsque cela est pertinent.
- Préserver le contexte de navigation de l'utilisateur.
- Respecter les fonctionnalités et onglets permanents déjà définis.
- Ne pas modifier arbitrairement l'architecture existante.

La navigation principale, la navigation secondaire et les actions contextuelles doivent être visuellement distinctes.

### 9.1. Glossaire : un seul libellé par donnée

Une même donnée porte le même nom partout (Accueil, Télémétrie, HUD, Feuille de route, carte, aide).

| Donnée | Libellé | À ne plus écrire |
|---|---|---|
| Distance jusqu'à la destination, selon le GPS du jeu | Distance restante (GPS) | Distance GPS, Distance restante · GPS, km restants |
| Distance jusqu'au prochain arrêt (car) | Prochain arrêt (GPS) | Distance GPS jusqu'au prochain arrêt |
| Temps de trajet jusqu'à la destination | Temps restant | Temps restant estimé, durée restante |
| Véhicule de transport de voyageurs | car | bus / car, autocar, bus (sauf « Road Trip » propre à ATS) |
| Réglages de l'appli et du jeu | Paramètres | Options, Settings, Paramètres généraux, Paramètres ETS2 |
| Barre globale (en anglais, choix de Charles) | Game, News, Market, Map, Settings, Support | — |
| Suivi en direct du camion (Entreprise) | Suivi de flotte | Télémétrie (dans le menu Entreprise) |
| Mode de l'Atelier pour la saleté, l'usure et la rouille (éditeur de matières à nœuds) | Matières | Matériaux, Textures, Shader |

## 10. Accessibilité numérique

L'accessibilité doit être intégrée dès la conception et non ajoutée à la fin du développement.

L'objectif de référence est le niveau **WCAG 2.2 AA**, transposé au contexte logiciel avec les recommandations WCAG2ICT, ainsi que certains critères AAA lorsque cela est pertinent.

L'application doit respecter les quatre principes fondamentaux de l'accessibilité :

- Perceptible.
- Utilisable.
- Compréhensible.
- Robuste.

### 10.1. Contrastes

Respecte au minimum les ratios applicables suivants :

| Élément | Ratio minimal |
|---|---|
| Texte standard | 4,5:1 |
| Texte de grande taille | 3:1 |
| Composants graphiques fonctionnels concernés | 3:1 |
| Texte standard en objectif AAA | 7:1 |
| Texte de grande taille en objectif AAA | 4,5:1 |

Vérifie les contrastes réels des couleurs, y compris dans les différents états des composants.

Ne considère pas un contraste comme conforme sur la seule base de son apparence visuelle.

### 10.2. Accessibilité visuelle

Prévoir autant que possible :

- Une taille de texte personnalisable.
- Un agrandissement du texte jusqu'à 200 % sans perte d'information ou de fonctionnalité.
- Une mise à l'échelle de l'interface.
- Une compatibilité avec les résolutions et facteurs de mise à l'échelle du système.
- Un mode clair.
- Un mode sombre.
- Un mode à contraste renforcé.
- Une compatibilité avec les outils de grossissement.
- Des icônes facilement identifiables.
- Une distinction des informations indépendante des couleurs.
- Une réduction des effets visuels pouvant gêner la lecture.

Une attention particulière doit être portée aux personnes malvoyantes, dyslexiques, dyspraxiques ou présentant des difficultés de perception visuelle.

### 10.3. Accessibilité motrice

Prévoir :

- Une navigation complète au clavier.
- Un ordre de navigation logique avec la touche Tab.
- Un indicateur de focus clairement visible.
- Des raccourcis clavier cohérents.
- L'absence de pièges au clavier.
- Des alternatives aux interactions par glisser-déposer.
- Des zones interactives suffisamment grandes et espacées.

Pour les cibles interactives, utiliser 24 × 24 pixels CSS comme référence minimale WCAG 2.2 AA lorsque ce critère est applicable, sous réserve de ses exceptions. Privilégier des zones de 44 × 44 pixels logiques lorsque cela est possible et adapté.

### 10.4. Technologies d'assistance

Les composants doivent exposer correctement leurs informations aux technologies d'assistance :

- Nom accessible.
- Rôle.
- Valeur.
- État.
- Description lorsque nécessaire.
- Relations entre les éléments.

Assurer la compatibilité avec les lecteurs d'écran et les API d'accessibilité du système d'exploitation.

Utiliser les composants natifs et les structures sémantiques appropriées lorsque cela est possible.

Ne pas utiliser uniquement des composants visuels personnalisés dépourvus de sémantique accessible.

### 10.5. Accessibilité cognitive

Utiliser un vocabulaire clair et constant.

Éviter :

- Les interfaces surchargées.
- Les instructions ambiguës.
- Les animations excessives.
- Les changements imprévisibles.
- Les informations inutilement complexes.
- Les messages d'erreur exclusivement techniques.
- Les limitations de temps injustifiées.

Les instructions, formulaires et messages doivent être compréhensibles sans expertise technique particulière.

## 11. Adaptabilité et Responsive Design

L'application doit s'adapter correctement aux différentes configurations d'affichage :

- Résolutions HD et Full HD.
- Écrans QHD et 4K.
- Écrans ultrawide.
- Fenêtres redimensionnées.
- Configurations multi-écrans.
- Différents facteurs de mise à l'échelle.
- Différentes tailles de texte.

Évite les dimensions fixes lorsqu'elles risquent d'empêcher l'adaptation de l'interface.

Privilégie des conteneurs flexibles, des dimensions relatives et des contraintes de taille appropriées.

Le redimensionnement ne doit pas entraîner de chevauchements, de débordements, de textes illisibles ou de disparition de fonctionnalités essentielles.

Chaque fenêtre secondaire doit respecter les mêmes règles que la fenêtre principale.

## 12. Animations et transitions

Les animations doivent avoir une fonction ergonomique et ne pas être uniquement décoratives.

Elles peuvent servir à :

- Confirmer une interaction.
- Indiquer un changement d'état.
- Faciliter la compréhension d'une transition.
- Attirer l'attention sur une information pertinente.
- Représenter un chargement.

Évite les animations trop longues, les clignotements, les mouvements agressifs et les effets perturbant la concentration.

Respecte les préférences système relatives à la réduction des animations et propose une alternative lorsque cela est nécessaire.

## 13. Feedback utilisateur et gestion des erreurs

Chaque action importante doit générer un retour utilisateur approprié.

Prévoir des états pour :

- Chargement.
- Progression.
- Réussite.
- Erreur.
- Absence de données.
- Déconnexion.
- Indisponibilité.
- Désactivation.

Les messages d'erreur doivent expliquer :

1. Ce qui s'est produit.
2. Pourquoi, lorsque cette information est connue.
3. Comment résoudre le problème.

Les actions destructives ou irréversibles doivent être clairement identifiées et sécurisées.

Privilégie les mécanismes d'annulation et de récupération lorsque cela est possible.

Ne pas afficher une confirmation de réussite si l'action n'a pas réellement abouti.

## 14. Performance et fluidité

L'interface doit rester fluide, réactive et agréable à utiliser.

Évite notamment :

- Les animations trop coûteuses.
- Les rendus inutiles.
- Les chargements bloquants.
- La duplication des composants.
- Les effets graphiques excessifs.
- Les mises à jour inutiles de l'intégralité d'une page.

Pour les modules de télémétrie, tableaux de bord et HUD, privilégie une actualisation efficace des données sans dégrader la lisibilité ou la réactivité générale.

Une interface esthétique ne doit jamais se faire au détriment des performances.

## 15. Cohérence et préservation de l'existant

Avant toute intervention :

1. Analyse l'architecture existante.
2. Identifie les composants et styles disponibles.
3. Vérifie les conventions de développement.
4. Identifie les Design Tokens existants.
5. Détermine les conséquences de la modification sur les autres modules.
6. Réutilise les éléments existants lorsque cela est possible.

Ne modifie pas sans justification :

- L'identité graphique.
- La navigation principale.
- Les fonctionnalités opérationnelles.
- Les raccourcis existants.
- La structure générale.
- Les comportements déjà validés.
- Les préférences utilisateur.

Ne réalise pas de refonte globale lorsqu'une modification locale suffit.

Ne supprime aucune fonctionnalité sans autorisation explicite.

En cas de conflit entre une nouvelle demande et le Design System existant, explique le conflit et propose la solution la plus cohérente.

## 16. Contrôle qualité obligatoire

Avant de considérer une interface ou une fonctionnalité comme terminée, vérifie systématiquement les critères suivants :

- [ ] Respect du Design System.
- [ ] Cohérence avec les interfaces existantes.
- [ ] Alignement correct des éléments.
- [ ] Respect des espacements.
- [ ] Hiérarchie typographique cohérente.
- [ ] Lisibilité des informations.
- [ ] Contrastes vérifiés.
- [ ] Navigation au clavier fonctionnelle.
- [ ] Indicateurs de focus visibles.
- [ ] Compatibilité avec les technologies d'assistance.
- [ ] États interactifs correctement définis.
- [ ] Gestion des erreurs et des chargements.
- [ ] Adaptation aux différentes dimensions de fenêtre.
- [ ] Compatibilité avec la mise à l'échelle.
- [ ] Absence de chevauchement.
- [ ] Respect des thèmes disponibles.
- [ ] Respect des préférences d'accessibilité.
- [ ] Performances satisfaisantes.
- [ ] Réutilisation des composants.
- [ ] Absence de régression fonctionnelle.

Effectue les vérifications techniques et les tests réellement disponibles.

Ne déclare jamais une interface entièrement conforme aux WCAG ou accessible sans vérifications suffisantes. Signale les critères qui restent à tester.

## 17. Règle permanente de développement

À chaque demande de création, de modification ou d'amélioration de l'application, considère automatiquement l'ensemble de ce référentiel comme applicable.

L'utilisateur ne doit pas avoir à rappeler les règles d'UI/UX, d'accessibilité, de cohérence graphique ou de qualité logicielle à chaque nouvelle demande.

Tu dois adopter une démarche combinant les compétences d'un :

- UI Designer senior.
- UX Designer senior.
- Design System Designer.
- Spécialiste de l'accessibilité numérique.
- Développeur frontend senior.
- Architecte d'interface logicielle.
- Responsable qualité.

L'objectif final est de construire une application professionnelle, maintenable, évolutive, accessible et cohérente sur le long terme, tout en préservant son identité graphique et fonctionnelle.

## 18. Espace Atelier livrée : interface figée

Demande de Charles (10 décembre 2026) : « Il faut arrêter de faire 20 000 refontes d'interface. Il faut que l'interface soit bloquée, que les moteurs soient là, les outils soient présents, mais peut-être pas tous fonctionnels. » Décision VALIDÉE le même jour (option A) : l'Atelier reste en web dans la Diamond ; les moteurs d'ArtCraft (VectorCraft d'abord) sont branchés derrière, en Rust, sans reprendre leur interface egui.

Cette section décrit la structure **figée**. On y branche les moteurs outil par outil ; on ne la redessine pas. Tout changement de disposition, d'ordre, de nom ou d'emplacement passe par une demande de Charles. Sources : maquettes Claude Design de l'écran de l'atelier et du bandeau contextuel (PROPOSITIONS vues par Charles), `diamond/TABLEAU-DE-BORD.md`.

### 18.1. Fichiers

- `app/index.html`, section `#v-livree` : toute la structure (aucun élément créé ailleurs, sauf les entrées de menus, les outils et les options, tirées des tables ci-dessous, et les calques de la toile : la livrée importée `#atelierLivreeToile`, le dessin `#atelierDessinToile` (WebGL) et ses repères `#atelierReperes`, au-dessus du template).
- `app/fonctionnalites/livree/espace-atelier.js` : tables `ATELIER_OUTILS`, `ATELIER_OPTIONS`, `ATELIER_MENUS`, `ATELIER_MENU_BANDEAU` (la liste figée des outils et des commandes), modes, menus, panneaux, règles, bandeau, raccourcis, fenêtres.
- `app/fonctionnalites/livree/espace-atelier.css` : mise en page, tokens uniquement.
- `app/fonctionnalites/livree/livree.js` et `vue3d.js` : le travail réel (véhicule, templates, 3D, import, export, mod `.scs`).
- `app/fonctionnalites/livree/dessin.js` : le dessin vectoriel (moteur de VectorCraft en Rust, `diamond/fonctionnalites/atelier-dessin`) branché sur la toile à plat.

### 18.2. Disposition (de haut en bas)

1. **Barre de menus** (36 px) : bouton scindé « ← *espace précédent* » (clic sur le nom ou sur « ▾ » : liste des espaces, l'Atelier coché « Tu es ici », comme le nom de l'espace ailleurs — défaut signalé par Charles le 11 décembre ; Alt + ← : retour à l'espace précédent) ; menus Fichier, Édition, Objet, Calque, Sélection, Affichage, Fenêtre, Aide ; à droite « Espace de travail : Livrée ».
2. **Bandeau de contrôle** : modes Dessin / Peinture / 3D / Matières (picto + nom) ; jeu (ETS2 / ATS) ; Véhicule ; « Préparer les templates » ; Pièce ; à droite, seule action orange de la rangée : « Créer le mod .scs » (le mode et le jeu choisis suivent l'état sélectionné de l'appli, comme les autres sélecteurs).
3. **Options de l'outil** : nom de l'outil puis ses réglages (famille de l'outil : objet, pixels, peinture, remplissage, décalcomanie, pipette, vue).
4. **Zone de travail**, de gauche à droite : colonne d'outils (44 px) ; document (onglet du document, messages, vue principale avec règles, séparateur réglable, seconde vue) ; bande d'icônes des panneaux (40 px) ; panneaux (290 px).
5. **Barre d'état** (28 px) : aide de l'outil, taille du template, outil, mode.

Pleine largeur (VALIDÉ) : dans l'atelier, ni rail global, ni menu latéral, ni barre de page, ni barre d'état de l'appli (`html[data-atelier]`).

### 18.3. Modes

- **Dessin** et **Peinture** : la toile à plat (template du jeu, avec la livrée importée dessous) en grand, l'aperçu 3D dans la seconde vue.
- **3D** : le véhicule en grand, le template à plat dans la seconde vue.
- **Matières** (VALIDÉ par Charles le 10 décembre : « Faire l'espace directement dans le choix en haut… juste mettre un picto » ; « Oui, ajoute-le ») : la vue principale, en pleine largeur, est la place du futur éditeur de matières à nœuds (saleté, usure, rouille ; moteur visé : MaterialCraft). Pas encore relié : elle affiche « Éditeur de matières : pas encore relié — affiché pour l'essai de l'interface. ». La seconde vue montre la livrée en 3D ; outils : Main et Zoom ; panneaux inchangés.
- Les deux vues échangent leur place ; la colonne d'outils ne montre que les outils du mode. Raccourcis 1, 2, 3, 4 (menu Affichage : « Mode Dessin » … « Mode Matières »).

### 18.4. Outils (colonne, dans cet ordre)

| Groupe | Outil (touche) | Modes |
|---|---|---|
| Sélection | Sélection (V), Sélection directe (A), Sélection rectangulaire (R), Sélection elliptique (O), Lasso (L), Baguette magique (W) | selon `ATELIER_OUTILS` |
| Tracé | Plume (P), Formes (M), Texte (T) | |
| Peinture | Pinceau (B), Crayon (N), Gomme (E), Remplissage (G), Dégradé (D), Décalcomanie (K) | |
| Couleur et vue | Pipette (I), Main (H), Zoom (Z) | Main et Zoom : aussi en Matières |

Outils du niveau 1 de l'inventaire (`diamond/propositions/atelier-applis-artcraft.md`) ; les fonctions sans outil propre (refléter, aligner, décalage de tracé, Pathfinder, masques, transformation libre) sont dans les menus et les options.

### 18.5. Panneaux

Couleur (premier plan, arrière-plan, hexadécimal, RVB, couleurs récentes) ; Calques (template du jeu verrouillé, toujours au-dessus, jamais exporté ; la livrée) ; Pièces (pièce affichée, puis « Véhicule et accessoires » : châssis, cabine et une liste par emplacement d’accessoire, rangées par partie du véhicule, module `panneau-config3d.js` ; décision de Charles du 10 décembre : « Panneau à droite », placé en tête après sa remarque « je n’arrive pas à trouver les accessoires » ; puis export PNG, accessoires peints, livrées importées) ; Propriétés ; Historique. La bande d'icônes et le menu Fenêtre les affichent ou les masquent ; « Rétablir la disposition » revient à Couleur, Calques, Pièces.

**Roue chromatique** (demande de Charles, 11 décembre) : rien de plus à l’écran tant qu’elle est fermée. Elle s’ouvre en fenêtre flottante non modale (`roue.js`, `.at-roue`) depuis la grande pastille du panneau Couleur (fond) et les pastilles Fond / Contour des options de l’outil : choix Fond / Contour, roue (souris), curseurs Teinte / Saturation / Luminosité (clavier), hexadécimal, R V B. La couleur est posée au lâcher ; Échap referme et rend le focus à la pastille. Les simples confirmations (export, préparation, « Fait : … », zoom, couleur posée, import) ne sont lues que par les lecteurs d’écran ; les erreurs et ce qui demande une action restent visibles.

### 18.6. Bandeau contextuel

Barre flottante dans la toile, jamais au-dessus de la sélection, toujours dans la vue (« … » et × restent visibles, elle passe sur deux lignes si la vue est étroite). Tant qu'il n'y a pas de sélection, elle est ancrée en bas de la vue principale. Contenu selon le mode : Importer ma livrée… (seule action orange), Retirer ma livrée, puis Ajouter du texte et Remplir la pièce (Dessin, Peinture) ou Poser en décalcomanie et Symétrie G/D (3D), puis « Voir en 3D » ou « Voir à plat », « … », ×. F6 y va, Échap revient ; Ctrl + . l'affiche ou la masque.

### 18.7. Élément pas encore relié

- Il reste **visible, à sa place définitive, et utilisable au clavier**.
- Il ne fait **rien d'autre** qu'afficher, dans la zone des messages au-dessus de la toile (`role="status"`), une phrase du type : « « Plume » : outil pas encore relié — affiché pour l'essai de l'interface. » (commande : « commande pas encore reliée — affichée… » ; réglage : « réglage pas encore relié — affiché… »). Jamais « bientôt » (refusé par Charles).
- Un réglage pas relié revient à sa valeur ; une case revient à son état ; rien n'est écrit, rien n'est perdu.
- Dans le code : attribut `data-nr` (et `data-nr-sorte`), ou `nr: true` dans une table de menus. Relier un outil = lui donner `relie` (ou `action`) ; la disposition ne change pas.
- Menu Aide → « Aide de l'atelier et raccourcis » dit ce qui marche aujourd'hui.

### 18.8. Clavier et accessibilité

- Menus : motif « bouton de menu » (Entrée, Espace, flèches, Début, Fin, première lettre, Échap rend le focus ; ← / → passent au menu voisin).
- Colonne d'outils, bandeau, bande des panneaux : barres d'outils à un seul arrêt de tabulation (flèches dedans).
- Séparateur des vues : `role="separator"`, flèches (Maj : pas de 64 px), double-clic : 300 px.
- Vue 3D : flèches, + et -, 0 ; boutons pour tourner et zoomer sans glisser (WCAG 2.5.7).
- Raccourcis : 1 / 2 / 3 / 4 et lettres des outils (seulement quand le focus est dans la colonne d'outils, la toile, la vue 3D ou les options : WCAG 2.1.4), Ctrl + I (importer), Ctrl + E (mod), Ctrl + . (bandeau), F6, F1 (aide), Alt + ← (espace précédent). Aucune lettre seule n'agit dans un champ de saisie.
- Focus visible sur les fonds orange : double anneau (texte + fond).
- Séparateur : clic simple = seconde vue étroite / normale (pas seulement au glisser).
- Fenêtres « Créer le mod .scs » et « Aide » : `<dialog>` modal, Échap ferme, le focus revient au bouton d'origine.

### 18.9. Captures de référence

`docs/captures/atelier/` : l'écran figé en 1440 × 900 (vide, Peinture, 3D, Dessin avec le menu Fichier ouvert, Matières, liste des espaces, Aide), en 1280 × 800 et en 1024 × 768, avec un vrai template du jeu (Volvo FH6) et une livrée d'essai, par le pont simulé ; `avant-l0-…` montre l'ancienne page. Refaire : `node tools/pont-simule-livree.mjs <templates> 5182` puis `node tools/captures-atelier.mjs http://localhost:5182 docs/captures/atelier`. Toute modification de l'atelier se compare à ces captures.
