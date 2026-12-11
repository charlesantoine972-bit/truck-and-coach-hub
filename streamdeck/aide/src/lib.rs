//! Programme d'aide du plugin Stream Deck de Truck & Coach Hub (télécommande autonome, lot 1) : envoie
//! au jeu la touche d'une commande, pour le plugin qui le lance et lui parle par lignes JSON.
//!
//! Liste **fermée** de commandes ([`COMMANDES`]). Pour chacune, la touche est celle que le joueur a
//! réglée dans le jeu, lue dans le `controls.sii` de son profil le plus récent (lecture seule, jamais
//! modifié), sinon la touche de secours choisie dans le Stream Deck. La touche n'est envoyée que si
//! ETS2 ou ATS est la fenêtre au premier plan ; un appui sur le Stream Deck = un appui dans le jeu
//! (aucune macro). Les commandes « maintenues » (klaxon, vitres…) suivent la touche du Stream Deck, et
//! sont relâchées d'office si le plugin s'arrête, si le jeu passe derrière, ou au bout de 10 s.
pub mod controles;
#[cfg(windows)]
mod windows;
#[cfg(windows)]
pub use windows::{documents, Windows};

/// Hors de Windows (essais seulement) : jamais de jeu au premier plan, aucune touche envoyée.
pub struct Aucun;
impl Systeme for Aucun {
    fn devant(&self) -> Devant { Devant::Autre }
    fn envoyer(&self, _: &[(Touche, bool)]) -> bool { false }
}

pub use controles::Touche;
use serde_json::{json, Map, Value};
use std::collections::{HashMap, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant, SystemTime};

/// Une commande proposée au Stream Deck : identifiant (aussi celui de l'action du plugin), nom SCS,
/// libellé, page, et si elle suit la touche (maintien) au lieu d'un appui bref.
#[derive(Debug)]
pub struct Commande { pub id: &'static str, pub scs: &'static str, pub libelle: &'static str, pub page: &'static str, pub maintien: bool }

const fn c(id: &'static str, scs: &'static str, libelle: &'static str, page: &'static str, maintien: bool) -> Commande {
    Commande { id, scs, libelle, page, maintien }
}

