//! Modèles du jeu nommés (lot 4.5) : les véhicules qui ont des accessoires ([`accessoires::vehicules`]),
//! avec leur nom tel que le garage du jeu l'affiche : `info[]` de `def/vehicle/<groupe>/<id>/data.sii`
//! (marque puis série), traduit par `locale/<langue>/` (`localization.sui`, `local*.sii`), sinon par
//! `locale/common.sui` (marques, communes à toutes les langues). Lecture seule.

use std::path::Path;

use serde_json::{json, Value};

use crate::accessoires::{archives_du_jeu, cle_du_nom, lire_borne, vehicules, FICHIER_MAX};
use crate::hashfs::Archive;
use crate::{locale, sii};

#[derive(Clone, Debug, PartialEq)]
pub struct VehiculeNomme {
    /// `truck/scania.s_2016` ou `trailer_owned/scs.box`.
    pub id: String,
    /// `truck` ou `trailer_owned`.
    pub groupe: String,
    /// « Scania S » ; l'identifiant si le jeu ne donne aucun nom.
    pub nom: String,
    /// Faux si une clé n'a pas trouvé de texte (gardée sans ses `@@`) ou si l'identifiant sert de nom.
    pub nom_traduit: bool,
}

#[derive(Debug, Default)]
pub struct VehiculesNommes {
    pub vehicules: Vec<VehiculeNomme>,
    pub illisibles: Vec<(String, String)>,
}

impl VehiculesNommes {
    pub fn vers_json(&self) -> Value {
        json!({
            "vehicules": self.vehicules.iter().map(|v| json!({
                "id": v.id, "groupe": v.groupe, "nom": v.nom, "nomTraduit": v.nom_traduit,
            })).collect::<Vec<_>>(),
            "illisibles": self.illisibles.iter()
                .map(|(f, e)| json!({ "fichier": f, "erreur": e })).collect::<Vec<_>>(),
        })
    }
}

/// Deux premiers `info[]` du premier bloc de `data.sii` (marque, série ; les suivants ne font pas partie du nom,
/// « Iveco Stralis » et non « Iveco Stralis Iveco Hi-Way »), sans les textes vides (une remorque n'a pas de marque).
fn infos(texte: &str) -> Vec<String> {
    sii::lire_blocs(texte).blocs.first().map(|b| b.liste("info").iter().take(2).filter(|i| !i.is_empty()).cloned().collect()).unwrap_or_default()
}

/// Véhicules du jeu et de ses DLC, nommés dans `langue` (`fr_fr`…), triés par groupe puis nom.
pub fn vehicules_nommes(dossier_jeu: &Path, langue: &str) -> Result<VehiculesNommes, String> {
    if !locale::langue_valide(langue) {
        return Err("langue refusée".into());
    }
    let mut resultat = VehiculesNommes::default();
    let ids = vehicules(dossier_jeu)?;
    // id → infos ; la dernière source l'emporte (def.scs, DLC par nom, dossier posé)
    let mut trouves: std::collections::BTreeMap<String, Vec<String>> = std::collections::BTreeMap::new();
    for (nom_archive, chemin) in archives_du_jeu(dossier_jeu)? {
        let Ok(mut a) = Archive::ouvrir(&chemin) else { continue }; // déjà signalée par les accessoires
        for id in &ids {
            let f = format!("def/vehicle/{id}/data.sii");
            if a.taille(&f).is_some_and(|t| t > FICHIER_MAX) {
                resultat.illisibles.push((format!("{nom_archive}:{f}"), "fichier trop gros".into()));
                continue;
            }
            match a.lire(&f) {
                Ok(Some(o)) => {
                    trouves.insert(id.clone(), infos(&String::from_utf8_lossy(&o)));
                }
                Ok(None) => {}
                Err(e) => resultat.illisibles.push((format!("{nom_archive}:{f}"), e)),
            }
        }
    }
    for id in &ids {
        let chemin = id.split('/').fold(dossier_jeu.join("def").join("vehicle"), |p, m| p.join(m)).join("data.sii");
        if chemin.is_file() {
            match lire_borne(&chemin) {
                Ok(o) => {
                    trouves.insert(id.clone(), infos(&String::from_utf8_lossy(&o)));
                }
                Err(e) => resultat.illisibles.push((format!("dossier:{id}/data.sii"), e)),
            }
        }
    }
    let cles: Vec<String> = trouves.values().flatten().filter_map(|i| cle_du_nom(i).map(str::to_string)).collect();
    let cles: Vec<&str> = cles.iter().map(String::as_str).collect();
    let mut erreurs = Vec::new();
    let mut textes = locale::traductions(dossier_jeu, langue, &["local.override.sii", "localization.sui", "local.sii"], &cles, &mut erreurs);
    // marques et séries : `locale/common.sui`, commun à toutes les langues (repris par `local.sii`)
    let manquants: Vec<&str> = cles.iter().copied().filter(|k| !textes.contains_key(*k)).collect();
    if !manquants.is_empty() && erreurs.is_empty() {
        match Archive::ouvrir(&dossier_jeu.join("locale.scs")).and_then(|mut a| a.lire("locale/common.sui")) {
            Ok(Some(o)) => {
                for (k, v) in locale::lire_traductions(&String::from_utf8_lossy(&o), Some(&manquants)) {
                    textes.entry(k).or_insert(v);
                }
            }
            Ok(None) => {}
            Err(e) => erreurs.push(e),
        }
    }
    resultat.illisibles.extend(erreurs.into_iter().map(|e| ("locale.scs".to_string(), e)));
    for id in ids {
        let groupe = id.split('/').next().unwrap_or("").to_string();
        let mut traduit = true;
        let morceaux: Vec<String> = trouves
            .get(&id)
            .into_iter()
            .flatten()
            .map(|i| match cle_du_nom(i) {
                Some(cle) => textes.get(cle).cloned().unwrap_or_else(|| {
                    traduit = false;
                    cle.to_string()
                }),
                None => i.clone(),
            })
            .collect();
        let nom = morceaux.join(" ").trim().to_string();
        let (nom, nom_traduit) = if nom.is_empty() { (id.split('/').nth(1).unwrap_or("").to_string(), false) } else { (nom, traduit) };
        resultat.vehicules.push(VehiculeNomme { id, groupe, nom, nom_traduit });
    }
    resultat.vehicules.sort_by(|a, b| (&a.groupe, a.nom.to_lowercase(), &a.id).cmp(&(&b.groupe, b.nom.to_lowercase(), &b.id)));
    Ok(resultat)
}
