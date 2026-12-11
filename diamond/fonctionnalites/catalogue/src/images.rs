//! Images du jeu (emplacements A, B, C du 11 décembre 2026) : icônes des accessoires et des emplacements,
//! logos des marques, bannières, pastilles et icônes du navigateur des DLC, lues **à l'exécution** dans les
//! archives du jeu du joueur et rendues en PNG. Rien n'est copié dans le dépôt ni dans l'installeur ; le cache
//! est dans le dossier de données de l'appli, lié à l'empreinte du jeu installé.
//!
//! Chemin demandé : `material/ui/<dossier permis>/…/nom`, sans extension. Le matériau `nom.mat` donne la
//! texture (`source`) et son effet ; à défaut, `nom.tobj` est lu directement. Formats lus : BGRA, BGRX,
//! RGBA (8 bits), R8, BC1, BC2, BC3 ; textures compressées en GDeflate ([`crate::gdeflate`]).
//! Effet `ui.sdf.rfx` : la texture est un champ de distance (un canal par couche de couleur) : rendue en
//! **masque** (R, V, B = couverture de chaque couche, A = couverture totale), recoloré par l'interface avec
//! ses propres couleurs. Image absente ou illisible : `None` (l'interface garde son affichage actuel).

use std::collections::HashSet;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::hashfs::{Archive, Texture};

/// Dossiers de `material/ui/` permis : A (accessoires, emplacements de l'atelier du jeu), B (logos des
/// marques), C (DLC : bannières, pastilles, icônes des catégories).
pub const DOSSIERS_PERMIS: [&str; 9] = [
    "accessory",
    "truck_config",
    "truck_service",
    "brand_logo",
    "bus_brand_logo",
    "trailer_brand_logo",
    "dlc",
    "dlc_browser",
    "packages",
];
/// Plus grande image rendue (les icônes font 256 × 64, les bannières 350 × 130).
const COTE_MAX: u32 = crate::hashfs::TEXTURE_COTE_MAX;
/// Longueur maximale d'un chemin demandé.
const CHEMIN_MAX: usize = 200;

/// Chemin permis : `material/ui/<dossier permis>/…`, minuscules, chiffres, `_`, `-`, `.` et `/`, sans `..`,
/// sans `//`, sans `/` au début ni à la fin, sans extension `.mat` / `.tobj` (ajoutée ici).
pub fn chemin_valide(chemin: &str) -> bool {
    let Some(reste) = chemin.strip_prefix("material/ui/") else { return false };
    chemin.len() <= CHEMIN_MAX
        && DOSSIERS_PERMIS.iter().any(|d| reste.strip_prefix(d).is_some_and(|r| r.starts_with('/') && r.len() > 1))
        && !chemin.contains("..")
        && !chemin.contains("//")
        && !chemin.ends_with('/')
        && !chemin.ends_with(".mat")
        && !chemin.ends_with(".tobj")
        && chemin.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, b'_' | b'-' | b'.' | b'/'))
}

/// Une image rendue en PNG.
#[derive(Clone, Debug, PartialEq)]
pub struct ImagePng {
    pub png: Vec<u8>,
    pub largeur: u32,
    pub hauteur: u32,
    /// Masque à recolorer (champ de distance) : R, V, B = couches, A = couverture.
    pub masque: bool,
}

/// Archives du jeu qui portent des images de l'interface, dans l'ordre du jeu : `base*.scs` puis les DLC par
/// nom ; la dernière qui a un fichier l'emporte. `base_map`, `base_cfg`, `def`, `locale`… n'en ont pas.
fn archives_d_images(dossier_jeu: &Path) -> Result<Vec<(String, PathBuf)>, String> {
    let mut noms: Vec<(String, PathBuf)> = std::fs::read_dir(dossier_jeu)
        .map_err(|e| format!("dossier du jeu illisible : {e}"))?
        .flatten()
        .filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false))
        .map(|e| (e.file_name().to_string_lossy().to_lowercase(), e.path()))
        .filter(|(n, _)| matches!(n.as_str(), "base.scs" | "base_vehicle.scs" | "base_share.scs") || (n.starts_with("dlc_") && n.ends_with(".scs")))
        .collect();
    noms.sort_by(|a, b| (a.0.starts_with("dlc_"), &a.0).cmp(&(b.0.starts_with("dlc_"), &b.0)));
    Ok(noms)
}

