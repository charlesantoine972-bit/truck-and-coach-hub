use super::*;
use crate::cityhash::city_hash64;
use std::io::Write;
use std::path::PathBuf;

/// Fabrique une archive HashFS v2 (fichiers zlib ou bruts, dossiers listés) pour les essais.
fn fabriquer(fichiers: &[(&str, &[u8], bool)], dossiers: &[(&str, &[&str])]) -> Vec<u8> {
    fabriquer_avec(fichiers, dossiers, |_| {})
}

/// Comme `fabriquer`, en retouchant les métadonnées avant de les ranger (archives piégées).
fn fabriquer_avec(fichiers: &[(&str, &[u8], bool)], dossiers: &[(&str, &[&str])], retouche: fn(&mut Vec<u32>)) -> Vec<u8> {
    let compresser = |b: &[u8]| {
        let mut z = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
        z.write_all(b).unwrap();
        z.finish().unwrap()
    };
    let mut corps: Vec<u8> = Vec::new();
    let mut entrees: Vec<(u64, bool, [u32; 4])> = Vec::new();
    let mut poser = |chemin: &str, octets: &[u8], zlib: bool, dossier: bool, corps: &mut Vec<u8>| {
        while corps.len() % 16 != 0 {
            corps.push(0);
        }
        let position = (4096 + corps.len()) as u32 / 16;
        let stocke = if zlib { compresser(octets) } else { octets.to_vec() };
        corps.extend_from_slice(&stocke);
        let a = stocke.len() as u32 | if zlib { 1 << 28 } else { 0 };
        entrees.push((city_hash64(chemin.as_bytes()), dossier, [a, octets.len() as u32, 0, position]));
    };
    for (chemin, octets, zlib) in fichiers {
        // « nom/ » : dossier au contenu brut (pour les essais de listes abîmées)
        poser(chemin.trim_end_matches('/'), octets, *zlib, chemin.ends_with('/'), &mut corps);
    }
    for (chemin, noms) in dossiers {
        let mut b = (noms.len() as u32).to_le_bytes().to_vec();
        b.extend(noms.iter().map(|n| n.len() as u8));
        for n in *noms {
            b.extend_from_slice(n.as_bytes());
        }
        poser(chemin, &b, true, true, &mut corps);
    }
    entrees.sort_by_key(|e| e.0);
    let mut table = Vec::new();
    let mut meta: Vec<u32> = Vec::new();
    for (h, dossier, d) in &entrees {
        let index = meta.len() as u32;
        let genre: u32 = if *dossier { 129 } else { 128 };
        meta.push((index + 1) | (genre << 24));
        meta.extend_from_slice(d);
        table.extend_from_slice(&h.to_le_bytes());
        table.extend_from_slice(&index.to_le_bytes());
        table.extend_from_slice(&1u16.to_le_bytes());
        table.extend_from_slice(&(if *dossier { 5u16 } else { 4u16 }).to_le_bytes());
    }
    retouche(&mut meta);
    let meta_octets: Vec<u8> = meta.iter().flat_map(|m| m.to_le_bytes()).collect();
    let (t, m) = (compresser(&table), compresser(&meta_octets));
    let debut_t = 4096 + corps.len() as u64;
    let debut_m = debut_t + t.len() as u64;
    let mut a = Vec::new();
    a.extend_from_slice(b"SCS#");
    a.extend_from_slice(&2u16.to_le_bytes());
    a.extend_from_slice(&0u16.to_le_bytes());
    a.extend_from_slice(b"CITY");
    a.extend_from_slice(&(entrees.len() as u32).to_le_bytes());
    a.extend_from_slice(&(t.len() as u32).to_le_bytes());
    a.extend_from_slice(&(meta.len() as u32).to_le_bytes());
    a.extend_from_slice(&(m.len() as u32).to_le_bytes());
    a.extend_from_slice(&debut_t.to_le_bytes());
    a.extend_from_slice(&debut_m.to_le_bytes());
    a.extend_from_slice(&0u64.to_le_bytes());
    a.push(0);
    a.resize(4096, 0);
    a.extend_from_slice(&corps);
    a.extend_from_slice(&t);
    a.extend_from_slice(&m);
    a
}

