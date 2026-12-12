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
- `app/fonctionnalites/livree/roue.js` : panneau Couleur (lot B) ; `nuancier.js` : panneau Nuancier, `selecteur.js` : fenêtre Sélecteur de couleurs (lot C bis) ; `calques.js` : panneaux Calques, Fond et contour, transformation des Propriétés, étapes de l'Historique (lot C).

### 18.2. Disposition (de haut en bas)

Coquille rouverte par Charles le 11 décembre 2026 (« Oui, avec les correctifs », sur la maquette v2 et les objections du contradicteur ; `diamond/propositions/atelier-facon-vectorcraft.md`, lot A) : langage propre à l'atelier, panneaux en groupes, barres masquables et déplaçables. Le reste de l'appli ne change pas.

**Langage de l'atelier** : tokens `--a-*` définis et utilisés seulement sous `#v-livree` (`espace-atelier.css`), sombre doux par défaut, clair quand l'appli est en thème clair ; dans l'atelier, les tokens de l'appli (`--bg`, `--panel`, `--text`…) prennent ces valeurs, sauf en contraste élevé de Windows. L'accent reste celui de l'appli, pour les actions seulement. Police 12 px, contrôles d'au moins 24 px. Contrastes calculés (sombre / clair) : texte ≥ 4,5:1 sur toutes les surfaces (plus faible : `--a-muted` sur `--a-on`, 4,58:1), `--a-ctl` (bordures utiles) ≥ 3:1 (plus faible : 3,20:1), accent par défaut ≥ 3:1 sur toutes les surfaces ; `--a-muted` n'est jamais posé sur `--a-sel` (3,51:1). `tools/contrastes.mjs` ne lit que `tokens.css` : ces valeurs sont calculées à part.

1. **Barre de menus** (30 px) : bouton scindé « ← *espace précédent* » (clic sur le nom ou sur « ▾ » : liste des espaces, l'Atelier coché « Tu es ici », comme le nom de l'espace ailleurs — défaut signalé par Charles le 11 décembre ; Alt + ← : retour à l'espace précédent) ; menus Fichier, Édition, Objet, Calque, Sélection, Affichage, Fenêtre, Aide ; à droite « Espace de travail : Livrée ».
2. **Bandeau de contrôle** : modes Dessin / Peinture / 3D / Matières (picto + nom) ; jeu (ETS2 / ATS) ; Véhicule ; « Préparer les templates » ; Pièce ; à droite, seule action orange de la rangée : « Créer le mod .scs » (le mode et le jeu choisis suivent l'état sélectionné de l'appli, comme les autres sélecteurs). Fenêtre étroite (1000 à 1180 px, par exemple 1024 × 768 ; en dessous de 1000 px, le bandeau passe à la ligne comme avant) : le bandeau reste sur une ligne et « Créer le mod .scs » reste visible ; les listes Véhicule et Pièce rétrécissent (texte coupé par « … ») ; ordre, éléments et libellés inchangés ; pendant la préparation (barre de progression), il peut passer à la ligne. Exception sur ce point VALIDÉ accordée par Charles le 11 décembre (lot A bis : « Oui, corrige »).
3. **Options de l'outil** (32 px) : nom de l'outil puis ses réglages (famille de l'outil : objet, pixels, peinture, remplissage, décalcomanie, pipette, vue). En haut (par défaut), en bas (avant la barre d'état) ou masquées : menu Fenêtre.
4. **Zone de travail**, de gauche à droite : colonne d'outils (40 px) ; document (messages au-dessus de la toile, vue principale avec règles, séparateur réglable, seconde vue) ; bande d'icônes des panneaux (36 px) ; colonne des panneaux (264 px). Un groupe de panneaux détaché flotte au-dessus de la zone de travail.
5. **Barre d'état** (24 px) : aide de l'outil, taille du template, outil, mode.

**Seconde vue** : en-tête avec son nom (▾ la replie en une bande de 32 px, ‹ la déplie) et × qui la masque (la vue principale prend toute la largeur) ; F9 la masque ou la rouvre ; Fenêtre › « Seconde vue : … » et « Seconde vue repliée (bande étroite) ». Les messages nomment la seconde vue par son nom affiché : « Seconde vue (« Aperçu 3D ») masquée… ». Le séparateur la déplie s'il est utilisé quand elle est repliée. Masquée, un bouton « Afficher l’aperçu 3D » suivi de « F9 » (« Afficher la vue à plat » en mode 3D) apparaît au bord droit de la vue principale, sous la règle : clic ou Entrée la rouvre, puis le focus va sur son bouton ▾ (proposition acceptée par Charles, lot A bis). Message du mode icônes : « F9 masque la seconde vue (« … ») pour laisser toute la largeur à la vue principale. » ; aperçu 3D vide : « … Tu peux toujours le peindre à plat. ».

**Menu Fenêtre** : Barre contextuelle (Ctrl + .) ; Aller à la barre contextuelle (F6 ; barre masquée : « la barre contextuelle est masquée : Ctrl + . pour l’afficher. ») ; Options de l'outil en haut / en bas / masquées (entre deux séparateurs) ; « Seconde vue : Aperçu 3D » (« Seconde vue : À plat » en mode 3D, F9) ; Seconde vue repliée (bande étroite) ; une coche par panneau (coche = panneau présent dans un groupe, même derrière un autre onglet) ; Réduire les panneaux en icônes ; Masquer tous les panneaux ; « Rétablir la disposition » (Ctrl + Alt + 0, aussi ↺ en bas de la bande d'icônes).

