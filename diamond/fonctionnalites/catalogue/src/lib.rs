//! Catalogue du jeu (Bloc 4 de la 1.2) : ce que le jeu installé contient, lu dans ses archives.
//!
//! Lot 4.1 : lecteur des archives `.scs` ([`hashfs::Archive`]) et liste des DLC installés
//! ([`lister_dlc`]). Lot 4.2 : genres apportés par chaque DLC ([`contenus`]), nommés dans la langue
//! du jeu ([`locale`]) ; ETS2 et ATS. Lecture seule : rien n'est écrit dans le dossier du jeu,
//! rien n'est copié. La clé `secret_key` des manifestes n'est jamais gardée.
//!
//! Interface pour les autres parties de Diamond (dont l'Atelier livrée) : [`lister_dlc`] et
//! [`CatalogueDlc::vers_json`] ; [`hashfs::Archive`] pour lire un fichier précis du jeu. Lot 4.3 :
//! [`accessoires`] ; lot 4.4 : [`livrees`] (modes, couleurs, ce qu'un mod peut remplacer).
//! Lot 4.5 : [`vehicules::vehicules_nommes`] (modèles nommés) et [`cache::Cache`] (résultats gardés).

pub mod accessoires;
pub mod cache;
pub mod cityhash;
pub mod contenus;
pub mod gdeflate;
pub mod hashfs;
pub mod images;
pub mod livrees;
pub mod locale;
pub mod sii;
pub mod vehicules;

use std::collections::BTreeMap;
use std::path::Path;

use serde_json::{json, Value};

use contenus::Contenu;
use hashfs::Archive;

/// Un DLC installé, tel que son manifeste le décrit.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Dlc {
    /// Nom du fichier sans extension (`dlc_fr`).
    pub fichier: String,
    /// Identifiant du jeu (`eut2_fr`).
    pub id: String,
    /// Nom officiel, tel que le manifeste le donne : le jeu ne le traduit pas (« DLC - Going East! »).
    pub nom: String,
    /// `eut2` (ETS2) ou `ats`.
    pub jeu: String,
    pub steam_app_id: Option<u64>,
    pub fonctions: Vec<String>,
    /// `archive` (manifeste rangé dans le `.scs`) ou `dossier` (posé à côté, dans le dossier du jeu).
    pub source: &'static str,
    /// Genres apportés, dans l'ordre de [`contenus::TOUS`] (vide si l'archive est illisible et sans
    /// `features[]`). Pas de « genre principal » : un pack de peintures peut aussi apporter des accessoires.
    pub contenus: Vec<Contenu>,
}

/// Résultat de la lecture : les DLC compris, et les fichiers qui n'ont pas pu l'être.
#[derive(Debug, Default)]
pub struct CatalogueDlc {
    pub dlc: Vec<Dlc>,
    pub illisibles: Vec<(String, String)>,
    /// Nom de chaque genre dans la langue demandée, sinon en anglais (textes du jeu), sinon noms de secours.
    pub libelles: Vec<(Contenu, String)>,
    /// `false` si un nom de secours a servi (textes du jeu illisibles, même en anglais).
    pub libelles_du_jeu: bool,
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
                "contenus": d.contenus.iter().map(|c| c.cle()).collect::<Vec<_>>(),
            })).collect::<Vec<_>>(),
            "illisibles": self.illisibles.iter()
                .map(|(f, e)| json!({ "fichier": f, "erreur": e })).collect::<Vec<_>>(),
            "libelles": self.libelles.iter()
                .map(|(c, n)| (c.cle().to_string(), Value::from(n.as_str())))
                .collect::<serde_json::Map<_, _>>(),
            "libellesDuJeu": self.libelles_du_jeu,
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
        contenus: Vec::new(),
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

/// Erreur notée quand un dossier de l'archive n'a pas pu être lu (un genre peut manquer).
pub const GENRES_PARTIELS: &str = "genres lus en partie (dossier de l'archive illisible)";

