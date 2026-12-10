//! Textes traduits du jeu (lot 4.2) : `locale.scs`, fichiers `locale/<langue>/*.sui`, paires
//! `key[]: "…"` / `val[]: "…"`. Lecture seule.

use std::collections::HashMap;
use std::path::Path;

use crate::hashfs::Archive;

/// Langue au format du jeu (`fr_fr`, `en_us`…) : refusée sinon, avant de former un chemin.
pub fn langue_valide(langue: &str) -> bool {
    let b = langue.as_bytes();
    b.len() == 5 && b[2] == b'_' && b.iter().enumerate().all(|(i, c)| i == 2 || c.is_ascii_lowercase())
}

fn chaine(brute: &str) -> Option<String> {
    let v = brute.trim();
    let v = v.strip_prefix('"')?;
    // la valeur s'arrête au guillemet fermant (un commentaire « #+ … » peut suivre)
    let mut sortie = String::new();
    let mut echappe = false;
    for c in v.chars() {
        match (echappe, c) {
            (true, c) => {
                sortie.push(c);
                echappe = false;
            }
            (false, '\\') => echappe = true,
            (false, '"') => return Some(sortie),
            (false, c) => sortie.push(c),
        }
    }
    None
}


/// Paires clé → texte d'un fichier `.sui` / `.sii` de traduction ; avec `garder`, seulement ces clés
/// (le fichier du jeu en compte des milliers). Échappements : `\X` donne `X` (donc `\n` donne `n`).
pub fn lire_traductions(texte: &str, garder: Option<&[&str]>) -> HashMap<String, String> {
    let mut paires = HashMap::new();
    let mut cle: Option<String> = None;
    for ligne in texte.lines() {
        let ligne = ligne.trim();
        if let Some(r) = ligne.strip_prefix("key[]:") {
            cle = chaine(r).filter(|k| garder.is_none_or(|g| g.contains(&k.as_str())));
        } else if let Some(r) = ligne.strip_prefix("val[]:") {
            if let Some(k) = cle.take() {
                if let Some(v) = chaine(r) {
                    paires.insert(k, v);
                }
            }
        }
    }
    paires
}

/// Langue de repli quand un texte manque dans la langue choisie (décision de Charles, 11 décembre 2026 :
/// « Oui, en anglais »), avant les noms de secours.
pub const LANGUE_DE_REPLI: &str = "en_us";

/// Textes `garder` de `localization.sui` dans `langue`, avec repli anglais (voir [`traductions`]).
pub fn traductions_du_jeu(dossier_jeu: &Path, langue: &str, garder: &[&str], erreurs: &mut Vec<String>) -> HashMap<String, String> {
    traductions(dossier_jeu, langue, &["localization.sui"], garder, erreurs)
}

fn lire_langue(
    archive: &mut Archive,
    langue: &str,
    fichiers: &[&str],
    garder: &[&str],
    textes: &mut HashMap<String, String>,
    erreurs: &mut Vec<String>,
) {
    for f in fichiers {
        match archive.lire(&format!("locale/{langue}/{f}")) {
            Ok(Some(o)) => {
                for (k, v) in lire_traductions(&String::from_utf8_lossy(&o), Some(garder)) {
                    textes.entry(k).or_insert(v);
                }
            }
            Ok(None) => {}
            Err(e) => erreurs.push(e),
        }
    }
}

/// Textes `garder` des `fichiers` de `locale/<langue>/` (par exemple `accessories.sui`) ; le premier
/// fichier qui donne une clé l'emporte. Un texte absent ou illisible dans `langue` est cherché dans
/// les textes anglais du jeu ([`LANGUE_DE_REPLI`]) ; s'il manque encore, l'appelant prend son nom
/// de secours. Les erreurs de lecture sont ajoutées à `erreurs` (jamais bloquantes).
pub fn traductions(
    dossier_jeu: &Path,
    langue: &str,
    fichiers: &[&str],
    garder: &[&str],
    erreurs: &mut Vec<String>,
) -> HashMap<String, String> {
    let mut textes = HashMap::new();
    if !langue_valide(langue) {
        erreurs.push("langue refusée".into());
        return textes;
    }
    let mut archive = match Archive::ouvrir(&dossier_jeu.join("locale.scs")) {
        Ok(a) => a,
        Err(e) => {
            erreurs.push(e);
            return textes;
        }
    };
    lire_langue(&mut archive, langue, fichiers, garder, &mut textes, erreurs);
    let manquants: Vec<&str> = garder.iter().copied().filter(|k| !textes.contains_key(*k)).collect();
    if langue != LANGUE_DE_REPLI && !manquants.is_empty() {
        lire_langue(&mut archive, LANGUE_DE_REPLI, fichiers, &manquants, &mut textes, erreurs);
    }
    textes
}
