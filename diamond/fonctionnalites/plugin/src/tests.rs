//! Essais sur données fabriquées : un « faux jeu » appelle le plugin exactement comme ETS2 / ATS
//! (mêmes structures du SDK), et les messages sont lus sur un vrai socket UDP, puis par la vraie
//! télémétrie de Diamond (`tch-telemetrie`).
use super::*;
use serde_json::{json, Value};
use std::sync::atomic::{AtomicU16, Ordering};

/// Port de destination imposé par un essai (0 = port de Diamond).
pub(crate) static PORT_ESSAI: AtomicU16 = AtomicU16::new(0);
/// Le plugin a un état global : les essais qui le touchent passent un par un.
static SERIE: Mutex<()> = Mutex::new(());

type Rappel = scs_telemetry_channel_callback_t;

#[derive(Default)]
struct FauxJeu {
    evenements: Vec<(u32, usize)>,
    canaux: Vec<(String, u32, usize, usize)>,
    absents: Vec<&'static str>,
    journal: Vec<String>,
}
static FAUX: Mutex<Option<FauxJeu>> = Mutex::new(None);
fn faux() -> MutexGuard<'static, Option<FauxJeu>> { FAUX.lock().unwrap_or_else(|p| p.into_inner()) }

unsafe extern "system" fn enregistrer_evenement(e: u32, cb: scs_telemetry_event_callback_t, _c: scs_context_t) -> scs_result_t {
    faux().as_mut().unwrap().evenements.push((e, cb as usize));
    SCS_RESULT_OK
}
unsafe extern "system" fn enregistrer_canal(n: scs_string_t, _i: u32, t: u32, _f: u32, cb: Rappel, c: scs_context_t) -> scs_result_t {
    let nom = CStr::from_ptr(n).to_string_lossy().into_owned();
    let mut g = faux();
    let j = g.as_mut().unwrap();
    if j.absents.contains(&nom.as_str()) { return -4; } // SCS_RESULT_not_found
    j.canaux.push((nom, t, cb as usize, c as usize));
    SCS_RESULT_OK
}
unsafe extern "system" fn ecrire_journal(_t: u32, m: scs_string_t) {
    let m = CStr::from_ptr(m).to_string_lossy().into_owned();
    faux().as_mut().unwrap().journal.push(m);
}

/// Jeu fabriqué : paramètres d'init, récepteur UDP à la place de Diamond.
struct Essai {
    _serie: MutexGuard<'static, ()>,
    recepteur: UdpSocket,
}

fn params(jeu: &CStr) -> scs_telemetry_init_params_v100_t {
    scs_telemetry_init_params_v100_t {
        common: scs_sdk_init_params_v100_t {
            game_name: c"Euro Truck Simulator 2".as_ptr(), game_id: jeu.as_ptr(), game_version: 0x0001_0012, _padding: 0,
            log: Some(ecrire_journal),
        },
        register_for_event: Some(enregistrer_evenement), unregister_from_event: None,
        register_for_channel: Some(enregistrer_canal), unregister_from_channel: None,
    }
}

impl Essai {
    fn preparer(absents: Vec<&'static str>) -> (MutexGuard<'static, ()>, UdpSocket) {
        let serie = SERIE.lock().unwrap_or_else(|p| p.into_inner());
        scs_telemetry_shutdown();
        *faux() = Some(FauxJeu { absents, ..Default::default() });
        let recepteur = UdpSocket::bind("127.0.0.1:0").unwrap();
        recepteur.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        PORT_ESSAI.store(recepteur.local_addr().unwrap().port(), Ordering::SeqCst);
        (serie, recepteur)
    }

    fn lancer(jeu: &CStr, absents: Vec<&'static str>) -> Essai {
        let (serie, recepteur) = Self::preparer(absents);
        let p = params(jeu);
        // SAFETY : paramètres valides pendant l'appel, comme le jeu.
        assert_eq!(unsafe { scs_telemetry_init(VERSION_1_01, (&p as *const scs_telemetry_init_params_v100_t).cast()) }, SCS_RESULT_OK);
        Essai { _serie: serie, recepteur }
    }

    fn recevoir(&self) -> String {
        let mut b = vec![0u8; 65_536];
        let n = self.recepteur.recv(&mut b).expect("message attendu");
        String::from_utf8(b[..n].to_vec()).unwrap()
    }
    fn rien_recu(&self) -> bool {
        self.recepteur.set_read_timeout(Some(Duration::from_millis(150))).unwrap();
        let mut b = [0u8; 16];
        let r = self.recepteur.recv(&mut b).is_err();
        self.recepteur.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        r
    }

