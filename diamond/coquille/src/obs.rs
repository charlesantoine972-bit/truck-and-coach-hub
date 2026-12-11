//! Branchement d'OBS (tch-obs) : lance le tampon de relecture quand le jeu est connecté, puis demande la vidéo
//! à chaque moment gardé. Tout se fait dans des fils à part : OBS peut mettre plusieurs secondes à répondre.
use crate::locaux::journaliser;
use crate::noyau::{verrou, Noyau};
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager};

/// Dernière demande faite à OBS : `{ok, message, at}` (affichée dans la page « Vidéo OBS »).
static DERNIERE: Mutex<Option<Value>> = Mutex::new(None);
/// Le tampon a été lancé pour cette session de jeu.
static LANCE: AtomicBool = AtomicBool::new(false);
/// Sans nouvelles du jeu depuis ce temps, la session est finie (réduit ou en chargement, le jeu se tait aussi).
const SILENCE: Duration = Duration::from_secs(5 * 60);
/// Au-delà, l'enregistrement vient d'une écriture retentée : OBS n'a plus ces images-là.
const TROP_TARD_MS: i64 = 30_000;

pub fn derniere() -> Value { verrou(&DERNIERE).clone().unwrap_or(Value::Null) }

fn noter(app: &AppHandle, r: &Result<(), String>, reussite: &str) {
    let message = r.as_ref().err().map_or(reussite, String::as_str);
    journaliser(app, if r.is_ok() { "detail" } else { "erreur" }, &format!("OBS : {message}"));
    *verrou(&DERNIERE) = Some(json!({ "ok": r.is_ok(), "message": message, "at": tch_parametres_locaux::maintenant_ms() }));
}

/// Enregistrement de la boîte noire écrit, 5 s après le moment : la vidéo montre aussi ce qui suit.
pub fn moment_garde(app: &AppHandle, id: &str) {
    let dossier = app.state::<Noyau>().dossier.clone();
    if !tch_obs::voulu(&dossier, tch_telemetrie::moment_marque(id)) { return; }
    let age = tch_parametres_locaux::maintenant_ms() - tch_telemetrie::heure_enregistrement(id).map_or(0, |ms| ms as i64);
    if age > TROP_TARD_MS { noter(app, &Err("moment enregistré trop tard pour une vidéo.".into()), ""); return; }
    let a = app.clone();
    std::thread::spawn(move || {
        let r = tch_obs::enregistrer_video(&dossier);
        // OBS fermé : le tampon sera relancé quand il reviendra. Tampon arrêté par le joueur : on n'y touche pas.
        if matches!(&r, Err(e) if e != tch_obs::TAMPON_ARRETE) { LANCE.store(false, Ordering::SeqCst); }
        noter(&a, &r, "vidéo du moment demandée.");
    });
}

/// Toutes les 10 s : une fois par session de jeu, le tampon de relecture est lancé (nouvel essai tant qu'OBS ne répond
/// pas). Si le joueur l'arrête ensuite dans OBS, l'appli ne le relance pas.
pub fn demarrer(app: &AppHandle) {
    let a = app.clone();
    std::thread::spawn(move || {
        let mut erreur = None;
        loop {
            std::thread::sleep(Duration::from_secs(10));
            let n = a.state::<Noyau>();
            if !tch_obs::actif(&n.dossier) || n.telemetrie.dernier_paquet().is_none_or(|d| d > SILENCE) { LANCE.store(false, Ordering::SeqCst); erreur = None; continue; }
            if LANCE.load(Ordering::SeqCst) || !n.telemetrie.connecte() { continue; }
            let r = tch_obs::demarrer_tampon(&n.dossier);
            LANCE.store(r.is_ok(), Ordering::SeqCst);
            // La même erreur n'est écrite qu'une fois (OBS fermé pendant toute une session).
            if r.is_ok() || r.as_ref().err() != erreur.as_ref() { noter(&a, &r, "tampon de relecture lancé."); }
            erreur = r.err();
        }
    });
}
