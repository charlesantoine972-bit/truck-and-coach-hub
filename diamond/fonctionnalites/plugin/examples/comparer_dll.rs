//! Banc de comparaison (Windows) : charge une DLL de plugin comme le ferait le jeu, lui joue un
//! scénario fabriqué (canaux, configurations, évènements) et affiche les messages UDP reçus.
//! Avec deux DLL, compare leurs messages un à un (le champ « plugin », qui porte la version, est mis de côté).
//!
//! cargo run -p tch-plugin --example comparer_dll -- <ancienne.dll> <port> [<nouvelle.dll> <port>]
//! Exemple (dans diamond/) : … -- <copie de l'ancienne DLL> <port libre> ../resources/plugin/truck_coach_hub_diamond.dll 47321
//! Le banc s'arrête si un port est déjà écouté : jamais de données fabriquées dans l'historique d'une appli ouverte.

#[cfg(not(windows))]
fn main() { eprintln!("Banc réservé à Windows (chargement d'une DLL)."); }

#[cfg(windows)]
fn main() { banc::main(); }

#[cfg(windows)]
mod banc {
    use std::ffi::{c_void, CStr, CString};
    use std::net::UdpSocket;
    use std::sync::Mutex;
    use std::time::Duration;
    use tch_plugin::sdk::*;

    #[link(name = "kernel32")]
    extern "system" {
        fn LoadLibraryW(nom: *const u16) -> *mut c_void;
        fn GetProcAddress(module: *mut c_void, nom: *const i8) -> *mut c_void;
        fn FreeLibrary(module: *mut c_void) -> i32;
    }

    type Init = unsafe extern "system" fn(u32, *const c_void) -> scs_result_t;
    type Arret = unsafe extern "system" fn();

    #[derive(Default)]
    struct Rappels { evenements: Vec<(u32, usize, usize)>, canaux: Vec<(String, usize, usize)> }
    static RAPPELS: Mutex<Option<Rappels>> = Mutex::new(None);

    unsafe extern "system" fn evenement(e: u32, cb: scs_telemetry_event_callback_t, c: scs_context_t) -> scs_result_t {
        RAPPELS.lock().unwrap().as_mut().unwrap().evenements.push((e, cb as usize, c as usize));
        SCS_RESULT_OK
    }
    unsafe extern "system" fn canal(n: scs_string_t, _i: u32, _t: u32, _f: u32, cb: scs_telemetry_channel_callback_t, c: scs_context_t) -> scs_result_t {
        let nom = CStr::from_ptr(n).to_string_lossy().into_owned();
        // Ancienne version du jeu simulée pour ce canal : le repli « trailer.connected » doit être pris.
        if nom == "trailer.0.connected" { return -4; }
        RAPPELS.lock().unwrap().as_mut().unwrap().canaux.push((nom, cb as usize, c as usize));
        SCS_RESULT_OK
    }
    unsafe extern "system" fn journal(_t: u32, m: scs_string_t) { println!("  journal du jeu : {}", CStr::from_ptr(m).to_string_lossy()); }

