# Menus de VectorCraft : arbre complet et état pour l'Atelier livrée

**Statut : PROPOSITION** (annexe de `atelier-facon-vectorcraft.md`), 11 décembre 2026. Rien n'est branché.

Source : `crates/ui-egui/src/menus/tree.rs` et `submenus.rs` de VectorCraft (`f12c652`, MIT OR Apache-2.0), libellés français tirés de leur catalogue `crates/ui-egui/src/i18n/fr.tsv` (même licence), raccourcis tirés des déclarations `cmd!` du moteur (`Cmd` → Ctrl, `Shift` → Maj). Extraction automatique par un script de la session (lecture seule du dépôt cloné, non versionné). Le menu « VectorCraft » (macOS seulement) n'est pas repris.

Colonnes :
- **(a) Moteur** : la commande est déclarée dans une crate sans interface (`engine`, `tools`, `text`, `pathops`…), donc exécutable par le pont de l'Atelier (`session.execute(id, …)`) ;
- **(b) Travail** : brancher tel quel, refaire une fenêtre de réglages en HTML, ou réécrire ce qui vit dans le code egui ;
- **(c) Livrée** : 1 utile pour une livrée ETS2 / ATS, 2 plus tard, 3 inutile ou interdit. **Classement automatique par mots-clés, à relire avec Charles.**

## Bilan par menu

| Menu | Entrées | À brancher tel quel | Moteur + fenêtre à refaire | À réécrire (egui) | Utile (1) | Plus tard (2) | Inutile (3) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Fichier | 30 | 6 | 9 | 15 | 18 | 0 | 12 |
| Édition | 43 | 19 | 5 | 19 | 27 | 1 | 15 |
| Objet | 143 | 91 | 35 | 17 | 54 | 27 | 62 |
| Texte | 39 | 24 | 3 | 12 | 19 | 8 | 12 |
| Sélection | 44 | 40 | 3 | 1 | 32 | 7 | 5 |
| Effet | 5 | 1 | 1 | 3 | 0 | 5 | 0 |
| Affichage | 68 | 24 | 3 | 41 | 13 | 23 | 32 |
| Fenêtre | 60 | 0 | 0 | 60 | 18 | 0 | 42 |
| Aide | 10 | 0 | 0 | 4 | 0 | 0 | 10 |
| **Total** | **442** | **205** | **59** | **172** | **181** | **71** | **190** |

Les entrées de marque (site, Discord, GitHub, « À propos de VectorCraft ») sont comptées en « inutile » et ne figurent dans aucune colonne de travail.

## Arbre complet

### Fichier

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Nouveau… |  | `file.newDialog` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Nouveau d’après un modèle… | Ctrl + Maj + N | `file.newFromTemplate` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Ouvrir… |  | `file.open` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Ouvrir avec › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Ouvrir les fichiers récents | Fichier récent |  | `constante undefined` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Ouvrir les fichiers récents | Effacer les fichiers récents |  | `file.clearRecent` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Afficher dans le dossier |  | `file.reveal` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Fermer | Ctrl + W | `file.close` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Tout fermer | Ctrl + Alt + W | `file.closeAll` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Enregistrer |  | `file.save` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Enregistrer sous… | Ctrl + Maj + S | `file.saveAs` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Enregistrer une copie… | Ctrl + Alt + S | `file.saveCopy` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Enregistrer comme modèle… |  | `file.saveAsTemplate` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Enregistrer au format PDF… |  | `file.export.pdf` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Enregistrer pour Microsoft Office… |  | `document.exportForOffice` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| — | Version précédente | F12 | `file.revert` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Importer… | Ctrl + Maj + P | `file.place` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Exporter | Exporter pour les écrans… |  | `file.exportForScreens` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Exporter | Exporter sous… |  | `file.exportAs` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| Exporter | Exporter au format SVG… |  | `file.export.svg` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| Exporter | Exporter au format PNG… |  | `file.export.png` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| Exporter | Enregistrer pour le web (hérité)… |  | `file.saveForWeb` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Exporter la sélection… |  | `file.exportSelection` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Assembler… |  | `ui.packageDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Scripts › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Format de document… |  | `file.documentSetup` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Mode colorimétrique du document | Couleur CMJN |  | `file.documentColorMode` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Mode colorimétrique du document | Couleur RVB |  | `file.documentColorMode` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Use Profile Defaults › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Informations sur le fichier… | Ctrl + Alt + Maj + I | `file.info` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Imprimer… | Ctrl + P | `file.print` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| — | Cut… |  | `ui.cutDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Quitter |  | `app.quit` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |

