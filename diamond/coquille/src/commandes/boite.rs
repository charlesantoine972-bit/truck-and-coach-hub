//! Boîte noire (`boite.*`, lots 4.7 et 4.8 du Bloc 4) : enregistrements gardés par `tch-telemetrie`, lus et
//! effacés en tâche de fond. L'identifiant venant de l'interface est vérifié par `tch-telemetrie`.
//! Réglages d'OBS (`boite.obs*`, crate `tch-obs`) : même espace.
use crate::noyau::{bloquant, ok_data, texte, Noyau};
use serde_json::{json, Value};
use tauri::{AppHandle, State};

/// `boite.liste()` → `{ok, data: {enregistrements, erreur}}`.
#[tauri::command]
pub async fn boite_liste(app: AppHandle) -> Value {
    ok_data(bloquant(&app, |n| json!({ "enregistrements": n.telemetrie.boite_noire(), "erreur": n.telemetrie.erreur_boite_noire() })).await)
}

/// `boite.lire(id)` → `{ok, data: enregistrement}`.
#[tauri::command]
pub async fn boite_lire(app: AppHandle, id: Value) -> Value {
    ok_data(bloquant(&app, move |n| n.telemetrie.boite_noire_lire(&texte(&id)).ok_or_else(|| "Enregistrement introuvable ou abîmé.".to_string())).await.and_then(|r| r))
}

/// `boite.supprimer(id)` → `{ok, data: true}`.
#[tauri::command]
pub async fn boite_supprimer(app: AppHandle, id: Value) -> Value {
    ok_data(bloquant(&app, move |n| if n.telemetrie.boite_noire_supprimer(&texte(&id)) { Ok(json!(true)) } else { Err("L’enregistrement n’a pas pu être effacé.".to_string()) }).await.and_then(|r| r))
}

/// `boite.marquer()` → vrai si le moment est gardé (même action que le raccourci en jeu).
#[tauri::command]
pub fn boite_marquer(app: AppHandle) -> bool { crate::locaux::marquer_moment(&app) }

/// Réglages d'OBS et dernière demande : `{actif, quand, adresse, port, motDePasse: vrai s'il y en a un, derniere}`.
fn avec_derniere(mut v: Value) -> Value { v["derniere"] = crate::obs::derniere(); v }

/// `boite.obsEtat()`
#[tauri::command]
pub fn boite_obs_etat(n: State<Noyau>) -> Value { ok_data(Ok(avec_derniere(tch_obs::etat(&n.dossier)))) }

/// `boite.obsRegler(patch)` : vérifié ; le mot de passe est chiffré par Windows.
#[tauri::command]
pub async fn boite_obs_regler(app: AppHandle, patch: Value) -> Value {
    ok_data(bloquant(&app, move |n| tch_obs::regler(&n.dossier, &patch)).await.and_then(|r| r).map(avec_derniere))
}

/// `boite.obsEssai()` → `{ok, data: {version, tampon}}`.
#[tauri::command]
pub async fn boite_obs_essai(app: AppHandle) -> Value {
    ok_data(bloquant(&app, |n| tch_obs::essayer(&n.dossier)).await.and_then(|r| r))
}
