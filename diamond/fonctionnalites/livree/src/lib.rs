//! Atelier livrée (`tch-livree`) : partie « hôte » des templates de livrée, en Rust, sans Tauri.
//! Les templates sont dessinés par le programme séparé `tch-livree/gabarits.js` (GPL-3), lancé avec un `node`
//! fourni à part : rien de GPL n'est compilé ici. Il lit le jeu en lecture seule et n'écrit que des PNG
//! dans le dossier imposé ici ; l'export copie ensuite ces PNG dans le dossier choisi par le joueur.
use base64::Engine;
use serde_json::{json, Value};
use std::io::{BufRead, BufReader};
use std::path::{Component, Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Mutex};
use std::time::{Duration, Instant};

/// Délai maximal de la liste des véhicules (moins d'une seconde d'habitude).
pub const DELAI_LISTE: Duration = Duration::from_secs(120);
/// Délai maximal d'un véhicule (Volvo FH6 complet : un peu plus d'une minute sur ETS2 1.62).
pub const DELAI_VEHICULE: Duration = Duration::from_secs(15 * 60);
/// Mémoire maximale donnée à Node (une toile de 4096 px pèse 64 Mo).
const MEMOIRE_NODE: &str = "--max-old-space-size=3072";
/// Taille maximale d'un template ou d'un modèle 3D montré dans l'appli.
const APERCU_MAX: u64 = 64 * 1024 * 1024;

static EN_COURS: AtomicBool = AtomicBool::new(false);
static ARRET: AtomicBool = AtomicBool::new(false);
/// Posé par `fermer()` : plus aucun travail ne démarre (fermeture, installation d'une mise à jour).
static FERME: AtomicBool = AtomicBool::new(false);
/// Le Node en cours, pour pouvoir l'arrêter tout de suite depuis un autre fil.
static ENFANT: Mutex<Option<Child>> = Mutex::new(None);

fn enfant() -> std::sync::MutexGuard<'static, Option<Child>> { ENFANT.lock().unwrap_or_else(|e| e.into_inner()) }

/// Un travail de TCH Livrée tourne (son Node bloquerait l'installateur d'une mise à jour).
pub fn en_cours() -> bool { EN_COURS.load(Ordering::SeqCst) }

/// Arrête tout de suite le travail en cours (son Node est tué).
pub fn arreter() {
    ARRET.store(true, Ordering::SeqCst);
    if let Some(c) = enfant().as_mut() { let _ = c.kill(); }
}

/// Fermeture de l'appli ou installation d'une mise à jour : arrête le travail en cours et n'en accepte plus.
pub fn fermer() { FERME.store(true, Ordering::SeqCst); arreter(); }

/// Annule `fermer()` (l'installateur d'une mise à jour n'a pas pu démarrer : l'appli continue).
pub fn rouvrir() { FERME.store(false, Ordering::SeqCst); }

/// Libère « un travail à la fois », même en cas d'erreur.
struct Jeton;
impl Jeton {
    fn prendre() -> Result<Self, String> {
        if FERME.load(Ordering::SeqCst) { return Err("L’appli se ferme : l’Atelier livrée est arrêté.".into()); }
        if EN_COURS.swap(true, Ordering::SeqCst) { return Err("L’Atelier livrée travaille déjà.".into()); }
        ARRET.store(false, Ordering::SeqCst);
        Ok(Jeton)
    }
}
impl Drop for Jeton {
    fn drop(&mut self) { ARRET.store(false, Ordering::SeqCst); EN_COURS.store(false, Ordering::SeqCst); }
}

/// Identifiant de véhicule du jeu (« volvo.fh_2024 ») : minuscules, chiffres, `_` et `.`, sans `..`.
pub fn vehicule_valide(id: &str) -> bool {
    (1..=64).contains(&id.len())
        && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_' || b == b'.')
        && !id.starts_with('.') && !id.ends_with('.') && !id.contains("..")
}

/// Langue du jeu (« fr_fr ») : deux lettres, `_`, deux lettres.
pub fn langue_valide(l: &str) -> bool {
    let b = l.as_bytes();
    b.len() == 5 && b[2] == b'_' && [0, 1, 3, 4].iter().all(|&i| b[i].is_ascii_lowercase())
}

/// Le programme TCH Livrée : `node` fourni et dossier `tch-livree/` installé (à côté de `tch-map/`, dont il lit `lecteur/`).
pub struct Programme<'a> { pub node: &'a Path, pub dossier: &'a Path }

