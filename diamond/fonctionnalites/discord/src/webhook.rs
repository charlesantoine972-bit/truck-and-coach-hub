//! Rapport de livraison vers le Discord de la VTC (lot 11 de la 1.2), par un webhook que le joueur colle.
//!
//! Règles (demande de Charles, plan 1.2 § 4) :
//! - l'adresse du webhook est vérifiée (seulement `https://discord.com/api/webhooks/<id>/<jeton>` et ses
//!   variantes officielles), chiffrée par le système comme la clé Steam (DPAPI, autre sel), rangée dans
//!   `discord-webhook.json`, et **jamais** renvoyée à l'interface ni écrite dans un message d'erreur ;
//! - **rien n'est envoyé** tant que le joueur n'a pas activé l'envoi (`actif`), essai compris ;
//! - chaque livraison est envoyée, plus le rapport de la semaine passée (une fois, au début de la semaine
//!   suivante) ; à l'activation, la semaine passée est comptée comme déjà faite (rien d'antérieur ne part).
//! - aucune mention Discord n'est déclenchée (`allowed_mentions` vide) : un nom de cargaison de mod comme
//!   « @everyone » reste du texte.
//!
//! Client HTTPS : [`tch_steam::http::envoyer_json`] (rustls, HTTPS seulement, 10 s, sans redirection),
//! en attendant le client HTTPS unique du lot 7.
use base64::{engine::general_purpose::STANDARD, Engine};
use chrono::{DateTime, Datelike, Duration as Duree, Local, NaiveTime, TimeZone};
use serde_json::{json, Map, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tch_steam::chiffrement::{Chiffreur, SystemeSel};
use tch_steam::http::{ErreurHttp, Reponse};

const FICHIER: &str = "discord-webhook.json";
const PREFIXE: &str = "dpapi1:";
/// Sel propre au webhook : la clé Steam et l'adresse du webhook ne se déchiffrent pas l'une pour l'autre.
pub const SYSTEME: SystemeSel = SystemeSel(b"Truck & Coach Hub Diamond : webhook Discord de la VTC");
const HOTES: [&str; 4] = ["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"];
const MSG_ADRESSE: &str = "Colle l’adresse complète d’un webhook Discord (elle commence par https://discord.com/api/webhooks/).";
const MSG_INACTIF: &str = "L’envoi vers Discord n’est pas activé : rien n’a été envoyé.";
const MSG_REFUSE: &str = "Discord refuse cette adresse : le webhook a peut-être été supprimé. Colle une nouvelle adresse.";
const MSG_ABSENT: &str = "Aucun webhook enregistré : colle d’abord l’adresse du salon.";
const NOM: &str = "Truck & Coach Hub";

/// Fonction qui envoie (adresse, corps JSON) : la vraie ou une fausse dans les tests.
pub type Poster<'a> = &'a dyn Fn(&str, &str) -> Result<Reponse, ErreurHttp>;

static VERROU: Mutex<()> = Mutex::new(());
fn verrou() -> std::sync::MutexGuard<'static, ()> {
    VERROU.lock().unwrap_or_else(|e| e.into_inner())
}

/// Adresse de webhook Discord acceptée : `https://<hôte officiel>/api/webhooks/<17 à 20 chiffres>/<jeton>`,
/// jeton de 30 à 100 caractères `A-Z a-z 0-9 _ -`, rien après (ni paramètre, ni fragment).
fn adresse_valide(a: &str) -> bool {
    let Some(reste) = a.strip_prefix("https://") else { return false };
    let Some((hote, chemin)) = reste.split_once('/') else { return false };
    if !HOTES.contains(&hote) { return false; }
    let Some(chemin) = chemin.strip_prefix("api/webhooks/") else { return false };
    let Some((id, jeton)) = chemin.split_once('/') else { return false };
    (17..=20).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_digit())
        && (30..=100).contains(&jeton.len()) && jeton.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

fn chemin(dossier: &Path) -> PathBuf { dossier.join(FICHIER) }

