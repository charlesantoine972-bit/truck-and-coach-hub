//! Espace du jeu → VTC (lot 11 de la 1.2) : export de la fiche chauffeur et webhook Discord de la VTC.
//! « Prêt pour le convoi » n'a pas de commande propre : il réutilise `mods.analyser`, `atelier.profiles`,
//! `atelier.convoy` et `pluginStatus`.
//! Réponses `{ok, data}` (ou `{ok: false, error}`), jamais d'exception. L'adresse du webhook ne revient jamais.
use crate::commandes::vrai;
use crate::noyau::{bloquant, ok_data, texte, Noyau};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;
use tch_discord::webhook;

type Rep = Result<Value, String>;

/// 15 Mo au plus (une fiche fait quelques centaines de Ko).
const FICHE_MAX: usize = 15 * 1024 * 1024;

/// Fiche exportée par l'interface : base64 d'un PNG ou d'un PDF, vérifié par sa signature.
pub fn verifier_fiche(format: &str, donnees: &str) -> Result<(Vec<u8>, &'static str), String> {
    let refus = || "Fiche illisible : rien n'a été enregistré.".to_string();
    if donnees.len() > FICHE_MAX * 4 / 3 + 4 { return Err(refus()); }
    let octets = STANDARD.decode(donnees).map_err(|_| refus())?;
    let ext = match format {
        "png" if octets.starts_with(b"\x89PNG\r\n\x1a\n") => "png",
        "pdf" if octets.starts_with(b"%PDF-") => "pdf",
        _ => return Err(refus()),
    };
    if octets.len() > FICHE_MAX { return Err(refus()); }
    Ok((octets, ext))
}

/// `vtc.exporterFiche(format, donnees)` : enregistre la fiche là où le joueur choisit.
/// `data = {fichier}` ou `null` si le joueur annule.
#[tauri::command]
pub async fn vtc_fiche_exporter(app: AppHandle, format: Value, donnees: Value) -> Rep {
    let a = app.clone();
    bloquant(&app, move |_| {
        let (octets, ext) = match verifier_fiche(&texte(&format), &texte(&donnees)) { Ok(v) => v, Err(e) => return ok_data(Err(e)) };
        let (titre, filtre) = if ext == "png" { ("Image PNG", "png") } else { ("Document PDF", "pdf") };
        let jour = tch_parametres_locaux::horodatage(tch_parametres_locaux::maintenant_ms())[..10].to_string();
        let Some(f) = a.dialog().file().set_title("Exporter ma fiche chauffeur").add_filter(titre, &[filtre])
            .set_file_name(format!("fiche-chauffeur-{jour}.{ext}")).blocking_save_file() else { return ok_data(Ok(json!(null))) };
        let Ok(p) = f.into_path() else { return ok_data(Err("Ce dossier ne peut pas être utilisé.".into())) };
        // Fichier choisi par le joueur (export) : écriture simple, comme un « Enregistrer sous ».
        let r = std::fs::write(&p, &octets).map_err(|e| format!("Export impossible : {e}."));
        ok_data(r.map(|_| json!({ "fichier": p.file_name().map(|x| x.to_string_lossy().into_owned()) })))
    }).await
}

/// `vtc.webhook()` : `data = {configure, actif, semaine}`.
#[tauri::command]
pub fn vtc_webhook_etat(n: State<Noyau>) -> Value { ok_data(Ok(webhook::etat(&n.dossier))) }

/// `vtc.webhookEnregistrer(adresse)` : vérifiée puis chiffrée par Windows.
#[tauri::command]
pub async fn vtc_webhook_enregistrer(app: AppHandle, adresse: Value) -> Rep {
    let adresse = texte(&adresse);
    bloquant(&app, move |n| ok_data(webhook::enregistrer_avec(&n.dossier, &adresse, &webhook::SYSTEME))).await
}

/// `vtc.webhookEffacer()`
#[tauri::command]
pub fn vtc_webhook_effacer(n: State<Noyau>) -> Value { ok_data(webhook::effacer(&n.dossier)) }

/// `vtc.webhookActiver(on)` : refusé sans adresse enregistrée.
#[tauri::command]
pub fn vtc_webhook_activer(n: State<Noyau>, on: Value) -> Value {
    ok_data(webhook::activer(&n.dossier, vrai(&on), chrono::Local::now()))
}

fn pseudo(n: &Noyau) -> String { n.reglages()["pseudo"].as_str().unwrap_or("").to_string() }

/// `vtc.webhookEssai()` : message d'essai, seulement si l'envoi est activé.
#[tauri::command]
pub async fn vtc_webhook_essai(app: AppHandle) -> Rep {
    bloquant(&app, |n| ok_data(webhook::envoyer(&n.dossier, &webhook::message_essai(&pseudo(n))).map(|_| json!(true)))).await
}

/// `vtc.webhookSemaine()` : rapport de la semaine en cours, envoyé tout de suite (si activé).
#[tauri::command]
pub async fn vtc_webhook_semaine(app: AppHandle) -> Rep {
    bloquant(&app, |n| {
        let jobs = n.telemetrie.journal()["jobs"].as_array().cloned().unwrap_or_default();
        let (debut, fin) = webhook::semaine_en_cours(chrono::Local::now());
        let r = match webhook::message_semaine(&jobs, debut, fin, true, &pseudo(n)) {
            Some(m) => webhook::envoyer(&n.dossier, &m).map(|_| json!(true)),
            None => Err("Aucune mission terminée depuis lundi : rien à envoyer.".into()),
        };
        ok_data(r)
    }).await
}

/// Livraison terminée (boucle des événements de la télémétrie) : envoyée si l'envoi est activé.
/// Dans un fil à part : Discord peut mettre jusqu'à 10 s à répondre.
pub fn livraison_terminee(n: &Noyau, mission: &Value) {
    if webhook::etat(&n.dossier)["actif"] != true { return; }
    let Some(message) = webhook::message_livraison(mission, &pseudo(n)) else { return };
    let dossier = n.dossier.clone();
    std::thread::spawn(move || {
        if let Err(e) = webhook::envoyer(&dossier, &message) { eprintln!("Webhook Discord (livraison) : {e}"); }
    });
}

/// Rapport de la semaine passée, une fois par semaine (appelé régulièrement par la boucle Discord).
pub fn rapport_si_du(n: &Noyau) {
    let maintenant = chrono::Local::now();
    if !webhook::rapport_a_faire(&n.dossier, maintenant) { return; }
    let jobs = n.telemetrie.journal()["jobs"].as_array().cloned().unwrap_or_default();
    if let Err(e) = webhook::rapport_si_du(&n.dossier, &jobs, &pseudo(n), maintenant) {
        eprintln!("Webhook Discord (rapport de la semaine) : {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fiche_verifiee_par_sa_signature() {
        let png = STANDARD.encode(b"\x89PNG\r\n\x1a\nreste");
        let pdf = STANDARD.encode(b"%PDF-1.4\n...");
        assert_eq!(verifier_fiche("png", &png).unwrap().1, "png");
        assert_eq!(verifier_fiche("pdf", &pdf).unwrap().1, "pdf");
        assert!(verifier_fiche("pdf", &png).is_err(), "un PNG présenté comme PDF est refusé");
        assert!(verifier_fiche("exe", &png).is_err());
        assert!(verifier_fiche("png", "pas du base64 !").is_err());
        assert!(verifier_fiche("png", &STANDARD.encode(b"MZ\x90\x00")).is_err());
        assert!(verifier_fiche("png", &"A".repeat(FICHE_MAX * 2)).is_err(), "trop gros");
    }
}
