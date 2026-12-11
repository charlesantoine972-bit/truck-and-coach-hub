//! Livrées par véhicule (lot 4.4) : `def/vehicle/<truck|trailer_owned>/<véhicule>/paint_job/*.sii`
//! (blocs `accessory_paint_job_data`), lus dans `def.scs`, les `dlc_*.scs` et le dossier `def/` posé
//! dans le dossier du jeu. Lecture seule. Interface pour l'Atelier livrée : [`livrees`].
//!
//! Pour chaque livrée : ses modes (texture, airbrush, colormask, flipflake, base_override), ses
//! couleurs libres ou verrouillées, et ce qu'un mod peut remplacer (fichier de définition, textures).
//! Les réglages communs sont dans des `*_settings.sui` repris par `@include` : ils sont dépliés ici.
//! Même priorité que les accessoires : un fichier remplace celui d'une source plus ancienne.

use std::collections::BTreeMap;

use serde_json::{json, Value};

use crate::accessoires::{archives_du_jeu, cle_du_nom, couleur, lire_borne, vehicule_valide, FICHIER_MAX};
use crate::hashfs::Archive;
use crate::{locale, sii};

/// Profondeur de `@include` dépliée (le jeu n'en imbrique qu'un).
const INCLUSIONS_MAX: usize = 4;
/// Inclusions dépliées au plus par fichier de définition (borne le temps et la taille : 16 × 1 Mo).
const INCLUSIONS_PAR_FICHIER: usize = 16;

/// Façon dont la livrée est peinte, déduite de ses réglages.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Mode {
    /// `paint_job_mask` posé tel quel, sans airbrush ni masque de couleurs.
    Texture,
    /// `airbrush: true` : la texture est posée sur la couleur de base.
    Airbrush,
    /// `mask_r_color`, `mask_g_color`, `mask_b_color` : canaux de la texture recolorés.
    Colormask,
    /// `flipflake: true` : métallisé (paillettes, reflet changeant).
    Flipflake,
    /// `base_texture_override: true` : la texture remplace celle du véhicule. Clé absente des fichiers
    /// d'ETS2 (22 400 livrées lues le 11 décembre 2026) : nom à vérifier (ATS, documentation SCS).
    BaseOverride,
}

impl Mode {
    pub fn cle(self) -> &'static str {
        match self {
            Mode::Texture => "texture",
            Mode::Airbrush => "airbrush",
            Mode::Colormask => "colormask",
            Mode::Flipflake => "flipflake",
            Mode::BaseOverride => "base_override",
        }
    }
}

/// Couleurs d'une livrée : (rôle, champ de la couleur, champ du verrou).
const COULEURS: [(&str, &str, &str); 6] = [
    ("base", "base_color", "base_color_locked"),
    ("masque_r", "mask_r_color", "mask_r_locked"),
    ("masque_g", "mask_g_color", "mask_g_locked"),
    ("masque_b", "mask_b_color", "mask_b_locked"),
    ("paillettes", "flake_color", "flake_color_locked"),
    ("reflet", "flip_color", "flip_color_locked"),
];

#[derive(Clone, Debug, PartialEq)]
pub struct CouleurLivree {
    /// `base`, `masque_r`, `masque_g`, `masque_b`, `paillettes` ou `reflet`.
    pub role: &'static str,
    /// Trois nombres de 0 à 1 tels que le jeu les écrit (linéaires, pas sRGB).
    pub valeur: Option<[f64; 3]>,
    /// `Some(false)` : réglable dans le garage du jeu ; `Some(true)` : verrouillée ; `None` : non écrit
    /// (le jeu la verrouille alors, d'après les fichiers du jeu : à vérifier en jeu).
    pub verrouillee: Option<bool>,
}

