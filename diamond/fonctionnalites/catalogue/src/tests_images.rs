//! Essais des images du jeu : GDeflate, textures, PNG, chemins permis, cache ; un essai `#[ignore]` sur le
//! vrai jeu (`TCH_JEU`).

use crate::gdeflate;
use crate::hashfs::{Archive, Texture};
use crate::images::{chemin_valide, png, rendre, vers_rgba, CacheImages, ImagesDuJeu, DOSSIERS_PERMIS};
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::time::Instant;

// ---------- encodeur GDeflate d'essai (blocs stockés et blocs à codes fixes) ----------

/// Une lecture du décodeur : `(sous-flux, valeur, nombre de bits)`, ou « passer au suivant ».
#[derive(Clone, Copy)]
enum Pas {
    Bits(usize, u32, u32),
    Suivant,
    Aller(usize),
    /// Complète la réserve du sous-flux courant sans en changer.
    Completer,
}

/// Rejoue l'ordre de lecture du décodeur pour ranger les bits de chaque sous-flux dans le flux final.
fn serialiser(pas: &[Pas]) -> Vec<u8> {
    // bits de chaque sous-flux, dans l'ordre où ils sont lus
    let mut bits: Vec<Vec<bool>> = vec![Vec::new(); 32];
    let mut courant = 0;
    for p in pas {
        match *p {
            Pas::Bits(s, v, n) => {
                assert_eq!(s, courant, "lecture hors du sous-flux courant");
                for k in 0..n {
                    bits[s].push((v >> k) & 1 == 1);
                }
            }
            Pas::Suivant => courant = (courant + 1) % 32,
            Pas::Aller(s) => courant = s,
            Pas::Completer => {}
        }
    }
    // simulation des réserves : 32 bits chargés au début, puis 32 de plus dès qu'il en reste moins de 32
    let mut sortie: Vec<u8> = Vec::new();
    let mut lus = [0usize; 32];
    let mut reserve = [0u32; 32];
    let charger = |s: usize, lus: &mut [usize; 32], reserve: &mut [u32; 32], sortie: &mut Vec<u8>| {
        if reserve[s] < 32 {
            let mut mot = 0u32;
            for k in 0..32 {
                if bits[s].get(lus[s] + k).copied().unwrap_or(false) {
                    mot |= 1 << k;
                }
            }
            lus[s] += 32;
            reserve[s] += 32;
            sortie.extend_from_slice(&mot.to_le_bytes());
        }
    };
    for s in 0..32 {
        charger(s, &mut lus, &mut reserve, &mut sortie);
    }
    let mut courant = 0;
    for p in pas {
        match *p {
            Pas::Bits(_, _, n) => reserve[courant] -= n,
            Pas::Suivant => {
                charger(courant, &mut lus, &mut reserve, &mut sortie);
                courant = (courant + 1) % 32;
            }
            Pas::Aller(s) => courant = s,
            Pas::Completer => charger(courant, &mut lus, &mut reserve, &mut sortie),
        }
    }
    sortie.extend_from_slice(&[0u8; 128]);
    sortie
}

/// Code fixe de deflate pour un littéral / une longueur (bits dans l'ordre de lecture).
fn code_fixe(sym: u32) -> (u32, u32) {
    let (code, n) = match sym {
        0..=143 => (0x30 + sym, 8),
        144..=255 => (0x190 + sym - 144, 9),
        256..=279 => (sym - 256, 7),
        _ => (0xc0 + sym - 280, 8),
    };
    // les codes de Huffman se lisent bit de poids fort d'abord
    let mut inverse = 0;
    for k in 0..n {
        if (code >> k) & 1 == 1 {
            inverse |= 1 << (n - 1 - k);
        }
    }
    (inverse, n)
}

fn inverse5(v: u32) -> u32 {
    (0..5).fold(0, |acc, k| acc | (((v >> k) & 1) << (4 - k)))
}

/// Jeton d'essai : littéral ou copie (longueur 3 à 10, distance 1 à 4).
#[derive(Clone, Copy)]
enum Jeton {
    Lit(u8),
    Copie(u32, u32),
}

