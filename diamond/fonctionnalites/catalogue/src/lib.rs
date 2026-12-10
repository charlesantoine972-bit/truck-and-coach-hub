//! Catalogue du jeu (Bloc 4 de la 1.2) : ce que le jeu installé contient, lu dans ses archives.
//!
//! Lot 4.1 : lecteur des archives `.scs` ([`hashfs::Archive`]) et liste des DLC installés
//! ([`lister_dlc`]). Lecture seule : rien n'est écrit dans le dossier du jeu, rien n'est copié.
//! La clé `secret_key` des manifestes n'est jamais gardée.
//!
//! Interface pour les autres parties de Diamond (dont l'Atelier livrée) : [`lister_dlc`] et
//! [`CatalogueDlc::vers_json`] ; [`hashfs::Archive`] pour lire un fichier précis du jeu.

pub mod cityhash;
pub mod hashfs;

use std::collections::BTreeMap;
use std::path::Path;

use serde_json::{json, Value};

use hashfs::Archive;

/// Un DLC installé, tel que son manifeste le décrit.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Dlc {
    /// Nom du fichier sans extension (`dlc_fr`).
    pub fichier: String,
    /// Identifiant du jeu (`eut2_fr`).
    pub id: String,
    /// Nom affiché par le manifeste (souvent en anglais ; nom français au lot 4.2).
    pub nom: String,
    /// `eut2` (ETS2) ou `ats`.
    pub jeu: String,
    pub steam_app_id: Option<u64>,
    pub fonctions: Vec<String>,
    /// `archive` (manifeste rangé dans le `.scs`) ou `dossier` (posé à côté, dans le dossier du jeu).
    pub source: &'static str,
}

/// Résultat de la lecture : les DLC compris, et les fichiers qui n'ont pas pu l'être.
#[derive(Debug, Default)]
pub struct CatalogueDlc {
    pub dlc: Vec<Dlc>,
    pub illisibles: Vec<(String, String)>,
}

impl CatalogueDlc {
    pub fn vers_json(&self) -> Value {
        json!({
            "dlc": self.dlc.iter().map(|d| json!({
                "fichier": d.fichier,
                "id": d.id,
                "nom": d.nom,
                "jeu": d.jeu,
                "steamAppId": d.steam_app_id,
                "fonctions": d.fonctions,
                "source": d.source,
            })).collect::<Vec<_>>(),
            "illisibles": self.illisibles.iter()
                .map(|(f, e)| json!({ "fichier": f, "erreur": e })).collect::<Vec<_>>(),
        })
    }
}

fn valeur(brute: &str) -> String {
    let v = brute.trim();
    let v = v.strip_prefix('"').and_then(|v| v.strip_suffix('"')).unwrap_or(v);
    v.to_string()
}

/// Lit un manifeste `dlc_package` (texte SII). `secret_key` est ignorée, jamais gardée.
pub fn lire_manifeste(texte: &str, fichier: &str, source: &'static str) -> Option<Dlc> {
    if !texte.contains("dlc_package") {
        return None;
    }
    let mut dlc = Dlc {
        fichier: fichier.to_string(),
        id: String::new(),
        nom: String::new(),
        jeu: String::new(),
        steam_app_id: None,
        fonctions: Vec::new(),
        source,
    };
    for ligne in texte.lines() {
        let ligne = ligne.split("//").next().unwrap_or("").trim();
        let Some((cle, brute)) = ligne.split_once(':') else { continue };
        match cle.trim() {
            "id" => dlc.id = valeur(brute),
            "display_name" => dlc.nom = valeur(brute),
            "game_id" => dlc.jeu = valeur(brute),
            "steam_app_id" => dlc.steam_app_id = valeur(brute).parse().ok(),
            c if c.starts_with("features[") => {
                let f = valeur(brute);
                if !f.is_empty() {
                    dlc.fonctions.push(f);
                }
            }
            _ => {} // dont secret_key : jamais lue au-delà de son nom
        }
    }
    (!dlc.id.is_empty()).then_some(dlc)
}

fn manifeste_de_l_archive(chemin: &Path, nom: &str) -> Result<Option<String>, String> {
    let mut archive = Archive::ouvrir(chemin)?;
    for candidat in [format!("{nom}.manifest.sii"), "manifest.sii".to_string()] {
        if let Some(octets) = archive.lire(&candidat)? {
            return Ok(Some(String::from_utf8_lossy(&octets).into_owned()));
        }
    }
    Ok(None)
}

/// DLC installés dans `dossier_jeu` (dossier qui contient `base.scs`), triés par fichier.
/// Archives `dlc_*.scs` et manifestes `dlc_*.manifest.sii` posés à côté (le manifeste de
/// l'archive passe en premier). Lecture seule.
pub fn lister_dlc(dossier_jeu: &Path) -> Result<CatalogueDlc, String> {
    let lecture = std::fs::read_dir(dossier_jeu).map_err(|e| format!("dossier du jeu illisible : {e}"))?;
    let mut archives = Vec::new();
    let mut poses = Vec::new();
    for entree in lecture.flatten() {
        let nom = entree.file_name().to_string_lossy().to_lowercase();
        if !nom.starts_with("dlc_") || !entree.file_type().map(|t| t.is_file()).unwrap_or(false) {
            continue;
        }
        if let Some(base) = nom.strip_suffix(".manifest.sii") {
            poses.push((base.to_string(), entree.path()));
        } else if let Some(base) = nom.strip_suffix(".scs") {
            archives.push((base.to_string(), entree.path()));
        }
    }
    let mut trouves: BTreeMap<String, Dlc> = BTreeMap::new();
    let mut resultat = CatalogueDlc::default();
    for (base, chemin) in archives {
        match manifeste_de_l_archive(&chemin, &base) {
            Ok(Some(texte)) => match lire_manifeste(&texte, &base, "archive") {
                Some(d) => {
                    trouves.insert(base, d);
                }
                None => resultat.illisibles.push((format!("{base}.scs"), "manifeste incomplet".into())),
            },
            Ok(None) => {} // archive d'un DLC sans manifeste propre (partie d'un autre DLC)
            Err(e) => resultat.illisibles.push((format!("{base}.scs"), e)),
        }
    }
    for (base, chemin) in poses {
        if trouves.contains_key(&base) {
            continue;
        }
        match std::fs::read(&chemin) {
            Ok(o) => match lire_manifeste(&String::from_utf8_lossy(&o), &base, "dossier") {
                Some(d) => {
                    // le manifeste posé à côté remplace celui, illisible, de l'archive
                    let archive = format!("{base}.scs");
                    resultat.illisibles.retain(|(f, _)| *f != archive);
                    trouves.insert(base, d);
                }
                None => resultat.illisibles.push((format!("{base}.manifest.sii"), "manifeste incomplet".into())),
            },
            Err(e) => resultat.illisibles.push((format!("{base}.manifest.sii"), e.to_string())),
        }
    }
    resultat.dlc = trouves.into_values().collect();
    Ok(resultat)
}

#[cfg(test)]
mod tests;
