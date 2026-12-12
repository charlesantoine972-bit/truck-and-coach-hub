//! Boîte noire (Bloc 4, lot 4.6) et repérage des « Moments » : les dernières secondes de télémétrie, gardées
//! quand il se passe quelque chose (choc, amende, freinage brusque, coup de volant, excès de vitesse,
//! livraison, ou moment marqué par le joueur).
//!
//! Remplie par les messages déjà reçus du plugin (`Etat::sur_etat`) : aucune seconde écoute du port.
//! Le plugin n'envoie ni la pédale de frein ni le volant : freinage brusque et coup de volant sont reconnus
//! à l'accélération du camion (force G lissée de `suivi.rs`). Tous les seuils sont à régler en vrai jeu.
use crate::etat::{Etat, Evenement};
use crate::historique::ecrire_atomique;
use crate::js::{arrondi, en_nombre, fini, lire, nombre, texte, vrai};
use crate::mission::{cle_jeu, nom_vehicule};
use serde_json::{json, Map, Value};
use std::collections::{HashMap, VecDeque};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

/// Dossier des enregistrements, dans le dossier de données de l'appli.
pub const DOSSIER: &str = "Boîte noire";
/// Mémoire avant le moment, et temps encore enregistré après (on voit ce qui suit le choc).
pub const AVANT: Duration = Duration::from_secs(60);
pub const APRES: Duration = Duration::from_secs(5);
/// Nombre d'enregistrements gardés (les plus anciens sont effacés). Ceux qui contiennent un moment marqué par
/// le joueur ne comptent pas et ne sont jamais effacés tout seuls (décision de Charles, 12 décembre).
pub const GARDES: usize = 100;
/// Même genre de moment ignoré pendant ce délai (un choc fait monter les dégâts plusieurs fois de suite).
const REBOND: Duration = Duration::from_secs(10);
/// Au-delà de ce silence (jeu en pause, chargement, réduit), la mémoire repart de zéro.
const COUPURE: Duration = Duration::from_secs(3);

// Seuils (à régler en vrai jeu avec Charles).
/// Hausse d'usure d'une pièce ou de dégâts de la cargaison en un message (0..1) : 0,2 %.
const CHOC: f64 = 0.002;
/// Décélération lissée (en g) au-delà de laquelle le freinage est « brusque », au-dessus de 20 km/h.
const FREINAGE_G: f64 = 0.45;
const FREINAGE_KMH: f64 = 20.0;
/// Accélération latérale lissée (en g) d'un coup de volant, au-dessus de 30 km/h.
const VOLANT_G: f64 = 0.45;
const VOLANT_KMH: f64 = 30.0;
/// Freinage et coup de volant réarmés sous ce niveau (g).
const REARME_G: f64 = 0.3;
/// Excès de vitesse : plus de 20 km/h au-dessus de la limitation pendant 3 s.
const EXCES_KMH: f64 = 20.0;
const EXCES_DUREE: Duration = Duration::from_secs(3);
/// Sans dossier (tests, aperçus) : enregistrements gardés en mémoire.
const EN_MEMOIRE: usize = 20;

/// Genre d'un moment, tel qu'écrit dans les enregistrements.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Genre { Choc, Amende, Freinage, Volant, Vitesse, Livraison, Marque }

impl Genre {
    pub fn nom(self) -> &'static str {
        match self {
            Genre::Choc => "choc", Genre::Amende => "amende", Genre::Freinage => "freinage", Genre::Volant => "volant",
            Genre::Vitesse => "vitesse", Genre::Livraison => "livraison", Genre::Marque => "marque",
        }
    }
    const TOUS: [Genre; 7] = [Genre::Choc, Genre::Amende, Genre::Freinage, Genre::Volant, Genre::Vitesse, Genre::Livraison, Genre::Marque];
    fn rang(self) -> usize { self as usize }
}

/// Un relevé de la mémoire tournante.
#[derive(Debug, Clone, Copy)]
struct Releve {
    t: Instant,
    kmh: f64,
    limite: Option<f64>, // km/h, None = pas de limitation connue
    lon: f64,            // g, positif = accélère, négatif = freine
    lat: f64,            // g
    rpm: f64,
    rapport: f64,
    regulateur: f64,     // km/h, 0 = coupé
    x: f64,
    z: f64,
    degats: f64,         // cargaison 0..1
    usure: f64,          // usure la plus haute du camion et de la remorque, 0..1
}

/// Enregistrement déclenché, gardé `APRES` le premier moment ; les moments suivants s'y ajoutent.
struct EnCours {
    fin: Instant,
    debut: Instant,
    moments: Vec<Value>,
    contexte: Map<String, Value>,
}

pub(crate) struct BoiteNoire {
    releves: VecDeque<Releve>,
    en_cours: Option<EnCours>,
    derniers: [Option<Instant>; Genre::TOUS.len()],
    /// Usures (8 pièces) et dégâts de cargaison du message précédent ; remis à zéro si le véhicule change.
    usures_avant: Option<[f64; 9]>,
    vehicule_avant: Option<String>,
    exces_depuis: Option<Instant>,
    /// Un seul moment par excès, freinage ou coup de volant : réarmé quand on revient au calme.
    exces_signale: bool,
    freinage_arme: bool,
    volant_arme: bool,
    en_memoire: VecDeque<Value>,
    /// Enregistrements dont l'écriture a échoué, à retenter.
    a_ecrire: VecDeque<Value>,
    pub(crate) erreur: Option<String>,
}