/// Contenu du fichier ; absent ou abîmé = vide (on peut ressaisir l'adresse, comme la clé Steam).
fn lire(dossier: &Path) -> Map<String, Value> {
    fs::read_to_string(chemin(dossier)).ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| if let Value::Object(m) = v { Some(m) } else { None })
        .unwrap_or_default()
}

fn ecrire(dossier: &Path, m: &Map<String, Value>) -> Result<(), String> {
    let texte = serde_json::to_string_pretty(m).map_err(|e| format!("Webhook non enregistré : {e}"))?;
    tch_steam::cle::ecrire_atomique(&chemin(dossier), &texte)
}

fn configure(m: &Map<String, Value>) -> bool {
    matches!(m.get("adresse"), Some(Value::String(s)) if s.starts_with(PREFIXE))
}

fn actif(m: &Map<String, Value>) -> bool {
    configure(m) && m.get("actif") == Some(&Value::Bool(true))
}

fn resume(m: &Map<String, Value>) -> Value {
    json!({ "configure": configure(m), "actif": actif(m), "semaine": m.get("semaine").cloned().unwrap_or(Value::Null) })
}

/// `discordWebhook.etat()` : `{configure, actif, semaine}` (jamais l'adresse).
pub fn etat(dossier: &Path) -> Value {
    let _v = verrou();
    resume(&lire(dossier))
}

/// `discordWebhook.enregistrer(adresse)` : vérifie, chiffre, enregistre. L'état d'activation ne change pas.
pub fn enregistrer_avec(dossier: &Path, adresse: &str, ch: &dyn Chiffreur) -> Result<Value, String> {
    let adresse = adresse.trim();
    if !adresse_valide(adresse) { return Err(MSG_ADRESSE.into()); }
    let bloc = ch.chiffrer(adresse.as_bytes())?;
    let _v = verrou();
    let mut m = lire(dossier);
    m.insert("adresse".into(), json!(format!("{PREFIXE}{}", STANDARD.encode(bloc))));
    m.entry("actif").or_insert(json!(false));
    ecrire(dossier, &m)?;
    Ok(resume(&m))
}

/// `discordWebhook.effacer()` : oublie l'adresse et l'activation (supprime le fichier).
pub fn effacer(dossier: &Path) -> Result<Value, String> {
    let _v = verrou();
    match fs::remove_file(chemin(dossier)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(format!("Impossible d’effacer le webhook : {e}")),
        _ => Ok(resume(&Map::new())),
    }
}

/// `discordWebhook.activer(on)` : refusé sans adresse. À l'activation, la semaine passée est notée comme
/// faite : le premier rapport sera celui de la semaine en cours.
pub fn activer(dossier: &Path, on: bool, maintenant: DateTime<Local>) -> Result<Value, String> {
    let _v = verrou();
    let mut m = lire(dossier);
    if on && !configure(&m) { return Err(MSG_ABSENT.into()); }
    if on && !actif(&m) { m.insert("semaine".into(), json!(semaine_passee(maintenant).0)); }
    m.insert("actif".into(), json!(on));
    ecrire(dossier, &m)?;
    Ok(resume(&m))
}

/// Envoie un message si l'envoi est activé. L'erreur ne contient jamais l'adresse.
pub fn envoyer_avec(dossier: &Path, message: &Value, ch: &dyn Chiffreur, poster: Poster) -> Result<(), String> {
    let adresse = {
        let _v = verrou();
        let m = lire(dossier);
        if !configure(&m) { return Err(MSG_ABSENT.into()); }
        if !actif(&m) { return Err(MSG_INACTIF.into()); }
        let illisible = || "L’adresse du webhook enregistrée ne peut pas être relue. Colle-la de nouveau.".to_string();
        let texte = m["adresse"].as_str().unwrap_or("");
        let bloc = STANDARD.decode(&texte[PREFIXE.len()..]).map_err(|_| illisible())?;
        let clair = String::from_utf8(ch.dechiffrer(&bloc)?).map_err(|_| illisible())?;
        if !adresse_valide(&clair) { return Err(illisible()); }
        clair
    };
    let corps = serde_json::to_string(message).map_err(|_| "Message illisible.".to_string())?;
    let r = poster(&adresse, &corps).map_err(|e| e.message("Discord"))?;
    match r.statut {
        200..=299 => Ok(()),
        401 | 403 | 404 => Err(MSG_REFUSE.into()),
        429 => Err("Discord limite les envois pour le moment : réessaie dans un instant.".into()),
        s => Err(format!("Discord a répondu par une erreur ({s}).")),
    }
}

