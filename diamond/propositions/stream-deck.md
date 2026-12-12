# PROPOSITION — Plugin Stream Deck pour Truck & Coach Hub Diamond

Demande de Charles (11 décembre 2026) : « une sous-tâche qui traite le plugin ETS sur Stream Deck. Si on peut avoir la documentation de Stream Deck sur le Mark 1, Mark 2, le XL, le plus XL et le Stream Deck Plus, celui avec les réglages audio. Pour que ça soit compatible même avec l'écran […] Stream Deck Neo. »

**Statut :** la section 0 (télécommande autonome) est DEMANDÉE ; le reste est une PROPOSITION. Au départ, rien n'était codé. Le lot 1 de la section 0 est lancé (Charles : « Oui, relance »).

Sources lues le 11 décembre 2026 :

- docs.elgato.com/streamdeck/sdk : manifeste, appareils, molettes, dispositions, barre du Neo, WebSocket ;
- docs.elgato.com/streamdeck/hid : fiches matérielles ;
- la page produit du Stream Deck + XL envoyée par Charles (elgato.com/fr/fr/p/stream-deck-plus-xl) ;
- le registre npm de `@elgato/streamdeck` et `@elgato/cli`, et le dépôt `elgatosf/streamdeck`.

Ce qui n'a pas pu être vérifié est marqué *(non vérifié)*.

## 0. Cible retenue le 11 décembre au soir : télécommande autonome (DEMANDÉ)

Charles : « c'était juste pour avoir un plugin gratuit Stream Deck pour contrôler. J'ai un volant, mais j'ai pas toutes les touches que le jeu propose dans le volant. Donc finalement, c'est un plugin de contrôle, comme une grosse télécommande. »

Le plugin fonctionne **sans Diamond**. Les sections 2 à 5 ci-dessous décrivent la version « liée à Diamond » ; elle passe en **PROPOSITION pour plus tard**. La section 1, qui décrit les modèles, reste valable.

**Envoi des touches au jeu.** Le SDK Node d'Elgato ne sait pas envoyer de touches.
- Le plugin lance donc un petit programme d'aide en Rust, `tch-touches.exe`, livré dans le plugin. Il lui parle par son entrée et sa sortie standard (lignes JSON) : pas de port, pas de fichier, aucun autre programme ne peut s'y brancher.
- Le programme d'aide envoie la touche par `SendInput`, avec les codes matériels (`KEYEVENTF_SCANCODE`). Le jeu les lit comme un vrai clavier, en plein écran comme en fenêtre, et quelle que soit la disposition (AZERTY ou QWERTY).
- Il n'envoie la touche **que si `eurotrucks2.exe` ou `amtrucks.exe` est la fenêtre au premier plan**. Il le vérifie à chaque appui.
- Si le jeu tourne en administrateur, Windows bloquerait la touche sans rien dire : le programme d'aide le détecte et la touche l'affiche.
- *Non vérifié en jeu réel* : l'arrivée de la touche, en particulier avec TruckersMP.

**Touches du joueur.**
- Le programme d'aide lit le `controls.sii` du profil le plus récemment modifié (`profiles` et `steam_profiles`, ETS2 ou ATS selon le jeu au premier plan), **en lecture seule**. Le dossier Documents est trouvé par Windows, même s'il est déplacé (OneDrive).
- Une commande liée seulement au volant n'a pas de touche clavier : le joueur peut alors choisir une **touche de secours** dans les réglages de la touche du Stream Deck.
- Le fichier n'est jamais modifié.

**Icônes et dispositions.**
- Pictogrammes d'une banque libre, Material Design Icons (Apache 2.0), dans le langage des voyants de tableau de bord ; trois commandes absentes de la banque sont dessinées dans le même style (demande de Charles, 12 décembre ; remplace nos propres icônes) ; aucune image du jeu n'est reprise.
- Un profil tout fait par modèle, livré dans le plugin : MK.2 au lot 1 (15 touches), puis XL, +, + XL (molettes : vitesse du régulateur, retarder, rétroviseurs), Neo et Mini.

**État en retour** (voyant allumé ou éteint) : option pour plus tard. Il faut la télémétrie.
- Source conseillée : Diamond, par le canal local déjà étudié (named pipe et jeton), quand Diamond est lancée.
- Autre solution : faire envoyer par `tch-plugin` une copie de ses messages à un second port, sur réglage.
- Jamais d'écoute du port 47321 : sous Windows, on ne sait pas quel programme reçoit les paquets, et Diamond pourrait les perdre.

