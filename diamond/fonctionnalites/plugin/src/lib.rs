//! Plugin de télémétrie du jeu (ETS2 / ATS) propre à Diamond : `truck_coach_hub_diamond.dll`.
//!
//! Le jeu charge la DLL depuis `bin\win_x64\plugins` et appelle `scs_telemetry_init` puis, à chaque
//! image, les fonctions enregistrées ici. Le plugin lit les canaux et configurations du SDK officiel
//! de SCS et les envoie à Diamond en JSON sur UDP local (`127.0.0.1:47321`), environ 10 fois par
//! seconde. Il n'affiche rien et ne modifie rien dans le jeu ; si l'appli est fermée, les messages
//! sont perdus et le jeu continue normalement.
//!
//! Sûreté : le code tourne dans le processus du jeu, un plantage ferait tomber le jeu. Chaque fonction
//! appelée par le jeu passe par [`proteger`] (`catch_unwind`) : une erreur Rust est rattrapée et la
//! fonction rend une valeur neutre. La DLL est compilée avec `crt-static` (aucune DLL d'exécution
//! Visual C++ à installer chez le joueur) et `panic = "unwind"` (profil release de l'espace de travail).
pub mod message;
pub mod sdk;
#[cfg(test)]
mod tests;

use message::{Attribut, Configs, Releves, Valeur};
use sdk::*;
use std::ffi::{c_void, CStr, CString};
use std::net::{SocketAddr, UdpSocket};
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::{Mutex, MutexGuard};
use std::time::{Duration, Instant};

/// Port UDP de Diamond (différent du 47311 de la version classique : les deux peuvent tourner ensemble).
pub const PORT: u16 = 47321;
/// Version écrite dans chaque message « state » (champ `plugin`).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
/// Intervalle minimal entre deux messages « state » envoyés en fin d'image.
const CADENCE: Duration = Duration::from_millis(100);
/// Garde-fou : nombre maximal d'attributs lus dans une configuration.
const ATTRIBUTS_MAX: usize = 4096;
const PREFIXE_JOURNAL: &str = "[Truck & Coach Hub Diamond]";

/// Exécute `f` en rattrapant toute panique : rien ne doit remonter jusqu'au jeu.
fn proteger<R>(defaut: R, f: impl FnOnce() -> R) -> R {
    catch_unwind(AssertUnwindSafe(f)).unwrap_or(defaut)
}

/// Canaux lus. Le contexte passé au jeu est `position + 1` dans cette liste (jamais nul).
#[derive(Debug, Clone, Copy, PartialEq)]
enum Canal {
    LocalScale, Speed, Odometer, Placement, NavDistance, NavTime, SpeedLimit, Fuel, FuelRange, Engine,
    ParkingBrake, CargoDamage, GameTime, RestStop, MandatoryBreak, TrailerConnected, Accel, Gear, Rpm,
    Cruise, FuelAvg, FuelWarning, Wear(usize),
}