### Édition

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Annuler | Ctrl + Z | `edit.undo` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Rétablir | Ctrl + Maj + Z | `edit.redo` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Couper | Ctrl + X | `edit.cut` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Copier | Ctrl + C | `edit.copy` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Coller | Ctrl + V | `edit.paste` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Coller devant | Ctrl + F | `edit.pasteInFront` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Coller derrière | Ctrl + B | `edit.pasteInBack` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Coller sur place | Ctrl + Maj + V | `edit.pasteInPlace` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Coller dans tous les plans de travail | Ctrl + Alt + Maj + V | `edit.pasteOnAllArtboards` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Coller sans mise en forme | Ctrl + Alt + V | `edit.pasteWithoutFormatting` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Effacer | Delete | `edit.clear` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Rechercher et remplacer… |  | `edit.findReplace` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| — | Rechercher le suivant |  | `edit.findNext` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Orthographe | Vérification orthographique automatique |  | `edit.autoSpellCheck` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Orthographe | Vérifier l’orthographe… |  | `constante check_spelling` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Modifier le dictionnaire personnalisé… |  | `constante custom_dictionary` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Modifier les couleurs | Redéfinir les couleurs de l’illustration… |  | `ui.recolorDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs › Redéfinir les couleurs avec un paramètre prédéfini | Travail en 1 couleur… |  | `ui.recolorDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs › Redéfinir les couleurs avec un paramètre prédéfini | Travail en 2 couleurs… |  | `ui.recolorDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs › Redéfinir les couleurs avec un paramètre prédéfini | Travail en 3 couleurs… |  | `ui.recolorDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs › Redéfinir les couleurs avec un paramètre prédéfini | Bibliothèque de couleurs… |  | `ui.recolorDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs | Régler la balance des couleurs… |  | `ui.colorBalanceDialog` | non | interface egui : à réécrire en HTML | 1 |
| Modifier les couleurs | Dégradé de l’avant vers l’arrière |  | `edit.colors.blendFrontToBack` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Dégradé horizontal |  | `edit.colors.blendHorizontally` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Dégradé vertical |  | `edit.colors.blendVertically` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Convertir en CMJN |  | `edit.colors.toCMYK` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Modifier les couleurs | Convertir en niveaux de gris |  | `edit.colors.toGrayscale` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Convertir en couleurs indexées… |  | `ui.indexedColorDialog` | non | interface egui : à réécrire en HTML | 3 |
| Modifier les couleurs | Convertir en RVB |  | `edit.colors.toRGB` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Inverser les couleurs |  | `edit.colors.invert` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier les couleurs | Surimpression du noir… |  | `edit.colors.overprintBlack` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Modifier les couleurs | Saturation… |  | `ui.saturateDialog` | non | interface egui : à réécrire en HTML | 1 |
| — | Modifier l’original |  | `links.editOriginal` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Paramètres prédéfinis d’aplatissement des transparences… |  | `ui.flattenerPresetsDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Paramètres prédéfinis d’impression… |  | `ui.printPresetsDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Paramètres prédéfinis PDF… |  | `ui.pdfPresetsDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Paramètres prédéfinis de vectorisation… |  | `ui.tracingPresetsDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Paramètres prédéfinis de grille de perspective… |  | `ui.perspectivePresetsDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Paramètres de couleur… | Ctrl + Maj + K | `edit.colorSettings` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Attribuer un profil… |  | `edit.assignProfile` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| — | Actualiser le profil du moniteur |  | `view.refreshMonitorProfile` | non | interface egui : à réécrire en HTML | 3 |
| — | Raccourcis clavier… |  | `edit.keyboardShortcuts` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Préférences… |  | `edit.preferences` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |

