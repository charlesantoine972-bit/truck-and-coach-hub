# Télémétrie

Reçoit les messages du plugin du jeu (UDP local `127.0.0.1:47321`, JSON ; plugin `truck_coach_hub_diamond.dll`, crate `plugin`) et compte les kilomètres.
C'est le portage en Rust de `src/telemetry.js` et `src/coach.js` de la version classique, **avec le même comportement** :
mêmes missions suivies, mêmes km chargé / à vide, même historique, mêmes réponses pour l'interface.

## Ce que la coquille appelle

| Fonction | Rôle (contrat `window.tel`) |
|---|---|
| `Telemetrie::demarrer_avec(dossier)` | Écoute le plugin ; l'historique est lu et écrit dans `dossier/donnees.json`. |
| `Telemetrie::demarrer()` / `demarrer_sur(port)` | Écoute sans historique sur disque (comme avant). |
| `snapshot(&reglages)` | `snapshot()` : état en direct, mission, compteurs, 50 dernières missions. |
| `journal()` | `journal()` : jours et 300 dernières missions, sans tracé GPS. |
| `map_history()` | `map.history()` : tracé de la session et des 40 dernières missions. |
| `capacites(&reglages)` | `telemetryCapabilities()` : ce que le plugin envoie vraiment (diagnostic). |
| `prendre_evenements()` | Évènements depuis le dernier appel : `coachVehicle` / `notCoachVehicle` (à reporter dans `settings.coachVehicles`), `event`, `job`, `history`. |
| `definir_reglages(&reglages)` | Réglages utilisés entre deux appels (à appeler quand ils changent). |
| `historique()` | Résultat de la lecture de `donnees.json` (voir plus bas). |
| `frais()`, `connecte()`, `dernier_paquet()` | Données de moins de 700 ms (HUD), de moins de 3 s, âge du dernier message. |
| `arreter()` | À appeler en quittant : mission en cours notée « interrompue », sauvegarde finale. |
| `boite_noire()`, `boite_noire_lire(id)`, `boite_noire_supprimer(id)` | Boîte noire (lot 4.6) : enregistrements gardés (liste sans relevés, puis un enregistrement complet). |
| `marquer_moment()` | « Marquer ce moment » : garde les 60 dernières secondes (et les 5 suivantes). |
| `erreur_boite_noire()` | Dernière erreur d'écriture de la boîte noire, s'il y en a une. |

Les réglages ont la forme de `getSettings()` ; la crate ne lit pas `reglages.json`.

## Fichier `donnees.json`

- Même forme que la version classique : on pourra reprendre ses données telles quelles.
- Sauvegarde toutes les 10 s (si quelque chose a changé) et à chaque fin de mission.
- **Écriture sûre (G12)** : fichier `.tmp` complet, puis renommage.
- **Jamais écrasé s'il est abîmé (G5)** : il est renommé `donnees.corrompu-<date>.json`, puis on repart de la copie
  de secours `donnees.bak.json` (refaite au plus une fois par jour). `historique()` et l'évènement `history` le signalent
  (`etat` : `ok`, `absent`, `restaure`, `defaut`, ou `bloque` si le fichier n'a pas pu être lu ni mis de côté : rien n'est alors écrit).

## Boîte noire et moments (`boite_noire.rs`, lot 4.6)

- Mémoire tournante des 65 dernières secondes, remplie par les messages « state » déjà reçus (aucune seconde écoute du port) :
  vitesse, limitation, accélérations lissées (g), régime, rapport, régulateur, position, dégâts de la cargaison, usure la plus haute.
- Moments repérés : **choc** (une pièce ou la cargaison prend 0,2 % d'un coup, même véhicule), **amende**, **freinage** brusque
  (0,45 g au-dessus de 20 km/h), **volant** (0,45 g latéral au-dessus de 30 km/h), **vitesse** (20 km/h de trop pendant 3 s),
  **livraison**, **marque** (bouton). Le plugin n'envoie ni pédale ni volant : freinage et volant sont lus à l'accélération.
  Seuils à régler en vrai jeu. Même genre ignoré 10 s (sauf la marque du joueur, jamais refusée pour cette raison) ; chaque moment est aussi un évènement `moment`.
- Enregistrement écrit 5 s après le premier moment (les suivants s'y ajoutent), relevés en colonnes, temps en ms depuis
  le moment : `<données>/Boîte noire/<ms>-<genre>.json` (écriture sûre), 100 au plus, les plus anciens effacés.
- Un enregistrement qui contient un moment **marqué par le joueur** n'est jamais effacé tout seul et ne compte pas dans les 100 :
  son fichier s'appelle `<ms>-marque.json`, même s'il a commencé par un autre moment. La marque prolonge l'enregistrement ouvert : 5 s sont gardées après elle.
- Écriture ratée : l'enregistrement reste en mémoire et il est retenté toutes les 10 s ; évènement `boite-noire` (identifiant ou raison).
- **Limite** : après plus de 3 s sans relevé (pause, chargement, jeu réduit), la mémoire repart de zéro, et un moment qui arrive
  alors est ignoré : marque du joueur, ou livraison et amende annoncées après un écran du jeu. À vérifier en vrai jeu.

## Organisation

`lib.rs` (fil UDP, API) · `etat.rs` (messages reçus, missions, km) · `suivi.rs` (évènements du jeu, dépenses, fin de mission,
force G, carburant, tracé) · `vues.rs` (réponses pour l'interface) · `mission.rs` · `coach.rs` + `motifs.rs` (car, sans
expressions régulières) · `historique.rs` (fichier) · `js.rs` (règles de JavaScript reproduites : vrai / faux, nombres, arrondis…).

## Tests

`cargo test -p tch-telemetrie` : les cas de `tests/telemetry.test.js` portés tels quels, plus G5 / G12, une vraie réception
UDP et deux écoutes en même temps sur le même port.
