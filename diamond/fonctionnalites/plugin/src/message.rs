//! Messages envoyés à l'appli (JSON sur UDP local). Même forme, mêmes champs, même ordre et mêmes
//! arrondis que le plugin 1.5.0 utilisé jusqu'ici : la télémétrie de Diamond les lit sans changement.
//! Seule différence voulue : un nombre non fini (NaN, infini) est écrit `null`, alors que l'ancien
//! plugin écrivait `nan`, ce qui rendait tout le message illisible.
use std::collections::BTreeMap;
use std::fmt::Write as _;

/// Valeur d'un attribut de configuration ou d'évènement, déjà copiée hors de la mémoire du jeu.
#[derive(Debug, Clone, PartialEq)]
pub enum Valeur {
    Bool(bool),
    S32(i32),
    U32(u32),
    U64(u64),
    S64(i64),
    Float(f32),
    Double(f64),
    Texte(String),
    /// Vecteurs, orientations, placements : jamais transmis (comme avant).
    Autre,
}

/// Attribut nommé ; `index` vaut `SCS_U32_NIL` s'il n'est pas indexé.
#[derive(Debug, Clone, PartialEq)]
pub struct Attribut {
    pub nom: String,
    pub index: u32,
    pub valeur: Valeur,
}

const NIL: u32 = crate::sdk::SCS_U32_NIL;

/// Chaîne JSON : `"` et `\` échappés, caractères de contrôle en `\u00xx`, le reste tel quel.
pub fn texte(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' | '\\' => { o.push('\\'); o.push(c); }
            c if (c as u32) < 0x20 => { let _ = write!(o, "\\u{:04x}", c as u32); }
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

/// Nombre avec `n` décimales (comme `%.nf`) ; `null` s'il n'est pas fini.
pub fn decimal(x: f64, n: usize) -> String {
    if x.is_finite() { format!("{x:.n$}") } else { "null".into() }
}

fn booleen(b: bool) -> &'static str { if b { "true" } else { "false" } }

/// Valeur JSON d'un attribut ; `None` pour une valeur non transmise.
pub fn valeur(v: &Valeur) -> Option<String> {
    Some(match v {
        Valeur::Bool(b) => booleen(*b).into(),
        Valeur::S32(n) => n.to_string(),
        Valeur::U32(n) => n.to_string(),
        Valeur::U64(n) => n.to_string(),
        Valeur::S64(n) => n.to_string(),
        Valeur::Float(f) if f.is_finite() => decimal(f64::from(*f), 4),
        Valeur::Double(f) if f.is_finite() => decimal(*f, 4),
        Valeur::Texte(s) => texte(s),
        Valeur::Float(_) | Valeur::Double(_) | Valeur::Autre => return None,
    })
}

/// Attributs d'une configuration ou d'un évènement : objet JSON dans l'ordre du jeu, seulement les
/// attributs non indexés et l'élément 0 des attributs indexés ; valeurs non transmises omises.
pub fn attributs(liste: &[Attribut]) -> String {
    let mut o = String::from("{");
    for a in liste.iter().filter(|a| a.index == NIL || a.index == 0) {
        let Some(v) = valeur(&a.valeur) else { continue };
        if o.len() > 1 { o.push(','); }
        o.push_str(&texte(&a.nom));
        o.push(':');
        o.push_str(&v);
    }
    o.push('}');
    o
}

/// Configuration « bus_job » (service de car) : tous les attributs, triés par nom ; un attribut indexé
/// devient un objet `{"0": …, "1": …}` (index croissants). Valeurs non transmises écrites `null`.
pub fn attributs_indexes(liste: &[Attribut]) -> String {
    let mut simples: BTreeMap<&str, String> = BTreeMap::new();
    let mut indexes: BTreeMap<&str, BTreeMap<u32, String>> = BTreeMap::new();
    for a in liste {
        let v = valeur(&a.valeur).unwrap_or_else(|| "null".into());
        if a.index == NIL { simples.insert(&a.nom, v); } else { indexes.entry(&a.nom).or_default().insert(a.index, v); }
    }
    for (nom, valeurs) in indexes {
        let corps: Vec<String> = valeurs.into_iter().map(|(i, v)| format!("{}:{v}", texte(&i.to_string()))).collect();
        simples.insert(nom, format!("{{{}}}", corps.join(",")));
    }
    let corps: Vec<String> = simples.into_iter().map(|(k, v)| format!("{}:{v}", texte(k))).collect();
    format!("{{{}}}", corps.join(","))
}

/// Valeurs des canaux du jeu, mises à jour par le SDK.
#[derive(Debug, Clone, PartialEq)]
pub struct Releves {
    pub speed: f32,            // m/s
    pub odometer: f32,         // km
    pub x: f64,                // position monde (m)
    pub y: f64,
    pub z: f64,
    pub heading: f32,          // 0..1
    pub nav_distance: f32,     // m
    pub nav_time: f32,         // s
    pub speed_limit: f32,      // m/s
    pub fuel: f32,             // L
    pub fuel_range: f32,       // km
    pub cargo_damage: f32,     // 0..1
    pub local_scale: f32,      // 0 = canal absent
    pub accel: [f32; 3],       // accélération locale (m/s²)
    pub gear: i32,             // rapport affiché
    pub rpm: f32,
    pub cruise: f32,           // régulateur (m/s, 0 = coupé)
    pub fuel_avg: f32,         // L/km
    pub fuel_warning: bool,
    /// Usure 0..1 : moteur, boîte, cabine, châssis, roues, châssis / roues / caisse de la remorque.
    /// -1 = canal absent dans cette version du jeu.
    pub wear: [f32; 8],
    pub game_time: u32,        // minutes
    pub rest_stop: i32,        // minutes avant le repos
    pub mandatory_break: i32,  // minutes avant la pause obligatoire (ETS2 1.60+)
    pub trailer_connected: bool,
    pub engine: bool,
    pub parking_brake: bool,
}

impl Default for Releves {
    fn default() -> Self {
        Releves {
            speed: 0.0, odometer: 0.0, x: 0.0, y: 0.0, z: 0.0, heading: 0.0, nav_distance: 0.0, nav_time: 0.0,
            speed_limit: 0.0, fuel: 0.0, fuel_range: 0.0, cargo_damage: 0.0, local_scale: 0.0, accel: [0.0; 3],
            gear: 0, rpm: 0.0, cruise: 0.0, fuel_avg: 0.0, fuel_warning: false, wear: [-1.0; 8], game_time: 0,
            rest_stop: 0, mandatory_break: 0, trailer_connected: false, engine: false, parking_brake: false,
        }
    }
}

/// Dernières configurations reçues, déjà en JSON (`null` = vide).
#[derive(Debug, Clone, PartialEq)]
pub struct Configs {
    pub truck: String,
    pub trailer: String,
    pub job: String,
    pub bus_job: String,
}

impl Default for Configs {
    fn default() -> Self { Configs { truck: "null".into(), trailer: "null".into(), job: "null".into(), bus_job: "null".into() } }
}

/// Tout ce qu'il faut pour écrire le message « state ».
pub struct Etat<'a> {
    pub version_plugin: &'a str,
    pub jeu: &'a str,
    pub version_jeu: u32,
    pub pause: bool,
    pub premier_plan: bool,
    /// Le canal « pause obligatoire » existe dans cette version du jeu.
    pub pause_obligatoire: bool,
    pub releves: &'a Releves,
    pub configs: &'a Configs,
}

