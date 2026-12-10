//! Ce qu'apporte un DLC (lot 4.2), reconnu à ce que son archive contient. Les six genres sont ceux
//! du gestionnaire de DLC du jeu ; leur nom est lu dans la langue du jeu (voir `locale.rs`).

use crate::hashfs::Archive;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Contenu {
    Vehicules,
    Remorques,
    Carte,
    Cargaisons,
    Accessoires,
    Peintures,
}

/// Ordre d'affichage des genres (celui des onglets du gestionnaire de DLC du jeu n'est pas lisible
/// dans ses fichiers).
pub const TOUS: [Contenu; 6] = [
    Contenu::Vehicules,
    Contenu::Remorques,
    Contenu::Carte,
    Contenu::Cargaisons,
    Contenu::Accessoires,
    Contenu::Peintures,
];

impl Contenu {
    /// Clé stable pour l'interface.
    pub fn cle(self) -> &'static str {
        match self {
            Contenu::Vehicules => "vehicules",
            Contenu::Remorques => "remorques",
            Contenu::Carte => "carte",
            Contenu::Cargaisons => "cargaisons",
            Contenu::Accessoires => "accessoires",
            Contenu::Peintures => "peintures",
        }
    }

    /// Clé du texte traduit dans `locale/<langue>/localization.sui` du jeu.
    pub fn cle_du_jeu(self) -> &'static str {
        match self {
            Contenu::Vehicules => "dlc_category_vehicles",
            Contenu::Remorques => "dlc_category_trailer",
            Contenu::Carte => "dlc_category_map",
            Contenu::Cargaisons => "dlc_category_cargo",
            Contenu::Accessoires => "dlc_category_accessories",
            Contenu::Peintures => "dlc_category_paint_jobs",
        }
    }

    /// Nom de secours (textes du jeu en français, décembre 2026) si la langue du jeu est illisible.
    pub fn nom_par_defaut(self) -> &'static str {
        match self {
            Contenu::Vehicules => "Véhicules",
            Contenu::Remorques => "Remorques",
            Contenu::Carte => "Carte",
            Contenu::Cargaisons => "Cargaisons",
            Contenu::Accessoires => "Accessoires",
            Contenu::Peintures => "Peintures",
        }
    }
}

/// Dossiers des pièces de roues (jantes, moyeux, pneus) : des accessoires.
const ROUES: [&str; 18] = [
    "a_cover", "a_disc", "a_hub", "a_nuts", "b_cover", "b_disc", "b_hub", "b_nuts", "f_cover", "f_disc",
    "f_hub", "f_nuts", "r_cover", "r_disc", "r_hub", "r_nuts", "f_tire", "r_tire",
];

fn sous_dossiers(archive: &mut Archive, dossier: &str, partiel: &mut bool) -> Vec<String> {
    match archive.lister(dossier) {
        Ok(Some(noms)) => noms.into_iter().filter_map(|n| n.strip_prefix('/').map(str::to_string)).collect(),
        Ok(None) => Vec::new(),
        Err(_) => {
            *partiel = true; // liste abîmée : genre peut-être manquant, signalé par l'appelant
            Vec::new()
        }
    }
}

/// Genres apportés par un DLC, d'après son archive et les `features[]` de son manifeste.
/// Triés dans l'ordre de [`TOUS`] ; `true` si un dossier de l'archive n'a pas pu être lu.
pub fn reconnaitre(archive: Option<&mut Archive>, fonctions: &[String]) -> (Vec<Contenu>, bool) {
    let mut vus = Vec::new();
    let mut partiel = false;
    let p = &mut partiel;
    let a_fonction = |f: &str| fonctions.iter().any(|x| x == f);
    if a_fonction("map") {
        vus.push(Contenu::Carte);
    }
    if a_fonction("cargo") || a_fonction("oversize") {
        vus.push(Contenu::Cargaisons);
    }
    if let Some(a) = archive {
        let racine = sous_dossiers(a, "", p);
        let def = sous_dossiers(a, "def", p);
        let vehicule = sous_dossiers(a, "def/vehicle", p);
        let a_dossier = |l: &[String], n: &str| l.iter().any(|x| x == n);
        if a_dossier(&racine, "map") {
            vus.push(Contenu::Carte);
        }
        if a_dossier(&def, "cargo") {
            vus.push(Contenu::Cargaisons);
        }
        if a_dossier(&vehicule, "truck_dealer") {
            vus.push(Contenu::Vehicules);
        }
        if a_dossier(&vehicule, "trailer_dealer") || a_dossier(&vehicule, "trailer_defs") {
            vus.push(Contenu::Remorques);
        }
        if a_dossier(&vehicule, "addon_hookups") || ROUES.iter().any(|r| a_dossier(&vehicule, r)) {
            vus.push(Contenu::Accessoires);
        }
        for groupe in ["truck", "trailer_owned"] {
            for v in sous_dossiers(a, &format!("def/vehicle/{groupe}"), p) {
                let parties = sous_dossiers(a, &format!("def/vehicle/{groupe}/{v}"), p);
                if a_dossier(&parties, "paint_job") {
                    vus.push(Contenu::Peintures);
                }
                if a_dossier(&parties, "accessory") {
                    vus.push(Contenu::Accessoires);
                }
            }
        }
    }
    vus.sort();
    vus.dedup();
    (vus, partiel)
}
