//! Pilotage d'OBS (Bloc 4) : réglages du joueur et actions sur le tampon de relecture. Voir LISEZ-MOI.md.
mod client;

use base64::{engine::general_purpose::STANDARD, Engine};
use client::Client;
pub use client::TAMPON_ARRETE;
use serde_json::{json, Value};
use std::net::Ipv4Addr;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use tch_steam::chiffrement::{Chiffreur, SystemeSel};

const FICHIER: &str = "obs.json";
const PREFIXE: &str = "dpapi1:";
/// Sel propre à OBS : ce mot de passe ne se déchiffre pas à la place d'un autre secret.
const SYSTEME: SystemeSel = SystemeSel(b"Truck & Coach Hub Diamond : mot de passe du serveur WebSocket d'OBS");
const PORT: u16 = 4455; // port de départ d'OBS

static VERROU: Mutex<()> = Mutex::new(());
fn verrou() -> MutexGuard<'static, ()> { VERROU.lock().unwrap_or_else(|e| e.into_inner()) }

/// Réglages lus dans `obs.json` ; absent, abîmé ou valeur refusée : valeurs de départ (éteint).
struct Reglages { actif: bool, marques_seulement: bool, adresse: Ipv4Addr, port: u16, secret: Option<String> }

/// Ce PC ou le réseau local : le mot de passe et les demandes ne partent jamais sur Internet.
fn adresse_locale(a: &str) -> Option<Ipv4Addr> {
    let a = a.trim();
    let ip = if a.eq_ignore_ascii_case("localhost") { Ipv4Addr::LOCALHOST } else { a.parse().ok()? };
    (ip.is_loopback() || ip.is_private()).then_some(ip)
}
fn port_valide(v: &Value) -> Option<u16> { v.as_u64().and_then(|p| u16::try_from(p).ok()).filter(|p| *p > 0) }

impl Reglages {
    fn lire(dossier: &Path) -> Self {
        let v: Value = std::fs::read(chemin(dossier)).ok().and_then(|o| serde_json::from_slice(&o).ok()).unwrap_or(Value::Null);
        Reglages {
            actif: v["actif"] == true, marques_seulement: v["quand"] == "marques",
            adresse: v["adresse"].as_str().and_then(adresse_locale).unwrap_or(Ipv4Addr::LOCALHOST),
            port: port_valide(&v["port"]).unwrap_or(PORT),
            secret: v["motDePasse"].as_str().filter(|s| s.starts_with(PREFIXE)).map(String::from),
        }
    }
    fn vers_json(&self) -> Value {
        json!({ "actif": self.actif, "quand": if self.marques_seulement { "marques" } else { "tous" },
            "adresse": self.adresse.to_string(), "port": self.port, "motDePasse": self.secret })
    }
    /// Pour l'interface : le mot de passe ne revient jamais, seulement s'il y en a un.
    fn public(&self) -> Value { let mut v = self.vers_json(); v["motDePasse"] = json!(self.secret.is_some()); v }

    fn connecter(&self, ch: &dyn Chiffreur) -> Result<Client, String> {
        let illisible = || "Le mot de passe d’OBS enregistré ne peut pas être relu. Saisis-le de nouveau.".to_string();
        let clair = match &self.secret {
            Some(s) => {
                let bloc = STANDARD.decode(&s[PREFIXE.len()..]).map_err(|_| illisible())?;
                Some(String::from_utf8(ch.dechiffrer(&bloc).map_err(|_| illisible())?).map_err(|_| illisible())?)
            }
            None => None,
        };
        Client::connecter(self.adresse, self.port, clair.as_deref())
    }
}

fn chemin(dossier: &Path) -> PathBuf { dossier.join(FICHIER) }

/// `{actif, quand: 'tous' | 'marques', adresse, port, motDePasse: vrai s'il y en a un}`.
pub fn etat(dossier: &Path) -> Value { let _v = verrou(); Reglages::lire(dossier).public() }

/// Vidéo demandée pour cet enregistrement ? (`marque` : il contient un moment marqué par le joueur)
pub fn voulu(dossier: &Path, marque: bool) -> bool { let _v = verrou(); let r = Reglages::lire(dossier); r.actif && (marque || !r.marques_seulement) }

pub fn actif(dossier: &Path) -> bool { voulu(dossier, true) }

/// Change les réglages donnés (`actif`, `quand`, `adresse`, `port`, `motDePasse` ; texte vide = plus de mot de passe).
/// Une valeur refusée : rien n'est enregistré.
pub fn regler(dossier: &Path, patch: &Value) -> Result<Value, String> { regler_avec(dossier, patch, &SYSTEME) }

