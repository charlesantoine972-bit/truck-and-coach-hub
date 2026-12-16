# Images officielles du jeu dans l'appli — PROPOSITION

Étude du 11 décembre 2026 (demande de Charles). **Rien n'est codé, rien n'est décidé.** Relevé fait en lecture seule sur `D:\ETS2 - copie` (jeu 1.62.3.3). ATS n'est pas installé.

## 1. Ce que contient le jeu

Les images sont dans les archives `.scs`, sous `material/ui/` (fichiers `.tobj`, textures rangées avec eux). Formats rencontrés sur les images converties : BC1, BGRA / BGRX (8 bits) et un canal seul. Les captures PNG sont sur le PC, dans `verif/images-jeu/` du dossier de travail `images-jeu-cf07b1` (ignoré par git) ; Les planches des gros dossiers (chargement, ferries, accessoires, entreprises, cargaisons, menu, carte, plaques) ne montrent qu’un échantillon ; les nombres du tableau sont les totaux des archives. `inventaire.txt` y liste chaque image convertie (chemin, archive, format, taille).

| Image | Chemin dans le jeu (`material/ui/…`) | Archive | Format, taille | Nombre | Capture |
|---|---|---|---|---|---|
| Logo ETS2 | `logo/ets2_logo` | `base.scs` | BGRA 1024×512 | 1 | `logo_ets2_logo.png` |
| Petit logo « ET2 » (+ version grise) | `logo/et_small`, `et_small_grayscale` | `base.scs` | BGRA 256×256 | 2 | `logo_et_small.png` |
| Logo SCS, logo de chargement | `logo/scs`, `loading/logo` | `base.scs` | BGRA (chargement : 512×256) | 2 | `logo_scs.png`, `loading_logo.png` |
| Icône du jeu | `bin/win_x64/eurotrucks2.exe` (hors archive) | — | icône 256×256 | 1 | `icone-eurotrucks2.png` |
| Fonds du lanceur : camions sur fond noir (DAF, Iveco, MAN, Mercedes, Renault, Scania, Volvo) | `launcher/backgrounds/launcher_ets2_01…14` | `base.scs` | BC1 4096×2048 | 14 | `planche-fonds-lanceur.png` |
| Images de chargement : paysages du jeu | `loading/bar_pics/*` | `base.scs`, DLC | BC1 1920×680 | 145 | `planche-chargement.png` |
| Images des ferries | `loading/ferry/*` | `base.scs`… | BC1 1920×680 | 13 | `planche-ferry.png` |
| Bannières des DLC (cartes, cargaisons, remorques, camions, cars) | `dlc/dlc_*` | chaque DLC | BGRX 350×130 | 30 | `planche-dlc.png` |
| Pastilles des paquets | `packages/*` | chaque DLC | BGRA 32×32 | 100 | `planche-dlc-pastilles.png` |
| Icônes des catégories de DLC | `dlc_browser/*` | `base.scs` | petites icônes | 9 | `planche-dlc-categories.png` |
| Icônes des accessoires | `accessory/<emplacement>/*` | `base_vehicle.scs`, DLC | le plus souvent BGRA 256×64 | 1 230 | `planche-accessoires.png` (échantillon) |
| Icônes des emplacements (atelier du jeu) | `truck_config/*`, `truck_service/*` | `base.scs` | 64×64 et autres | 42 + 21 | `planche-emplacements.png`, `planche-atelier-service.png` |
| Logos des marques (camions, cars, remorques) | `brand_logo/`, `bus_brand_logo/`, `trailer_brand_logo/` | `base.scs`… | blancs sur transparent | 23 | `planche-marques.png` |
| Logos de société du joueur | `player_logo/logo_0…15` | `base.scs` | — | 16 | `planche-logos-societe-joueur.png` |
| Logos des entreprises du jeu | `company/small/*` | `base.scs`, DLC | — | 269 | `planche-logos-entreprises-du-jeu.png` |
| Icônes de cargaisons, de menu, de carte ; plaques | `cargo_icons/`, `link/`, `map/`, `lp/<pays>/` | divers | — | 416 / 122 / 53 / 97 (France) | `planche-cargaisons.png`, `-menu`, `-carte`, `-lp-france` |

Les 30 bannières couvrent les DLC « à contenu » ; les drapeaux, peintures et autres n'ont que la pastille 32×32.

**À savoir :** certaines icônes (une partie de `truck_config`, `dlc_browser`, quelques logos de société) sont des **masques** rouge / vert / bleu : le jeu les colore à l'affichage. Il faudrait les recolorer avec les couleurs de l'appli.

