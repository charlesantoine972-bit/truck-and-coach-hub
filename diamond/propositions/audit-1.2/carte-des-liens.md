# Carte des liens (robot, 9 décembre 2026)

Robot Playwright : chaque élément cliquable visible de chaque page de `app/index.html`, sans le pont Tauri (les boutons qui appellent `window.tel` n'ont pas d'effet visible ici). Limites : le Market a été parcouru sans la marque `data-edition="diamond"` ; deux cartes du Market mal retrouvées par le robot (vérifiées à la main). Vérifications et corrections : `plan-1.2.md` § 2.

| Zone | Élément | Fichier:ligne | Mène à (depuis) | Effet |
|---|---|---|---|---|
| barre globale | railLogo | app/index.html:64 | choix du jeu (depuis 25 pages) |  |
| barre globale | Game [rail=game] | app/index.html:62 | choix du jeu (depuis 1 page: choix du jeu); mk-discover (depuis 6 pages); accueil (depuis 1 page: support) |  |
| barre globale | News [rail=news] | app/index.html:62 | news (depuis 8 pages) |  |
| barre globale | Map [rail=map] | app/index.html:62 | cartePerso (depuis 8 pages) |  |
| barre globale | Settings [rail=settings] | app/index.html:62 | reglages (general) (depuis 1 page: choix du jeu); reglages (maj) (depuis 6 pages); reglages (avance) (depuis 1 page: mk-item:gps) |  |
| barre globale | Support [rail=support] | app/index.html:62 | support (depuis 8 pages) |  |
| choix du jeu | Jeu actif EUROPE Euro Truck Simulator 2  [game=ets2] | généré (JS) | accueil (depuis 1 page: choix du jeu) |  |
| choix du jeu | Jeu actif AMÉRIQUE DU NORD American Truc [game=ats] | généré (JS) | accueil (depuis 1 page: choix du jeu) |  |
| choix du jeu | lNewsClose | app/index.html:137 | choix du jeu (depuis 1 page: choix du jeu) |  |
| choix du jeu | lNewsAll | app/index.html:140 | reglages (maj) (depuis 1 page: choix du jeu) |  |
| choix du jeu | lNewsOk | app/index.html:140 | choix du jeu (depuis 1 page: choix du jeu) | aucun effet visible sans le pont |
| choix du jeu | lfNotes | app/index.html:144 | reglages (maj) (depuis 1 page: choix du jeu) |  |
| choix du jeu | lfAbout | app/index.html:146 | support (depuis 1 page: choix du jeu) |  |
| menu | navToggle | app/index.html:168 | at-saves (depuis 1 page: at-saves); at-mods (depuis 1 page: at-mods); at-profil (depuis 1 page: at-profil); at-carriere (depuis 1 page: at-carriere); at-coach (depuis 1 page: at-coach); at-remorque (depuis 1 page: at-remorque); at-camion (depuis 1 page: at-camion); at-jeu (depuis 1 page: at-jeu); news (depuis 1 page: news); modes (depuis 1 page: modes); hud (depuis 1 page: hud); accueil (depuis 1 page: accueil); entreprise (depuis 1 page: entreprise); flotte (depuis 1 page: flotte); garages (depuis 1 page: garages); finances (depuis 1 page: finances); telemetrie (depuis 1 page: telemetrie); feuilleRoute (depuis 1 page: feuilleRoute); cartePerso (depuis 1 page: cartePerso); tablette (depuis 1 page: tablette) |  |
| menu | spaceTitleBtn | app/index.html:172 | liste des espaces (depuis 20 pages) |  |
| menu | Sauvegardes [view=at-saves] | app/index.html:219 | at-saves (depuis 4 pages) |  |
| menu | Mods [view=at-mods] | app/index.html:220 | at-mods (depuis 4 pages) |  |
| menu | Jeu [view=at-jeu] | app/index.html:78 | at-jeu (depuis 4 pages) |  |
| menu | Profil [view=at-profil] | app/index.html:88 | at-profil (depuis 4 pages) |  |
| menu | navOptBtn | app/index.html:232 | reglages (jeu) (depuis 14 pages); reglages (hud) (depuis 6 pages) |  |
| menu | brandBtn | app/index.html:237 | choix du jeu (depuis 20 pages) |  |
| page | atAnalyzeAll | app/index.html:250 | at-saves (depuis 1 page: at-saves) | aucun effet visible sans le pont |
| page | atRefresh | app/index.html:250 | at-saves (depuis 1 page: at-saves) | aucun effet visible sans le pont |
| page | atOpenFolder | app/index.html:250 | at-saves (depuis 1 page: at-saves) | aucun effet visible sans le pont |
| page | Tous [f=tous] | app/index.html:260 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| page | À vérifier [f=verifier] | app/index.html:260 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| page | Actifs [f=actifs] | app/index.html:260 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| page | Utilisés par ta sauvegarde [f=sauvegarde] | app/index.html:260 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| page | modsDossier | app/index.html:261 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| page | modsAnalyser | app/index.html:261 | at-mods (depuis 1 page: at-mods) | aucun effet visible sans le pont |
| menu | Carrière [view=at-carriere] | app/index.html:225 | at-carriere (depuis 4 pages) |  |
| menu | Camions [view=at-camion] | app/index.html:215 | at-camion (depuis 4 pages) |  |
| menu | Remorques [view=at-remorque] | app/index.html:227 | at-remorque (depuis 4 pages) |  |
| menu | Road Trip Tools [view=at-coach] | généré (JS) | at-coach (depuis 4 pages) |  |
| page | mkCreateRetour | app/index.html:327 | mk-discover (depuis 1 page: mk-create) |  |
| page | Ouvrir mon dossier de mods [link=mods] | app/index.html:337 | mk-create (depuis 1 page: mk-create) | aucun effet visible sans le pont |
| page | Tout 2 [cat=all] | généré (JS) | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Modules du Hub 2 [cat=modules] | généré (JS) | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Camions 0 [cat=trucks] | généré (JS) | mk-discover (depuis 1 page: mk-discover) |  |
| page | Cars & bus 0 [cat=cars] | généré (JS) | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Tous [e=tous] | app/index.html:260 | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Installés [e=installes] | app/index.html:353 | mk-discover (depuis 1 page: mk-discover) |  |
| page | Mises à jour [e=maj] | app/index.html:80 | mk-discover (depuis 1 page: mk-discover) |  |
| page | Tous [g=all] | app/index.html:260 | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | ETS2 [g=ETS2] | app/index.html:78 | mk-discover (depuis 1 page: mk-discover) |  |
| page | ATS [g=ATS] | app/index.html:78 | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Tablette in-game [mkItem=tablette] | app/index.html:992 | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | Mini-GPS [mkItem=gps] | généré (JS) | mk-discover (depuis 1 page: mk-discover) | aucun effet visible sans le pont |
| page | mkCreer | app/index.html:358 | mk-create (depuis 1 page: mk-discover) |  |
| page | Voir l'aperçu [mkItem=tablette] | généré (JS) | mk-item:tablette (depuis 1 page: mk-news) |  |
| page | Voir l'aperçu [mkItem=gps] | généré (JS) | mk-item:gps (depuis 1 page: mk-news) |  |
| menu | Accueil [view=accueil] | app/index.html:186 | accueil (depuis 6 pages) |  |
| menu | Carte [view=cartePerso] | app/index.html:69 | cartePerso (depuis 6 pages) |  |
| menu | Modes de jeu [view=modes] | app/index.html:188 | modes (depuis 6 pages) |  |
| menu | Actus [view=news railVue=game] | app/index.html:189 | news (depuis 6 pages) |  |
| menu | Aide [view=support railVue=game] | app/index.html:71 | support (depuis 6 pages) |  |
| menu | navEntBtn | app/index.html:193 | entreprise (depuis 6 pages) |  |
| page | ETS2 [news=ets2] | app/index.html:78 | news (depuis 1 page: news) | aucun effet visible sans le pont |
| page | ATS [news=ats] | app/index.html:78 | news (depuis 1 page: news) |  |
| page | L’appli [news=app] | app/index.html:372 | news (depuis 1 page: news) |  |
| page | supHelp | app/index.html:383 | reglages (aide) (depuis 1 page: support) |  |
| page | Ouvrir les signalements GitHub [] | app/index.html:386 | ouvre https://github.com/charlesantoine972-bit/truck-and-coach-hub (depuis 1 page: support) |  |
| page | supNotes | app/index.html:389 | reglages (maj) (depuis 1 page: support) |  |
| page | Détails [details=realiste] | app/index.html:154 | fenêtre Détails (depuis 1 page: modes) |  |
| page | hudPersonnaliser | app/index.html:409 | hud (depuis 1 page: modes) |  |
| page | Détails [details=eco] | app/index.html:154 | fenêtre Détails (depuis 1 page: modes) |  |
| page | Détails [details=confort] | app/index.html:154 | fenêtre Détails (depuis 1 page: modes) |  |
| page | Détails [details=annonces] | app/index.html:154 | fenêtre Détails (depuis 1 page: modes) |  |
| page | Détails [details=carriere] | app/index.html:154 | fenêtre Détails (depuis 1 page: modes) |  |
| page | hudRetourModes | app/index.html:416 | modes (depuis 1 page: hud) |  |
| page | hudOpenOptions | app/index.html:419 | reglages (hud) (depuis 1 page: hud) |  |
| page | Ouvrir la tuile HUD [versTuileHud=] | app/index.html:420 | modes (depuis 2 pages) |  |
| page | hudTestTruck | app/index.html:424 | hud (depuis 1 page: hud) |  |
| page | hudTestBus | app/index.html:435 | hud (depuis 1 page: hud) |  |
| page | btnLaunch | app/index.html:531 | accueil (depuis 1 page: accueil) | aucun effet visible sans le pont |
| page | lnkAts | app/index.html:532 | accueil (depuis 1 page: accueil) |  |
| page | TruckersMP [link=truckersmp] | app/index.html:539 | accueil (depuis 1 page: accueil) |  |
| page | Trucky [link=trucky] | app/index.html:540 | accueil (depuis 1 page: accueil) | aucun effet visible sans le pont |
| page | TrucksBook [link=trucksbook] | app/index.html:541 | accueil (depuis 1 page: accueil) | aucun effet visible sans le pont |
| page | HaulMP Nouveau [link=haulmp] | généré (JS) | accueil (depuis 1 page: accueil) | aucun effet visible sans le pont |
| page | Dossier des mods [link=mods] | app/index.html:543 | accueil (depuis 1 page: accueil) | aucun effet visible sans le pont |
| page | Guide de démarrage rapide [] | app/index.html:546 | accueil (depuis 1 page: accueil) |  |
| menu | entBack | app/index.html:197 | accueil (depuis 6 pages) |  |
| menu | Vue d’ensemble [view=entreprise] | app/index.html:199 | entreprise (depuis 6 pages) |  |
| menu | Feuille de route [view=feuilleRoute] | app/index.html:200 | feuilleRoute (depuis 6 pages) |  |
| menu | Flotte & chauffeurs [view=flotte] | app/index.html:560 | flotte (depuis 6 pages) |  |
| menu | Garages [view=garages] | app/index.html:202 | garages (depuis 6 pages) |  |
| menu | Finances [view=finances] | app/index.html:203 | finances (depuis 6 pages) |  |
| menu | Suivi de flotte [view=telemetrie] | app/index.html:204 | telemetrie (depuis 6 pages) |  |
| page | Camion [tt=truck] | app/index.html:215 | telemetrie (depuis 1 page: telemetrie) | aucun effet visible sans le pont |
| page | Road Trip [tt=bus] | app/index.html:842 | telemetrie (depuis 1 page: telemetrie) |  |
| page | waitOpenPlugin | app/index.html:589 | reglages (jeu) (depuis 1 page: telemetrie) |  |
| page | frTab-trajets | app/index.html:715 | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | frTab-calendrier | app/index.html:716 | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | frTab-semaine | app/index.html:717 | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | frTab-mois | app/index.html:718 | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | frTab-depenses | app/index.html:719 | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | Tous 0 [rt=all] | généré (JS) | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | Camion 0 [rt=truck] | généré (JS) | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | Road Trip 0 [rt=bus] | généré (JS) | feuilleRoute (depuis 1 page: feuilleRoute) | aucun effet visible sans le pont |
| page | contentScan | app/index.html:944 | cartePerso (depuis 1 page: cartePerso) |  |
| page | Zoom in [] | généré (JS) | cartePerso (depuis 1 page: cartePerso) |  |
| page | Zoom out [] | généré (JS) | cartePerso (depuis 1 page: cartePerso) |  |
| page | mapFollow | app/index.html:954 | cartePerso (depuis 1 page: cartePerso) |  |
| page | Générateur TsMap [] | app/index.html:979 | ouvre https://github.com/dariowouters/ts-map (depuis 1 page: cartePerso) |  |
| page | mapImport | app/index.html:980 | cartePerso (depuis 1 page: cartePerso) |  |
| page | mapClear | app/index.html:983 | cartePerso (depuis 1 page: cartePerso) | aucun effet visible sans le pont |
| barre globale | Retour [srail=back] | app/index.html:75 | accueil (depuis 17 pages) |  |
| barre globale | Appli [srail=appli] | app/index.html:77 | reglages (general) (depuis 17 pages) |  |
| barre globale | Jeu [srail=jeu] | app/index.html:78 | reglages (jeu) (depuis 17 pages) |  |
| barre globale | Liens [srail=connexions] | app/index.html:79 | reglages (integrations) (depuis 17 pages) |  |
| barre globale | Données [srail=donnees] | app/index.html:80 | reglages (maj) (depuis 17 pages) |  |
| barre globale | Aide [srail=aide] | app/index.html:71 | reglages (aide) (depuis 17 pages) |  |
| menu | Général [oc=general] | app/index.html:77 | reglages (general) (depuis 8 pages) |  |
| menu | Interface [oc=affichage] | app/index.html:77 | reglages (affichage) (depuis 8 pages) |  |
| menu | Accessibilité [oc=acces] | app/index.html:77 | reglages (acces) (depuis 8 pages) |  |
| menu | Notifications [oc=notifs] | app/index.html:77 | reglages (notifs) (depuis 8 pages) |  |
| menu | Raccourcis clavier [oc=raccourcis] | généré (JS) | reglages (raccourcis) (depuis 8 pages) |  |
| menu | Langue & région [oc=langue] | généré (JS) | reglages (langue) (depuis 8 pages) |  |
| menu | Audio [oc=audio] | app/index.html:77 | reglages (audio) (depuis 8 pages) |  |
| menu | Conduite [oc=conduite] | app/index.html:597 | reglages (conduite) (depuis 3 pages) |  |
| menu | Jeu & plugin [oc=jeu] | généré (JS) | reglages (jeu) (depuis 3 pages) |  |
| menu | HUD [oc=hud] | app/index.html:78 | reglages (hud) (depuis 3 pages) |  |
| page | optCopyGame | app/index.html:762 | confirmation « Copier les réglages de ETS2 ? » (depuis 3 pages) |  |
| page | km, km/h, L [units=metric] | app/index.html:779 | reglages (conduite) (depuis 1 page: Paramètres → conduite) |  |
| page | mi, mph, gal [units=imperial] | app/index.html:779 | reglages (conduite) (depuis 1 page: Paramètres → conduite) |  |
| page | btnSave | app/index.html:785 | reglages (conduite) (depuis 1 page: Paramètres → conduite) | aucun effet visible sans le pont |
| page | btnInstall | app/index.html:792 | reglages (jeu) (depuis 1 page: Paramètres → jeu) | aucun effet visible sans le pont |
| page | btnChoose | app/index.html:792 | reglages (jeu) (depuis 1 page: Paramètres → jeu) | aucun effet visible sans le pont |
| page | Route [hbox=route] | app/index.html:200 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Livraison [hbox=livraison] | app/index.html:616 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Marchandise [hbox=cargo] | généré (JS) | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Carburant [hbox=carburant] | app/index.html:1009 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Pause [hbox=pause] | app/index.html:699 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Véhicule [hbox=vehicule] | généré (JS) | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Mode [hbox=mode] | app/index.html:73 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | Petit [hscale=80] | app/index.html:805 | reglages (hud) (depuis 2 pages) |  |
| page | Normal [hscale=100] | app/index.html:805 | reglages (hud) (depuis 2 pages) |  |
| page | Grand [hscale=120] | app/index.html:805 | reglages (hud) (depuis 2 pages) |  |
| page | En haut [hpos=haut] | app/index.html:806 | reglages (hud) (depuis 1 page: Paramètres → hud) | aucun effet visible sans le pont |
| page | En bas [hpos=bas] | app/index.html:806 | reglages (hud) (depuis 1 page: Paramètres → hud) |  |
| page | 60 % [hop=60] | app/index.html:807 | reglages (hud) (depuis 2 pages) |  |
| page | 82 % [hop=82] | app/index.html:807 | reglages (hud) (depuis 2 pages) |  |
| page | 95 % [hop=95] | app/index.html:807 | reglages (hud) (depuis 2 pages) |  |
| page | Système [themeBtn=systeme] | app/index.html:820 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Sombre [themeBtn=sombre] | app/index.html:820 | reglages (affichage) (depuis 1 page: Paramètres → affichage) |  |
| page | Clair [themeBtn=clair] | app/index.html:820 | reglages (affichage) (depuis 1 page: Paramètres → affichage) |  |
| page | Orange ambre (par défaut) [accentBtn=defaut] | app/index.html:822 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Vert menthe [accentBtn=#4FD1A5] | app/index.html:823 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Turquoise [accentBtn=#3CC8D8] | app/index.html:824 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Bleu [accentBtn=#5B8CFF] | app/index.html:825 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Violet lavande [accentBtn=#A78BFA] | app/index.html:826 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Rose [accentBtn=#F472B6] | app/index.html:827 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Rouge corail [accentBtn=#FF6B5B] | app/index.html:828 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Jaune [accentBtn=#E7B655] | app/index.html:829 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Normale [zoomBtn=100] | app/index.html:835 | reglages (affichage) (depuis 1 page: Paramètres → affichage) | aucun effet visible sans le pont |
| page | Grande [zoomBtn=115] | app/index.html:835 | reglages (affichage) (depuis 1 page: Paramètres → affichage) |  |
| page | Très grande [zoomBtn=130] | app/index.html:835 | reglages (affichage) (depuis 1 page: Paramètres → affichage) |  |
| page | Standard [visionBtn=normale] | app/index.html:850 | reglages (acces) (depuis 1 page: Paramètres → acces) | aucun effet visible sans le pont |
| page | Rouge-vert [visionBtn=rg] | app/index.html:850 | reglages (acces) (depuis 1 page: Paramètres → acces) |  |
| page | Bleu-jaune [visionBtn=by] | app/index.html:850 | reglages (acces) (depuis 1 page: Paramètres → acces) |  |
| page | Envoyer un essai [] | généré (JS) | reglages (notifs) (depuis 1 page: Paramètres → notifs) |  |
| page | Modifier : Rechercher un réglage [] | généré (JS) | reglages (raccourcis) (depuis 1 page: Paramètres → raccourcis) |  |
| page | Modifier : Changer de jeu [] | généré (JS) | reglages (raccourcis) (depuis 1 page: Paramètres → raccourcis) |  |
| page | Modifier : Ouvrir la carte [] | généré (JS) | reglages (raccourcis) (depuis 1 page: Paramètres → raccourcis) |  |
| page | Réinitialiser [] | généré (JS) | reglages (raccourcis) (depuis 1 page: Paramètres → raccourcis) |  |
| page | 24 h [v=24] | généré (JS) | reglages (langue) (depuis 1 page: Paramètres → langue) |  |
| page | 12 h [v=12] | généré (JS) | reglages (langue) (depuis 1 page: Paramètres → langue) |  |
| page | Écouter [] | généré (JS) | reglages (audio) (depuis 1 page: Paramètres → audio) | aucun effet visible sans le pont |
| menu | Steam & Discord [oc=integrations] | généré (JS) | reglages (integrations) (depuis 1 page: Paramètres → integrations) | aucun effet visible sans le pont |
| page | btnSteamClear | app/index.html:863 | reglages (integrations) (depuis 1 page: Paramètres → integrations) | aucun effet visible sans le pont |
| page | btnSteamTest | app/index.html:863 | reglages (integrations) (depuis 1 page: Paramètres → integrations) | aucun effet visible sans le pont |
| page | btnDiscordTest | app/index.html:867 | reglages (integrations) (depuis 1 page: Paramètres → integrations) | aucun effet visible sans le pont |
| menu | Données & confidentialité [oc=donnees] | généré (JS) | reglages (donnees) (depuis 3 pages) |  |
| menu | Gestion [oc=gestion] | app/index.html:840 | reglages (gestion) (depuis 3 pages) |  |
| menu | Mises à jour [oc=maj] | app/index.html:80 | reglages (maj) (depuis 3 pages) |  |
| page | btnUpdate | app/index.html:912 | reglages (maj) (depuis 1 page: Paramètres → maj) | aucun effet visible sans le pont |
| page | Version 0.12.0.4Nouvelle interface, Prog [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.12.0.3Télémétrie camion et car [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.12.0.2Détection camion / car e [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.12.0.1HUD car, cartes DLC et m [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.12.0Truck & Coach Tools, nouve [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.11.0Apparence et accessibilité [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.10.0HUD et carte en direct17 n [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.8.0L’Atelier17 novembre 2026 [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.6.0Marketplace17 novembre 2026 [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.4.0Truck & Coach Hub17 novembr [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| page | Version 0.2.0Première version16 novembre [] | généré (JS) | reglages (maj) (depuis 1 page: Paramètres → maj) |  |
| menu | Aide & infos [oc=aide] | généré (JS) | reglages (aide) (depuis 2 pages) |  |
| menu | Avancé [oc=avance] | app/index.html:840 | reglages (avance) (depuis 2 pages) |  |
| page | Code source [] | app/index.html:922 | ouvre https://github.com/charlesantoine972-bit/truck-and-coach-hub (depuis 1 page: Paramètres → aide) |  |
| page | Données car reçues du jeu [] | app/index.html:928 | reglages (aide) (depuis 1 page: Paramètres → aide) |  |
| page | coachDiagCopy | app/index.html:931 | reglages (aide) (depuis 1 page: Paramètres → aide) |  |
| page | pbVersion | app/fonctionnalites/parametres/bientot/bientot.js:134 | reglages (avance) (depuis 1 page: Paramètres → avance) | aucun effet visible sans le pont |
| page | mkBack | app/index.html:449 | mk-discover (depuis 1 page: mk-item:gps) |  |