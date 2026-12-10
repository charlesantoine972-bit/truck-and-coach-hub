//! Petit lecteur des fichiers de définition du jeu (texte SII), lot 4.3 : blocs `type : nom { … }`,
//! lignes `clé: valeur` et `clé[]: valeur`. Commentaires `#`, `//` et `/* … */` ignorés. `@include`
//! ignoré : vérifié sur ETS2 (11 décembre 2026), il ne sert dans les accessoires qu'aux câbles de
//! remorque, pièces techniques sans nom ni prix. Jamais de panique.

use std::collections::BTreeMap;

/// Un bloc du fichier : son type (`accessory_addon_data`), son nom (`shape1.volvo.fh16_2012.b_grill`)
/// et ses champs (une liste pour `clé[]`, une seule valeur sinon : la dernière).
#[derive(Debug, Default, PartialEq)]
pub struct Bloc {
    pub genre: String,
    pub nom: String,
    pub champs: BTreeMap<String, Vec<String>>,
}

impl Bloc {
    pub fn valeur(&self, cle: &str) -> Option<&str> {
        self.champs.get(cle).and_then(|v| v.last()).map(String::as_str)
    }

    pub fn liste(&self, cle: &str) -> &[String] {
        self.champs.get(&format!("{cle}[]")).map(Vec::as_slice).unwrap_or(&[])
    }
}

/// Blocs lus, et `abime` si un bloc n'a pas été fermé (il est alors jeté, les suivants sont gardés).
#[derive(Debug, Default)]
pub struct Lecture {
    pub blocs: Vec<Bloc>,
    pub abime: bool,
}

/// Valeur sans guillemets ; s'arrête au guillemet fermant (un commentaire peut suivre).
fn nettoyer(brute: &str) -> String {
    let v = brute.trim();
    if let Some(reste) = v.strip_prefix('"') {
        return reste.split('"').next().unwrap_or("").to_string();
    }
    v.split('#').next().unwrap_or("").split("//").next().unwrap_or("").trim().to_string()
}

fn sans_commentaires(texte: &str) -> String {
    let mut sortie = String::with_capacity(texte.len());
    let mut reste = texte;
    while let Some(i) = reste.find("/*") {
        sortie.push_str(&reste[..i]);
        reste = match reste[i + 2..].find("*/") {
            Some(j) => &reste[i + 2 + j + 2..],
            None => "",
        };
    }
    sortie.push_str(reste);
    sortie
}

/// En-tête `type : nom` (sans espace dans l'un ni l'autre), avec ou sans `{` au bout.
fn en_tete(ligne: &str) -> Option<(Bloc, bool)> {
    let (tete, ouvre) = match ligne.strip_suffix('{') {
        Some(t) => (t.trim(), true),
        None => (ligne, false),
    };
    let (genre, nom) = tete.split_once(':')?;
    let (genre, nom) = (genre.trim(), nom.trim());
    if genre.is_empty() || nom.is_empty() || genre.contains(' ') || nom.contains(' ') || nom.contains('"') {
        return None;
    }
    Some((Bloc { genre: genre.to_string(), nom: nom.to_string(), champs: BTreeMap::new() }, ouvre))
}

/// Tous les blocs d'un fichier SII.
pub fn lire_blocs(texte: &str) -> Lecture {
    let texte = sans_commentaires(texte);
    let mut lecture = Lecture::default();
    let mut courant: Option<Bloc> = None;
    let mut en_attente: Option<Bloc> = None; // en-tête lu, « { » pas encore vu
    for ligne in texte.lines() {
        let ligne = ligne.trim();
        if ligne.is_empty() || ligne.starts_with('#') || ligne.starts_with("//") || ligne.starts_with('@') {
            continue;
        }
        if let Some(mut b) = courant.take() {
            if ligne.starts_with('}') {
                lecture.blocs.push(b);
                continue;
            }
            // « type : nom { » dans un bloc : le bloc courant n'a pas été fermé, il est jeté
            if ligne.ends_with('{') {
                lecture.abime = true;
                courant = en_tete(ligne).map(|(n, _)| n);
                continue;
            }
            if let Some((cle, brute)) = ligne.split_once(':') {
                let cle = cle.trim();
                let entree = b.champs.entry(cle.to_string()).or_default();
                if !cle.ends_with("[]") {
                    entree.clear();
                }
                entree.push(nettoyer(brute));
            }
            courant = Some(b);
            continue;
        }
        if ligne == "{" {
            courant = en_attente.take();
            continue;
        }
        // en-tête de bloc ; « SiiNunit », « { » et « } » de tête ignorés
        if let Some((b, ouvre)) = en_tete(ligne) {
            if ouvre {
                courant = Some(b);
            } else {
                en_attente = Some(b);
            }
        }
    }
    if courant.is_some() {
        lecture.abime = true;
    }
    lecture
}
