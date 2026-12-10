//! Lecteur des archives `.scs` du jeu (format HashFS version 2), en lecture seule.
//!
//! En-tête (petit-boutiste) : « SCS# », version (u16 = 2), sel (u16, 0 seulement), méthode « CITY »,
//! nombre d'entrées, taille compressée de la table des entrées, nombre de mots de métadonnées,
//! taille compressée de leur table, position des deux tables (u64).
//! Entrée (16 octets) : empreinte CityHash64 du chemin, index et nombre de métadonnées, drapeaux
//! (bit 0 : dossier). Métadonnée (u32) : index de ses données (24 bits) et type (8 bits) ;
//! types 128 (fichier) et 129 (dossier) : taille compressée (28 bits) + compression (4 bits),
//! taille, réservé, position en blocs de 16 octets.
//! Contenu d'un dossier : nombre de noms (u32), longueur de chaque nom (u8), puis les noms ;
//! un sous-dossier commence par « / ».

use std::collections::HashMap;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

use crate::cityhash::city_hash64;

/// Plus gros fichier lu en mémoire (les définitions du jeu font quelques Mo au plus).
pub const TAILLE_MAX: u32 = 64 * 1024 * 1024;
/// Plus grosses tables acceptées (décembre 2026 : 4,6 Mo au plus, dans `base.scs` d'ETS2).
const TABLE_MAX: u32 = 32 * 1024 * 1024;
/// Taux de compression maximal accepté (vrais fichiers : moins de 20) : une « bombe » zlib est refusée
/// avant d'être décompressée.
const TAUX_MAX: usize = 200;

const TYPE_FICHIER: u8 = 128;
const TYPE_DOSSIER: u8 = 129;

#[derive(Clone, Copy, Debug)]
struct Donnees {
    position: u64,
    taille_compressee: u32,
    taille: u32,
    compression: u8,
}

#[derive(Clone, Copy, Debug)]
struct Entree {
    dossier: bool,
    donnees: Option<Donnees>,
}

/// Une archive `.scs` ouverte en lecture seule.
pub struct Archive {
    fichier: File,
    longueur: u64,
    entrees: HashMap<u64, Entree>,
}

fn u16_a(b: &[u8], i: usize) -> u16 {
    u16::from_le_bytes([b[i], b[i + 1]])
}
fn u32_a(b: &[u8], i: usize) -> u32 {
    u32::from_le_bytes(b[i..i + 4].try_into().unwrap())
}
fn u64_a(b: &[u8], i: usize) -> u64 {
    u64::from_le_bytes(b[i..i + 8].try_into().unwrap())
}

fn decompresser(brut: &[u8], taille_attendue: usize) -> Result<Vec<u8>, String> {
    if taille_attendue > brut.len().saturating_mul(TAUX_MAX).saturating_add(4096) {
        return Err("taux de compression invraisemblable".into());
    }
    let mut sortie = Vec::new();
    flate2::read::ZlibDecoder::new(brut)
        .take(taille_attendue as u64 + 1)
        .read_to_end(&mut sortie)
        .map_err(|e| format!("données compressées illisibles : {e}"))?;
    if sortie.len() != taille_attendue {
        return Err("taille décompressée inattendue".into());
    }
    Ok(sortie)
}

/// Chemin tel que le jeu le range : sans « / » au début ni à la fin.
fn normaliser(chemin: &str) -> &str {
    chemin.trim_matches('/')
}