pub const COMMANDES: &[Commande] = &[
    c("moteur", "engine", "Moteur", "conduite", false),
    c("contact", "engineelect", "Contact électrique", "conduite", false),
    c("frein-parc", "parkingbrake", "Frein de parc", "conduite", false),
    c("regulateur", "cruiectrl", "Régulateur", "conduite", false),
    c("regulateur-plus", "cruiectrlinc", "Régulateur +", "conduite", false),
    c("regulateur-moins", "cruiectrldec", "Régulateur −", "conduite", false),
    c("regulateur-reprise", "cruiectrlres", "Régulateur : reprise", "conduite", false),
    c("retarder-plus", "retarderup", "Retarder +", "conduite", false),
    c("retarder-moins", "retarderdown", "Retarder −", "conduite", false),
    c("frein-moteur", "motorbrake", "Frein moteur", "conduite", true),
    c("feux", "light", "Feux", "lumieres", false),
    c("pleins-phares", "hblight", "Pleins phares", "lumieres", false),
    c("appel-phares", "lighthorn", "Appel de phares", "lumieres", true),
    c("clignotant-gauche", "lblinker", "Clignotant gauche", "lumieres", false),
    c("clignotant-droit", "rblinker", "Clignotant droit", "lumieres", false),
    c("warnings", "flasher4way", "Warnings", "lumieres", false),
    c("gyrophares", "beacon", "Gyrophares", "lumieres", false),
    c("essuie-glaces", "wipers", "Essuie-glaces", "lumieres", false),
    c("essuie-glaces-retour", "wipersback", "Essuie-glaces (vitesse −)", "lumieres", false),
    c("plafonnier", "cabinlight", "Plafonnier", "lumieres", false),
    c("atteler", "attach", "Atteler / dételer", "camion", false),
    c("blocage-differentiel", "diflock", "Blocage de différentiel", "camion", false),
    c("essieu-camion", "liftaxle", "Essieu relevable (camion)", "camion", false),
    c("essieu-remorque", "liftaxlet", "Essieu relevable (remorque)", "camion", false),
    c("suspension-avant-haut", "frontsuspup", "Suspension avant ↑", "camion", true),
    c("suspension-avant-bas", "frontsuspdwn", "Suspension avant ↓", "camion", true),
    c("suspension-arriere-haut", "rearsuspup", "Suspension arrière ↑", "camion", true),
    c("suspension-arriere-bas", "rearsuspdwn", "Suspension arrière ↓", "camion", true),
    c("suspension-normale", "suspreset", "Suspension normale", "camion", false),
    c("klaxon", "horn", "Klaxon", "cabine", true),
    c("klaxon-pneumatique", "airhorn", "Klaxon pneumatique", "cabine", true),
    c("carte", "navmap", "Carte", "cabine", false),
    c("camera-suivante", "camcycle", "Caméra suivante", "cabine", false),
    c("camera-interieure", "cam1", "Caméra intérieure", "cabine", false),
    c("camera-exterieure", "cam2", "Caméra extérieure", "cabine", false),
    c("radio", "radio", "Radio", "cabine", false),
    c("radio-suivante", "radionext", "Radio : station suivante", "cabine", false),
    c("radio-precedente", "radioprev", "Radio : station précédente", "cabine", false),
    c("vitre-gauche-ouvrir", "lwinopen", "Vitre gauche ↓", "cabine", true),
    c("vitre-gauche-fermer", "lwinclose", "Vitre gauche ↑", "cabine", true),
    c("vitre-droite-ouvrir", "rwinopen", "Vitre droite ↓", "cabine", true),
    c("vitre-droite-fermer", "rwinclose", "Vitre droite ↑", "cabine", true),
    c("valider", "activate", "Valider (plein, péage…)", "cabine", false),
    c("stationnement-rapide", "quickpark", "Stationnement rapide", "cabine", false),
];

pub fn commande(id: &str) -> Option<&'static Commande> { COMMANDES.iter().find(|c| c.id == id) }

/// Fenêtre au premier plan.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Devant {
    /// Ni ETS2 ni ATS.
    Autre,
    /// `"ets2"` ou `"ats"`.
    Jeu(&'static str),
    /// Le jeu tourne en administrateur, pas Diamond : Windows bloquerait les touches sans le dire.
    Admin,
}

/// Ce que le système doit savoir faire (remplacé dans les essais).
pub trait Systeme: Send + Sync + 'static {
    fn devant(&self) -> Devant;
    /// Envoie d'un seul coup une suite d'appuis (`true`) et de relâchements ; faux si Windows a refusé.
    fn envoyer(&self, evenements: &[(Touche, bool)]) -> bool;
}

/// Raison d'un refus, telle qu'affichée par le plugin.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Refus { Inconnue, JeuDerriere, Admin, ProfilAbsent, Format, SansTouche, TropVite, Systeme }

impl Refus {
    pub fn code(self) -> &'static str {
        match self {
            Refus::Inconnue => "inconnue", Refus::JeuDerriere => "jeu-derriere", Refus::Admin => "admin",
            Refus::ProfilAbsent => "profil-absent", Refus::Format => "format", Refus::SansTouche => "sans-touche",
            Refus::TropVite => "trop-vite", Refus::Systeme => "systeme",
        }
    }
}

pub const APPUI: Duration = Duration::from_millis(60);
pub const MAINTIEN_MAX: Duration = Duration::from_secs(10);
pub const ENVOIS_PAR_SECONDE: usize = 15;
/// Le fichier des commandes est revérifié (date de modification) au plus toutes les 2 s.
const VERIFICATION: Duration = Duration::from_secs(2);