impl Default for BoiteNoire {
    fn default() -> Self {
        BoiteNoire {
            releves: VecDeque::new(), en_cours: None, derniers: [None; Genre::TOUS.len()], usures_avant: None, vehicule_avant: None,
            exces_depuis: None, exces_signale: false, freinage_arme: true, volant_arme: true,
            en_memoire: VecDeque::new(), a_ecrire: VecDeque::new(), erreur: None,
        }
    }
}

impl BoiteNoire {
    /// Pause, chargement, saut de position : on ne compare plus aux relevés d'avant.
    fn oublier(&mut self) { self.usures_avant = None; self.exces_depuis = None; }
}

const PIECES: [&str; 8] = ["engine", "transmission", "cabin", "chassis", "wheels", "trailerChassis", "trailerWheels", "trailerBody"];

/// Usures 0..1 des 8 pièces (absente = -1) puis dégâts de la cargaison.
fn usures(s: &Value) -> [f64; 9] {
    let mut u = [-1.0; 9];
    for (i, p) in PIECES.iter().enumerate() { u[i] = fini(lire(s.get("wear"), p)).unwrap_or(-1.0); }
    u[8] = fini(s.get("cargoDamage")).unwrap_or(-1.0);
    u
}

/// Identité du véhicule et de la remorque : un changement fait sauter l'usure sans qu'il y ait de choc.
fn identite(s: &Value) -> String {
    let remorque = if vrai(s.get("trailerConnected")) { texte(lire(s.get("trailer"), "id")).unwrap_or_else(|| "remorque".into()) } else { String::new() };
    format!("{}|{}|{}", nom_vehicule(s.get("truck")), remorque, texte(lire(s.get("job"), "cargo")).unwrap_or_default())
}

fn arrondi_n(x: f64, n: i32) -> f64 { let p = 10f64.powi(n); (x * p).round() / p }

/// Identifiant d'enregistrement, seule forme acceptée pour un nom de fichier : `<ms>-<genre>`. Le genre est celui
/// du premier moment, ou « marque » dès que le joueur a marqué un moment dedans (le nom suffit alors à le protéger).
fn id_valide(id: &str) -> bool { horodatage_id(id).is_some() }

/// Heure (ms) d'un identifiant valide.
pub fn horodatage_id(id: &str) -> Option<u64> {
    let (ms, genre) = id.split_once('-')?;
    if ms.is_empty() || ms.len() > 16 || !ms.bytes().all(|b| b.is_ascii_digit()) || !Genre::TOUS.iter().any(|g| g.nom() == genre) { return None; }
    ms.parse().ok()
}

/// Saut de position entre deux relevés (changement de camion, téléportation, chargement de partie).
const SAUT_M: f64 = 100.0;

impl Etat {
    pub(crate) fn dossier_boite(&self) -> Option<PathBuf> { self.dossier().map(|d| d.join(DOSSIER)) }

    /// Relevé ajouté à la mémoire, puis moments repérés. Appelé après `force_g` (accélération lissée à jour).
    pub(crate) fn boite_noire(&mut self, s: &Value, t: Instant) {
        self.boite_tic(t); // un enregistrement terminé est fermé avant de repérer de nouveaux moments
        if vrai(s.get("paused")) { self.boite.oublier(); return; }
        let kmh = en_nombre(s.get("speed")) * 3.6;
        let kmh = if kmh.is_finite() { kmh } else { 0.0 };
        let limite = fini(s.get("speedLimit")).map(|v| v * 3.6).filter(|v| *v > 1.0);
        let (lat, lon) = self.g.map_or((0.0, 0.0), |g| (g[0], g[1]));
        let u = usures(s);
        let usure = u[..8].iter().copied().fold(0.0, f64::max);
        let (x, z) = (fini(s.get("x")).unwrap_or(0.0), fini(s.get("z")).unwrap_or(0.0));
        if self.boite.releves.back().is_some_and(|r| t.duration_since(r.t) > COUPURE) {
            self.boite_fermer(); // l'enregistrement en cours garde ses secondes d'avant la coupure
            self.boite.releves.clear();
            self.boite.oublier();
        }
        let b = &mut self.boite;
        // Deux camions identiques de la flotte ont le même nom : on reconnaît le changement au saut de position.
        if b.releves.back().is_some_and(|r| (r.x - x).hypot(r.z - z) > SAUT_M) { b.oublier(); }
        b.releves.push_back(Releve {
            t, kmh, limite, lon, lat,
            rpm: fini(s.get("rpm")).unwrap_or(0.0), rapport: fini(s.get("gear")).unwrap_or(0.0),
            regulateur: fini(s.get("cruise")).map_or(0.0, |c| c * 3.6),
            x, z, degats: u[8].max(0.0), usure,
        });
        // Un enregistrement ouvert garde ses 60 s d'avant, même prolongé par une marque.
        let debut = b.en_cours.as_ref().map(|e| e.debut);
        while b.releves.front().is_some_and(|r| t.duration_since(r.t) > AVANT + APRES && debut.is_none_or(|d| d.duration_since(r.t) > AVANT)) { b.releves.pop_front(); }

        // Choc : une pièce ou la cargaison prend d'un coup (même véhicule, même remorque, même cargaison).
        let id = identite(s);
        let mut choc: Option<(usize, f64)> = None;
        if b.vehicule_avant.as_deref() == Some(id.as_str()) {
            if let Some(avant) = b.usures_avant {
                for i in 0..9 {
                    if u[i] >= 0.0 && avant[i] >= 0.0 && u[i] - avant[i] >= CHOC && choc.is_none_or(|(_, d)| u[i] - avant[i] > d) { choc = Some((i, u[i] - avant[i])); }
                }
            }
        }
        b.usures_avant = Some(u);
        b.vehicule_avant = Some(id);
        // Excès de vitesse tenu `EXCES_DUREE` : un seul moment par excès.
        let exces = limite.is_some_and(|l| kmh > l + EXCES_KMH);
        let exces_tenu = match (exces, b.exces_depuis) {
            (false, _) => { b.exces_depuis = None; b.exces_signale = false; false }
            (true, None) => { b.exces_depuis = Some(t); false }
            (true, Some(d)) => !b.exces_signale && t.duration_since(d) >= EXCES_DUREE,
        };
        if exces_tenu { b.exces_signale = true; }
        // Freinage et coup de volant : un moment, puis réarmé sous `REARME_G` (comme les à-coups de `force_g`).
        let freinage = b.freinage_arme && kmh >= FREINAGE_KMH && lon <= -FREINAGE_G;
        if freinage { b.freinage_arme = false; } else if lon > -REARME_G { b.freinage_arme = true; }
        let volant = b.volant_arme && kmh >= VOLANT_KMH && lat.abs() >= VOLANT_G;
        if volant { b.volant_arme = false; } else if lat.abs() < REARME_G { b.volant_arme = true; }

        if let Some((i, d)) = choc {
            let piece = if i == 8 { "cargo" } else { PIECES[i] };
            self.moment(Genre::Choc, t, json!({ "piece": piece, "hausse": nombre(arrondi_n(d * 100.0, 1)) }));
        }
        if freinage { self.moment(Genre::Freinage, t, json!({ "g": nombre(arrondi_n(-lon, 2)) })); }
        if volant { self.moment(Genre::Volant, t, json!({ "g": nombre(arrondi_n(lat.abs(), 2)) })); }
        if exces_tenu { self.moment(Genre::Vitesse, t, json!({ "limite": limite.map_or(Value::Null, |l| nombre(l.round())) })); }
    }

