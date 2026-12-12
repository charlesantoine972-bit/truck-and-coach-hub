//! Copilote des pauses et des pleins (Bloc 4, lots 4.9 à 4.11) : choisit l'aire de repos ou la station proposée au
//! joueur, d'après `aires.json` (écrit par la préparation de la carte, lu ici comme de simples données).
//!
//! Le jeu ne donne ni l'itinéraire ni les aires par télémétrie : la distance est donc **estimée** (vol d'oiseau ×
//! échelle du monde × détour moyen des routes), et « devant » vient du cap et de la ville de destination.
use serde_json::{json, Value};

/// Aire du jeu : position monde (m), parking, station-service.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Aire { pub x: f64, pub z: f64, pub parking: bool, pub station: bool }

/// Kilomètres du jeu par kilomètre du monde hors des villes (ETS2 1:19, ATS 1:20), quand le jeu ne le dit pas.
fn echelle(jeu: &str) -> f64 { if jeu == "ats" { 20.0 } else { 19.0 } }
/// Une route fait en moyenne un quart de plus que le vol d'oiseau.
const DETOUR: f64 = 1.25;
/// Aires regardées : 500 km de jeu au plus.
const PORTEE_KM: f64 = 500.0;
/// Plus près, on est déjà dessus ou on vient de la dépasser.
const TROP_PRES_KM: f64 = 3.0;
/// Écart de cap accepté (cosinus de 60°).
const DEVANT: f64 = 0.5;
/// Allonge acceptée pour passer par l'aire, si la destination est connue.
const ALLONGE: f64 = 1.15;
/// La pause est conseillée à partir de 90 min de conduite restantes, le plein à partir de 200 km d'autonomie.
const PAUSE_MIN: f64 = 90.0;
const PLEIN_KM: f64 = 200.0;
/// Vitesse moyenne retenue si le GPS du jeu ne donne rien d'utile (km/h).
const ALLURE: f64 = 70.0;
/// Part du temps ou de l'autonomie utilisée : on vise l'arrêt avant la limite, pas à la limite.
const MARGE: f64 = 0.85;

/// `aires.json` : `{aires: [[x, z, parking, station], …]}`. `None` si ce n'est pas la bonne forme.
pub fn lire_aires(octets: &[u8]) -> Option<Vec<Aire>> {
    let v: Value = serde_json::from_slice(octets).ok()?;
    let n = |a: &Value, i: usize| a.get(i).and_then(Value::as_f64);
    Some(v["aires"].as_array()?.iter().filter_map(|a| Some(Aire { x: n(a, 0)?, z: n(a, 1)?, parking: n(a, 2)? > 0.0, station: n(a, 3)? > 0.0 })).collect())
}

/// Position de la ville de destination (`villes.js` : `[id, nom, x, z]`), d'après la mission en cours.
pub fn destination(sn: &Value, villes: &Value, jeu: &str) -> Option<(f64, f64)> {
    let id = [&sn["job"]["toId"], &sn["live"]["job"]["destination.city.id"], &sn["busJob"]["toId"]].into_iter().find_map(|v| v.as_str().filter(|s| !s.is_empty()))?;
    let v = villes[jeu].as_array()?.iter().find(|v| v[0] == id)?;
    Some((v[2].as_f64()?, v[3].as_f64()?))
}

