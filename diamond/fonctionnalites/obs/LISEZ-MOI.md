# Pilotage d'OBS

En option, **éteint par défaut** : à chaque moment gardé par la boîte noire, demande à OBS d'enregistrer son tampon de
relecture (« Replay Buffer »). La durée de la vidéo se règle dans OBS.

- `client.rs` : client **obs-websocket version 5** écrit pour Diamond à partir du protocole publié
  (https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md). Aucun code d'OBS ni d'obs-websocket
  (GPL) n'est repris : on ne fait que leur parler. Une connexion par action, 3 s d'attente au plus par étape.
- `lib.rs` : réglages (`obs.json` dans les données de l'appli). Le mot de passe est chiffré par Windows, comme la clé Steam,
  et ne revient jamais à l'interface. Seules les adresses de ce PC et du réseau local sont acceptées.

Tests : `cargo test -p tch-obs` (faux serveur OBS, mot de passe compris). Non vérifié avec un vrai OBS.