/// Archives d'images ouvertes (en lecture seule), pour lire plusieurs images de suite.
pub struct ImagesDuJeu {
    archives: Vec<(String, Archive)>,
    /// Archives qui n'ont pas pu être ouvertes : `(nom, erreur)`.
    pub illisibles: Vec<(String, String)>,
}

/// Matériau d'interface : texture et effet.
#[derive(Debug, PartialEq)]
struct Materiau {
    texture: String,
    sdf: bool,
}

/// Lit un matériau `.mat` (texte) : `effect : "ui.sdf.rfx" { … texture : "texture" { source : "x.tobj" } }`,
/// ou l'ancienne forme `material : "ui" { texture : "x.tobj" }`. Chemin relatif au dossier du matériau.
fn lire_materiau(texte: &str, dossier: &str) -> Option<Materiau> {
    let mut sdf = false;
    let mut texture = None;
    for ligne in texte.lines() {
        let Some((cle, valeur)) = ligne.split_once(':') else { continue };
        let cle = cle.trim();
        let valeur = valeur.trim().trim_end_matches('{').trim().trim_matches('"');
        if cle == "effect" || cle == "material" {
            sdf = valeur.contains(".sdf");
        } else if (cle == "source" || cle == "texture") && valeur.ends_with(".tobj") && texture.is_none() {
            texture = Some(match valeur.strip_prefix('/') {
                Some(absolu) => absolu.to_string(),
                None => format!("{dossier}/{valeur}"),
            });
        }
    }
    let texture = texture?;
    (!texture.contains("..")).then_some(Materiau { texture, sdf })
}

impl ImagesDuJeu {
    /// Ouvre les archives d'images de `dossier_jeu` ; une archive illisible est notée et sautée. Seules les
    /// entrées des dossiers permis restent en mémoire (relevées dans les listes de l'archive) ; une archive qui
    /// n'en a pas est refermée.
    pub fn ouvrir(dossier_jeu: &Path) -> Result<ImagesDuJeu, String> {
        let mut archives = Vec::new();
        let mut illisibles = Vec::new();
        for (nom, chemin) in archives_d_images(dossier_jeu)? {
            let mut a = match Archive::ouvrir(&chemin) {
                Ok(a) => a,
                Err(e) => {
                    illisibles.push((nom, e));
                    continue;
                }
            };
            let mut fichiers: Vec<String> = Vec::new();
            let mut a_voir: Vec<String> = DOSSIERS_PERMIS.iter().map(|d| format!("material/ui/{d}")).collect();
            while let Some(dossier) = a_voir.pop() {
                match a.lister(&dossier) {
                    Ok(Some(noms)) => {
                        for n in noms {
                            match n.strip_prefix('/') {
                                Some(sous) => a_voir.push(format!("{dossier}/{sous}")),
                                None => fichiers.push(format!("{dossier}/{n}")),
                            }
                        }
                    }
                    Ok(None) => {}
                    Err(e) => illisibles.push((format!("{nom}:{dossier}"), e)),
                }
            }
            if !fichiers.is_empty() {
                a.retenir(fichiers.iter().map(String::as_str));
                archives.push((nom, a));
            }
        }
        Ok(ImagesDuJeu { archives, illisibles })
    }

    /// Entrées gardées en mémoire (toutes archives).
    pub fn entrees_gardees(&self) -> usize {
        self.archives.iter().map(|(_, a)| a.nombre_d_entrees()).sum()
    }

    /// Dernière archive (dans l'ordre du jeu) qui a `chemin`.
    fn archive_de(&mut self, chemin: &str) -> Option<&mut Archive> {
        self.archives.iter_mut().rev().map(|(_, a)| a).find(|a| a.existe(chemin))
    }