/// Lance `programme` directement (jamais de shell) ; sous Windows sans fenêtre de console.
fn commande(programme: &Path) -> Command {
    #[allow(unused_mut)]
    let mut c = Command::new(programme);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    c
}

/// Lance `gabarits.js <args> --json`, passe chaque message JSON à `sur_message` et arrête le programme
/// s'il dépasse `delai` ou si `arreter()` est appelé. Renvoie le code de fin annoncé par le programme.
fn lancer(p: &Programme, args: &[&std::ffi::OsStr], delai: Duration, sur_message: &mut dyn FnMut(&Value)) -> Result<i64, String> {
    let mut c = commande(p.node).arg(MEMOIRE_NODE).arg(p.dossier.join("gabarits.js")).args(args).arg("--json")
        .stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped())
        .spawn().map_err(|e| format!("Impossible de lancer TCH Livrée ({e})."))?;
    let (sortie, erreurs) = (c.stdout.take(), c.stderr.take());
    *enfant() = Some(c);
    // Arrêt demandé juste avant que l'enfant soit rangé : il est tué ici.
    if ARRET.load(Ordering::SeqCst) { arreter(); }
    let (tx, rx) = mpsc::channel::<Vec<u8>>();
    if let Some(sortie) = sortie {
        std::thread::spawn(move || {
            for ligne in BufReader::new(sortie).split(b'\n').map_while(Result::ok) { if tx.send(ligne).is_err() { break; } }
        });
    }
    // Erreurs de Node (module manquant, mémoire pleine…) : lues en continu (sinon Node peut se bloquer), dernière ligne gardée.
    let derniere = std::sync::Arc::new(Mutex::new(String::new()));
    if let Some(erreurs) = erreurs {
        let d = derniere.clone();
        std::thread::spawn(move || {
            for l in BufReader::new(erreurs).lines().map_while(Result::ok) {
                let l = l.trim();
                if !l.is_empty() { *d.lock().unwrap_or_else(|e| e.into_inner()) = l.chars().take(200).collect(); }
            }
        });
    }
    let fin_max = Instant::now() + delai;
    let mut code = None;
    let arret = loop {
        let reste = fin_max.saturating_duration_since(Instant::now());
        if reste.is_zero() { break Some(format!("TCH Livrée n’a pas fini à temps ({} min) : arrêté.", delai.as_secs().div_ceil(60))); }
        if ARRET.load(Ordering::SeqCst) { break Some("Arrêté.".to_string()); }
        match rx.recv_timeout(reste.min(Duration::from_millis(250))) {
            Ok(ligne) => {
                let Ok(m) = serde_json::from_slice::<Value>(&ligne) else { continue };
                if m["type"] == "fin" { code = m["code"].as_i64(); }
                sur_message(&m);
            }
            Err(mpsc::RecvTimeoutError::Timeout) => {}
            // Sortie fermée : fin normale, ou programme tué par arreter()
            Err(mpsc::RecvTimeoutError::Disconnected) => break ARRET.load(Ordering::SeqCst).then(|| "Arrêté.".to_string()),
        }
    };
    // Fin du programme : attente bornée par le même délai, puis il est tué.
    let mut fini = enfant().take();
    if let Some(c) = fini.as_mut() {
        if arret.is_some() { let _ = c.kill(); }
        while matches!(c.try_wait(), Ok(None)) {
            if Instant::now() >= fin_max || ARRET.load(Ordering::SeqCst) { let _ = c.kill(); }
            std::thread::sleep(Duration::from_millis(50));
        }
    }
    if let Some(e) = arret { return Err(e); }
    code.ok_or_else(|| {
        let d = derniere.lock().unwrap_or_else(|e| e.into_inner()).clone();
        if d.is_empty() { "TCH Livrée s’est arrêté sans répondre.".into() } else { format!("TCH Livrée s’est arrêté sans répondre ({d}).") }
    })
}