    /// Nouveau moment : rattaché à l'enregistrement en cours, ou en ouvre un. `false` s'il est ignoré
    /// (même genre il y a moins de 10 s, ou aucun relevé du jeu depuis 3 s : une livraison annoncée après
    /// un écran de chargement n'a donc pas d'enregistrement, faute de relevés récents).
    pub(crate) fn moment(&mut self, genre: Genre, t: Instant, detail: Value) -> bool {
        let ms = self.ms();
        let r = genre.rang();
        // Marque du joueur : jamais refusée pour cause de délai. Seconde pression sur le même enregistrement : déjà gardé.
        if genre == Genre::Marque {
            if self.boite.en_cours.as_ref().is_some_and(|e| e.moments.iter().any(|m| m["genre"] == genre.nom())) { return true; }
        } else if self.boite.derniers[r].is_some_and(|d| t.duration_since(d) < REBOND) { return false; }
        let Some(dernier) = self.boite.releves.back().copied() else { return false };
        if t.duration_since(dernier.t) > COUPURE { return false; }
        self.boite.derniers[r] = Some(t);
        let mut m = json!({ "genre": genre.nom(), "at": ms, "kmh": nombre(arrondi_n(dernier.kmh, 1)),
            "limite": dernier.limite.map_or(Value::Null, |l| nombre(l.round())), "x": nombre(arrondi(dernier.x)), "z": nombre(arrondi(dernier.z)) });
        if let (Some(o), Value::Object(d)) = (m.as_object_mut(), detail) { o.extend(d); }
        self.emettre(Evenement::Moment(m.clone()));
        if let Some(e) = self.boite.en_cours.as_mut() {
            e.moments.push(m);
            if genre == Genre::Marque { e.fin = t + APRES; } // les 5 s qui suivent la marque sont gardées aussi
            return true;
        }
        let contexte = self.contexte_boite();
        self.boite.en_cours = Some(EnCours { fin: t + APRES, debut: t, moments: vec![m], contexte });
        true
    }

    /// Jeu, véhicule et mission au moment du déclenchement.
    fn contexte_boite(&self) -> Map<String, Value> {
        let l = self.live.as_ref();
        let mut c = Map::new();
        c.insert("jeu".into(), json!(cle_jeu(l.and_then(|l| l.get("game")))));
        c.insert("camion".into(), json!(nom_vehicule(l.and_then(|l| l.get("truck")))));
        if let Some(m) = &self.courante {
            let champ = |k: &str| m.get(k).cloned().unwrap_or(Value::Null);
            c.insert("mission".into(), json!({ "from": champ("from"), "to": champ("to"), "cargo": champ("cargo") }));
        }
        c
    }

    /// Enregistrement terminé (`APRES` écoulé) : écrit sur disque.
    pub(crate) fn boite_tic(&mut self, t: Instant) {
        if self.boite.en_cours.as_ref().is_some_and(|e| t >= e.fin) { self.boite_fermer(); }
    }

    /// Écrit tout de suite l'enregistrement en cours, s'il y en a un (coupure, fermeture de l'appli).
    pub(crate) fn boite_fermer(&mut self) {
        let Some(e) = self.boite.en_cours.take() else { return };
        let enr = enregistrement(&self.boite.releves, e);
        match self.dossier_boite() {
            Some(_) => { self.boite.a_ecrire.push_back(enr); self.boite_ecrire(true); }
            None => { let m = &mut self.boite.en_memoire; m.push_front(enr); m.truncate(EN_MEMOIRE); }
        }
    }

