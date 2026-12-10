# F03 — Sortie ETS2 prête pour le jeu

**PROPOSITION.** Ordre conseillé : 2. Idée tirée des « modèles de sortie » de Painter et Sampler (un préréglage par
logiciel cible, qui décide des canaux, des noms et du format). Ici, un seul préréglage : celui du jeu. ETS2 d'abord ;
ATS plus tard (décision VALIDÉE : « On va rester sur ETS pour le moment »).

## Pour le créateur

Une seule sortie, toujours juste pour le jeu : la couleur seule, à la taille exacte du template de chaque pièce, en sRGB,
avec le débord aux coutures, sans qu'il ait à connaître les canaux, les formats ou les tailles.

## Parcours

1. « Créer le mod .scs » (bandeau de contrôle, ou Ctrl + E).
2. La fenêtre montre le nom de la livrée (déjà là) et un résumé : pièces incluses (cabine, accessoires à texture propre),
   taille de chaque texture, « couleur seule (aérographe) », « bords prolongés ».
3. « Créer le mod .scs… » → choix du dossier → le mod est écrit (comme aujourd'hui).
4. « Exporter le template (PNG)… » et « Exporter tout le véhicule (PNG)… » suivent les mêmes règles (taille, sRGB,
   débord).

## Place dans l'interface figée

Fenêtre « Créer le mod .scs » (`#livreeModTitre`, `#livreeModNom`, `#livreeModResume`, `#livreeCreerMod`) et panneau
Pièces (`#livreeExporter`, `#livreeExporterTout`), déjà là. Le contenu du résumé change, pas la disposition. **Pas de
changement de disposition.** Pas de liste de préréglages visible (un seul, celui du jeu).

## Moteur

- **Existe** : notre sortie L0 (`diamond/fonctionnalites/livree/src/scs.rs` : `decoder_png` vérifie la taille attendue,
  `dds` écrit la DDS BC3 avec mipmaps, `creer_mod` écrit `.tobj`, `.sii`, archive). Système de préréglages de TextureCraft
  (`crates/formats/src/presets.rs`, `crates/ui-egui/src/export_templates.rs`) : **pas repris** (fait pour des canaux PBR ;
  un seul préréglage fixe suffit).
- **À écrire** : une fonction « préparer la texture d'une pièce » (taille exacte de la pièce, sRGB, débord F02, contrôle
  de la transparence selon I1) appelée par les trois sorties ; les lignes du résumé.
- **Jeu** : une texture par pièce (`paint_job_mask` de chaque `accessory_paint_job_data` et `simple_paint_job_data`) ;
  aérographe ; pas de métal, de rugosité ni de relief par texture (matériau `eut2.truckpaint`). La transparence en
  aérographe servirait de dosage avec la couleur de base (documentation SCS) : tant que I1 n'est pas essayée, la sortie
  rend la texture **opaque**, sauf choix contraire de Charles.

## Critères d'acceptation

1. Pour chaque pièce du mod, la DDS a exactement la taille annoncée par le template (`size_LxH`), contrôlée par un test.
2. Le PNG exporté et la DDS d'une même pièce ont les mêmes pixels (aux pertes BC3 près : écart moyen mesuré et borné).
3. Le résumé de la fenêtre liste chaque pièce avec sa taille ; « Créer le mod .scs… » reste désactivé tant qu'une pièce
   n'a pas la bonne taille, avec la raison **et quoi faire** (« Jupe gauche : 1024 × 512 attendu, ton image fait
   800 × 400. Réexporte-la à la bonne taille ou retire-la. »).
4. Profil de couleur : une couleur saisie `#C8102E` ressort `#C8102E` dans le PNG (test) ; en jeu, voir I5.
5. Test existant de L0 toujours vert ; `cargo test --workspace` et `npm test` verts.

## Estimation et inconnues

1 lot, après F02. Inconnues : I1 (transparence), I5 (couleur exacte en jeu, capture d'un aplat connu).
