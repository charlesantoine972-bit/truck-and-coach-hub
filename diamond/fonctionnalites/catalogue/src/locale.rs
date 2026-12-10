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

/// Textes `garder` de `localization.sui` dans `langue` (vide si cette langue manque dans l'archive).
pub fn traductions_du_jeu(dossier_jeu: &Path, langue: &str, garder: &[&str]) -> Result<HashMap<String, String>, String> {
    traductions(dossier_jeu, langue, &["localization.sui"], garder)
}

/// Textes `garder` des `fichiers` de `locale/<langue>/` (par exemple `accessories.sui`), dans l'ordre :
/// le premier fichier qui donne une clé l'emporte. Fichier absent : ignoré.
pub fn traductions(
    dossier_jeu: &Path,
    langue: &str,
    fichiers: &[&str],
    garder: &[&str],
) -> Result<HashMap<String, String>, String> {
    if !langue_valide(langue) {
        return Err("langue refusée".into());
    }
    let mut archive = Archive::ouvrir(&dossier_jeu.join("locale.scs"))?;
    let mut textes = HashMap::new();
    for f in fichiers {
        if let Some(o) = archive.lire(&format!("locale/{langue}/{f}"))? {
            for (k, v) in lire_traductions(&String::from_utf8_lossy(&o), Some(garder)) {
                textes.entry(k).or_insert(v);
            }
        }
    }
    Ok(textes)
}
