//! Décodeur GDeflate (compression 3 des archives HashFS v2 : textures du jeu), écrit pour Diamond.
//!
//! Écrit d'après la description publique du format : `GDeflate/README.md` et `TileStream.h` de Microsoft
//! DirectStorage (Apache-2.0), et l'ordre de lecture des bits du décodeur de référence (libdeflate de NVIDIA,
//! MIT / Apache-2.0). Aucun code n'est recopié ; aucun code GPL n'a servi.
//!
//! Flux : en-tête de 8 octets (identifiant 4, `!4`, nombre de tuiles, taille de la dernière tuile), puis un
//! décalage (u32) par tuile — le premier donne la taille compressée de la dernière tuile —, puis les tuiles.
//! Une tuile = 64 Kio au plus une fois décompressée, au format « deflate64 » (copies jusqu'à 65 538 octets
//! et 64 Kio en arrière) dont les bits sont répartis sur 32 sous-flux :
//! - chaque sous-flux a sa réserve de bits (64 bits) ; elle est complétée de 32 bits lus à la suite du flux
//!   dès qu'elle en a moins de 32, au moment où l'on passe au sous-flux suivant ;
//! - en-tête des blocs (3 bits, puis 14 bits des blocs dynamiques) : sous-flux 0 ; longueurs du précode :
//!   3 bits par sous-flux, à tour de rôle ; longueurs des codes : un symbole du précode (et ses bits en plus)
//!   par sous-flux, à tour de rôle ;
//! - données : un tour = un symbole par sous-flux ; un sous-flux qui lit une longueur de copie lit sa
//!   distance au tour suivant (la place est réservée dans la sortie dès la longueur) ; le symbole 256 finit
//!   le bloc, puis un dernier tour termine les copies en attente ;
//! - bloc stocké : longueur sur 16 bits (sous-flux 0), puis un octet par sous-flux, à tour de rôle.

const SOUS_FLUX: usize = 32;
/// Taille d'une tuile décompressée.
pub const TUILE: usize = 65_536;
/// Identifiant du format dans l'en-tête.
const ID_GDEFLATE: u8 = 4;

/// Longueurs de copie : base et bits en plus (symboles 257 à 287 ; 285 à 287 : deflate64).
const LONGUEURS: [(u32, u32); 31] = [
    (3, 0), (4, 0), (5, 0), (6, 0), (7, 0), (8, 0), (9, 0), (10, 0), (11, 1), (13, 1), (15, 1), (17, 1),
    (19, 2), (23, 2), (27, 2), (31, 2), (35, 3), (43, 3), (51, 3), (59, 3), (67, 4), (83, 4), (99, 4),
    (115, 4), (131, 5), (163, 5), (195, 5), (227, 5), (3, 16), (3, 16), (3, 16),
];
/// Distances : base et bits en plus (symboles 0 à 31 ; 30 et 31 : deflate64).
const DISTANCES: [(u32, u32); 32] = [
    (1, 0), (2, 0), (3, 0), (4, 0), (5, 1), (7, 1), (9, 2), (13, 2), (17, 3), (25, 3), (33, 4), (49, 4),
    (65, 5), (97, 5), (129, 6), (193, 6), (257, 7), (385, 7), (513, 8), (769, 8), (1025, 9), (1537, 9),
    (2049, 10), (3073, 10), (4097, 11), (6145, 11), (8193, 12), (12289, 12), (16385, 13), (24577, 13),
    (32769, 14), (49153, 14),
];
const ORDRE_PRECODE: [usize; 19] = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/// Code de Huffman canonique : nombre de codes par longueur et symboles rangés par code.
struct Huffman {
    nombre: [u16; 16],
    symboles: Vec<u16>,
}

impl Huffman {
    fn new(longueurs: &[u8]) -> Result<Huffman, String> {
        let mut nombre = [0u16; 16];
        for &l in longueurs {
            nombre[l as usize] += 1;
        }
        nombre[0] = 0;
        // code trop rempli : refusé (un code incomplet reste permis, comme dans deflate)
        let mut reste: i32 = 1;
        for n in nombre.iter().skip(1) {
            reste = reste * 2 - *n as i32;
            if reste < 0 {
                return Err("code de Huffman trop rempli".into());
            }
        }
        let mut debut = [0u16; 16];
        for l in 1..16 {
            debut[l] = debut[l - 1] + nombre[l - 1];
        }
        let mut symboles = vec![0u16; longueurs.len()];
        for (s, &l) in longueurs.iter().enumerate() {
            if l != 0 {
                symboles[debut[l as usize] as usize] = s as u16;
                debut[l as usize] += 1;
            }
        }
        Ok(Huffman { nombre, symboles })
    }
}

struct Flux<'a> {
    entree: &'a [u8],
    pos: usize,
    reserve: [u64; SOUS_FLUX],
    bits: [u32; SOUS_FLUX],
    courant: usize,
}

