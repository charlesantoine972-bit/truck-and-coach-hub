//! Mise à jour automatique (`updateStatus`, `checkUpdate`, `downloadUpdate`, `installUpdate`) :
//! tout est dans tch-mises-a-jour ; ici, le branchement et la fermeture de l'appli pour installer.
use crate::noyau::{bloquant, Noyau};
use serde_json::Value;
use std::time::Duration;
use tauri::{AppHandle, Manager, State};
use tch_mises_a_jour::MisesAJour;

/// Créé au démarrage : actif seulement dans une version installée sous Windows (sinon « mode test »).
pub fn creer(app: &AppHandle) -> MisesAJour {
    let dossier = app.path().app_data_dir().map(|d| d.join("Mises à jour")).unwrap_or_default();
    let actif = cfg!(windows) && !cfg!(debug_assertions);
    let m = MisesAJour::new(dossier, &app.package_info().version.to_string(), actif);
    m.nettoyer();
    m
}

/// Recherche 10 s après le démarrage, puis toutes les 30 min (comme la version classique), si
/// « Rechercher automatiquement » est actif ; téléchargement tout de suite si « Télécharger automatiquement ».
pub fn surveiller(app: &AppHandle) {
    let a = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(10));
        loop {
            if crate::locaux::oui(&a, "majRecherche") {
                let m = a.state::<MisesAJour>();
                let e = m.verifier();
                if e["state"] == "available" {
                    crate::locaux::journaliser(&a, "info", &format!("Mise à jour disponible : {}", e["version"].as_str().unwrap_or("?")));
                    if crate::locaux::oui(&a, "majTelechargement") && m.telecharger() {
                        crate::locaux::journaliser(&a, "info", "Téléchargement automatique de la mise à jour lancé");
                    }
                }
            }
            std::thread::sleep(Duration::from_secs(30 * 60));
        }
    });
}

/// Installateur déjà lancé par « Installer et fermer » : rien à refaire à la fermeture.
static DEJA_LANCEE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
/// « Installer et fermer » en cours (pendant l'attente avant le lancement) : un second appel est refusé.
static INSTALLATION_EN_COURS: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// « Installer à la fermeture de l'appli » : une mise à jour déjà téléchargée et vérifiée s'installe en
/// silence quand le joueur ferme l'appli (sans relancer l'appli ensuite).
pub fn installer_a_la_fermeture(app: &AppHandle) {
    if DEJA_LANCEE.load(std::sync::atomic::Ordering::SeqCst) || !crate::locaux::oui(app, "majFermeture") { return; }
    let Some((programme, [silencieux, mise_a_jour, _relancer])) = app.state::<MisesAJour>().commande_installation() else { return };
    crate::locaux::journaliser(app, "info", "Installation de la mise à jour à la fermeture");
    if let Err(e) = std::process::Command::new(&programme).args([silencieux, mise_a_jour]).spawn() {
        eprintln!("Installation de la mise à jour impossible : {e}");
    }
}

#[tauri::command]
pub fn version_etat(m: State<MisesAJour>) -> Value { m.etat() }

#[tauri::command]
pub async fn version_verifier(app: AppHandle) -> Result<Value, String> {
    let a = app.clone();
    bloquant(&app, move |_| a.state::<MisesAJour>().verifier()).await
}

#[tauri::command]
pub fn version_telecharger(m: State<MisesAJour>) -> bool { m.telecharger() }

/// « Installer et fermer » : l'historique est enregistré et la carte arrêtée (ses programmes Node bloqueraient
/// l'installateur ; elle se relance à la demande) ainsi que les templates de l'Atelier livrée en cours, puis l'installateur est lancé (silencieux, il relance Diamond à la
/// fin) ; SEULEMENT s'il a démarré, la télémétrie s'arrête (mission notée « interrompue ») et l'appli se ferme.
/// Refusé (faux, raison dans le journal) pendant une analyse des mods (son Node bloquerait aussi l'installateur),
/// pendant une autre installation, ou si l'installateur ne démarre pas (antivirus…) : l'appli continue alors.
#[tauri::command]
pub async fn version_installer(app: AppHandle) -> bool {
    use std::sync::atomic::Ordering::SeqCst;
    let refus_mods = |a: &AppHandle| {
        let oui = crate::commandes::mods::analyse_en_cours();
        if oui { crate::locaux::journaliser(a, "info", "Installation de la mise à jour remise : analyse des mods en cours"); }
        oui
    };
    if refus_mods(&app) || DEJA_LANCEE.load(SeqCst) || INSTALLATION_EN_COURS.swap(true, SeqCst) { return false; }
    let Some((programme, arguments)) = app.state::<MisesAJour>().commande_installation() else { INSTALLATION_EN_COURS.store(false, SeqCst); return false };
    let a = app.clone();
    let lancee = tauri::async_runtime::spawn_blocking(move || {
        std::thread::sleep(Duration::from_millis(1200));
        if refus_mods(&a) { return false; }   // une analyse a pu démarrer pendant l'attente
        a.state::<Noyau>().telemetrie.sauver_maintenant();
        a.state::<crate::commandes::carte::EtatCarte>().arreter();
        tch_livree::fermer();   // templates de l'Atelier livrée : leur Node bloquerait aussi l'installateur
        for _ in 0..20 { if !tch_livree::en_cours() { break } std::thread::sleep(Duration::from_millis(100)); }
        match std::process::Command::new(&programme).args(arguments).spawn() {
            Ok(_) => { DEJA_LANCEE.store(true, SeqCst); a.state::<Noyau>().telemetrie.arreter(); true }
            Err(e) => { tch_livree::rouvrir(); crate::locaux::journaliser(&a, "erreur", &format!("Installation de la mise à jour impossible : {e}")); false }
        }
    }).await.unwrap_or(false);
    INSTALLATION_EN_COURS.store(false, SeqCst);
    if lancee { app.exit(0) }
    lancee
}