/// Tuile d'essai : un bloc à codes fixes (`jetons`) puis, si `stocke` n'est pas vide, un bloc stocké final.
fn tuile_fixe(jetons: &[Jeton], stocke: &[u8]) -> Vec<u8> {
    let mut pas = vec![Pas::Aller(0)];
    pas.push(Pas::Bits(0, if stocke.is_empty() { 1 } else { 0 }, 1));
    pas.push(Pas::Bits(0, 1, 2)); // codes fixes
    pas.push(Pas::Completer);
    let mut attente = [None::<u32>; 32];
    let mut i = 0;
    let mut s = 0usize;
    loop {
        if let Some(d) = attente[s].take() {
            pas.push(Pas::Bits(s, inverse5(d - 1), 5));
        } else if i < jetons.len() {
            match jetons[i] {
                Jeton::Lit(o) => {
                    let (c, n) = code_fixe(o as u32);
                    pas.push(Pas::Bits(s, c, n));
                }
                Jeton::Copie(l, d) => {
                    let (c, n) = code_fixe(254 + l); // longueurs 3 à 10 : symboles 257 à 264
                    pas.push(Pas::Bits(s, c, n));
                    attente[s] = Some(d);
                }
            }
            i += 1;
        } else {
            let (c, n) = code_fixe(256);
            pas.push(Pas::Bits(s, c, n));
            for _ in 0..32 {
                if let Some(d) = attente[s].take() {
                    pas.push(Pas::Bits(s, inverse5(d - 1), 5));
                }
                pas.push(Pas::Suivant);
                s = (s + 1) % 32;
            }
            break;
        }
        pas.push(Pas::Suivant);
        s = (s + 1) % 32;
    }
    if !stocke.is_empty() {
        pas.push(Pas::Aller(0));
        pas.push(Pas::Bits(0, 1, 1));
        pas.push(Pas::Bits(0, 0, 2));
        pas.push(Pas::Completer);
        pas.push(Pas::Bits(0, stocke.len() as u32, 16));
        for &o in stocke {
            pas.push(Pas::Bits(usize::MAX, o as u32, 8));
            pas.push(Pas::Suivant);
        }
        for _ in 0..32 {
            pas.push(Pas::Suivant);
        }
    }
    // numérote les sous-flux des octets stockés (Bits(usize::MAX…)) d'après la position courante
    let mut courant = 0;
    for p in pas.iter_mut() {
        match p {
            Pas::Bits(s, _, _) if *s == usize::MAX => *s = courant,
            Pas::Bits(..) => {}
            Pas::Suivant => courant = (courant + 1) % 32,
            Pas::Aller(x) => courant = *x,
            Pas::Completer => {}
        }
    }
    serialiser(&pas)
}

/// Flux GDeflate complet (en-tête, décalages) à partir de tuiles déjà codées.
fn flux(tuiles: &[Vec<u8>], taille: usize) -> Vec<u8> {
    let nb = tuiles.len();
    let derniere = (taille % gdeflate::TUILE) as u32;
    let mut f = vec![4u8, !4u8];
    f.extend_from_slice(&(nb as u16).to_le_bytes());
    f.extend_from_slice(&(1 | (derniere << 2)).to_le_bytes());
    let mut decalages = vec![tuiles[nb - 1].len() as u32];
    let mut pos = 0u32;
    for t in tuiles.iter().take(nb - 1) {
        pos += t.len() as u32;
        decalages.push(pos);
    }
    for d in decalages {
        f.extend_from_slice(&d.to_le_bytes());
    }
    for t in tuiles {
        f.extend_from_slice(t);
    }
    f
}

fn attendu(jetons: &[Jeton], stocke: &[u8]) -> Vec<u8> {
    let mut o: Vec<u8> = Vec::new();
    for j in jetons {
        match *j {
            Jeton::Lit(b) => o.push(b),
            Jeton::Copie(l, d) => {
                for _ in 0..l {
                    let b = o[o.len() - d as usize];
                    o.push(b);
                }
            }
        }
    }
    o.extend_from_slice(stocke);
    o
}

#[test]
fn gdeflate_litteraux_copies_et_bloc_stocke() {
    // plus de 32 symboles : plusieurs tours, copies dont la distance est lue au tour suivant
    let mut jetons = Vec::new();
    for k in 0..70u32 {
        jetons.push(Jeton::Lit((k * 7 % 251) as u8));
        if k % 3 == 1 {
            jetons.push(Jeton::Copie(3 + k % 8, 1 + k % 4));
        }
    }
    let stocke: Vec<u8> = (0..100u32).map(|k| (k * 13) as u8).collect();
    let voulu = attendu(&jetons, &stocke);
    let f = flux(&[tuile_fixe(&jetons, &stocke)], voulu.len());
    assert_eq!(gdeflate::decompresser(&f, voulu.len()).unwrap(), voulu);
}