/// Nom du canal, nom de repli (anciennes versions du jeu, sans multi-remorques), type de valeur.
const CANAUX: [(Canal, &str, Option<&str>, u32); 30] = [
    (Canal::LocalScale, "local.scale", None, TYPE_FLOAT),
    (Canal::Speed, "truck.speed", None, TYPE_FLOAT),
    (Canal::Odometer, "truck.odometer", None, TYPE_FLOAT),
    (Canal::Placement, "truck.world.placement", None, TYPE_DPLACEMENT),
    (Canal::NavDistance, "truck.navigation.distance", None, TYPE_FLOAT),
    (Canal::NavTime, "truck.navigation.time", None, TYPE_FLOAT),
    (Canal::SpeedLimit, "truck.navigation.speed.limit", None, TYPE_FLOAT),
    (Canal::Fuel, "truck.fuel.amount", None, TYPE_FLOAT),
    (Canal::FuelRange, "truck.fuel.range", None, TYPE_FLOAT),
    (Canal::Engine, "truck.engine.enabled", None, TYPE_BOOL),
    (Canal::ParkingBrake, "truck.brake.parking", None, TYPE_BOOL),
    (Canal::CargoDamage, "job.cargo.damage", None, TYPE_FLOAT),
    (Canal::GameTime, "game.time", None, TYPE_U32),
    (Canal::RestStop, "rest.stop", None, TYPE_S32),
    // Pause obligatoire des conducteurs (SDK 1.16, ETS2 1.60+) : absente des anciennes versions.
    (Canal::MandatoryBreak, "mandatory.break", None, TYPE_S32),
    (Canal::TrailerConnected, "trailer.0.connected", Some("trailer.connected"), TYPE_BOOL),
    // Force G (confort des passagers en car) : accélération dans le repère du véhicule.
    (Canal::Accel, "truck.local.acceleration.linear", None, TYPE_FVECTOR),
    (Canal::Gear, "truck.displayed.gear", None, TYPE_S32),
    (Canal::Rpm, "truck.engine.rpm", None, TYPE_FLOAT),
    (Canal::Cruise, "truck.cruise_control", None, TYPE_FLOAT),
    (Canal::FuelAvg, "truck.fuel.consumption.average", None, TYPE_FLOAT),
    (Canal::FuelWarning, "truck.fuel.warning", None, TYPE_BOOL),
    (Canal::Wear(0), "truck.wear.engine", None, TYPE_FLOAT),
    (Canal::Wear(1), "truck.wear.transmission", None, TYPE_FLOAT),
    (Canal::Wear(2), "truck.wear.cabin", None, TYPE_FLOAT),
    (Canal::Wear(3), "truck.wear.chassis", None, TYPE_FLOAT),
    (Canal::Wear(4), "truck.wear.wheels", None, TYPE_FLOAT),
    (Canal::Wear(5), "trailer.0.wear.chassis", Some("trailer.wear.chassis"), TYPE_FLOAT),
    (Canal::Wear(6), "trailer.0.wear.wheels", Some("trailer.wear.wheels"), TYPE_FLOAT),
    (Canal::Wear(7), "trailer.0.wear.body", Some("trailer.wear.body"), TYPE_FLOAT),
];

/// Valeur d'un canal copiée hors de la mémoire du jeu. `None` = le jeu n'a pas de valeur.
#[derive(Debug, Clone, Copy, PartialEq)]
enum Brut {
    Float(f32),
    Bool(bool),
    U32(u32),
    S32(i32),
    Vecteur([f32; 3]),
    Placement([f64; 3], f32),
}

impl Releves {
    /// Range la valeur d'un canal. Sans valeur : 0 / faux, sauf la position qui reste la dernière connue
    /// (même règle que l'ancien plugin). Une valeur d'un autre type que celui demandé est ignorée.
    fn ranger(&mut self, canal: Canal, v: Option<Brut>) {
        use Canal::*;
        let flottant = |v: Option<Brut>| match v { Some(Brut::Float(x)) => Some(x), None => Some(0.0), _ => None };
        match canal {
            Placement => if let Some(Brut::Placement(p, cap)) = v { [self.x, self.y, self.z] = p; self.heading = cap; },
            Accel => match v { Some(Brut::Vecteur(a)) => self.accel = a, None => self.accel = [0.0; 3], _ => {} },
            Engine | ParkingBrake | TrailerConnected | FuelWarning => {
                let b = match v { Some(Brut::Bool(b)) => b, None => false, _ => return };
                *match canal { Engine => &mut self.engine, ParkingBrake => &mut self.parking_brake,
                    TrailerConnected => &mut self.trailer_connected, _ => &mut self.fuel_warning } = b;
            }
            GameTime => match v { Some(Brut::U32(n)) => self.game_time = n, None => self.game_time = 0, _ => {} },
            RestStop | MandatoryBreak | Gear => {
                let n = match v { Some(Brut::S32(n)) => n, None => 0, _ => return };
                *match canal { RestStop => &mut self.rest_stop, MandatoryBreak => &mut self.mandatory_break, _ => &mut self.gear } = n;
            }
            _ => {
                let Some(x) = flottant(v) else { return };
                *match canal {
                    LocalScale => &mut self.local_scale, Speed => &mut self.speed, Odometer => &mut self.odometer,
                    NavDistance => &mut self.nav_distance, NavTime => &mut self.nav_time, SpeedLimit => &mut self.speed_limit,
                    Fuel => &mut self.fuel, FuelRange => &mut self.fuel_range, CargoDamage => &mut self.cargo_damage,
                    Rpm => &mut self.rpm, Cruise => &mut self.cruise, FuelAvg => &mut self.fuel_avg,
                    Wear(i) if i < 8 => &mut self.wear[i],
                    _ => return,
                } = x;
            }
        }
    }
}