/// Envoi réel (chiffrement du système, client HTTPS de l'appli).
pub fn envoyer(dossier: &Path, message: &Value) -> Result<(), String> {
    envoyer_avec(dossier, message, &SYSTEME, &tch_steam::http::envoyer_json)
}

// ---------- Messages ----------

fn nombre(v: Option<&Value>) -> Option<f64> { v.and_then(Value::as_f64).filter(|x| x.is_finite()) }
fn texte(v: Option<&Value>) -> Option<String> {
    v.and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty()).map(String::from)
}
/// Texte borné (limites de Discord), sans retour à la ligne, et sans mise en forme Markdown : un nom de
/// cargaison ou de ville venant d'un mod ne peut pas devenir un lien masqué `[texte](adresse)` dans le salon.
fn borne(s: &str, n: usize) -> String {
    let s: String = s.chars().map(|c| if c.is_control() { ' ' } else { c }).collect();
    let s = if s.chars().count() <= n { s } else { s.chars().take(n.saturating_sub(1)).collect::<String>() + "…" };
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        if matches!(c, '\\' | '[' | ']' | '*' | '_' | '~' | '`' | '|' | '>') { out.push('\\'); }
        out.push(c);
    }
    out
}

/// Nombre entier à la française : « 12 345 » (espace fine insécable).
fn milliers(x: f64) -> String {
    let n = x.round() as i64;
    let chiffres = n.unsigned_abs().to_string();
    let mut out = String::new();
    for (i, c) in chiffres.chars().enumerate() {
        if i > 0 && (chiffres.len() - i) % 3 == 0 { out.push('\u{202F}'); }
        out.push(c);
    }
    if n < 0 { format!("−{out}") } else { out }
}

fn monnaie(jeu: &str) -> &'static str { if jeu == "ats" { "$" } else { "€" } }

/// Bénéfice d'une mission, comme `rentaMission` (app/fonctionnalites/feuille-de-route/rentabilite.js).
fn benefice(j: &Value) -> Option<f64> {
    let items: Vec<&Value> = j["expenseItems"].as_array().map(|l| l.iter().filter(|i| nombre(i.get("amount")).is_some()).collect()).unwrap_or_default();
    let depenses = nombre(j.get("expenses")).or_else(|| (!items.is_empty()).then(|| items.iter().filter_map(|i| nombre(i.get("amount"))).sum()));
    let revenu = nombre(j.get("revenue"));
    match (revenu, depenses) {
        (Some(r), Some(d)) => Some(r - d),
        (Some(r), None) if items.is_empty() => Some(r),
        _ => None,
    }
}

/// Note de conduite d'une mission livrée (lettre, points sur 100), comme `debriefMission` de rentabilite.js :
/// excès de vitesse −2 par % (40 au plus), cargaison abîmée −1 par % (30 au plus), −10 par amende (30 au plus).
fn note(j: &Value) -> Option<(char, i64)> {
    if j["status"] != "livrée" { return None; }
    let mut points: i64 = 100;
    let exces = nombre(j.get("overPct")).unwrap_or(0.0);
    if exces > 0.5 { points -= ((exces * 2.0).round() as i64).min(40); }
    let degats = nombre(j.get("damage")).unwrap_or(0.0);
    if degats > 0.005 { points -= ((degats * 100.0).round() as i64).min(30); }
    let amendes = j["expenseItems"].as_array().map_or(0, |l| l.iter().filter(|i| i["type"] == "amende" && nombre(i.get("amount")).is_some()).count()) as i64;
    if amendes > 0 { points -= (amendes * 10).min(30); }
    let points = points.max(0);
    Some((lettre(points), points))
}

