//! Accessoires par véhicule (lot 4.3) : `def/vehicle/<truck|trailer_owned>/<véhicule>/accessory/
//! <emplacement>/*.sii`, lus dans `def.scs`, les `dlc_*.scs` et le dossier `def/` posé dans le dossier
//! du jeu. Lecture seule. Interface pour le panneau des accessoires de l'Atelier :
//! [`vehicules`] puis [`accessoires`].
//!
//! Priorité, comme le jeu : un fichier (même `emplacement/fichier.sii`) remplace celui d'une source
//! plus ancienne ; ordre `def.scs`, puis les DLC par nom de fichier (approximation de l'ordre du jeu),
//! puis le dossier posé. Chaque appel rouvre les archives : un cache est prévu au lot 4.5.

use std::collections::{BTreeMap, BTreeSet};
use std::io::Read;
use std::path::{Path, PathBuf};

use serde_json::{json, Value};

use crate::hashfs::Archive;
use crate::{locale, sii};

/// Plus gros fichier de définition lu (accessoires, livrées ; les vrais font moins de 10 Ko).
pub(crate) const FICHIER_MAX: u32 = 1024 * 1024;

#[derive(Clone, Debug, PartialEq)]
pub struct Accessoire {
    /// Nom du bloc dans le jeu (`shape1.volvo.fh16_2012.b_grill`).
    pub id: String,
    /// Emplacement (`b_grill`, `beacon`…) : nom du dossier, non traduit.
    pub emplacement: String,
    /// Type du bloc (`accessory_addon_data`, `accessory_addon_painted_data`…).
    pub genre: String,
    /// Nom dans la langue du jeu, sinon en anglais (textes du jeu) ; à défaut, la clé du jeu sans ses `@@`
    /// (`nom_traduit` faux) ;
    /// vide pour une pièce technique.
    pub nom: String,
    pub nom_traduit: bool,
    /// Proposé dans le garage du jeu : a un nom. Sinon variante technique (câbles, pièce vide…).
    pub propose: bool,
    pub prix: Option<u64>,
    /// Niveau du joueur requis (`unlock`).
    pub niveau: Option<u64>,
    /// `factory`, `aftermarket`, `licensed`… (`part_type`).
    pub origine: Option<String>,
    /// Déduit : bloc `accessory_addon_int_data`, ou modèle intérieur sans modèle extérieur.
    pub interieur: bool,
    /// Couleur réglable dans le jeu (`accessory_addon_painted_data`).
    pub peint: bool,
    /// Couleur par défaut d'une pièce peinte : trois nombres de 0 à 1, tels que le jeu les écrit
    /// (valeurs linéaires, pas sRGB).
    pub couleur_par_defaut: Option<[f64; 3]>,
    /// Icône du jeu (`truck/scania_2016/accessory/b_grill/b_grill_01_h`), non extraite.
    pub icone: Option<String>,
    pub compatible_avec: Vec<String>,
    pub incompatible_avec: Vec<String>,
    /// `def.scs`, `dlc_….scs` ou `dossier` (fichier posé dans le dossier du jeu).
    pub source: String,
}

impl Accessoire {
    pub fn vers_json(&self) -> Value {
        json!({
            "id": self.id,
            "emplacement": self.emplacement,
            "genre": self.genre,
            "nom": self.nom,
            "nomTraduit": self.nom_traduit,
            "propose": self.propose,
            "prix": self.prix,
            "niveau": self.niveau,
            "origine": self.origine,
            "interieur": self.interieur,
            "peint": self.peint,
            "couleurParDefaut": self.couleur_par_defaut,
            "icone": self.icone,
            "compatibleAvec": self.compatible_avec,
            "incompatibleAvec": self.incompatible_avec,
            "source": self.source,
        })
    }
}