fn f(x: f32, n: usize) -> String { decimal(f64::from(x), n) }

/// Message « state », envoyé environ 10 fois par seconde.
pub fn etat(e: &Etat) -> String {
    let r = e.releves;
    let mut m = String::with_capacity(1024 + e.configs.truck.len() + e.configs.trailer.len() + e.configs.job.len() + e.configs.bus_job.len());
    let _ = write!(
        m,
        "{{\"type\":\"state\",\"plugin\":{},\"game\":{},\"gameVersion\":{},\"paused\":{},\"focused\":{},\
         \"speed\":{},\"odometer\":{},\"x\":{},\"y\":{},\"z\":{},\"heading\":{},\
         \"navDistance\":{},\"navTime\":{},\"speedLimit\":{},\"fuel\":{},\"fuelRange\":{},\
         \"cargoDamage\":{},\"gameTime\":{},\"restStop\":{},\"trailerConnected\":{},\"engine\":{},\"parkingBrake\":{},",
        texte(e.version_plugin), texte(e.jeu), e.version_jeu, booleen(e.pause), booleen(e.premier_plan),
        f(r.speed, 3), f(r.odometer, 4), decimal(r.x, 2), decimal(r.y, 2), decimal(r.z, 2), f(r.heading, 4),
        f(r.nav_distance, 1), f(r.nav_time, 1), f(r.speed_limit, 3), f(r.fuel, 2), f(r.fuel_range, 1),
        f(r.cargo_damage, 4), r.game_time, r.rest_stop, booleen(r.trailer_connected), booleen(r.engine), booleen(r.parking_brake),
    );
    let _ = write!(m, "\"localScale\":{},", f(r.local_scale, 4));
    if e.pause_obligatoire { let _ = write!(m, "\"mandatoryBreak\":{},", r.mandatory_break); }
    let w = &r.wear;
    let _ = write!(
        m,
        "\"accel\":[{},{},{}],\"gear\":{},\"rpm\":{},\"cruise\":{},\"fuelAvg\":{},\"fuelWarning\":{},\
         \"wear\":{{\"engine\":{},\"transmission\":{},\"cabin\":{},\"chassis\":{},\"wheels\":{},\
         \"trailerChassis\":{},\"trailerWheels\":{},\"trailerBody\":{}}},",
        f(r.accel[0], 3), f(r.accel[1], 3), f(r.accel[2], 3), r.gear, f(r.rpm, 0), f(r.cruise, 3), f(r.fuel_avg, 5),
        booleen(r.fuel_warning), f(w[0], 4), f(w[1], 4), f(w[2], 4), f(w[3], 4), f(w[4], 4), f(w[5], 4), f(w[6], 4), f(w[7], 4),
    );
    let c = e.configs;
    let _ = write!(m, "\"busJob\":{},\"truck\":{},\"trailer\":{},\"job\":{}}}", c.bus_job, c.truck, c.trailer, c.job);
    m
}

/// Message « config » : configurations autres que bus_job, transmises pour le diagnostic de l'appli.
pub fn config(id: &str, data: &str) -> String { format!("{{\"type\":\"config\",\"id\":{},\"data\":{data}}}", texte(id)) }

/// Message « gameplay » : évènement du jeu (livraison, amende, péage…) avec le compteur kilométrique.
pub fn evenement(id: &str, data: &str, odometer: f32) -> String {
    format!("{{\"type\":\"gameplay\",\"id\":{},\"data\":{data},\"odometer\":{}}}", texte(id), f(odometer, 4))
}

/// Message envoyé quand le jeu décharge le plugin.
pub const ARRET: &str = "{\"type\":\"shutdown\"}";