/// Liste des véhicules du jeu : `[{categorie: 'truck'|'bus'|'trailer_owned', id, nom}]`.
pub fn lister(p: &Programme, dossier_jeu: &Path, langue: &str, delai: Duration) -> Result<Value, String> {
    if !langue_valide(langue) { return Err("Langue refusée.".into()); }
    let _j = Jeton::prendre()?;
    let (mut liste, mut erreur) = (None, None);
    lancer(p, &[dossier_jeu.as_os_str(), "--liste".as_ref(), "--langue".as_ref(), langue.as_ref()], delai, &mut |m| match m["type"].as_str() {
        Some("liste") => liste = Some(m["vehicules"].clone()),
        Some("erreur") => erreur = m["message"].as_str().map(String::from),
        _ => {}
    })?;
    match liste {
        Some(Value::Array(v)) => Ok(Value::Array(v.into_iter().filter(|x| x["id"].as_str().is_some_and(vehicule_valide)).collect())),
        _ => Err(erreur.map_or_else(|| "Liste des véhicules illisible.".into(), |e| format!("Liste des véhicules impossible : {e}."))),
    }
}

/// Chemin relatif sûr (`Camions/Volvo FH6/x.png`) sous `racine` : ni absolu, ni `..`, et vraiment dedans
/// une fois les liens suivis. Le fichier ou le dossier doit exister.
pub fn chemin_sur(racine: &Path, relatif: &str) -> Result<PathBuf, String> {
    let refus = || "Fichier refusé.".to_string();
    let rel = Path::new(relatif);
    if relatif.is_empty() || relatif.contains(':') || !rel.components().all(|c| matches!(c, Component::Normal(_))) { return Err(refus()); }
    let base = racine.canonicalize().map_err(|_| "Aucun template : choisis d’abord un véhicule.".to_string())?;
    let p = racine.join(rel).canonicalize().map_err(|_| "Template introuvable : choisis à nouveau le véhicule.".to_string())?;
    if p.starts_with(&base) && p != base { Ok(p) } else { Err(refus()) }
}

fn png(p: &Path) -> bool { p.extension().is_some_and(|e| e.eq_ignore_ascii_case("png")) }
fn tch3d(p: &Path) -> bool { p.extension().is_some_and(|e| e.eq_ignore_ascii_case("tch3d")) }

/// Sous-dossier de `racine` où l'atelier de dessin garde les brouillons des pièces : jamais vidé avec les templates.
pub const BROUILLONS: &str = "brouillons";

/// Vide `racine` (les templates du véhicule précédent), sauf le dossier des brouillons de l'atelier.
fn vider_sauf_brouillons(racine: &Path) -> Result<(), String> {
    let entrees = match std::fs::read_dir(racine) {
        Ok(e) => e,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(_) => return Err("Impossible de vider le dossier des templates.".into()),
    };
    for e in entrees.flatten() {
        if e.file_name() == BROUILLONS { continue; }
        let p = e.path();
        let r = if e.file_type().is_ok_and(|t| t.is_dir()) { std::fs::remove_dir_all(&p) } else { std::fs::remove_file(&p) };
        r.map_err(|_| "Impossible de vider le dossier des templates.".to_string())?;
    }
    Ok(())
}

