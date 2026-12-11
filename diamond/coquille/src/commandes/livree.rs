//! Atelier livrée (`livree.*`) : tch-livree lance le programme GPL `tch-livree/gabarits.js` dans son propre
//! processus Node. Lecture seule du jeu ; les templates sont écrits dans `<données>/Atelier livrée`, puis copiés
//! dans le dossier choisi par le joueur (jamais dans le dossier des mods du jeu).
use crate::commandes::carte::EtatCarte;
use crate::noyau::{bloquant, ok_data, texte, verrou, Noyau};
use serde_json::{json, Value};
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_dialog::DialogExt;
use tch_livree::Programme;

/// Langue des noms de véhicules et de cabines (celle de l'appli).
pub(crate) const LANGUE: &str = "fr_fr";

/// Dossier imposé des templates : seul le dernier véhicule y est gardé.
fn racine(n: &Noyau) -> PathBuf { n.dossier.join("Atelier livrée") }

pub(crate) fn jeu(game: &Value) -> Result<&'static str, String> {
    match texte(game).as_str() { "ets2" => Ok("ets2"), "ats" => Ok("ats"), _ => Err("Jeu inconnu.".into()) }
}

pub(crate) fn dossier_du_jeu(n: &Noyau, g: &str) -> Result<PathBuf, String> {
    let chemins = verrou(&n.reglages).dossiers_de_jeu();
    tch_jeu::trouver_jeux(&chemins).into_iter().find(|j| j.id == g).map(|j| PathBuf::from(j.dir))
        .ok_or_else(|| format!("{} introuvable sur ce PC.", if g == "ats" { "American Truck Simulator" } else { "Euro Truck Simulator 2" }))
}

/// `livree.vehicules(game)` → `{ok, data: [{categorie, id, nom}]}`.
#[tauri::command]
pub async fn livree_vehicules(app: AppHandle, game: Value) -> Value {
    let a = app.clone();
    let r = bloquant(&app, move |n| {
        let g = jeu(&game)?;
        let c = a.state::<EtatCarte>();
        let p = Programme { node: &c.annexes.node, dossier: &c.annexes.tch_livree };
        tch_livree::lister(&p, &dossier_du_jeu(n, g)?, LANGUE, tch_livree::DELAI_LISTE)
    }).await.and_then(|r| r);
    ok_data(r)
}

/// `livree.generer(game, vehicule)` → `{ok, data: {id, nom, categorie, dossier, templates, erreurs}}` ;
/// avancement par l'événement `livree-progression`.
#[tauri::command]
pub async fn livree_generer(app: AppHandle, game: Value, vehicule: Value) -> Value {
    let a = app.clone();
    let r = bloquant(&app, move |n| {
        let g = jeu(&game)?;
        let c = a.state::<EtatCarte>();
        let p = Programme { node: &c.annexes.node, dossier: &c.annexes.tch_livree };
        let envoyer = |m: Value| { let _ = a.emit_to("principale", "livree-progression", m); };
        tch_livree::generer(&p, &dossier_du_jeu(n, g)?, &racine(n), &texte(&vehicule), LANGUE, tch_livree::DELAI_VEHICULE, &envoyer)
    }).await.and_then(|r| r);
    ok_data(r)
}

/// `livree.apercu(fichier)` → `{ok, data: 'data:image/png;base64,…'}` (fichier rendu par `generer`).
#[tauri::command]
pub async fn livree_apercu(app: AppHandle, fichier: Value) -> Value {
    let r = bloquant(&app, move |n| tch_livree::apercu(&racine(n), &texte(&fichier))).await.and_then(|r| r);
    ok_data(r.map(Value::String))
}

/// `livree.modele(fichier)` → `{ok, data: '<base64>'}` : le modèle 3D (`modele3d` d'un template rendu par `generer`).
#[tauri::command]
pub async fn livree_modele(app: AppHandle, fichier: Value) -> Value {
    let r = bloquant(&app, move |n| tch_livree::modele3d(&racine(n), &texte(&fichier))).await.and_then(|r| r);
    ok_data(r.map(Value::String))
}

/// `livree.exporter(chemin)` : le joueur choisit un dossier, le template (ou tout le véhicule si `chemin` est son
/// dossier) y est copié sans rien écraser. → `{ok, data: {chemin, fichiers}}`, ou `{ok: true, data: {annule: true}}`.
#[tauri::command]
pub async fn livree_exporter(app: AppHandle, chemin: Value) -> Value {
    let choix = app.dialog().file().set_title("Choisis le dossier où copier les templates").blocking_pick_folder();
    let Some(dest) = choix.and_then(|d| d.into_path().ok()) else { return ok_data(Ok(json!({ "annule": true }))) };
    let r = bloquant(&app, move |n| {
        let mods: Vec<PathBuf> = tch_atelier::JEUX.iter().map(|j| n.documents.join(j.dossier).join("mod")).collect();
        tch_livree::exporter(&racine(n), &texte(&chemin), &dest, &mods)
    }).await.and_then(|r| r);
    ok_data(r)
}

/// `livree.creerMod(demande)` : le joueur choisit un dossier, la livrée y est écrite en mod `.scs` (format du jeu),
/// sans rien écraser et jamais dans le dossier des mods du jeu. `demande` : `{nom, pieces: [{fichier, image}], icone?}`
/// (voir `tch_livree::creer_mod`). → `{ok, data: {chemin, cabines, accessoires}}`, ou `{ok: true, data: {annule: true}}`.
#[tauri::command]
pub async fn livree_creer_mod(app: AppHandle, demande: Value) -> Value {
    let choix = app.dialog().file().set_title("Choisis le dossier où enregistrer le mod de ta livrée").blocking_pick_folder();
    let Some(dest) = choix.and_then(|d| d.into_path().ok()) else { return ok_data(Ok(json!({ "annule": true }))) };
    let r = bloquant(&app, move |n| {
        let mods: Vec<PathBuf> = tch_atelier::JEUX.iter().map(|j| n.documents.join(j.dossier).join("mod")).collect();
        tch_livree::creer_mod(&racine(n), &demande, &dest, &mods)
    }).await.and_then(|r| r);
    ok_data(r)
}