**Règles.**
- Un appui = une touche ; pas de multi-action, aucune macro, rien d'automatique (TruckersMP).
- SDK et CLI d'Elgato sous licence MIT ; aucun code GPL.
- Publication gratuite possible sur le Marketplace d'Elgato : il y a déjà des plugins gratuits pour ces jeux (Trucky, MS2 dashboard, Truck Sim Wiki). Il faut une organisation dans le Maker Console, signer le contrat « Maker » et passer la relecture d'Elgato. Le nom ne doit pas contenir « Stream Deck » ni le nom des jeux.
- *À vérifier* : les conditions exactes pour un plugin qui contient un `.exe`. Un `.exe` non signé peut aussi être signalé par un antivirus ; il faudra le signer.

**Lot 1** :
- le programme d'aide ;
- la lecture de `controls.sii`, avec un secours manuel ;
- 15 commandes avec icônes :
  - clignotants gauche et droit, warnings, feux, pleins phares ;
  - contact, moteur, frein de parc, régulateur, frein moteur ;
  - essuie-glaces, essieu relevable, blocage de différentiel, carte, klaxon ;
- la disposition MK.2 ;
- le fichier d'installation.

**Lot ultérieur** (demandé par Charles, à évaluer après le lot 1) : sur le + et le + XL, la bande tactile affiche la télémétrie (vitesse et limitation, prochaine pause, livraison, carburant), et les molettes font défiler ces écrans. La source est Diamond, par le canal local, seulement si Diamond est lancée. Le plugin s'adapte au modèle branché (`DeviceType`).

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

## 3. En premier : les commandes du jeu (précision de Charles, 11 décembre)

Charles : « je veux juste avoir, vu que j'ai un volant […] il n'a pas tous les boutons, […] les raccourcis du jeu, genre, les trucs qui peuvent servir ». Il cite en exemple un profil payant du Marketplace : essuie-glaces, blocage des essieux, warnings, moteur, régulateurs, électricité, carte, essence, sur plusieurs pages, pour le 15 et le 32 touches.

### Ce qui existe déjà sur le Marketplace d'Elgato (lu le 11 décembre)

La recherche « euro truck simulator 2 » donne une vingtaine de profils (4,99 € à 18,45 €), une dizaine de packs d'icônes et six plugins.

- **Les profils**, par exemple « Euro Truck Simulator » d'iConCity à 17,94 €, qui contient 170 icônes et 2 profils pour le 15 et le 32 touches :
  - ce sont des icônes posées sur l'action « Raccourci clavier » de l'application Stream Deck ;
  - le vendeur l'écrit lui-même : seules les **touches par défaut du jeu** y sont réglées ; un joueur qui a changé ses touches doit tout refaire ;
  - aucun état n'est affiché : la touche des feux ne sait pas si les feux sont allumés.
- **Le plugin « Trucker »** de Respawn Icons (18,45 €, Windows seulement, Stream Deck 7.4 ou plus) :
  - les commandes : rapports, régulateur, frein de parc, feux, clignotants, warnings, essuie-glaces, gyrophares, retarder, frein moteur, blocage de différentiel, essieux relevables, attelage, suspension, rétroviseurs, caméras, klaxon, radio ;
  - la télémétrie avec des jauges, une carte GPS étalée sur plusieurs touches, les temps restants avant la pause et avant la livraison, les molettes ;
  - il lit les touches du joueur et peut **réécrire son fichier de commandes** (`controls.sii`, avec une sauvegarde) ;
  - pas de barre du Neo ; il apporte sa propre télémétrie.
- **Les gratuits** : Trucky (lié à son service), MS2 dashboard, Truck Sim Wiki.
- **Rien n'est à reprendre de ces produits** (icônes, mises en page, textes) : ils sont payants et protégés. Nous dessinons nos propres icônes.

### Ce que Diamond peut faire de mieux

