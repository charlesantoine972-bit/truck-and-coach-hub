# Relais de l'Atelier livrée vers Opal

Écrit le 12 décembre 2026 par la session « reprise », à la demande de Charles (relayée par la session de pilotage) : l'Atelier en web reste dans la Diamond et reste utilisable (corrections et bugs seulement, pas de nouveau gros lot) ; Opal commence par l'Atelier, en Rust (egui + craft-libs), dans sa propre fenêtre.

Ce fichier ne remplace pas `diamond/TABLEAU-DE-BORD.md` (entrée « Charles rouvre l'interface de l'Atelier ») ni `REFERENTIEL-UI.md` § 18 : il dit où regarder, ce qui est décidé, et les pièges déjà payés. Les lots A, A bis et B sont publiés (1.2.2 et 1.2.3). Les lots C (`a14a91b`), C bis (`02429e5`) et le correctif du mod sont seulement sur la branche `claude/reprise-1eca51` : **ni dans `main`, ni publiés**.

## 1. Ce que Charles a validé

| Décision | Ses mots | Où |
|---|---|---|
| Présentation de VectorCraft, adaptée seulement où c'est nécessaire ; langage propre à l'Atelier, plus doux et plus dense | « Oui, relance » (consigne de la maquette) ; « Oui, avec les correctifs » (lots A et B) | `atelier-facon-vectorcraft.md` § 1 ; lot A `6db5709`, A bis `28d8b2f` |
| Les outils, leurs icônes et leur ordre | « pour les outils, c'est parfait » (11 décembre) ; levé le 12 pour la PLACE de la barre seulement | `REFERENTIEL-UI.md` § 18.4 |
| Couleur : roue, curseurs, fond / contour | « Oui, lot B » | `56a804a` |
| Menus triés, couleur gardée hors du mode Dessin | « On garde ce que UX Researcher a dit » | `opal-relais/tri-ux-researcher.md` : 158 entrées maintenant, 108 plus tard, 176 retirées ; le menu Fenêtre du lot A est gardé tel quel (le tri a été écrit avant) |
| Pas de contour au départ, comme Photoshop | « oui... » (12 décembre) | `a14a91b` |
| Couleur en palette ou en roue, Nuancier en palettes, Sélecteur de couleurs, Calques façon VectorCraft | « Oui, code-la » (12 décembre, maquette montrée dans la session) | `02429e5` |
| Fond et Contour sous les outils | « sous la barre d'outils […] tu as la couleur directement avec soit contour, soit pas contour » | `02429e5` |
| Palettes fournies, puis les siennes | « t'as des palettes par défaut […] et t'as des palettes de couleurs qui viennent au fur et à mesure, soit de toi » | `nuancier.js`, `COULEUR_FOURNIES` dans `roue.js` |
| Pas de CMJN | « HEX, CMJN, tout ça, c'est pas pour nous » ; le code # est resté, expliqué avant son « Oui, code-la » | `roue.js` |

Les fichiers du tri portent encore « PROPOSITION » en tête : celui de `ux-researcher` est devenu VALIDÉ ensuite. `opal-relais/tri-contradicteur.md` contient les objections de `designer-parcours`, montrées à Charles, qui a gardé la liste de `ux-researcher`.

**Maquette v2** (canevas privé de Charles) : <https://claude.ai/artifact/Q39zxiceHedj4CBeL54jLH>. Consigne et plan : `atelier-facon-vectorcraft.md`. Bandeau contextuel (PROPOSITION) : <https://claude.ai/artifact/FqCVT5GWhAoVDWU8L5G3yK>.

## 2. Pas encore fait

**DEMANDÉ :**

1. **Zones protégées du véhicule** (poignées) : la forme reste entière, l'Atelier la cache, en s'appuyant sur le modèle 3D. La méthode est une piste à étudier, pas vérifiée : repérer la zone d'après le relief, la reporter sur le template par les UV ; mesurer d'abord sur le FH16. Question ouverte : « couleur peinture » = base de la livrée, ou peinture du jeu ?
2. **Barre d'outils et bande d'icônes détachables**, comme Adobe : `craft-behavior::dock`. Ancrées au départ, Fond / Contour suivent la barre, « Rétablir la disposition » remet tout.
3. **Projets** (Nouveau, Ouvrir, Enregistrer) : aucun format de fichier défini. À savoir : les livrées importées ne vivent qu'en mémoire.
4. **Lot D** menus complets (tri ci-dessus) et barre contextuelle selon la sélection ; **E** dialogues avec aperçu, Décalage de tracé d'abord (liserés) ; **F** dispositions enregistrées.
5. **Bulles d'aide** qui expliquent chaque zone ; **mode Matières** relié à MaterialCraft. DDS dans les trois applis : interprétation à confirmer par Charles. Voir le tableau de bord.
6. « Modes réunis » : la session de pilotage le cite ; aucune trace écrite trouvée ici. Lui demander les mots de Charles. Le plus proche, validé : « une seule base d'interface » pour Dessin, Peinture, 3D et Matières, où seuls les outils changent.