    fn evenement(&self, e: u32, info: *const c_void) {
        let cb = faux().as_ref().unwrap().evenements.iter().find(|(x, _)| *x == e).map(|(_, cb)| *cb).expect("évènement enregistré");
        // SAFETY : c'est le pointeur de `sur_evenement` enregistré par le plugin.
        let cb: scs_telemetry_event_callback_t = unsafe { std::mem::transmute(cb) };
        unsafe { cb(e, info, std::ptr::null_mut()) }
    }
    fn image(&self) { self.evenement(EVENT_FRAME_END, std::ptr::null()); }

    fn canal(&self, nom: &str, v: Option<scs_value_t>) {
        let (cb, c) = faux().as_ref().unwrap().canaux.iter().find(|(n, ..)| n == nom).map(|(_, _, cb, c)| (*cb, *c)).expect("canal enregistré");
        let cb: Rappel = unsafe { std::mem::transmute(cb) };
        let n = CString::new(nom).unwrap();
        let p = v.as_ref().map_or(std::ptr::null(), |v| v as *const scs_value_t);
        unsafe { cb(n.as_ptr(), SCS_U32_NIL, p, c as scs_context_t) }
    }

    /// Évènement « configuration » ou « gameplay » avec ces attributs (nom, index, valeur).
    fn attributs(&self, e: u32, id: &str, attrs: &[(&str, u32, scs_value_t)]) {
        let noms: Vec<CString> = attrs.iter().map(|(n, ..)| CString::new(*n).unwrap()).collect();
        let mut liste: Vec<scs_named_value_t> = attrs.iter().zip(&noms)
            .map(|((_, i, v), n)| scs_named_value_t { name: n.as_ptr(), index: *i, _padding: 0, value: *v }).collect();
        liste.push(scs_named_value_t { name: std::ptr::null(), index: 0, _padding: 0, value: u(0) });
        let id = CString::new(id).unwrap();
        let info = scs_telemetry_configuration_t { id: id.as_ptr(), attributes: liste.as_ptr() };
        self.evenement(e, (&info as *const scs_telemetry_configuration_t).cast());
    }
}

impl Drop for Essai {
    fn drop(&mut self) { scs_telemetry_shutdown(); PORT_ESSAI.store(0, Ordering::SeqCst); }
}

fn val(type_: u32, value: scs_value_union) -> scs_value_t { scs_value_t { type_, _padding: 0, value } }
fn fl(x: f32) -> scs_value_t { val(TYPE_FLOAT, scs_value_union { float: x }) }
fn b(x: bool) -> scs_value_t { val(TYPE_BOOL, scs_value_union { bool_: u8::from(x) }) }
fn u(x: u32) -> scs_value_t { val(TYPE_U32, scs_value_union { u32_: x }) }
fn s(x: i32) -> scs_value_t { val(TYPE_S32, scs_value_union { s32: x }) }
fn d(x: f64) -> scs_value_t { val(TYPE_DOUBLE, scs_value_union { double: x }) }
fn u64v(x: u64) -> scs_value_t { val(TYPE_U64, scs_value_union { u64_: x }) }
fn texte(x: &CStr) -> scs_value_t { val(TYPE_STRING, scs_value_union { string: x.as_ptr() }) }
fn vecteur(x: f32, y: f32, z: f32) -> scs_value_t { val(TYPE_FVECTOR, scs_value_union { fvector: scs_value_fvector_t { x, y, z } }) }
fn placement(x: f64, y: f64, z: f64, cap: f32) -> scs_value_t {
    val(TYPE_DPLACEMENT, scs_value_union { dplacement: scs_value_dplacement_t {
        position: scs_value_dvector_t { x, y, z }, orientation: scs_value_euler_t { heading: cap, pitch: 0.1, roll: 0.2 }, _padding: 0 } })
}