### Objet

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| Transformation | Répéter la transformation | Ctrl + D | `object.transformAgain` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Transformation | Déplacer… | Ctrl + Maj + M | `object.move` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Transformation | Rotation… |  | `object.rotate` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Transformation | Miroir… |  | `object.reflect` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Transformation | Mise à l’échelle… |  | `object.scale` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Transformation | Cisaillement… |  | `object.shear` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Transformation | Transformation répartie… | Ctrl + Alt + Maj + D | `object.transformEach` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Transformation | Step and Repeat… |  | `object.stepAndRepeat` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Transformation | Réinitialiser le cadre de sélection |  | `object.resetBoundingBox` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Transformation | Faire pivoter le cadre de sélection… |  | `object.rotateBoundingBox` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Disposition | Premier plan | Ctrl + Maj + ] | `object.arrange.bringToFront` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Disposition | En avant | Ctrl + ] | `object.arrange.bringForward` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Disposition | En arrière | Ctrl + [ | `object.arrange.sendBackward` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Disposition | Arrière-plan | Ctrl + Maj + [ | `object.arrange.sendToBack` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Disposition | Envoyer sur le calque actif |  | `object.arrange.sendToCurrentLayer` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement horizontal à gauche |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement horizontal au centre |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement horizontal à droite |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement horizontal et vertical au centre |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement vertical en haut |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement vertical au centre |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Alignement vertical en bas |  | `object.align` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Alignement | Aligner sur la sélection |  | `align.toSelection` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Alignement | Aligner sur l’objet clé |  | `align.toKeyObject` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Alignement | Aligner sur le plan de travail |  | `align.toArtboard` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Répartir | Répartition horizontale à gauche |  | `align.distributeHorizontalLeft` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition horizontale au centre |  | `align.distributeHorizontalCenter` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition horizontale à droite |  | `align.distributeHorizontalRight` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition verticale en haut |  | `align.distributeVerticalTop` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition verticale au centre |  | `align.distributeVerticalCenter` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition verticale en bas |  | `align.distributeVerticalBottom` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition horizontale de l’espacement |  | `align.distributeHorizontalSpace` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Répartir | Répartition verticale de l’espacement |  | `align.distributeVerticalSpace` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| — | Associer | Ctrl + G | `object.group` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Dissocier | Ctrl + Maj + G | `object.ungroup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Verrouiller | Sélection | Ctrl + 2 | `object.lock` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Verrouiller | Toute l’illustration au-dessus |  | `object.lock.above` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Verrouiller | Autres calques |  | `object.lock.otherLayers` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Tout déverrouiller | Ctrl + Alt + 2 | `object.unlockAll` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masquer | Sélection | Ctrl + 3 | `object.hide` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masquer | Toute l’illustration au-dessus |  | `object.hide.above` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masquer | Autres calques |  | `object.hide.otherLayers` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masquer | Illustration non sélectionnée | Ctrl + Alt + Maj + 3 | `object.hide.unselected` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Tout afficher | Ctrl + Alt + 3 | `object.showAll` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Décomposer… |  | `ui.expandDialog` | non | interface egui : à réécrire en HTML | 1 |
| — | Décomposer l’aspect |  | `effect.expandAppearance` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Recadrer l’image |  | `ui.cropImage` | non | interface egui : à réécrire en HTML | 3 |
| — | Pixelliser… |  | `object.rasterize` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Créer un filet de dégradé… |  | `object.mesh.create` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| — | Créer une mosaïque d’objets… |  | `object.createObjectMosaic` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Trame de demi-teintes vectorielle… |  | `object.vectorHalftone` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| — | Créer des traits de coupe |  | `object.createTrimMarks` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Cutting | Add Registration Marks |  | `cut.marks` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Aplatir la transparence… |  | `ui.flattenTransparencyDialog` | non | interface egui : à réécrire en HTML | 2 |
| — | Aligner sur les pixels |  | `object.makePixelPerfect` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Tranche | Créer |  | `object.slice.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Annuler |  | `object.slice.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Créer à partir des repères |  | `object.slice.fromGuides` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Créer à partir de la sélection |  | `object.slice.fromSelection` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Dupliquer la tranche |  | `object.slice.duplicate` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Combiner les tranches |  | `object.slice.combine` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Diviser les tranches… |  | `object.slice.divide` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Tranche | Tout supprimer |  | `object.slice.deleteAll` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tranche | Options de tranche… |  | `object.slice.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Tranche | Écrêter au plan de travail |  | `object.slice.clipToArtboard` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tracé | Joindre | Ctrl + J | `path.join` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Tracé | Alignement… | Ctrl + Alt + J | `path.average` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Tracé | Alignement et jonction… | Ctrl + Alt + Maj + J | `path.averageJoin` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Tracé | Vectoriser le contour |  | `object.path.outlineStroke` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Tracé | Décalage… |  | `object.path.offsetPath` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Tracé | Inverser le sens du tracé |  | `path.reverse` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Tracé | Simplifier… |  | `object.path.simplify` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| Tracé | Lisser… |  | `object.path.smooth` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Tracé | Ajouter des points d’ancrage |  | `object.path.addAnchorPoints` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Tracé | Supprimer les points d’ancrage |  | `path.removeAnchors` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Tracé | Diviser les objets inférieurs |  | `object.path.divideObjectsBelow` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Tracé | Découper en grille… |  | `object.path.splitIntoGrid` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Tracé | Nettoyer… |  | `object.path.cleanUp` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Forme | Convertir en forme |  | `object.shape.convertToShape` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Forme | Décomposer la forme |  | `object.expandShape` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Motif | Créer |  | `object.pattern.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Motif | Modifier le motif | Ctrl + Maj + F8 | `object.pattern.edit` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Motif | Couleur du bord du carreau… |  | `ui.tileEdgeColor` | non | interface egui : à réécrire en HTML | 3 |
| Répétition | Radial |  | `object.repeat.radial` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Répétition | Grille |  | `object.repeat.grid` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Répétition | Symétrie |  | `object.repeat.mirror` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Répétition | Annuler |  | `object.repeat.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Répétition | Options… |  | `object.repeat.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Entrelacer | Créer |  | `object.intertwine.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Entrelacer | Édition |  | `object.intertwine.edit` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Entrelacer | Annuler |  | `object.intertwine.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objets sur tracé | Attacher |  | `object.objectsOnPath.attach` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Objets sur tracé | Décomposer |  | `object.objectsOnPath.expand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Dégradé de formes | Créer | Ctrl + Alt + B | `object.blend.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Dégradé de formes | Annuler | Ctrl + Alt + Maj + B | `object.blend.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Dégradé de formes | Options de dégradé de formes… |  | `object.blend.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Dégradé de formes | Décomposer |  | `object.blend.expand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Dégradé de formes | Remplacer la dorsale |  | `object.blend.replaceSpine` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Dégradé de formes | Inverser la dorsale |  | `object.blend.reverseSpine` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Dégradé de formes | Inverser l’avant et l’arrière |  | `object.blend.reverseFrontToBack` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Distorsion de l’enveloppe | Créer avec une déformation… | Ctrl + Alt + Maj + W | `object.envelope.makeWithWarp` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Distorsion de l’enveloppe | Réinitialiser avec une déformation… |  | `object.envelope.resetWithWarp` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Distorsion de l’enveloppe | Créer avec un filet… | Ctrl + Alt + M | `object.envelope.makeWithMesh` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Distorsion de l’enveloppe | Réinitialiser avec un filet… |  | `object.envelope.resetWithMesh` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Distorsion de l’enveloppe | Créer avec l’objet au premier plan | Ctrl + Alt + C | `object.envelope.makeWithTopObject` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Distorsion de l’enveloppe | Annuler |  | `object.envelope.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Distorsion de l’enveloppe | Options d’enveloppe… |  | `object.envelope.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Distorsion de l’enveloppe | Décomposer |  | `object.envelope.expand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Distorsion de l’enveloppe | Modifier le contenu |  | `object.envelope.editContents` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Perspective | Associer au plan actif |  | `perspective.attach` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Perspective | Annuler avec la perspective |  | `perspective.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Perspective | Déplacer le plan pour l’aligner sur l’objet |  | `perspective.plane.matchObject` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Perspective | Modifier le texte |  | `perspective.editText` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Peinture dynamique | Créer | Ctrl + Alt + X | `livePaint.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Peinture dynamique | Fusionner |  | `livePaint.merge` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Peinture dynamique | Annuler |  | `livePaint.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Peinture dynamique | Options d’espacement… |  | `ui.livePaintGapOptions` | non | interface egui : à réécrire en HTML | 1 |
| Peinture dynamique | Décomposer |  | `livePaint.expand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Vectorisation de l’image | Créer |  | `imageTrace.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Vectorisation de l’image | Créer et décomposer |  | `imageTrace.makeAndExpand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Vectorisation de l’image | Annuler |  | `imageTrace.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Vectorisation de l’image | Décomposer |  | `imageTrace.expand` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Concept to Vector… |  | `constante concept_vector` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Habillage de texte | Créer |  | `object.textWrap.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Habillage de texte | Annuler |  | `object.textWrap.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Habillage de texte | Options d’habillage de texte… |  | `object.textWrap.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Masque d’écrêtage | Créer | Ctrl + 7 | `object.clippingMask.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masque d’écrêtage | Annuler | Ctrl + Alt + 7 | `object.clippingMask.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masque d’écrêtage | Modifier le contenu |  | `object.clippingMask.editContents` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Masque d’écrêtage | Modifier le tracé d’écrêtage |  | `object.clippingMask.editMask` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Tracé transparent | Créer | Ctrl + 8 | `object.compoundPath.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Tracé transparent | Annuler | Ctrl + Alt + Maj + 8 | `object.compoundPath.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Plans de travail | Convertir en plans de travail |  | `artboard.convertToArtboards` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Plans de travail | Réorganiser tous les plans de travail… |  | `artboard.rearrange` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Plans de travail | Ajuster aux limites de l’illustration |  | `artboard.fitToArt` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Plans de travail | Ajuster à l’illustration sélectionnée |  | `artboard.fitToSelection` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Graphe | Texte… |  | `graph.setType` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Graphe | Données… |  | `graph.setData` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Graphe | Conception… |  | `graph.design` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Graphe | Colonne… |  | `graph.column` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Graphe | Marqueur… |  | `graph.marker` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Rassembler pour l’exportation | En une seule ressource |  | `assets.add` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Rassembler pour l’exportation | En plusieurs ressources |  | `assets.add` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Modules externes › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |

### Texte

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Police › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Polices récentes › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Polices récentes | Police récente |  | `constante undefined` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Taille › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Taille | Autre… |  | `type.highlightFontSize` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Gras |  | `type.bold` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Italique |  | `type.italic` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Glyphes |  | `panneau glyphs` | non | panneau à refaire en HTML | 3 |
| — | Insérer un caractère spécial › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Insérer une espace › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Insérer un caractère de saut › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Convertir en texte captif |  | `type.convertToAreaType` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Convertir en texte de point |  | `type.convertToPointType` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Options de texte captif… |  | `text.areaOptions` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| — | Texte curviligne › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Texte curviligne | Centrer en haut |  | `type.pathCenter.top` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Texte curviligne | Centrer en bas |  | `type.pathCenter.bottom` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Texte curviligne | Options de texte curviligne… |  | `type.pathOptions` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Texte dynamique |  | `type.dynamicText` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Paramètres prédéfinis du texte dynamique | Cercle |  | `type.dynamicTextPreset` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Paramètres prédéfinis du texte dynamique | Voûte |  | `type.dynamicTextPreset` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Paramètres prédéfinis du texte dynamique | Arc |  | `type.dynamicTextPreset` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Texte lié | Créer |  | `text.thread.create` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Texte lié | Libérer la sélection |  | `text.thread.releaseSelection` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Texte lié | Supprimer le chaînage |  | `text.thread.remove` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Ajuster le titre |  | `text.fitHeadline` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Rechercher une police… |  | `type.findFont` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Polices composites… |  | `constante composite_fonts` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Paramètres de kinsoku shori… |  | `constante kinsoku_sets` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| Modifier la casse | MAJUSCULES |  | `type.changeCase` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier la casse | minuscules |  | `type.changeCase` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier la casse | Majuscule à chaque mot |  | `type.changeCase` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Modifier la casse | Majuscule en début de phrase |  | `type.changeCase` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Ponctuation typographique… |  | `type.smartPunctuation` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| Puces et numérotation | Appliquer les puces |  | `type.applyBullets` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| Puces et numérotation | Appliquer la numérotation |  | `type.applyNumbers` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| Puces et numérotation | Convertir en texte |  | `type.convertListToText` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 1 |
| — | Vectoriser | Ctrl + Maj + O | `type.createOutlines` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Retaper |  | `type.retype` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Mettre à l’échelle les attributs de texte |  | `type.scaleTextAttributes` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Alignement optique des marges |  | `type.opticalMarginAlignment` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Remplir avec un texte de substitution |  | `type.fillPlaceholder` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Insérer un symbole dans le texte |  | `text.insertInline` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Afficher les caractères masqués |  | `type.hiddenCharacters` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| Orientation du texte | Horizontal |  | `type.orientation.horizontal` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Orientation du texte | Vertical |  | `type.orientation.vertical` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |

### Sélection

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Tout | Ctrl + A | `select.all` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Tout sur le plan de travail actif | Ctrl + Alt + A | `select.allOnArtboard` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Désélectionner | Ctrl + Maj + A | `select.none` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Resélectionner | Ctrl + 6 | `select.reselect` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Inverser la sélection |  | `select.inverse` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Objet suivant au-dessus | Ctrl + Alt + ] | `select.nextAbove` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Objet suivant au-dessous | Ctrl + Alt + [ | `select.nextBelow` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Aspect |  | `select.same.appearance` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Identique | Attribut d’aspect |  | `select.same.appearanceAttribute` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Identique | Mode de fusion |  | `select.same.blendingMode` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Fond et contour |  | `select.same.fillAndStroke` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Couleur de fond |  | `select.same.fillColor` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Opacité |  | `select.same.opacity` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Couleur du contour |  | `select.same.strokeColor` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Épaisseur du contour |  | `select.same.strokeWeight` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Style graphique |  | `select.same.graphicStyle` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Identique | Forme |  | `select.same.shapeType` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Instance de symbole |  | `select.same.symbolInstance` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Identique | Série de blocs liés |  | `select.same.linkBlockSeries` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Famille de polices |  | `select.same.fontFamily` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Famille et style de police |  | `select.same.fontFamilyStyle` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Famille, style et taille de police |  | `select.same.fontFamilyStyleSize` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Taille de police |  | `select.same.fontSize` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Couleur de fond du texte |  | `select.same.textFillColor` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Couleur de contour du texte |  | `select.same.textStrokeColor` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Identique | Couleur de fond et de contour du texte |  | `select.same.textFillAndStrokeColor` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Tout sur les mêmes calques |  | `select.object.allOnSameLayers` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Poignées de direction |  | `select.object.directionHandles` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Contours de forme |  | `select.object.brushStrokes` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Objet | Contours de forme Soies |  | `select.object.bristleBrushStrokes` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Objet | Masques d’écrêtage |  | `select.object.clippingMasks` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Tranches |  | `select.object.slices` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Objet | Points isolés |  | `select.object.strayPoints` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Hairline Slivers… |  | `select.object.hairlineSlivers` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 3 |
| Objet | Tracés ouverts |  | `select.object.openPaths` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Non aligné sur la grille de pixels |  | `select.object.notAlignedToPixelGrid` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Objet | Tous les objets texte |  | `select.object.textObjects` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Objets texte de point |  | `select.object.pointText` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| Objet | Objets texte captif |  | `select.object.areaText` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Commencer la modification globale |  | `select.globalEdit` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Enregistrer la sélection… |  | `select.save` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Mettre à jour la sélection |  | `select.update` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 1 |
| — | Modifier la sélection… |  | `select.editSaved` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Saved Selection |  | `constante undefined` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |

### Effet

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Appliquer le dernier effet |  | `effect.applyLast` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| — | Dernier effet… |  | `effect.last` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 2 |
| — | Paramètres des effets de pixellisation du document… |  | `document.rasterEffectsSettings` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| — | Actualiser les effets différés |  | `effect.refreshDeferred` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | 3D (classique) › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Galerie d’effets… |  | `ui.effectGalleryDialog` | non | interface egui : à réécrire en HTML | 2 |

### Affichage

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Tracés |  | `view.outline` | non | interface egui : à réécrire en HTML | 2 |
| — | Aperçu de la surimpression | Ctrl + Alt + Maj + Y | `view.overprintPreview` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Aperçu en pixels |  | `view.pixelPreview` | non | interface egui : à réécrire en HTML | 3 |
| — | Affichage rogné |  | `view.trimView` | non | interface egui : à réécrire en HTML | 3 |
| — | Mode Présentation |  | `view.presentation` | non | interface egui : à réécrire en HTML | 3 |
| Mode d’affichage | Mode Écran normal |  | `view.screenMode` | non | interface egui : à réécrire en HTML | 3 |
| Mode d’affichage | Mode Plein écran avec barre de menus |  | `view.screenMode` | non | interface egui : à réécrire en HTML | 3 |
| Mode d’affichage | Mode Plein écran |  | `view.screenMode` | non | interface egui : à réécrire en HTML | 3 |
| Format d’épreuve | CMJN de travail |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | RVB Macintosh hérité (gamma 1,8) |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | RVB standard Internet (sRGB) |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | RVB du moniteur |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | Daltonisme – type protanopie |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | Daltonisme – type deutéranopie |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | Daltonisme – type tritanopie |  | `view.proofSetup` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Format d’épreuve | Personnaliser… |  | `ui.proofSetupDialog` | non | interface egui : à réécrire en HTML | 3 |
| — | Couleurs d’épreuve |  | `view.proofColors` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Zoom avant |  | `view.zoomIn` | non | interface egui : à réécrire en HTML | 1 |
| — | Zoom arrière |  | `view.zoomOut` | non | interface egui : à réécrire en HTML | 1 |
| — | Ajuster le plan de travail à la fenêtre |  | `view.fitArtboard` | non | interface egui : à réécrire en HTML | 3 |
| — | Tout ajuster à la fenêtre |  | `view.fitAll` | non | interface egui : à réécrire en HTML | 1 |
| — | Taille réelle |  | `view.actualSize` | non | interface egui : à réécrire en HTML | 1 |
| — | Faire pivoter l’affichage › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Faire pivoter l’affichage selon la sélection |  | `view.rotateToSelection` | non | interface egui : à réécrire en HTML | 1 |
| — | Réinitialiser la rotation de l’affichage |  | `view.rotateReset` | non | interface egui : à réécrire en HTML | 1 |
| — | Masquer les contours |  | `view.edges` | non | interface egui : à réécrire en HTML | 1 |
| — | Masquer les plans de travail |  | `view.artboards` | non | interface egui : à réécrire en HTML | 3 |
| — | Afficher les limites d’impression |  | `view.printTiling` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Masquer les tranches |  | `view.slices.hide` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Verrouiller les tranches |  | `view.slices.lock` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Masquer le modèle |  | `view.template` | non | interface egui : à réécrire en HTML | 1 |
| Règles | Afficher les règles |  | `view.rulers` | non | interface egui : à réécrire en HTML | 2 |
| Règles | Passer aux règles globales | Ctrl + Alt + R | `view.globalRulers` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Règles | Afficher les règles vidéo |  | `view.videoRulers` | non | interface egui : à réécrire en HTML | 3 |
| — | Masquer le cadre de sélection |  | `view.boundingBox` | non | interface egui : à réécrire en HTML | 1 |
| — | Afficher la grille de transparence | Ctrl + Maj + D | `view.transparencyGrid` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Show Missing Links |  | `view.showMissingLinks` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| — | Masquer les liens de texte |  | `view.textThreads` | non | interface egui : à réécrire en HTML | 2 |
| — | Masquer l’annotateur de dégradé |  | `view.gradientAnnotator` | non | interface egui : à réécrire en HTML | 2 |
| — | Masquer le widget d’angle |  | `view.cornerWidget` | non | interface egui : à réécrire en HTML | 1 |
| — | Afficher les espaces de peinture dynamique |  | `view.livePaintGaps` | non | interface egui : à réécrire en HTML | 1 |
| — | Show Curvature Comb |  | `view.curvatureComb` | non | interface egui : à réécrire en HTML | 3 |
| Repères | Masquer les repères |  | `view.guides` | non | interface egui : à réécrire en HTML | 2 |
| Repères | Verrouiller les repères | Ctrl + Alt + ; | `view.guides.lock` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Repères | Créer des repères | Ctrl + 5 | `view.guides.make` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Repères | Annuler les repères | Ctrl + Alt + 5 | `view.guides.release` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| Repères | Effacer les repères |  | `view.guides.clear` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 2 |
| — | Repères commentés |  | `view.smartGuides` | non | interface egui : à réécrire en HTML | 2 |
| Grille de perspective | Afficher la grille | Ctrl + Maj + I | `perspective.grid.show` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Grille de perspective | Afficher les règles |  | `perspective.grid.rulers` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Grille de perspective | Magnétisme de la grille |  | `perspective.grid.snap` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Grille de perspective | Verrouiller la grille |  | `perspective.grid.lock` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Grille de perspective | Verrouiller le point d’observation |  | `perspective.grid.lockStation` | oui (`engine`) | brancher tel quel (liste blanche du pont) | 3 |
| Grille de perspective | Définir la grille… |  | `ui.perspectiveGridDialog` | non | interface egui : à réécrire en HTML | 3 |
| Grille de perspective | Perspective à un point › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Grille de perspective | Perspective à deux points › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Grille de perspective | Perspective à trois points › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| Grille de perspective | Enregistrer la grille comme paramètre prédéfini… |  | `ui.savePerspectivePreset` | non | interface egui : à réécrire en HTML | 3 |
| — | Afficher la grille |  | `view.grid` | non | interface egui : à réécrire en HTML | 2 |
| — | Magnétisme de la grille |  | `view.snapToGrid` | non | interface egui : à réécrire en HTML | 2 |
| — | Magnétisme du pixel |  | `view.snapToPixel` | non | interface egui : à réécrire en HTML | 2 |
| — | Magnétisme du point |  | `view.snapToPoint` | non | interface egui : à réécrire en HTML | 2 |
| — | Magnétisme du glyphe |  | `view.snapToGlyph` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Repères commentés |  | `view.smartGuides` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Magnétisme du point |  | `view.snapToPoint` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Magnétisme de la grille |  | `view.snapToGrid` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Magnétisme du pixel |  | `view.snapToPixel` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Magnétisme du glyphe |  | `view.snapToGlyph` | non | interface egui : à réécrire en HTML | 2 |
| Magnétisme | Options de magnétisme du pixel… |  | `view.snapToPixel.options` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 2 |
| — | Nouvelle vue… |  | `view.saved.new` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Modifier les vues… |  | `view.saved.edit` | oui (`engine`) | moteur prêt ; fenêtre de réglages à refaire en HTML | 1 |
| — | Saved View |  | `constante undefined` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |

### Fenêtre

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Nouvelle fenêtre |  | `window.newWindow` | non | interface egui : à réécrire en HTML | 3 |
| Disposition | Cascade |  | `window.arrange.cascade` | non | interface egui : à réécrire en HTML | 3 |
| Disposition | Flottant dans une fenêtre |  | `window.arrange.floatInWindow` | non | interface egui : à réécrire en HTML | 3 |
| Disposition | Tout flottant dans des fenêtres |  | `window.arrange.floatAllInWindows` | non | interface egui : à réécrire en HTML | 3 |
| Disposition | Regrouper toutes les fenêtres |  | `window.arrange.consolidateAllWindows` | non | interface egui : à réécrire en HTML | 3 |
| — | Espace de travail › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Contrôle |  | `window.control` | non | interface egui : à réécrire en HTML | 1 |
| — | Barre d’aide |  | `window.helpBar` | non | interface egui : à réécrire en HTML | 1 |
| — | Barre des tâches contextuelle |  | `window.taskBar` | non | interface egui : à réécrire en HTML | 1 |
| — | Barre d’outils Plume rapide |  | `window.quickPenToolbar` | non | interface egui : à réécrire en HTML | 1 |
| — | Outils |  | `window.toolbar` | non | interface egui : à réécrire en HTML | 1 |
| — | Barres d’outils › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | 3D et matières |  | `panneau const:three_d` | non | panneau à refaire en HTML | 3 |
| — | Scripts |  | `panneau actions` | non | panneau à refaire en HTML | 3 |
| — | Alignement |  | `panneau align` | non | panneau à refaire en HTML | 1 |
| — | Aspect |  | `panneau appearance` | non | panneau à refaire en HTML | 3 |
| — | Plans de travail |  | `panneau artboards` | non | panneau à refaire en HTML | 3 |
| — | Exportation de ressources |  | `panneau const:asset_export` | non | panneau à refaire en HTML | 3 |
| — | Options d’objet |  | `panneau attributes` | non | panneau à refaire en HTML | 3 |
| — | Dégradé de formes |  | `panneau const:blend` | non | panneau à refaire en HTML | 3 |
| — | Formes |  | `panneau brushes` | non | panneau à refaire en HTML | 3 |
| — | Couleur |  | `panneau color` | non | panneau à refaire en HTML | 1 |
| — | Guide des couleurs |  | `panneau colorGuide` | non | panneau à refaire en HTML | 1 |
| — | Thèmes de couleurs |  | `panneau colorThemes` | non | panneau à refaire en HTML | 1 |
| — | Roue chromatique |  | `panneau const:color_wheel` | non | panneau à refaire en HTML | 1 |
| — | Concept to Vector |  | `panneau const:concept_vector` | non | panneau à refaire en HTML | 3 |
| — | Propriétés CSS |  | `panneau const:css_properties` | non | panneau à refaire en HTML | 1 |
| — | Informations sur le document |  | `panneau docInfo` | non | panneau à refaire en HTML | 3 |
| — | Aperçu de l’aplatissement |  | `panneau const:flattener_preview` | non | panneau à refaire en HTML | 3 |
| — | Dégradé |  | `panneau gradient` | non | panneau à refaire en HTML | 1 |
| — | Styles graphiques |  | `panneau graphicStyles` | non | panneau à refaire en HTML | 3 |
| — | Historique |  | `panneau history` | non | panneau à refaire en HTML | 1 |
| — | Vectorisation de l’image |  | `panneau imageTrace` | non | panneau à refaire en HTML | 3 |
| — | Informations |  | `panneau info` | non | panneau à refaire en HTML | 3 |
| — | Calques |  | `panneau layers` | non | panneau à refaire en HTML | 1 |
| — | Apprendre |  | `window.learn` | non | interface egui : à réécrire en HTML | 3 |
| — | Bibliothèques |  | `panneau libraries` | non | panneau à refaire en HTML | 3 |
| — | Liens |  | `panneau const:links` | non | panneau à refaire en HTML | 3 |
| — | Baguette magique |  | `panneau magicWand` | non | panneau à refaire en HTML | 3 |
| — | Navigation |  | `panneau navigator` | non | panneau à refaire en HTML | 3 |
| — | Pathfinder |  | `panneau pathfinder` | non | panneau à refaire en HTML | 3 |
| — | Options de motif |  | `panneau patternOptions` | non | panneau à refaire en HTML | 3 |
| — | Propriétés |  | `panneau properties` | non | panneau à refaire en HTML | 1 |
| — | Production Preflight |  | `panneau const:preflight` | non | panneau à refaire en HTML | 3 |
| — | Retaper |  | `panneau const:retype` | non | panneau à refaire en HTML | 3 |
| — | Console de scripts |  | `panneau const:script_console` | non | panneau à refaire en HTML | 3 |
| — | Aperçu des séparations |  | `panneau separations` | non | panneau à refaire en HTML | 3 |
| — | Contour |  | `panneau stroke` | non | panneau à refaire en HTML | 1 |
| — | Interactivité SVG |  | `panneau const:svg_interactivity` | non | panneau à refaire en HTML | 3 |
| — | Swatch Strip |  | `panneau const:swatch_strip` | non | panneau à refaire en HTML | 3 |
| — | Nuancier |  | `panneau swatches` | non | panneau à refaire en HTML | 1 |
| — | Symboles |  | `panneau symbols` | non | panneau à refaire en HTML | 3 |
| — | Transformation |  | `panneau transform` | non | panneau à refaire en HTML | 1 |
| — | Transparence |  | `panneau transparency` | non | panneau à refaire en HTML | 3 |
| Texte | Caractère |  | `panneau character` | non | panneau à refaire en HTML | 3 |
| Texte | Styles de caractère |  | `panneau charStyles` | non | panneau à refaire en HTML | 3 |
| Texte | Glyphes |  | `panneau glyphs` | non | panneau à refaire en HTML | 3 |
| Texte | OpenType |  | `panneau openType` | non | panneau à refaire en HTML | 3 |
| Texte | Paragraphe |  | `panneau paragraph` | non | panneau à refaire en HTML | 3 |
| Texte | Styles de paragraphe |  | `panneau paraStyles` | non | panneau à refaire en HTML | 3 |
| Texte | Tabulations |  | `panneau tabs` | non | panneau à refaire en HTML | 3 |
| — | Variables |  | `panneau const:variables` | non | panneau à refaire en HTML | 3 |
| — | Bibliothèques de formes › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Bibliothèques de styles graphiques › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Bibliothèques de nuances › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Bibliothèques de symboles › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |
| — | Modules externes › |  |  | — | liste remplie à l’exécution (modules, scripts, récents…) | 2 |

### Aide

| Chemin | Entrée | Raccourci | Commande | (a) Moteur | (b) Travail | (c) Livrée |
|---|---|---|---|---|---|---|
| — | Rechercher des commandes… |  | `help.commandPalette` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Rejoignez notre Discord |  | `help.discord` | oui (`engine`) | à retirer (marque ArtCraft / VectorCraft) | 3 |
| — | Site web d’ArtCraft |  | `help.website` | oui (`engine`) | à retirer (marque ArtCraft / VectorCraft) | 3 |
| — | VectorCraft sur getartcraft.com |  | `help.appPage` | oui (`engine`) | à retirer (marque ArtCraft / VectorCraft) | 3 |
| — | VectorCraft sur GitHub |  | `help.github` | oui (`engine`) | à retirer (marque ArtCraft / VectorCraft) | 3 |
| — | Aide de VectorCraft… |  | `help.discover` | non | à retirer (marque ArtCraft / VectorCraft) | 3 |
| — | Mode sans échec… |  | `help.safeMode` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Copier les informations de dépannage |  | `help.copyTroubleshootingInfo` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | Check for Updates… |  | `help.checkForUpdates` | non | interface egui : à réécrire (logique Rust MIT reprise si utile) | 3 |
| — | À propos de VectorCraft |  | `help.about` | non | à retirer (marque ArtCraft / VectorCraft) | 3 |