    /// Image `chemin` (voir [`chemin_valide`]) en PNG ; `Ok(None)` si le jeu ne l'a pas ; erreur si elle est
    /// illisible (format non pris en charge, données abîmées) ou si le chemin est refusé.
    pub fn png(&mut self, chemin: &str) -> Result<Option<ImagePng>, String> {
        if !chemin_valide(chemin) {
            return Err("chemin refusé".into());
        }
        let mat = format!("{chemin}.mat");
        let materiau = match self.archive_de(&mat) {
            Some(a) => {
                if a.taille(&mat).is_some_and(|t| t > crate::accessoires::FICHIER_MAX) {
                    return Err(format!("{mat} : fichier trop gros"));
                }
                let octets = a.lire(&mat)?.unwrap_or_default();
                let dossier = chemin.rsplit_once('/').map(|(d, _)| d).unwrap_or("");
                Some(lire_materiau(&String::from_utf8_lossy(&octets), dossier).ok_or_else(|| format!("{mat} : matériau sans texture"))?)
            }
            None => None,
        };
        let (tobj, sdf) = match materiau {
            Some(m) => (m.texture, m.sdf),
            None => (format!("{chemin}.tobj"), false),
        };
        let Some(archive) = self.archive_de(&tobj) else { return Ok(None) };
        let Some(texture) = archive.lire_texture(&tobj)? else {
            return Err(format!("{tobj} : pas une texture"));
        };
        rendre(&texture, sdf).map(Some).map_err(|e| format!("{tobj} : {e}"))
    }
}

/// Texture vers PNG (`sdf` : champ de distance rendu en masque).
pub fn rendre(t: &Texture, sdf: bool) -> Result<ImagePng, String> {
    let rgba = vers_rgba(t)?;
    let (rgba, masque) = if sdf { (masque_sdf(&rgba, t.format), true) } else { (rgba, false) };
    Ok(ImagePng { png: png(t.largeur, t.hauteur, &rgba), largeur: t.largeur, hauteur: t.hauteur, masque })
}

/// Couverture d'un pixel de champ de distance (bord à 0,5 ; un pixel de fondu environ).
fn couverture(v: u8) -> u8 {
    let x = (v as f32 / 255.0 - 0.5) * 4.0 + 0.5;
    (x.clamp(0.0, 1.0) * 255.0).round() as u8
}

/// Champ de distance → masque : une couche par canal (R, V, B), recolorées par l'interface (R : couleur principale) ;
/// un seul canal (R8, logos des marques) donne la seule couche R.
fn masque_sdf(rgba: &[u8], format: u8) -> Vec<u8> {
    let un_canal = matches!(format, 61);
    let mut sortie = Vec::with_capacity(rgba.len());
    for p in rgba.chunks_exact(4) {
        if un_canal {
            let a = couverture(p[0]);
            sortie.extend_from_slice(&[255, 0, 0, a]);
        } else {
            let (r, v, b) = (couverture(p[0]), couverture(p[1]), couverture(p[2]));
            sortie.extend_from_slice(&[r, v, b, r.max(v).max(b)]);
        }
    }
    sortie
}

/// Format DXGI : octets par pixel (non compressé) ou par bloc 4 × 4 (compressé).
fn taille_format(format: u8) -> Option<(u32, bool)> {
    match format {
        28 | 29 | 87 | 88 | 91 | 93 => Some((4, false)),
        61 => Some((1, false)),
        71 | 72 => Some((8, true)),
        74 | 75 | 77 | 78 => Some((16, true)),
        _ => None,
    }
}

fn aligner(n: u32, a: u32) -> u32 {
    let a = a.max(1);
    n.div_ceil(a) * a
}

