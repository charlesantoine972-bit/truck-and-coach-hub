//! Sortie au format du jeu (lot L0) : la livrée du joueur devient un mod `.scs` (archive ZIP) prêt à copier dans
//! le dossier des mods. Textures DDS BC3 avec mipmaps (`craft-dds`), `.tobj`, `.sii` et archive (`craft-zip`).
//! Format copié sur un mod de livrée qui marche en jeu (ETS2 1.62) :
//!  - `def/vehicle/<catégorie>/<véhicule>/paint_job/<id>.sii` : une `accessory_paint_job_data` par template de
//!    cabine (caisse, châssis), `airbrush: true`, avec ses unités en `suitable_for` ;
//!  - `def/…/paint_job/accessory/<id>.sii` : un `simple_paint_job_data` par accessoire à texture propre
//!    (`acc_list`), sa livrée, ou un blanc uni ;
//!  - `material/ui/accessory/<icône>.mat` : l'icône de la boutique.
//!
//! Les unités du jeu (`suitable_for`, `acc_list`) ne viennent jamais de l'appli : `generer` les range dans
//! `tch-pieces.json` (dans la racine), après les avoir vérifiées.
use crate::{chemin_sur, destination_sure, en_cours, nom_libre, png, Jeton, ARRET};
use std::sync::atomic::Ordering;
use base64::Engine;
use serde_json::{json, Value};
use std::io::BufWriter;
use std::path::{Path, PathBuf};

/// Index des pièces du dernier véhicule, écrit par `generer` dans la racine.
pub(crate) const INDEX: &str = "tch-pieces.json";
/// Templates de cabine au plus dans un mod (identifiants des livrées : `tch` + 6 chiffres hexa + `_` + 2 chiffres).
const CABINES_MAX: usize = 99;
/// Livrées au plus dans un mod (cabines et accessoires).
const PIECES_MAX: usize = 150;
/// Côté maximal d'une texture.
const COTE_MAX: u32 = 8192;
/// Poids maximal d'une image reçue (PNG, avant décodage).
const IMAGE_MAX: usize = 128 * 1024 * 1024;
/// Mémoire maximale d'une image décodée (8192 × 8192 en RGBA 16 bits).
const DECODE_MAX: usize = 8192 * 8192 * 8;
/// Icône de la boutique du jeu : 256 × 64.
const ICONE: (u32, u32) = (256, 64);
/// Nom de la livrée dans le jeu : longueur maximale.
const NOM_MAX: usize = 60;

/// Unité du jeu (« l2h2.volvo.fh_2024.cabin », « sunshld.dual ») : au moins deux parties de 1 à 12 caractères
/// `a-z 0-9 _` séparées par des points.
pub(crate) fn unite_valide(u: &str) -> bool {
    let parties: Vec<&str> = u.split('.').collect();
    (2..=8).contains(&parties.len())
        && parties.iter().all(|p| (1..=12).contains(&p.len()) && p.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_'))
}

pub(crate) fn categorie_valide(c: &str) -> bool { matches!(c, "truck" | "bus" | "trailer_owned") }

/// Pièce d'un message `template` de tch-livree, gardée dans l'index si ses unités sont valides.
pub(crate) fn piece(m: &Value, fichier: &str) -> Option<Value> {
    if m["sorte"] == "accessoire" {
        let acc = m["acc"].as_str().filter(|a| unite_valide(a))?;
        Some(json!({ "fichier": fichier, "nom": m["nom"], "sorte": "accessoire", "acc": acc }))
    } else {
        let fiches: Vec<&str> = m["fiches"].as_array()?.iter().filter_map(Value::as_str).filter(|f| unite_valide(f)).collect();
        (!fiches.is_empty()).then(|| json!({ "fichier": fichier, "nom": m["nom"], "sorte": "cabine", "fiches": fiches }))
    }
}

/// `suitable_for` d'une livrée posée sur une pièce, comme les livrées du jeu (ETS2 1.62) : cabines pour les
/// camions et les cars, caisses pour les remorques ; un châssis de remorque seul : aucune restriction.
/// `None` : cette pièce ne porte pas de livrée seule (châssis d'un camion).
pub(crate) fn suitable_for<'a>(categorie: &str, fiches: &[&'a str]) -> Option<Vec<&'a str>> {
    let de = |suffixe: &str| fiches.iter().copied().filter(|f| f.ends_with(suffixe)).collect::<Vec<_>>();
    match categorie {
        "trailer_owned" => { let b = de(".body"); if b.is_empty() && fiches.iter().all(|f| f.ends_with(".chassis")) { Some(b) } else { (!b.is_empty()).then_some(b) } }
        _ => { let c = de(".cabin"); (!c.is_empty()).then_some(c) }
    }
}