/// Résultat pour un véhicule : accessoires triés par emplacement puis identifiant, et fichiers illisibles.
#[derive(Debug, Default)]
pub struct AccessoiresVehicule {
    pub vehicule: String,
    pub accessoires: Vec<Accessoire>,
    pub illisibles: Vec<(String, String)>,
    /// Nom de chaque emplacement dans la langue du jeu (« b_grill » → « Protège-calandre ») ; absent si le jeu
    /// n'en donne pas (lot 4.5).
    pub noms_emplacements: BTreeMap<String, String>,
}

impl AccessoiresVehicule {
    pub fn vers_json(&self) -> Value {
        json!({
            "vehicule": self.vehicule,
            "accessoires": self.accessoires.iter().map(Accessoire::vers_json).collect::<Vec<_>>(),
            "illisibles": self.illisibles.iter()
                .map(|(f, e)| json!({ "fichier": f, "erreur": e })).collect::<Vec<_>>(),
            "nomsEmplacements": self.noms_emplacements,
        })
    }
}

/// `truck/<id>` ou `trailer_owned/<id>`, id en `[a-z0-9_.]` qui ne commence pas par `.` :
/// vérifié avant de former un chemin.
pub fn vehicule_valide(vehicule: &str) -> bool {
    let Some((groupe, id)) = vehicule.split_once('/') else { return false };
    matches!(groupe, "truck" | "trailer_owned")
        && !id.is_empty()
        && id.len() <= 64
        && !id.starts_with('.')
        && !id.contains("..")
        && id.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'_' || c == b'.')
}

pub(crate) fn archives_du_jeu(dossier_jeu: &Path) -> Result<Vec<(String, PathBuf)>, String> {
    let mut noms: Vec<(String, PathBuf)> = std::fs::read_dir(dossier_jeu)
        .map_err(|e| format!("dossier du jeu illisible : {e}"))?
        .flatten()
        .filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false))
        .map(|e| (e.file_name().to_string_lossy().to_lowercase(), e.path()))
        .filter(|(n, _)| n == "def.scs" || (n.starts_with("dlc_") && n.ends_with(".scs")))
        .collect();
    noms.sort_by(|a, b| (a.0 != "def.scs", &a.0).cmp(&(b.0 != "def.scs", &b.0)));
    Ok(noms)
}

fn sous_dossiers(noms: Vec<String>) -> impl Iterator<Item = String> {
    noms.into_iter().filter_map(|n| n.strip_prefix('/').map(str::to_string))
}

/// Véhicules qui ont des accessoires (`truck/<id>`, `trailer_owned/<id>`), dans le jeu et ses DLC.
/// Une archive illisible est sautée ici ; [`accessoires`] la signale.
pub fn vehicules(dossier_jeu: &Path) -> Result<Vec<String>, String> {
    let mut vus = BTreeSet::new();
    for (_, chemin) in archives_du_jeu(dossier_jeu)? {
        let Ok(mut a) = Archive::ouvrir(&chemin) else { continue };
        for groupe in ["truck", "trailer_owned"] {
            for v in sous_dossiers(a.lister(&format!("def/vehicle/{groupe}")).ok().flatten().unwrap_or_default()) {
                if a.lister(&format!("def/vehicle/{groupe}/{v}/accessory")).ok().flatten().is_some() {
                    vus.insert(format!("{groupe}/{v}"));
                }
            }
        }
    }
    for groupe in ["truck", "trailer_owned"] {
        let dossier = dossier_jeu.join("def").join("vehicle").join(groupe);
        for e in std::fs::read_dir(&dossier).into_iter().flatten().flatten() {
            let v = e.file_name().to_string_lossy().to_lowercase();
            if e.file_type().map(|t| t.is_dir()).unwrap_or(false) && e.path().join("accessory").is_dir() {
                vus.insert(format!("{groupe}/{v}"));
            }
        }
    }
    Ok(vus.into_iter().filter(|v| vehicule_valide(v)).collect())
}