/// Lettre d'une note sur 100 (`noteLettre` de l'interface).
fn lettre(points: i64) -> char {
    match points { 90.. => 'A', 75..=89 => 'B', 60..=74 => 'C', 40..=59 => 'D', _ => 'E' }
}

fn enveloppe(embed: Value) -> Value {
    json!({ "username": NOM, "allowed_mentions": { "parse": [] }, "embeds": [embed] })
}

fn champ(nom: &str, valeur: String) -> Value { json!({ "name": nom, "value": borne(&valeur, 1000), "inline": true }) }

fn pied(pseudo: &str) -> Value {
    let p = borne(pseudo.trim(), 40);
    json!({ "text": if p.is_empty() { "Truck & Coach Hub Diamond · déclaratif".to_string() } else { format!("{p} · Truck & Coach Hub Diamond · déclaratif") } })
}

/// Message d'une livraison (`None` si la mission n'est pas livrée).
pub fn message_livraison(j: &Value, pseudo: &str) -> Option<Value> {
    let (lettre, points) = note(j)?;
    let jeu = if j["game"] == "ats" { "ats" } else { "ets2" };
    let de = texte(j.get("from")).unwrap_or_else(|| "—".into());
    let a = texte(j.get("to")).unwrap_or_else(|| "—".into());
    let mut champs = vec![champ("Cargaison", texte(j.get("cargo")).unwrap_or_else(|| "—".into()))];
    if let Some(km) = nombre(j.get("distance")).filter(|k| *k > 0.0) { champs.push(champ("Distance", format!("{} km", milliers(km)))); }
    champs.push(champ("Note", format!("{lettre} ({points}/100)")));
    if let Some(b) = benefice(j) { champs.push(champ("Bénéfice", format!("{} {}", milliers(b), monnaie(jeu)))); }
    let mut e = json!({ "title": borne(&format!("Livraison : {de} → {a}"), 250), "color": 0xFF8A3D, "fields": champs, "footer": pied(pseudo) });
    if let Some(t) = nombre(j.get("ended")).and_then(|ms| Local.timestamp_millis_opt(ms as i64).single()) { e["timestamp"] = json!(t.to_rfc3339()); }
    Some(enveloppe(e))
}

/// Message d'essai (bouton « Envoyer un message d'essai »).
pub fn message_essai(pseudo: &str) -> Value {
    enveloppe(json!({ "title": "Le Hub est relié à ce salon", "description": "Les livraisons et le rapport de la semaine arriveront ici.", "color": 0xFF8A3D, "footer": pied(pseudo) }))
}

/// Lundi 0 h (heure locale) de la semaine qui contient `t`.
fn lundi(t: DateTime<Local>) -> DateTime<Local> {
    let jour = t.date_naive() - Duree::days(t.weekday().num_days_from_monday() as i64);
    Local.from_local_datetime(&jour.and_time(NaiveTime::MIN)).earliest()
        .or_else(|| Local.from_local_datetime(&jour.and_time(NaiveTime::from_hms_opt(1, 0, 0).unwrap_or(NaiveTime::MIN))).earliest())
        .unwrap_or(t)
}

/// Semaine passée : identifiant ISO (« 2026-W49 »), début et fin en millisecondes.
fn semaine_passee(maintenant: DateTime<Local>) -> (String, i64, i64) {
    let fin = lundi(maintenant);
    let debut = lundi(fin - Duree::days(3));
    let iso = debut.iso_week();
    (format!("{}-W{:02}", iso.year(), iso.week()), debut.timestamp_millis(), fin.timestamp_millis())
}

/// Semaine en cours : début (lundi 0 h) et maintenant, en millisecondes.
pub fn semaine_en_cours(maintenant: DateTime<Local>) -> (i64, i64) {
    (lundi(maintenant).timestamp_millis(), maintenant.timestamp_millis())
}

