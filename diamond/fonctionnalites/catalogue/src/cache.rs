//! Cache du catalogue (lot 4.5) : un résultat lu une fois dans les archives est gardé en mémoire et dans un
//! fichier JSON du dossier de données de l'appli, lié à l'empreinte du jeu installé (nom, taille et date des
//! archives, des manifestes posés et des fichiers du dossier `def/` posé). Une mise à jour du jeu ou un DLC
//! ajouté change l'empreinte : le résultat est relu. Rien n'est écrit dans le dossier du jeu.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

use serde_json::{json, Value};

use crate::cityhash::city_hash64;

/// Résultats gardés en mémoire au plus (une liste de livrées pèse jusqu'à 1 Mo).
const EN_MEMOIRE_MAX: usize = 32;
/// Forme des résultats gardés sur le disque : à augmenter quand un `vers_json` change (champ ajouté ou renommé),
/// pour qu'une nouvelle version de l'appli ne relise pas d'anciens fichiers.
pub const FORMAT: u32 = 1;
/// Fichiers du dossier `def/` posé comptés dans l'empreinte au plus (au-delà, l'empreinte le note).
const POSES_MAX: usize = 20_000;

fn ligne(sortie: &mut String, chemin: &Path, relatif: &str) {
    let m = std::fs::metadata(chemin).ok();
    let taille = m.as_ref().map(|m| m.len()).unwrap_or(0);
    let date = m.and_then(|m| m.modified().ok()).and_then(|d| d.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_secs()).unwrap_or(0);
    sortie.push_str(&format!("{relatif}|{taille}|{date}\n"));
}

/// Empreinte du jeu installé dans `dossier_jeu` (16 chiffres hexadécimaux).
pub fn empreinte_du_jeu(dossier_jeu: &Path) -> Result<String, String> {
    let mut noms: Vec<(String, PathBuf)> = std::fs::read_dir(dossier_jeu)
        .map_err(|e| format!("dossier du jeu illisible : {e}"))?
        .flatten()
        .filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false))
        .map(|e| (e.file_name().to_string_lossy().to_lowercase(), e.path()))
        .filter(|(n, _)| n.ends_with(".scs") || n.ends_with(".manifest.sii"))
        .collect();
    noms.sort();
    let mut texte = String::new();
    for (n, p) in &noms {
        ligne(&mut texte, p, n);
    }
    // dossier def/ posé (cas Holland Style), parcouru sans suivre les liens
    let mut a_voir = vec![dossier_jeu.join("def")];
    let mut poses = Vec::new();
    while let Some(d) = a_voir.pop() {
        for e in std::fs::read_dir(&d).into_iter().flatten().flatten() {
            let Ok(t) = e.file_type() else { continue };
            if t.is_dir() {
                a_voir.push(e.path());
            } else if t.is_file() {
                poses.push(e.path());
            }
        }
        if poses.len() > POSES_MAX {
            texte.push_str("dossier def posé trop grand\n");
            break;
        }
    }
    poses.sort();
    for p in poses.iter().take(POSES_MAX) {
        let relatif = p.strip_prefix(dossier_jeu).unwrap_or(p).to_string_lossy().to_lowercase();
        ligne(&mut texte, p, &relatif);
    }
    Ok(format!("{:016x}", city_hash64(texte.as_bytes())))
}

/// Clé sûre comme nom de fichier : `[a-z0-9_.-]`, le reste remplacé par `~`.
fn nom_de_fichier(cle: &str) -> String {
    cle.chars()
        .map(|c| if c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '_' | '.' | '-') { c } else { '~' })
        .collect()
}

/// Résultat sans fichier illisible : seul celui-là est écrit sur le disque (une erreur passagère est relue au
/// prochain lancement ; pendant la session, le résultat incomplet reste en mémoire).
fn complet(v: &Value) -> bool {
    v.get("illisibles").and_then(Value::as_array).is_none_or(|a| a.is_empty())
}

pub struct Cache {
    dossier: PathBuf,
    /// Pris un instant, pour lire ou ranger un résultat.
    memoire: Mutex<HashMap<String, (String, Value)>>,
    /// Pris pendant la lecture du fichier et le calcul : un seul calcul à la fois.
    calcul: Mutex<()>,
}

impl Cache {
    /// `dossier` : dossier de données de l'appli réservé au catalogue (créé au premier écrit).
    pub fn new(dossier: PathBuf) -> Self {
        Cache { dossier, memoire: Mutex::new(HashMap::new()), calcul: Mutex::new(()) }
    }

    fn en_memoire(&self, cle: &str, empreinte: &str) -> Option<Value> {
        let memoire = self.memoire.lock().unwrap_or_else(|e| e.into_inner());
        memoire.get(cle).filter(|(e, _)| e == empreinte).map(|(_, v)| v.clone())
    }

    /// Résultat de `cle` pour le jeu d'empreinte `empreinte` : mémoire, puis fichier, puis `calcul`.
    /// Un seul calcul à la fois ; un résultat déjà en mémoire est rendu sans attendre.
    pub fn obtenir(&self, cle: &str, empreinte: &str, calcul: impl FnOnce() -> Result<Value, String>) -> Result<Value, String> {
        if let Some(v) = self.en_memoire(cle, empreinte) {
            return Ok(v);
        }
        let _un_seul = self.calcul.lock().unwrap_or_else(|e| e.into_inner());
        // un appel qui attendait a peut-être déjà produit le résultat
        if let Some(v) = self.en_memoire(cle, empreinte) {
            return Ok(v);
        }
        let fichier = self.dossier.join(format!("{}.json", nom_de_fichier(cle)));
        let lu = std::fs::read(&fichier)
            .ok()
            .and_then(|o| serde_json::from_slice::<Value>(&o).ok())
            .filter(|j| j["empreinte"] == empreinte && j["format"] == FORMAT)
            .map(|mut j| j["donnees"].take());
        let valeur = match lu {
            Some(v) => v,
            None => {
                let v = calcul()?;
                if complet(&v) {
                    // écrit à côté puis renommé : jamais de fichier à moitié écrit
                    let provisoire = fichier.with_extension("json.tmp");
                    let texte = json!({ "format": FORMAT, "empreinte": empreinte, "donnees": v }).to_string();
                    let _ = std::fs::create_dir_all(&self.dossier)
                        .and_then(|_| std::fs::write(&provisoire, texte))
                        .and_then(|_| std::fs::rename(&provisoire, &fichier));
                }
                v
            }
        };
        let mut memoire = self.memoire.lock().unwrap_or_else(|e| e.into_inner());
        if memoire.len() >= EN_MEMOIRE_MAX {
            memoire.clear();
        }
        memoire.insert(cle.to_string(), (empreinte.to_string(), valeur.clone()));
        Ok(valeur)
    }
}
