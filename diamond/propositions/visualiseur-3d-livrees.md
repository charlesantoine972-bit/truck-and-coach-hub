# PROPOSITION — Visualiseur 3D des livrées (« un OpenIV pour la livrée »)

Atelier d'idées du 9 décembre 2026, demandé par Charles. **Statut : PROPOSITION.** Aucun code de l'appli n'a été modifié. Rien ne se fait sans l'accord de Charles.

Ont participé : desktop-app-engineer, ux-researcher et ui-designer (deux tours, le second après lecture des avis des autres), puis code-reviewer sur les risques. Les recherches web sont citées en bas de page.

## 1. Le besoin

Demande de Charles : « Pour la Marketplace et les livrées : l'équivalent d'OpenIV pour GTA, un visualiseur 3D pour voir si la texture d'une livrée tombe bien sur le camion, faire jouer les fichiers. » Il prépare la livrée de son entreprise virtuelle pour un Volvo FH et un Scania R.

Aujourd'hui, vérifier une livrée demande une boucle longue, à refaire souvent 10 à 30 fois :

- dessiner sur le gabarit ;
- exporter ;
- empaqueter le mod ;
- lancer le jeu ;
- aller chez le concessionnaire et regarder ;
- quitter le jeu.

La plupart des erreurs viennent du **placement** : un logo coupé par une jointure de porte, un texte à l'envers, une zone étirée, ou le mauvais gabarit de cabine (FH ou FH Aero, Scania R normal ou Highline). Un aperçu dans l'appli ramène cette boucle à quelques secondes pour ce type d'erreurs.

L'aperçu **ne remplace pas** la vérification finale en jeu : les matériaux, les reflets et la lumière ne seront jamais identiques. L'écran devra le dire.

Ces gains sont des hypothèses (ux-researcher). Avant d'engager la 3D, il faut les confirmer avec Charles et 3 à 5 créateurs de livrées d'entreprises virtuelles.

**Règle ferme** : aucun fichier du jeu n'est redistribué. L'appli lit seulement l'installation du joueur, et aucun octet tiré du jeu n'entre dans un fichier qu'elle écrit.

## 2. Ce qui est transposable d'OpenIV

OpenIV est un éditeur et gestionnaire d'archives pour GTA : éditeur de textures, visionneuse de modèles de véhicules, audio, éditeur de fichiers de réglages, installateur de paquets, dossier « mods » pour ne pas toucher aux archives d'origine.

| Fonction d'OpenIV | Pour Truck & Coach Hub |
|---|---|
| Visionneuse de modèle de véhicule | **Oui**, centrée sur la livrée : un camion, sa cabine, la texture du joueur. |
| Aperçu et édition de textures | **Oui**, en aperçu : le gabarit exact et la livrée par-dessus. L'édition reste dans le logiciel de dessin du joueur. |
| Installateur de paquets, dossier « mods » | **Déjà réglé** chez SCS : le dossier mod existe d'origine et l'appli a sa page Mods. Le vrai manque est la **création** du mod de livrée. |
| Explorateur général des archives, export de modèles | **Non.** Il servirait surtout à extraire et redistribuer du contenu SCS ou de DLC, ce que SCS interdit. Risque juridique et surface d'attaque, pour peu de gain. |
| Lecture des sons | **Non.** Format propriétaire (FMOD), sans rapport avec la livrée. |

## 3. Les options

### Prérequis commun — A0 : un lecteur d'archives qui sait sortir les textures (constat vérifié dans le code)

`tch-map/lecteur/archive.js` lit le HashFS v1 et v2, les ZIP et les dossiers. Mais :

- pour le v2, il ignore les entrées « image » (l. 26 et 47), qui contiennent les .dds sans en-tête ;
- la décompression GDeflate n'est qu'un bouchon (`gdeflate.js`).

**Aujourd'hui, l'appli ne sait donc pas extraire une texture de camion de `base.scs`.** A0 corrige ce point. Il ajoute aussi des plafonds de taille, qui protègent également la carte (voir la section Risques).

### Option 1 — Générateur de mod de livrée (sans 3D, sans fichier du jeu)

Le joueur choisit son image (PNG). L'appli fabrique un `.scs` prêt à installer, qui contient :

- `manifest.sii` ;
- les déclarations `accessory_paint_job_data` ;
- un `.tobj` ;
- un `.dds` DXT5 encodé à partir de l'image du joueur.

Le mod est écrit seulement dans `Documents/<jeu>/mod/tch-livree-<nom>.scs` :