- **Les touches du joueur, pas celles par défaut.** Diamond lit le fichier de commandes du profil de jeu (`controls.sii`), **en lecture seule**. Diamond sait déjà où se trouvent les profils (l'Atelier gère `profiles` et `steam_profiles`). Le profil lu est celui que le joueur choisit dans Diamond, sinon le plus récemment modifié. Si le joueur change une touche dans le jeu, le Stream Deck suit sans rien refaire.
- **On ne modifie jamais `controls.sii`**, conformément à la règle « lecture seule des fichiers du jeu ». Si une commande n'a pas de touche clavier dans le jeu, la touche du Stream Deck l'indique : « Pas de touche dans le jeu : Options → Commandes ».
- **L'état réel sur la touche** grâce à notre télémétrie :
  - déjà lus par notre plugin du jeu : régulateur et sa vitesse, frein de parc, moteur, rapport engagé ;
  - pas encore lus : feux, clignotants, warnings, gyrophares, essuie-glaces, retarder, blocage de différentiel, essieux relevables, contact électrique. Ces canaux existent dans le SDK de SCS ; il faudrait les ajouter à `tch-plugin` (lot SD5).
- **Gratuit, en français, sur tous les modèles, Neo compris.**

### Comment la commande arrive au jeu

Deux façons de faire :

- **A. Profils seuls.** Des profils fournis, construits sur l'action « Raccourci clavier » de l'application Stream Deck. Aucun code et aucun canal, mais seulement les touches par défaut et aucun état. C'est ce que vendent déjà les autres ; seules les icônes seraient les nôtres.
- **B. Action « Commande du jeu » (recommandée).** Le joueur choisit une commande dans une liste (« Feux », « Warnings »…). Le plugin la transmet à Diamond par le canal local. Diamond trouve la touche du joueur et l'envoie au jeu (fonction Windows `SendInput`, avec les codes matériels pris dans les noms SCS `keyboard.xxx`, jamais les codes virtuels de Windows : un clavier AZERTY ne se trompe donc pas). Diamond sert d'intermédiaire, car le SDK d'Elgato ne permet pas à un plugin d'envoyer des touches.

Les règles de la façon B :

- Diamond n'envoie la touche **que si ETS2 ou ATS est la fenêtre au premier plan**. Sinon, elle partirait dans une autre application.
- Seulement des commandes du jeu prises dans une liste fermée.
- Un appui sur le Stream Deck = un appui dans le jeu, jamais de macro qui conduit à la place du joueur. *À vérifier dans le règlement de TruckersMP* : aucun anti-triche connu ne filtre ces touches, mais rien ne le garantit.
- Lecture de `controls.sii` : fichier qui commence par `SiiNunit` (sinon « format non lu »), lignes `mix`, une touche seule ou modificateur + touche ; tout le reste (manettes, expressions) est refusé. Relu quand il change.
- Appui de 50 à 80 ms (le klaxon suit la touche du Stream Deck) ; touche relâchée d'office si le canal se coupe ou si le jeu passe derrière ; nombre d'envois par seconde limité.
- Si le jeu tourne en administrateur, Windows bloque l'envoi sans le dire : Diamond le détecte et l'affiche sur la touche.
- Une commande liée seulement à un bouton du volant, sans touche clavier, ne peut pas être envoyée : la touche le dit.
- *À vérifier dans le vrai jeu* : que les touches envoyées ainsi arrivent bien. C'est probablement le cas, puisque les profils du Marketplace fonctionnent ; le même chemin d'envoi n'est pas vérifié.

### Les pages proposées

| Page | Commandes |
|---|---|
| Conduite | moteur, contact électrique, frein de parc, régulateur (marche, +, −), retarder (+, −), frein moteur |
| Lumières | feux, pleins phares, clignotants gauche et droit, warnings, gyrophares, essuie-glaces |
| Camion et remorque | atteler / dételer, blocage de différentiel, essieux relevables (camion, remorque), suspension (haut, bas, normal) |
| Cabine et vue | carte (navigateur), caméras, rétroviseurs, klaxon, klaxon pneumatique, vitres |
| Diamond | prochaine pause, HUD affiché / masqué, marquer un moment (section 4) |

Un profil prêt à l'emploi par modèle, livré avec le plugin. Le SDK permet d'en fournir un par type d'appareil.

| Modèle | Disposition proposée |
|---|---|
| MK.1 / MK.2 (15 touches) | une page d'accueil avec les commandes les plus courantes, puis un dossier par page du tableau ci-dessus |
| XL (32 touches) | Conduite et Lumières sur la première page, le reste sur la deuxième |
| + (8 touches, 4 molettes) | molettes : vitesse du régulateur, retarder, essuie-glaces, caméra ; la bande affiche l'état ; touches par pages |
| + XL (36 touches, 6 molettes) | comme le XL, plus les molettes du + (et 2 de plus : suspension, rétroviseurs) |
| Neo (8 touches) | 8 touches par page ; les 2 touches tactiles changent de page ; la barre affiche « Pause dans … · Livraison … km » |
| Mini (6 touches) | pages courtes : Conduite, Lumières |

## 4. Actions de Diamond (en plus des commandes du jeu)

Ce qui compte en conduisant (avis de `ux-researcher`) :

- en VR, on ne voit pas les touches ;
- au volant, on y jette un coup d'œil d'une demi-seconde.

Ce qui sert, ce sont des **appuis trouvés au toucher** et les **infos que le jeu ne donne pas bien**. Vitesse, carburant et livraison sont déjà affichés par le jeu et le HUD : ces doublons passent après.

Quand Diamond est fermé ou que le canal est coupé, chaque touche affiche « Diamond fermé — lancez l'appli ». Aucune valeur figée ne doit sembler vraie.

**Parmi les actions de Diamond, en premier** (pour tous les modèles) :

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

**Commandes du jeu** : voir la section 3.

## 5. Effort par lot et ordre conseillé

| Lot | Contenu | Effort |
|---|---|---|
| SD1 | Canal dans Diamond : crate, nouvelle dépendance, réglage dans l'interface (relectures accessibilité et UI), branchement dans la coquille, tests, contrat | moyen à gros |
| SD2 | Commandes du jeu côté Diamond : touches du joueur lues dans `controls.sii` (lecture seule), envoi seulement si le jeu est au premier plan, liste fermée, tests | moyen, plus essai en jeu obligatoire (AZERTY, TruckersMP, jeu en administrateur) |
| SD3 | Plugin Stream Deck : action « Commande du jeu », profils pour le 15 touches, le XL, le +, le + XL, le Neo et le Mini, nos propres icônes, « Diamond fermé » | moyen à gros (les icônes) |
| SD4 | Empaquetage `.streamDeckPlugin`, notice d'installation | petit |
| SD5 | État réel sur les touches : canaux ajoutés au plugin du jeu (feux, clignotants, warnings, gyrophares, essuie-glaces, retarder, blocage de différentiel, essieux, contact) | petit à moyen (touche la DLL du jeu ; essai en jeu) |
| SD6 | Molettes du + et du + XL | moyen |
| SD7 | Prochaine pause, HUD affiché / masqué, barre du Neo | petit |
| SD8 | Marquer un moment, Je prends ma pause | petit, **après** la boîte noire et le copilote du Bloc 4 |
| SD9 | Ouvrir la carte, affichages en option (vitesse, carburant, livraison) | petit à moyen (passage au premier plan à tester) |

Ordre conseillé : **SD1 → SD2 → SD3 → SD4**. Avec ces quatre lots, Charles a les commandes du jeu sur son Stream Deck, avec ses propres touches. Ensuite :

1. SD5, pour voir l'état réel sur les touches ;
2. SD6 et SD7, selon le matériel ;
3. SD8, dès que le Bloc 4 est prêt ;
4. SD9 en dernier.

Il existe un chemin plus rapide : la **façon A** (profils seuls, avec les touches par défaut) ne demande que des icônes et des profils, sans SD1 ni SD2. Mais elle ne ferait pas mieux que les profils déjà en vente.

**À vérifier sur un vrai appareil et dans le vrai jeu**, car rien ne remplace un essai :

- que les touches envoyées arrivent bien au jeu ;
- le rendu sur chaque modèle ;
- la barre du Neo ;
- les molettes.

Les tests automatiques couvrent le canal et la lecture de `controls.sii`. Pour le reste, il faut des essais en jeu et des captures prises sur l'appareil.

## 6. Décisions à prendre par Charles

1. Les commandes du jeu : façon B, via Diamond, avec les touches du joueur et l'état réel (recommandée), ou façon A, des profils seuls avec les touches par défaut.
2. Les commandes qui manquent sur son volant : elles iront sur la première page.
3. Les actions de Diamond à ajouter ensuite (section 4).
4. Les modèles que Charles a sous la main pour les essais. Joue-t-il en VR ?
5. Le canal : named pipe (recommandé) ou WebSocket.
6. La publication : fichier à installer soi-même, ou Marketplace d'Elgato.
   - Le Marketplace demande une organisation, un contrat « Maker » et une relecture par Elgato.
   - Ses règles interdisent les marques d'autrui dans le nom : ni « Euro Truck Simulator » ni « Stream Deck » dans le nom du plugin.