/// Modificateurs d'une touche, dans l'ordre d'appui.
fn modificateurs(t: &Touche) -> Vec<Touche> {
    let mut m = Vec::new();
    if t.ctrl { m.push(controles::CTRL); }
    if t.shift { m.push(controles::SHIFT); }
    if t.alt { m.push(controles::ALT); }
    m
}

/// Modificateurs puis touche, en un seul envoi : aucune autre frappe ne peut s'intercaler.
fn enfoncer(s: &dyn Systeme, t: &Touche) -> bool {
    let e: Vec<(Touche, bool)> = modificateurs(t).into_iter().chain(Some(*t)).map(|k| (k, true)).collect();
    s.envoyer(&e)
}

/// Touche puis modificateurs (dans l'ordre inverse), en un seul envoi. La touche est relâchée avant Alt :
/// Windows n'ouvre donc pas de menu, même si le jeu est passé derrière.
fn relacher(s: &dyn Systeme, t: &Touche) {
    let e: Vec<(Touche, bool)> = Some(*t).into_iter().chain(modificateurs(t).into_iter().rev()).map(|k| (k, false)).collect();
    s.envoyer(&e);
}

/// Travail de la file d'envoi : tous les envois passent par un seul fil, dans l'ordre des appuis.
enum Tache { Bref(Touche), Bas(Touche), Haut(Touche), #[cfg(test)] Signal(std::sync::mpsc::Sender<()>) }

fn file(s: Arc<dyn Systeme>) -> (std::sync::mpsc::Sender<Tache>, std::thread::JoinHandle<()>) {
    let (tx, rx) = std::sync::mpsc::channel::<Tache>();
    let fil = std::thread::spawn(move || {
        // Le jeu est revérifié juste avant chaque appui : une file en retard (appuis rapides puis Alt+Tab)
        // n'envoie jamais de touche à une autre fenêtre. Les relâchements partent toujours (sans effet s'il n'y
        // a pas eu d'appui), pour ne jamais laisser une touche enfoncée.
        let devant = |s: &dyn Systeme| matches!(s.devant(), Devant::Jeu(_));
        for t in rx {
            match t {
                Tache::Bref(k) => if devant(&*s) { enfoncer(&*s, &k); std::thread::sleep(APPUI); relacher(&*s, &k); },
                Tache::Bas(k) => if devant(&*s) { enfoncer(&*s, &k); },
                Tache::Haut(k) => relacher(&*s, &k),
                #[cfg(test)]
                Tache::Signal(f) => { let _ = f.send(()); }
            }
        }
    });
    (tx, fil)
}

struct Cache { jeu: &'static str, fichier: Option<PathBuf>, date: Option<SystemTime>, touches: Result<HashMap<String, Touche>, Refus>, verifie: Option<Instant> }

/// Touche maintenue : client, commande, touche, heure limite.
struct Tenue { client: u64, id: &'static str, touche: Touche, fin: Instant }

pub struct Envoyeur {
    systeme: Arc<dyn Systeme>,
    documents: PathBuf,
    cache: Mutex<Option<Cache>>,
    tenues: Mutex<Vec<Tenue>>,
    envois: Mutex<VecDeque<Instant>>,
    /// Dernier jeu vu au premier plan : ses touches sont montrées quand le jeu est derrière.
    dernier_jeu: Mutex<&'static str>,
    /// File d'envoi (fermée par `fermer`).
    taches: Mutex<Option<std::sync::mpsc::Sender<Tache>>>,
    fil: Mutex<Option<std::thread::JoinHandle<()>>>,
}

fn verrou<T>(m: &Mutex<T>) -> MutexGuard<'_, T> { m.lock().unwrap_or_else(|e| e.into_inner()) }

impl Envoyeur {
    pub fn new(systeme: Arc<dyn Systeme>, documents: &Path) -> Self {
        let (tx, fil) = file(systeme.clone());
        Envoyeur {
            systeme, documents: documents.to_path_buf(), cache: Mutex::new(None), tenues: Mutex::new(Vec::new()),
            envois: Mutex::new(VecDeque::new()), dernier_jeu: Mutex::new("ets2"), taches: Mutex::new(Some(tx)), fil: Mutex::new(Some(fil)),
        }
    }