#[test]
fn gdeflate_plusieurs_tuiles() {
    let pleine: Vec<u8> = (0..gdeflate::TUILE as u32).map(|k| (k % 200) as u8).collect();
    // première tuile : 65 536 octets stockés en deux blocs ne passent pas (16 bits) : littéraux + copies
    let mut jetons = Vec::new();
    for k in 0..200u32 {
        jetons.push(Jeton::Lit(k as u8));
    }
    while attendu(&jetons, &[]).len() + 10 <= gdeflate::TUILE {
        jetons.push(Jeton::Copie(10, 4)); // distance 4 : répète, ce qui suffit à remplir
    }
    let reste = gdeflate::TUILE - attendu(&jetons, &[]).len();
    for _ in 0..reste {
        jetons.push(Jeton::Lit(1));
    }
    let t0 = attendu(&jetons, &[]);
    assert_eq!(t0.len(), gdeflate::TUILE);
    let fin = &pleine[..50];
    let f = flux(&[tuile_fixe(&jetons, &[]), tuile_fixe(&[Jeton::Lit(9)], fin)], gdeflate::TUILE + 51);
    let sortie = gdeflate::decompresser(&f, gdeflate::TUILE + 51).unwrap();
    assert_eq!(&sortie[..gdeflate::TUILE], &t0[..]);
    assert_eq!(sortie[gdeflate::TUILE], 9);
    assert_eq!(&sortie[gdeflate::TUILE + 1..], fin);
}

#[test]
fn gdeflate_abime_refuse_sans_paniquer() {
    let jetons = [Jeton::Lit(1), Jeton::Lit(2), Jeton::Copie(5, 2)];
    let voulu = attendu(&jetons, &[]);
    let bon = flux(&[tuile_fixe(&jetons, &[])], voulu.len());
    assert!(gdeflate::decompresser(&bon, voulu.len() + 1).is_err(), "taille annoncée fausse");
    let mut mauvais_id = bon.clone();
    mauvais_id[1] = 0;
    assert!(gdeflate::decompresser(&mauvais_id, voulu.len()).is_err());
    assert!(gdeflate::decompresser(&bon[..6], voulu.len()).is_err());
    // octets au hasard : erreur ou résultat, jamais de plantage
    let mut graine = 12345u32;
    for _ in 0..300 {
        let mut f = bon.clone();
        for o in f.iter_mut().skip(8) {
            graine = graine.wrapping_mul(1_103_515_245).wrapping_add(12345);
            if graine >> 28 == 0 {
                *o = (graine >> 16) as u8;
            }
        }
        let _ = gdeflate::decompresser(&f, voulu.len());
    }
    // tuile vide, ou 4 octets nuls (blocs stockés vides à l'infini) : erreur, et vite
    let debut = Instant::now();
    assert!(gdeflate::decompresser(&flux(&[Vec::new()], 10), 10).is_err(), "tuile vide");
    assert!(gdeflate::decompresser(&flux(&[vec![0u8; 4]], 10), 10).is_err(), "4 octets nuls");
    assert!(debut.elapsed().as_secs() < 2, "refus rapide");
    // taille de la dernière tuile plus grande qu'une tuile : refusée sans débordement
    let mut grande = vec![4u8, !4u8, 1, 0];
    grande.extend_from_slice(&(1u32 | (100_000 << 2)).to_le_bytes());
    grande.extend_from_slice(&[0u8; 8]);
    assert!(gdeflate::decompresser(&grande, 100_000).is_err());
    // copie qui remonte avant le début des données
    let loin = flux(&[tuile_fixe(&[Jeton::Lit(1), Jeton::Copie(3, 4)], &[])], 4);
    assert!(gdeflate::decompresser(&loin, 4).is_err());
}

// ---------- textures et PNG ----------

fn texture(largeur: u32, hauteur: u32, format: u8, alignement: u32, octets: Vec<u8>) -> Texture {
    Texture { largeur, hauteur, format, mips: 1, cube: false, alignement_ligne: alignement, octets }
}

#[test]
fn bgra_avec_lignes_alignees() {
    // 2 × 2 BGRA, lignes alignées sur 16 octets, la dernière non complétée
    let mut o = vec![0u8; 16 + 8];
    o[0..8].copy_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);
    o[16..24].copy_from_slice(&[9, 10, 11, 12, 13, 14, 15, 16]);
    let rgba = vers_rgba(&texture(2, 2, 87, 16, o.clone())).unwrap();
    assert_eq!(rgba, vec![3, 2, 1, 4, 7, 6, 5, 8, 11, 10, 9, 12, 15, 14, 13, 16]);
    // BGRX : alpha plein
    let rgbx = vers_rgba(&texture(2, 2, 88, 16, o.clone())).unwrap();
    assert_eq!(rgbx[3], 255);
    // trop court : refusé
    assert!(vers_rgba(&texture(2, 2, 87, 16, o[..23].to_vec())).is_err());
    // format inconnu (BC7) : refusé
    assert!(vers_rgba(&texture(2, 2, 98, 16, vec![0; 64])).is_err());
}

