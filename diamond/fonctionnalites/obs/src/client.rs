//! Client obs-websocket 5 : connexion, identification, requêtes. Une connexion par action.
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::io::ErrorKind;
use std::net::{Ipv4Addr, SocketAddr, TcpStream};
use std::time::Duration;
use tungstenite::{Message, WebSocket};

const ATTENTE: Duration = Duration::from_secs(3);
/// Messages lus au plus en attendant une réponse (OBS peut envoyer des évènements entre-temps).
const MESSAGES_MAX: usize = 50;
/// Code du protocole : la sortie demandée n'est pas lancée.
const SORTIE_ARRETEE: i64 = 501;
/// Code du protocole : le tampon de relecture n'est pas activé dans les réglages d'OBS.
const INDISPONIBLE: i64 = 604;

const ABSENT: &str = "OBS ne répond pas. Vérifie qu’il est ouvert et que son serveur WebSocket est activé (Outils → Paramètres du serveur WebSocket).";
const MOT_DE_PASSE: &str = "OBS refuse la connexion : vérifie le mot de passe du serveur WebSocket.";
const TAMPON_ABSENT: &str = "Le tampon de relecture n’est pas activé dans OBS (Paramètres → Sortie → Activer le tampon de relecture).";
pub const TAMPON_ARRETE: &str = "Le tampon de relecture est arrêté dans OBS : relance-le dans OBS.";

/// Liaison perdue (message pour le joueur), ou requête refusée par OBS (code du protocole).
enum Erreur { Liaison(String), Refus(i64) }
impl From<tungstenite::Error> for Erreur { fn from(_: tungstenite::Error) -> Self { Erreur::Liaison(ABSENT.into()) } }

/// Pourquoi la lecture s'arrête : OBS a fermé la liaison, ou ne dit plus rien.
#[derive(PartialEq)]
enum Fin { Fermee, Muette }

pub struct Client { ws: WebSocket<TcpStream>, suivante: u32 }

/// Réponse au défi d'OBS : base64(sha256(base64(sha256(mot de passe + sel)) + défi)).
fn authentification(mot_de_passe: &str, sel: &str, defi: &str) -> String {
    let secret = STANDARD.encode(Sha256::digest(format!("{mot_de_passe}{sel}")));
    STANDARD.encode(Sha256::digest(format!("{secret}{defi}")))
}

impl Client {
    pub fn connecter(adresse: Ipv4Addr, port: u16, mot_de_passe: Option<&str>) -> Result<Client, String> {
        let absent = || ABSENT.to_string();
        let flux = TcpStream::connect_timeout(&SocketAddr::from((adresse, port)), ATTENTE).map_err(|_| absent())?;
        flux.set_read_timeout(Some(ATTENTE)).and_then(|_| flux.set_write_timeout(Some(ATTENTE))).map_err(|_| absent())?;
        let (ws, _) = tungstenite::client(format!("ws://{adresse}:{port}/"), flux).map_err(|_| absent())?;
        let mut c = Client { ws, suivante: 0 };
        let accueil = c.lire(0).map_err(|_| absent())?;
        let mut identite = json!({ "rpcVersion": 1, "eventSubscriptions": 0 });
        let defi = &accueil["authentication"];
        if let (Some(sel), Some(d)) = (defi["salt"].as_str(), defi["challenge"].as_str()) {
            let Some(m) = mot_de_passe else { return Err("OBS demande un mot de passe : copie celui du serveur WebSocket.".into()) };
            identite["authentication"] = json!(authentification(m, sel, d));
        }
        c.envoyer(1, identite).map_err(|_| absent())?;
        // Mauvais mot de passe : OBS ferme la connexion au lieu de répondre.
        c.lire(2).map_err(|f| if f == Fin::Fermee && defi.is_object() { MOT_DE_PASSE.to_string() } else { absent() })?;
        Ok(c)
    }

    fn envoyer(&mut self, op: u8, d: Value) -> Result<(), tungstenite::Error> {
        self.ws.send(Message::Text(json!({ "op": op, "d": d }).to_string().into()))
    }