    /// Écrit les enregistrements en attente. Une écriture ratée (disque plein, antivirus…) n'est pas perdue : elle est
    /// retentée toutes les 10 s avec la sauvegarde. L'erreur est signalée une fois (`signaler`), pas à chaque essai.
    pub(crate) fn boite_ecrire(&mut self, signaler: bool) {
        let Some(d) = self.dossier_boite() else { return };
        while let Some(enr) = self.boite.a_ecrire.front() {
            match ranger(&d, enr) {
                Ok(()) => {
                    let id = enr["id"].as_str().unwrap_or_default().to_string();
                    self.boite.a_ecrire.pop_front();
                    self.boite.erreur = None;
                    self.emettre(Evenement::Enregistrement(Ok(id)));
                }
                Err(e) => {
                    let e = e.to_string();
                    if signaler { self.emettre(Evenement::Enregistrement(Err(format!("moment pas encore enregistré ({e}), nouvel essai dans 10 s")))); }
                    self.boite.erreur = Some(e);
                    break;
                }
            }
        }
        // Borné : on abandonne d'abord le plus ancien que le joueur n'a pas marqué.
        while self.boite.a_ecrire.len() > EN_MEMOIRE {
            let i = self.boite.a_ecrire.iter().position(|e| e["marque"] != true).unwrap_or(0);
            self.boite.a_ecrire.remove(i);
            self.emettre(Evenement::Enregistrement(Err("moment abandonné, trop d'écritures ratées".into())));
        }
    }

    /// Sans dossier (tests, aperçus) : liste des enregistrements gardés en mémoire.
    pub(crate) fn boite_liste_memoire(&self) -> Value { Value::Array(self.boite.en_memoire.iter().map(resume).collect()) }

    pub(crate) fn boite_lire_memoire(&self, id: &str) -> Option<Value> { self.boite.en_memoire.iter().find(|e| e["id"] == id).cloned() }

    pub(crate) fn boite_supprimer_memoire(&mut self, id: &str) -> bool {
        let avant = self.boite.en_memoire.len();
        self.boite.en_memoire.retain(|e| e["id"] != id);
        avant != self.boite.en_memoire.len()
    }
}

// Accès au disque : `liste`, `lire_un` et `supprimer` sont appelés par `Telemetrie` hors du verrou de l'état
// (le fil de réception n'attend pas) ; l'écriture (`ranger`) se fait sous le verrou, comme celle de donnees.json.

/// Liste des enregistrements du dossier, du plus récent au plus ancien (sans les relevés). Un enregistrement ne change
/// plus une fois écrit : son résumé est gardé dans `connus`, et seuls les nouveaux fichiers sont lus.
pub(crate) fn liste(dossier: &Path, connus: &mut HashMap<String, Value>) -> Value {
    let presents: Vec<(String, PathBuf)> = fichiers(dossier).into_iter().filter_map(|f| Some((f.file_stem()?.to_str()?.to_string(), f))).collect();
    connus.retain(|id, _| presents.iter().any(|(p, _)| p == id));
    for (id, f) in presents {
        if connus.contains_key(&id) { continue; }
        // Un fichier abîmé ou illisible est sauté.
        let lu = std::fs::read(&f).ok().and_then(|o| serde_json::from_slice::<Value>(&o).ok()).filter(|v| v["id"] == id.as_str() && v["moments"].is_array());
        if let Some(v) = lu { connus.insert(id, resume(&v)); }
    }
    let mut l: Vec<Value> = connus.values().cloned().collect();
    l.sort_by_key(|v| std::cmp::Reverse(v["at"].as_u64().unwrap_or(0)));
    Value::Array(l)
}

/// Enregistrement complet, `None` s'il n'existe pas, est illisible, ou si l'identifiant est refusé.
pub(crate) fn lire_un(dossier: &Path, id: &str) -> Option<Value> {
    if !id_valide(id) { return None; }
    std::fs::read(dossier.join(format!("{id}.json"))).ok().and_then(|o| serde_json::from_slice(&o).ok()).filter(complet)
}

/// Au moins un moment, et des colonnes de relevés de même longueur : l'interface peut l'afficher.
fn complet(e: &Value) -> bool {
    let n = e["releves"]["t"].as_array().map_or(0, Vec::len);
    n > 0 && e["moments"].as_array().is_some_and(|m| !m.is_empty())
        && ["kmh", "limite", "lon", "lat", "x", "z"].iter().all(|c| e["releves"][*c].as_array().is_some_and(|v| v.len() == n))
}

/// Efface un enregistrement ; `false` s'il n'existait pas ou n'a pas pu être effacé.
pub(crate) fn supprimer(dossier: &Path, id: &str) -> bool { id_valide(id) && std::fs::remove_file(dossier.join(format!("{id}.json"))).is_ok() }

