# F05 — Projection à plat et pochoir

**PROPOSITION.** Ordre conseillé : 7. Idées tirées de Painter : modes de projection d'un remplissage (selon le patron UV,
à plat depuis un côté, triplanaire…) et pochoir (une image en niveaux de gris qui masque le pinceau, qu'on déplace et
tourne à la volée).

## Pour le créateur

Poser une bande, un motif ou une image « vue de côté » qui traverse les morceaux du patron sans cassure ; peindre à
travers un pochoir (damier, rayures, lettres) comme avec une bombe de peinture.

## Parcours

**Projection à plat**
1. Mode 3D, outil Décalcomanie (K) ou Remplissage (G) avec un motif.
2. Réglage **Projection** : « Collée à la surface » (par défaut pour la décalcomanie, F01) ou « À plat depuis : côté
   gauche, côté droit, avant, arrière, dessus ».
3. Le motif est projeté droit, comme par un projecteur, sur tout ce qui est visible de ce côté.

**Pochoir**
1. Mode 3D ou Peinture, outil Pinceau (B).
2. Réglage **Pochoir** : choisir une image (PNG en niveaux de gris).
3. Maintenir S + glisser pour déplacer, tourner, grandir le pochoir ; peindre : la peinture ne passe que dans le blanc.

## Place dans l'interface figée

Outils Décalcomanie (K), Remplissage (G), Pinceau (B), déjà là. **Changement de disposition nécessaire — PROPOSITION à
Charles, non faite** :
- ajouter le réglage « Projection » (liste) aux options `decal` et `remplissage` de `ATELIER_OPTIONS` ;
- ajouter le réglage « Pochoir » (choix d'image, et case « Pochoir actif ») aux options `peinture` ;
- pour remplir avec un motif : ajouter un choix « Couleur / Motif » (et le choix de l'image du motif) aux options
  `remplissage`, qui n'en ont pas aujourd'hui.
Sans ces réglages, la fonction n’a pas de place. Variante sans changement : projection à plat seulement pour la
décalcomanie, toujours « depuis la caméra » (le créateur tourne la vue pour choisir le côté) ; pas de pochoir.

## Moteur

- **Existe** (TextureCraft) : modes de projection `crates/ui-egui/src/projection_kind.rs`, `crates/core/src/projector.rs`,
  `crates/core/src/saved_projection.rs` ; pochoir `crates/render/src/gpu_stencil.rs`, `crates/render/src/gpu_stencil/placement.rs`,
  `crates/compose/src/stencil_samples.rs`. Rendu en wgpu : inconnue E1.
- **À écrire** : le choix du côté (axes des modèles SCS : l'avant regarde vers +z) ; le pochoir dans le pinceau de la vue
  3D et de la toile ; raccourci S (lettre seule interdite dans un champ de saisie, § 18.8).
- **Jeu** : résultat cuit dans la texture de couleur ; rien de nouveau dans le mod.

## Critères d'acceptation

1. Une bande horizontale projetée « depuis le côté gauche » sur une Scania R reste droite et continue sur la porte, le
   panneau arrière de cabine et le déflecteur, dans la vue 3D.
2. Le pochoir ne laisse passer aucune peinture dans ses zones noires (test sur une image à deux couleurs).
3. S + glisser déplace le pochoir sans peindre ; un réglage numérique permet la même chose au clavier.
4. Ctrl + Z annule une projection ou un coup de pinceau au pochoir ; la zone d'état dit le côté choisi.
5. Le message « réglage pas encore relié » disparaît pour ces réglages une fois reliés.

## Estimation et inconnues

1 à 2 lots, après F01 et après la décision de disposition. Inconnues : E1 ; la décision de Charles sur ces réglages.
