# PROPOSITION — Outils et panneaux personnalisables dans l'Atelier livrée

Rédigé par `ux-researcher`, 11 décembre 2026. **Statut : PROPOSITION.** Rien n'est codé. L'interface de l'Atelier est **figée** (REFERENTIEL-UI § 18, « Gel de l'existant ») : **Charles décide** s'il la rouvre, et jusqu'où.

Demande d'origine (Charles, 11 décembre, appli installée) : les outils sont « codés en dur », « on peut pas les modifier, on peut pas les déplacer, ni rien ».

## 1. Ce qui existe aujourd'hui

- **Colonne d'outils** (44 px) : 18 outils dans un ordre fixe, en 4 groupes, filtrés par mode (table `ATELIER_OUTILS` dans `app/fonctionnalites/livree/espace-atelier.js`). Rien ne se masque, rien ne se déplace.
- **Panneaux** (290 px, à droite) : Couleur, Calques, Pièces, Propriétés, Historique (`ATELIER_PANNEAUX`). On peut déjà les **afficher ou masquer** (bande d'icônes, menu Fenêtre) et « Rétablir la disposition ». Leur **ordre** est fixe, leur **largeur** aussi, ils ne se replient pas, ne se détachent pas.
- **Enregistrement** : déjà en place (`store`, clé `atelier` : mode, panneaux affichés, bandeau, règles, largeur de la seconde vue), avec retour aux valeurs par défaut si la disposition enregistrée est abîmée. Toute option ci-dessous s'appuie dessus.

## 2. Ce que font Affinity et Photoshop

- **Photoshop** : colonne d'outils réglable (« Modifier la barre d'outils… » : glisser un outil dans un autre groupe ou dans « Outils supplémentaires » pour le masquer) ; panneaux ancrés en colonnes, regroupés en onglets, repliables en icônes, détachables en fenêtres flottantes ; « Espaces de travail » enregistrés par nom, et « Réinitialiser l'espace de travail ».
- **Affinity** (Designer, Photo) : « Personnaliser les outils » (glisser des outils dans la colonne ou les en retirer, nombre de colonnes) ; panneaux ancrés ou flottants, regroupables en onglets ; mode « Séparé » / « Ancré » pour toute la fenêtre ; « Réinitialiser le studio ».
- Point commun : **un réglage visuel par glisser, toujours doublé d'un retour à l'origine en un clic.**

## 3. Trois options graduées

### Option A — « Personnaliser l'atelier… » (une fenêtre, sans glisser)

Menu Fenêtre → « Personnaliser l'atelier… » ouvre un `<dialog>` avec deux listes : outils (case « afficher » + boutons « Monter » / « Descendre ») et panneaux (même chose). Bouton « Rétablir la disposition d'origine ». Les panneaux affichés gagnent un bouton « replier / déplier » dans leur titre.

- **Charles gagne** : masquer les outils dont il ne se sert pas, mettre en haut ceux qu'il utilise, ordonner les panneaux (Pièces en tête ou en bas). Pas de déplacement « à la main ».
- **Effort** : petit, **1 lot** (une fenêtre, deux listes lues depuis les tables existantes, deux champs de plus dans `store`).
- **Risques** : clavier **sans risque** (boutons et cases standard, WCAG 2.2 AA atteint naturellement, y compris 2.5.7 « pas seulement au glisser ») ; enregistrement simple ; retour à l'origine trivial ; 1280 px inchangé (la disposition ne change pas de taille). Point à régler : un outil masqué garde-t-il sa touche (V, P…) ? Proposition : oui, et l'aide F1 le dit.

### Option B — Glisser-déposer dans la colonne et entre panneaux ancrés (+ A)

L'option A, plus : glisser un outil pour le déplacer dans la colonne ; glisser l'en-tête d'un panneau pour le changer de place ; panneaux repliables ; largeur de la colonne de panneaux réglable (poignée, comme le séparateur des vues) ; regrouper deux panneaux en onglets.

- **Charles gagne** : le geste « Affinity » direct, sans passer par une fenêtre.
- **Effort** : moyen, **3 lots** (A ; glisser des outils ; panneaux : ordre, repli, largeur, onglets).
- **Risques** : WCAG 2.5.7 impose une **alternative sans glisser** à chaque glisser (c'est l'option A, d'où son inclusion) ; annonce au lecteur d'écran à chaque déplacement (`role="status"` existe déjà) ; onglets de panneaux = motif `tablist` à faire proprement. Enregistrement : ordre + largeur + onglets, avec contrôle de cohérence (panneau inconnu, largeur hors limites → valeurs d'origine). À **1280 px**, une colonne de panneaux élargie mange la toile : borner la largeur (par exemple 240 à 360 px) et garder la toile ≥ 700 px.

### Option C — Panneaux flottants détachables façon Photoshop (+ B)

L'option B, plus : détacher un panneau en fenêtre flottante au-dessus de la toile, la déplacer, la redimensionner, la réancrer ; espaces de travail enregistrés par nom (« Peinture », « Mise en page »…).

- **Charles gagne** : la liberté complète de Photoshop, plusieurs dispositions selon la tâche.
- **Effort** : gros, **5 à 6 lots** (B, fenêtres flottantes, réancrage, gestion de l'empilement et du focus, espaces nommés, captures de référence à refaire).
- **Risques** : le plus élevé. Clavier : déplacer et redimensionner une fenêtre au clavier, ordre du focus (F6) entre toile, panneaux ancrés et flottants, Échap. Une fenêtre flottante **cache la toile** et la sélection (le bandeau contextuel § 18.6 doit déjà éviter la sélection : un conflit de plus). Panneau perdu hors écran après un changement de résolution : prévoir un recadrage au démarrage. 1280 px : place très réduite pour des fenêtres flottantes. Détacher **hors de la fenêtre de l'appli** (vraies fenêtres Tauri) ajouterait encore un lot de pont Rust : à exclure au départ.

## 4. Recommandation

**Option A d'abord, puis décider de B sur pièces.**

1. A répond au cœur de la remarque de Charles (« on peut pas les modifier, on peut pas les déplacer ») avec le plus petit changement de l'écran figé : une entrée de menu et une fenêtre. La disposition par défaut et les captures de référence ne bougent pas.
2. A est **obligatoire de toute façon** pour B et C (alternative clavier au glisser, WCAG 2.5.7) : ce n'est pas du travail perdu.
3. C coûte cher pour un gain douteux sur un écran de 1280 px, et l'Atelier a aujourd'hui d'autres priorités (roue chromatique, outils encore non reliés, brouillon à la fermeture).
4. Après quelques séances de Charles avec A, une question simple tranche B : « T'arrive-t-il de vouloir déplacer un outil sans ouvrir la fenêtre ? ». Si oui, B ; C seulement si un besoin réel de panneau flottant apparaît.

Ce que A ne fait pas, à dire franchement : pas de glisser, pas de panneau flottant, pas de largeur réglable. Si Charles attendait précisément le geste d'Affinity, A le décevra : c'est à lui de le dire avant tout lot.

## 5. À décider par Charles

- Rouvrir l'interface figée pour ce point : oui / non, et quelle option (A, B, C).
- Un outil masqué garde-t-il son raccourci clavier ?
- La disposition personnalisée est-elle commune aux quatre modes, ou une par mode ?
- Mise à jour de REFERENTIEL-UI § 18 (ordre « par défaut » au lieu de « figé ») et des captures de référence si l'option est retenue.
