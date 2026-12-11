//! Branchement d'OBS (tch-obs) : lance le tampon de relecture quand le jeu est connecté, puis demande la vidéo
//! à chaque moment gardé. Tout se fait dans des fils à part : OBS peut mettre plusieurs secondes à répondre.
use crate::locaux::journaliser;
use crate::noyau::{verrou, Noyau};
use serde_json::{json, Value};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager};

/// Dernière demande faite à OBS : `{ok, message, at}` (affichée dans la page « Vidéo OBS »).
static DERNIERE: Mutex<Option<Value>> = Mutex::new(None);

pub fn derniere() -> Value { verrou(&DERNIERE).clone().unwrap_or(Value::Null) }

fn noter(app: &AppHandle, r: &Result<(), String>, reussite: &str) {
    let message = r.as_ref().err().map_or(reussite, String::as_str);
    journaliser(app, if r.is_ok() { "detail" } else { "erreur" }, &format!("OBS : {message}"));
    *verrou(&DERNIERE) = Some(json!({ "ok": r.is_ok(), "message": message, "at": tch_parametres_locaux::maintenant_ms() }));
}

/// Enregistrement de la boîte noire écrit, 5 s après le moment : la vidéo montre aussi ce qui suit.
pub fn moment_garde(app: &AppHandle, marque: bool) {
    let dossier = app.state::<Noyau>().dossier.clone();
    if !tch_obs::voulu(&dossier, marque) { return; }
    let a = app.clone();
    std::thread::spawn(move || noter(&a, &tch_obs::enregistrer_video(&dossier), "vidéo du moment enregistrée."));
}

/// Toutes les 10 s : une fois par session de jeu, le tampon de relecture est lancé (nouvel essai tant qu'OBS ne répond
/// pas). Si le joueur l'arrête ensuite dans OBS, l'appli ne le relance pas.
pub fn demarrer(app: &AppHandle) {
    let a = app.clone();
    std::thread::spawn(move || {
        let (mut lance, mut erreur) = (false, None);
        loop {
            std::thread::sleep(Duration::from_secs(10));
            let n = a.state::<Noyau>();
            if !n.telemetrie.connecte() || !tch_obs::actif(&n.dossier) { (lance, erreur) = (false, None); continue; }
            if lance { continue; }
            let r = tch_obs::demarrer_tampon(&n.dossier);
            lance = r.is_ok();
            // La même erreur n'est écrite qu'une fois (OBS fermé pendant toute une session).
            if r.is_ok() || r.as_ref().err() != erreur.as_ref() { noter(&a, &r, "tampon de relecture lancé."); }
            erreur = r.err();
        }
    });
}