impl Archive {
    pub fn ouvrir(chemin: &Path) -> Result<Archive, String> {
        let mut fichier = File::open(chemin).map_err(|e| format!("ouverture impossible : {e}"))?;
        let longueur = fichier.metadata().map_err(|e| e.to_string())?.len();
        let mut tete = [0u8; 53];
        fichier.read_exact(&mut tete).map_err(|_| "archive trop courte".to_string())?;
        if &tete[0..4] != b"SCS#" {
            return Err("pas une archive du jeu (SCS#)".into());
        }
        let version = u16_a(&tete, 4);
        if version != 2 {
            return Err(format!("archive version {version} non prise en charge"));
        }
        if u16_a(&tete, 6) != 0 {
            return Err("archive salée non prise en charge".into()); // les empreintes y seraient différentes
        }
        if &tete[8..12] != b"CITY" {
            return Err("méthode d'empreinte inconnue".into());
        }
        let nb_entrees = u32_a(&tete, 12);
        let taille_entrees = u32_a(&tete, 16);
        let nb_meta = u32_a(&tete, 20);
        let taille_meta = u32_a(&tete, 24);
        let debut_entrees = u64_a(&tete, 28);
        let debut_meta = u64_a(&tete, 36);
        let octets_entrees = nb_entrees.checked_mul(16).filter(|t| *t <= TABLE_MAX);
        let octets_meta = nb_meta.checked_mul(4).filter(|t| *t <= TABLE_MAX);
        let (Some(octets_entrees), Some(octets_meta)) = (octets_entrees, octets_meta) else {
            return Err("tables trop grandes".into());
        };
        let lire_table = |f: &mut File, debut: u64, taille: u32, attendu: u32| -> Result<Vec<u8>, String> {
            if taille > TABLE_MAX || debut.saturating_add(taille as u64) > longueur {
                return Err("table hors de l'archive".into());
            }
            f.seek(SeekFrom::Start(debut)).map_err(|e| e.to_string())?;
            let mut brut = vec![0u8; taille as usize];
            f.read_exact(&mut brut).map_err(|e| e.to_string())?;
            decompresser(&brut, attendu as usize)
        };
        let table = lire_table(&mut fichier, debut_entrees, taille_entrees, octets_entrees)?;
        let meta = lire_table(&mut fichier, debut_meta, taille_meta, octets_meta)?;
        let mot = |i: usize| -> Option<u32> {
            let o = i.checked_mul(4)?;
            meta.get(o..o.checked_add(4)?).map(|b| u32_a(b, 0))
        };

        let mut entrees = HashMap::with_capacity(table.len() / 16);
        for e in table.chunks_exact(16) {
            let empreinte = u64_a(e, 0);
            let index = u32_a(e, 8) as usize;
            let nombre = u16_a(e, 12) as usize;
            let drapeaux = u16_a(e, 14);
            let mut donnees = None;
            for j in 0..nombre {
                let Some(m) = mot(index + j) else { break };
                let genre = (m >> 24) as u8;
                if genre != TYPE_FICHIER && genre != TYPE_DOSSIER {
                    continue; // textures et autres : pas utiles au catalogue
                }
                let d = (m & 0x00ff_ffff) as usize;
                let (Some(a), Some(taille), Some(position)) = (mot(d), mot(d + 1), mot(d + 3)) else {
                    break;
                };
                donnees = Some(Donnees {
                    position: position as u64 * 16,
                    taille_compressee: a & 0x0fff_ffff,
                    taille,
                    compression: (a >> 28) as u8,
                });
                break;
            }
            entrees.insert(empreinte, Entree { dossier: drapeaux & 1 == 1, donnees });
        }
        Ok(Archive { fichier, longueur, entrees })
    }

    pub fn nombre_d_entrees(&self) -> usize {
        self.entrees.len()
    }

    pub fn existe(&self, chemin: &str) -> bool {
        self.entrees.contains_key(&city_hash64(normaliser(chemin).as_bytes()))
    }

    /// Taille d'un fichier une fois lu, sans le lire (pour refuser un fichier trop gros avant).
    pub fn taille(&self, chemin: &str) -> Option<u32> {
        let e = self.entrees.get(&city_hash64(normaliser(chemin).as_bytes()))?;
        e.donnees.filter(|_| !e.dossier).map(|d| d.taille)
    }

    fn lire_entree(&mut self, chemin: &str, dossier: bool) -> Result<Option<Vec<u8>>, String> {
        let Some(e) = self.entrees.get(&city_hash64(normaliser(chemin).as_bytes())).copied() else {
            return Ok(None);
        };
        if e.dossier != dossier {
            return Ok(None);
        }
        let Some(d) = e.donnees else {
            return Err(format!("{chemin} : format non pris en charge (texture ou autre)"));
        };
        if d.taille > TAILLE_MAX || d.taille_compressee > TAILLE_MAX {
            return Err(format!("{chemin} : fichier trop gros"));
        }
        if d.position.saturating_add(d.taille_compressee as u64) > self.longueur {
            return Err(format!("{chemin} : hors de l'archive"));
        }
        self.fichier.seek(SeekFrom::Start(d.position)).map_err(|e| e.to_string())?;
        let mut brut = vec![0u8; d.taille_compressee as usize];
        self.fichier.read_exact(&mut brut).map_err(|_| format!("{chemin} : hors de l'archive"))?;
        match d.compression {
            0 if d.taille == d.taille_compressee => Ok(Some(brut)),
            0 => Err(format!("{chemin} : tailles incohérentes")),
            1 => decompresser(&brut, d.taille as usize).map(Some).map_err(|e| format!("{chemin} : {e}")),
            c => Err(format!("{chemin} : compression {c} non prise en charge")),
        }
    }

    /// Contenu d'un fichier, ou `None` s'il n'est pas dans l'archive. Le chemin est cherché tel quel :
    /// le jeu range ses chemins en minuscules. Erreur pour un format que ce lecteur ne sait pas lire
    /// (textures `.dds` de HashFS v2).
    pub fn lire(&mut self, chemin: &str) -> Result<Option<Vec<u8>>, String> {
        self.lire_entree(chemin, false)
    }

    /// Noms rangés dans un dossier (« / » devant les sous-dossiers), ou `None` s'il n'existe pas.
    pub fn lister(&mut self, dossier: &str) -> Result<Option<Vec<String>>, String> {
        let Some(b) = self.lire_entree(dossier, true)? else { return Ok(None) };
        let erreur = || format!("{dossier} : liste illisible");
        let n = b.get(0..4).map(|x| u32_a(x, 0) as usize).ok_or_else(erreur)?;
        let longueurs = b.get(4..4usize.checked_add(n).ok_or_else(erreur)?).ok_or_else(erreur)?;
        let mut pos = 4 + n;
        let mut noms = Vec::with_capacity(n);
        for &l in longueurs {
            let nom = b.get(pos..pos + l as usize).ok_or_else(erreur)?;
            noms.push(String::from_utf8_lossy(nom).into_owned());
            pos += l as usize;
        }
        Ok(Some(noms))
    }
}