**Disposition gardée** sur ce PC (`store`, clé `atelier`) et rétablie au retour ; une disposition abîmée redevient « Livrée ». « Rétablir la disposition » revient à la disposition « Livrée » : groupes [Couleur | Nuancier], [Calques | Fond et contour | Historique], [Pièces | Propriétés], ancrés ; barre contextuelle affichée en bas de la vue ; options en haut ; seconde vue ouverte, 300 px ; règles affichées. Le fichier de disposition et les espaces de travail enregistrés viendront avec le lot F.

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

Couleur (proxy fond / contour, roue, curseurs, hexadécimal, R V B, couleurs récentes, pipette : ci-dessous) ; Nuancier (ci-dessous) ; Calques (template du jeu verrouillé, toujours au-dessus, jamais exporté ; le dessin ; la livrée : ci-dessous) ; Fond et contour (lot C, ci-dessous) ; Pièces (pièce affichée, puis « Véhicule et accessoires » : châssis, cabine et une liste par emplacement d’accessoire, rangées par partie du véhicule, module `panneau-config3d.js` ; décision de Charles du 10 décembre : « Panneau à droite », placé en tête après sa remarque « je n’arrive pas à trouver les accessoires » ; puis export PNG, accessoires peints, livrées importées) ; Propriétés ; Historique. Contenu inchangé par la coquille du 11 décembre : les sections `.at-pan` sont déplacées telles quelles dans leur groupe (Couleur refait et Nuancier ajouté au lot B ; Calques, Propriétés et Historique reliés au moteur et Fond et contour ajouté au lot C).