/// La pièce peut entrer dans un mod : un accessoire à texture propre, ou une pièce qui porte une livrée seule.
pub(crate) fn dans_un_mod(categorie: &str, piece: &Value) -> bool {
    piece["sorte"] == "accessoire" || {
        let fiches: Vec<&str> = piece["fiches"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
        suitable_for(categorie, &fiches).is_some()
    }
}

/// `tch-pieces.json` : `{categorie, vehicule, pieces: [{fichier, sorte, fiches | acc}]}`.
pub(crate) fn ecrire_index(racine: &Path, categorie: &str, vehicule: &str, pieces: Vec<Value>) -> Result<(), String> {
    let index = json!({ "categorie": categorie, "vehicule": vehicule, "pieces": pieces });
    std::fs::write(racine.join(INDEX), index.to_string()).map_err(|_| "Impossible d’écrire l’index des templates.".to_string())
}

/// Fichier `.tobj` (version 1) qui désigne la texture `dds` (chemin absolu dans le mod, « /tch_livree/x/c1.dds »).
/// Octets identiques aux `.tobj` du mod de référence : 2D, filtres par défaut, adresses « repeat ».
pub(crate) fn tobj(dds: &str) -> Vec<u8> {
    let mut b = vec![0x01, 0x0a, 0xb1, 0x70];
    b.extend([0u8; 16]);
    b.extend([0x01, 0x00, 0x02, 0x00, 0x02, 0x00, 0x03, 0x03, 0x03, 0x00, 0x02, 0x02, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00]);
    b.extend((dds.len() as u32).to_le_bytes());
    b.extend([0u8; 4]);
    b.extend(dds.as_bytes());
    b
}

/// Texte d'une valeur SII entre guillemets : sans guillemet, barre oblique inverse ni caractère de contrôle.
fn texte_sii(s: &str) -> String {
    s.chars().map(|c| if c == '"' || c == '\\' || c.is_control() { ' ' } else { c }).collect::<String>().trim().to_string()
}

/// Nom de fichier du mod (« Ma livrée.scs ») : sans caractère interdit par Windows ni nom réservé (CON, NUL, COM1…).
fn nom_de_fichier(nom: &str) -> String {
    let n: String = nom.chars().map(|c| if "<>:\"/\\|?*".contains(c) || c.is_control() { '_' } else { c }).collect();
    let n = n.trim().trim_end_matches('.').trim();
    let base = n.split('.').next().unwrap_or("").trim().to_ascii_uppercase();
    let reserve = matches!(base.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || ((base.starts_with("COM") || base.starts_with("LPT")) && base.len() == 4 && base.as_bytes()[3].is_ascii_digit());
    if n.is_empty() { "Livrée".into() } else if reserve { format!("Livrée {n}") } else { n.to_string() }
}

/// PNG décodé en RGBA 8 bits ; refusé avant tout décodage s'il n'a pas la taille `attendu` (largeur, hauteur).
pub(crate) fn decoder_png(octets: &[u8], attendu: (u32, u32), refus_taille: &str) -> Result<Vec<u8>, String> {
    let refus = || "Image illisible (PNG attendu).".to_string();
    let mut d = png::Decoder::new_with_limits(std::io::Cursor::new(octets), png::Limits { bytes: DECODE_MAX });
    d.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut r = d.read_info().map_err(|_| refus())?;
    let (w, h) = (r.info().width, r.info().height);
    if (w, h) != attendu { return Err(refus_taille.into()); }
    if w == 0 || h == 0 || w > COTE_MAX || h > COTE_MAX { return Err("Image trop grande (8192 px de côté au plus).".into()); }
    let mut buf = vec![0; r.output_buffer_size().ok_or_else(refus)?];
    let f = r.next_frame(&mut buf).map_err(|_| refus())?;
    buf.truncate(f.buffer_size());
    let n = (w * h) as usize;
    let rgba = match f.color_type {
        png::ColorType::Rgba => buf,
        png::ColorType::Rgb => buf.chunks_exact(3).flat_map(|p| [p[0], p[1], p[2], 255]).collect(),
        png::ColorType::GrayscaleAlpha => buf.chunks_exact(2).flat_map(|p| [p[0], p[0], p[0], p[1]]).collect(),
        png::ColorType::Grayscale => buf.iter().flat_map(|&g| [g, g, g, 255]).collect(),
        png::ColorType::Indexed => return Err(refus()),
    };
    if rgba.len() != n * 4 { return Err(refus()); }
    Ok(rgba)
}

/// Largeur et hauteur d'un PNG (en-tête IHDR) sans le décoder.
pub(crate) fn taille_png(f: &Path) -> Option<(u32, u32)> {
    let mut t = [0u8; 24];
    std::io::Read::read_exact(&mut std::fs::File::open(f).ok()?, &mut t).ok()?;
    (t.starts_with(b"\x89PNG\r\n\x1a\n") && &t[12..16] == b"IHDR")
        .then(|| (u32::from_be_bytes([t[16], t[17], t[18], t[19]]), u32::from_be_bytes([t[20], t[21], t[22], t[23]])))
}

/// Texture DDS BC3 ; refusée si l'appli se ferme (`arreter()` : fermeture, mise à jour).
fn dds(w: u32, h: u32, rgba: &[u8], mipmaps: bool) -> Result<Vec<u8>, String> {
    if ARRET.load(Ordering::SeqCst) { return Err("Arrêté.".into()); }
    craft_dds::encode(w, h, craft_dds::Layout::Rgba, rgba, craft_dds::DdsOptions { compression: craft_dds::DdsCompression::Bc3, mipmaps })
        .map_err(|e| format!("Texture impossible à écrire ({e})."))
}

fn image_b64(v: &Value) -> Result<Vec<u8>, String> {
    let s = v.as_str().ok_or("Image manquante.")?;
    if s.len() > IMAGE_MAX / 3 * 4 + 4 { return Err("Image trop lourde.".into()); }
    base64::engine::general_purpose::STANDARD.decode(s).map_err(|_| "Image illisible.".to_string())
}

/// Code court et unique du mod (« tch3fa9c1 », 6 caractères en base 36 : environ 2 milliards de valeurs) : sert aux
/// identifiants des livrées, de l'icône et du dossier des textures ; deux mods installés ensemble ne doivent pas se croiser.
fn code(nom: &str) -> String {
    let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_nanos());
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in nom.bytes().chain(t.to_le_bytes()) { h = (h ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3); }
    let mut s = String::from("tch");
    for _ in 0..6 { s.push(char::from(b"0123456789abcdefghijklmnopqrstuvwxyz"[(h % 36) as usize])); h /= 36; }
    s
}

/// Écrit l'archive ZIP `fichiers` (dossiers compris) dans `chemin`.
fn ecrire_zip(chemin: &Path, fichiers: &[(String, Vec<u8>)]) -> Result<(), String> {
    let disque = |_: std::io::Error| "Écriture impossible (dossier protégé ou disque plein ?).".to_string();
    let f = std::fs::OpenOptions::new().write(true).create_new(true).open(chemin).map_err(disque)?;
    let mut z = craft_zip::Writer::to_writer(BufWriter::new(f));
    let mut dossiers: Vec<&str> = Vec::new();
    for (n, _) in fichiers {
        for (i, _) in n.match_indices('/') { if !dossiers.contains(&&n[..=i]) { dossiers.push(&n[..=i]); } }
    }
    let erreur = |e: craft_zip::Error| format!("Archive impossible à écrire ({e}).");
    for d in &dossiers { z.add_directory(d).map_err(erreur)?; }
    for (n, o) in fichiers { z.add(n, o, craft_zip::Compression::Deflated).map_err(erreur)?; }
    let w = z.finish_into().map_err(erreur)?;
    w.into_inner().map_err(|e| disque(e.into_error()))?.sync_all().map_err(disque)
}

/// Crée le mod `.scs` d'une livrée dans `destination` (jamais d'écrasement).
/// `demande` : `{nom, pieces: [{fichier, image}], icone?}` ; `fichier` : un template rendu par `generer`, `image` :
/// la livrée en PNG base64, à la taille du template ; `icone` : PNG base64 de 256 × 64 (sinon gris uni).
/// Au moins une pièce de cabine (caisse, châssis de remorque). Les accessoires à texture propre sans livrée restent blancs.
/// Résultat : `{chemin, cabines, accessoires}`.
pub fn creer_mod(racine: &Path, demande: &Value, destination: &Path, interdits: &[PathBuf]) -> Result<Value, String> {
    if en_cours() { return Err("Templates en préparation : attends la fin.".into()); }
    let _j = Jeton::prendre()?;
    let nom: String = texte_sii(demande["nom"].as_str().unwrap_or("")).chars().take(NOM_MAX).collect();
    let nom = nom.trim().to_string();
    if nom.is_empty() { return Err("Donne un nom à ta livrée.".into()); }
    destination_sure(racine, destination, interdits)?;

    let index: Value = std::fs::read(racine.join(INDEX)).ok().and_then(|o| serde_json::from_slice(&o).ok())
        .ok_or("Aucun template : choisis d’abord un véhicule.")?;
    let (Some(cat), Some(veh)) = (index["categorie"].as_str().filter(|c| categorie_valide(c)), index["vehicule"].as_str().filter(|v| crate::vehicule_valide(v)))
        else { return Err("Index des templates illisible : choisis à nouveau le véhicule.".into()) };
    let pieces = index["pieces"].as_array().cloned().unwrap_or_default();

    // 1. Demande vérifiée sans rien décoder : pièces connues, sans doublon, cabines qui portent une livrée.
    let mut demandees: Vec<(&Value, &Value, (u32, u32))> = Vec::new();   // (pièce de l'index, image, taille du template)
    for p in demande["pieces"].as_array().ok_or("Aucune livrée.")? {
        let f = p["fichier"].as_str().unwrap_or("");
        let piece = pieces.iter().find(|x| x["fichier"] == f).ok_or("Template inconnu : choisis à nouveau le véhicule.")?;
        if demandees.iter().any(|d| d.0["fichier"] == f) { return Err("Template en double.".into()); }
        let gabarit = chemin_sur(racine, f)?;
        if !png(&gabarit) { return Err("Fichier refusé.".into()); }
        let taille = taille_png(&gabarit).ok_or("Template illisible : choisis à nouveau le véhicule.")?;
        demandees.push((piece, &p["image"], taille));
    }
    let mut suitables = Vec::new();
    for (piece, ..) in demandees.iter().filter(|d| d.0["sorte"] == "cabine") {
        let fiches: Vec<&str> = piece["fiches"].as_array().into_iter().flatten().filter_map(Value::as_str).filter(|f| unite_valide(f)).collect();
        suitables.push(suitable_for(cat, &fiches).ok_or_else(|| format!("« {} » ne peut pas porter de livrée seul : importe-la sur une cabine.", piece["nom"].as_str().unwrap_or("Ce template")))?);
    }
    if suitables.is_empty() { return Err("Importe ta livrée sur au moins un template de cabine (ou de caisse).".into()); }
    if demandees.len() > PIECES_MAX { return Err("Trop de livrées dans un seul mod.".into()); }
    if suitables.len() > CABINES_MAX { return Err("Trop de templates de cabine dans un seul mod.".into()); }

    // 2. Chaque livrée décodée puis tout de suite écrite en DDS : une seule image en pixels à la fois.
    let mut textures: Vec<(&Value, Vec<u8>)> = Vec::new();
    for (piece, image, (w, h)) in &demandees {
        let rgba = decoder_png(&image_b64(image)?, (*w, *h), "La livrée n’a pas la taille de son template.")?;
        textures.push((piece, dds(*w, *h, &rgba, true)?));
    }
    let icone = match demande.get("icone").filter(|v| !v.is_null()) {
        Some(v) => decoder_png(&image_b64(v)?, ICONE, "Icône refusée (256 × 64 attendu).")?,
        None => [128, 128, 128, 255].repeat((ICONE.0 * ICONE.1) as usize),
    };

    let c = code(&nom);
    let tex = |n: &str| format!("tch_livree/{c}/{n}");
    let def = format!("def/vehicle/{cat}/{veh}/paint_job");
    let mut fichiers: Vec<(String, Vec<u8>)> = Vec::new();
    let texture = |fichiers: &mut Vec<(String, Vec<u8>)>, n: &str, octets: Vec<u8>| {
        let (d, t) = (tex(&format!("{n}.dds")), tex(&format!("{n}.tobj")));
        let masque = format!("/{t}");
        fichiers.push((t, tobj(&format!("/{d}"))));
        fichiers.push((d, octets));
        masque
    };

    fichiers.push(("manifest.sii".into(), format!(
        "SiiNunit\n{{\nmod_package: .package_name\n{{\n\tpackage_version: \"1.0\"\n\tdisplay_name: \"{nom}\"\n\tauthor: \"Truck & Coach Hub\"\n\n\tcategory[]: \"paint_job\"\n\tmp_mod_optional: true\n}}\n}}\n").into_bytes()));
    fichiers.push((tex("icone.dds"), dds(ICONE.0, ICONE.1, &icone, false)?));
    fichiers.push((format!("material/ui/accessory/{c}.tobj"), tobj(&format!("/{}", tex("icone.dds")))));
    fichiers.push((format!("material/ui/accessory/{c}.mat"), format!("material: \"ui\"\n{{\n\ttexture: \"{c}.tobj\"\n\ttexture_name: \"texture\"\n}}\n").into_bytes()));
    fichiers.push((format!("{def}/{c}_settings.sui"), format!(
        "\tname: \"{nom}\"\n\tprice: 1\n\tunlock: 0\n\ticon: \"{c}\"\n\tairbrush: true\n\tbase_color: (1, 1, 1)\n").into_bytes()));

    // Livrées en DDS, prises une à une : (pièce, texture) dans l'ordre de la demande.
    let mut textures: Vec<(&Value, Option<Vec<u8>>)> = textures.into_iter().map(|(p, o)| (p, Some(o))).collect();

    // Accessoires à texture propre du véhicule : leur livrée si elle est fournie, sinon un blanc uni partagé.
    let mut surcharges = String::new();
    let mut blanc: Option<String> = None;
    let mut n_acc = 0;
    for (i, p) in pieces.iter().filter(|p| p["sorte"] == "accessoire").enumerate() {
        let Some(acc) = p["acc"].as_str().filter(|a| unite_valide(a)) else { continue };
        let fournie = textures.iter_mut().find(|t| t.0["fichier"] == p["fichier"]).and_then(|t| t.1.take());
        let masque = match fournie {
            Some(o) => { n_acc += 1; texture(&mut fichiers, &format!("a{}", i + 1), o) }
            None => match &blanc {
                Some(b) => b.clone(),
                None => { let b = texture(&mut fichiers, "blanc", dds(16, 16, &[255; 16 * 16 * 4], true)?); blanc = Some(b.clone()); b }
            },
        };
        surcharges.push_str(&format!("
simple_paint_job_data: .ovr{i}
{{
	paint_job_mask: \"{masque}\"
	acc_list[]: \"{acc}\"
}}
"));
    }

    // Une livrée par cabine (même ordre que `suitables`).
    let cabines: Vec<Vec<u8>> = textures.into_iter().filter(|t| t.0["sorte"] == "cabine").filter_map(|t| t.1).collect();
    let n_cabines = cabines.len();
    for (i, (octets, suitable)) in cabines.into_iter().zip(&suitables).enumerate() {
        let id = format!("{c}_{}", i + 1);
        let masque = texture(&mut fichiers, &format!("c{}", i + 1), octets);
        let mut sii = format!("SiiNunit
{{
accessory_paint_job_data: {id}.{veh}.paint_job
{{
@include \"{c}_settings.sui\"
");
        for f in suitable { sii.push_str(&format!("	suitable_for[]: \"{f}\"
")); }
        sii.push_str(&format!("	paint_job_mask: \"{masque}\"
}}
}}
"));
        fichiers.push((format!("{def}/{id}.sii"), sii.into_bytes()));
        if !surcharges.is_empty() {
            fichiers.push((format!("{def}/accessory/{id}.sii"), format!("SiiNunit
{{
{surcharges}}}
").into_bytes()));
        }
    }

    // Nom final réservé (fichier vide créé à neuf) avant l'écriture : rien ne peut l'écraser pendant ; l'archive est
    // écrite sous un nom provisoire puis renommée sur la réservation : jamais de mod à moitié écrit.
    let cible = nom_libre(destination, &format!("{}.scs", nom_de_fichier(&nom)), true)?;
    std::fs::OpenOptions::new().write(true).create_new(true).open(&cible)
        .map_err(|_| "Écriture impossible (dossier protégé, ou fichier du même nom créé à l'instant : réessaie).".to_string())?;
    let provisoire = destination.join(format!(".{c}.scs.part"));
    let fait = ecrire_zip(&provisoire, &fichiers).and_then(|_| {
        if ARRET.load(Ordering::SeqCst) { return Err("Arrêté.".to_string()); }
        std::fs::rename(&provisoire, &cible).map_err(|_| "Écriture impossible (dossier protégé ?).".to_string())
    });
    if let Err(e) = fait {
        let _ = std::fs::remove_file(&provisoire);
        let _ = std::fs::remove_file(&cible);
        return Err(e);
    }
    Ok(json!({ "chemin": cible.to_string_lossy(), "cabines": n_cabines, "accessoires": n_acc }))
}