- le nom est fabriqué par l'appli ;
- un mod qu'elle n'a pas créé n'est jamais écrasé ;
- l'écriture est atomique et passe par une création exclusive ;
- une confirmation est demandée avant.

Cette écriture hors du dossier de données est une **décision de Charles**.

- Intérêt : très fort. Pour un non-développeur, ce sont les étapes 3 et 4 de « Créer une livrée » qui bloquent.
- Effort : **2 lots** (G1 : `.sii`, `.tobj` et DDS, testés sur des fichiers fabriqués ; G2 : commande Rust et écran).
- Aucune lecture des fichiers du jeu.

### Option 2 — Gabarit exact « à plat » avec rechargement automatique

L'appli lit le masque et la texture du camion choisi dans l'installation du joueur. Elle les affiche à plat, avec la livrée du joueur en calque :

- opacité réglable ;
- contours des pièces, avec leurs noms (Porte, Toit, Déflecteur) ;
- état écrit « À jour / Fichier modifié / Surveillance active ».

Dès que le joueur enregistre dans son logiciel de dessin, l'aperçu se met à jour. L'appli surveille le seul fichier choisi et attend environ 300 ms que l'écriture soit finie.

Le gabarit exact peut aussi être exporté en PNG pour le joueur. Il est produit chez lui, à partir de son jeu : ce n'est pas une redistribution.

- Effort : **A0 + 3 lots** :
  - A1 : `.tobj`, décodage DXT/BC7, cache ;
  - A2 : commande Rust, protocole en lecture seule `tchlivree:`, CSP, contrat ;
  - A3 : écran.
- C'est aussi l'**alternative accessible** à la 3D, qu'un lecteur d'écran ne peut pas lire.

### Option 3 — Aperçu 3D simple (Volvo FH et Scania R d'abord)

L'appli lit le `.pmd` (variante, look) et le `.pmg` (maillage, UV, `alternate_uvset`), puis affiche le camion avec three.js (licence MIT) et applique la livrée.

- Vues prédéfinies : Avant, Arrière, Gauche, Droite, Dessus, 3/4.
- Clavier et souris.
- Fonds clair, sombre ou gris neutre.
- Plein écran et capture PNG.
- Pas d'animation automatique.

Si la version du modèle n'est pas reconnue, l'appli revient au gabarit à plat avec un message clair, sans planter.

- Effort : **+3 lots** après l'option 2.
- Fragile : le format `.pmg` existe déjà en trois versions (0x13 à 0x15) et peut changer à une mise à jour du jeu.

### Option 4 — « OpenIV complet » : **écartée par l'équipe**

Elle comprendrait les vrais matériaux SCS (flipflake, airbrush, reflets), toutes les cabines, châssis et accessoires, un explorateur d'archives et les sons. Effort de plus de 10 lots (plusieurs mois). Risques juridiques et de sécurité élevés. À ne pas envisager sans accord écrit de SCS.

## 4. Place dans l'appli et écran (ui-designer, ux-researcher)

- **Où** : dans Market → « Créer une livrée » (`#v-mk-create`), les étapes 3 et 4 deviennent des actions. Un écran à part s'ouvre avec « ← Créer une livrée » en haut et une seule question : « Ma livrée est-elle prête ? ».
- **Point bloquant** : le Market est une page « en préparation », masquée par défaut. La plupart des joueurs ne verraient pas l'outil. Deux choix pour Charles :
  - **(a)** sortir « Créer une livrée » du réglage « Pages en préparation » ;
  - **(b)** ajouter une tuile Outil « Atelier livrée », le Market restant un second accès.
  Proposition de l'ui-designer : (b).
- **Écran** : à gauche la zone d'aperçu, avec deux onglets « À plat | En 3D ». À droite, un panneau de 320 px, dans l'ordre du parcours : jeu, camion, cabine, pièces, fichier, état.
  - Le panneau passe sous l'aperçu quand la fenêtre fait moins de 900 px.
  - L'orange est réservé à « Choisir un fichier » et « Recharger ».
- **États** :
  - jeu introuvable : lien vers Paramètres → Jeu & plugin ;
  - camion d'un DLC non installé : grisé, jamais chargé ;
  - aucun fichier : peinture d'origine affichée, et une invitation à choisir son image ;
  - chargement : décrit en mots.
- **Accessibilité** :
  - la zone 3D est une image (`role="img"`) dont la description suit la vue ;
  - un contrôle écrit l'accompagne : pièces couvertes, non couvertes ou étirées, et résolution attendue ;
  - les changements d'état sont annoncés (`aria-live="polite"`).