fn manifeste_de_l_archive(archive: &mut Archive, nom: &str) -> Result<Option<String>, String> {
    for candidat in [format!("{nom}.manifest.sii"), "manifest.sii".to_string()] {
        if let Some(octets) = archive.lire(&candidat)? {
            return Ok(Some(String::from_utf8_lossy(&octets).into_owned()));
        }
    }
    Ok(None)
}

/// DLC installés dans `dossier_jeu` (dossier qui contient `base.scs`, ETS2 ou ATS), triés par fichier.
/// Archives `dlc_*.scs` et manifestes `dlc_*.manifest.sii` posés à côté (le manifeste de
/// l'archive passe en premier). Genres nommés dans `langue` (`fr_fr`…). Lecture seule.
pub fn lister_dlc(dossier_jeu: &Path, langue: &str) -> Result<CatalogueDlc, String> {
    if !locale::langue_valide(langue) {
        return Err(format!("langue refusée : {langue}"));
    }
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
        let lu = Archive::ouvrir(&chemin).and_then(|mut a| manifeste_de_l_archive(&mut a, &base).map(|m| (a, m)));
        match lu {
            Ok((mut archive, Some(texte))) => match lire_manifeste(&texte, &base, "archive") {
                Some(mut d) => {
                    let (genres, partiel) = contenus::reconnaitre(Some(&mut archive), &d.fonctions);
                    d.contenus = genres;
                    if partiel {
                        resultat.illisibles.push((format!("{base}.scs"), GENRES_PARTIELS.into()));
                    }
                    trouves.insert(base, d);
                }
                None => resultat.illisibles.push((format!("{base}.scs"), "manifeste incomplet".into())),
            },
            Ok((_, None)) => {} // archive d'un DLC sans manifeste propre (partie d'un autre DLC)
            Err(e) => resultat.illisibles.push((format!("{base}.scs"), e)),
        }
    }
    for (base, chemin) in poses {
        if trouves.contains_key(&base) {
            continue;
        }
        match std::fs::read(&chemin) {
            Ok(o) => match lire_manifeste(&String::from_utf8_lossy(&o), &base, "dossier") {
                Some(mut d) => {
                    // le manifeste posé à côté remplace celui, illisible, de l'archive
                    let nom_archive = format!("{base}.scs");
                    resultat.illisibles.retain(|(f, _)| *f != nom_archive);
                    let mut archive = Archive::ouvrir(&dossier_jeu.join(&nom_archive)).ok();
                    // archive illisible : genres tirés des seules `features[]` (déjà signalé plus haut sinon)
                    d.contenus = contenus::reconnaitre(archive.as_mut(), &d.fonctions).0;
                    trouves.insert(base, d);
                }
                None => resultat.illisibles.push((format!("{base}.manifest.sii"), "manifeste incomplet".into())),
            },
            Err(e) => resultat.illisibles.push((format!("{base}.manifest.sii"), e.to_string())),
        }
    }
    resultat.dlc = trouves.into_values().collect();
    let cles: Vec<&str> = contenus::TOUS.iter().map(|c| c.cle_du_jeu()).collect();
    let mut erreurs = Vec::new();
    let textes = locale::traductions_du_jeu(dossier_jeu, langue, &cles, &mut erreurs);
    resultat.illisibles.extend(erreurs.into_iter().map(|e| ("locale.scs".to_string(), e)));
    resultat.libelles_du_jeu = contenus::TOUS.iter().all(|c| textes.contains_key(c.cle_du_jeu()));
    resultat.libelles = contenus::TOUS
        .iter()
        .map(|c| (*c, textes.get(c.cle_du_jeu()).cloned().unwrap_or_else(|| c.nom_par_defaut().to_string())))
        .collect();
    Ok(resultat)
}

#[cfg(test)]
mod tests;
#[cfg(test)]
mod tests_images;