**Groupes à onglets** (décision de Charles du 11 décembre) : chaque groupe a un en-tête (poignée ⋮⋮ s'il flotte, ▾ / ▸ pour replier, onglets, menu ≡) puis le panneau devant. Disposition « Livrée » : [Couleur | Nuancier], [Calques | Fond et contour | Historique], [Pièces | Propriétés] — Couleur, Calques, Pièces devant (VALIDÉ) ; « Fond et contour » entre Calques et Historique comme dans la maquette (lot C), icône dans la bande après Calques. Une disposition gardée d'avant le Nuancier ou « Fond et contour » reste valide : le panneau y est absent, Fenêtre et la bande d'icônes le proposent (il rejoint le groupe de Couleur, ou de Calques, si celui-ci est ouvert). Onglets au clavier : flèches, Début, Fin. Menu ≡ : Détacher le groupe en panneau flottant / Ancrer dans la colonne, Détacher « *panneau* » seul (groupe ancré de plusieurs onglets ; proposition acceptée par Charles, lot A bis : l'onglet sort en groupe flottant à lui seul, posé comme un groupe détaché, focus sur sa poignée ; « Ancrer dans la colonne » le remet dans son groupe d'origine s'il est encore ancré, sinon dans son groupe de la disposition « Livrée », sinon en bas de la colonne ; gardé avec la disposition), Monter / Descendre dans la colonne, Replier / Déplier le groupe, Fermer *panneau*. Groupe détaché : posé sous l'en-tête de la seconde vue, contre le séparateur (seconde vue ouverte), sinon au bord droit de la vue principale, 24 px plus loin pour chaque autre groupe flottant ; glissé par sa poignée ou déplacé aux flèches (Maj : 64 px), toujours entier dans la zone de travail, position annoncée, refus annoncé contre un bord. Bande d'icônes : « » » (nom fixe « Réduire les panneaux en icônes », état par aria-pressed) réduit la colonne en icônes, « « » la développe et reste le seul geste qui la développe ; un bouton par panneau (enfoncé = affiché) ; ↺ rétablit la disposition. Colonne développée, clic sur une icône : ferme ou montre le panneau. **En mode icônes**, clic : ouvre ou referme le seul groupe du panneau en volet (groupe flottant sans poignée, collé à gauche de la bande, aligné sur l'icône, borné à la zone de travail ; icône enfoncée et « développée » tant qu'il est ouvert ; un seul volet ; état passager, jamais gardé) ; un second clic, Échap ou un clic ailleurs le referme et le focus revient à l'icône. Un panneau fermé revient dans son groupe de la disposition « Livrée » s'il est ouvert.

**Au départ, sur chaque pièce : un fond, pas de contour** (demande de Charles du 12 décembre, comme Photoshop et Illustrator) : carré et pastilles du contour barrés ; choisir une couleur de contour l'active. « Échanger » échange aussi « aucun ».