#[test]
fn bc1_et_bc3() {
    // BC1 : rouge pur et bleu pur, indices 0, 1, 2, 3 sur la première ligne
    let bloc = [0x00, 0xf8, 0x1f, 0x00, 0b1110_0100, 0, 0, 0];
    let rgba = vers_rgba(&texture(4, 4, 71, 1, bloc.to_vec())).unwrap();
    assert_eq!(&rgba[0..4], &[255, 0, 0, 255]);
    assert_eq!(&rgba[4..8], &[0, 0, 255, 255]);
    assert_eq!(&rgba[8..12], &[170, 0, 85, 255]);
    assert_eq!(&rgba[12..16], &[85, 0, 170, 255]);
    // BC1 trois couleurs (c0 <= c1) : index 3 transparent
    let bloc = [0x1f, 0x00, 0x00, 0xf8, 0b1100_0000, 0, 0, 0];
    let rgba = vers_rgba(&texture(4, 4, 71, 1, bloc.to_vec())).unwrap();
    assert_eq!(&rgba[12..16], &[0, 0, 0, 0]);
    // BC3 : alpha 255 → 0 en 8 niveaux, index 1 (0) pour le premier pixel
    let mut b3 = vec![255u8, 0, 0b001, 0, 0, 0, 0, 0];
    b3.extend_from_slice(&[0x00, 0xf8, 0x00, 0xf8, 0, 0, 0, 0]);
    let rgba = vers_rgba(&texture(4, 4, 77, 1, b3)).unwrap();
    assert_eq!(&rgba[0..4], &[255, 0, 0, 0]);
    assert_eq!(rgba[7], 255);
    // image 3 × 3 : blocs coupés au bord
    assert_eq!(vers_rgba(&texture(3, 3, 71, 1, vec![0; 8])).unwrap().len(), 36);
}

#[test]
fn champ_de_distance_rendu_en_masque() {
    // R8 : au-dessus de 0,5 → couvert, en dessous → transparent
    let t = texture(3, 1, 61, 1, vec![0, 128, 255]);
    let image = rendre(&t, true).unwrap();
    assert!(image.masque);
    let rgba = decoder_png(&image.png);
    assert_eq!(rgba[3], 0);
    assert_eq!(rgba[11], 255);
    assert_eq!(&rgba[8..11], &[255, 0, 0], "un seul canal : couche R");
    // plusieurs canaux : une couche par canal
    let t = texture(1, 1, 88, 4, vec![0, 255, 0, 0]); // B G R X : vert seul
    let rgba = decoder_png(&rendre(&t, true).unwrap().png);
    assert_eq!(rgba, vec![0, 255, 0, 255]);
    // image ordinaire : pas un masque
    assert!(!rendre(&t, false).unwrap().masque);
}

/// PNG d'essai relu (filtre 0, un seul IDAT : ce que `png` écrit), CRC vérifiés.
fn decoder_png(octets: &[u8]) -> Vec<u8> {
    use std::io::Read;
    assert_eq!(&octets[..8], b"\x89PNG\r\n\x1a\n");
    let mut pos = 8;
    let (mut l, mut idat) = (0usize, Vec::new());
    while pos < octets.len() {
        let n = u32::from_be_bytes(octets[pos..pos + 4].try_into().unwrap()) as usize;
        let genre = &octets[pos + 4..pos + 8];
        let contenu = &octets[pos + 8..pos + 8 + n];
        let crc = u32::from_be_bytes(octets[pos + 8 + n..pos + 12 + n].try_into().unwrap());
        let mut z = flate2::Crc::new();
        z.update(&octets[pos + 4..pos + 8 + n]);
        assert_eq!(z.sum(), crc, "CRC du morceau {:?}", String::from_utf8_lossy(genre));
        if genre == b"IHDR" {
            l = u32::from_be_bytes(contenu[0..4].try_into().unwrap()) as usize;
            assert_eq!(&contenu[8..13], &[8, 6, 0, 0, 0]);
        } else if genre == b"IDAT" {
            idat.extend_from_slice(contenu);
        }
        pos += 12 + n;
    }
    let mut brut = Vec::new();
    flate2::read::ZlibDecoder::new(&idat[..]).read_to_end(&mut brut).unwrap();
    brut.chunks_exact(l * 4 + 1).flat_map(|ligne| { assert_eq!(ligne[0], 0); ligne[1..].to_vec() }).collect()
}