    fn file(&self, t: Tache) {
        if let Some(tx) = verrou(&self.taches).as_ref() { let _ = tx.send(t); }
    }

    /// Fin du programme : touches maintenues relâchées, puis attente des envois en cours (appuis brefs compris).
    pub fn fermer(&self) {
        self.relacher_tout();
        verrou(&self.taches).take();
        if let Some(f) = verrou(&self.fil).take() { let _ = f.join(); }
    }

    /// Essais : attend que la file d'envoi soit vide.
    #[cfg(test)]
    pub(crate) fn attendre_file(&self) {
        let (tx, rx) = std::sync::mpsc::channel();
        self.file(Tache::Signal(tx));
        let _ = rx.recv_timeout(Duration::from_secs(2));
    }

    /// Touches du profil le plus récent du jeu, relues quand le fichier change.
    fn touches(&self, jeu: &'static str) -> Result<HashMap<String, Touche>, Refus> {
        let mut c = verrou(&self.cache);
        let a_jour = c.as_ref().is_some_and(|c| c.jeu == jeu && c.verifie.is_some_and(|v| v.elapsed() < VERIFICATION));
        if !a_jour {
            let fichier = controles::fichier_recent(&self.documents, jeu);
            let date = fichier.as_ref().and_then(|f| std::fs::metadata(f).and_then(|m| m.modified()).ok());
            let meme = c.as_ref().is_some_and(|c| c.jeu == jeu && c.fichier == fichier && c.date == date && c.touches.is_ok());
            if meme {
                if let Some(c) = c.as_mut() { c.verifie = Some(Instant::now()); }
            } else {
                // Lecture pendant une écriture du jeu : fichier tronqué → « format », relu 2 s plus tard.
                let touches = match &fichier {
                    None => Err(Refus::ProfilAbsent),
                    Some(f) => std::fs::read(f).map_err(|_| Refus::ProfilAbsent)
                        .and_then(|o| controles::lire(&String::from_utf8_lossy(&o)).map_err(|_| Refus::Format)),
                };
                *c = Some(Cache { jeu, fichier, date, touches, verifie: Some(Instant::now()) });
            }
        }
        c.as_ref().map(|c| c.touches.clone()).unwrap_or(Err(Refus::ProfilAbsent))
    }

    fn compter_envoi(&self) -> bool {
        let mut e = verrou(&self.envois);
        let maintenant = Instant::now();
        while e.front().is_some_and(|t| maintenant.duration_since(*t) >= Duration::from_secs(1)) { e.pop_front(); }
        if e.len() >= ENVOIS_PAR_SECONDE { return false; }
        e.push_back(maintenant);
        true
    }

    /// Touche du Stream Deck enfoncée (`bas`) ou relâchée, pour la commande `id`. `secours` : touche
    /// choisie par le joueur dans le Stream Deck, utilisée si le profil n'en donne pas.
    pub fn executer(&self, client: u64, id: &str, bas: bool, secours: Option<Touche>) -> Result<(), Refus> {
        let cmd = commande(id).ok_or(Refus::Inconnue)?;
        if !bas {
            if cmd.maintien { self.relacher_si(|t| t.client == client && t.id == cmd.id); }
            return Ok(());
        }
        let jeu = match self.systeme.devant() { Devant::Jeu(j) => j, Devant::Admin => return Err(Refus::Admin), Devant::Autre => return Err(Refus::JeuDerriere) };
        *verrou(&self.dernier_jeu) = jeu;
        let du_profil = match self.touches(jeu) {
            Ok(t) => t.get(cmd.scs).copied(),
            Err(e) if secours.is_none() => return Err(e),
            Err(_) => None,
        };
        let touche = du_profil.or(secours).ok_or(Refus::SansTouche)?;
        if !self.compter_envoi() { return Err(Refus::TropVite); }
        if cmd.maintien {
            // Déjà tenue par ce client (deux « appui » de suite) : rien de plus.
            if verrou(&self.tenues).iter().any(|t| t.client == client && t.id == cmd.id) { return Ok(()); }
            self.file(Tache::Bas(touche));
            verrou(&self.tenues).push(Tenue { client, id: cmd.id, touche, fin: Instant::now() + MAINTIEN_MAX });
            return Ok(());
        }
        self.file(Tache::Bref(touche));
        Ok(())
    }