- Le visualiseur est un **Outil**, pas un Mode : il n'a pas d'interrupteur.

## 5. Recommandation commune et désaccords

**Ordre recommandé (après le tour 2, les trois agents sont d'accord) :**

1. **Générateur de mod de livrée** (option 1, 2 lots). Il peut sortir tout de suite, car il n'a besoin d'aucun fichier du jeu.
2. **A0** : lecteur d'archives (textures du HashFS v2, GDeflate, plafonds de sécurité).
3. **Gabarit exact à plat, avec rechargement automatique dès ce lot** (option 2, A1 à A3).
4. **3D pour le Volvo FH et le Scania R seulement** (option 3), avec retour automatique au gabarit à plat. À décider après un usage réel des étapes 1 à 3 et l'avis de quelques créateurs.
5. **Plus tard** : sélecteur de camion qui garde la même texture et la même vue, charte d'entreprise, aperçu dans les fiches du Market (quand le serveur du Hub existera).

Total jusqu'à la 3D : **environ 9 à 10 lots**.

**Ce qui a changé après la concertation :**

- Le générateur de mod (idée de l'ux-researcher) passe **en premier**. Le desktop-app-engineer l'estime à 2 lots, sans risque de format.
- Le rechargement automatique entre **dès le premier écran**. L'ux-researcher l'a demandé, le desktop-app-engineer l'estime à environ un demi-lot.
- L'ui-designer a retiré son message « BC7 non pris en charge, réexporte en DXT5 » : le BC7 sera décodé dans le programme séparé, et le joueur fournira une PNG.
- Le Market étant masqué, l'ui-designer propose une tuile Outil en plus du lien depuis le Market.

**Désaccords restants (mineurs) :**

- **Comparaison côte à côte du FH et du R** : l'ux-researcher la veut, l'ui-designer la juge trop chargée pour un seul écran. Proposition : un simple sélecteur de camion qui garde la même texture et la même vue.
- **Bouton « Voir en 3D » sur une fiche du Market** : l'ux-researcher le repousse au lot « plus tard », puisque le Market attend le serveur.

## 6. Risques (code-reviewer)

**Élevés**

- **Décompression sans plafond.** `archive.js` appelle `inflateSync` sans limite et alloue la taille annoncée par l'en-tête. Un `.scs` piégé, par exemple dans un mod téléchargé, peut faire exploser la mémoire. **Ce risque existe déjà pour la carte.**
  - Parade : plafonds par entrée (taille annoncée, 64 Mo au plus) ; bornes vérifiées avant chaque lecture ; Node lancé avec une limite de mémoire et un délai, puis arrêté par Rust ; tests sur des archives malformées fabriquées.
- **Droits SCS.** L'EULA Steam n'a pas pu être lue (page en erreur) : **à vérifier**.
  - Le générateur n'écrit que les fichiers du joueur, jamais d'octets de `base.scs`.
  - Le cache reste local et n'est jamais envoyé au Market.
  - En cas de doute, écrire à SCS, comme le conseille la modération du forum.
- **Licences.**
  - Le programme séparé réutilise `tch-map/lecteur` (GPL-3) : il doit être en GPL-3 et rester un processus à part, comme la carte.
  - Traduire du code de ConverterPIX (LGPL-3), TruckLib (GPL-2) ou SCS Blender Tools (GPL-2) créerait une œuvre dérivée, et une GPL-2 « seule » est incompatible avec la GPL-3.
  - Parade : s'inspirer de la documentation des formats, sans traduire ligne à ligne, et vérifier les mentions « ou ultérieure ».

**Moyens**

- **Code tiers** (décodeur BC7, GDeflate, encodeur DXT5) : licence vérifiée, version figée, entrée dans `THIRD_PARTY_NOTICES.txt`.
- **Protocole `tchlivree:`** : l'adresse ne porte qu'un identifiant de la liste fermée et une empreinte. Rust reconstruit le chemin, le canonicalise et vérifie qu'il reste sous `<données>/Livrées/cache`.
- **Écriture dans `Documents/<jeu>/mod`** : nom nettoyé, création exclusive, fichier temporaire puis renommage, confirmation, jamais de lien symbolique suivi.
- **Maintenance** :
  - versions de `.pmg`, avec retour au gabarit à plat ;
  - tests uniquement sur des archives fabriquées, puisque le dépôt ne contient aucun fichier du jeu ;
  - un essai par Charles sous Windows à chaque version majeure du jeu.

**Faibles**

- **Surveillance de fichier** : rafales d'événements, fichier encore en cours d'écriture. Parade : attente, contrôle de taille stable, un seul observateur.
- **Marques Volvo et Scania** : pas de logo dans les images promotionnelles.
- **Gabarits communautaires** : ils n'ont pas de licence, donc on ne les intègre jamais ; on met seulement un lien.

## 7. Licences en bref

| Élément | Licence | Usage prévu |
|---|---|---|
| three.js | MIT | Affichage 3D (option 3), fourni en fichier local. |
| Babylon.js | Apache-2.0 | Alternative possible, non retenue (three.js est plus léger et déjà courant). |
| SCS Blender Tools | GPL-2 | Documentation du format seulement. |
| ConverterPIX | LGPL-3 | Documentation des formats `.pmg` / `.pmd` / `.tobj` seulement. Non lié, non traduit. |
| TruckLib | GPL-2 | Documentation seulement. |
| Conversion Tools officiels SCS | Non précisée | Non utilisés. |
| Gabarits communautaires (forum SCS) | Aucune indiquée | Jamais intégrés, seulement un lien. |
| `tch-map/lecteur` | GPL-3 (existant) | Réutilisé dans le programme séparé, lui aussi en GPL-3. |

## 8. Prérequis et conditions avant de coder

1. **Charles valide le périmètre** :
   - l'ordre recommandé ;
   - l'écriture dans `Documents/<jeu>/mod` ;
   - la place de l'outil (Market masqué : tuile Outil ou sortie du réglage « Pages en préparation ») ;
   - la règle « aucun octet du jeu dans un fichier écrit ».
2. **Licences vérifiées et notées** :
   - EULA SCS, ou réponse écrite de SCS ;
   - mention « GPL-2 ou ultérieure » pour TruckLib et Blender Tools ;
   - licences des décodeurs BC7 et GDeflate ;
   - entrées prévues dans `THIRD_PARTY_NOTICES.txt`.
3. **Contrat de sécurité écrit avant A0** : plafonds, délai du processus, liste fermée des camions, protocole canonicalisé, création exclusive du mod, tests sur archives malformées.
4. Pour l'option 3 : le besoin est confirmé auprès de quelques créateurs, et Charles fait un essai sous Windows avec ETS2 installé.

## 9. Autres idées proposées par l'équipe

- **Charte d'entreprise** : logo, couleurs et nom saisis une fois, puis proposés pour chaque modèle. Intérêt fort pour les entreprises virtuelles, effort élevé.
- **Vérification des mods de livrée installés** : texture manquante, camion qui n'existe plus après une mise à jour. S'appuie sur l'analyse des mods existante. Effort faible à moyen.
- **Aperçu des livrées dans les fiches du Market**, quand le serveur du Hub existera.
- **Hors sujet mais constaté** : les étiquettes « ÉTAPE » de `#v-mk-create` sont en orange alors qu'elles ne sont pas des actions (`REFONTE-INTERFACE.md`). Constat seulement, rien n'est changé.

## Sources

- [SCS Blender Tools (GitHub, GPL-2)](https://github.com/SCSSoftware/BlenderTools)
- [Conversion Tools — wiki de modding SCS](https://modding.scssoft.com/wiki/Documentation/Tools/Conversion_Tools)
- [ConverterPIX (GitHub, LGPL-3)](https://github.com/mwl4/ConverterPIX)
- [TruckLib (GitHub, GPL-2)](https://github.com/sk-zk/TruckLib)
- [Supported model types — wiki SCS](https://modding.scssoft.com/wiki/Documentation/Tools/SCS_Blender_Tools/Supported_model_types)
- [accessory_paint_job_data — wiki SCS](https://modding.scssoft.com/wiki/Documentation/Engine/Units/accessory_paint_job_data)
- [Complete pack of truck & trailer templates — forum SCS](https://forum.scssoft.com/viewtopic.php?p=1152034) et [page récente du fil](https://forum.scssoft.com/viewtopic.php?p=2140367)
- [Discussion sur les restrictions des mods et du contenu Steam — forum SCS](https://forum.scssoft.com/viewtopic.php?p=1510345)
- [EULA Steam d'ETS2 (page en erreur le 9 décembre 2026)](https://store.steampowered.com/eula/227300_eula_0)
- [three.js (GitHub, MIT)](https://github.com/mrdoob/three.js), [DDSLoader](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/loaders/DDSLoader.js)
- [Babylon.js (GitHub, Apache-2.0)](https://github.com/BabylonJS/Babylon.js)
- [OpenIV (gta5-mods.com)](https://www.gta5-mods.com/tools/openiv)