/// État du plugin entre deux appels du jeu.
struct Plugin {
    jeu: String,
    version_jeu: u32,
    pause: bool,
    pause_obligatoire: bool,
    releves: Releves,
    configs: Configs,
    envoi: Option<UdpSocket>,
    destination: SocketAddr,
    dernier_envoi: Option<Instant>,
}

impl Plugin {
    fn nouveau(jeu: String, version_jeu: u32, port: u16) -> Self {
        // Socket non bloquant : un envoi ne fait jamais attendre le jeu. Sans socket, rien n'est envoyé.
        let envoi = UdpSocket::bind(("127.0.0.1", 0)).and_then(|s| s.set_nonblocking(true).map(|_| s)).ok();
        Plugin {
            jeu, version_jeu, pause: true, pause_obligatoire: false, releves: Releves::default(),
            configs: Configs::default(), envoi, destination: SocketAddr::from(([127, 0, 0, 1], port)), dernier_envoi: None,
        }
    }

    fn envoyer(&self, msg: &str) {
        if let Some(s) = &self.envoi { let _ = s.send_to(msg.as_bytes(), self.destination); }
    }

    fn envoyer_etat(&self) {
        self.envoyer(&message::etat(&message::Etat {
            version_plugin: VERSION, jeu: &self.jeu, version_jeu: self.version_jeu, pause: self.pause,
            premier_plan: jeu_au_premier_plan(), pause_obligatoire: self.pause_obligatoire,
            releves: &self.releves, configs: &self.configs,
        }));
    }

    fn fin_image(&mut self, t: Instant) {
        if self.dernier_envoi.is_none_or(|d| t.duration_since(d) >= CADENCE) {
            self.dernier_envoi = Some(t);
            self.envoyer_etat();
        }
    }

    fn configuration(&mut self, id: &str, attrs: &[Attribut]) {
        let vide = attrs.is_empty();
        if id == "bus_job" {
            self.configs.bus_job = if vide { "null".into() } else { message::attributs_indexes(attrs) };
            self.envoyer_etat();
            return;
        }
        let data = if vide { "null".into() } else { message::attributs(attrs) };
        match id {
            "truck" => self.configs.truck = data.clone(),
            "job" => self.configs.job = data.clone(),
            "trailer.0" | "trailer" => self.configs.trailer = data.clone(),
            _ => {} // car_job, nouveautés du jeu… : transmises telles quelles pour le diagnostic
        }
        self.envoyer(&message::config(id, &data));
        self.envoyer_etat();
    }

    fn evenement(&self, id: &str, attrs: &[Attribut]) {
        self.envoyer(&message::evenement(id, &message::attributs(attrs), self.releves.odometer));
    }
}

static PLUGIN: Mutex<Option<Plugin>> = Mutex::new(None);

/// Verrou de l'état ; s'il a été « empoisonné » par une panique rattrapée, on continue avec l'état tel quel.
fn plugin() -> MutexGuard<'static, Option<Plugin>> { PLUGIN.lock().unwrap_or_else(|p| p.into_inner()) }

/// Vrai si la fenêtre au premier plan appartient au jeu (sinon : Alt+Tab, bureau, autre appli).
#[cfg(windows)]
fn jeu_au_premier_plan() -> bool {
    #[link(name = "user32")]
    extern "system" {
        fn GetForegroundWindow() -> *mut c_void;
        fn GetWindowThreadProcessId(fenetre: *mut c_void, processus: *mut u32) -> u32;
        fn IsIconic(fenetre: *mut c_void) -> i32;
    }
    // SAFETY : appels Win32 sans précondition ; `processus` pointe vers une variable locale.
    unsafe {
        let w = GetForegroundWindow();
        if w.is_null() { return false; }
        let mut processus = 0u32;
        GetWindowThreadProcessId(w, &mut processus);
        processus == std::process::id() && IsIconic(w) == 0
    }
}
#[cfg(not(windows))]
fn jeu_au_premier_plan() -> bool { false }