/// Surface de la plus grande mip en RGBA 8 bits (sRGB tel quel, comme le jeu le range).
pub fn vers_rgba(t: &Texture) -> Result<Vec<u8>, String> {
    let (w, h) = (t.largeur, t.hauteur);
    if w == 0 || h == 0 || w > COTE_MAX || h > COTE_MAX {
        return Err(format!("taille {w} × {h} non prise en charge"));
    }
    if t.cube {
        return Err("texture cube non prise en charge".into());
    }
    let (taille, bloc) = taille_format(t.format).ok_or_else(|| format!("format DXGI {} non pris en charge", t.format))?;
    let (colonnes, lignes) = if bloc { (w.div_ceil(4), h.div_ceil(4)) } else { (w, h) };
    let octets_ligne = colonnes * taille;
    let pas = aligner(octets_ligne, t.alignement_ligne);
    let besoin = (pas as usize) * (lignes as usize - 1) + octets_ligne as usize;
    if t.octets.len() < besoin {
        return Err("données de la texture trop courtes".into());
    }
    let mut rgba = vec![0u8; (w * h * 4) as usize];
    for y in 0..lignes {
        let ligne = &t.octets[(y * pas) as usize..(y * pas + octets_ligne) as usize];
        if !bloc {
            for x in 0..w as usize {
                let p = &ligne[x * taille as usize..(x + 1) * taille as usize];
                let px = match t.format {
                    28 | 29 => [p[0], p[1], p[2], p[3]],
                    87 | 91 => [p[2], p[1], p[0], p[3]],
                    88 | 93 => [p[2], p[1], p[0], 255],
                    _ => [p[0], p[0], p[0], 255], // R8 : niveau de gris (ou champ de distance)
                };
                let o = ((y * w) as usize + x) * 4;
                rgba[o..o + 4].copy_from_slice(&px);
            }
            continue;
        }
        for bx in 0..colonnes {
            let b = &ligne[(bx * taille) as usize..((bx + 1) * taille) as usize];
            let pixels = match t.format {
                71 | 72 => bloc_bc1(b, true),
                74 | 75 => {
                    let mut p = bloc_bc1(&b[8..], false);
                    for (i, px) in p.iter_mut().enumerate() {
                        let a = (b[i / 2] >> ((i % 2) * 4)) & 0xf;
                        px[3] = a * 17;
                    }
                    p
                }
                _ => {
                    let mut p = bloc_bc1(&b[8..], false);
                    let alphas = alphas_bc3(b);
                    for (px, a) in p.iter_mut().zip(alphas) {
                        px[3] = a;
                    }
                    p
                }
            };
            for (i, px) in pixels.iter().enumerate() {
                let (x, yy) = (bx * 4 + (i as u32 % 4), y * 4 + (i as u32 / 4));
                if x < w && yy < h {
                    let o = ((yy * w + x) * 4) as usize;
                    rgba[o..o + 4].copy_from_slice(px);
                }
            }
        }
    }
    Ok(rgba)
}

fn rgb565(c: u16) -> [u8; 3] {
    let (r, g, b) = ((c >> 11) & 31, (c >> 5) & 63, c & 31);
    [((r << 3) | (r >> 2)) as u8, ((g << 2) | (g >> 4)) as u8, ((b << 3) | (b >> 2)) as u8]
}

/// Bloc de couleur BC1 (8 octets) → 16 pixels ; `transparence` : mode trois couleurs + transparent permis.
fn bloc_bc1(b: &[u8], transparence: bool) -> [[u8; 4]; 16] {
    let (c0, c1) = (u16::from_le_bytes([b[0], b[1]]), u16::from_le_bytes([b[2], b[3]]));
    let (a, z) = (rgb565(c0), rgb565(c1));
    let mix = |p: u16, q: u16, d: u16| -> [u8; 4] {
        let f = |i: usize| ((a[i] as u16 * p + z[i] as u16 * q) / d) as u8;
        [f(0), f(1), f(2), 255]
    };
    let couleurs = if c0 > c1 || !transparence {
        [[a[0], a[1], a[2], 255], [z[0], z[1], z[2], 255], mix(2, 1, 3), mix(1, 2, 3)]
    } else {
        [[a[0], a[1], a[2], 255], [z[0], z[1], z[2], 255], mix(1, 1, 2), [0, 0, 0, 0]]
    };
    let indices = u32::from_le_bytes([b[4], b[5], b[6], b[7]]);
    std::array::from_fn(|i| couleurs[((indices >> (2 * i)) & 3) as usize])
}

/// Bloc d'alpha BC3 (8 octets) → 16 valeurs.
fn alphas_bc3(b: &[u8]) -> [u8; 16] {
    let (a0, a1) = (b[0] as u32, b[1] as u32);
    let mut v = [0u32; 8];
    v[0] = a0;
    v[1] = a1;
    if a0 > a1 {
        for i in 1..7 {
            v[i + 1] = ((7 - i as u32) * a0 + i as u32 * a1) / 7;
        }
    } else {
        for i in 1..5 {
            v[i + 1] = ((5 - i as u32) * a0 + i as u32 * a1) / 5;
        }
        v[6] = 0;
        v[7] = 255;
    }
    let mut bits = 0u64;
    for (k, o) in b[2..8].iter().enumerate() {
        bits |= (*o as u64) << (8 * k);
    }
    std::array::from_fn(|i| v[((bits >> (3 * i)) & 7) as usize] as u8)
}