    /// Prochain message de type `op` ; les autres (évènements) sont passés.
    fn lire(&mut self, op: u8) -> Result<Value, Fin> {
        for _ in 0..MESSAGES_MAX {
            let m = self.ws.read().map_err(|e| match e {
                tungstenite::Error::Io(e) if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => Fin::Muette,
                _ => Fin::Fermee,
            })?;
            let Message::Text(t) = m else { continue };
            let Ok(mut m) = serde_json::from_str::<Value>(&t) else { continue };
            if m["op"] == op { return Ok(m["d"].take()); }
        }
        Err(Fin::Muette)
    }

    fn demander(&mut self, requete: &str) -> Result<Value, Erreur> {
        self.suivante += 1;
        let id = self.suivante.to_string();
        self.envoyer(6, json!({ "requestType": requete, "requestId": id }))?;
        for _ in 0..MESSAGES_MAX {
            let mut r = self.lire(7).map_err(|_| Erreur::Liaison(ABSENT.into()))?;
            if r["requestId"] != id.as_str() { continue; }
            if r["requestStatus"]["result"] == true { return Ok(r["responseData"].take()); }
            return Err(Erreur::Refus(r["requestStatus"]["code"].as_i64().unwrap_or(0)));
        }
        Err(Erreur::Liaison(ABSENT.into()))
    }

    pub fn version(&mut self) -> Option<String> {
        self.demander("GetVersion").ok().and_then(|v| v["obsVersion"].as_str().map(String::from))
    }

    /// Tampon de relecture lancé ? Erreur s'il n'est pas activé dans les réglages d'OBS.
    pub fn tampon_lance(&mut self) -> Result<bool, String> {
        match self.demander("GetReplayBufferStatus") {
            Ok(r) => Ok(r["outputActive"] == true),
            Err(Erreur::Liaison(e)) => Err(e),
            Err(Erreur::Refus(INDISPONIBLE)) => Err(TAMPON_ABSENT.into()),
            Err(Erreur::Refus(code)) => Err(format!("OBS n’est pas prêt (code {code}). Réessaie dans un instant.")),
        }
    }

    pub fn demarrer_tampon(&mut self) -> Result<(), String> {
        if self.tampon_lance()? { return Ok(()); }
        match self.demander("StartReplayBuffer") {
            Ok(_) => Ok(()),
            Err(Erreur::Liaison(e)) => Err(e),
            Err(Erreur::Refus(code)) => Err(format!("OBS n’a pas pu démarrer le tampon de relecture (code {code}).")),
        }
    }

    pub fn enregistrer_tampon(&mut self) -> Result<(), String> {
        match self.demander("SaveReplayBuffer") {
            Ok(_) => Ok(()),
            Err(Erreur::Liaison(e)) => Err(e),
            Err(Erreur::Refus(SORTIE_ARRETEE)) => Err(TAMPON_ARRETE.into()),
            Err(Erreur::Refus(INDISPONIBLE)) => Err(TAMPON_ABSENT.into()),
            Err(Erreur::Refus(code)) => Err(format!("OBS n’a pas pu enregistrer la vidéo (code {code}).")),
        }
    }
}

impl Drop for Client {
    fn drop(&mut self) { let _ = self.ws.close(None); let _ = self.ws.flush(); }
}

#[cfg(test)]
pub mod tests {
    use super::*;
    use std::net::TcpListener;
    use std::thread::JoinHandle;

    const SEL: &str = "lM1GncleQOaCu9lT1yeUZhFYnqhsLLP1G5lAGo3ixaI=";
    const DEFI: &str = "+IxH4CnCiqpX1rM9scsNynZzbOe4KhDeYcTNS3PDaeY=";