/// Port de destination : celui de Diamond, ou celui d'un essai.
fn port() -> u16 {
    #[cfg(test)]
    { let p = tests::PORT_ESSAI.load(std::sync::atomic::Ordering::SeqCst); if p != 0 { return p; } }
    PORT
}

/// Chaîne du jeu → `String` (vide si nulle).
///
/// # Safety
/// `s` est nul ou pointe vers une chaîne C terminée par un zéro, valide pendant l'appel.
unsafe fn chaine(s: scs_string_t) -> String {
    if s.is_null() { String::new() } else { CStr::from_ptr(s).to_string_lossy().into_owned() }
}

/// Copie une valeur du SDK, selon son type.
///
/// # Safety
/// `v` décrit une valeur valide du SDK (le champ lu de l'union est celui de `type_`).
unsafe fn valeur(v: &scs_value_t) -> Valeur {
    match v.type_ {
        TYPE_BOOL => Valeur::Bool(v.value.bool_ != 0),
        TYPE_S32 => Valeur::S32(v.value.s32),
        TYPE_U32 => Valeur::U32(v.value.u32_),
        TYPE_U64 => Valeur::U64(v.value.u64_),
        TYPE_S64 => Valeur::S64(v.value.s64),
        TYPE_FLOAT => Valeur::Float(v.value.float),
        TYPE_DOUBLE => Valeur::Double(v.value.double),
        TYPE_STRING => Valeur::Texte(chaine(v.value.string)),
        _ => Valeur::Autre,
    }
}

/// Copie la liste d'attributs (terminée par un nom nul).
///
/// # Safety
/// `a` est nul ou pointe vers un tableau d'attributs du SDK terminé par un élément de nom nul.
unsafe fn attributs(mut a: *const scs_named_value_t) -> Vec<Attribut> {
    let mut liste = Vec::new();
    while !a.is_null() && !(*a).name.is_null() && liste.len() < ATTRIBUTS_MAX {
        let n = &*a;
        liste.push(Attribut { nom: chaine(n.name), index: n.index, valeur: valeur(&n.value) });
        a = a.add(1);
    }
    liste
}

/// Copie la valeur d'un canal si elle a le type attendu.
///
/// # Safety
/// `v` est nul ou pointe vers une valeur valide du SDK.
unsafe fn brut(v: *const scs_value_t) -> Result<Option<Brut>, ()> {
    let Some(v) = v.as_ref() else { return Ok(None) };
    Ok(Some(match v.type_ {
        TYPE_FLOAT => Brut::Float(v.value.float),
        TYPE_BOOL => Brut::Bool(v.value.bool_ != 0),
        TYPE_U32 => Brut::U32(v.value.u32_),
        TYPE_S32 => Brut::S32(v.value.s32),
        TYPE_FVECTOR => { let a = v.value.fvector; Brut::Vecteur([a.x, a.y, a.z]) }
        TYPE_DPLACEMENT => { let p = v.value.dplacement; Brut::Placement([p.position.x, p.position.y, p.position.z], p.orientation.heading) }
        _ => return Err(()),
    }))
}

extern "system" fn sur_evenement(evenement: u32, info: *const c_void, _contexte: scs_context_t) {
    proteger((), || {
        // Copie des données du jeu avant de prendre le verrou.
        let config = match evenement {
            EVENT_CONFIGURATION | EVENT_GAMEPLAY => {
                // SAFETY : pour ces deux évènements, le SDK passe un `scs_telemetry_configuration_t`
                // (ou `..._gameplay_event_t`, même forme) valide pendant l'appel.
                let Some(i) = (unsafe { info.cast::<scs_telemetry_configuration_t>().as_ref() }) else { return };
                if i.id.is_null() { return; }
                Some(unsafe { (chaine(i.id), attributs(i.attributes)) })
            }
            _ => None,
        };
        let mut garde = plugin();
        let Some(p) = garde.as_mut() else { return };
        match (evenement, config) {
            (EVENT_FRAME_END, _) => p.fin_image(Instant::now()),
            (EVENT_PAUSED | EVENT_STARTED, _) => { p.pause = evenement == EVENT_PAUSED; p.envoyer_etat(); }
            (EVENT_CONFIGURATION, Some((id, attrs))) => p.configuration(&id, &attrs),
            (EVENT_GAMEPLAY, Some((id, attrs))) => p.evenement(&id, &attrs),
            _ => {}
        }
    })
}

