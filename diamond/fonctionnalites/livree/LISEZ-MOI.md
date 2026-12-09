# Atelier livrée (`tch-livree`)

Partie « hôte » de l'Atelier livrée, en Rust, sans Tauri. **Aucun code GPL ici** : les templates sont dessinés par le programme séparé `tch-livree/gabarits.js` (GPL-3), lancé avec un `node` fourni à part. Il lit aussi `tch-map/lecteur/` : les deux dossiers restent côte à côte.

| Contrat | Rust |
|---|---|
| `livree.vehicules(g)` | `lister(&Programme, dossier_jeu, "fr_fr", DELAI_LISTE)` |
| `livree.generer(g, v)` | `generer(&Programme, dossier_jeu, racine, v, "fr_fr", DELAI_VEHICULE, &progression)` |
| `livree.apercu(f)` | `apercu(racine, f)` |
| `livree.modele(f)` | `modele3d(racine, f)` |
| `livree.exporter(c)` | `exporter(racine, c, dossier_choisi, &dossiers_des_mods)` |

- Un seul travail à la fois (`en_cours()`), arrêtable (`arreter()` : fermeture, mise à jour) ; délai maximal, puis le programme est arrêté.
- `vehicule_valide` / `langue_valide` : valeurs vérifiées avant tout lancement.
- `racine` (dossier imposé) vidé avant chaque véhicule ; chemins rendus par le programme vérifiés (`chemin_sur`).
- Vue 3D : le programme est lancé avec `--3d` ; chaque template a son modèle `.tch3d` à côté (jamais exporté).
- Export : PNG seulement, jamais d'écrasement, refusé dans les dossiers des mods du jeu.

## Tests

```
cd diamond && cargo test -p tch-livree                                           # faux programme Node
TCH_JEU="<dossier d'ETS2>" cargo test -p tch-livree -- --ignored                 # + vrai tch-livree sur le jeu
```
