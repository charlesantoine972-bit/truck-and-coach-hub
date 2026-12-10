# F07 — Livrée aux couleurs choisies en jeu

**PROPOSITION.** Ordre conseillé : 9. **Idée propre au jeu, hors comparaison Adobe** : le plus proche chez Adobe est le
masque par couleur d'ID (Painter), qui découpe une texture en zones de couleur. Ici, c'est le joueur qui choisit les
couleurs, au garage du jeu.

## Pour le créateur

Faire une livrée dont chaque chauffeur choisit les couleurs dans le jeu (jusqu'à trois zones, plus la couleur de fond),
comme les livrées des DLC ; une VTC peut ainsi donner un même dessin à tous ses chauffeurs, chacun dans ses couleurs ou
dans celles imposées.

## Parcours

1. Le créateur range son dessin en trois calques de zone : **Zone 1**, **Zone 2**, **Zone 3** (couleur peinte = tout ce qui
   est dans le calque, la couleur à l'écran sert seulement d'aperçu).
2. « Créer le mod .scs » → **Couleurs** : « Peintes (ma livrée telle quelle) » ou « Choisies en jeu (3 zones) ».
3. Pour « Choisies en jeu » : une couleur proposée par zone et par fond, et pour chacune « verrouillée » ou « libre ».
4. Le mod est écrit ; en jeu, au garage, le joueur règle les couleurs libres.

## Place dans l'interface figée

Fenêtre « Créer le mod .scs » et panneau Calques. **Changement de disposition nécessaire — PROPOSITION à Charles, non
faite** :
- un choix « Couleurs : peintes / choisies en jeu » et ses quatre couleurs (avec « verrouillée ») dans la fenêtre du mod ;
- trois calques de zone dans le panneau Calques (ou un réglage « Zone » sur chaque calque).

## Moteur

- **Existe** (Diamond) : L0 écrit déjà `accessory_paint_job_data` (`airbrush: true`, `base_color`) dans
  `diamond/fonctionnalites/livree/src/scs.rs`.
- **Existe** (TextureCraft, idée seulement) : masque par couleur `crates/core/src/color_selection.rs`.
- **À écrire** : l'écriture du masque : canal rouge = zone 1, vert = zone 2, bleu = zone 3 (priorité rouge > vert > bleu
  selon la documentation SCS ; faire déborder chaque zone moins prioritaire sous la plus prioritaire, conseil SCS, pour
  éviter un liseré à la compression) ; les champs `mask_r_color`, `mask_g_color`, `mask_b_color`, `base_color` et leurs
  `*_locked` à la place de `airbrush` ; l'aperçu (recolorer les zones dans la vue 3D avec les couleurs proposées).
- **Jeu** : format vu dans les définitions du DLC Holland Style (`mask_r_color`… `mask_b_locked`, `base_color_locked`),
  texture du DLC en DDS BC1 sRGB ; décrit par la documentation SCS (`colormask`). Pas compatible avec le métallisé
  `flipflake` selon cette documentation.

## Critères d'acceptation

1. Le mod écrit pour une livrée à 3 zones contient une DDS dont chaque canal vaut 255 dans sa zone et 0 ailleurs (débord
   mis à part), et un `.sii` avec les champs `mask_*_color` et `*_locked` choisis (test Rust).
2. L'aperçu 3D d'une zone réglée sur `#C8102E` affiche cette couleur à l'écran (pipette, éclairage neutre) ; l'écart avec
   le jeu est mesuré sur une capture en jeu du même aplat et noté (I5).
3. En jeu (Charles) : au garage, les zones libres se recolorent, les zones verrouillées non ; aucun liseré entre deux
   zones.

## Estimation et inconnues

2 lots, **après un essai en jeu** : **I2** (un mod peut-il utiliser le masque de couleurs ? essai avec un mod écrit à la
main, une cabine, trois zones), I5 (couleurs exactes), et le comportement des accessoires à texture propre dans ce mode.