#[test]
fn png_relu() {
    let rgba: Vec<u8> = (0..2 * 3 * 4).map(|k| k as u8).collect();
    assert_eq!(decoder_png(&png(2, 3, &rgba)), rgba);
}

#[test]
fn chemins_permis() {
    for bon in [
        "material/ui/accessory/truck/scania_2016/accessory/b_grill/b_grill_01_h",
        "material/ui/brand_logo/daf",
        "material/ui/trailer_brand_logo/krone",
        "material/ui/dlc/dlc_east",
        "material/ui/dlc_browser/cargo",
        "material/ui/truck_config/cabin",
    ] {
        assert!(chemin_valide(bon), "{bon}");
    }
    for mauvais in [
        "",
        "material/ui/brand_logo",
        "material/ui/brand_logo/",
        "material/ui/logo/ets2_logo", // D à H : refusé
        "material/ui/launcher/backgrounds/launcher_ets2_01",
        "material/ui/brand_logo/../logo/ets2_logo",
        "material/ui/brand_logo//daf",
        "/material/ui/brand_logo/daf",
        "material/ui/brand_logo/daf.tobj",
        "material/ui/brand_logo/daf.mat",
        "material/ui/brand_logo/DAF",
        "material/ui/brand_logo/d a f",
        "material/ui/brand_logo\\daf",
        "def/vehicle/truck/x",
        "material/ui/accessoryx/y",
    ] {
        assert!(!chemin_valide(mauvais), "{mauvais}");
    }
    assert!(!chemin_valide(&format!("material/ui/dlc/{}", "a".repeat(200))));
    assert!(DOSSIERS_PERMIS.iter().all(|d| !d.contains('/')));
}

// ---------- archive fabriquée avec une texture ----------

/// Archive HashFS v2 d'essai : fichiers bruts et une texture (`chemin`, mots de l'image, données GDeflate).
fn archive_avec_texture(fichiers: &[(&str, &[u8])], textures: &[(&str, [u32; 2], Vec<u8>, u32)]) -> Vec<u8> {
    use crate::cityhash::city_hash64;
    use std::io::Write;
    let z = |b: &[u8]| {
        let mut e = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
        e.write_all(b).unwrap();
        e.finish().unwrap()
    };
    let mut corps: Vec<u8> = Vec::new();
    let mut entrees: Vec<(u64, Vec<u32>, Vec<u32>)> = Vec::new(); // (empreinte, genres, mots de données)
    let position = |corps: &mut Vec<u8>, octets: &[u8]| {
        while corps.len() % 16 != 0 {
            corps.push(0);
        }
        let p = (4096 + corps.len()) as u32 / 16;
        corps.extend_from_slice(octets);
        p
    };
    for (chemin, octets) in fichiers {
        let p = position(&mut corps, octets);
        entrees.push((city_hash64(chemin.as_bytes()), vec![128], vec![octets.len() as u32, octets.len() as u32, 0, p]));
    }
    for (chemin, image, donnees, taille) in textures {
        let p = position(&mut corps, donnees);
        let mut mots = image.to_vec();
        mots.push(0x12b); // échantillonnage
        mots.extend_from_slice(&[donnees.len() as u32 | (3 << 28), *taille | (3 << 28), 0, p]);
        entrees.push((city_hash64(chemin.as_bytes()), vec![1, 2, 132], mots));
    }
    // listes des dossiers, tirées des chemins (dossier : drapeau 1)
    let mut listes: BTreeMap<String, std::collections::BTreeSet<String>> = BTreeMap::new();
    for chemin in fichiers.iter().map(|f| f.0).chain(textures.iter().map(|t| t.0)) {
        let mut parties: Vec<&str> = chemin.split('/').collect();
        let mut nom = parties.pop().unwrap().to_string();
        while !parties.is_empty() {
            let dossier = parties.join("/");
            listes.entry(dossier).or_default().insert(nom);
            nom = format!("/{}", parties.pop().unwrap());
        }
        listes.entry(String::new()).or_default().insert(nom);
    }
    let mut dossiers = std::collections::HashSet::new();
    for (dossier, noms) in &listes {
        let mut b = (noms.len() as u32).to_le_bytes().to_vec();
        b.extend(noms.iter().map(|n| n.len() as u8));
        for n in noms {
            b.extend_from_slice(n.as_bytes());
        }
        let p = position(&mut corps, &b);
        let h = city_hash64(dossier.as_bytes());
        dossiers.insert(h);
        entrees.push((h, vec![129], vec![b.len() as u32, b.len() as u32, 0, p]));
    }
    entrees.sort_by_key(|e| e.0);
    let (mut table, mut meta) = (Vec::new(), Vec::<u32>::new());
    for (h, genres, mots) in &entrees {
        let index = meta.len() as u32;
        let debut = index + genres.len() as u32;
        let decalages: &[u32] = if genres.len() == 1 { &[0] } else { &[0, 2, 3] };
        for (g, d) in genres.iter().zip(decalages) {
            meta.push((debut + d) | (g << 24));
        }
        meta.extend_from_slice(mots);
        table.extend_from_slice(&h.to_le_bytes());
        table.extend_from_slice(&index.to_le_bytes());
        table.extend_from_slice(&(genres.len() as u16).to_le_bytes());
        table.extend_from_slice(&(if dossiers.contains(h) { 5u16 } else { 4u16 }).to_le_bytes());
    }
    let meta_octets: Vec<u8> = meta.iter().flat_map(|m| m.to_le_bytes()).collect();
    let (t, m) = (z(&table), z(&meta_octets));
    let debut_t = 4096 + corps.len() as u64;
    let mut a = b"SCS#".to_vec();
    a.extend_from_slice(&2u16.to_le_bytes());
    a.extend_from_slice(&0u16.to_le_bytes());
    a.extend_from_slice(b"CITY");
    a.extend_from_slice(&(entrees.len() as u32).to_le_bytes());
    a.extend_from_slice(&(t.len() as u32).to_le_bytes());
    a.extend_from_slice(&(meta.len() as u32).to_le_bytes());
    a.extend_from_slice(&(m.len() as u32).to_le_bytes());
    a.extend_from_slice(&debut_t.to_le_bytes());
    a.extend_from_slice(&(debut_t + t.len() as u64).to_le_bytes());
    a.resize(4096, 0);
    a.extend_from_slice(&corps);
    a.extend_from_slice(&t);
    a.extend_from_slice(&m);
    a
}