extern "system" fn sur_canal(_nom: scs_string_t, _index: u32, valeur: *const scs_value_t, contexte: scs_context_t) {
    proteger((), || {
        let Some(&(canal, ..)) = (contexte as usize).checked_sub(1).and_then(|i| CANAUX.get(i)) else { return };
        // SAFETY : le SDK passe une valeur valide pendant l'appel, ou un pointeur nul.
        let Ok(v) = (unsafe { brut(valeur) }) else { return };
        if let Some(p) = plugin().as_mut() { p.releves.ranger(canal, v); }
    })
}

/// Écrit une ligne dans le journal du jeu (`game.log.txt`).
fn journal(log: scs_log_t, niveau: u32, texte: &str) {
    if let (Some(log), Ok(c)) = (log, CString::new(format!("{PREFIXE_JOURNAL} {texte}"))) {
        // SAFETY : fonction fournie par le jeu, chaîne valide pendant l'appel.
        unsafe { log(niveau, c.as_ptr()) }
    }
}

/// Point d'entrée appelé par le jeu au chargement du plugin.
///
/// # Safety
/// Appelée par le jeu avec des paramètres du SDK valides pendant l'appel.
#[no_mangle]
pub unsafe extern "system" fn scs_telemetry_init(version: u32, params: *const c_void) -> scs_result_t {
    let r = proteger(SCS_RESULT_GENERIC_ERROR, || {
        if version != VERSION_1_00 && version != VERSION_1_01 { return SCS_RESULT_UNSUPPORTED; }
        // SAFETY : pour ces versions, le SDK passe un `scs_telemetry_init_params_v100_t` valide.
        let Some(p) = (unsafe { params.cast::<scs_telemetry_init_params_v100_t>().as_ref() }) else { return SCS_RESULT_INVALID_PARAMETER };
        let log = p.common.log;
        let jeu = unsafe { chaine(p.common.game_id) };
        if jeu != "eut2" && jeu != "ats" {
            journal(log, LOG_WARNING, "Jeu non pris en charge.");
            return SCS_RESULT_UNSUPPORTED;
        }
        let (Some(evenement), Some(canal)) = (p.register_for_event, p.register_for_channel) else { return SCS_RESULT_UNSUPPORTED };

        // État prêt avant les enregistrements (le verrou n'est pas gardé pendant les appels au jeu).
        *plugin() = Some(Plugin::nouveau(jeu, p.common.game_version, port()));

        // SAFETY : fonctions fournies par le jeu ; nos rappels restent valides tant que la DLL est chargée.
        unsafe {
            for e in [EVENT_FRAME_END, EVENT_PAUSED, EVENT_STARTED, EVENT_CONFIGURATION, EVENT_GAMEPLAY] {
                // gameplay : jeux 1.35 et plus ; un refus est sans conséquence.
                evenement(e, sur_evenement, std::ptr::null_mut());
            }
            for (i, &(c, nom, repli, type_)) in CANAUX.iter().enumerate() {
                let contexte = (i + 1) as scs_context_t;
                let ok = [Some(nom), repli].into_iter().flatten().any(|n| {
                    let n = CString::new(n).unwrap_or_default();
                    canal(n.as_ptr(), SCS_U32_NIL, type_, CHANNEL_FLAG_NONE, sur_canal, contexte) == SCS_RESULT_OK
                });
                if c == Canal::MandatoryBreak {
                    if let Some(p) = plugin().as_mut() { p.pause_obligatoire = ok; }
                }
            }
        }
        journal(log, LOG_MESSAGE, &format!("Plugin {VERSION} actif (UDP 127.0.0.1:{}).", port()));
        SCS_RESULT_OK
    });
    // Refus ou panique rattrapée : aucun état laissé derrière (le jeu n'appellera pas shutdown).
    if r != SCS_RESULT_OK { proteger((), || { plugin().take(); }); }
    r
}

/// Appelée par le jeu avant de décharger le plugin : prévient l'appli et ferme le socket.
#[no_mangle]
pub extern "system" fn scs_telemetry_shutdown() {
    proteger((), || {
        if let Some(p) = plugin().take() { p.envoyer(message::ARRET); }
    })
}