/// Rapport des missions terminées entre `debut` et `fin` (ms). `None` s'il n'y en a aucune.
pub fn message_semaine(jobs: &[Value], debut: i64, fin: i64, en_cours: bool, pseudo: &str) -> Option<Value> {
    let dans: Vec<&Value> = jobs.iter().filter(|j| nombre(j.get("ended")).is_some_and(|e| (debut as f64..fin as f64).contains(&e))).collect();
    if dans.is_empty() { return None; }
    let livrees: Vec<&&Value> = dans.iter().filter(|j| j["status"] == "livrée").collect();
    let km: f64 = dans.iter().filter_map(|j| nombre(j.get("distance"))).sum();
    let notes: Vec<i64> = livrees.iter().filter_map(|j| note(j).map(|n| n.1)).collect();
    let mut champs = vec![champ("Livraisons", milliers(livrees.len() as f64)), champ("Distance", format!("{} km", milliers(km)))];
    if !notes.is_empty() {
        let moy = notes.iter().sum::<i64>() as f64 / notes.len() as f64;
        let moy = moy.round() as i64;
        champs.push(champ("Note moyenne", format!("{} ({moy}/100)", lettre(moy))));
    }
    for jeu in ["ets2", "ats"] {
        let b: Vec<f64> = livrees.iter().filter(|j| (j["game"] == "ats") == (jeu == "ats")).filter_map(|j| benefice(j)).collect();
        if !b.is_empty() { champs.push(champ(if jeu == "ats" { "Bénéfice (ATS)" } else { "Bénéfice (ETS2)" }, format!("{} {}", milliers(b.iter().sum()), monnaie(jeu)))); }
    }
    let abandons = dans.len() - livrees.len();
    if abandons > 0 { champs.push(champ("Annulées ou interrompues", milliers(abandons as f64))); }
    let date = Local.timestamp_millis_opt(debut).single().map(|d| d.format("%d/%m/%Y").to_string()).unwrap_or_default();
    let titre = if en_cours { format!("Semaine du {date} (en cours)") } else { format!("Rapport de la semaine du {date}") };
    Some(enveloppe(json!({ "title": titre, "color": 0xFF8A3D, "fields": champs, "footer": pied(pseudo) })))
}

/// Rapport automatique : si l'envoi est actif et que la semaine passée n'a pas encore été traitée, l'envoie
/// (ou la note comme faite s'il n'y avait aucune mission). `Ok(true)` = un message est parti.
/// Si Discord refuse l'adresse (webhook supprimé), la semaine est aussi notée comme faite : pas de nouvel
/// essai toutes les 10 min ; les autres erreurs (réseau, limite, 5xx) sont réessayées.
pub fn rapport_si_du_avec(dossier: &Path, jobs: &[Value], pseudo: &str, maintenant: DateTime<Local>, ch: &dyn Chiffreur, poster: Poster) -> Result<bool, String> {
    if !rapport_a_faire(dossier, maintenant) { return Ok(false); }
    let (id, debut, fin) = semaine_passee(maintenant);
    let envoi = match message_semaine(jobs, debut, fin, false, pseudo) {
        Some(msg) => envoyer_avec(dossier, &msg, ch, poster).map(|_| true),
        None => Ok(false),
    };
    if matches!(&envoi, Err(e) if e != MSG_REFUSE) { return envoi; }
    let _v = verrou();
    let mut m = lire(dossier);
    if actif(&m) { m.insert("semaine".into(), json!(id)); ecrire(dossier, &m)?; }
    envoi
}

/// Vrai si l'envoi est actif et que la semaine passée n'a pas encore été traitée (à vérifier avant de lire le journal).
pub fn rapport_a_faire(dossier: &Path, maintenant: DateTime<Local>) -> bool {
    let _v = verrou();
    let m = lire(dossier);
    actif(&m) && m.get("semaine").and_then(Value::as_str) != Some(semaine_passee(maintenant).0.as_str())
}