/// Message « state » attendu avec les valeurs par défaut (avant tout canal), comme l'ancien plugin.
fn etat_vide(pause: bool, mandatory: bool) -> String {
    format!("{{\"type\":\"state\",\"plugin\":\"{VERSION}\",\"game\":\"eut2\",\"gameVersion\":65554,\"paused\":{pause},\"focused\":false,\
\"speed\":0.000,\"odometer\":0.0000,\"x\":0.00,\"y\":0.00,\"z\":0.00,\"heading\":0.0000,\"navDistance\":0.0,\"navTime\":0.0,\
\"speedLimit\":0.000,\"fuel\":0.00,\"fuelRange\":0.0,\"cargoDamage\":0.0000,\"gameTime\":0,\"restStop\":0,\"trailerConnected\":false,\
\"engine\":false,\"parkingBrake\":false,\"localScale\":0.0000,{}\"accel\":[0.000,0.000,0.000],\"gear\":0,\"rpm\":0,\"cruise\":0.000,\
\"fuelAvg\":0.00000,\"fuelWarning\":false,\"wear\":{{\"engine\":-1.0000,\"transmission\":-1.0000,\"cabin\":-1.0000,\"chassis\":-1.0000,\
\"wheels\":-1.0000,\"trailerChassis\":-1.0000,\"trailerWheels\":-1.0000,\"trailerBody\":-1.0000}},\"busJob\":null,\"truck\":null,\
\"trailer\":null,\"job\":null}}", if mandatory { "\"mandatoryBreak\":0," } else { "" })
}

#[test]
fn une_panique_ne_remonte_jamais_au_jeu() {
    assert_eq!(proteger(7, || -> i32 { panic!("essai") }), 7);
    assert_eq!(proteger(SCS_RESULT_OK, || SCS_RESULT_UNSUPPORTED), SCS_RESULT_UNSUPPORTED);
    let _serie = SERIE.lock().unwrap_or_else(|p| p.into_inner());
    // Appels du jeu sans plugin initialisé, ou avec un contexte inconnu : sans effet, sans plantage.
    scs_telemetry_shutdown();
    let v = fl(3.0);
    sur_canal(std::ptr::null(), 0, &v, 999 as scs_context_t);
    sur_canal(std::ptr::null(), 0, &v, std::ptr::null_mut());
    sur_evenement(EVENT_FRAME_END, std::ptr::null(), std::ptr::null_mut());
    sur_evenement(EVENT_CONFIGURATION, std::ptr::null(), std::ptr::null_mut());
    // Verrou « empoisonné » par une panique rattrapée : le plugin continue.
    let _ = proteger((), || { let _g = PLUGIN.lock(); panic!("essai") });
    assert!(PLUGIN.is_poisoned());
    scs_telemetry_shutdown();
    PLUGIN.clear_poison();
}

#[test]
fn init_refuse_ce_qui_n_est_pas_prevu() {
    let (_serie, _r) = Essai::preparer(vec![]);
    let p = params(c"eut2");
    let pp = (&p as *const scs_telemetry_init_params_v100_t).cast();
    unsafe {
        assert_eq!(scs_telemetry_init(0x0002_0000, pp), SCS_RESULT_UNSUPPORTED, "version d'API inconnue");
        assert_eq!(scs_telemetry_init(VERSION_1_00, std::ptr::null()), SCS_RESULT_INVALID_PARAMETER);
        let autre = params(c"fs25");
        assert_eq!(scs_telemetry_init(VERSION_1_00, (&autre as *const scs_telemetry_init_params_v100_t).cast()), SCS_RESULT_UNSUPPORTED);
        let mut sans = params(c"ats");
        sans.register_for_channel = None;
        assert_eq!(scs_telemetry_init(VERSION_1_00, (&sans as *const scs_telemetry_init_params_v100_t).cast()), SCS_RESULT_UNSUPPORTED);
    }
    assert!(plugin().is_none(), "rien n'est démarré après un refus");
    assert_eq!(faux().as_ref().unwrap().journal, vec!["[Truck & Coach Hub Diamond] Jeu non pris en charge.".to_string()]);
}

#[test]
fn enregistrements_et_noms_de_repli() {
    // Ancienne version du jeu : ni multi-remorques ni pause obligatoire.
    let e = Essai::lancer(c"eut2", vec!["trailer.0.connected", "trailer.0.wear.body", "mandatory.break"]);
    let j = faux();
    let j = j.as_ref().unwrap();
    assert_eq!(j.evenements.iter().map(|e| e.0).collect::<Vec<_>>(), vec![2, 3, 4, 5, 6]);
    let noms: Vec<&str> = j.canaux.iter().map(|c| c.0.as_str()).collect();
    assert!(noms.contains(&"trailer.connected") && noms.contains(&"trailer.wear.body"), "ancien nom utilisé en repli");
    assert!(noms.contains(&"trailer.0.wear.chassis") && !noms.contains(&"trailer.wear.chassis"), "pas de repli si le nouveau nom existe");
    assert_eq!(noms.len(), 29);
    assert!(j.journal[0].starts_with("[Truck & Coach Hub Diamond] Plugin ") && j.journal[0].contains(" actif"));
    drop(e);
}