/// Dessine les templates d'un véhicule dans `racine` (vidé avant, sauf les brouillons de l'atelier : seul le dernier
/// véhicule est gardé).
/// `progression` reçoit `{etape: 'debut'|'template', fait, prevus, nom?}`.
/// Résultat : `{id, nom, categorie, dossier, templates: [{sorte: 'cabine'|'accessoire', nom, fichier, modele3d?}], erreurs: [texte]}`
/// (`modele3d` : son modèle pour la vue 3D, absent si le modèle est vide ou trop lourd ; `mod` : le template peut entrer
/// dans le mod du jeu, voir `scs::dans_un_mod`). Les unités du jeu des pièces sont rangées dans `tch-pieces.json`.
pub fn generer(p: &Programme, dossier_jeu: &Path, racine: &Path, vehicule: &str, langue: &str, delai: Duration,
    progression: &dyn Fn(Value)) -> Result<Value, String> {
    if !vehicule_valide(vehicule) { return Err("Véhicule refusé.".into()); }
    if !langue_valide(langue) { return Err("Langue refusée.".into()); }
    let _j = Jeton::prendre()?;
    vider_sauf_brouillons(racine)?;
    std::fs::create_dir_all(racine).map_err(|_| "Impossible de créer le dossier des templates.".to_string())?;
    let mut info = json!({ "id": vehicule, "nom": vehicule, "categorie": "" });
    let (mut templates, mut erreurs, mut prevus, mut pieces) = (Vec::new(), Vec::new(), 0u64, Vec::new());
    let code = lancer(p, &[dossier_jeu.as_os_str(), racine.as_os_str(), "--vehicule".as_ref(), vehicule.as_ref(), "--langue".as_ref(), langue.as_ref(), "--3d".as_ref()],
        delai, &mut |m| match m["type"].as_str() {
            Some("vehicule") if m["id"] == vehicule => {
                info = json!({ "id": vehicule, "nom": m["nom"], "categorie": m["categorie"] });
                prevus = m["prevus"].as_u64().unwrap_or(0);
                progression(json!({ "etape": "debut", "fait": 0, "prevus": prevus, "nom": m["nom"] }));
            }
            Some("template") => {
                let f = m["fichier"].as_str().unwrap_or("");
                if chemin_sur(racine, f).is_ok_and(|c| png(&c)) {
                    let mut t = json!({ "sorte": if m["sorte"] == "accessoire" { "accessoire" } else { "cabine" }, "nom": m["nom"], "fichier": f });
                    let m3 = m["modele3d"].as_str().unwrap_or("");
                    if chemin_sur(racine, m3).is_ok_and(|c| tch3d(&c)) { t["modele3d"] = json!(m3); }
                    // Unités du jeu de la pièce, pour le mod (`scs::creer_mod`) : gardées ici, jamais reprises de l'appli.
                    if let Some(p) = scs::piece(m, f) {
                        let cat = info["categorie"].as_str().filter(|c| scs::categorie_valide(c));
                        t["mod"] = json!(cat.is_some_and(|c| scs::dans_un_mod(c, &p)));
                        pieces.push(p);
                    }
                    templates.push(t);
                    progression(json!({ "etape": "template", "fait": templates.len(), "prevus": prevus }));
                }
            }
            Some("erreur") => erreurs.push(m["message"].as_str().unwrap_or("erreur").to_string()),
            _ => {}
        })?;
    if templates.is_empty() {
        let e = erreurs.first().cloned();
        return Err(match (code, e) {
            (_, Some(e)) => format!("Aucun template pour ce véhicule : {e}."),
            _ => "Aucun template pour ce véhicule : aucune pièce peinte trouvée.".into(),
        });
    }
    // Dossier du véhicule (« Camions/Volvo FH6 ») : le parent commun des templates de cabine.
    let dossier = templates.iter().filter_map(|t| t["fichier"].as_str())
        .find_map(|f| { let v: Vec<&str> = f.split('/').collect(); (v.len() >= 3).then(|| format!("{}/{}", v[0], v[1])) })
        .unwrap_or_default();
    info["dossier"] = json!(dossier);
    if let Some(cat) = info["categorie"].as_str().filter(|c| scs::categorie_valide(c)) { scs::ecrire_index(racine, cat, vehicule, pieces)?; }
    info["templates"] = Value::Array(templates);
    info["erreurs"] = json!(erreurs);
    Ok(info)
}

/// Template en image pour l'appli (`data:image/png;base64,…`).
pub fn apercu(racine: &Path, fichier: &str) -> Result<String, String> {
    if en_cours() { return Err("Templates en préparation : attends la fin.".into()); }
    let f = chemin_sur(racine, fichier)?;
    if !png(&f) || !f.is_file() { return Err("Fichier refusé.".into()); }
    if std::fs::metadata(&f).map_or(true, |m| m.len() > APERCU_MAX) { return Err("Template trop lourd pour l’aperçu.".into()); }
    let octets = std::fs::read(&f).map_err(|_| "Template illisible.".to_string())?;
    Ok(format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(octets)))
}

/// Modèle 3D d'un template pour la vue 3D de l'appli, en base64 (format « TCH3 » décrit dans `tch-livree/gabarits.js`).
pub fn modele3d(racine: &Path, fichier: &str) -> Result<String, String> {
    if en_cours() { return Err("Templates en préparation : attends la fin.".into()); }
    let f = chemin_sur(racine, fichier)?;
    if !tch3d(&f) || !f.is_file() { return Err("Fichier refusé.".into()); }
    if std::fs::metadata(&f).map_or(true, |m| m.len() > APERCU_MAX) { return Err("Modèle trop lourd pour la vue 3D.".into()); }
    let octets = std::fs::read(&f).map_err(|_| "Modèle 3D illisible.".to_string())?;
    if !octets.starts_with(b"TCH3") { return Err("Modèle 3D illisible.".into()); }
    Ok(base64::engine::general_purpose::STANDARD.encode(octets))
}