    fn val(type_: u32, value: scs_value_union) -> scs_value_t { scs_value_t { type_, _padding: 0, value } }
    fn fl(x: f32) -> scs_value_t { val(TYPE_FLOAT, scs_value_union { float: x }) }
    fn bo(x: bool) -> scs_value_t { val(TYPE_BOOL, scs_value_union { bool_: u8::from(x) }) }
    fn u(x: u32) -> scs_value_t { val(TYPE_U32, scs_value_union { u32_: x }) }
    fn s(x: i32) -> scs_value_t { val(TYPE_S32, scs_value_union { s32: x }) }
    fn u64v(x: u64) -> scs_value_t { val(TYPE_U64, scs_value_union { u64_: x }) }
    fn dbl(x: f64) -> scs_value_t { val(TYPE_DOUBLE, scs_value_union { double: x }) }
    fn txt(x: &'static CStr) -> scs_value_t { val(TYPE_STRING, scs_value_union { string: x.as_ptr() }) }

    fn emettre(e: u32, info: *const c_void) {
        let liste: Vec<(usize, usize)> = RAPPELS.lock().unwrap().as_ref().unwrap().evenements.iter().filter(|x| x.0 == e).map(|x| (x.1, x.2)).collect();
        for (cb, c) in liste {
            let cb: scs_telemetry_event_callback_t = unsafe { std::mem::transmute(cb) };
            unsafe { cb(e, info, c as scs_context_t) }
        }
    }
    fn image() { std::thread::sleep(Duration::from_millis(120)); emettre(EVENT_FRAME_END, std::ptr::null()); }
    fn valeur(nom: &str, v: Option<scs_value_t>) {
        let trouve = RAPPELS.lock().unwrap().as_ref().unwrap().canaux.iter().find(|x| x.0 == nom).map(|x| (x.1, x.2));
        let Some((cb, c)) = trouve else { return };
        let cb: scs_telemetry_channel_callback_t = unsafe { std::mem::transmute(cb) };
        let n = CString::new(nom).unwrap();
        unsafe { cb(n.as_ptr(), SCS_U32_NIL, v.as_ref().map_or(std::ptr::null(), |v| v as *const _), c as scs_context_t) }
    }
    fn attributs(e: u32, id: &str, attrs: &[(&str, u32, scs_value_t)]) {
        let noms: Vec<CString> = attrs.iter().map(|a| CString::new(a.0).unwrap()).collect();
        let mut l: Vec<scs_named_value_t> = attrs.iter().zip(&noms).map(|(a, n)| scs_named_value_t { name: n.as_ptr(), index: a.1, _padding: 0, value: a.2 }).collect();
        l.push(scs_named_value_t { name: std::ptr::null(), index: 0, _padding: 0, value: u(0) });
        let id = CString::new(id).unwrap();
        let info = scs_telemetry_configuration_t { id: id.as_ptr(), attributes: l.as_ptr() };
        emettre(e, (&info as *const scs_telemetry_configuration_t).cast());
    }

    /// Scénario identique pour chaque DLL : montée dans le camion, mission, roulage, service de car, livraison.
    fn scenario() {
        const N: u32 = SCS_U32_NIL;
        image();
        emettre(EVENT_STARTED, std::ptr::null());
        attributs(EVENT_CONFIGURATION, "truck", &[("id", N, txt(c"vehicle.volvo.fh16_2012")), ("brand", N, txt(c"Volvo")),
            ("name", N, txt(c"FH16")), ("fuel.capacity", N, fl(1400.0)), ("wheels.count", N, u(6)), ("license.plate", N, txt(c"AB-123-CD"))]);
        attributs(EVENT_CONFIGURATION, "trailer.0", &[("id", N, txt(c"scs.box.overweight")), ("cargo.accessory.id", N, txt(c"")), ("wheel.steerable", 0, bo(true)), ("wheel.steerable", 1, bo(false))]);
        attributs(EVENT_CONFIGURATION, "job", &[("cargo.id", N, txt(c"electronics")), ("cargo", N, txt(c"Électronique \"fragile\"\t")),
            ("cargo.mass", N, fl(18000.0)), ("income", N, u64v(12450)), ("source.city", N, txt(c"Paris")), ("destination.city", N, txt(c"Lyon")),
            ("source.company", N, txt(c"Tradeaux")), ("destination.company", N, txt(c"Stokes")), ("delivery.time", N, u(4123)),
            ("planned_distance.km", N, u(465)), ("is.special.job", N, bo(false)), ("job.market", N, txt(c"cargo_market"))]);
        attributs(EVENT_CONFIGURATION, "car_job", &[("income", N, dbl(2800.25)), ("cargo.unit.count", N, s(12))]);
        attributs(EVENT_CONFIGURATION, "bus_job", &[("stop.name", 2, txt(c"Lyon")), ("stop.name", 0, txt(c"Paris")), ("stop.name", 1, txt(c"Dijon")),
            ("market", N, txt(c"bus_station")), ("income", N, u(900)), ("passengers", N, s(31))]);
        let mut odo = 154_320.0f32;
        for i in 0..6 {
            odo += 0.031;
            let f = i as f32;
            valeur("truck.speed", Some(fl(22.2 + f * 0.37)));
            valeur("truck.odometer", Some(fl(odo)));
            let p = scs_value_dplacement_t { position: scs_value_dvector_t { x: -30243.456 + f64::from(i) * 3.33, y: 12.5, z: -4985.004 },
                orientation: scs_value_euler_t { heading: 0.2512 + f * 0.001, pitch: 0.0, roll: 0.0 }, _padding: 0 };
            valeur("truck.world.placement", Some(val(TYPE_DPLACEMENT, scs_value_union { dplacement: p })));
            valeur("truck.navigation.distance", Some(fl(465_000.0 - f * 31.0)));
            valeur("truck.navigation.time", Some(fl(21_136.36 - f)));
            valeur("truck.navigation.speed.limit", Some(fl(25.0)));
            valeur("truck.fuel.amount", Some(fl(640.123 - f * 0.01)));
            valeur("truck.fuel.range", Some(fl(2133.3)));
            valeur("job.cargo.damage", Some(fl(0.0042)));
            valeur("game.time", Some(u(2312 + i)));
            valeur("rest.stop", Some(s(412 - i as i32)));
            valeur("mandatory.break", Some(s(220)));
            valeur("trailer.connected", Some(bo(true)));
            valeur("truck.engine.enabled", Some(bo(true)));
            valeur("truck.brake.parking", Some(bo(false)));
            valeur("local.scale", Some(fl(19.0)));
            valeur("truck.local.acceleration.linear", Some(val(TYPE_FVECTOR, scs_value_union { fvector: scs_value_fvector_t { x: 0.5, y: -0.25 * f, z: 1.125 } })));
            valeur("truck.displayed.gear", Some(s(11)));
            valeur("truck.engine.rpm", Some(fl(1450.6 + f)));
            valeur("truck.cruise_control", Some(fl(22.0)));
            valeur("truck.fuel.consumption.average", Some(fl(0.3125)));
            valeur("truck.fuel.warning", Some(bo(i > 3)));
            for (k, n) in ["truck.wear.engine", "truck.wear.transmission", "truck.wear.cabin", "truck.wear.chassis", "truck.wear.wheels",
                "trailer.0.wear.chassis", "trailer.0.wear.wheels", "trailer.0.wear.body"].iter().enumerate() {
                valeur(n, Some(fl(0.01 * k as f32 + 0.0001 * f)));
            }
            image();
        }
        valeur("truck.speed", None);
        valeur("truck.world.placement", None);
        attributs(EVENT_GAMEPLAY, "player.fined", &[("fine.offence", N, txt(c"speeding_camera")), ("fine.amount", N, s(450))]);
        attributs(EVENT_GAMEPLAY, "job.delivered", &[("revenue", N, s(12450)), ("earned.xp", N, s(560)), ("cargo.damage", N, fl(0.0042)), ("distance.km", N, fl(465.2))]);
        attributs(EVENT_CONFIGURATION, "job", &[]);
        attributs(EVENT_CONFIGURATION, "bus_job", &[]);
        emettre(EVENT_PAUSED, std::ptr::null());
        image();
    }

    fn jouer(dll: &str, port: u16) -> Vec<String> {
        println!("DLL {dll} (port {port})");
        // Écoute EXCLUSIVE : si une appli Truck & Coach Hub écoute déjà ce port, le banc s'arrête avant de
        // charger la DLL. Sinon ces données fabriquées (missions, amendes, km) iraient dans son historique.
        // (Sans SO_REUSEADDR, Windows refuse le port s'il est déjà écouté : vérifié avec la Diamond ouverte.)
        let Ok(recepteur) = UdpSocket::bind(("127.0.0.1", port)) else {
            eprintln!("Port {port} déjà écouté (appli Truck & Coach Hub ouverte ?) : banc arrêté, rien n'a été envoyé.");
            std::process::exit(3);
        };
        recepteur.set_read_timeout(Some(Duration::from_millis(300))).unwrap();
        *RAPPELS.lock().unwrap() = Some(Rappels::default());
        let large: Vec<u16> = dll.encode_utf16().chain([0]).collect();
        let module = unsafe { LoadLibraryW(large.as_ptr()) };
        assert!(!module.is_null(), "DLL introuvable ou illisible : {dll}");
        let init = unsafe { GetProcAddress(module, c"scs_telemetry_init".as_ptr()) };
        let arret = unsafe { GetProcAddress(module, c"scs_telemetry_shutdown".as_ptr()) };
        assert!(!init.is_null() && !arret.is_null(), "fonctions du SDK non exportées");
        let (init, arret): (Init, Arret) = unsafe { (std::mem::transmute(init), std::mem::transmute(arret)) };
        let params = scs_telemetry_init_params_v100_t {
            common: scs_sdk_init_params_v100_t { game_name: c"Euro Truck Simulator 2".as_ptr(), game_id: c"eut2".as_ptr(),
                game_version: 0x0001_0012, _padding: 0, log: Some(journal) },
            register_for_event: Some(evenement), unregister_from_event: None, register_for_channel: Some(canal), unregister_from_channel: None,
        };
        let r = unsafe { init(VERSION_1_01, (&params as *const scs_telemetry_init_params_v100_t).cast()) };
        assert_eq!(r, SCS_RESULT_OK, "scs_telemetry_init a refusé");
        let (n_ev, n_can) = RAPPELS.lock().unwrap().as_ref().map(|r| (r.evenements.len(), r.canaux.len())).unwrap();
        println!("  {n_ev} évènements, {n_can} canaux enregistrés");
        scenario();
        unsafe { arret() };
        unsafe { FreeLibrary(module) };
        let mut recus = Vec::new();
        let mut b = vec![0u8; 65_536];
        while let Ok(n) = recepteur.recv(&mut b) { recus.push(String::from_utf8_lossy(&b[..n]).into_owned()); }
        println!("  {} messages reçus", recus.len());
        recus
    }

    /// Le champ « plugin » porte la version de chaque DLL : mis de côté pour comparer.
    fn sans_version(m: &str) -> String {
        match m.find("\"plugin\":\"") {
            Some(i) => { let fin = m[i + 10..].find('"').map_or(m.len(), |j| i + 10 + j + 1); format!("{}\"plugin\":\"…\"{}", &m[..i], &m[fin..]) }
            None => m.to_string(),
        }
    }

    pub fn main() {
        let a: Vec<String> = std::env::args().skip(1).collect();
        if a.len() != 2 && a.len() != 4 { eprintln!("Usage : comparer_dll <dll> <port> [<dll> <port>]"); std::process::exit(2); }
        let premier = jouer(&a[0], a[1].parse().expect("port"));
        if a.len() == 2 { for m in &premier { println!("{m}"); } return; }
        let second = jouer(&a[2], a[3].parse().expect("port"));
        let mut ecarts = 0;
        for i in 0..premier.len().max(second.len()) {
            let (x, y) = (premier.get(i).map(|m| sans_version(m)), second.get(i).map(|m| sans_version(m)));
            if x != y {
                ecarts += 1;
                println!("ÉCART au message {i} :\n  1 : {}\n  2 : {}", x.unwrap_or_default(), y.unwrap_or_default());
            }
        }
        if ecarts == 0 {
            println!("IDENTIQUES : {} messages, mêmes octets (hors champ « plugin »).", premier.len());
        } else {
            println!("{ecarts} écart(s).");
            std::process::exit(1);
        }
    }
}