**Panneau Couleur** (lot B, décision de Charles du 11 décembre : « Oui, avec les correctifs » ; `roue.js`), de haut en bas :
- **Proxy Fond / Contour** : deux carrés superposés (fond plein en haut à gauche, contour creux en bas à droite), celui qu'on modifie devant (bouton enfoncé, nom « Fond : #… », « Contour : #… » ; un seul arrêt de tabulation, flèches de l'un à l'autre, Entrée ou Espace le choisit) ; un double-clic ouvre la fenêtre Sélecteur ; à côté : curseurs **R, V, B** avec leur valeur, piste en dégradé (la couleur que donnerait le curseur) ; dessous, une ligne : « Aucune » (carré barré), noir, blanc, « Échanger », « Pipette », puis le code **#**. « Échanger » (pose la couleur du contour sur le fond et inversement ; le moteur n’a pas de commande d’échange : deux pas d’historique, deux Ctrl + Z ; la seconde couleur ne part que si la première a été posée ; s’il n’y a rien à échanger, un message le dit), « Aucune » (lot C : pas de fond, ou pas de contour, pour la sélection et les prochains objets ; carré barré, nom « Fond : aucun »), « Pipette » (choisit l'outil Pipette ; relié en mode Dessin au lot C : un clic sur la toile prend la couleur affichée, le dessin posé sur la livrée importée ou sur le blanc de base, jamais le template, et la pose sur le proxy choisi comme une nuance ; l'option « Échantillon » reste pas encore reliée, un pixel est pris ; hors mode Dessin, l'outil reste pas encore relié).
- **Deux vues au choix** (lot C bis, demande de Charles du 12 décembre, maquette VALIDÉE : « Oui, code-la »), gardées sur ce PC : **Palette** (au départ) : toutes les teintes de gauche à droite, du blanc en haut au noir en bas ; clic ou glisser, posée au lâcher ; clavier : ← → teinte, ↑ ↓ plus clair ou plus foncé, Maj : grand pas. **Roue** : la roue et les curseurs T / S / L ci-dessous. « Sélecteur… » ouvre la fenêtre.
- **Roue** (« Couleur du fond » ou « Couleur du contour » au-dessus, puis une ligne réservée, toujours d'une seule ligne (coupée par « … », texte complet en info-bulle) : vide quand la couleur peut être posée, sinon, pour les prochaines couleurs, « se pose en mode Dessin », « se pose sur une pièce », « pièce pas encore ouverte » ou « moteur de dessin absent » ; reliée à l'anneau et au carré par aria-describedby ; la roue ne bouge pas quand elle change) : anneau de teinte autour d'un carré saturation (de gauche à droite) / luminosité (de bas en haut). Souris : glisser sur l'anneau ou dans le carré. Clavier : deux arrêts, « Anneau de teinte » (flèches : 1 degré, Maj : 15, Début / Fin) et « Carré saturation et luminosité » (gauche / droite : saturation, haut / bas : luminosité, Maj : 10 %) ; valeurs annoncées (aria-valuetext) ; la barre d'état donne les touches.
- **Curseurs T / S / L** (teinte, saturation, luminosité), vue Roue seulement, valeur affichée à droite. Sous les deux vues : **Couleurs récentes** (les 10 dernières couleurs posées). Une couleur n'y entre qu'à la fin d'un geste (lâcher de la souris, champ validé, focus qui quitte la roue ou un curseur), pas à chaque pause du clavier ; reprendre une couleur récente ou une nuance déjà présente ne change pas l'ordre ; « Échanger » n'y ajoute rien.
- La couleur part au moteur (`dessinPoserCouleur`, `livree.dessinCouleur`) pour le proxy choisi : tout de suite au lâcher de la souris (roue ou curseur), après une pause de 0,4 s au clavier (un autre geste ou « Échanger » abandonne cette attente), à la validation d'un champ, au clic sur une couleur récente ou une nuance ; un pas d'historique par geste. Si le moteur refuse la couleur, le panneau revient à la couleur posée, puis « Le fond reste #… » ou « Le contour reste #… ».
- **Couleur gardée sans être posée** (P5 (b) de `ux-researcher`, décision VALIDÉE « On garde ce que UX Researcher a dit », fait au lot C) : hors mode Dessin, sans pièce, pièce pas encore ouverte ou sans moteur de dessin, la roue, les curseurs et les champs gardent la couleur choisie, pour « Nouvelle nuance » (mission « garder les couleurs de ma société » avant de dessiner). Quatre conditions : 1) les carrés Fond / Contour et les pastilles des options gardent la couleur **posée** ; seule la roue garde l'aperçu ; 2) le titre de la roue dit « Couleur du fond — pas posée (mode Dessin) » (sans la parenthèse pour une autre cause) tant que cette couleur n'est pas posée ; 3) en passant en mode Dessin, rien n'est posé tout seul : le prochain geste ou la validation d'un champ la pose ; 4) un refus du moteur revient toujours à la couleur posée. Au premier refus pour une même cause, message : « La couleur se pose en mode Dessin : elle reste dans le panneau, « Nouvelle nuance » peut la garder. » (autre cause : sa phrase, puis « Elle reste dans le panneau ; « Nouvelle nuance » peut la garder. ») ; ensuite seul le titre le rappelle. Changer de proxy, ou une couleur posée, enlève « pas posée ». Barre d'état sur la roue : « posée après une pause » devient la cause courte (« se pose en mode Dessin »…) (P10). Un message identique répété est relu par les lecteurs d'écran ; les champs Hexadécimal et R V B (« Rouge (R) », « Vert (V) », « Bleu (B) ») sont décrits par la zone des messages.
- **Une seule roue** : les pastilles Fond / Contour des options de l'outil n'ouvrent plus de fenêtre ; elles amènent le panneau Couleur devant, sur ce proxy (en volet en mode icônes, rouvert s'il était fermé), focus sur la palette ou sur l'anneau, selon la vue. La roue flottante du 11 décembre est retirée.

**Nuancier** (lot B, refait au lot C bis d'après la maquette VALIDÉE, comme Illustrator et VectorCraft ; `nuancier.js`), de haut en bas : couleurs récentes et bouton de vue (grille, ou liste avec les codes) ; puis les **palettes**, en dossiers repliables (▾, nom, nombre de nuances) :
- **Tes palettes** : « Ma livrée » au départ (avec « Aucune couleur » en premier), autant d'autres que tu veux. Clic sur le nom : palette choisie, les nouvelles nuances y vont ; F2 ou double-clic : renommer (Entrée valide, Échap annule, 60 caractères).
- **Palettes fournies** avec l'appli (« T&C · Couleurs de base », « T&C · Autocars », « T&C · Transport », « T&C · Rétro ») : pas modifiables, sans marque ; le bouton « Palettes » les montre ou les cache (les deux premières sont montrées au départ).
- Clic sur une nuance : elle est choisie (entourée) et posée sur le fond ou le contour choisi ; double-clic ou F2 : fenêtre Sélecteur, qui remplace la nuance si la palette est à toi. Une ligne dit ce que visent les actions.
- En bas : « Palettes », nouvelle palette, « Nouvelle nuance » (la couleur du panneau Couleur), supprimer (Suppr aussi) : la nuance choisie, ou la palette choisie ; une palette demande un second « Supprimer » dans les 12 secondes (elle ne revient pas) ; touche gardée enfoncée ou double-clic : une seule suppression ; la dernière palette reste. Gardé sur ce PC avec les couleurs récentes (`store`, clé `atelierCouleurs` ; les anciens groupes sont repris). Plus tard : palettes à télécharger.

**Fenêtre Sélecteur de couleurs** (lot C bis, `selecteur.js`, `<dialog>` modale) : carré saturation / luminosité, bande de teinte verticale, « Nouvelle » et « Actuelle » l'une sur l'autre, R V B et code #, « Ajouter au nuancier », Annuler, OK. La fenêtre ne pose rien avant OK (Entrée aussi) ; Échap et Annuler la ferment. « Ajouter au nuancier » garde la nuance d'origine. Ouverte par un double-clic sur un carré Fond / Contour ou une nuance, ou par « Sélecteur… ».

**Fond et Contour sous les outils** (demande de Charles du 12 décembre, comme Photoshop, Illustrator et InDesign) : juste sous le dernier outil, toujours visibles (fenêtre basse : les outils défilent au-dessus), les mêmes deux carrés que le panneau Couleur, en 24 px, puis « Échanger » et « Aucune ». Un clic choisit Fond ou Contour et amène le panneau Couleur ; un double-clic ouvre le Sélecteur. Un seul état : `roue.js`.

**Calques** (lot C, `calques.js`, d'après la maquette v2 ; reliés au moteur par `livree.dessinObjet`, `dessinRanger`, `dessinChoisir`, `dessinCommande`), de haut en bas (présentation façon VectorCraft au lot C bis, maquette VALIDÉE) :
- **Recherche** (« Rechercher partout » : nom ou sorte, sans tenir compte des accents ; Échap efface) et **filtre** (menu : Tout, Calques, Groupes, Textes, Images, Formes, Masqués, Verrouillés) : les lignes trouvées, avec ce qui les contient ; le pied dit « N résultats ». Pendant ce temps tout est déplié, une ligne ne se déplace pas avec Monter / Descendre, et « Supprimer » ne vise jamais une ligne cachée.
- **Opacité** (0 à 100) et **Fusion** (16 modes, noms français : Normal, Obscurcir, Produit, Densité couleur +, Éclaircir, Superposition, Densité couleur -, Incrustation, Lumière tamisée, Lumière crue, Différence, Exclusion, Teinte, Saturation, Couleur, Luminosité) de l'objet choisi ; « — » sans sélection, ou si les objets choisis diffèrent (une valeur sans objet choisi le dit dans les messages).
- **Liste** « Calques, du dessus vers le dessous » : « Template du jeu » en tête (œil : le masque à l'écran seulement, il n'est jamais exporté ; cadenas toujours fermé, aria-disabled), puis l'arbre du moteur (calques, groupes, objets ; retrait de 12 px par niveau ; ▾ / ▸ replie un calque ou un groupe), puis « Ma livrée » (ou « Pas encore de livrée ») en bas, sans œil ni cadenas. Chaque ligne : œil, cadenas, barre de la couleur du calque (repère, une donnée), ▾, vignette de 20 px (objet : intérieur = fond, anneau = contour, barrée sans fond ; calque, groupe, texte, image : une icône), nom, et à droite un rond qui sélectionne l'objet, ou tout ce que contient le calque (plein quand tout est choisi). Œil (aria-pressed, « Visible : nom »), cadenas (« Verrouillé : nom » ; fermé : corps plein ; ouvert : contour, anse sur le côté), nom et sorte (Calque, Groupe, Tracé, Texte, Rectangle…, « · calque actif »). Un clic sur la vignette choisit la ligne, comme son nom. Nom et détail complets en info-bulle ; le lecteur d'écran entend aussi le calque ou le groupe parent, masqué, verrouillé, fond et contour. Ligne masquée : nom en italique. Hors mode Dessin, une ligne dit que le dessin se modifie en mode Dessin. 2000 lignes au plus (« Liste coupée… »).
- **Choisir** : clic sur le nom = sélection de la toile (objet) ou calque actif (calque, où vont les prochains objets) ; Ctrl + clic ajoute ou retire ; la sélection faite sur la toile est montrée dans la liste (aria-pressed, fond `--active`). Sans sélection, la ligne surlignée (fond et filet de 2 px à gauche) est celle choisie dans le panneau, ou aucune : c'est toujours celle que visent les actions ; le calque actif est dit par « calque actif ». Un objet masqué ou verrouillé (lui, son groupe ou son calque) sort de la sélection et ne se sélectionne plus ; un message le dit, au verrouillage et au clic sur sa ligne. **Renommer** : F2 ou double-clic (champ à la place du nom ; Entrée ou focus qui part valide, Échap annule ; 120 caractères). **Déplacer** : Alt + ↑ / ↓, boutons Monter / Descendre (au bord de son groupe, la ligne en sort ; au bord de son calque, elle passe dans le calque voisin, et l'annonce dit lequel), ou glisser une ligne au-dessus ou au-dessous d'une autre (trait de dépôt) ; un pas d'historique, annoncé.
- **Clavier** : la ligne courante porte quatre arrêts de tabulation (œil, cadenas, nom, rond), les autres aucun ; ↑ / ↓, Début, Fin passent d'une ligne à l'autre ; ← / → replient ou déplient. Touches dites au lecteur d'écran et dans l'aide (F1) : « ↑ ↓ : d'une ligne à l'autre · ← → : replier · Ctrl + clic ou Ctrl + Espace : ajouter · Alt + ↑ ↓ ou glisser : déplacer · F2 ou double-clic : renommer ».
- **Pied** : nombre de calques, puis les **actions** (barre d'outils, un arrêt de tabulation, icônes 24 px nommées) : Nouveau calque, Dupliquer (objets choisis, à leur place), Monter (Alt + ↑), Descendre (Alt + ↓), Grouper (Ctrl + G), Dissocier (Ctrl + Maj + G), Supprimer. Monter, Descendre et Supprimer visent la sélection, sinon la ligne choisie dans le panneau (avec son contenu ; le dernier calque reste), sinon un message demande d'en choisir une. Ctrl + G groupe dans cet espace seulement : ailleurs, il garde son rôle de raccourci de l'appli (« Changer de jeu » par défaut). La liste n'est pas refaite pendant un clic, un glisser ou la saisie d'un nom. Remplacent les trois boutons « pas encore reliés » d'avant.

**Fond et contour** (lot C, nouveau panneau ; « Aspect » de VectorCraft renommé) : titre « sorte · nom » de l'objet choisi (« (et N autres objets) »), sinon « Prochains objets » (avec la cause courte hors mode Dessin) ; lignes Fond et Contour : nom, pastille (amène le panneau Couleur sur ce proxy, comme les pastilles des options), valeur (#… , « aucun », « dégradé ou motif », « selon les objets » avec une pastille « ? » si les objets choisis ou le contenu du groupe diffèrent, « — » pour une image), bouton « Aucun » ; puis « Épaisseur du contour » (0 à 1000 px : sélection et prochains objets) et « Opacité » (0 à 100 %, de la sélection, comme dans Calques). Pas d'effets (plus tard).

**Propriétés** (lot C) : en tête, « sorte · nom » de la sélection, puis **Transformation** : X, Y, L, H (pixels du template) et Rotation (degrés, sens inverse des aiguilles d'une montre, comme le moteur), deux colonnes, reliés par `livree.dessinCadre` ; sans sélection : « Aucune sélection : choisis un objet sur la toile ou dans Calques. » ; hors mode Dessin : « La sélection se règle en mode Dessin, sur une pièce. ». Puis la liste du document (jeu, véhicule, pièce, taille, livrée, objets dessinés, sélection) ; les deux cases restent pas encore reliées. Dans les options de l'outil (famille objet), « Rotation » et « Opacité » sont aussi reliées ; sans sélection, X, Y, L, H, Rotation et Opacité montrent « — ». Les pastilles Fond / Contour des options et les carrés du panneau Couleur suivent les couleurs de la sélection, sinon celles des prochains objets (couleurs différentes : « ? » dans les options, le carré garde la sienne).

**Historique** (lot C) : dessin ouvert, les étapes du moteur de la plus ancienne à la plus récente (« Ouverture de la pièce » en tête quand toutes sont listées, 100 au plus de chaque côté), l'étape actuelle marquée (aria-current="step", « état actuel »), les étapes annulées ensuite (« annulée », texte atténué) ; étapes nommées avec leur objet (« Enlever le fond », « Renommer en « … » », « Ordre de « … » ») ; la liste ne bouge que si les étapes changent, et défile seule, sans la colonne ; clic ou Entrée sur une étape : y revenir (`livree.dessinHistorique`, autant d'annulations ou de rétablissements, annoncé) ; un arrêt de tabulation, ↑ / ↓, Début, Fin ; liste défilante (260 px). Ctrl + Z / Ctrl + Y et les boutons Annuler / Rétablir restent et mettent la liste à jour. Hors dessin : le journal de l'atelier, comme avant.

**Grilles de pastilles** (couleurs récentes, chaque groupe du nuancier) : un seul arrêt de tabulation, flèches (haut / bas : rangée voisine), Début, Fin ; nom « Couleur récente #… » ou « Nuance #… ».

Les simples confirmations (export, préparation, « Fait : … », zoom, couleur posée, import) ne sont lues que par les lecteurs d’écran ; les erreurs et ce qui demande une action restent visibles.

### 18.6. Barre contextuelle

Barre flottante dans la vue principale, jamais posée au-dessus de la sélection, toujours dans la vue (« … » et × restent visibles, elle passe sur deux lignes si la vue est étroite). Ancrée en bas de la vue par défaut. Contenu selon le mode : Importer ma livrée… (seule action orange), Retirer ma livrée, puis Ajouter du texte et Remplir la pièce (Dessin, Peinture) ou Poser en décalcomanie et Symétrie G/D (3D), puis « Voir en 3D » ou « Voir à plat », « … », ×.

Décision de Charles du 11 décembre (« La barre contextuelle permet d'être soit masquée soit pas masquée et d'être déplacée surtout. Et quand elle est fermée, elle disparaît de la vue. ») :
- **Poignée ⋮⋮** à gauche : glisser, ou flèches dans les quatre directions (Maj : 64 px) ; chaque déplacement est annoncé (`#atelierPosition`, `role="status"`) ; bornée à la taille réelle de la vue principale (recalculée quand la vue change de taille : aucun décalage invisible ne s'accumule) ; une flèche refusée contre un bord le dit dans les messages.
- **« … »** : Exporter ce template (PNG)…, Coller dans la pièce, Couleur de base du camion… (pas encore reliés), Épingler la position (la poignée ne la déplace plus), Remettre la barre à sa place (confirmation lue seulement par les lecteurs d'écran, réponse de Charles, lot A bis : « Comme les autres »), Placer en haut de la vue (centrée, épinglée), Masquer la barre contextuelle.
- **×** la masque : elle disparaît de la vue (plus de bouton « Afficher »), le focus va au menu Fenêtre ; Fenêtre › Barre contextuelle ou Ctrl + . la rouvrent.
- F6 (ou Fenêtre › Aller à la barre contextuelle) y va, sur sa première action visible, comme sa réouverture par Ctrl + . ou Fenêtre ; F6 ou Échap revient ; F6 est rappelé dans l'aide et l'info-bulle de la poignée.

### 18.7. Élément pas encore relié

- Il reste **visible, à sa place définitive, et utilisable au clavier**.
- Il ne fait **rien d'autre** qu'afficher, dans la zone des messages au-dessus de la toile (`role="status"`), une phrase du type : « « Plume » : outil pas encore relié — affiché pour l'essai de l'interface. » (commande : « commande pas encore reliée — affichée… » ; réglage : « réglage pas encore relié — affiché… »). Jamais « bientôt » (refusé par Charles).
- Un réglage pas relié revient à sa valeur ; une case revient à son état ; rien n'est écrit, rien n'est perdu.
- Dans le code : attribut `data-nr` (et `data-nr-sorte`), ou `nr: true` dans une table de menus. Relier un outil = lui donner `relie` (ou `action`) ; la disposition ne change pas.
- Menu Aide → « Aide de l'atelier et raccourcis » dit ce qui marche aujourd'hui.

### 18.8. Clavier et accessibilité

- Menus : motif « bouton de menu » (Entrée, Espace, flèches, Début, Fin, première lettre, Échap rend le focus ; ← / → passent au menu voisin). Les menus des groupes et de la barre contextuelle sont posés en position fixe, toujours entiers dans la fenêtre.
- Colonne d'outils, barre contextuelle, bande des panneaux : barres d'outils à un seul arrêt de tabulation (flèches dedans). Onglets des groupes : un seul arrêt (l'onglet devant), flèches, Début, Fin.
- Poignées ⋮⋮ (barre contextuelle, groupe flottant) : boutons à part, flèches dans les quatre directions, Maj : 64 px, position annoncée ; alternative au glisser (WCAG 2.5.7).
- Séparateur des vues : `role="separator"`, flèches (Maj : pas de 64 px), double-clic : 300 px.
- Vue 3D : flèches, + et -, 0 ; boutons pour tourner et zoomer sans glisser (WCAG 2.5.7).
- Barre d'état : pendant que le focus est sur la poignée de la barre contextuelle, dans ses actions ou sur la poignée d'un groupe flottant, elle donne les touches (« Flèches : déplacer · Maj + flèches : grand pas · Tab : actions de la barre · Échap : revenir »…), puis l'aide de l'outil revient.
- **Tab sur la toile** : jamais envoyé au moteur de dessin ; il sort de la toile sans changer l'objet choisi (correctif du contradicteur, 11 décembre).
- Raccourcis : 1 / 2 / 3 / 4 et lettres des outils (seulement quand le focus est dans la colonne d'outils, la toile, la vue 3D ou les options : WCAG 2.1.4), Ctrl + I (importer), Ctrl + E (mod), Ctrl + . (barre contextuelle), F6 (aller à la barre contextuelle), F9 (seconde vue), Ctrl + G (grouper) et Ctrl + Maj + G (dissocier), Ctrl + Alt + 0 (rétablir la disposition ; touche physique, jamais dans un champ de saisie, où AltGr + à tape « @ » sur un clavier AZERTY), F1 (aide), Alt + ← (espace précédent). Aucune lettre seule n'agit dans un champ de saisie.
- Focus visible sur les fonds orange : double anneau (texte + fond).
- Séparateur : clic simple = seconde vue étroite / normale (pas seulement au glisser).
- Fenêtres « Créer le mod .scs », « Sélecteur de couleurs » et « Aide » : `<dialog>` modal, Échap ferme, le focus revient au bouton d'origine.

### 18.9. Captures de référence

`docs/captures/atelier/` : l'écran figé en 1440 × 900 (vide, Peinture, 3D, Dessin avec le menu Fichier ouvert, Matières, liste des espaces, Aide), en 1280 × 800 et en 1024 × 768, avec un vrai template du jeu (Volvo FH6) et une livrée d'essai, par le pont simulé ; `avant-l0-…` montre l'ancienne page. Refaire : `node tools/pont-simule-livree.mjs <templates> 5182` puis `node tools/captures-atelier.mjs http://localhost:5182 docs/captures/atelier`. Toute modification de l'atelier se compare à ces captures.