/// Relevés de `debut - AVANT` à la fin, en colonnes (temps en ms depuis le premier moment).
fn enregistrement(releves: &VecDeque<Releve>, e: EnCours) -> Value {
    let premier = e.moments.first();
    let at = premier.and_then(|m| m["at"].as_u64()).unwrap_or(0);
    let genre = premier.and_then(|m| m["genre"].as_str()).unwrap_or("marque").to_string();
    let garde: Vec<&Releve> = releves.iter().filter(|r| r.t + AVANT >= e.debut).collect();
    let col = |f: &dyn Fn(&Releve) -> Value| Value::Array(garde.iter().map(|r| f(r)).collect());
    let releves = json!({
        "t": col(&|r| json!(decalage_ms(r.t, e.debut))),
        "kmh": col(&|r| nombre(arrondi_n(r.kmh, 1))),
        "limite": col(&|r| r.limite.map_or(Value::Null, |l| nombre(l.round()))),
        "lon": col(&|r| nombre(arrondi_n(r.lon, 3))),
        "lat": col(&|r| nombre(arrondi_n(r.lat, 3))),
        "rpm": col(&|r| nombre(r.rpm.round())),
        "rapport": col(&|r| nombre(r.rapport)),
        "regulateur": col(&|r| nombre(arrondi_n(r.regulateur, 1))),
        "x": col(&|r| nombre(arrondi(r.x))),
        "z": col(&|r| nombre(arrondi(r.z))),
        "degats": col(&|r| nombre(arrondi_n(r.degats, 4))),
        "usure": col(&|r| nombre(arrondi_n(r.usure, 4))),
    });
    let marque = e.moments.iter().any(|m| m["genre"] == Genre::Marque.nom());
    let mut o = Map::new();
    o.insert("id".into(), json!(format!("{at}-{}", if marque { Genre::Marque.nom() } else { &genre })));
    o.insert("version".into(), json!(1));
    o.insert("at".into(), json!(at));
    o.insert("genre".into(), json!(genre));
    o.insert("marque".into(), json!(marque));
    o.extend(e.contexte);
    o.insert("moments".into(), Value::Array(e.moments));
    o.insert("releves".into(), releves);
    Value::Object(o)
}

/// Temps de `t` par rapport au premier moment, en ms (négatif avant).
fn decalage_ms(t: Instant, debut: Instant) -> i64 {
    if t >= debut { t.duration_since(debut).as_millis() as i64 } else { -(debut.duration_since(t).as_millis() as i64) }
}

/// Résumé pour la liste : tout sauf les relevés.
fn resume(e: &Value) -> Value {
    let mut r = e.as_object().cloned().unwrap_or_default();
    let n = r.get("releves").and_then(|v| v["t"].as_array()).map_or(0, Vec::len);
    r.remove("releves");
    r.insert("nbReleves".into(), json!(n));
    Value::Object(r)
}

/// Écrit l'enregistrement (écriture sûre), puis efface les plus anciens au-delà de `GARDES`, sauf les marqués.
fn ranger(dossier: &Path, enr: &Value) -> std::io::Result<()> {
    std::fs::create_dir_all(dossier)?;
    let id = enr["id"].as_str().filter(|i| id_valide(i)).ok_or_else(|| std::io::Error::other("identifiant invalide"))?;
    ecrire_atomique(&dossier.join(format!("{id}.json")), &serde_json::to_vec(enr).map_err(std::io::Error::other)?)?;
    let mut fichiers = fichiers(dossier);
    fichiers.retain(|f| !f.file_stem().and_then(|s| s.to_str()).is_some_and(marque_par_le_joueur));
    if fichiers.len() > GARDES {
        fichiers.sort_by_key(|f| f.file_stem().and_then(|s| s.to_str()).and_then(horodatage_id).unwrap_or(0));
        for f in &fichiers[..fichiers.len() - GARDES] { let _ = std::fs::remove_file(f); }
    }
    // Restes d'une écriture coupée (arrêt brutal) : `<id>.json.tmp`.
    if let Ok(l) = std::fs::read_dir(dossier) {
        for p in l.filter_map(Result::ok).map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "tmp")) {
            if p.file_stem().and_then(|s| s.to_str()).and_then(|s| s.strip_suffix(".json")).is_some_and(|i| id_valide(i) && i != id) { let _ = std::fs::remove_file(&p); }
        }
    }
    Ok(())
}

/// Enregistrement à ne jamais effacer tout seul : `<ms>-marque`.
pub fn marque_par_le_joueur(id: &str) -> bool { id.split_once('-').is_some_and(|(_, g)| g == Genre::Marque.nom()) }