fn regler_avec(dossier: &Path, patch: &Value, ch: &dyn Chiffreur) -> Result<Value, String> {
    let _v = verrou();
    // Fichier bloqué un instant (antivirus) : ne pas réécrire les valeurs de départ par-dessus le mot de passe.
    if let Err(e) = std::fs::read(chemin(dossier)) { if e.kind() != std::io::ErrorKind::NotFound { return Err(format!("Réglages d’OBS illisibles pour l’instant : {e}")); } }
    let mut r = Reglages::lire(dossier);
    for (k, v) in patch.as_object().ok_or("Réglages d’OBS invalides.")? {
        match k.as_str() {
            "actif" => r.actif = v.as_bool().ok_or("Réglages d’OBS invalides.")?,
            "quand" => r.marques_seulement = match v.as_str() { Some("tous") => false, Some("marques") => true, _ => return Err("Réglages d’OBS invalides.".into()) },
            "adresse" => r.adresse = v.as_str().and_then(adresse_locale).ok_or("Adresse refusée : il faut celle de ce PC (127.0.0.1) ou d’un PC de ton réseau (par exemple 192.168.1.20).")?,
            "port" => r.port = port_valide(v).ok_or("Port refusé : un nombre de 1 à 65535 (4455 au départ dans OBS).")?,
            "motDePasse" => r.secret = match v.as_str().ok_or("Réglages d’OBS invalides.")? {
                "" => None,
                m => Some(format!("{PREFIXE}{}", STANDARD.encode(ch.chiffrer(m.as_bytes())?))),
            },
            _ => return Err("Réglages d’OBS invalides.".into()),
        }
    }
    let texte = serde_json::to_string_pretty(&r.vers_json()).map_err(|e| e.to_string())?;
    tch_steam::cle::ecrire_atomique(&chemin(dossier), &texte)?;
    Ok(r.public())
}

fn reglages(dossier: &Path) -> Reglages { let _v = verrou(); Reglages::lire(dossier) }

/// « Tester la connexion » : `{version, tampon: vrai s'il est lancé}`.
pub fn essayer(dossier: &Path) -> Result<Value, String> {
    let mut c = reglages(dossier).connecter(&SYSTEME)?;
    let version = c.version();
    Ok(json!({ "version": version, "tampon": c.tampon_lance()? }))
}

/// Lance le tampon de relecture s'il ne l'est pas déjà.
pub fn demarrer_tampon(dossier: &Path) -> Result<(), String> { reglages(dossier).connecter(&SYSTEME)?.demarrer_tampon() }

/// Demande à OBS d'enregistrer les dernières secondes.
pub fn enregistrer_video(dossier: &Path) -> Result<(), String> { reglages(dossier).connecter(&SYSTEME)?.enregistrer_tampon() }

#[cfg(test)]
mod tests {
    use super::*;

    /// Faux chiffrement (le vrai demande Windows) : octets retournés.
    struct Faux;
    impl Chiffreur for Faux {
        fn chiffrer(&self, c: &[u8]) -> Result<Vec<u8>, String> { Ok(c.iter().rev().copied().collect()) }
        fn dechiffrer(&self, c: &[u8]) -> Result<Vec<u8>, String> { self.chiffrer(c) }
    }
    fn dossier(nom: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("tch-obs-{}-{nom}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn eteint_au_depart_et_fichier_abime() {
        let d = dossier("depart");
        let e = etat(&d);
        assert_eq!(e, json!({ "actif": false, "quand": "tous", "adresse": "127.0.0.1", "port": 4455, "motDePasse": false }));
        assert!(!actif(&d));
        std::fs::write(d.join(FICHIER), "{ abîmé").unwrap();
        assert!(!actif(&d));
    }

    #[test]
    fn mot_de_passe_chiffre_et_jamais_rendu() {
        let d = dossier("secret");
        let e = regler_avec(&d, &json!({ "motDePasse": "ultra-secret", "actif": true, "quand": "marques" }), &Faux).unwrap();
        assert_eq!(e["motDePasse"], true);
        assert!(!std::fs::read_to_string(d.join(FICHIER)).unwrap().contains("ultra-secret"));
        assert!(voulu(&d, true) && !voulu(&d, false));
        let (port, fil) = client::tests::faux_obs(Some("ultra-secret"), Some(true));
        regler_avec(&d, &json!({ "port": port }), &Faux).unwrap();
        reglages(&d).connecter(&Faux).unwrap().enregistrer_tampon().unwrap();
        assert_eq!(fil.join().unwrap(), ["SaveReplayBuffer"]);
        assert_eq!(regler_avec(&d, &json!({ "motDePasse": "" }), &Faux).unwrap()["motDePasse"], false);
    }

    #[test]
    fn adresses_locales_seulement_et_rien_enregistre_si_refus() {
        let d = dossier("adresse");
        for a in ["8.8.8.8", "obs.example.com", "127.0.0.1:4455", ""] { assert!(regler_avec(&d, &json!({ "actif": true, "adresse": a }), &Faux).is_err(), "{a}"); }
        for p in [json!(0), json!(70000), json!("4455")] { assert!(regler_avec(&d, &json!({ "port": p }), &Faux).is_err()); }
        assert!(!d.join(FICHIER).exists());
        assert_eq!(regler_avec(&d, &json!({ "adresse": " 192.168.1.20 " }), &Faux).unwrap()["adresse"], "192.168.1.20");
        assert_eq!(regler_avec(&d, &json!({ "adresse": "localhost" }), &Faux).unwrap()["adresse"], "127.0.0.1");
    }
}
