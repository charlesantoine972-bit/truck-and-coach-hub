//! Case « Prochaine aire » du HUD : branche le copilote de `tch-carte` sur la position du camion.
use crate::commandes::carte::EtatCarte;
use crate::noyau::verrou;
use serde_json::Value;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};
use tch_carte::copilote::{destination, lire_aires, proposer, Aire};

/// Nouveau calcul toutes les 5 s : la case ne clignote pas d'une aire à l'autre.
const CADENCE: Duration = Duration::from_secs(5);
/// En dessous, le cap ne veut rien dire (manœuvre, feu rouge) : la dernière proposition reste.
const ALLURE_MIN: f64 = 20.0 / 3.6;

struct Memoire { a: Instant, jeu: String, proposition: Value, fichier: Option<PathBuf>, aires: Option<Vec<Aire>> }
static MEMOIRE: Mutex<Option<Memoire>> = Mutex::new(None);
/// Positions des villes (`villes.js`, livré avec l'appli), lues une fois.
static VILLES: OnceLock<Value> = OnceLock::new();

/// `{genre, km, dans?, tard?}`, ou `null` : rien à proposer, ou aires pas encore lues dans la carte du jeu (la case
/// n'est alors pas affichée, décision de Charles du 12 décembre).
pub fn aire(app: &AppHandle, sn: &Value) -> Value {
    let live = &sn["live"];
    let jeu = if live["game"] == "ats" { "ats" } else { "ets2" };
    let mut garde = verrou(&MEMOIRE);
    let vite = live["speed"].as_f64().is_some_and(|v| v.abs() >= ALLURE_MIN);
    if let Some(m) = garde.as_ref().filter(|m| m.jeu == jeu) {
        // À l'arrêt, seule « la prochaine aire » reste affichée : un conseil de pause ou de plein peut venir d'être suivi.
        if m.a.elapsed() < CADENCE || (!vite && m.proposition["genre"] == "aire") { return m.proposition.clone(); }
    }
    // Le fichier des aires n'est relu que si la carte a été refaite.
    let c = app.state::<EtatCarte>();
    let fichier = c.carte_jeu.fichier(jeu, "aires.json");
    let aires = match garde.take() {
        Some(m) if m.jeu == jeu && m.fichier == fichier && m.aires.is_some() => m.aires,
        _ => fichier.as_ref().and_then(|f| std::fs::read(f).ok()).and_then(|o| lire_aires(&o)),
    };
    let villes = VILLES.get_or_init(|| tch_carte::lire_villes(&c.annexes.villes));
    let proposition = aires.as_ref().and_then(|l| proposer(live, l, destination(sn, villes, jeu))).unwrap_or(Value::Null);
    *garde = Some(Memoire { a: Instant::now(), jeu: jeu.into(), proposition: proposition.clone(), fichier, aires });
    proposition
}