/// Nom libre dans `dossier` : `nom`, sinon `nom (2)`, `nom (3)`… (jamais d'écrasement). `fichier` : garder l'extension à la fin.
fn nom_libre(dossier: &Path, nom: &str, fichier: bool) -> Result<PathBuf, String> {
    let (base, ext) = match nom.rsplit_once('.') { Some((b, e)) if fichier && !b.is_empty() => (b, format!(".{e}")), _ => (nom, String::new()) };
    for i in 1..1000 {
        let p = if i == 1 { dossier.join(nom) } else { dossier.join(format!("{base} ({i}){ext}")) };
        if std::fs::symlink_metadata(&p).is_err() { return Ok(p); }   // un lien cassé compte comme pris
    }
    Err("Trop de fichiers du même nom dans ce dossier.".into())
}

/// Copie `de` vers `vers` sans jamais écraser un fichier existant (`create_new`).
fn copier_sans_ecraser(de: &Path, vers: &Path) -> Result<(), String> {
    let erreur = |_: std::io::Error| "Copie impossible (dossier protégé ou disque plein ?).".to_string();
    let mut source = std::fs::File::open(de).map_err(erreur)?;
    let mut cible = std::fs::OpenOptions::new().write(true).create_new(true).open(vers).map_err(erreur)?;
    std::io::copy(&mut source, &mut cible).map_err(erreur)?;
    Ok(())
}

/// Copie récursive des seuls PNG (aucun lien suivi) ; renvoie le nombre de fichiers copiés.
fn copier_pngs(de: &Path, vers: &Path) -> Result<usize, String> {
    std::fs::create_dir_all(vers).map_err(|_| "Impossible de créer le dossier d’export.".to_string())?;
    let mut n = 0;
    for e in std::fs::read_dir(de).map_err(|_| "Templates illisibles.".to_string())?.flatten() {
        let Ok(t) = e.file_type() else { continue };
        let p = e.path();
        if t.is_dir() { n += copier_pngs(&p, &vers.join(e.file_name()))?; }
        else if t.is_file() && png(&p) {
            copier_sans_ecraser(&p, &vers.join(e.file_name()))?;
            n += 1;
        }
    }
    Ok(n)
}

/// Dossier choisi par le joueur, vérifié : existe, hors de `racine` et des dossiers `interdits` (mods du jeu).
fn destination_sure(racine: &Path, destination: &Path, interdits: &[PathBuf]) -> Result<(), String> {
    let dest = destination.canonicalize().map_err(|_| "Dossier d’export introuvable.".to_string())?;
    if !dest.is_dir() { return Err("Dossier d’export introuvable.".into()); }
    let dedans = |d: &Path| d.canonicalize().is_ok_and(|d| dest.starts_with(d));
    if dedans(racine) || interdits.iter().any(|d| dedans(d)) {
        return Err("Choisis un autre dossier : l’Atelier livrée n’écrit jamais dans le dossier des mods du jeu.".into());
    }
    Ok(())
}

/// Exporte un template (`relatif` = un fichier) ou tout le véhicule (`relatif` = son dossier) dans `destination`,
/// sans rien écraser. Refusé dans un des dossiers `interdits` (dossiers de mods du jeu) ou dans `racine`.
/// Résultat : `{chemin, fichiers}` (chemin du fichier ou du dossier créé).
pub fn exporter(racine: &Path, relatif: &str, destination: &Path, interdits: &[PathBuf]) -> Result<Value, String> {
    if en_cours() { return Err("Templates en préparation : attends la fin.".into()); }
    let src = chemin_sur(racine, relatif)?;
    destination_sure(racine, destination, interdits)?;
    let nom = src.file_name().map(|n| n.to_string_lossy().into_owned()).ok_or("Fichier refusé.")?;
    if src.is_dir() {
        let cible = nom_libre(destination, &nom, false)?;
        let n = copier_pngs(&src, &cible)?;
        Ok(json!({ "chemin": cible.to_string_lossy(), "fichiers": n }))
    } else if png(&src) {
        let cible = nom_libre(destination, &nom, true)?;
        copier_sans_ecraser(&src, &cible)?;
        Ok(json!({ "chemin": cible.to_string_lossy(), "fichiers": 1 }))
    } else {
        Err("Fichier refusé.".into())
    }
}

mod scs;
pub use scs::creer_mod;

#[cfg(test)]
mod tests;
