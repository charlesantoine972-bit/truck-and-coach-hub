# Plugin du jeu (Rust)

DLL chargée par Euro Truck Simulator 2 et American Truck Simulator : `truck_coach_hub_diamond.dll`, posée par Diamond
dans `bin\win_x64\plugins` de chaque jeu trouvé (`tch-jeu`, `installation.rs`). Elle lit le SDK officiel de télémétrie
de SCS et envoie les infos du camion à Diamond en JSON sur UDP local **`127.0.0.1:47321`**, environ 10 fois par seconde.
Elle n'affiche rien et ne modifie rien dans le jeu ; si Diamond est fermée, les messages sont perdus et le jeu continue.

Propre à Diamond depuis la 1.2 : nom de DLL et port différents de la version classique (`telemetrie_entreprise.dll`,
port 47311), qui peut donc tourner en même temps. Diamond ne touche jamais à l'ancien plugin.

## Messages

Mêmes messages, mêmes champs, même ordre et mêmes arrondis que le plugin 1.5.0 de la version classique (vérifié octet
par octet, voir plus bas) : `state` (~10 par seconde, et à chaque pause / reprise / configuration), `config` (toute
configuration sauf `bus_job`), `gameplay` (évènements du jeu, avec le compteur kilométrique) et `shutdown`.
Seul écart voulu : un nombre non fini (NaN) est écrit `null` au lieu de `nan`, qui rendait tout le message illisible.
Le champ `plugin` porte la version de Diamond (`1.2.0`) au lieu de `1.5.0`.

## Sûreté (le code tourne dans le processus du jeu)

- Chaque fonction appelée par le jeu passe par `catch_unwind` : une erreur Rust ne fait jamais tomber le jeu.
- CRT statique (`+crt-static`) : aucune DLL d'exécution Visual C++ à installer chez le joueur.
- Aucune dépendance ; envoi UDP non bloquant ; tailles des structures du SDK vérifiées à la compilation.
- Installation atomique : `.tmp` écrit et forcé sur le disque, puis renommage (`tch-jeu`).

## Construire

```
npm run plugin        (dans diamond/ ; aussi lancé par npm run dev, npm run build et le workflow GitHub)
```

`construire.cjs` compile la DLL (dossier `target-plugin/`, CRT statique), refuse une DLL sans `scs_telemetry_init` /
`scs_telemetry_shutdown` ou avec un CRT dynamique, puis la copie dans `resources/plugin/` (non versionnée), d'où
l'installeur l'embarque. À faire une fois avant de compiler la coquille en local.

## Essais

- `cargo test -p tch-plugin` : un faux jeu appelle le plugin comme ETS2 (structures du SDK), messages lus sur un vrai
  socket UDP ; essai de bout en bout avec la télémétrie de Diamond (km chargés, livraison enregistrée).
- `cargo run -p tch-plugin --example comparer_dll -- <dll> <port> [<dll> <port>]` : charge une ou deux DLL comme le jeu,
  leur joue le même scénario et compare les messages. **S'arrête si le port est déjà écouté** (appli ouverte) : les
  données fabriquées n'arrivent jamais dans un vrai historique.
- En jeu (Charles) : voir la liste « à vérifier en jeu » du tableau de bord.