/// Rapport automatique réel (chiffrement du système, client HTTPS de l'appli).
pub fn rapport_si_du(dossier: &Path, jobs: &[Value], pseudo: &str, maintenant: DateTime<Local>) -> Result<bool, String> {
    rapport_si_du_avec(dossier, jobs, pseudo, maintenant, &SYSTEME, &tch_steam::http::envoyer_json)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    struct Faux;
    impl Chiffreur for Faux {
        fn chiffrer(&self, c: &[u8]) -> Result<Vec<u8>, String> { Ok(c.iter().map(|b| !b).collect()) }
        fn dechiffrer(&self, c: &[u8]) -> Result<Vec<u8>, String> { Ok(c.iter().map(|b| !b).collect()) }
    }
    const ADRESSE: &str = "https://discord.com/api/webhooks/123456789012345678/AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcdefghijklmnopqrstuvwxyz0123";

    fn dossier(nom: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("tch-webhook-{nom}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        d
    }
    fn heure(a: i32, mo: u32, j: u32, h: u32) -> DateTime<Local> { Local.with_ymd_and_hms(a, mo, j, h, 0, 0).unwrap() }
    fn livraison(ended: i64) -> Value {
        json!({ "status": "livrée", "game": "ets2", "from": "Lyon", "to": "Paris", "cargo": "Pommes", "distance": 465.4,
            "revenue": 12000, "expenses": 450, "overPct": 3.2, "damage": 0.02, "expenseItems": [{ "type": "péage", "amount": 450 }], "ended": ended })
    }

    #[test]
    fn adresses_acceptees_et_refusees() {
        assert!(adresse_valide(ADRESSE));
        assert!(adresse_valide(&ADRESSE.replace("discord.com", "canary.discord.com")));
        for mauvaise in [
            ADRESSE.replace("https://", "http://"), ADRESSE.replace("discord.com", "discord.com.evil.net"),
            ADRESSE.replace("discord.com", "evil.net"), format!("{ADRESSE}?wait=true"), format!("{ADRESSE}/slack"),
            ADRESSE.replace("123456789012345678", "12ab"), "https://discord.com/api/webhooks/123456789012345678/court".into(),
            ADRESSE.replace("api/webhooks", "api/v10/oauth2"), String::new(),
        ] { assert!(!adresse_valide(&mauvaise), "{mauvaise}"); }
    }

    #[test]
    fn rien_ne_part_sans_activation_et_jamais_en_clair() {
        let d = dossier("activation");
        let envois = RefCell::new(Vec::<(String, String)>::new());
        let poster = |u: &str, c: &str| { envois.borrow_mut().push((u.into(), c.into())); Ok(Reponse { statut: 204, corps: String::new() }) };
        assert_eq!(envoyer_avec(&d, &message_essai(""), &Faux, &poster).unwrap_err(), MSG_ABSENT);
        assert!(enregistrer_avec(&d, "https://exemple.fr/hook", &Faux).is_err());
        assert_eq!(enregistrer_avec(&d, &format!("  {ADRESSE} "), &Faux).unwrap(), json!({ "configure": true, "actif": false, "semaine": null }));
        let brut = fs::read_to_string(d.join(FICHIER)).unwrap();
        assert!(!brut.contains("discord.com") && !brut.contains("123456789012345678") && brut.contains(PREFIXE), "jamais en clair sur le disque");
        assert_eq!(envoyer_avec(&d, &message_essai(""), &Faux, &poster).unwrap_err(), MSG_INACTIF);
        assert!(envois.borrow().is_empty(), "rien n'est envoyé avant l'activation");
        let e = activer(&d, true, heure(2026, 12, 9, 12)).unwrap();
        assert_eq!(e["actif"], true);
        assert_eq!(e["semaine"], "2026-W49", "semaine passée notée comme faite");
        envoyer_avec(&d, &message_essai("James"), &Faux, &poster).unwrap();
        assert_eq!(envois.borrow()[0].0, ADRESSE);
        assert!(!etat(&d).to_string().contains("discord.com"), "l'état ne révèle jamais l'adresse");
        activer(&d, false, heure(2026, 12, 9, 12)).unwrap();
        assert_eq!(envoyer_avec(&d, &message_essai(""), &Faux, &poster).unwrap_err(), MSG_INACTIF);
        assert_eq!(envois.borrow().len(), 1);
        assert_eq!(effacer(&d).unwrap()["configure"], false);
        assert!(!d.join(FICHIER).exists());
        assert!(activer(&d, true, heure(2026, 12, 9, 12)).is_err(), "pas d'activation sans adresse");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn erreurs_sans_adresse() {
        let d = dossier("erreurs");
        enregistrer_avec(&d, ADRESSE, &Faux).unwrap();
        activer(&d, true, heure(2026, 12, 9, 12)).unwrap();
        for (statut, attendu) in [(404, "supprimé"), (429, "limite"), (500, "500")] {
            let poster = move |_: &str, _: &str| Ok(Reponse { statut, corps: String::new() });
            let e = envoyer_avec(&d, &message_essai(""), &Faux, &poster).unwrap_err();
            assert!(e.contains(attendu) && !e.contains("discord.com/api"), "{e}");
        }
        let delai = |_: &str, _: &str| Err(ErreurHttp::Delai);
        assert_eq!(envoyer_avec(&d, &message_essai(""), &Faux, &delai).unwrap_err(), "Délai de réponse Discord dépassé.");
        fs::write(d.join(FICHIER), "{abîmé").unwrap();
        assert_eq!(etat(&d)["configure"], false, "fichier abîmé = pas de webhook");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn note_et_benefice_comme_le_debrief() {
        let j = livraison(0);
        // 3,2 % d'excès → −6 ; 2 % de dégâts → −2 ; aucune amende : 92 → A
        assert_eq!(note(&j), Some(('A', 92)));
        assert_eq!(benefice(&j), Some(11550.0));
        let mut k = j.clone();
        k["overPct"] = json!(30); k["damage"] = json!(0.5);
        k["expenseItems"] = json!([{ "type": "amende", "amount": 300 }, { "type": "amende", "amount": 200 }]);
        k.as_object_mut().unwrap().remove("expenses");
        assert_eq!(note(&k), Some(('E', 10)), "100 − 40 − 30 − 20");
        assert_eq!(benefice(&k), Some(11500.0));
        k["status"] = json!("annulée");
        assert_eq!(note(&k), None);
        assert_eq!(message_livraison(&k, ""), None, "seules les livraisons partent");
    }

    #[test]
    fn message_de_livraison() {
        let mut j = livraison(1_765_000_000_000);
        j["cargo"] = json!("@everyone Pommes");
        let m = message_livraison(&j, "James").unwrap();
        assert_eq!(m["allowed_mentions"], json!({ "parse": [] }), "aucune mention déclenchée");
        let e = &m["embeds"][0];
        assert_eq!(e["title"], "Livraison : Lyon → Paris");
        let champs: Vec<(String, String)> = e["fields"].as_array().unwrap().iter().map(|f| (f["name"].as_str().unwrap().into(), f["value"].as_str().unwrap().into())).collect();
        assert_eq!(champs, vec![("Cargaison".into(), "@everyone Pommes".into()), ("Distance".into(), "465 km".into()),
            ("Note".into(), "A (92/100)".into()), ("Bénéfice".into(), "11\u{202F}550 €".into())]);
        assert!(e["footer"]["text"].as_str().unwrap().starts_with("James · ") && e["footer"]["text"].as_str().unwrap().ends_with("déclaratif"));
    }

    #[test]
    fn semaines() {
        // Mercredi 9 décembre 2026 : semaine passée = lundi 30 novembre → lundi 7 décembre (ISO 2026-W49)
        let (id, debut, fin) = semaine_passee(heure(2026, 12, 9, 15));
        assert_eq!(id, "2026-W49");
        assert_eq!(debut, heure(2026, 11, 30, 0).timestamp_millis());
        assert_eq!(fin, heure(2026, 12, 7, 0).timestamp_millis());
        // Lundi matin : la semaine qui vient de finir
        assert_eq!(semaine_passee(heure(2026, 12, 7, 0)).0, "2026-W49");
        assert_eq!(semaine_passee(heure(2027, 1, 4, 10)).0, "2026-W53");
        assert_eq!(semaine_en_cours(heure(2026, 12, 9, 15)).0, heure(2026, 12, 7, 0).timestamp_millis());
    }

    #[test]
    fn rapport_de_la_semaine() {
        let d = dossier("semaine");
        let lundi = heure(2026, 11, 30, 0).timestamp_millis();
        let mut ats = livraison(lundi + 3_600_000);
        ats["game"] = json!("ats");
        let mut annulee = livraison(lundi + 7_200_000);
        annulee["status"] = json!("annulée");
        let jobs = vec![livraison(lundi + 1000), livraison(lundi - 1000), ats, annulee, livraison(heure(2026, 12, 8, 9).timestamp_millis())];
        let m = message_semaine(&jobs, lundi, heure(2026, 12, 7, 0).timestamp_millis(), false, "").unwrap();
        let e = &m["embeds"][0];
        assert_eq!(e["title"], "Rapport de la semaine du 30/11/2026");
        let v = |n: &str| e["fields"].as_array().unwrap().iter().find(|f| f["name"] == n).map(|f| f["value"].as_str().unwrap().to_string());
        assert_eq!(v("Livraisons").as_deref(), Some("2"));
        assert_eq!(v("Distance").as_deref(), Some("1\u{202F}396 km"), "3 missions × 465,4 km");
        assert_eq!(v("Note moyenne").as_deref(), Some("A (92/100)"));
        assert_eq!(v("Bénéfice (ETS2)").as_deref(), Some("11\u{202F}550 €"));
        assert_eq!(v("Bénéfice (ATS)").as_deref(), Some("11\u{202F}550 $"));
        assert_eq!(v("Annulées ou interrompues").as_deref(), Some("1"));
        assert_eq!(message_semaine(&jobs, 0, 10, false, ""), None, "semaine sans mission : rien");

        // Automatique : rien tant que ce n'est pas activé ; une seule fois par semaine.
        let envois = RefCell::new(0);
        let poster = |_: &str, _: &str| { *envois.borrow_mut() += 1; Ok(Reponse { statut: 204, corps: String::new() }) };
        enregistrer_avec(&d, ADRESSE, &Faux).unwrap();
        assert!(!rapport_si_du_avec(&d, &jobs, "", heure(2026, 12, 9, 12), &Faux, &poster).unwrap());
        activer(&d, true, heure(2026, 12, 2, 12)).unwrap(); // activé pendant la semaine W49 : W48 notée comme faite
        assert!(rapport_si_du_avec(&d, &jobs, "", heure(2026, 12, 9, 12), &Faux, &poster).unwrap());
        assert!(!rapport_si_du_avec(&d, &jobs, "", heure(2026, 12, 9, 13), &Faux, &poster).unwrap(), "pas deux fois");
        assert_eq!(*envois.borrow(), 1);
        assert_eq!(etat(&d)["semaine"], "2026-W49");

        // Réseau coupé : réessayé plus tard. Webhook supprimé (404) : semaine notée, pas d'essai toutes les 10 min.
        let coupe = |_: &str, _: &str| Err(ErreurHttp::Reseau);
        let introuvable = |_: &str, _: &str| Ok(Reponse { statut: 404, corps: String::new() });
        let plus_tard = heure(2026, 12, 16, 12);
        assert!(rapport_si_du_avec(&d, &jobs_semaine(heure(2026, 12, 7, 0).timestamp_millis()), "", plus_tard, &Faux, &coupe).is_err());
        assert!(rapport_a_faire(&d, plus_tard), "réseau : à refaire");
        assert_eq!(rapport_si_du_avec(&d, &jobs_semaine(heure(2026, 12, 7, 0).timestamp_millis()), "", plus_tard, &Faux, &introuvable).unwrap_err(), MSG_REFUSE);
        assert!(!rapport_a_faire(&d, plus_tard), "404 : semaine notée");
        let _ = fs::remove_dir_all(&d);
    }

    fn jobs_semaine(lundi: i64) -> Vec<Value> { vec![livraison(lundi + 1000)] }

    #[test]
    fn markdown_neutralise() {
        let mut j = livraison(0);
        j["cargo"] = json!("[Clique](https://exemple.fr) *gras*");
        let m = message_livraison(&j, "").unwrap();
        assert_eq!(m["embeds"][0]["fields"][0]["value"], "\\[Clique\\](https://exemple.fr) \\*gras\\*");
    }
}