pub(crate) fn couleur(v: &str) -> Option<[f64; 3]> {
    let v = v.trim().strip_prefix('(')?.strip_suffix(')')?;
    let n: Vec<f64> = v.split(',').map(|x| x.trim().parse::<f64>()).collect::<Result<_, _>>().ok()?;
    match n[..] {
        [r, g, b] if [r, g, b].iter().all(|x| x.is_finite()) => Some([r, g, b]),
        _ => None,
    }
}

fn vers_accessoire(b: &sii::Bloc, emplacement: &str, source: &str) -> Accessoire {
    let nombre = |c: &str| b.valeur(c).and_then(|v| v.parse::<u64>().ok());
    let nom = b.valeur("name").unwrap_or("").to_string();
    Accessoire {
        id: b.nom.clone(),
        emplacement: emplacement.to_string(),
        genre: b.genre.clone(),
        propose: !nom.is_empty(),
        nom_traduit: false,
        nom,
        prix: nombre("price"),
        niveau: nombre("unlock"),
        origine: b.valeur("part_type").map(str::to_string),
        interieur: b.genre == "accessory_addon_int_data"
            || (b.valeur("interior_model").is_some() && b.valeur("exterior_model").is_none()),
        peint: b.genre == "accessory_addon_painted_data",
        couleur_par_defaut: b.valeur("default_color").and_then(couleur),
        icone: b.valeur("icon").map(str::to_string),
        compatible_avec: b.liste("suitable_for").to_vec(),
        incompatible_avec: b.liste("conflict_with").to_vec(),
        source: source.to_string(),
    }
}

/// Clé de traduction d'un nom `@@clé@@`.
pub(crate) fn cle_du_nom(nom: &str) -> Option<&str> {
    nom.strip_prefix("@@").and_then(|n| n.strip_suffix("@@"))
}

/// Fichier posé lu avec une limite (il peut grossir entre la vérification et la lecture).
pub(crate) fn lire_borne(chemin: &Path) -> Result<Vec<u8>, String> {
    let mut o = Vec::new();
    std::fs::File::open(chemin)
        .and_then(|f| f.take(FICHIER_MAX as u64 + 1).read_to_end(&mut o))
        .map_err(|e| e.to_string())?;
    if o.len() > FICHIER_MAX as usize {
        return Err("fichier trop gros".into());
    }
    Ok(o)
}

