# Truck & Coach Hub — Télécommande (plugin Stream Deck)

Plugin **gratuit et autonome** : les commandes d'ETS2 et d'ATS sur les touches d'un Stream Deck, comme une grosse télécommande à côté du volant. Il envoie **les touches de ton propre profil** : rien à régler si ton profil a une touche clavier pour la commande. Il ne demande aucun autre logiciel (Truck & Coach Hub Diamond n'est pas nécessaire).

## Installer et essayer

1. Double-cliquer sur `dist/fr.truckcoachhub.telecommande.streamDeckPlugin`. L'application Stream Deck (7.1 ou plus) l'installe, avec le profil **« Camion 15 touches »** pour le Stream Deck 15 touches (MK.1 / MK.2).
2. Choisir ce profil dans l'application Stream Deck. Sur un autre modèle, glisser les commandes de la catégorie **Truck & Coach Hub — Télécommande** sur les touches.
3. Lancer le jeu et le garder au premier plan : chaque appui envoie la touche réglée dans ton profil du jeu.

Commandes du lot 1 (une par touche du profil 15 touches) :

| | | | | |
|---|---|---|---|---|
| Clignotant gauche | Warnings | Clignotant droit | Feux | Pleins phares |
| Contact | Moteur | Frein de parc | Régulateur | Frein moteur (maintenu) |
| Essuie-glaces | Essieu relevable | Blocage de différentiel | Carte | Klaxon (maintenu) |

« Maintenu » : la touche reste enfoncée dans le jeu tant que tu appuies (relâchée d'office au bout de 10 s).

## Ce que dit une touche

| En bas de la touche | Que faire |
|---|---|
| rien | prête |
| « Non réglée » (gris) | ton profil n'a pas de touche clavier pour cette commande (par exemple réglée seulement sur le volant). Règle-en une dans le jeu (Options → Commandes), ou choisis une **touche de secours** : clic sur la touche dans l'application Stream Deck, en bas. |
| nom d'une touche (« Maj+K ») | la touche de secours sera utilisée |
| « ! Jeu pas devant » (jaune, 2 s) | l'appui a été refusé : le jeu n'était pas la fenêtre au premier plan |
| « Jeu en admin » | le jeu tourne en administrateur : Windows bloque les touches. Relance le jeu normalement. |
| « Profil absent » / « Profil illisible » | aucun profil trouvé dans Documents, ou fichier de commandes illisible ; la touche de secours marche quand même |
| « Aide arrêtée » | le petit programme du plugin (`tch-touches.exe`) ne tourne pas : un antivirus l'a peut-être bloqué |

Règles : un appui = une touche, jamais de macro ni d'automatisme (pas de multi-action). Les fichiers du jeu ne sont jamais modifiés : le plugin lit seulement le `controls.sii` du profil le plus récent.

## Comment ça marche

- `bin/plugin.js` (Node, SDK officiel d'Elgato `@elgato/streamdeck`, licence MIT) affiche les touches et lance `bin/tch-touches.exe`.
- `tch-touches.exe` (Rust, dossier `aide/`) reçoit une ligne JSON par appui sur son entrée standard : pas de port, pas de fichier, aucun autre programme ne peut lui parler. Il vérifie que `eurotrucks2.exe` ou `amtrucks.exe` est au premier plan, lit la touche dans le `controls.sii` du profil (relu quand il change), puis l'envoie par `SendInput` en code matériel (juste en AZERTY comme en QWERTY).

## Développer

Dans ce dossier : `npm install`, puis
- `npm run aide` : construit `tch-touches.exe` (Rust, CRT statique) dans `bin/` ;
- `npm run build` : manifeste, icônes, profil 15 touches, `bin/plugin.js` ;
- `npm test` ; `npm run validate` ;
- `npm run pack` : les trois, puis le fichier d'installation dans `dist/`.

Tests Rust du programme d'aide : `cargo test` dans `aide/`. Aucun code GPL ; aucune image du jeu.
