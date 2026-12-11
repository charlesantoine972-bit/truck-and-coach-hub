//! Catalogue du jeu (`catalogue.*`, lot 4.5 du Bloc 4) : DLC installés, modèles du jeu, leurs accessoires et
//! leurs livrées, lus par `tch-catalogue` dans les archives du jeu (lecture seule), en tâche de fond.
//! Chaque résultat est gardé (mémoire et `<données>/Catalogue du jeu/*.json`) tant que le jeu ne change pas.
// langue des textes du jeu : celle de l'Atelier livrée (repli anglais dans `tch-catalogue`)
use crate::commandes::livree::{dossier_du_jeu, jeu, LANGUE};
use crate::noyau::{bloquant, ok_data, texte, Noyau};
use serde_json::Value;
use tauri::{AppHandle, Manager};
use tch_catalogue::cache::{empreinte_du_jeu, Cache};

/// Cache du catalogue, géré par la coquille.
pub fn cache(n: &Noyau) -> Cache { Cache::new(n.dossier.join("Catalogue du jeu")) }

/// Lit `quoi` pour le jeu `game` (et le modèle `vehicule` s'il y en a un), par le cache.
async fn lire(
    app: &AppHandle, game: Value, vehicule: Option<Value>, quoi: &'static str,
    calcul: fn(&std::path::Path, &str, &str) -> Result<Value, String>,
) -> Value {
    let a = app.clone();
    let r = bloquant(app, move |n| {
        let g = jeu(&game)?;
        let v = vehicule.as_ref().map(texte).unwrap_or_default();
        if vehicule.is_some() && !tch_catalogue::accessoires::vehicule_valide(&v) { return Err("Modèle inconnu.".into()); }
        let dossier = dossier_du_jeu(n, g)?;
        let empreinte = empreinte_du_jeu(&dossier)?;
        let cle = format!("{g}-{LANGUE}-{quoi}-{v}");
        a.state::<Cache>().obtenir(&cle, &empreinte, || calcul(&dossier, &v, LANGUE))
    }).await.and_then(|r| r);
    ok_data(r)
}

/// `catalogue.dlc(game)` → `{ok, data: {dlc, illisibles, libelles, libellesDuJeu}}`.
#[tauri::command]
pub async fn catalogue_dlc(app: AppHandle, game: Value) -> Value {
    lire(&app, game, None, "dlc", |d, _, l| tch_catalogue::lister_dlc(d, l).map(|c| c.vers_json())).await
}

/// `catalogue.vehicules(game)` → `{ok, data: {vehicules: [{id, groupe, nom, nomTraduit}], illisibles}}`.
#[tauri::command]
pub async fn catalogue_vehicules(app: AppHandle, game: Value) -> Value {
    lire(&app, game, None, "vehicules", |d, _, l| tch_catalogue::vehicules::vehicules_nommes(d, l).map(|v| v.vers_json())).await
}

/// `catalogue.accessoires(game, vehicule)` → `{ok, data: {vehicule, accessoires, illisibles}}`.
#[tauri::command]
pub async fn catalogue_accessoires(app: AppHandle, game: Value, vehicule: Value) -> Value {
    lire(&app, game, Some(vehicule), "accessoires", |d, v, l| tch_catalogue::accessoires::accessoires(d, v, l).map(|a| a.vers_json())).await
}

/// `catalogue.livrees(game, vehicule)` → `{ok, data: {vehicule, livrees, illisibles}}`.
#[tauri::command]
pub async fn catalogue_livrees(app: AppHandle, game: Value, vehicule: Value) -> Value {
    lire(&app, game, Some(vehicule), "livrees", |d, v, l| tch_catalogue::livrees::livrees(d, v, l).map(|r| r.vers_json())).await
}
