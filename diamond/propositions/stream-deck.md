# PROPOSITION — Plugin Stream Deck pour Truck & Coach Hub Diamond

Demande de Charles (11 décembre 2026) : « une sous-tâche qui traite le plugin ETS sur Stream Deck. Si on peut avoir la documentation de Stream Deck sur le Mark 1, Mark 2, le XL, le plus XL et le Stream Deck Plus, celui avec les réglages audio. Pour que ça soit compatible même avec l'écran […] Stream Deck Neo. »

**Statut : PROPOSITION.** Rien n'est codé. La demande est inscrite en DEMANDÉ au tableau de bord (Prochaines tâches). Le code attend l'accord de Charles sur les actions à faire en premier.

Sources lues le 11 décembre 2026 :

- docs.elgato.com/streamdeck/sdk : manifeste, appareils, molettes, dispositions, barre du Neo, WebSocket ;
- docs.elgato.com/streamdeck/hid : fiches matérielles ;
- la page produit du Stream Deck + XL envoyée par Charles (elgato.com/fr/fr/p/stream-deck-plus-xl) ;
- le registre npm de `@elgato/streamdeck` et `@elgato/cli`, et le dépôt `elgatosf/streamdeck`.

Ce qui n'a pas pu être vérifié est marqué *(non vérifié)*.

## 1. Les modèles et ce que le SDK permet

Le SDK utilise **une seule taille d'image de touche pour tous les modèles** : 72×72 px, et 144×144 px en haute définition (@2x). L'application Stream Deck l'adapte à chaque modèle. Formats acceptés : SVG (conseillé), PNG, JPG, WEBP ; pas de GIF animé. Un seul plugin couvre donc tous les modèles. Seules les molettes et la barre du Neo demandent un travail en plus.

| Modèle (`DeviceType`) | Touches (grille) | Molettes | Écran ou bande | Image native* | Contrôleurs SDK |
|---|---|---|---|---|---|
| Stream Deck MK.1 (2019) et MK.2 — `StreamDeck` (0) | 15 (5×3) | – | – | 72×72 | `Keypad` |
| Stream Deck XL — `StreamDeckXL` (2) | 32 (8×4) | – | – | 96×96 | `Keypad` |
| **Stream Deck + XL** — `StreamDeckPlusXL` (13) | 36 (9×4) | 6 (360°, appui) | bande tactile 1200×100 (161×14 mm) | 112×112 | `Keypad`, `Encoder` |
| Stream Deck + — `StreamDeckPlus` (7) | 8 (4×2) | 4 (appui) | bande tactile 800×100 | 120×120 | `Keypad`, `Encoder` |
| Stream Deck Neo — `StreamDeckNeo` (9) | 8 (4×2) | – | barre d'infos 248×58 + 2 touches tactiles | 96×96 | `Keypad`, `Neo` (Stream Deck 7.6 ou plus) |
| Stream Deck Mini — `StreamDeckMini` (1) | 6 (3×2) | – | – | 80×80 | `Keypad` |
| Stream Deck Mobile — `StreamDeckMobile` (3) | jusqu'à 64 (téléphone) | – | – | *(non vérifié)* | `Keypad` |
| Stream Deck Studio — `StreamDeckStudio` (10) | 32 (16×2) | 2 | – (molettes sans bande) | *(non vérifié)* | `Keypad`, `Encoder` |

\* Taille de l'écran de la touche selon la doc matérielle. Pour un plugin, seule compte la taille SDK (72 / 144).

### Stream Deck + XL (le « plus XL » de Charles)

- Il existe : annoncé le 3 mars 2026, vendu 349,99 € sur la page d'Elgato.
- 36 touches LCD, 6 molettes à 360° avec appui, bande tactile de 161×14 mm.
- Port USB-C (USB 3.0 conseillé). Windows 11 ou macOS 13 au minimum.
- Le SDK le reconnaît comme un appareil à part (`StreamDeckPlusXL`, 13) ; il le traite comme un Stream Deck + plus grand.
- Version minimale de l'application Stream Deck et date de livraison réelle : *(non vérifiées)*.