#[test]
fn message_etat_identique_a_l_ancien_plugin() {
    let e = Essai::lancer(c"eut2", vec!["mandatory.break"]);
    e.image();
    assert_eq!(e.recevoir(), etat_vide(true, false), "valeurs par défaut, en pause au départ");
    e.evenement(EVENT_STARTED, std::ptr::null());
    assert_eq!(e.recevoir(), etat_vide(false, false), "reprise : envoi immédiat");

    e.canal("truck.speed", Some(fl(22.2222)));
    e.canal("truck.odometer", Some(fl(154_320.5)));
    e.canal("truck.world.placement", Some(placement(-30243.456, 12.5, -4985.004, 0.25)));
    e.canal("truck.navigation.distance", Some(fl(465_000.0)));
    e.canal("truck.navigation.time", Some(fl(21_136.36)));
    e.canal("truck.navigation.speed.limit", Some(fl(25.0)));
    e.canal("truck.fuel.amount", Some(fl(640.123)));
    e.canal("truck.fuel.range", Some(fl(2133.3)));
    e.canal("job.cargo.damage", Some(fl(0.004)));
    e.canal("game.time", Some(u(2312)));
    e.canal("rest.stop", Some(s(412)));
    e.canal("trailer.0.connected", Some(b(true)));
    e.canal("truck.engine.enabled", Some(b(true)));
    e.canal("truck.brake.parking", Some(b(false)));
    e.canal("local.scale", Some(fl(19.0)));
    e.canal("truck.local.acceleration.linear", Some(vecteur(0.5, -0.25, 1.125)));
    e.canal("truck.displayed.gear", Some(s(-1)));
    e.canal("truck.engine.rpm", Some(fl(1450.6)));
    e.canal("truck.cruise_control", Some(fl(22.0)));
    e.canal("truck.fuel.consumption.average", Some(fl(0.3125)));
    e.canal("truck.fuel.warning", Some(b(true)));
    e.canal("truck.wear.engine", Some(fl(0.01)));
    e.canal("trailer.0.wear.body", Some(fl(0.5)));
    e.canal("truck.wear.wheels", Some(fl(f32::NAN))); // non fini : écrit null (l'ancien plugin cassait le message)
    std::thread::sleep(CADENCE);
    e.image();
    let m = e.recevoir();
    assert!(m.contains("\"speed\":22.222,\"odometer\":154320.5000,\"x\":-30243.46,\"y\":12.50,\"z\":-4985.00,\"heading\":0.2500,"), "{m}");
    assert!(m.contains("\"gameTime\":2312,\"restStop\":412,\"trailerConnected\":true,\"engine\":true,\"parkingBrake\":false,\"localScale\":19.0000,\"accel\":[0.500,-0.250,1.125],\"gear\":-1,\"rpm\":1451,"), "{m}");
    assert!(m.contains("\"wear\":{\"engine\":0.0100,\"transmission\":-1.0000,\"cabin\":-1.0000,\"chassis\":-1.0000,\"wheels\":null,"), "{m}");
    assert!(m.contains("\"trailerBody\":0.5000}"), "{m}");
    let v: Value = serde_json::from_str(&m).expect("JSON valide");
    assert_eq!(v["fuelWarning"], true);

    // Canal sans valeur : 0 / faux, la position reste la dernière connue.
    e.canal("truck.speed", None);
    e.canal("truck.world.placement", None);
    e.canal("trailer.0.connected", None);
    e.evenement(EVENT_PAUSED, std::ptr::null());
    let v: Value = serde_json::from_str(&e.recevoir()).unwrap();
    assert_eq!((v["speed"].as_f64(), v["x"].as_f64(), v["trailerConnected"].as_bool(), v["paused"].as_bool()),
        (Some(0.0), Some(-30243.46), Some(false), Some(true)));
}