/// Masque posé sur des accessoires par la livrée (`paint_job/accessory/<même fichier>`).
#[derive(Clone, Debug, PartialEq)]
pub struct MasqueAccessoires {
    pub masque: String,
    pub accessoires: Vec<String>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Livree {
    /// Nom du bloc dans le jeu (`academy_a.scania.s_2016.paint_job`).
    pub id: String,
    /// Fichier de définition, chemin dans le jeu (`def/vehicle/truck/…/paint_job/academy_a.sii`) :
    /// un mod qui pose un fichier au même chemin remplace la livrée.
    pub definition: String,
    /// Nom dans la langue du jeu, sinon en anglais, sinon la clé sans ses `@@` (`nom_traduit` faux).
    pub nom: String,
    pub nom_traduit: bool,
    pub prix: Option<u64>,
    pub niveau: Option<u64>,
    pub origine: Option<String>,
    pub icone: Option<String>,
    /// Vide : couleur unie (aucune texture).
    pub modes: Vec<Mode>,
    pub couleurs: Vec<CouleurLivree>,
    /// Jeux de couleurs proposés par le jeu (`color_variant[]`), dans l'ordre du fichier.
    pub variantes: Vec<[f64; 3]>,
    /// Texture de la livrée (`paint_job_mask`), chemin dans le jeu sans « / » de tête.
    pub masque: Option<String>,
    /// Second jeu de coordonnées de texture (`alternate_uvset`).
    pub uv_alternatives: bool,
    /// Livrée d'usine (`stock`).
    pub d_usine: bool,
    /// Cabines ou châssis acceptés (`suitable_for[]`) ; vide : toutes.
    pub compatible_avec: Vec<String>,
    pub masques_accessoires: Vec<MasqueAccessoires>,
    /// `def.scs`, `dlc_….scs` ou `dossier`.
    pub source: String,
}

impl Livree {
    /// Textures qu'un mod peut remplacer en posant un fichier au même chemin.
    pub fn textures(&self) -> Vec<String> {
        let mut t: Vec<String> = self.masque.iter().cloned().collect();
        for m in &self.masques_accessoires {
            if !t.contains(&m.masque) {
                t.push(m.masque.clone());
            }
        }
        t
    }