fn dossier_temporaire(nom: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("tch-catalogue-{nom}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

const MANIFESTE: &str = "SiiNunit\n{\n\tdlc_package : _nameless.dlc.x {\n\t\tid: eut2_fr\n\t\tgame_id: eut2\n\t\tdisplay_name: \"DLC - Vive la France !\"\n\t\tsteam_app_id: 531130\n\t\tsecret_key: CLE-A-NE-JAMAIS-GARDER\n\t\tfeatures[]: \"map\"\n\t}\n}\n";

#[test]
fn empreinte_du_chemin_vide() {
    assert_eq!(city_hash64(b""), 0x9ae1_6a3b_2f90_404f);
}

#[test]
fn archive_fabriquee_lue() {
    let long = "def/vehicle/truck/marque.modele/accessory/chassis/un_nom_assez_long_pour_passer_64_octets.sii";
    let a = fabriquer(
        &[("dlc_fr.manifest.sii", MANIFESTE.as_bytes(), true), (long, b"brut", false)],
        &[("", &["/def", "dlc_fr.manifest.sii"])],
    );
    let d = dossier_temporaire("archive");
    let chemin = d.join("essai.scs");
    std::fs::write(&chemin, a).unwrap();
    let mut archive = Archive::ouvrir(&chemin).unwrap();
    assert_eq!(archive.nombre_d_entrees(), 3);
    assert_eq!(archive.lister("").unwrap().unwrap(), vec!["/def", "dlc_fr.manifest.sii"]);
    assert_eq!(archive.lire("/dlc_fr.manifest.sii").unwrap().unwrap(), MANIFESTE.as_bytes());
    assert_eq!(archive.lire(long).unwrap().unwrap(), b"brut");
    assert!(archive.lire("absent.sii").unwrap().is_none());
    assert!(archive.lister("dlc_fr.manifest.sii").unwrap().is_none(), "un fichier n'est pas un dossier");
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn archive_abimee_refusee_sans_paniquer() {
    let d = dossier_temporaire("abimee");
    let chemin = d.join("abimee.scs");
    let mut a = fabriquer(&[("x.sii", b"x", true)], &[]);
    std::fs::write(&chemin, &a[..20]).unwrap();
    assert!(Archive::ouvrir(&chemin).is_err());
    a[4] = 1; // version 1
    std::fs::write(&chemin, &a).unwrap();
    assert!(Archive::ouvrir(&chemin).err().unwrap().contains("version 1"));
    std::fs::write(&chemin, b"PK\x03\x04 pas une archive du jeu, plutot un zip").unwrap();
    assert!(Archive::ouvrir(&chemin).is_err());
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn manifeste_lu_sans_la_cle_secrete() {
    let dlc = lire_manifeste(MANIFESTE, "dlc_fr", "archive").unwrap();
    assert_eq!(dlc.id, "eut2_fr");
    assert_eq!(dlc.nom, "DLC - Vive la France !");
    assert_eq!(dlc.jeu, "eut2");
    assert_eq!(dlc.steam_app_id, Some(531130));
    assert_eq!(dlc.fonctions, vec!["map"]);
    let cat = CatalogueDlc { dlc: vec![dlc], illisibles: vec![] };
    assert!(!cat.vers_json().to_string().contains("CLE-A-NE-JAMAIS-GARDER"));
    assert!(lire_manifeste("SiiNunit { autre_chose : x { id: y } }", "x", "dossier").is_none());
}

#[test]
fn dlc_des_archives_et_des_manifestes_poses() {
    let d = dossier_temporaire("dossier");
    std::fs::write(d.join("dlc_fr.scs"), fabriquer(&[("dlc_fr.manifest.sii", MANIFESTE.as_bytes(), true)], &[])).unwrap();
    std::fs::write(d.join("dlc_sans_manifeste.scs"), fabriquer(&[("autre.sii", b"x", true)], &[])).unwrap();
    std::fs::write(d.join("dlc_abime.scs"), b"SCS#").unwrap();
    let pose = MANIFESTE.replace("eut2_fr", "eut2_dtchstl");
    std::fs::write(d.join("dlc_dutch_style.manifest.sii"), pose).unwrap();
    // archive au manifeste incomplet, rattrapée par le manifeste posé à côté : pas « illisible »
    std::fs::write(d.join("dlc_rattrape.scs"), fabriquer(&[("dlc_rattrape.manifest.sii", b"dlc_package {}", true)], &[])).unwrap();
    std::fs::write(d.join("dlc_rattrape.manifest.sii"), MANIFESTE.replace("eut2_fr", "eut2_ratt")).unwrap();
    std::fs::write(d.join("base.scs"), b"ignore").unwrap();
    let cat = lister_dlc(&d).unwrap();
    let ids: Vec<_> = cat.dlc.iter().map(|x| (x.fichier.as_str(), x.id.as_str(), x.source)).collect();
    assert_eq!(ids, vec![("dlc_dutch_style", "eut2_dtchstl", "dossier"), ("dlc_fr", "eut2_fr", "archive"), ("dlc_rattrape", "eut2_ratt", "dossier")]);
    assert_eq!(cat.illisibles.len(), 1);
    assert_eq!(cat.illisibles[0].0, "dlc_abime.scs");
    let _ = std::fs::remove_dir_all(d);
}

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue -- --ignored --nocapture`
#[test]
#[ignore]
fn vrai_jeu() {
    let jeu = PathBuf::from(std::env::var("TCH_JEU").expect("TCH_JEU = dossier du jeu"));
    // Chaque nom listé doit se retrouver par son empreinte : vérifie CityHash sur toutes les longueurs.
    let mut archive = Archive::ouvrir(&jeu.join("def.scs")).unwrap();
    let (mut vus, mut a_voir) = (0usize, vec![String::new()]);
    while let Some(dossier) = a_voir.pop() {
        for nom in archive.lister(&dossier).unwrap().expect(&dossier) {
            let (sous, n) = match nom.strip_prefix('/') { Some(n) => (true, n), None => (false, nom.as_str()) };
            let chemin = if dossier.is_empty() { n.to_string() } else { format!("{dossier}/{n}") };
            assert!(archive.existe(&chemin), "{chemin} introuvable");
            vus += 1;
            if sous { a_voir.push(chemin) }
        }
    }
    println!("def.scs : {vus} chemins retrouvés sur {}", archive.nombre_d_entrees());
    assert!(vus + 1 >= archive.nombre_d_entrees() / 2);
    let cat = lister_dlc(&jeu).unwrap();
    for d in &cat.dlc {
        println!("{} | {} | {} | {:?} | {:?} | {}", d.fichier, d.id, d.nom, d.steam_app_id, d.fonctions, d.source);
    }
    println!("{} DLC, illisibles : {:?}", cat.dlc.len(), cat.illisibles);
    assert!(cat.dlc.iter().any(|d| d.id == "eut2_dtchstl"));
    assert!(!cat.vers_json().to_string().contains("secret"));
}

/// Valeurs relevées sur les archives du jeu (CityHash64 1.0.3), une par cas de longueur.
#[test]
fn empreintes_de_reference() {
    for (s, h) in [
        ("a", 0x2420662cd003acfa_u64),
        ("abc", 0x3a912f483a4ece31),
        ("abcd", 0xf75a3b8a1499428d),
        ("abcdefgh", 0x4382a8d0fe8edb17),
        ("abcdefghi", 0x66c7fa4eb3fab8d1),
        ("0123456789abcdef", 0x099d21e99dac3317),
        ("0123456789abcdefg", 0x0affc467e579303a),
        ("0123456789abcdef0123456789abcdef", 0x186c0e3ffd9476f6),
        ("0123456789abcdef0123456789abcdef!", 0x374136f0f387cb59),
        ("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", 0x265291bf4fc91651),
        ("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef!", 0x2c871587cfd6cc6a),
        ("dlc_fr.manifest.sii", 0x2c381cb0645abd46),
    ] {
        assert_eq!(city_hash64(s.as_bytes()), h, "{s}");
    }
}

#[test]
fn archives_piegees_refusees_sans_paniquer() {
    let d = dossier_temporaire("piegees");
    let chemin = d.join("piege.scs");
    let ouvrir = |octets: &[u8]| {
        std::fs::write(&chemin, octets).unwrap();
        Archive::ouvrir(&chemin)
    };
    let saine = fabriquer(&[("a.sii", b"contenu", true)], &[("", &["/x", "a.sii"])]);
    let poser = |i: usize, v: &[u8]| {
        let mut a = saine.clone();
        a[i..i + v.len()].copy_from_slice(v);
        a
    };
    assert!(ouvrir(&poser(6, &1u16.to_le_bytes())).err().unwrap().contains("salée"));
    assert!(ouvrir(&poser(12, &u32::MAX.to_le_bytes())).is_err(), "nombre d'entrées énorme");
    assert!(ouvrir(&poser(12, &(1u32 << 21).to_le_bytes())).is_err(), "table annoncée trop grande");
    assert!(ouvrir(&poser(28, &u64::MAX.to_le_bytes())).is_err(), "table hors du fichier");

    // données hors du fichier : refusées avant d'allouer
    let mut a = ouvrir(&fabriquer_avec(&[("a.sii", b"contenu", true)], &[], |m| m[4] = u32::MAX)).unwrap();
    assert!(a.lire("a.sii").err().unwrap().contains("hors de l'archive"));
    // index de métadonnée hors de la table : entrée sans données, erreur nette
    let mut a = ouvrir(&fabriquer_avec(&[("a.sii", b"contenu", true)], &[], |m| m[0] = 0x80ff_ffff)).unwrap();
    assert!(a.lire("a.sii").is_err());
    // bombe zlib : taille annoncée sans rapport avec les octets compressés
    let mut a = ouvrir(&fabriquer_avec(&[("a.sii", b"contenu", true)], &[], |m| m[2] = 60 << 20)).unwrap();
    assert!(a.lire("a.sii").err().unwrap().contains("taux"));
    // liste de dossier qui annonce 200 noms sans les contenir
    let mut a = ouvrir(&fabriquer(&[("faux/", &[200, 0, 0, 0, 1], true)], &[])).unwrap();
    assert!(a.lister("faux").err().unwrap().contains("liste illisible"));
    let _ = std::fs::remove_dir_all(d);
}