/// Aire proposée pour cet instant, ou `None` (rien devant, position inconnue) :
/// `{genre: 'pause' | 'plein' | 'aire', km, dans, tard}` ; `dans` = minutes avant la pause obligatoire (genre « pause ») ;
/// `tard` = aucune aire atteignable avant la limite, c'est la plus proche.
pub fn proposer(live: &Value, aires: &[Aire], destination: Option<(f64, f64)>) -> Option<Value> {
    let f = |k: &str| live[k].as_f64().filter(|v| v.is_finite());
    let (x, z, cap) = (f("x")?, f("z")?, f("heading")? * std::f64::consts::TAU);
    let (vx, vz) = (-cap.sin(), -cap.cos()); // 0 = nord, 0,25 = ouest ; z vers le sud
    let jeu = if live["game"] == "ats" { "ats" } else { "ets2" };
    let vers_km = echelle(jeu) * DETOUR / 1000.0;
    let reste = destination.map(|(dx, dz)| (dx - x).hypot(dz - z)).filter(|r| *r > 500.0);
    // Aires devant, de la plus proche à la plus lointaine.
    let mut devant: Vec<(f64, &Aire)> = aires.iter().filter_map(|a| {
        let (ax, az) = (a.x - x, a.z - z);
        let d = ax.hypot(az);
        let km = d * vers_km;
        if !(TROP_PRES_KM..=PORTEE_KM).contains(&km) || (ax * vx + az * vz) / d < DEVANT { return None; }
        if let (Some((dx, dz)), Some(r)) = (destination, reste) {
            if d + (dx - a.x).hypot(dz - a.z) > r * ALLONGE { return None; }
        }
        Some((km, a))
    }).collect();
    devant.sort_by(|a, b| a.0.total_cmp(&b.0));
    // La dernière aire atteignable avant la limite ; aucune : la plus proche, pour ne pas laisser le joueur sans rien.
    // Renvoie la distance et si l'aire est plus loin que la limite (« tard »).
    let avant = |max: f64, garde: &dyn Fn(&Aire) -> bool| {
        let l: Vec<f64> = devant.iter().filter(|(_, a)| garde(a)).map(|(km, _)| *km).collect();
        l.iter().rev().find(|km| **km <= max).or(l.first()).map(|km| (*km, *km > max))
    };
    let autonomie = f("fuelRange").filter(|r| *r > 0.0);
    if live["fuelWarning"] == true || autonomie.is_some_and(|r| r < PLEIN_KM) {
        if let Some((km, tard)) = avant(autonomie.unwrap_or(0.0) * MARGE, &|a| a.station) { return Some(json!({ "genre": "plein", "km": km.round(), "tard": tard })); }
    }
    let pause = f("mandatoryBreak").or(f("restStop").filter(|m| *m > 0.0)); // restStop vaut 0 quand le jeu ne le donne pas
    if let Some(min) = pause.filter(|m| *m <= PAUSE_MIN) {
        let allure = match (f("navDistance"), f("navTime")) { (Some(d), Some(t)) if d > 5_000.0 && t > 60.0 => (d / t * 3.6).clamp(40.0, 100.0), _ => ALLURE };
        if let Some((km, tard)) = avant(min.max(0.0) / 60.0 * allure * MARGE, &|a| a.parking) { return Some(json!({ "genre": "pause", "km": km.round(), "dans": min.round(), "tard": tard })); }
    }
    avant(0.0, &|a| a.parking).map(|(km, _)| json!({ "genre": "aire", "km": km.round() }))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Aire à `km` de jeu plein nord (ou sud si négatif) du point (0, 0).
    fn nord(km: f64, parking: bool, station: bool) -> Aire { Aire { x: 0.0, z: -km * 1000.0 / (19.0 * DETOUR), parking, station } }
    fn live(extra: Value) -> Value {
        let mut l = json!({ "game": "ets2", "x": 0.0, "z": 0.0, "heading": 0.0, "speed": 22.0, "fuelRange": 900.0, "mandatoryBreak": 200 });
        for (k, v) in extra.as_object().unwrap() { l[k.as_str()] = v.clone(); }
        l
    }

    #[test]
    fn prochaine_aire_devant_seulement() {
        let aires = [nord(-20.0, true, false), nord(60.0, true, false), nord(30.0, false, true), nord(1.0, true, false)];
        assert_eq!(proposer(&live(json!({})), &aires, None), Some(json!({ "genre": "aire", "km": 60.0 })), "ni derrière, ni sous les roues, ni une station sans parking");
        // Plein sud : l'autre aire.
        assert_eq!(proposer(&live(json!({ "heading": 0.5 })), &aires, None).unwrap()["km"], 20.0);
        // Vers l'ouest (0,25) : rien devant.
        assert_eq!(proposer(&live(json!({ "heading": 0.25 })), &aires, None), None);
        assert_eq!(proposer(&json!({ "game": "ets2" }), &aires, None), None, "sans position");
    }

    #[test]
    fn pause_la_derniere_aire_avant_la_limite() {
        let aires = [nord(10.0, true, false), nord(45.0, true, false), nord(80.0, true, false)];
        // 60 min × 70 km/h × 0,85 = 59 km : celle à 45 km, pas la première ni celle à 80 km.
        assert_eq!(proposer(&live(json!({ "mandatoryBreak": 60 })), &aires, None), Some(json!({ "genre": "pause", "km": 45.0, "dans": 60.0, "tard": false })));
        // Trop tard : la plus proche quand même.
        assert_eq!(proposer(&live(json!({ "mandatoryBreak": 0 })), &aires, None), Some(json!({ "genre": "pause", "km": 10.0, "dans": 0.0, "tard": true })));
        assert_eq!(proposer(&live(json!({ "mandatoryBreak": null, "restStop": 0 })), &aires, None).unwrap()["genre"], "aire", "canal absent : pas de fausse pause");
        // Ancienne version du jeu : seulement « restStop ».
        assert_eq!(proposer(&live(json!({ "mandatoryBreak": null, "restStop": 60 })), &aires, None).unwrap()["genre"], "pause");
    }

    #[test]
    fn plein_prime_sur_la_pause() {
        let aires = [nord(20.0, true, false), nord(50.0, false, true), nord(110.0, true, true)];
        assert_eq!(proposer(&live(json!({ "fuelRange": 100.0, "mandatoryBreak": 30 })), &aires, None), Some(json!({ "genre": "plein", "km": 50.0, "tard": false })));
        assert_eq!(proposer(&live(json!({ "fuelRange": null, "fuelWarning": true })), &aires, None).unwrap()["km"], 50.0);
    }

    #[test]
    fn destination_ecarte_les_aires_hors_du_trajet() {
        // Cap au nord, destination au nord : l'aire à 45° est devant, mais loin du trajet.
        let cote = Aire { x: 1500.0, z: -1500.0, parking: true, station: false };
        let aires = [cote, nord(90.0, true, false)];
        let villes = json!({ "ets2": [["oslo", "Oslo", 0.0, -5000.0]] });
        let d = destination(&json!({ "job": { "toId": "oslo" } }), &villes, "ets2");
        assert_eq!(d, Some((0.0, -5000.0)));
        assert_eq!(proposer(&live(json!({})), &aires, None).unwrap()["km"], 50.0);
        assert_eq!(proposer(&live(json!({})), &aires, d).unwrap()["km"], 90.0);
        assert_eq!(destination(&json!({ "job": null }), &villes, "ets2"), None);
    }

    #[test]
    fn fichier_des_aires() {
        assert_eq!(lire_aires(br#"{"aires":[[1,-2,1,0],[3,4,0,1],["x"]]}"#).unwrap(),
            [Aire { x: 1.0, z: -2.0, parking: true, station: false }, Aire { x: 3.0, z: 4.0, parking: false, station: true }]);
        assert!(lire_aires(b"{}").is_none());
    }
}