    pub fn vers_json(&self) -> Value {
        json!({
            "id": self.id,
            "nom": self.nom,
            "nomTraduit": self.nom_traduit,
            "prix": self.prix,
            "niveau": self.niveau,
            "origine": self.origine,
            "icone": self.icone,
            "modes": self.modes.iter().map(|m| m.cle()).collect::<Vec<_>>(),
            "couleurs": self.couleurs.iter().map(|c| json!({
                "role": c.role, "valeur": c.valeur, "verrouillee": c.verrouillee,
            })).collect::<Vec<_>>(),
            "variantes": self.variantes,
            "masque": self.masque,
            "uvAlternatives": self.uv_alternatives,
            "dUsine": self.d_usine,
            "compatibleAvec": self.compatible_avec,
            "masquesAccessoires": self.masques_accessoires.iter()
                .map(|m| json!({ "masque": m.masque, "accessoires": m.accessoires })).collect::<Vec<_>>(),
            "remplacableParMod": { "definition": self.definition, "textures": self.textures() },
            "source": self.source,
        })
    }
}

/// Résultat pour un véhicule : livrées triées par identifiant, et fichiers illisibles.
#[derive(Debug, Default)]
pub struct LivreesVehicule {
    pub vehicule: String,
    pub livrees: Vec<Livree>,
    pub illisibles: Vec<(String, String)>,
}

impl LivreesVehicule {
    pub fn vers_json(&self) -> Value {
        json!({
            "vehicule": self.vehicule,
            "livrees": self.livrees.iter().map(Livree::vers_json).collect::<Vec<_>>(),
            "illisibles": self.illisibles.iter()
                .map(|(f, e)| json!({ "fichier": f, "erreur": e })).collect::<Vec<_>>(),
        })
    }
}

/// Fichiers `.sii` / `.sui` d'un dossier du jeu, nom → (texte, source) ; la dernière source l'emporte.
fn lire_dossier(
    dossier_jeu: &std::path::Path,
    archives: &[(String, std::path::PathBuf)],
    dossier: &str,
    illisibles: &mut Vec<(String, String)>,
) -> BTreeMap<String, (String, String)> {
    let garder = |f: &str| !f.starts_with('/') && (f.ends_with(".sii") || f.ends_with(".sui"));
    let mut fichiers = BTreeMap::new();
    for (nom_archive, chemin) in archives {
        let mut a = match Archive::ouvrir(chemin) {
            Ok(a) => a,
            Err(e) => {
                illisibles.push((nom_archive.clone(), e));
                continue;
            }
        };
        let noms = match a.lister(dossier) {
            Ok(Some(n)) => n,
            Ok(None) => continue,
            Err(e) => {
                illisibles.push((format!("{nom_archive}:{dossier}"), e));
                continue;
            }
        };
        for f in noms.into_iter().filter(|f| garder(f)) {
            let chemin_f = format!("{dossier}/{f}");
            if a.taille(&chemin_f).is_some_and(|t| t > FICHIER_MAX) {
                illisibles.push((format!("{nom_archive}:{chemin_f}"), "fichier trop gros".into()));
                continue;
            }
            match a.lire(&chemin_f) {
                Ok(Some(o)) => {
                    fichiers.insert(f, (String::from_utf8_lossy(&o).into_owned(), nom_archive.clone()));
                }
                Ok(None) => {}
                Err(e) => illisibles.push((format!("{nom_archive}:{chemin_f}"), e)),
            }
        }
    }
    // dossier def/ posé à côté des archives (cas Holland Style) : lu en dernier
    let pose = dossier.split('/').fold(dossier_jeu.to_path_buf(), |p, morceau| p.join(morceau));
    for e in std::fs::read_dir(&pose).into_iter().flatten().flatten() {
        let nom = e.file_name().to_string_lossy().to_lowercase();
        if !e.file_type().map(|t| t.is_file()).unwrap_or(false) || !garder(&nom) {
            continue;
        }
        match lire_borne(&e.path()) {
            Ok(o) => {
                fichiers.insert(nom, (String::from_utf8_lossy(&o).into_owned(), "dossier".into()));
            }
            Err(err) => illisibles.push((format!("dossier:{dossier}/{nom}"), err)),
        }
    }
    fichiers
}

/// Remplace chaque ligne `@include "x.sui"` par le texte de `x.sui` du même dossier (chemin relatif,
/// ou absolu `/<dossier>/x.sui`), au plus `restant` inclusions en tout. Renvoie le texte déplié et les
/// inclusions non dépliées (raison comprise).
fn deplier(
    texte: &str,
    dossier: &str,
    fichiers: &BTreeMap<String, (String, String)>,
    profondeur: usize,
    restant: &mut usize,
) -> (String, Vec<String>) {
    let mut sortie = String::with_capacity(texte.len());
    let mut manquants = Vec::new();
    for ligne in texte.lines() {
        let Some(reste) = ligne.trim().strip_prefix("@include") else {
            sortie.push_str(ligne);
            sortie.push('\n');
            continue;
        };
        let cible = reste.trim().trim_matches('"').to_lowercase();
        let absolu = format!("/{dossier}/");
        let nom = cible.strip_prefix(&absolu).unwrap_or(&cible);
        match fichiers.get(nom).filter(|_| !nom.contains('/')) {
            None => manquants.push(format!("inclusion introuvable : {cible}")),
            Some(_) if profondeur >= INCLUSIONS_MAX || *restant == 0 => {
                manquants.push(format!("inclusions trop nombreuses ou trop profondes : {cible}"))
            }
            Some((inclus, _)) => {
                *restant -= 1;
                let (t, m) = deplier(inclus, dossier, fichiers, profondeur + 1, restant);
                sortie.push_str(&t);
                manquants.extend(m);
            }
        }
    }
    (sortie, manquants)
}

fn oui(b: &sii::Bloc, cle: &str) -> Option<bool> {
    match b.valeur(cle)? {
        "true" => Some(true),
        "false" => Some(false),
        _ => None,
    }
}

fn sans_barre(chemin: &str) -> String {
    chemin.trim_start_matches('/').to_string()
}

fn modes_de(b: &sii::Bloc) -> Vec<Mode> {
    let airbrush = oui(b, "airbrush") == Some(true);
    let colormask = ["mask_r_color", "mask_g_color", "mask_b_color"].iter().any(|c| b.valeur(c).is_some());
    let mut modes = Vec::new();
    if b.valeur("paint_job_mask").is_some_and(|m| !m.is_empty()) && !airbrush && !colormask {
        modes.push(Mode::Texture);
    }
    if airbrush {
        modes.push(Mode::Airbrush);
    }
    if colormask {
        modes.push(Mode::Colormask);
    }
    if oui(b, "flipflake") == Some(true) {
        modes.push(Mode::Flipflake);
    }
    if oui(b, "base_texture_override") == Some(true) {
        modes.push(Mode::BaseOverride);
    }
    modes
}

fn vers_livree(b: &sii::Bloc, definition: String, masques_accessoires: Vec<MasqueAccessoires>, source: &str) -> Livree {
    let nombre = |c: &str| b.valeur(c).and_then(|v| v.parse::<u64>().ok());
    let couleurs = COULEURS
        .iter()
        .filter(|(_, c, v)| b.valeur(c).is_some() || b.valeur(v).is_some())
        .map(|(role, c, v)| CouleurLivree { role, valeur: b.valeur(c).and_then(couleur), verrouillee: oui(b, v) })
        .collect();
    Livree {
        id: b.nom.clone(),
        definition,
        nom: b.valeur("name").unwrap_or("").to_string(),
        nom_traduit: false,
        prix: nombre("price"),
        niveau: nombre("unlock"),
        origine: b.valeur("part_type").map(str::to_string),
        icone: b.valeur("icon").map(str::to_string),
        modes: modes_de(b),
        couleurs,
        variantes: b.liste("color_variant").iter().filter_map(|v| couleur(v)).collect(),
        masque: b.valeur("paint_job_mask").filter(|m| !m.is_empty()).map(sans_barre),
        uv_alternatives: oui(b, "alternate_uvset") == Some(true),
        d_usine: oui(b, "stock") == Some(true),
        compatible_avec: b.liste("suitable_for").to_vec(),
        masques_accessoires,
        source: source.to_string(),
    }
}

/// Livrées de `vehicule` (`truck/scania.s_2016`…), noms dans `langue` (`fr_fr`…). Lecture seule.
pub fn livrees(dossier_jeu: &std::path::Path, vehicule: &str, langue: &str) -> Result<LivreesVehicule, String> {
    if !vehicule_valide(vehicule) {
        return Err("véhicule refusé".into());
    }
    if !locale::langue_valide(langue) {
        return Err("langue refusée".into());
    }
    let mut resultat = LivreesVehicule { vehicule: vehicule.to_string(), ..Default::default() };
    let archives = archives_du_jeu(dossier_jeu)?;
    let dossier = format!("def/vehicle/{vehicule}/paint_job");
    let fichiers = lire_dossier(dossier_jeu, &archives, &dossier, &mut resultat.illisibles);
    let dossier_acc = format!("{dossier}/accessory");
    let mut ignore = Vec::new(); // archives illisibles : déjà signalées par la première lecture
    let accessoires = lire_dossier(dossier_jeu, &archives, &dossier_acc, &mut ignore);
    resultat.illisibles.extend(ignore.into_iter().filter(|(f, _)| f.contains(':')));

    let mut trouves: BTreeMap<String, Livree> = BTreeMap::new();
    for (f, (texte, source)) in fichiers.iter().filter(|(f, _)| f.ends_with(".sii")) {
        let mut restant = INCLUSIONS_PAR_FICHIER;
        let (texte, manquants) = deplier(texte, &dossier, &fichiers, 0, &mut restant);
        for m in manquants {
            resultat.illisibles.push((format!("{source}:{dossier}/{f}"), m));
        }
        let lecture = sii::lire_blocs(&texte);
        if lecture.abime {
            resultat.illisibles.push((format!("{source}:{dossier}/{f}"), "bloc non fermé".into()));
        }
        // masques d'accessoires : `paint_job/accessory/<nom court de la livrée>.sii` (id jusqu'au premier point)
        let masques_de = |id: &str| -> Vec<MasqueAccessoires> {
            accessoires
            .get(&format!("{}.sii", id.split('.').next().unwrap_or("")))
            .map(|(t, _)| sii::lire_blocs(t).blocs)
            .unwrap_or_default()
            .iter()
            .filter_map(|b| {
                let masque = b.valeur("paint_job_mask").filter(|m| !m.is_empty())?;
                Some(MasqueAccessoires { masque: sans_barre(masque), accessoires: b.liste("acc_list").to_vec() })
            })
            .collect()
        };
        for b in lecture.blocs.iter().filter(|b| b.genre == "accessory_paint_job_data") {
            trouves.insert(b.nom.clone(), vers_livree(b, format!("{dossier}/{f}"), masques_de(&b.nom), source));
        }
    }
    // noms dans la langue du jeu
    let cles: Vec<String> = trouves.values().filter_map(|l| cle_du_nom(&l.nom).map(str::to_string)).collect();
    let cles: Vec<&str> = cles.iter().map(String::as_str).collect();
    let mut erreurs = Vec::new();
    let textes = locale::traductions(dossier_jeu, langue, &["paintjobs.sui", "localization.sui"], &cles, &mut erreurs);
    resultat.illisibles.extend(erreurs.into_iter().map(|e| ("locale.scs".to_string(), e)));
    for l in trouves.values_mut() {
        if let Some(cle) = cle_du_nom(&l.nom).map(str::to_string) {
            match textes.get(&cle) {
                Some(t) => {
                    l.nom = t.clone();
                    l.nom_traduit = true;
                }
                None => l.nom = cle,
            }
        }
    }
    resultat.livrees = trouves.into_values().collect();
    Ok(resultat)
}