    /// Faux serveur OBS (une connexion). `lance` : état du tampon, `None` = pas activé dans OBS.
    /// Renvoie les requêtes reçues.
    pub fn faux_obs(mot_de_passe: Option<&'static str>, lance: Option<bool>) -> (u16, JoinHandle<Vec<String>>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = l.local_addr().unwrap().port();
        let fil = std::thread::spawn(move || {
            let mut ws = tungstenite::accept(l.accept().unwrap().0).unwrap();
            let dire = |ws: &mut WebSocket<TcpStream>, op: u8, d: Value| { let _ = ws.send(Message::Text(json!({ "op": op, "d": d }).to_string().into())); };
            let mut accueil = json!({ "obsWebSocketVersion": "5.5.0", "rpcVersion": 1 });
            if mot_de_passe.is_some() { accueil["authentication"] = json!({ "challenge": DEFI, "salt": SEL }); }
            dire(&mut ws, 0, accueil);
            let mut recues = Vec::new();
            let mut lance = lance;
            while let Ok(m) = ws.read() {
                let Message::Text(t) = m else { break };
                let m: Value = serde_json::from_str(&t).unwrap();
                if m["op"] == 1 {
                    let attendu = mot_de_passe.map(|p| authentification(p, SEL, DEFI));
                    if m["d"]["authentication"].as_str() != attendu.as_deref() { let _ = ws.close(None); break; }
                    dire(&mut ws, 2, json!({ "negotiatedRpcVersion": 1 }));
                    continue;
                }
                let r = m["d"]["requestType"].as_str().unwrap().to_string();
                let (ok, code, donnees) = match (r.as_str(), lance) {
                    ("GetVersion", _) => (true, 100, json!({ "obsVersion": "31.0.2" })),
                    (_, None) => (false, 604, Value::Null),
                    ("GetReplayBufferStatus", Some(a)) => (true, 100, json!({ "outputActive": a })),
                    ("StartReplayBuffer", _) => { lance = Some(true); (true, 100, Value::Null) }
                    ("SaveReplayBuffer", Some(a)) => (a, if a { 100 } else { 501 }, Value::Null),
                    _ => (false, 204, Value::Null),
                };
                recues.push(r.clone());
                dire(&mut ws, 5, json!({ "eventType": "Bruit" })); // un évènement au milieu ne gêne pas
                dire(&mut ws, 7, json!({ "requestType": r, "requestId": m["d"]["requestId"], "requestStatus": { "result": ok, "code": code }, "responseData": donnees }));
            }
            recues
        });
        (port, fil)
    }

    fn client(port: u16, mdp: Option<&str>) -> Result<Client, String> { Client::connecter(Ipv4Addr::LOCALHOST, port, mdp) }

    #[test]
    fn exemple_d_authentification_du_protocole() {
        // Exemple publié dans la documentation du protocole (mot de passe « supersecretpassword »).
        assert_eq!(authentification("supersecretpassword", SEL, DEFI), "1Ct943GAT+6YQUUX47Ia/ncufilbe6+oD6lY+5kaCu4=");
    }

    #[test]
    fn demarre_puis_enregistre_le_tampon() {
        let (port, fil) = faux_obs(Some("secret"), Some(false));
        let mut c = client(port, Some("secret")).unwrap();
        assert_eq!(c.version().as_deref(), Some("31.0.2"));
        assert_eq!(c.enregistrer_tampon(), Err(TAMPON_ARRETE.into()));
        c.demarrer_tampon().unwrap();
        c.enregistrer_tampon().unwrap();
        drop(c);
        assert_eq!(fil.join().unwrap(), ["GetVersion", "SaveReplayBuffer", "GetReplayBufferStatus", "StartReplayBuffer", "SaveReplayBuffer"]);
    }

    #[test]
    fn erreurs_dites_clairement() {
        let (port, _f) = faux_obs(Some("secret"), Some(true));
        assert_eq!(client(port, Some("faux")).err().as_deref(), Some(MOT_DE_PASSE));
        let (port, _f) = faux_obs(Some("secret"), Some(true));
        assert!(client(port, None).err().unwrap().contains("demande un mot de passe"));
        let (port, _f) = faux_obs(None, None);
        assert_eq!(client(port, None).unwrap().tampon_lance(), Err(TAMPON_ABSENT.into()));
        // Rien n'écoute sur ce port.
        let libre = { let l = TcpListener::bind("127.0.0.1:0").unwrap(); l.local_addr().unwrap().port() };
        assert_eq!(client(libre, None).err().as_deref(), Some(ABSENT));
    }
}