### Les autres modèles

- **MK.1 et MK.2** : le SDK les traite comme un seul et même appareil (`StreamDeck`). Seul le premier modèle, celui de 2017, communique autrement avec le PC, ce qui ne change rien pour un plugin.
- **Molettes (+, + XL)** :
  - chaque molette a son morceau de bande de 200×100 px (400×200 en @2x) ; impossible de dessiner sur toute la bande d'un seul tenant ;
  - dispositions toutes faites : `$X1` (icône), `$A0` (dessin libre), `$A1` (valeur), `$B1` (jauge), `$B2` (jauge en dégradé), `$C1` (double jauge) ;
  - on peut aussi décrire ses propres dispositions en JSON (texte, barre, image) ;
  - le plugin est prévenu quand on tourne la molette, quand on l'enfonce ou la relâche, et quand on touche la bande.
- **Studio** : 2 molettes, mais sans bande pour afficher.
- **Neo** :
  - un plugin **peut afficher** sur la barre d'infos (zone de 232×50 px, Stream Deck 7.6 ou plus) ;
  - cette zone n'accepte **aucun toucher** : elle sert seulement à afficher ;
  - les 2 touches tactiles servent à changer de page ; rien n'indique qu'un plugin puisse s'en servir *(non vérifié)*.
- **Prérequis** :
  - application Stream Deck 7.1 ou plus (7.6 pour la barre du Neo) ;
  - le plugin tourne dans le Node.js fourni avec l'application Stream Deck : rien à installer chez le joueur ;
  - pour développer : Node.js 24 et la CLI `@elgato/cli` ;
  - *rien n'a été installé sur le PC pour cette étude*.
- **Licences** : `@elgato/streamdeck` 3.0.8, `@elgato/cli` 1.10.7 et le dépôt `elgatosf/streamdeck` sont sous **licence MIT**. Aucun code GPL n'est nécessaire.
- **SCS** ne propose aucun plugin Stream Deck officiel. Le Marketplace d'Elgato propose seulement :
  - Trucky, réservé à ses membres Premium ;
  - des packs d'icônes ;
  - des profils.

## 2. Architecture proposée

```
ETS2 / ATS ──UDP 127.0.0.1:47321──▶ Diamond (Rust) ──canal local + jeton──▶ plugin Stream Deck (Node/TS) ──▶ Stream Deck
```

**Ce qui existe aujourd'hui.**

- Le plugin du jeu (`tch-plugin`) envoie la télémétrie à Diamond environ 10 fois par seconde, en UDP sur 127.0.0.1:47321 (crate `tch-telemetrie`).
- Diamond **n'a aucun canal ouvert à d'autres programmes**.
- Le seul serveur local, celui de la carte TCH Map, est un programme Node séparé : port au hasard, jeton dans l'URL. On en reprend le principe (port ou nom au hasard, jeton), **pas le code**, et le jeton ne passe jamais dans une URL.

**À ne pas faire : écouter le port UDP 47321 depuis le plugin Stream Deck.**

- Diamond ouvre ce port avec `SO_REUSEADDR`.
- Sous Windows, quand deux programmes écoutent le même port de cette façon, on ne sait pas lequel reçoit les paquets.
- Le plugin pourrait donc tout prendre à Diamond. Le HUD et le comptage des kilomètres perdraient alors leurs données.
- Ce risque existe déjà entre Diamond et la version classique (commentaire de `ouvrir()` dans `telemetrie/src/lib.rs`).

**Canal recommandé (avis de `desktop-app-engineer`) : un « named pipe » Windows**, c'est-à-dire un canal nommé local, sans port réseau.

- Avantages :
  - aucun navigateur ne peut s'y connecter : la question des sites web malveillants (en-tête `Origin`, DNS rebinding) disparaît ;
  - Node s'y connecte nativement.
