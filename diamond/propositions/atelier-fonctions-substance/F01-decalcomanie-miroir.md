# F01 — Décalcomanie avec copie en miroir

**PROPOSITION.** Ordre conseillé : 3. Idée tirée de Painter (image projetée sur la surface, symétrie miroir) et du filtre
« Decal » de Sampler. Fonctionnement repris : un cadre qu'on place sur la carrosserie, l'image projetée dans ce cadre, une
copie liée de l'autre côté du plan de symétrie.

## Pour le créateur

Poser un logo, une image ou un texte directement sur le camion en 3D, le déplacer, le tourner, le grandir, et le
retrouver automatiquement au même endroit sur l'autre flanc, sans se soucier du découpage du patron.

## Parcours

1. Mode 3D (touche 3). Outil **Décalcomanie (K)**.
2. Bandeau contextuel : « Poser en décalcomanie » → choix d'une image (PNG, JPEG, WebP ; SVG avec F10) ; ou, outil Texte
   (T) en mode 3D, un texte devient une décalcomanie.
3. Clic sur la carrosserie : l'image apparaît dans un cadre, à plat face à la caméra.
4. Glisser le cadre pour le déplacer sur la surface ; poignées pour la taille et la rotation ; options : Taille, Rotation.
5. Option **Symétrie X** (ou « Symétrie G/D » du bandeau) : la copie apparaît sur l'autre flanc, retournée pour se lire
   dans le bon sens ; elle suit chaque changement de l'original.
6. La seconde vue (patron à plat) montre où la décalcomanie tombe sur le template. Calque « Décalcomanie » dans le panneau
   Calques, modifiable plus tard.
7. Reprendre une décalcomanie : outil Sélection (V) et clic sur elle (ou clic sur son calque) ; Suppr la retire ; Ctrl + Z
   annule la dernière action.
8. Si la pièce a des flancs qui partagent les mêmes pixels (I8), un message prévient avant la pose de la copie : « Sur ce
   camion, les deux flancs partagent la même peinture : la copie en miroir n'est pas possible. »

## Place dans l'interface figée

Outil `decalcomanie` (K, groupe Peinture, mode `3d`, famille `decal`) ; options `decal` : Taille, Rotation, Symétrie X ;
bandeau 3D : « Poser en décalcomanie », « Symétrie G/D » ; panneau Calques. Tout existe déjà (affiché, `nr`).
**Pas de changement de disposition.** Relier = donner `relie` à l'outil et aux réglages.

## Moteur

- **Existe** (TextureCraft, logique à reprendre) : `crates/engine/src/decal_cmds.rs` (poser, déplacer, retourner),
  `crates/core/src/saved_decal.rs` (ce qu'on enregistre d'une décalcomanie), `crates/core/src/layer/decal_symmetry.rs`
  (copie en miroir sur X, Y ou Z, position du plan), `crates/core/src/layer/decal_flip.rs` (image retournée en U ou V),
  `crates/core/src/projector.rs` (projection dans le cadre). Le rendu dans la texture est en wgpu
  (`crates/render/src/gpu_composite_projection.rs`, WGSL) : voir l'inconnue E1.
- **Existe** (Diamond) : vue 3D WebGL2 `app/fonctionnalites/livree/vue3d.js` (modèle `.tch3d` avec positions, normales,
  UV, drapeau « peint ») ; import d'image de l'Atelier.
- **À écrire** : choix du point touché (lancer de rayon sur le modèle) ; rendu de la décalcomanie dans la texture de la
  pièce (voie a ou b de E1) ; calque gardé dans le projet (E2) ; plan de symétrie au milieu du véhicule (axe X des modèles
  SCS, l'avant regarde vers +z).
- **Jeu** : la décalcomanie est « cuite » dans la texture de couleur de la pièce (aérographe) ; rien d'autre n'est
  écrit dans le mod.

## Critères d'acceptation

1. Sur la cabine Volvo FH6 d'ETS2 1.62, un logo posé sur la porte gauche apparaît sur la porte droite, lisible dans le
   bon sens, à moins de 1 % de la largeur du camion de la position symétrique (mesure dans la texture).
2. Déplacer, tourner, grandir l'original met à jour la copie à l'image suivante, sans saccade visible (mesure : moins de
   50 ms par mise à jour sur la machine de mesure du test de la toile).
3. Le logo sur une porte qui traverse deux morceaux du patron n'a pas de cassure visible dans la vue 3D.
4. Clavier, **seulement quand le cadre de la décalcomanie a le focus** (sinon + et − gardent le zoom de la vue 3D,
   § 18.8) : flèches = déplacer de 1 % (Maj : 10 %), + et − = taille, [ et ] = rotation ; Échap rend le focus à la vue ; nom accessible du cadre ;
   message dans la zone d'état à chaque pose (WCAG).
5. « Symétrie X » (options) et « Symétrie G/D » (bandeau) sont un seul réglage : changer l'un change l'autre (test).
6. Ctrl + Z annule la pose, le déplacement et la suppression ; Suppr retire la décalcomanie sélectionnée.
7. Le PNG exporté contient le logo aux deux endroits ; en jeu (Charles), le logo est net et à la même place des deux côtés.

## Estimation et inconnues

2 à 3 lots (pose et rendu ; symétrie ; texte en décalcomanie), après l'essai E1. Inconnues : **I8** (UV partagés ou
retournés : sur certaines cabines, les deux flancs partagent les mêmes pixels ; la copie se superposerait à l'original) ;
**E1** ; **E2** (garder le calque).