impl<'a> Flux<'a> {
    fn new(entree: &'a [u8]) -> Flux<'a> {
        let mut f = Flux { entree, pos: 0, reserve: [0; SOUS_FLUX], bits: [0; SOUS_FLUX], courant: 0 };
        for _ in 0..SOUS_FLUX {
            f.suivant();
        }
        f
    }

    /// Complète la réserve du sous-flux courant (au-delà de la fin du flux : des zéros, comme le remplissage).
    fn completer(&mut self) {
        let i = self.courant;
        if self.bits[i] < 32 {
            let mut mot = [0u8; 4];
            for (k, o) in mot.iter_mut().enumerate() {
                *o = self.entree.get(self.pos + k).copied().unwrap_or(0);
            }
            self.reserve[i] |= (u32::from_le_bytes(mot) as u64) << self.bits[i];
            self.pos += 4;
            self.bits[i] += 32;
        }
    }

    /// Complète le sous-flux courant puis passe au suivant.
    fn suivant(&mut self) {
        self.completer();
        self.courant = (self.courant + 1) % SOUS_FLUX;
    }

    fn lire(&mut self, n: u32) -> Result<u32, String> {
        if n == 0 {
            return Ok(0);
        }
        let i = self.courant;
        if self.bits[i] < n {
            return Err("flux GDeflate trop court".into());
        }
        let v = (self.reserve[i] & ((1u64 << n) - 1)) as u32;
        self.reserve[i] >>= n;
        self.bits[i] -= n;
        Ok(v)
    }

    fn symbole(&mut self, h: &Huffman) -> Result<u16, String> {
        let (mut code, mut premier, mut index) = (0i32, 0i32, 0i32);
        for l in 1..16 {
            code |= self.lire(1)? as i32;
            let n = h.nombre[l] as i32;
            if code - n < premier {
                return Ok(h.symboles[(index + code - premier) as usize]);
            }
            index += n;
            premier = (premier + n) << 1;
            code <<= 1;
        }
        Err("code de Huffman inconnu".into())
    }
}

fn copier(sortie: &mut [u8], debut: usize, longueur: usize, distance: usize) -> Result<(), String> {
    if distance == 0 || distance > debut || debut + longueur > sortie.len() {
        return Err("copie hors des données".into());
    }
    for k in debut..debut + longueur {
        sortie[k] = sortie[k - distance];
    }
    Ok(())
}

/// Décompresse une tuile dans `sortie` (sa taille exacte) ; erreur si les tailles ne tombent pas juste.
fn tuile(entree: &[u8], sortie: &mut [u8]) -> Result<(), String> {
    let mut f = Flux::new(entree);
    let mut ecrit = 0usize;
    // copie en attente de sa distance, par sous-flux : (position réservée, longueur)
    let mut attente: [Option<(usize, usize)>; SOUS_FLUX] = [None; SOUS_FLUX];
    let mut statiques: Option<(Huffman, Huffman)> = None;
    loop {
        // flux tronqué ou abîmé : au-delà des données (et du remplissage permis), refusé plutôt que de tourner sans fin
        if f.pos > entree.len() + 8 * SOUS_FLUX {
            return Err("flux GDeflate tronqué".into());
        }
        f.courant = 0;
        let dernier = f.lire(1)? == 1;
        let genre = f.lire(2)?;
        f.completer();
        let tables = match genre {
            0 => {
                let mut n = f.lire(16)? as usize;
                if n == 0 && !dernier {
                    return Err("bloc stocké vide".into());
                }
                if ecrit + n > sortie.len() {
                    return Err("bloc stocké trop long".into());
                }
                while n > 0 {
                    sortie[ecrit] = f.lire(8)? as u8;
                    ecrit += 1;
                    n -= 1;
                    f.suivant();
                }
                None
            }
            1 => {
                if statiques.is_none() {
                    let mut l = [0u8; 288];
                    l[..144].fill(8);
                    l[144..256].fill(9);
                    l[256..280].fill(7);
                    l[280..].fill(8);
                    statiques = Some((Huffman::new(&l)?, Huffman::new(&[5u8; 32])?));
                }
                None
            }
            2 => {
                let nb_lit = f.lire(5)? as usize + 257;
                let nb_dist = f.lire(5)? as usize + 1;
                let nb_pre = f.lire(4)? as usize + 4;
                f.completer();
                let mut pre = [0u8; 19];
                for &s in ORDRE_PRECODE.iter().take(nb_pre) {
                    pre[s] = f.lire(3)? as u8;
                    f.suivant();
                }
                let precode = Huffman::new(&pre)?;
                f.courant = 0;
                let total = nb_lit + nb_dist;
                let mut longueurs = vec![0u8; total];
                let mut i = 0;
                while i < total {
                    let s = f.symbole(&precode)?;
                    let (valeur, fois) = match s {
                        0..=15 => (s as u8, 1),
                        16 => {
                            if i == 0 {
                                return Err("répétition sans longueur précédente".into());
                            }
                            (longueurs[i - 1], 3 + f.lire(2)? as usize)
                        }
                        17 => (0, 3 + f.lire(3)? as usize),
                        _ => (0, 11 + f.lire(7)? as usize),
                    };
                    if i + fois > total {
                        return Err("trop de longueurs de code".into());
                    }
                    longueurs[i..i + fois].fill(valeur);
                    i += fois;
                    f.suivant();
                }
                if longueurs[256] == 0 {
                    return Err("pas de fin de bloc".into());
                }
                Some((Huffman::new(&longueurs[..nb_lit])?, Huffman::new(&longueurs[nb_lit..])?))
            }
            _ => return Err("type de bloc inconnu".into()),
        };
        if genre != 0 {
            let (lit, dist) = match &tables {
                Some((l, d)) => (l, d),
                None => {
                    let (l, d) = statiques.as_ref().expect("codes statiques préparés");
                    (l, d)
                }
            };
            f.courant = 0;
            let distance = |f: &mut Flux| -> Result<usize, String> {
                let s = f.symbole(dist)? as usize;
                let (base, extra) = *DISTANCES.get(s).ok_or("distance inconnue")?;
                Ok((base + f.lire(extra)?) as usize)
            };
            loop {
                if f.pos > entree.len() + 8 * SOUS_FLUX {
                    return Err("flux GDeflate tronqué".into());
                }
                let i = f.courant;
                if let Some((debut, longueur)) = attente[i].take() {
                    let d = distance(&mut f)?;
                    copier(sortie, debut, longueur, d)?;
                } else {
                    let s = f.symbole(lit)? as usize;
                    if s < 256 {
                        if ecrit >= sortie.len() {
                            return Err("données plus longues que prévu".into());
                        }
                        sortie[ecrit] = s as u8;
                        ecrit += 1;
                    } else if s == 256 {
                        break;
                    } else {
                        let (base, extra) = *LONGUEURS.get(s - 257).ok_or("longueur inconnue")?;
                        let longueur = (base + f.lire(extra)?) as usize;
                        if ecrit + longueur > sortie.len() {
                            return Err("données plus longues que prévu".into());
                        }
                        attente[i] = Some((ecrit, longueur));
                        ecrit += longueur;
                    }
                }
                f.suivant();
            }
            // dernier tour : les copies en attente, à partir du sous-flux qui a lu la fin du bloc
            for _ in 0..SOUS_FLUX {
                let i = f.courant;
                if let Some((debut, longueur)) = attente[i].take() {
                    let d = distance(&mut f)?;
                    copier(sortie, debut, longueur, d)?;
                }
                f.suivant();
            }
        } else {
            // bloc stocké : le même tour final (sans copie), qui complète chaque sous-flux
            for _ in 0..SOUS_FLUX {
                f.suivant();
            }
        }
        if dernier {
            break;
        }
    }
    if ecrit != sortie.len() {
        return Err("taille décompressée inattendue".into());
    }
    Ok(())
}

/// Décompresse un flux GDeflate complet (en-tête et tuiles) de `taille` octets une fois décompressé.
pub fn decompresser(entree: &[u8], taille: usize) -> Result<Vec<u8>, String> {
    let tete = entree.get(0..8).ok_or("flux GDeflate trop court")?;
    if tete[0] != ID_GDEFLATE || tete[1] != !ID_GDEFLATE {
        return Err("pas un flux GDeflate".into());
    }
    let nb = u16::from_le_bytes([tete[2], tete[3]]) as usize;
    let mot = u32::from_le_bytes(tete[4..8].try_into().unwrap());
    if mot & 3 != 1 {
        return Err("taille de tuile non prise en charge".into());
    }
    let derniere = ((mot >> 2) & 0x3ffff) as usize;
    if derniere > TUILE {
        return Err("taille de la dernière tuile invalide".into());
    }
    let attendu = if nb == 0 { 0 } else { nb * TUILE - if derniere == 0 { 0 } else { TUILE - derniere } };
    if attendu != taille {
        return Err("taille décompressée inattendue".into());
    }
    let table_fin = 8 + nb * 4;
    let decalage = |i: usize| -> Result<usize, String> {
        let o = entree.get(8 + i * 4..12 + i * 4).ok_or("table des tuiles hors du flux")?;
        Ok(u32::from_le_bytes(o.try_into().unwrap()) as usize)
    };
    let donnees = entree.get(table_fin..).ok_or("table des tuiles hors du flux")?;
    let mut sortie = vec![0u8; taille];
    for (i, morceau) in sortie.chunks_mut(TUILE).enumerate() {
        let debut = if i > 0 { decalage(i)? } else { 0 };
        let longueur = if i + 1 < nb { decalage(i + 1)?.checked_sub(debut).ok_or("tuiles dans le désordre")? } else { decalage(0)? };
        let fin = debut.checked_add(longueur).ok_or("tuile hors du flux")?;
        let brut = donnees.get(debut..fin).ok_or("tuile hors du flux")?;
        tuile(brut, morceau)?;
    }
    Ok(sortie)
}