fn crc32(octets: &[u8]) -> u32 {
    let mut crc = 0xffff_ffffu32;
    for &o in octets {
        crc ^= o as u32;
        for _ in 0..8 {
            crc = if crc & 1 != 0 { (crc >> 1) ^ 0xedb8_8320 } else { crc >> 1 };
        }
    }
    !crc
}

/// Encode une image RGBA 8 bits en PNG (lignes sans filtre, zlib).
pub fn png(largeur: u32, hauteur: u32, rgba: &[u8]) -> Vec<u8> {
    let mut brut = Vec::with_capacity(rgba.len() + hauteur as usize);
    for ligne in rgba.chunks_exact(largeur as usize * 4) {
        brut.push(0);
        brut.extend_from_slice(ligne);
    }
    let mut z = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
    let _ = z.write_all(&brut);
    let donnees = z.finish().unwrap_or_default();
    let mut sortie = b"\x89PNG\r\n\x1a\n".to_vec();
    let mut morceau = |genre: &[u8; 4], contenu: &[u8]| {
        sortie.extend_from_slice(&(contenu.len() as u32).to_be_bytes());
        let debut = sortie.len();
        sortie.extend_from_slice(genre);
        sortie.extend_from_slice(contenu);
        let crc = crc32(&sortie[debut..]);
        sortie.extend_from_slice(&crc.to_be_bytes());
    };
    let mut tete = Vec::with_capacity(13);
    tete.extend_from_slice(&largeur.to_be_bytes());
    tete.extend_from_slice(&hauteur.to_be_bytes());
    tete.extend_from_slice(&[8, 6, 0, 0, 0]); // 8 bits, RGBA, deflate, sans filtre adaptatif, sans entrelacement
    morceau(b"IHDR", &tete);
    morceau(b"IDAT", &donnees);
    morceau(b"IEND", &[]);
    sortie
}

/// Nom de fichier sûr pour un chemin permis.
fn nom_de_fichier(chemin: &str) -> String {
    chemin.trim_start_matches("material/ui/").replace('/', "~")
}

struct Ouvert {
    dossier_jeu: PathBuf,
    empreinte: String,
    verifiee: Instant,
    images: Option<ImagesDuJeu>,
    /// Images absentes ou illisibles pendant cette session (aussi notées sur le disque si absentes).
    sans_image: HashSet<String>,
}

/// Délai avant de recalculer l'empreinte du jeu (mise à jour du jeu pendant que l'appli tourne).
const VERIFICATION: Duration = Duration::from_secs(60);

/// Cache des images : `<dossier>/<jeu>/<empreinte du jeu>/<chemin>.png` (`.masque.png` pour un masque,
/// `.absente` pour une image que le jeu n'a pas). Un autre jeu installé (empreinte changée) : l'ancien
/// dossier est effacé. Archives ouvertes seulement quand une image n'est pas encore dans le cache.
pub struct CacheImages {
    dossier: PathBuf,
    ouverts: Mutex<Vec<(String, Ouvert)>>,
}

impl CacheImages {
    /// `dossier` : dossier de données de l'appli réservé aux images (créé au premier écrit).
    pub fn new(dossier: PathBuf) -> Self {
        CacheImages { dossier, ouverts: Mutex::new(Vec::new()) }
    }