**PROPOSITIONS et idées, jamais tranchées :** palettes à télécharger depuis un site (idée de Charles, 12 décembre : « Si un jour l'application elle est téléchargeable via un site et tout ça, je pourrais faire ça ») ; Premier plan / Arrière-plan en tête du lot D (`ux-researcher` ; Ctrl + [ et Ctrl + ] ne marchent pas tels quels en AZERTY) ; PhotoCraft en premier pour la peinture en pixels (d'après les mesures) ; phrase d'« Enregistrer le projet » (le dessin est déjà gardé tout seul, pièce par pièce) ; icône d'un panneau ouvert mais hors de vue ; vraie vignette par calque ; état « verrouillé par son groupe » ; « Cacher ici » ; Annuler après la suppression d'une palette.

## 3. Règles de comportement trouvées à l'usage

- **La ligne surlignée est toujours celle que visent les actions.** Jamais une ligne cachée par la recherche, jamais le calque actif par défaut : « Supprimer » effacerait un calque entier par surprise.
- **Choisir un calque vide la sélection de la toile.** Un objet masqué ou verrouillé sort de la sélection et ne se choisit plus, même depuis la liste.
- **Les carrés de couleur suivent la sélection**, sinon les prochains objets. Couleurs différentes : « ? » et « selon les objets ». Un groupe d'une seule couleur montre cette couleur. Barré = « aucun », rien d'autre.
- **Après Ctrl + Z, les prochains objets reprennent les couleurs de la sélection** ; sinon, « Aucun » annulé donne des formes invisibles.
- **Étapes d'historique avec leur objet** : « Enlever le fond », « Ordre de « … » ». Annoncer « Annulé : … » avec l'étape annulée, pas celle où l'on arrive.
- **Suppression sans retour** : question, puis second geste distinct (0,6 à 12 s) ; une touche gardée enfoncée ou un double-clic ne confirme jamais.
- **Pendant un geste ou la saisie d'un nom, la liste ne se refait pas** : un clic ou un nom se perdrait.
- **Sans sélection : « — »**, pas « 0 px » ni « 100 % ».
- **Ctrl + G** groupe dans l'Atelier ; ailleurs, c'est « Changer de jeu » par défaut.
- **Clavier partout** : chaque glisser a son équivalent (Alt + ↑ ↓, qui passe aussi au calque voisin). Cibles de 24 px, contraste 4,5:1 et 3:1.
- Charles veut **peu de texte à l'écran** : confirmations pour les lecteurs d'écran seulement, erreurs visibles.

## 4. Pièges du moteur (VectorCraft `f12c652`)

- **Zone à redessiner** : comparer l'adresse des nœuds ne suffit pas. Le rang, le parent et l'état du calque doivent compter, sinon « mettre derrière » ne change rien à l'écran.
- **`select.set` accepte un objet verrouillé ou masqué** : filtrer soi-même.
- **Relâcher la souris** : le moteur ne regarde pas la position du relâchement ; envoyer d'abord le dernier mouvement, sinon la forme est plus petite que le geste, ou vide.
- **`revision` avance aussi pour une sélection ou un mouvement** : ne pas s'en servir pour savoir si le dessin a changé.
- **Identifiants repartis de 1 dans chaque document** : remettre à zéro tout état d'interface en changeant de pièce.
- **Calque actif** : il peut disparaître après Ctrl + Z ; retomber sur `default_layer()`.
- **Historique plafonné** : repérer une nouvelle étape par son document, pas par la longueur.
- **Réglages de départ trop petits** pour 4096 px (texte en corps 12, contour de 1 px) : les proportionner au template.
- **Panique du moteur** : rattrapée, mais le document n'est alors plus enregistré. SVG importé : aucun fichier lié ne doit être lu (`file_access::confine`).
- **Étiquette de taille pendant le tracé** en anglais et en « pt » : régler `unitsGeneral: "pixels"` (bug connu, pas corrigé).
- **Un document par pièce**, 1 unité = 1 pixel du template. Brouillons : `<données>/Atelier livrée/brouillons`, format `.vectorcraft`. Opal peut les relire : `nom_de_brouillon` donne le nom du fichier d'après `<jeu>/<fichier du template>`.
- **Mod** : un dessin d'une autre taille que son template ferait refuser tout le mod (il est écarté, et dit) ; une image de 4096 × 4096 pèse 64 Mo, n'en garder qu'une à la fois.

Réutilisable tel quel par Opal, sans Tauri : `diamond/fonctionnalites/atelier-dessin` (moteur, 31 tests), `diamond/fonctionnalites/livree` (templates, `.scs`). Deux versions de craft-libs y cohabitent déjà (`dc2aee1` et `91e4160`) : n'en ajouter une troisième qu'en connaissance de cause.

## 5. Jamais vérifié

Dans l'appli installée : lots C et C bis, double-clics et glissers (WebView2), palettes après fermeture. En jeu : le mod corrigé. ATS, vrai lecteur d'écran, contraste élevé de Windows. `designer-parcours` n'a pas été relancé sur le lot C bis : à faire avant de le publier.