fn dossier_temporaire(nom: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("tch-images-{nom}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

/// Texture 2 × 1 BGRA (rouge, vert) codée en GDeflate (bloc stocké), et ses mots d'image.
fn logo_essai() -> ([u32; 2], Vec<u8>, u32) {
    let surface = [0u8, 0, 255, 255, 0, 255, 0, 255];
    let donnees = flux(&[tuile_fixe(&[], &surface)], surface.len());
    // largeur 2, hauteur 1 ; 1 mip, format 87, alignement des lignes 2^8
    ([1, (87 << 4) | (8 << 20)], donnees, surface.len() as u32)
}

#[test]
fn image_lue_dans_une_archive_fabriquee() {
    let d = dossier_temporaire("archive");
    let (mots, donnees, taille) = logo_essai();
    let mat = b"material : \"ui\" {\n\ttexture : \"logo.tobj\"\n\ttexture_name : \"texture\"\n}\n";
    let base = archive_avec_texture(
        &[("material/ui/brand_logo/marque.mat", mat)],
        &[("material/ui/brand_logo/logo.tobj", mots, donnees.clone(), taille), ("material/ui/dlc/dlc_x.tobj", mots, donnees.clone(), taille), ("material/ui/dlc/dlc_grand.tobj", [1999, mots[1]], donnees, taille)],
    );
    std::fs::write(d.join("base.scs"), base).unwrap();
    let mut images = ImagesDuJeu::ouvrir(&d).unwrap();
    let image = images.png("material/ui/brand_logo/marque").unwrap().expect("image");
    assert_eq!((image.largeur, image.hauteur, image.masque), (2, 1, false));
    assert_eq!(decoder_png(&image.png), vec![255, 0, 0, 255, 0, 255, 0, 255]);
    // sans matériau : la texture du même nom
    assert!(images.png("material/ui/dlc/dlc_x").unwrap().is_some());
    // absente : None ; chemin refusé : erreur
    assert!(images.png("material/ui/dlc/dlc_absent").unwrap().is_none());
    assert!(images.png("material/ui/logo/ets2_logo").is_err());
    // plus de 1024 pixels de côté : refusée avant toute lecture
    assert!(images.png("material/ui/dlc/dlc_grand").is_err());
    // texture lue directement
    let mut a = Archive::ouvrir(&d.join("base.scs")).unwrap();
    let t = a.lire_texture("material/ui/brand_logo/logo.tobj").unwrap().unwrap();
    assert_eq!((t.largeur, t.hauteur, t.format, t.mips, t.alignement_ligne), (2, 1, 87, 1, 256));
    assert!(a.lire_texture("material/ui/brand_logo/marque.mat").unwrap().is_none(), "un fichier n'est pas une texture");
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn texture_abimee_sans_image_ni_plantage() {
    let d = dossier_temporaire("abimee");
    let (mots, mut donnees, taille) = logo_essai();
    for o in donnees.iter_mut().skip(12).take(20) {
        *o ^= 0x5a;
    }
    std::fs::write(d.join("base.scs"), archive_avec_texture(&[], &[("material/ui/dlc/dlc_x.tobj", mots, donnees, taille)])).unwrap();
    let cache = CacheImages::new(d.join("cache"));
    // illisible : pas d'image, et rien d'écrit sur le disque pour elle
    assert!(cache.png("ets2", &d, "material/ui/dlc/dlc_x").unwrap().is_none());
    assert!(!d.join("cache").exists() || std::fs::read_dir(d.join("cache").join("ets2")).map(|r| r.flatten().all(|e| std::fs::read_dir(e.path()).map(|f| f.count() == 0).unwrap_or(true))).unwrap_or(true));
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn cache_lie_a_l_empreinte_du_jeu() {
    let d = dossier_temporaire("cache");
    let jeu = d.join("jeu");
    std::fs::create_dir_all(&jeu).unwrap();
    let (mots, donnees, taille) = logo_essai();
    std::fs::write(jeu.join("base.scs"), archive_avec_texture(&[], &[("material/ui/dlc/dlc_x.tobj", mots, donnees, taille)])).unwrap();
    let cache = CacheImages::new(d.join("cache"));
    let premiere = cache.png("ets2", &jeu, "material/ui/dlc/dlc_x").unwrap().expect("image");
    assert!(cache.png("ets2", &jeu, "material/ui/dlc/dlc_absent").unwrap().is_none());
    let empreinte = crate::cache::empreinte_du_jeu(&jeu).unwrap();
    let dossier = d.join("cache").join("ets2").join(&empreinte);
    assert!(dossier.join("dlc~dlc_x.png").exists());
    assert!(dossier.join("dlc~dlc_absent.absente").exists());
    // relue depuis le disque par un nouveau cache, même sans archive lisible
    cache.fermer_archives();
    let autre = CacheImages::new(d.join("cache"));
    std::fs::write(jeu.join("base.scs.bak"), b"").unwrap(); // pas une archive d'images : empreinte inchangée
    assert_eq!(autre.png("ets2", &jeu, "material/ui/dlc/dlc_x").unwrap(), Some(premiere));
    // jeu mis à jour : empreinte changée, ancien dossier effacé, image relue
    std::fs::write(jeu.join("dlc_nouveau.scs"), b"pas une archive").unwrap();
    let nouveau = CacheImages::new(d.join("cache"));
    assert!(nouveau.png("ets2", &jeu, "material/ui/dlc/dlc_x").unwrap().is_some());
    assert!(!dossier.exists(), "ancien cache effacé");
    // chemin refusé
    assert!(nouveau.png("ets2", &jeu, "material/ui/../x").is_err());
    assert!(nouveau.png("../x", &jeu, "material/ui/dlc/dlc_x").is_err());
    let _ = std::fs::remove_dir_all(d);
}

// ---------- vrai jeu ----------

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue vraies_images -- --ignored --nocapture`
/// (`TCH_IMAGES_SORTIE=<dossier>` : y écrit les PNG, pour les regarder).
#[test]
#[ignore]
fn vraies_images() {
    let jeu = PathBuf::from(std::env::var("TCH_JEU").expect("TCH_JEU = dossier du jeu"));
    let sortie = std::env::var("TCH_IMAGES_SORTIE").ok().map(PathBuf::from);
    let debut = Instant::now();
    let mut images = ImagesDuJeu::ouvrir(&jeu).unwrap();
    println!("archives ouvertes en {:?} ; {} entrées gardées ; illisibles : {:?}", debut.elapsed(), images.entrees_gardees(), images.illisibles);
    // chemins des images, relevés dans les dossiers permis de chaque archive
    let mut chemins = std::collections::BTreeSet::new();
    for (_, chemin) in std::fs::read_dir(&jeu).unwrap().flatten().map(|e| (e.file_name(), e.path())).filter(|(n, _)| n.to_string_lossy().ends_with(".scs")) {
        let Ok(mut a) = Archive::ouvrir(&chemin) else { continue };
        let mut a_voir: Vec<String> = DOSSIERS_PERMIS.iter().map(|d| format!("material/ui/{d}")).collect();
        let mut trouves_ici = 0;
        while let Some(dossier) = a_voir.pop() {
            for n in a.lister(&dossier).ok().flatten().unwrap_or_default() {
                if let Some(sous) = n.strip_prefix('/') {
                    a_voir.push(format!("{dossier}/{sous}"));
                } else if let Some(base) = n.strip_suffix(".mat").or_else(|| n.strip_suffix(".tobj")) {
                    if chemins.insert(format!("{dossier}/{base}")) {
                        trouves_ici += 1;
                    }
                }
            }
        }
        if trouves_ici > 0 && !["base.scs", "base_vehicle.scs", "base_share.scs"].contains(&&*chemin.file_name().unwrap().to_string_lossy()) && !chemin.file_name().unwrap().to_string_lossy().starts_with("dlc_") {
            println!("ATTENTION : {trouves_ici} images dans {:?}, archive non lue", chemin.file_name().unwrap());
        }
    }
    let debut = Instant::now();
    let (mut lues, mut absentes, mut masques) = (0, 0, 0);
    let mut erreurs: BTreeMap<String, Vec<String>> = BTreeMap::new();
    let mut par_dossier: BTreeMap<String, (u32, u32)> = BTreeMap::new();
    for c in &chemins {
        let dossier = c.split('/').nth(2).unwrap_or("").to_string();
        let compte = par_dossier.entry(dossier.clone()).or_default();
        if !chemin_valide(c) {
            erreurs.entry("chemin non permis".into()).or_default().push(c.clone());
            continue;
        }
        match images.png(c) {
            Ok(Some(i)) => {
                lues += 1;
                compte.0 += 1;
                masques += i.masque as u32;
                if let Some(s) = &sortie {
                    let f = s.join(format!("{}{}.png", c.trim_start_matches("material/ui/").replace('/', "~"), if i.masque { ".masque" } else { "" }));
                    std::fs::create_dir_all(s).unwrap();
                    std::fs::write(f, &i.png).unwrap();
                }
            }
            Ok(None) => absentes += 1,
            Err(e) => {
                compte.1 += 1;
                let cle = e.split(" : ").last().unwrap_or(&e).to_string();
                erreurs.entry(cle).or_default().push(c.clone());
            }
        }
    }
    let duree = debut.elapsed();
    println!("{} chemins : {lues} images lues ({masques} masques), {absentes} absentes, {} illisibles, en {duree:?}", chemins.len(), erreurs.values().map(Vec::len).sum::<usize>());
    for (d, (l, i)) in &par_dossier {
        println!("  {d} : {l} lues, {i} illisibles");
    }
    for (e, liste) in &erreurs {
        println!("  {e} : {} (ex. {:?})", liste.len(), &liste[..liste.len().min(3)]);
    }
    assert!(lues > 0);
    // icônes des accessoires d'un camion (champ `icone` du catalogue) : chemin de l'interface, `material/ui/accessory/<icone>`
    let a = crate::accessoires::accessoires(&jeu, "truck/scania.s_2016", "fr_fr").unwrap();
    let (mut trouvees, mut sans) = (0, Vec::new());
    for x in a.accessoires.iter().filter(|x| x.propose) {
        let Some(icone) = &x.icone else { continue };
        match images.png(&format!("material/ui/accessory/{icone}")) {
            Ok(Some(_)) => trouvees += 1,
            _ => sans.push(icone.clone()),
        }
    }
    println!("Scania S : {trouvees} icônes d'accessoires trouvées, {} sans image (ex. {:?})", sans.len(), &sans[..sans.len().min(5)]);
    // logos des marques des camions du jeu
    let v = crate::vehicules::vehicules_nommes(&jeu, "fr_fr").unwrap();
    let marques: std::collections::BTreeSet<(String, String)> = v.vehicules.iter()
        .map(|x| (x.groupe.clone(), x.id.split('/').nth(1).unwrap_or("").split('.').next().unwrap_or("").to_string())).collect();
    for (groupe, marque) in &marques {
        let dossier = if groupe == "trailer_owned" { "trailer_brand_logo" } else { "brand_logo" };
        let r = images.png(&format!("material/ui/{dossier}/{marque}"));
        println!("  logo {groupe}/{marque} : {}", match r { Ok(Some(_)) => "oui", Ok(None) => "absent", Err(_) => "illisible" });
    }
}