- Inconvénient : plus difficile à déboguer.
- Autre solution : un WebSocket sur 127.0.0.1, avec les protections listées plus bas.

**Ce qu'il faudrait ajouter côté Diamond :**

1. **Désactivé par défaut.** Le canal s'active dans les réglages (« activer à un endroit, régler à un autre »).
2. **Named pipe** :
   - droits limités à l'utilisateur Windows courant ;
   - créé en premier (`first_pipe_instance`), pour qu'aucun autre programme ne prenne son nom.
3. **Jeton secret** :
   - 48 caractères hexadécimaux, renouvelé à chaque lancement ;
   - écrit d'un coup (fichier temporaire, puis renommé) dans `%LOCALAPPDATA%` (jamais dans `Roaming`, qui se synchronise) ;
   - effacé à la fermeture ;
   - vérifié **avant** d'accepter la connexion, et comparé en temps constant.
4. **Limites** : délai d'attente, taille maximale des messages, 2 connexions au plus.
5. **Si l'on garde le WebSocket**, il faut en plus :
   - écouter sur 127.0.0.1, jamais sur 0.0.0.0 (ainsi, aucune invite du pare-feu Windows) ;
   - passer le jeton dans un en-tête dès la connexion ;
   - refuser toute connexion qui porte un `Origin` de page web ;
   - refuser tout `Host` autre que `127.0.0.1:<port>` ;
   - refuser toute requête HTTP qui n'est pas un WebSocket.

   Le port 127.0.0.1 est joignable depuis les sessions des autres utilisateurs du PC : seul le jeton protège.
6. **Envoi en lecture** : un résumé de l'état, 2 à 4 fois par seconde au plus.
7. **Commandes** : une **liste fermée** de commandes nommées, par exemple `hud.basculer`, `pause.prendre`, `moment.marquer`. Aucune commande libre, aucun accès aux fichiers, aucun lancement de programme.
8. **Répartition du code** :
   - le canal ne fait que transporter du JSON, sans le lire, et applique la liste de commandes que lui fournit la coquille. Il ne contient donc rien de propre à ETS2 ;
   - le contenu du résumé (vitesse, pause, livraison…) est propre au jeu : il se construit dans la coquille ;
   - crate proposée : `diamond/fonctionnalites/passerelle/`.
9. **Tests Rust** : refus sans jeton, commande inconnue refusée, limites respectées. Le canal est documenté dans `CONTRAT-NOYAU.md`.

Le **plugin Stream Deck** irait dans un dossier séparé, `streamdeck/`, en TypeScript, avec le SDK officiel (MIT). Il s'installe à part, avec un fichier `.streamDeckPlugin` produit par `streamdeck pack`. Diamond ne dépend pas de lui : sans Stream Deck, rien ne change.

## 3. Actions proposées

Ce qui compte en conduisant (avis de `ux-researcher`) :

- en VR, on ne voit pas les touches ;
- au volant, on y jette un coup d'œil d'une demi-seconde.

Ce qui sert, ce sont des **appuis trouvés au toucher** et les **infos que le jeu ne donne pas bien**. Vitesse, carburant et livraison sont déjà affichés par le jeu et le HUD : ces doublons passent après.

Quand Diamond est fermé ou que le canal est coupé, chaque touche affiche « Diamond fermé — lancez l'appli ». Aucune valeur figée ne doit sembler vraie.

**En premier** (pour tous les modèles) :

| Action | Ce qu'elle fait | Dépend de |
|---|---|---|
| **Prochaine pause** | temps de conduite restant avant la pause obligatoire, l'info que le jeu donne mal | canal |
| **HUD affiché / masqué** | un appui à l'aveugle, utile en VR et en stream | canal |
| **Marquer un moment** | note l'instant dans la boîte noire (mode « Moments », OBS plus tard) ; le vrai besoin des streamers | boîte noire et « Moments » (Bloc 4, pas encore faits) |