    /// Image `chemin` du jeu `jeu` (`ets2`, `ats`) installé dans `dossier_jeu` ; `Ok(None)` : pas d'image
    /// (absente ou illisible : l'interface garde son affichage) ; erreur : chemin refusé, jeu illisible.
    pub fn png(&self, jeu: &str, dossier_jeu: &Path, chemin: &str) -> Result<Option<ImagePng>, String> {
        if !chemin_valide(chemin) {
            return Err("chemin refusé".into());
        }
        if !jeu.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit()) || jeu.is_empty() {
            return Err("jeu refusé".into());
        }
        let mut ouverts = self.ouverts.lock().unwrap_or_else(|e| e.into_inner());
        let index = match ouverts.iter().position(|(j, _)| j == jeu) {
            Some(i) => i,
            None => {
                ouverts.push((jeu.to_string(), Ouvert {
                    dossier_jeu: dossier_jeu.to_path_buf(),
                    empreinte: String::new(),
                    verifiee: Instant::now(),
                    images: None,
                    sans_image: HashSet::new(),
                }));
                ouverts.len() - 1
            }
        };
        let o = &mut ouverts[index].1;
        if o.dossier_jeu != dossier_jeu || o.verifiee.elapsed() >= VERIFICATION || o.empreinte.is_empty() {
            let empreinte = crate::cache::empreinte_du_jeu(dossier_jeu)?;
            if empreinte != o.empreinte || o.dossier_jeu != dossier_jeu {
                o.images = None;
                o.sans_image.clear();
                o.empreinte = empreinte;
                o.dossier_jeu = dossier_jeu.to_path_buf();
                self.nettoyer(jeu, &o.empreinte);
            }
            o.verifiee = Instant::now();
        }
        if o.sans_image.contains(chemin) {
            return Ok(None);
        }
        let dossier = self.dossier.join(jeu).join(&o.empreinte);
        let nom = nom_de_fichier(chemin);
        let (fichier, fichier_masque, fichier_absente) =
            (dossier.join(format!("{nom}.png")), dossier.join(format!("{nom}.masque.png")), dossier.join(format!("{nom}.absente")));
        for (f, masque) in [(&fichier, false), (&fichier_masque, true)] {
            if let Ok(octets) = std::fs::read(f) {
                if let Some((largeur, hauteur)) = taille_png(&octets) {
                    return Ok(Some(ImagePng { png: octets, largeur, hauteur, masque }));
                }
            }
        }
        if fichier_absente.exists() {
            o.sans_image.insert(chemin.to_string());
            return Ok(None);
        }
        if o.images.is_none() {
            o.images = Some(ImagesDuJeu::ouvrir(dossier_jeu)?);
        }
        let images = o.images.as_mut().expect("archives ouvertes");
        match images.png(chemin) {
            Ok(Some(image)) => {
                let cible = if image.masque { &fichier_masque } else { &fichier };
                let provisoire = cible.with_extension("tmp");
                let _ = std::fs::create_dir_all(&dossier)
                    .and_then(|_| std::fs::write(&provisoire, &image.png))
                    .and_then(|_| std::fs::rename(&provisoire, cible));
                Ok(Some(image))
            }
            Ok(None) => {
                // absente de ce jeu : notée sur le disque (relue tant que le jeu ne change pas)
                o.sans_image.insert(chemin.to_string());
                let _ = std::fs::create_dir_all(&dossier).and_then(|_| std::fs::write(&fichier_absente, b""));
                Ok(None)
            }
            Err(_) => {
                // illisible : rien sur le disque (une version suivante de l'appli saura peut-être la lire)
                o.sans_image.insert(chemin.to_string());
                Ok(None)
            }
        }
    }

    /// Ferme les archives ouvertes (elles pèsent quelques dizaines de Mo) ; le cache reste.
    pub fn fermer_archives(&self) {
        let mut ouverts = self.ouverts.lock().unwrap_or_else(|e| e.into_inner());
        for (_, o) in ouverts.iter_mut() {
            o.images = None;
        }
    }

    /// Efface les dossiers d'un ancien état du jeu `jeu`.
    fn nettoyer(&self, jeu: &str, garde: &str) {
        for e in std::fs::read_dir(self.dossier.join(jeu)).into_iter().flatten().flatten() {
            let nom = e.file_name().to_string_lossy().into_owned();
            if nom != garde && nom.len() == 16 && nom.bytes().all(|c| c.is_ascii_hexdigit()) {
                let _ = std::fs::remove_dir_all(e.path());
            }
        }
    }
}

/// Largeur et hauteur d'un PNG (en-tête vérifié), sinon `None`.
fn taille_png(octets: &[u8]) -> Option<(u32, u32)> {
    if octets.len() < 33 || &octets[..8] != b"\x89PNG\r\n\x1a\n" || &octets[12..16] != b"IHDR" {
        return None;
    }
    Some((u32::from_be_bytes(octets[16..20].try_into().ok()?), u32::from_be_bytes(octets[20..24].try_into().ok()?)))
}