## 2. Emplacements possibles

L’Atelier peut évoluer, mais son interface du 10 décembre est dite « figée » au Bloc 2 : si A ou B y ajoute des images, le « oui » de Charles vaut aussi pour cela.

« Gelé » = règle « Gel de l'existant » : tout ce qui existait avant le 10 décembre ne bouge que sur consigne de Charles.

| | Emplacement dans l'appli | Image du jeu | Gelé ? | Repli sans jeu |
|---|---|---|---|---|
| **A** | Atelier livrée : choix « Cabine ou accessoire », panneau des accessoires (vue 3D) | icônes des accessoires et des emplacements | **non** | le nom seul, comme aujourd'hui |
| **B** | Atelier livrée : choix du véhicule | logo de la marque | **non** | le nom seul |
| **C** | Catalogue du jeu (DLC, accessoires) — page pas encore dans l'appli, emplacement à décider (lot 4.5) | bannières et pastilles des DLC, icônes de catégories et d'accessoires | **non** (nouvel espace) ; **oui** si placé dans Accueil, Entreprise ou l'Espace ETS2 | nom officiel du DLC |
| **D** | Écran « Choisis ton jeu », grande carte ETS2 | fond du lanceur ou paysage de chargement, logo ETS2 | **oui** | l'illustration actuelle |
| **E** | Accueil : bandeau du jeu | paysage de chargement, logo ETS2 | **oui** (Accueil) | l'illustration actuelle |
| **F** | Pastille du jeu (barre latérale / en-tête) | icône du jeu ou petit logo ET2 | **oui** | le texte / logo T&C actuel |
| **G** | Entreprise : flotte, camion du chauffeur | logo de la marque | **oui** (Entreprise) | le nom de la marque |
| **H** | Espace ETS2 : Profil, Camion, Remorque, Car | logo de société, logos des marques, icônes d'accessoires | **oui** (Espace ETS2) | le texte actuel |

Écartés pour l'instant : logos des entreprises du jeu, icônes de menu, de carte, de cargaisons, plaques (aucun emplacement évident aujourd'hui, ou cela changerait la direction artistique de l'appli).

Recommandation : commencer par **A** (la demande la plus directe pour les accessoires, dans un espace libre ; B est petit et peut l’accompagner), puis **C** quand la page sera décidée ; **D** est le plus visible, avec un accord explicite.

## 3. Comment les afficher, sans rien redistribuer

- **Lues à l'exécution dans le jeu du joueur.** Rien dans le dépôt, l'installeur ni les mises à jour ; aucun envoi en ligne.
- Le lecteur Rust `tch-catalogue` (branche `claude/bloc4-jeu-eb859a`) lit déjà les archives et donne le chemin de l'icône de chaque accessoire, mais **pas les textures** (types « image » ignorés, `hashfs.rs`). Il faudrait y ajouter : la lecture de ces entrées, la décompression GDeflate, la conversion BC1 / BGRA en PNG. Rien de tout cela ne demande de code GPL : le lecteur de textures de la vue 3D (`tch-livree/`, GPL-3, branche `claude/vue-3d-ab8446`) n'est **pas** à recopier ; la référence est le décodeur de Microsoft DirectStorage (MIT / Apache).
- L'icône de l'`.exe` se lit avec une fonction Windows, à part.
- Cache : en mémoire, ou dans le dossier local de l'appli lié à la version du jeu (à décider) ; jamais dans l'installeur.
- **Repli** : jeu introuvable, image absente ou illisible → l'affichage actuel, sans message d'erreur ni cadre vide.
- La fenêtre d'ouverture ne doit pas attendre les images : elles arrivent après.
- Dessins propriétaires (SCS Software, marques des constructeurs) : les montrer chez le joueur depuis ses fichiers, oui ; les mettre dans des visuels publiés (page de téléchargement, annonce), non sans vérifier leurs conditions.

## 4. À refaire quand ATS sera installé

Aujourd'hui seul le dossier `bin` d'ATS existe sur ce PC. Après installation : refaire ce relevé (logo ATS, fonds du lanceur, paysages, bannières des DLC américains, marques américaines), vérifier les noms de dossiers et les formats, remplir la carte ATS et les mêmes emplacements. Prévoir le lecteur pour les deux jeux dès le départ ; les chemins `ets2_…` ne sont pas à supposer pour ATS.

## 5. Décision demandée à Charles

Quels emplacements : **A, B, C, D, E, F, G, H** ? Pour D à H (gelés), un « oui » explicite est nécessaire, lettre par lettre.