**Ensuite :**

| Action | Modèles | Ce qu'elle fait | Dépend de |
|---|---|---|---|
| **Je prends ma pause** | tous | confirme la pause proposée par le copilote | copilote des pauses (Bloc 4) |
| **Barre du Neo** | Neo | « Pause dans 1 h 12 · Livraison 84 km » | canal, Stream Deck 7.6 |
| **Molette infos** | +, + XL | tourner fait défiler pause → livraison → carburant → vitesse sur la bande (`$A1` / `$B1`) ; un appui fixe l'info | canal |
| **Ouvrir la carte** | tous | met la carte de Diamond devant ; Windows peut refuser et faire seulement clignoter Diamond dans la barre des tâches (à tester) | canal |
| **Vitesse / limite, Carburant, Livraison** | tous | affichage en direct, en option ; en cas de dépassement, un contour et un « ! » en plus de l'orange, pour ne pas dépendre de la couleur | canal |

**Reportés** :

- *Molette de réglage du HUD* : un réglage qu'on fait une fois, pas en roulant.
- *Touche d'état du plugin du jeu* : son rôle est repris par « Diamond fermé ».

**Idées en plus** (avis de `ux-researcher`, à décider) :

- **Masquer pour le stream** : cacher les infos privées dans Diamond. C'est une nouvelle fonction de Diamond, pas seulement du Stream Deck.
- **Confirmation sonore** d'un appui, pour la VR. Le Stream Deck ne vibre pas.

**Commandes du jeu par raccourcis clavier** (clignotants, feux, frein de parc…) :

- l'application Stream Deck a **déjà** une action « Raccourci clavier » ; notre plugin n'envoie pas de touches au jeu ;
- au plus, on fournirait un profil et des icônes ;
- on reste ainsi dans les règles du jeu et de TruckersMP : une touche = une action du joueur, jamais de macro qui conduit à sa place.

## 4. Effort par lot et ordre conseillé

| Lot | Contenu | Effort |
|---|---|---|
| SD1 | Canal dans Diamond : crate, nouvelle dépendance, réglage dans l'interface (relectures accessibilité et UI), branchement dans la coquille, tests, contrat | moyen à gros |
| SD2 | Squelette du plugin + Prochaine pause + HUD affiché / masqué + « Diamond fermé » | moyen |
| SD3 | Empaquetage `.streamDeckPlugin`, icônes, notice d'installation | petit |
| SD4 | Molettes du + et du + XL | moyen |
| SD5 | Barre du Neo | petit |
| SD6 | Marquer un moment, Je prends ma pause | petit, **après** la boîte noire et le copilote du Bloc 4 |
| SD7 | Ouvrir la carte, affichages en option (vitesse, carburant, livraison) | petit à moyen (passage au premier plan à tester) |

Ordre conseillé : **SD1 → SD2 → SD3**. Ainsi, un joueur peut installer quelque chose d'utile très tôt. Ensuite SD4 et SD5, selon le matériel de Charles. SD6 dès que le Bloc 4 est prêt. SD7 en dernier.

**À vérifier sur un vrai appareil**, car rien ne remplace un essai : le rendu sur chaque modèle, la barre du Neo et les molettes. Les tests automatiques couvrent le canal ; pour le reste, il faut des captures prises sur l'appareil.

## 5. Décisions à prendre par Charles

1. Quelles actions faire en premier (section 3).
2. Quels modèles Charles a sous la main pour les essais. Joue-t-il en VR ?
3. Le canal : named pipe (recommandé) ou WebSocket.
4. La publication : fichier à installer soi-même, ou Marketplace d'Elgato. Le Marketplace demande une organisation, un contrat « Maker » et une relecture par Elgato. Ses règles interdisent les marques d'autrui dans le nom : ni « Euro Truck Simulator » ni « Stream Deck » dans le nom du plugin.
