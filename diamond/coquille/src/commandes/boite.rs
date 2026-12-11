//! Boîte noire (`boite.*`, lots 4.7 et 4.8 du Bloc 4) : enregistrements gardés par `tch-telemetrie`, lus et
//! effacés en tâche de fond. L'identifiant venant de l'interface est vérifié par `tch-telemetrie`.
use crate::noyau::{bloquant, ok_data, texte};
use serde_json::{json, Value};
use tauri::AppHandle;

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