#[test]
fn cadence_dix_messages_par_seconde() {
    let e = Essai::lancer(c"ats", vec![]);
    e.image();
    assert!(e.recevoir().contains("\"game\":\"ats\""));
    e.image();
    e.image();
    assert!(e.rien_recu(), "pas plus d'un message toutes les 100 ms");
    std::thread::sleep(CADENCE);
    e.image();
    assert!(e.recevoir().contains("\"mandatoryBreak\":0,"), "canal présent : champ envoyé");
}

#[test]
fn configurations_et_evenements() {
    let e = Essai::lancer(c"eut2", vec![]);
    let paris = c"Paris";
    e.attributs(EVENT_CONFIGURATION, "job", &[
        ("cargo.id", SCS_U32_NIL, texte(c"electronics")),
        ("cargo", SCS_U32_NIL, texte(c"Électronique \"fragile\"\n")),
        ("cargo.mass", SCS_U32_NIL, fl(18_000.0)),
        ("income", SCS_U32_NIL, u64v(12_450)),
        ("source.city", SCS_U32_NIL, texte(paris)),
        ("is.special.job", SCS_U32_NIL, b(false)),
        ("delivery.time", SCS_U32_NIL, u(4000)),
        ("planned_distance.km", SCS_U32_NIL, u(465)),
        ("hook.position", SCS_U32_NIL, vecteur(1.0, 2.0, 3.0)), // vecteur : jamais transmis
        ("indexe", 0, s(1)),
        ("indexe", 1, s(2)), // index > 0 : omis
    ]);
    let data = "{\"cargo.id\":\"electronics\",\"cargo\":\"Électronique \\\"fragile\\\"\\u000a\",\"cargo.mass\":18000.0000,\"income\":12450,\
\"source.city\":\"Paris\",\"is.special.job\":false,\"delivery.time\":4000,\"planned_distance.km\":465,\"indexe\":1}";
    assert_eq!(e.recevoir(), format!("{{\"type\":\"config\",\"id\":\"job\",\"data\":{data}}}"));
    assert!(e.recevoir().ends_with(&format!(",\"job\":{data}}}")), "état renvoyé avec la mission");

    e.attributs(EVENT_CONFIGURATION, "trailer.0", &[("id", SCS_U32_NIL, texte(c"scs.box"))]);
    assert_eq!(e.recevoir(), "{\"type\":\"config\",\"id\":\"trailer.0\",\"data\":{\"id\":\"scs.box\"}}");
    assert!(e.recevoir().contains("\"trailer\":{\"id\":\"scs.box\"},\"job\":"));

    e.attributs(EVENT_CONFIGURATION, "car_job", &[("income", SCS_U32_NIL, d(2800.0))]);
    assert_eq!(e.recevoir(), "{\"type\":\"config\",\"id\":\"car_job\",\"data\":{\"income\":2800.0000}}");
    let v: Value = serde_json::from_str(&e.recevoir()).unwrap();
    assert!(v["truck"].is_null(), "configuration inconnue : rien ne change dans l'état");

    // bus_job : trié par nom, attributs indexés en objets, valeurs non transmises écrites null, pas de message « config ».
    e.attributs(EVENT_CONFIGURATION, "bus_job", &[
        ("stop.name", 1, texte(c"Lyon")),
        ("stop.name", 0, texte(paris)),
        ("market", SCS_U32_NIL, texte(c"bus_station")),
        ("bus_job.position", SCS_U32_NIL, vecteur(0.0, 0.0, 0.0)),
        ("income", SCS_U32_NIL, u(900)),
    ]);
    assert!(e.recevoir().contains("\"busJob\":{\"bus_job.position\":null,\"income\":900,\"market\":\"bus_station\",\"stop.name\":{\"0\":\"Paris\",\"1\":\"Lyon\"}},\"truck\":null"));

    // Configuration vidée par le jeu : null.
    e.attributs(EVENT_CONFIGURATION, "job", &[]);
    assert_eq!(e.recevoir(), "{\"type\":\"config\",\"id\":\"job\",\"data\":null}");
    assert!(e.recevoir().ends_with(",\"job\":null}"));
    e.attributs(EVENT_CONFIGURATION, "bus_job", &[]);
    assert!(e.recevoir().contains("\"busJob\":null,"));

    e.canal("truck.odometer", Some(fl(1234.5)));
    e.attributs(EVENT_GAMEPLAY, "job.delivered", &[("revenue", SCS_U32_NIL, s(12_000)), ("cargo.damage", SCS_U32_NIL, fl(0.02))]);
    assert_eq!(e.recevoir(), "{\"type\":\"gameplay\",\"id\":\"job.delivered\",\"data\":{\"revenue\":12000,\"cargo.damage\":0.0200},\"odometer\":1234.5000}");

    scs_telemetry_shutdown();
    assert_eq!(e.recevoir(), "{\"type\":\"shutdown\"}");
    assert!(plugin().is_none());
}

