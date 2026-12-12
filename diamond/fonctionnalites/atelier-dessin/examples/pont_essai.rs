//! Banc d'essai (développement seulement, jamais livré) : le vrai moteur de dessin derrière un petit serveur HTTP local,
//! pour essayer l'Atelier dans un navigateur avec `tools/pont-simule-livree.mjs --dessin <port>`.
//!   cargo run -p tch-atelier-dessin --example pont_essai --release -- <dossier des brouillons> [port]
//! N'écoute que sur 127.0.0.1. Chaque requête : `POST /<commande>` avec un corps JSON ; réponse JSON `{ok, data}`, ou
//! les pixels bruts pour `rendu`.
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpListener;
use std::path::PathBuf;
use tch_atelier_dessin::{mods, AtelierDessin};

fn main() {
    let mut a = std::env::args().skip(1);
    let dossier = PathBuf::from(a.next().expect("usage : pont_essai <dossier des brouillons> [port]"));
    let port: u16 = a.next().and_then(|p| p.parse().ok()).unwrap_or(5191);
    let atelier = AtelierDessin::new(dossier);
    let ecoute = TcpListener::bind(("127.0.0.1", port)).expect("port occupé");
    eprintln!("pont_essai prêt sur 127.0.0.1:{port}");
    for flux in ecoute.incoming().flatten() {
        let mut lecteur = BufReader::new(flux.try_clone().expect("flux"));
        let mut ligne = String::new();
        if lecteur.read_line(&mut ligne).is_err() { continue; }
        let chemin = ligne.split_whitespace().nth(1).unwrap_or("/").trim_start_matches('/').to_owned();
        let mut longueur = 0usize;
        loop {
            let mut h = String::new();
            if lecteur.read_line(&mut h).is_err() || h.trim().is_empty() { break; }
            if let Some(v) = h.to_ascii_lowercase().strip_prefix("content-length:") { longueur = v.trim().parse().unwrap_or(0); }
        }
        let mut corps = vec![0; longueur.min(32 << 20)];
        if lecteur.read_exact(&mut corps).is_err() { continue; }
        let e: Value = serde_json::from_slice(&corps).unwrap_or(Value::Null);
        let n = |v: &Value| v.as_f64().unwrap_or(f64::NAN);
        let u = |v: &Value| v.as_u64().unwrap_or(0) as u32;
        let s = |v: &Value| v.as_str().unwrap_or("").to_owned();
        let m = |e: &Value| mods(e["maj"].as_bool().unwrap_or(false), e["alt"].as_bool().unwrap_or(false), e["ctrl"].as_bool().unwrap_or(false));
        let (binaire, r): (Option<Vec<u8>>, Result<Value, String>) = match chemin.as_str() {
            "ouvrir" => (None, atelier.ouvrir(&s(&e["cle"]), u(&e["largeur"]), u(&e["hauteur"]))),
            "outil" => (None, atelier.avec(|d| d.outil(&s(&e["outil"])))),
            "pointeur" => (None, atelier.avec(|d| d.pointeur(&s(&e["sorte"]), n(&e["x"]), n(&e["y"]), m(&e), n(&e["zoom"])))),
            "touche" => (None, atelier.avec(|d| d.touche(&s(&e["touche"]), m(&e), n(&e["zoom"])))),
            "texte" => (None, atelier.avec(|d| d.texte(&s(&e["texte"]), n(&e["zoom"])))),
            "commande" => (None, atelier.avec(|d| d.commande(&s(&e["nom"])))),
            "couleur" => (None, atelier.avec(|d| d.couleur(&s(&e["quoi"]), &s(&e["hex"])))),
            "cadre" => (None, atelier.avec(|d| d.cadre(&s(&e["champ"]), n(&e["valeur"])))),
            "brouillons" => (None, Ok(Value::Array(atelier.brouillons(&e["cles"].as_array().map(|l| l.iter().filter_map(|x| x.as_str().map(String::from)).collect::<Vec<_>>()).unwrap_or_default())))),
            "enregistrer" => (None, atelier.enregistrer().map(Value::Bool)),
            "importer-svg" => (None, atelier.avec(|d| d.importer_svg(&s(&e["texte"])))),
            "objet" | "choisir" if !e["id"].is_null() && e["id"].as_u64().is_none() => (None, Err("Ligne inconnue.".into())),
            "objet" => (None, atelier.avec(|d| d.objet(e["id"].as_u64(), &s(&e["champ"]), &e["valeur"]))),
            "ranger" => (None, atelier.avec(|d| d.ranger(e["id"].as_u64().unwrap_or(u64::MAX), e["cible"].as_u64().unwrap_or(u64::MAX), &s(&e["place"])))),
            "choisir" => (None, atelier.avec(|d| match (e["id"].as_u64(), e["contenu"].as_bool().unwrap_or(false)) { (Some(i), true) => d.choisir_contenu(i, e["ajouter"].as_bool().unwrap_or(false)), (i, _) => d.choisir(i, e["ajouter"].as_bool().unwrap_or(false)) })),
            "historique" => (None, atelier.avec(|d| d.historique(e["pas"].as_i64().unwrap_or(0)))),
            "image" => match atelier.image(&s(&e["cle"]), u(&e["largeur"]), u(&e["hauteur"])) {
                Ok(p) => (Some(p), Ok(Value::Null)),
                Err(x) => (None, Err(x)),
            },
            "rendu" => match atelier.avec(|d| d.rendu([u(&e[0]), u(&e[1]), u(&e[2]), u(&e[3])])) {
                Ok(p) => (Some(p), Ok(Value::Null)),
                Err(x) => (None, Err(x)),
            },
            _ => (None, Err("Commande inconnue.".into())),
        };
        let (type_, octets) = match binaire {
            Some(p) => ("application/octet-stream", p),
            None => ("application/json", match r { Ok(d) => json!({"ok": true, "data": d}), Err(x) => json!({"ok": false, "error": x}) }.to_string().into_bytes()),
        };
        let mut f = flux;
        let _ = write!(f, "HTTP/1.1 200 OK\r\nContent-Type: {type_}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", octets.len());
        let _ = f.write_all(&octets);
    }
}