/// Accessoires de `vehicule` (`truck/scania.s_2016`…), noms dans `langue` (`fr_fr`…). Lecture seule.
pub fn accessoires(dossier_jeu: &Path, vehicule: &str, langue: &str) -> Result<AccessoiresVehicule, String> {
    if !vehicule_valide(vehicule) {
        return Err("véhicule refusé".into());
    }
    if !locale::langue_valide(langue) {
        return Err("langue refusée".into());
    }
    let mut resultat = AccessoiresVehicule { vehicule: vehicule.to_string(), ..Default::default() };
    // `emplacement/fichier.sii` → (texte, source) : la dernière source l'emporte, fichier par fichier
    let mut fichiers: BTreeMap<(String, String), (String, String)> = BTreeMap::new();
    let racine = format!("def/vehicle/{vehicule}/accessory");
    for (nom_archive, chemin) in archives_du_jeu(dossier_jeu)? {
        let mut a = match Archive::ouvrir(&chemin) {
            Ok(a) => a,
            Err(e) => {
                resultat.illisibles.push((nom_archive, e));
                continue;
            }
        };
        let emplacements = match a.lister(&racine) {
            Ok(Some(e)) => e,
            Ok(None) => continue,
            Err(e) => {
                resultat.illisibles.push((format!("{nom_archive}:{racine}"), e));
                continue;
            }
        };
        for emplacement in sous_dossiers(emplacements) {
            let dossier = format!("{racine}/{emplacement}");
            let noms = match a.lister(&dossier) {
                Ok(f) => f.unwrap_or_default(),
                Err(e) => {
                    resultat.illisibles.push((format!("{nom_archive}:{dossier}"), e));
                    continue;
                }
            };
            for f in noms.into_iter().filter(|f| !f.starts_with('/') && f.ends_with(".sii")) {
                let chemin_f = format!("{dossier}/{f}");
                if a.taille(&chemin_f).is_some_and(|t| t > FICHIER_MAX) {
                    resultat.illisibles.push((format!("{nom_archive}:{chemin_f}"), "fichier trop gros".into()));
                    continue;
                }
                match a.lire(&chemin_f) {
                    Ok(Some(o)) => {
                        let texte = String::from_utf8_lossy(&o).into_owned();
                        fichiers.insert((emplacement.clone(), f), (texte, nom_archive.clone()));
                    }
                    Ok(None) => {}
                    Err(e) => resultat.illisibles.push((format!("{nom_archive}:{chemin_f}"), e)),
                }
            }
        }
    }
    // dossier def/ posé à côté des archives (cas Holland Style) : lu en dernier
    let pose = dossier_jeu.join("def").join("vehicle").join(vehicule.replace('/', std::path::MAIN_SEPARATOR_STR)).join("accessory");
    for e in std::fs::read_dir(&pose).into_iter().flatten().flatten() {
        if !e.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        let emplacement = e.file_name().to_string_lossy().to_lowercase();
        for f in std::fs::read_dir(e.path()).into_iter().flatten().flatten() {
            let nom = f.file_name().to_string_lossy().to_lowercase();
            if !f.file_type().map(|t| t.is_file()).unwrap_or(false) || !nom.ends_with(".sii") {
                continue;
            }
            match lire_borne(&f.path()) {
                Ok(o) => {
                    let texte = String::from_utf8_lossy(&o).into_owned();
                    fichiers.insert((emplacement.clone(), nom), (texte, "dossier".into()));
                }
                Err(err) => resultat.illisibles.push((format!("dossier:{emplacement}/{nom}"), err)),
            }
        }
    }
    let mut trouves: BTreeMap<String, Accessoire> = BTreeMap::new();
    for ((emplacement, f), (texte, source)) in &fichiers {
        let lecture = sii::lire_blocs(texte);
        if lecture.abime {
            resultat.illisibles.push((format!("{source}:{emplacement}/{f}"), "bloc non fermé".into()));
        }
        // physics_patch_data, physics_toy_data… : données jointes, pas des accessoires
        for b in lecture.blocs.iter().filter(|b| b.genre.starts_with("accessory_")) {
            trouves.insert(b.nom.clone(), vers_accessoire(b, emplacement, source));
        }
    }
    // noms dans la langue du jeu
    let mut cles: Vec<String> = trouves.values().filter_map(|a| cle_du_nom(&a.nom).map(str::to_string)).collect();
    // noms des emplacements : la clé du jeu est le nom du dossier (`b_grill`)
    let emplacements: BTreeSet<String> = trouves.values().map(|a| a.emplacement.clone()).collect();
    cles.extend(emplacements.iter().cloned());
    let cles: Vec<&str> = cles.iter().map(String::as_str).collect();
    let mut erreurs = Vec::new();
    let textes = locale::traductions(dossier_jeu, langue, &["accessories.sui", "localization.sui"], &cles, &mut erreurs);
    resultat.noms_emplacements = emplacements.into_iter().filter_map(|e| textes.get(&e).map(|t| (e, t.clone()))).collect();
    resultat.illisibles.extend(erreurs.into_iter().map(|e| ("locale.scs".to_string(), e)));
    for a in trouves.values_mut() {
        if let Some(cle) = cle_du_nom(&a.nom).map(str::to_string) {
            match textes.get(&cle) {
                Some(t) => {
                    a.nom = t.clone();
                    a.nom_traduit = true;
                }
                None => a.nom = cle,
            }
        }
    }
    let mut liste: Vec<Accessoire> = trouves.into_values().collect();
    liste.sort_by(|a, b| (&a.emplacement, &a.id).cmp(&(&b.emplacement, &b.id)));
    resultat.accessoires = liste;
    Ok(resultat)
}