/// De bout en bout : le plugin parle à la vraie télémétrie de Diamond, qui compte une livraison.
#[test]
fn livraison_comptee_par_la_telemetrie_de_diamond() {
    let e = Essai::lancer(c"eut2", vec![]);
    let port = UdpSocket::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port(); // port libre
    PORT_ESSAI.store(port, Ordering::SeqCst);
    // Le port d'écoute de l'essai est pris au relancement du plugin.
    scs_telemetry_shutdown();
    let p = params(c"eut2");
    assert_eq!(unsafe { scs_telemetry_init(VERSION_1_01, (&p as *const scs_telemetry_init_params_v100_t).cast()) }, SCS_RESULT_OK);
    let t = tch_telemetrie::Telemetrie::demarrer_sur(port);
    let reglages = json!({ "vehicleType": "camion", "limitTruck": 90, "limitCar": 100, "racePct": 5 });

    e.attributs(EVENT_CONFIGURATION, "truck", &[("id", SCS_U32_NIL, texte(c"vehicle.volvo.fh16_2012")),
        ("brand", SCS_U32_NIL, texte(c"Volvo")), ("name", SCS_U32_NIL, texte(c"FH16"))]);
    e.attributs(EVENT_CONFIGURATION, "job", &[("source.city", SCS_U32_NIL, texte(c"Paris")), ("destination.city", SCS_U32_NIL, texte(c"Lyon")),
        ("cargo", SCS_U32_NIL, texte(c"Colis")), ("income", SCS_U32_NIL, u64v(5000)), ("planned_distance.km", SCS_U32_NIL, u(465))]);
    e.evenement(EVENT_STARTED, std::ptr::null());
    e.canal("trailer.0.connected", Some(b(true)));
    e.canal("truck.speed", Some(fl(25.0)));
    for i in 0..4 {
        e.canal("truck.odometer", Some(fl(100.0 + 0.25 * i as f32)));
        e.canal("truck.world.placement", Some(placement(f64::from(i) * 250.0, 0.0, 0.0, 0.0)));
        std::thread::sleep(CADENCE + Duration::from_millis(10));
        e.image();
    }
    let attendre = |ok: &dyn Fn(&Value) -> bool| (0..300).any(|_| {
        let fait = ok(&t.snapshot(&reglages));
        if !fait { std::thread::sleep(Duration::from_millis(20)); }
        fait
    });
    assert!(attendre(&|s| s["job"]["loaded"].as_f64().is_some_and(|k| (k - 0.75).abs() < 1e-3)), "km chargés comptés : {}", t.snapshot(&reglages)["job"]);
    let snap = t.snapshot(&reglages);
    assert_eq!(snap["connected"], true);
    assert_eq!(snap["job"]["from"], "Paris");
    assert_eq!(snap["job"]["truck"], "Volvo FH16");

    e.attributs(EVENT_GAMEPLAY, "job.delivered", &[("revenue", SCS_U32_NIL, s(5200))]);
    let livree = (0..300).find_map(|_| {
        let m = t.prendre_evenements().into_iter().find_map(|ev| match ev { tch_telemetrie::Evenement::Mission(m) => Some(m), _ => None });
        if m.is_none() { std::thread::sleep(Duration::from_millis(20)); }
        m
    }).expect("mission livrée enregistrée");
    assert_eq!(livree["status"], "livrée");
    assert_eq!(livree["to"], "Lyon");
    assert_eq!(t.journal()["jobs"][0]["status"], "livrée");
    scs_telemetry_shutdown();
    t.arreter();
}


#[test]
fn port_propre_a_diamond() {
    assert_eq!(PORT, 47_321);
    assert_ne!(PORT, 47_311, "le port de la version classique reste à elle");
    assert_eq!(tch_telemetrie::PORT, PORT, "la télémétrie écoute le port du plugin");
}