    fn relacher_si(&self, f: impl Fn(&Tenue) -> bool) {
        let parties: Vec<Tenue> = {
            let mut t = verrou(&self.tenues);
            let (a, b): (Vec<Tenue>, Vec<Tenue>) = t.drain(..).partition(|x| f(x));
            *t = b;
            a
        };
        for t in parties { self.file(Tache::Haut(t.touche)); }
    }

    /// Client parti : ses touches maintenues sont relâchées.
    pub fn depart(&self, client: u64) { self.relacher_si(|t| t.client == client); }

    /// Tout relâcher (arrêt de la passerelle).
    pub fn relacher_tout(&self) { self.relacher_si(|_| true); }

    /// Appelé souvent (4 fois par seconde) : relâche les touches tenues trop longtemps ou si le jeu est passé derrière.
    pub fn entretien(&self) {
        if verrou(&self.tenues).is_empty() { return; }
        let derriere = !matches!(self.systeme.devant(), Devant::Jeu(_));
        let maintenant = Instant::now();
        self.relacher_si(|t| derriere || maintenant >= t.fin);
    }

    /// État pour le plugin : jeu au premier plan, et pour chaque commande si le profil lui donne une
    /// touche (profil du jeu devant, sinon du dernier jeu vu).
    pub fn etat(&self) -> Value {
        let devant = self.systeme.devant();
        if let Devant::Jeu(j) = devant { *verrou(&self.dernier_jeu) = j; }
        let jeu = *verrou(&self.dernier_jeu);
        let (touches, erreur) = match self.touches(jeu) { Ok(t) => (t, None), Err(r) => (HashMap::new(), Some(r.code())) };
        let commandes: Map<String, Value> = COMMANDES.iter().map(|c| (c.id.to_string(), json!(touches.contains_key(c.scs)))).collect();
        json!({
            "devant": match devant { Devant::Jeu(_) => "jeu", Devant::Admin => "admin", Devant::Autre => "autre" },
            "jeu": jeu, "profil": erreur.unwrap_or("ok"), "commandes": commandes,
        })
    }
}

/// Traite une ligne du plugin, renvoie la réponse.
/// - `{"op":"commande","id":"feux","appui":true,"secours":{"touche":"l","ctrl":false,…}|null}`
///   → `{"op":"commande","id","appui","ok","raison"}` ;
/// - `{"op":"etat"}` → `{"op":"etat","devant","jeu","profil","commandes":{id: bool}}`.
pub fn traiter(e: &Envoyeur, ligne: &str) -> Value {
    let Ok(m) = serde_json::from_str::<Value>(ligne) else { return json!({ "op": "erreur", "raison": "json" }) };
    match m["op"].as_str() {
        Some("commande") => {
            let (Some(id), Some(appui)) = (m["id"].as_str(), m["appui"].as_bool()) else { return json!({ "op": "erreur", "raison": "message" }) };
            let secours = controles::touche_secours(&m["secours"]);
            let r = e.executer(0, id, appui, secours);
            // L'identifiant renvoyé vient de la liste, jamais du texte reçu.
            let id = commande(id).map_or("", |c| c.id);
            json!({ "op": "commande", "id": id, "appui": appui, "ok": r.is_ok(), "raison": r.err().map(Refus::code) })
        }
        Some("etat") => { let mut v = e.etat(); v["op"] = json!("etat"); v }
        _ => json!({ "op": "erreur", "raison": "message" }),
    }
}

#[cfg(test)]
mod tests;