/// Fichiers d'enregistrement du dossier (`<ms>-<genre>.json`).
fn fichiers(dossier: &Path) -> Vec<PathBuf> {
    let Ok(l) = std::fs::read_dir(dossier) else { return Vec::new() };
    l.filter_map(Result::ok).map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "json") && p.file_stem().and_then(|s| s.to_str()).is_some_and(id_valide))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::historique;

    fn etat(kmh: f64, extra: Value) -> Value {
        let mut s = json!({ "type": "state", "speed": kmh / 3.6, "speedLimit": 80.0 / 3.6, "x": 100.0, "z": 200.0, "rpm": 1200, "gear": 10,
            "cruise": 0, "accel": [0, 0, 0], "cargoDamage": 0.0, "game": "ets2", "truck": { "id": "vehicle.daf.xf", "brand": "DAF", "name": "XF" },
            "wear": { "engine": 0.01, "transmission": 0.01, "cabin": 0.01, "chassis": 0.01, "wheels": 0.01,
                      "trailerChassis": -1, "trailerWheels": -1, "trailerBody": -1 } });
        if let (Some(o), Value::Object(e)) = (s.as_object_mut(), extra) { for (k, v) in e { o.insert(k, v); } }
        s
    }
    fn envoyer(e: &mut Etat, s: &Value, t: Instant) { e.recevoir(s.to_string().as_bytes(), t); e.tic(t); }
    fn rouler(e: &mut Etat, t0: Instant, de: u64, a: u64, s: &Value) { for i in de..a { envoyer(e, s, t0 + Duration::from_millis(i * 100)); } }
    // Mêmes chemins que `Telemetrie` (disque s'il y a un dossier, sinon mémoire).
    impl Etat {
        fn boite_liste(&self) -> Value { match self.dossier_boite() { Some(d) => liste(&d, &mut HashMap::new()), None => self.boite_liste_memoire() } }
        fn boite_lire(&self, id: &str) -> Option<Value> { match self.dossier_boite() { Some(d) => lire_un(&d, id), None => self.boite_lire_memoire(id) } }
        fn boite_supprimer(&mut self, id: &str) -> bool { match self.dossier_boite() { Some(d) => supprimer(&d, id), None => self.boite_supprimer_memoire(id) } }
    }
    fn genres(e: &Etat) -> Vec<String> { e.boite_liste().as_array().unwrap().iter().map(|r| r["genre"].as_str().unwrap().to_string()).collect() }

    #[test]
    fn choc_garde_60_s_avant_et_5_s_apres() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 900, &etat(70.0, json!({}))); // 90 s de route
        assert!(genres(&e).is_empty(), "rien ne se passe : rien n'est gardé");
        let choc = etat(40.0, json!({ "wear": { "engine": 0.01, "transmission": 0.01, "cabin": 0.05, "chassis": 0.01, "wheels": 0.01 } }));
        envoyer(&mut e, &choc, t0 + Duration::from_millis(90_000));
        assert!(e.prendre_evenements().iter().any(|v| matches!(v, Evenement::Moment(m) if m["genre"] == "choc" && m["piece"] == "cabin")));
        assert!(genres(&e).is_empty(), "gardé seulement 5 s après");
        rouler(&mut e, t0, 901, 960, &choc);
        assert_eq!(genres(&e), vec!["choc"]);
        let id = e.boite_liste()[0]["id"].as_str().unwrap().to_string();
        let enr = e.boite_lire(&id).unwrap();
        let t: Vec<i64> = enr["releves"]["t"].as_array().unwrap().iter().map(|v| v.as_i64().unwrap()).collect();
        assert!(t[0] <= -59_900 && t[0] >= -60_000, "60 s avant : {}", t[0]);
        assert!(*t.last().unwrap() >= 4_900, "5 s après : {}", t.last().unwrap());
        assert_eq!(enr["camion"], "DAF XF");
        assert_eq!(enr["jeu"], "ets2");
        assert!(e.boite_lire("../donnees").is_none(), "identifiant refusé");
    }

    #[test]
    fn changement_de_camion_n_est_pas_un_choc() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 50, &etat(50.0, json!({})));
        let autre = etat(50.0, json!({ "truck": { "id": "vehicle.scania.s", "brand": "Scania", "name": "S" },
            "wear": { "engine": 0.4, "transmission": 0.4, "cabin": 0.4, "chassis": 0.4, "wheels": 0.4 } }));
        rouler(&mut e, t0, 50, 200, &autre);
        assert!(genres(&e).is_empty());
    }

    #[test]
    fn freinage_volant_vitesse_amende_et_rebond() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 100, &etat(70.0, json!({})));
        // Freinage brusque : décélération de 0,6 g (z vers l'arrière : positif = freine), lissée sur quelques messages.
        rouler(&mut e, t0, 100, 110, &etat(60.0, json!({ "accel": [0, 0, 0.6 * 9.81] })));
        rouler(&mut e, t0, 110, 200, &etat(60.0, json!({})));
        // Excès de vitesse tenu 3 s (110 km/h pour 80) ; amende au milieu : même enregistrement si dans les 5 s.
        rouler(&mut e, t0, 200, 240, &etat(110.0, json!({})));
        e.sur_evenement(&json!({ "type": "gameplay", "id": "player.fined", "data": { "fine.amount": 300, "fine.offence": "speeding" } }), t0 + Duration::from_millis(24_000));
        rouler(&mut e, t0, 240, 320, &etat(110.0, json!({})));
        // Coup de volant : 0,5 g latéral.
        rouler(&mut e, t0, 320, 330, &etat(70.0, json!({ "accel": [0.5 * 9.81, 0, 0] })));
        rouler(&mut e, t0, 330, 420, &etat(70.0, json!({})));
        assert_eq!(genres(&e), vec!["volant", "vitesse", "freinage"]);
        let vitesse = &e.boite_liste()[1];
        let dedans: Vec<&str> = vitesse["moments"].as_array().unwrap().iter().map(|m| m["genre"].as_str().unwrap()).collect();
        assert_eq!(dedans, vec!["vitesse", "amende"], "l'amende rejoint l'enregistrement ouvert");
        assert_eq!(vitesse["moments"][0]["limite"], 80.0);
    }

    #[test]
    fn moment_marque_et_livraison_sur_disque() {
        let d = historique::tests::dossier("boite");
        let mut e = Etat::nouveau(Some(d.clone()));
        let t0 = Instant::now();
        assert!(!e.moment(Genre::Marque, t0, json!({})), "sans jeu : rien à garder");
        let job = json!({ "source.city": "Paris", "destination.city": "Lyon", "cargo": "Colis", "income": 5000 });
        rouler(&mut e, t0, 0, 100, &etat(50.0, json!({ "job": job, "trailerConnected": true, "odometer": 10.0 })));
        assert!(e.moment(Genre::Marque, t0 + Duration::from_millis(10_000), json!({})));
        rouler(&mut e, t0, 100, 160, &etat(50.0, json!({ "job": job, "trailerConnected": true, "odometer": 10.0 })));
        let l = e.boite_liste();
        assert_eq!(l[0]["genre"], "marque");
        assert_eq!(l[0]["mission"]["to"], "Lyon");
        assert!(l[0].get("releves").is_none() && l[0]["nbReleves"].as_u64().unwrap() > 100);
        let id = l[0]["id"].as_str().unwrap().to_string();
        assert!(d.join(DOSSIER).join(format!("{id}.json")).exists());
        // Livraison : moment repéré aussi.
        e.sur_evenement(&json!({ "type": "gameplay", "id": "job.delivered", "data": { "revenue": 5000 } }), t0 + Duration::from_millis(16_000));
        rouler(&mut e, t0, 160, 230, &etat(0.0, json!({})));
        assert_eq!(genres(&e), vec!["livraison", "marque"]);
        assert!(e.boite_supprimer(&id));
        assert!(!e.boite_supprimer(&id));
        assert_eq!(genres(&e), vec!["livraison"]);
    }

    #[test]
    fn moments_marques_jamais_effaces_ni_comptes() {
        let b = historique::tests::dossier("boite-marques").join(DOSSIER);
        for i in 0..5u64 { ranger(&b, &json!({ "id": format!("{i}-marque"), "at": i })).unwrap(); }
        for i in 0..(GARDES as u64 + 5) { ranger(&b, &json!({ "id": format!("{}-choc", 1000 + i), "at": 1000 + i })).unwrap(); }
        assert_eq!(fichiers(&b).len(), GARDES + 5, "100 enregistrements automatiques, plus les 5 marqués");
        assert!(b.join("0-marque.json").exists(), "le plus ancien est marqué : gardé");
        assert!(supprimer(&b, "0-marque"), "le joueur peut toujours l'effacer lui-même");
    }

    #[test]
    fn marque_pendant_un_choc_protege_l_enregistrement() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 100, &etat(70.0, json!({})));
        let choc = etat(40.0, json!({ "cargoDamage": 0.05 }));
        rouler(&mut e, t0, 100, 120, &choc);
        assert!(e.moment(Genre::Marque, t0 + Duration::from_millis(12_000), Value::Null));
        rouler(&mut e, t0, 121, 180, &choc);
        let l = e.boite_liste();
        assert_eq!(l.as_array().unwrap().len(), 1);
        assert_eq!(l[0]["genre"], "choc");
        assert_eq!(l[0]["marque"], true);
        assert!(marque_par_le_joueur(l[0]["id"].as_str().unwrap()));
    }

    #[test]
    fn marques_rapprochees_jamais_refusees_et_5_s_gardees() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 700, &etat(70.0, json!({})));
        let t = |s: f64| t0 + Duration::from_secs_f64(70.0 + s);
        let route = |e: &mut Etat, de: f64, a: f64| rouler(e, t0, 700 + (de * 10.0) as u64, 700 + (a * 10.0) as u64, &etat(70.0, json!({})));
        assert!(e.moment(Genre::Marque, t(0.0), Value::Null));
        assert!(e.moment(Genre::Marque, t(0.1), Value::Null), "seconde pression : déjà gardé");
        route(&mut e, 0.0, 8.0);
        assert!(e.moment(Genre::Amende, t(8.0), Value::Null)); // nouvel enregistrement, 8 s après la première marque
        route(&mut e, 8.0, 12.0);
        assert!(e.moment(Genre::Marque, t(12.0), Value::Null), "moins de 10 s… ou plus : jamais refusée");
        route(&mut e, 12.0, 20.0);
        let l = e.boite_liste();
        assert_eq!(l.as_array().unwrap().len(), 2);
        assert_eq!((l[0]["genre"].as_str(), l[0]["marque"].as_bool()), (Some("amende"), Some(true)));
        assert_eq!(l[1]["moments"].as_array().unwrap().len(), 1, "une seule marque pour deux pressions");
        let enr = e.boite_lire(l[0]["id"].as_str().unwrap()).unwrap();
        let temps = enr["releves"]["t"].as_array().unwrap();
        assert!(temps[0].as_i64().unwrap() <= -59_900, "60 s d'avant gardées malgré la prolongation");
        assert!(temps.last().unwrap().as_i64().unwrap() >= 8_800, "5 s après la marque posée 4 s plus tard");
    }

    #[test]
    fn ecriture_ratee_retentee_et_signalee_une_fois() {
        let d = historique::tests::dossier("boite-ratee");
        std::fs::write(d.join(DOSSIER), b"un fichier a la place du dossier").unwrap();
        let mut e = Etat::nouveau(Some(d.clone()));
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 100, &etat(70.0, json!({})));
        assert!(e.moment(Genre::Marque, t0 + Duration::from_secs(10), Value::Null));
        rouler(&mut e, t0, 100, 400, &etat(70.0, json!({}))); // 30 s : plusieurs essais
        let erreurs = e.prendre_evenements().iter().filter(|v| matches!(v, Evenement::Enregistrement(Err(_)))).count();
        assert_eq!(erreurs, 1);
        assert!(e.boite.erreur.is_some());
        // L'appli se ferme juste après que le problème est réglé : dernier essai à la fermeture.
        std::fs::remove_file(d.join(DOSSIER)).unwrap();
        e.arreter(t0 + Duration::from_millis(40_100));
        assert_eq!(genres(&e), vec!["marque"], "rien n'est perdu");
        assert!(e.boite.erreur.is_none());
    }

    #[test]
    fn nombre_borne_sur_disque() {
        let d = historique::tests::dossier("boite-borne");
        let b = d.join(DOSSIER);
        for i in 0..(GARDES as u64 + 5) {
            ranger(&b, &json!({ "id": format!("{}-choc", 1000 + i), "at": 1000 + i, "moments": [] })).unwrap();
        }
        assert_eq!(fichiers(&b).len(), GARDES);
        assert!(!b.join("1000-choc.json").exists(), "les plus anciens sont effacés");
        std::fs::write(b.join("2000-choc.json"), b"{pas du json").unwrap();
        let mut connus = HashMap::new();
        assert_eq!(liste(&b, &mut connus).as_array().unwrap().len(), GARDES, "fichier abîmé sauté");
        // Liste gardée : un fichier effacé disparaît, un nouveau apparaît.
        assert!(lire_un(&b, "1050-choc").is_none(), "sans relevés : rien à montrer");
        assert!(supprimer(&b, "1050-choc"));
        ranger(&b, &json!({ "id": "3000-amende", "at": 3000, "moments": [] })).unwrap();
        let l = liste(&b, &mut connus);
        assert_eq!(l[0]["id"], "3000-amende");
        assert!(!l.as_array().unwrap().iter().any(|e| e["id"] == "1050-choc"));
    }

    #[test]
    fn exces_prolonge_ou_longue_courbe_un_seul_moment() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 100, &etat(70.0, json!({})));
        rouler(&mut e, t0, 100, 700, &etat(110.0, json!({}))); // 60 s à 110 pour 80
        rouler(&mut e, t0, 700, 800, &etat(70.0, json!({})));
        rouler(&mut e, t0, 800, 1400, &etat(70.0, json!({ "accel": [0.5 * 9.81, 0, 0] }))); // 60 s de courbe serrée
        rouler(&mut e, t0, 1400, 1500, &etat(70.0, json!({})));
        assert_eq!(genres(&e), vec!["volant", "vitesse"]);
        // Nouvel excès après être revenu sous la limite : nouveau moment.
        rouler(&mut e, t0, 1500, 1600, &etat(110.0, json!({})));
        rouler(&mut e, t0, 1600, 1700, &etat(70.0, json!({})));
        assert_eq!(genres(&e), vec!["vitesse", "volant", "vitesse"]);
    }

    #[test]
    fn pause_courte_reparation_remorque_ou_saut_ne_sont_pas_des_chocs() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 50, &etat(50.0, json!({})));
        let use_plus = |v: f64| json!({ "engine": v, "transmission": 0.01, "cabin": 0.01, "chassis": 0.01, "wheels": 0.01 });
        // Pause d'une seconde (chargement rapide), puis usure plus haute.
        rouler(&mut e, t0, 50, 60, &etat(0.0, json!({ "paused": true })));
        rouler(&mut e, t0, 60, 100, &etat(50.0, json!({ "wear": use_plus(0.2) })));
        // Réparation (usure qui baisse) : rien.
        rouler(&mut e, t0, 100, 150, &etat(50.0, json!({ "wear": use_plus(0.0) })));
        // Autre remorque attelée : son usure ne compte pas comme un choc.
        rouler(&mut e, t0, 150, 200, &etat(50.0, json!({ "wear": { "engine": 0.0, "transmission": 0.01, "cabin": 0.01, "chassis": 0.01, "wheels": 0.01, "trailerChassis": 0.3 }, "trailerConnected": true, "trailer": { "id": "fourgon" } })));
        // Même modèle de camion, autre camion de la flotte : saut de position.
        rouler(&mut e, t0, 200, 250, &etat(50.0, json!({ "wear": use_plus(0.5), "x": 90_000.0 })));
        assert!(genres(&e).is_empty());
        // Après une réparation, un vrai choc est bien vu.
        rouler(&mut e, t0, 250, 251, &etat(50.0, json!({ "wear": use_plus(0.6), "x": 90_000.0 })));
        rouler(&mut e, t0, 251, 320, &etat(50.0, json!({ "wear": use_plus(0.6), "x": 90_000.0 })));
        assert_eq!(genres(&e), vec!["choc"]);
    }

    #[test]
    fn coupure_pendant_un_enregistrement_garde_les_secondes_d_avant() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        rouler(&mut e, t0, 0, 700, &etat(70.0, json!({})));
        let choc = etat(40.0, json!({ "cargoDamage": 0.05 }));
        envoyer(&mut e, &choc, t0 + Duration::from_millis(70_000));
        // Plus rien pendant 4 s (jeu réduit), puis reprise.
        rouler(&mut e, t0, 741, 760, &choc);
        let id = e.boite_liste()[0]["id"].as_str().unwrap().to_string();
        let t = e.boite_lire(&id).unwrap()["releves"]["t"].as_array().unwrap()[0].as_i64().unwrap();
        assert!(t <= -59_900, "60 s d'avant gardées : {t}");
        assert_eq!(e.boite_liste()[0]["moments"][0]["piece"], "cargo");
    }

    #[test]
    fn livraison_garde_la_mission_et_fermeture_ecrit_l_enregistrement() {
        let mut e = Etat::nouveau(None);
        let t0 = Instant::now();
        let job = json!({ "source.city": "Paris", "destination.city": "Lyon", "cargo": "Colis", "income": 5000 });
        rouler(&mut e, t0, 0, 100, &etat(20.0, json!({ "job": job, "trailerConnected": true })));
        e.sur_evenement(&json!({ "type": "gameplay", "id": "job.delivered", "data": { "revenue": 5000 } }), t0 + Duration::from_millis(10_000));
        e.arreter(t0 + Duration::from_millis(10_100)); // l'appli se ferme moins de 5 s après
        assert_eq!(e.boite_liste()[0]["genre"], "livraison");
        assert_eq!(e.boite_liste()[0]["mission"]["to"], "Lyon");
    }
}
