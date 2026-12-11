use super::*;
use crate::cityhash::city_hash64;
use crate::accessoires::{accessoires, vehicule_valide, vehicules};
use crate::contenus::{reconnaitre, Contenu};
use crate::sii::lire_blocs;
use crate::locale::{langue_valide, lire_traductions, traductions_du_jeu};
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
    let cat = CatalogueDlc { dlc: vec![dlc], ..Default::default() };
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
    let cat = lister_dlc(&d, "fr_fr").unwrap();
    let ids: Vec<_> = cat.dlc.iter().map(|x| (x.fichier.as_str(), x.id.as_str(), x.source)).collect();
    assert_eq!(ids, vec![("dlc_dutch_style", "eut2_dtchstl", "dossier"), ("dlc_fr", "eut2_fr", "archive"), ("dlc_rattrape", "eut2_ratt", "dossier")]);
    // l'archive abîmée, et locale.scs absent (noms de secours) : raisons gardées
    let illisibles: Vec<_> = cat.illisibles.iter().map(|(f, _)| f.as_str()).collect();
    assert_eq!(illisibles, vec!["dlc_abime.scs", "locale.scs"]);
    // manifeste avec features[]: map, archive sans dossier : genre lu dans le manifeste seulement
    assert_eq!(cat.dlc[1].contenus, vec![Contenu::Carte]);
    // pas de locale.scs : noms de secours, signalés
    assert!(!cat.libelles_du_jeu);
    assert_eq!(cat.libelles[0], (Contenu::Vehicules, "Véhicules".to_string()));
    assert!(lister_dlc(&d, "../x").is_err());
    let _ = std::fs::remove_dir_all(d);
}

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue -- --ignored --nocapture`
/// (ou le dossier d'American Truck Simulator : mêmes vérifications, sauf les DLC propres à ETS2)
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
    let cat = lister_dlc(&jeu, "fr_fr").unwrap();
    let libelle = |c: Contenu| cat.libelles.iter().find(|(x, _)| *x == c).unwrap().1.clone();
    for d in &cat.dlc {
        let genres: Vec<String> = d.contenus.iter().map(|c| libelle(*c)).collect();
        println!("{} | {} | {} | {:?} | {}", d.fichier, d.id, d.nom, d.fonctions, genres.join(", "));
    }
    println!("{} DLC, illisibles : {:?}, libellés du jeu : {} {:?}", cat.dlc.len(), cat.illisibles, cat.libelles_du_jeu, cat.libelles);
    assert!(cat.libelles_du_jeu);
    assert!(cat.dlc.iter().all(|d| !d.contenus.is_empty()), "DLC sans genre");
    let genre = |id: &str| cat.dlc.iter().find(|d| d.id == id).map(|d| d.contenus[0]); // premier genre listé
    if cat.dlc.iter().any(|d| d.jeu == "eut2") {
        assert!(cat.dlc.iter().any(|d| d.id == "eut2_dtchstl"));
        assert_eq!(genre("eut2_fr"), Some(Contenu::Carte));
        assert_eq!(genre("eut2_krone"), Some(Contenu::Remorques));
        assert_eq!(genre("eut2_vlvfh6"), Some(Contenu::Vehicules));
        assert_eq!(genre("eut2_heavy_cargo"), Some(Contenu::Cargaisons));
        assert_eq!(genre("eut2_flags_fr"), Some(Contenu::Peintures));
        assert_eq!(genre("eut2_toys"), Some(Contenu::Accessoires));
    }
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

#[test]
fn traductions_lues() {
    let texte = "#+ DLC browser.\n\tkey[]: \"dlc_category_map\"\n\tval[]: \"Carte\" #+ Button/tab, \"court\"\n\n    key[]: \"cite\"\n\tval[]: \"Il dit \\\"oui\\\"\"\n\tkey[]: \"sans_valeur\"\n\tkey[]: \"seule\"\n\tval[]: \"Seule\"\n\tkey[]: \"ouverte\"\n\tval[]: \"sans fin\n";
    let t = lire_traductions(texte, None);
    assert_eq!(t["dlc_category_map"], "Carte");
    assert_eq!(t["cite"], "Il dit \"oui\"");
    assert_eq!(t["seule"], "Seule");
    assert!(!t.contains_key("sans_valeur"));
    assert!(!t.contains_key("ouverte"), "valeur sans guillemet fermant ignorée");
    let gardees = lire_traductions(texte, Some(&["seule"]));
    assert_eq!(gardees.len(), 1);
    assert!(langue_valide("fr_fr") && langue_valide("en_us"));
    for l in ["", "fr", "FR_FR", "../../", "fr-fr", "fr_fr/x"] {
        assert!(!langue_valide(l), "{l}");
    }
}

fn genres_de(nom: &str, dossiers: &[(&str, &[&str])], fonctions: &[&str]) -> (Vec<Contenu>, bool) {
    let d = dossier_temporaire(nom);
    let chemin = d.join("dlc_x.scs");
    std::fs::write(&chemin, fabriquer(&[], dossiers)).unwrap();
    let mut a = Archive::ouvrir(&chemin).unwrap();
    let f: Vec<String> = fonctions.iter().map(|s| s.to_string()).collect();
    let r = reconnaitre(Some(&mut a), &f);
    let _ = std::fs::remove_dir_all(d);
    r
}

#[test]
fn genres_reconnus_dans_l_archive() {
    use Contenu::*;
    let tout = genres_de(
        "genres1",
        &[
            ("", &["/def", "/map"]),
            ("def", &["/vehicle", "/cargo"]),
            ("def/vehicle", &["/truck", "/trailer_dealer", "/f_tire"]),
            ("def/vehicle/truck", &["/marque.modele"]),
            ("def/vehicle/truck/marque.modele", &["/paint_job"]),
        ],
        &[],
    );
    assert_eq!(tout, (vec![Remorques, Carte, Cargaisons, Accessoires, Peintures], false));
    // chaque autre règle, seule
    assert_eq!(genres_de("g2", &[("def", &["/vehicle"]), ("def/vehicle", &["/truck_dealer"])], &[]).0, vec![Vehicules]);
    assert_eq!(genres_de("g3", &[("def", &["/vehicle"]), ("def/vehicle", &["/trailer_defs"])], &[]).0, vec![Remorques]);
    assert_eq!(genres_de("g4", &[("def", &["/vehicle"]), ("def/vehicle", &["/addon_hookups"])], &[]).0, vec![Accessoires]);
    let remorque = genres_de(
        "g5",
        &[("def/vehicle", &["/trailer_owned"]), ("def/vehicle/trailer_owned", &["/r.x"]), ("def/vehicle/trailer_owned/r.x", &["/paint_job", "/accessory"])],
        &[],
    );
    assert_eq!(remorque.0, vec![Accessoires, Peintures]);
    assert_eq!(genres_de("g6", &[], &["oversize"]).0, vec![Cargaisons]);
    assert_eq!(reconnaitre(None, &["cargo".into(), "map".into()]), (vec![Carte, Cargaisons], false));
    assert!(reconnaitre(None, &[]).0.is_empty());
}

#[test]
fn dossier_abime_signale() {
    let d = dossier_temporaire("genres_abimes");
    // def/vehicle annonce 200 noms sans les contenir : genre peut-être manquant, signalé
    let archive = fabriquer(
        &[("dlc_x.manifest.sii", MANIFESTE.replace("eut2_fr", "eut2_x").as_bytes(), true), ("def/vehicle/", &[200, 0, 0, 0, 1], true)],
        &[("def", &["/vehicle"])],
    );
    std::fs::write(d.join("dlc_x.scs"), archive).unwrap();
    let cat = lister_dlc(&d, "fr_fr").unwrap();
    assert_eq!(cat.dlc[0].contenus, vec![Contenu::Carte]);
    assert!(cat.illisibles.iter().any(|(f, e)| f == "dlc_x.scs" && e == crate::GENRES_PARTIELS));
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn libelles_lus_dans_la_langue_du_jeu() {
    let d = dossier_temporaire("langue");
    let mut sui = String::new();
    for c in crate::contenus::TOUS {
        sui.push_str(&format!("\tkey[]: \"{}\"\n\tval[]: \"[{}]\"\n", c.cle_du_jeu(), c.cle()));
    }
    std::fs::write(d.join("locale.scs"), fabriquer(&[("locale/de_de/localization.sui", sui.as_bytes(), true)], &[])).unwrap();
    let mut erreurs = Vec::new();
    assert_eq!(traductions_du_jeu(&d, "de_de", &["dlc_category_map"], &mut erreurs)["dlc_category_map"], "[carte]");
    assert!(traductions_du_jeu(&d, "fr_fr", &["dlc_category_map"], &mut erreurs).is_empty());
    assert!(erreurs.is_empty());
    let cat = lister_dlc(&d, "de_de").unwrap();
    assert!(cat.libelles_du_jeu && cat.illisibles.is_empty());
    assert_eq!(cat.vers_json()["libelles"]["peintures"], "[peintures]");
    let _ = std::fs::remove_dir_all(d);
}

const BLOCS: &str = "SiiNunit\n{\n/* bloc\n   commenté */\naccessory_addon_painted_data : dlb.fh16_2012.r_grill\n{\n\tname: \"@@r_grill_dutch@@\" # nom\n\tprice: 13800\n\tunlock: 0\n\tpart_type: aftermarket\n\texterior_model: \"/vehicle/x.pmd\"\n\tdefault_color: (0.03, 0.04, 0.05)\n\tsuitable_for[]: \"l2h3.volvo.fh16_2012.cabin\"\n\tsuitable_for[]: \"l2h3_8x4.volvo.fh16_2012.cabin\"\n\tconflict_with[]: \"shape7.volvo.fh16.sunshld\"\n@include \"/def/commun.sui\"\n}\naccessory_addon_int_data: oreiller.volvo.fh16_2012.l_pillow {\n\tname: \"@@inconnu@@\"\n\tprice: 90\n\tinterior_model: \"/x_int.pmd\"\n}\nphysics_patch_data : .patch.phys_data\n{\n\tmaterial: \"/x.mat\"\n}\n}\n";

#[test]
fn blocs_sii_lus() {
    let l = lire_blocs(BLOCS);
    let b = &l.blocs;
    assert!(!l.abime);
    assert_eq!(b.len(), 3);
    assert_eq!(b[0].genre, "accessory_addon_painted_data");
    assert_eq!(b[0].nom, "dlb.fh16_2012.r_grill");
    assert_eq!(b[0].valeur("name"), Some("@@r_grill_dutch@@"));
    assert_eq!(b[0].valeur("default_color"), Some("(0.03, 0.04, 0.05)"));
    assert_eq!(b[0].liste("suitable_for").len(), 2);
    assert_eq!(b[1].nom, "oreiller.volvo.fh16_2012.l_pillow", "en-tête et accolade sur la même ligne");
    assert_eq!(b[2].genre, "physics_patch_data");
    // fichiers abîmés : pas de panique, rien d'inventé
    for t in ["", "}", "{\n{\n", "a : b\n{\nprix: 1\n", "a : b {\n/* jamais fermé", "\u{0}\u{ffff}:\u{0}"] {
        let _ = lire_blocs(t);
    }
    let l = lire_blocs("a : b\n{\nprix: 1\n");
    assert!(l.blocs.is_empty() && l.abime, "bloc jamais fermé : jeté et signalé");
    // un « } » manquant ne fait pas disparaître les blocs suivants
    let l = lire_blocs("a : un {\nprix: 1\nb : deux {\nprix: 2\n}\nc : trois {\nprix: 3\n}\n");
    let noms: Vec<_> = l.blocs.iter().map(|b| b.nom.as_str()).collect();
    assert_eq!(noms, vec!["deux", "trois"]);
    assert!(l.abime);
}

#[test]
fn vehicule_verifie_avant_tout_chemin() {
    assert!(vehicule_valide("truck/scania.s_2016") && vehicule_valide("trailer_owned/krone.coolliner"));
    for v in ["", "truck", "truck/", "bus/x", "truck/../x", "truck/a/b", "truck/A", "truck\\x", "truck/x y", "truck/.", "truck/.x"] {
        assert!(!vehicule_valide(v), "{v}");
    }
}

fn archive_d_accessoires(base: &str, fichiers: &[(&str, &str)]) -> Vec<u8> {
    let chemins: Vec<(String, &str)> = fichiers.iter().map(|(f, t)| (format!("{base}/r_grill/{f}"), *t)).collect();
    let contenu: Vec<(&str, &[u8], bool)> = chemins.iter().map(|(c, t)| (c.as_str(), t.as_bytes(), true)).collect();
    let noms: Vec<&str> = fichiers.iter().map(|(f, _)| *f).collect();
    let slot = format!("{base}/r_grill");
    fabriquer(
        &contenu,
        &[("def/vehicle/truck", &["/volvo.fh16_2012"]), ("def/vehicle/truck/volvo.fh16_2012", &["/accessory"]), (base, &["/r_grill"]), (&slot, &noms)],
    )
}

#[test]
fn accessoires_du_jeu_des_dlc_et_du_dossier() {
    let d = dossier_temporaire("accessoires");
    let base = "def/vehicle/truck/volvo.fh16_2012/accessory";
    let technique = "x : vide.volvo.fh16_2012.r_grill\n{\n\texterior_model: \"/v.pmd\"\n}\n";
    let technique = technique.replace("x :", "accessory_addon_data :");
    std::fs::write(d.join("def.scs"), archive_d_accessoires(base, &[("a.sii", BLOCS), ("c.sii", &technique)])).unwrap();
    // le DLC réécrit a.sii avec un seul bloc : le fichier remplace celui du jeu, l'oreiller disparaît
    let rampe_seule = BLOCS.replace("13800", "100");
    let rampe_seule = rampe_seule.split("accessory_addon_int_data").next().unwrap().to_string() + "}\n";
    std::fs::write(d.join("dlc_x.scs"), archive_d_accessoires(base, &[("a.sii", &rampe_seule)])).unwrap();
    std::fs::write(d.join("dlc_abime.scs"), b"SCS#").unwrap();
    // fichiers posés dans le dossier du jeu, dont un abîmé
    let pose = d.join("def/vehicle/truck/volvo.fh16_2012/accessory/codrv_plate");
    std::fs::create_dir_all(&pose).unwrap();
    std::fs::write(pose.join("lbox.sii"), "SiiNunit\n{\naccessory_addon_data : lbox.volvo.fh16_2012.codrv_plate\n{\n\tname: \"@@Lightbox@@\"\n\tprice: 500\n}\n}\n").unwrap();
    std::fs::write(pose.join("abime.sii"), "accessory_addon_data : abime.x.codrv_plate\n{\n\tprice: 1\n").unwrap();
    // noms traduits
    let sui = "\tkey[]: \"r_grill_dutch\"\n\tval[]: \"Rampe hollandaise\"\n\tkey[]: \"r_grill\"\n\tval[]: \"Grille arrière\"\n";
    std::fs::write(d.join("locale.scs"), fabriquer(&[("locale/fr_fr/accessories.sui", sui.as_bytes(), true)], &[])).unwrap();

    assert_eq!(vehicules(&d).unwrap(), vec!["truck/volvo.fh16_2012"]);
    let r = accessoires(&d, "truck/volvo.fh16_2012", "fr_fr").unwrap();
    let ids: Vec<_> = r.accessoires.iter().map(|a| (a.emplacement.as_str(), a.id.as_str(), a.source.as_str())).collect();
    assert_eq!(
        ids,
        vec![
            ("codrv_plate", "lbox.volvo.fh16_2012.codrv_plate", "dossier"),
            ("r_grill", "dlb.fh16_2012.r_grill", "dlc_x.scs"),
            ("r_grill", "vide.volvo.fh16_2012.r_grill", "def.scs"),
        ]
    );
    let rampe = &r.accessoires[1];
    assert_eq!((rampe.nom.as_str(), rampe.prix, rampe.niveau), ("Rampe hollandaise", Some(100), Some(0)));
    assert!(rampe.peint && !rampe.interieur && rampe.nom_traduit && rampe.propose);
    assert_eq!(rampe.couleur_par_defaut, Some([0.03, 0.04, 0.05]));
    assert_eq!(rampe.compatible_avec.len(), 2);
    assert_eq!(rampe.incompatible_avec, vec!["shape7.volvo.fh16.sunshld"]);
    assert_eq!((r.accessoires[0].nom.as_str(), r.accessoires[0].nom_traduit), ("Lightbox", false), "clé sans traduction : gardée sans ses @@");
    assert!(!r.accessoires[2].propose && r.accessoires[2].nom.is_empty(), "pièce technique : pas proposée");
    let illisibles: Vec<_> = r.illisibles.iter().map(|(f, e)| format!("{f} : {e}")).collect();
    assert_eq!(illisibles.len(), 2, "{illisibles:?}");
    assert!(illisibles[0].starts_with("dlc_abime.scs"));
    assert_eq!(illisibles[1], "dossier:codrv_plate/abime.sii : bloc non fermé");
    assert_eq!(r.vers_json()["accessoires"][1]["couleurParDefaut"][2], 0.05);
    assert_eq!(r.vers_json()["nomsEmplacements"], json!({ "r_grill": "Grille arrière" }), "emplacement sans texte : absent");
    assert!(accessoires(&d, "truck/../../x", "fr_fr").is_err());
    assert!(accessoires(&d, "truck/volvo.fh16_2012", "../x").is_err());
    assert!(accessoires(&d, "truck/absent", "fr_fr").unwrap().accessoires.is_empty());
    let _ = std::fs::remove_dir_all(d);
}

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue vrais_accessoires -- --ignored --nocapture`
#[test]
#[ignore]
fn vrais_accessoires() {
    let jeu = PathBuf::from(std::env::var("TCH_JEU").expect("TCH_JEU = dossier du jeu"));
    let debut = std::time::Instant::now();
    let v = vehicules(&jeu).unwrap();
    println!("{} véhicules en {:?} : {:?}", v.len(), debut.elapsed(), v);
    assert!(!v.is_empty());
    for vehicule in v.iter().filter(|v| v.ends_with("daf.2021") || v.ends_with("scania.s_2016")) {
        let debut = std::time::Instant::now();
        let r = accessoires(&jeu, vehicule, "fr_fr").unwrap();
        let peints = r.accessoires.iter().filter(|a| a.peint).count();
        let poses = r.accessoires.iter().filter(|a| a.source == "dossier").count();
        let cles = r.accessoires.iter().filter(|a| a.propose && !a.nom_traduit).count();
        println!("{vehicule} : {} accessoires en {:?}, {peints} peints, {poses} du dossier, {cles} noms non traduits, illisibles {:?}", r.accessoires.len(), debut.elapsed(), r.illisibles);
        for a in r.accessoires.iter().step_by(97) {
            println!("  {} | {} | {} | {:?} € | niv. {:?} | {:?} | peint {} | {}", a.emplacement, a.id, a.nom, a.prix, a.niveau, a.origine, a.peint, a.source);
        }
        assert!(r.accessoires.len() > 100);
        assert!(r.illisibles.is_empty());
    }
}

#[test]
fn textes_anglais_du_jeu_avant_les_noms_de_secours() {
    let d = dossier_temporaire("repli");
    // fr_fr ne donne que « Carte » ; en_us donne tout ; « Peintures » n'existe dans aucune langue
    let fr = "\tkey[]: \"dlc_category_map\"\n\tval[]: \"Carte\"\n";
    let mut en = String::new();
    for c in crate::contenus::TOUS.iter().filter(|c| **c != Contenu::Peintures) {
        en.push_str(&format!("\tkey[]: \"{}\"\n\tval[]: \"EN {}\"\n", c.cle_du_jeu(), c.cle()));
    }
    std::fs::write(
        d.join("locale.scs"),
        fabriquer(&[("locale/fr_fr/localization.sui", fr.as_bytes(), true), ("locale/en_us/localization.sui", en.as_bytes(), true)], &[]),
    )
    .unwrap();
    let cat = lister_dlc(&d, "fr_fr").unwrap();
    let nom = |c: Contenu| cat.libelles.iter().find(|(x, _)| *x == c).unwrap().1.clone();
    assert_eq!(nom(Contenu::Carte), "Carte", "la langue choisie passe d'abord");
    assert_eq!(nom(Contenu::Remorques), "EN remorques", "puis les textes anglais du jeu");
    assert_eq!(nom(Contenu::Peintures), "Peintures", "puis seulement le nom de secours");
    assert!(!cat.libelles_du_jeu);
    // langue absente de l'archive : tout en anglais
    let cat = lister_dlc(&d, "pt_br").unwrap();
    assert_eq!(cat.libelles[0].1, "EN vehicules");
    assert!(cat.illisibles.is_empty());
    let _ = std::fs::remove_dir_all(d);
}

/// Abîme `locale/fr_fr/localization.sui` (taille annoncée fausse) dans une archive qui ne contient
/// que ce fichier et `locale/en_us/localization.sui`.
fn abimer_fr(m: &mut Vec<u32>) {
    let fr = city_hash64(b"locale/fr_fr/localization.sui");
    let en = city_hash64(b"locale/en_us/localization.sui");
    let rang = if fr < en { 0 } else { 1 };
    m[rang * 5 + 2] = 999;
}

#[test]
fn texte_illisible_remplace_par_l_anglais_et_signale() {
    let d = dossier_temporaire("repli_illisible");
    let fr = "\tkey[]: \"dlc_category_map\"\n\tval[]: \"Carte\"\n";
    let en = "\tkey[]: \"dlc_category_map\"\n\tval[]: \"Map\"\n";
    std::fs::write(
        d.join("locale.scs"),
        fabriquer_avec(&[("locale/fr_fr/localization.sui", fr.as_bytes(), true), ("locale/en_us/localization.sui", en.as_bytes(), true)], &[], abimer_fr),
    )
    .unwrap();
    let cat = lister_dlc(&d, "fr_fr").unwrap();
    assert_eq!(cat.libelles.iter().find(|(c, _)| *c == Contenu::Carte).unwrap().1, "Map");
    assert_eq!(cat.illisibles.len(), 1, "{:?}", cat.illisibles);
    assert_eq!(cat.illisibles[0].0, "locale.scs");
    // en_us demandé, clé absente : nom de secours, une seule lecture, aucune erreur
    let cat = lister_dlc(&d, "en_us").unwrap();
    assert_eq!(cat.libelles.iter().find(|(c, _)| *c == Contenu::Remorques).unwrap().1, "Remorques");
    assert!(cat.illisibles.is_empty());
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn nom_d_accessoire_en_anglais_si_absent_en_francais() {
    let d = dossier_temporaire("repli_accessoire");
    let base = "def/vehicle/truck/volvo.fh16_2012/accessory";
    std::fs::write(d.join("def.scs"), archive_d_accessoires(base, &[("a.sii", BLOCS)])).unwrap();
    let en = "\tkey[]: \"r_grill_dutch\"\n\tval[]: \"Dutch roof bar\"\n";
    std::fs::write(d.join("locale.scs"), fabriquer(&[("locale/en_us/accessories.sui", en.as_bytes(), true)], &[])).unwrap();
    let r = accessoires(&d, "truck/volvo.fh16_2012", "fr_fr").unwrap();
    let rampe = r.accessoires.iter().find(|a| a.id == "dlb.fh16_2012.r_grill").unwrap();
    assert_eq!((rampe.nom.as_str(), rampe.nom_traduit), ("Dutch roof bar", true));
    let _ = std::fs::remove_dir_all(d);
}

const REGLAGES: &str = "\tname: \"@@pj_bulles@@\"\n\tprice: 12500\n\tunlock: 5\n\tbase_color: (0.39, 0.5, 0.7)\n\tbase_color_locked: false\n\tcolor_variant[]: (0.1, 0.2, 0.3)\n\tcolor_variant[]: (1, 1, 1)\n\tmask_r_color: (0.1, 0.1, 0.2)\n\tmask_r_locked: true\n\tmask_g_color: (0, 0, 0)\n\tpart_type: \"aftermarket\"\n";

#[test]
fn livrees_du_jeu_des_dlc_et_du_dossier() {
    use crate::livrees::{livrees, Mode};
    let d = dossier_temporaire("livrees");
    let pj = "def/vehicle/truck/scania.s_2016/paint_job";
    let bulles = "SiiNunit\n{\naccessory_paint_job_data : bulles_a.scania.s_2016.paint_job\n{\n@include \"bulles_settings.sui\"\n\tpaint_job_mask: \"/vehicle/pj/bulles.tobj\"\n\tsuitable_for[]: \"highline.scania.s_2016.cabin\"\n}\n}\n";
    let unie = "SiiNunit\n{\naccessory_paint_job_data : color0.scania.s_2016.paint_job\n{\n\tname: \"@@pj_unie@@\"\n\tprice: 5200\n\tbase_color: (1, 1, 1)\n\tbase_color_locked: false\n\tstock: true\n}\n}\n";
    let metal = "SiiNunit\n{\naccessory_paint_job_data : met.scania.s_2016.paint_job\n{\n\tname: \"Metal\"\n\tpaint_job_mask: \"/vehicle/pj/met.tobj\"\n\tairbrush: true\n\tflipflake: true\n\tflake_color: (1, 1, 1)\n\tflake_color_locked: false\n\tflip_color: (0, 0, 0.4)\n\tbase_texture_override: true\n\talternate_uvset: true\n}\n}\n";
    let perdu = "accessory_paint_job_data : perdu.x.paint_job\n{\n@include \"absent.sui\"\n}\n}\n";
    let acc = "SiiNunit\n{\nsimple_paint_job_data : .ovr0\n{\n\tpaint_job_mask: \"/vehicle/pj/bulles_acc.tobj\"\n\tacc_list[]: \"sideskirt.4x2_p\"\n}\n}\n";
    let pj_acc = format!("{pj}/accessory");
    let base = fabriquer(
        &[
            (&format!("{pj}/fichier_bulles.sii"), bulles.as_bytes(), true),
            (&format!("{pj}/bulles_settings.sui"), REGLAGES.as_bytes(), true),
            (&format!("{pj}/color0.sii"), unie.as_bytes(), false),
            (&format!("{pj}/perdu.sii"), perdu.as_bytes(), true),
            (&format!("{pj_acc}/bulles_a.sii"), acc.as_bytes(), true),
        ],
        &[(pj, &["/accessory", "fichier_bulles.sii", "bulles_settings.sui", "color0.sii", "perdu.sii"]), (&pj_acc, &["bulles_a.sii"])],
    );
    std::fs::write(d.join("def.scs"), base).unwrap();
    // le DLC remplace les réglages : prix changé pour toutes les variantes qui les reprennent
    let reglages_dlc = REGLAGES.replace("12500", "99");
    std::fs::write(d.join("dlc_x.scs"), fabriquer(&[(&format!("{pj}/bulles_settings.sui"), reglages_dlc.as_bytes(), true)], &[(pj, &["bulles_settings.sui"])])).unwrap();
    // fichier posé dans le dossier du jeu
    let pose = d.join("def/vehicle/truck/scania.s_2016/paint_job");
    std::fs::create_dir_all(&pose).unwrap();
    std::fs::write(pose.join("met.sii"), metal).unwrap();
    let sui = "\tkey[]: \"pj_bulles\"\n\tval[]: \"Bulles\"\n";
    std::fs::write(d.join("locale.scs"), fabriquer(&[("locale/fr_fr/paintjobs.sui", sui.as_bytes(), true)], &[])).unwrap();

    let r = livrees(&d, "truck/scania.s_2016", "fr_fr").unwrap();
    let ids: Vec<_> = r.livrees.iter().map(|l| (l.id.as_str(), l.source.as_str())).collect();
    assert_eq!(ids, vec![("bulles_a.scania.s_2016.paint_job", "def.scs"), ("color0.scania.s_2016.paint_job", "def.scs"), ("met.scania.s_2016.paint_job", "dossier"), ("perdu.x.paint_job", "def.scs")]);
    let b = &r.livrees[0];
    assert_eq!((b.nom.as_str(), b.nom_traduit, b.prix, b.niveau), ("Bulles", true, Some(99), Some(5)));
    assert_eq!(b.modes, vec![Mode::Colormask]);
    let couleurs: Vec<_> = b.couleurs.iter().map(|c| (c.role, c.verrouillee)).collect();
    assert_eq!(couleurs, vec![("base", Some(false)), ("masque_r", Some(true)), ("masque_g", None)]);
    assert_eq!(b.variantes, vec![[0.1, 0.2, 0.3], [1.0, 1.0, 1.0]]);
    assert_eq!(b.compatible_avec, vec!["highline.scania.s_2016.cabin"]);
    assert_eq!(b.masques_accessoires[0].accessoires, vec!["sideskirt.4x2_p"]);
    assert_eq!(b.textures(), vec!["vehicle/pj/bulles.tobj", "vehicle/pj/bulles_acc.tobj"]);
    assert_eq!(b.definition, format!("{pj}/fichier_bulles.sii"), "masques reliés par l'id, pas par le fichier");
    let u = &r.livrees[1];
    assert!(u.modes.is_empty() && u.d_usine && u.masque.is_none());
    assert_eq!((u.nom.as_str(), u.nom_traduit), ("pj_unie", false), "clé sans traduction : gardée sans ses @@");
    let m = &r.livrees[2];
    assert_eq!(m.modes, vec![Mode::Airbrush, Mode::Flipflake, Mode::BaseOverride]);
    assert!(m.uv_alternatives);
    assert_eq!(m.couleurs.iter().map(|c| c.role).collect::<Vec<_>>(), vec!["paillettes", "reflet"]);
    let illisibles: Vec<_> = r.illisibles.iter().map(|(f, e)| format!("{f} : {e}")).collect();
    assert_eq!(illisibles, vec![format!("def.scs:{pj}/perdu.sii : inclusion introuvable : absent.sui")]);
    let j = r.vers_json();
    assert_eq!(j["livrees"][0]["modes"][0], "colormask");
    assert_eq!(j["livrees"][2]["modes"][2], "base_override");
    assert_eq!(j["livrees"][0]["couleurs"][2]["verrouillee"], Value::Null);
    assert_eq!(j["livrees"][0]["remplacableParMod"]["textures"][1], "vehicle/pj/bulles_acc.tobj");
    assert!(livrees(&d, "truck/../../x", "fr_fr").is_err());
    assert!(livrees(&d, "truck/scania.s_2016", "../x").is_err());
    assert!(livrees(&d, "truck/absent", "fr_fr").unwrap().livrees.is_empty());
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn inclusion_qui_se_reprend_elle_meme_bornee() {
    use crate::livrees::livrees;
    let d = dossier_temporaire("livrees-boucle");
    let pj = "def/vehicle/truck/x.y/paint_job";
    let a = "accessory_paint_job_data : a.x.y.paint_job\n{\n@include \"boucle.sui\"\n}\n";
    let boucle = "\tprice: 1\n@include \"boucle.sui\"\n";
    std::fs::write(d.join("def.scs"), fabriquer(&[(&format!("{pj}/a.sii"), a.as_bytes(), true), (&format!("{pj}/boucle.sui"), boucle.as_bytes(), true)], &[(pj, &["a.sii", "boucle.sui"])])).unwrap();
    let r = livrees(&d, "truck/x.y", "fr_fr").unwrap();
    assert_eq!(r.livrees[0].prix, Some(1));
    assert!(r.illisibles.iter().any(|(_, e)| e.contains("trop nombreuses ou trop profondes")));
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn inclusions_nombreuses_bornees() {
    use crate::livrees::livrees;
    let d = dossier_temporaire("livrees-bombe");
    let pj = "def/vehicle/truck/x.y/paint_job";
    let a = "accessory_paint_job_data : a.x.y.paint_job\n{\n@include \"b.sui\"\n}\n";
    let bombe = "\tprice: 1\n".to_string() + &"@include \"b.sui\"\n".repeat(1000);
    std::fs::write(d.join("def.scs"), fabriquer(&[(&format!("{pj}/a.sii"), a.as_bytes(), true), (&format!("{pj}/b.sui"), bombe.as_bytes(), true)], &[(pj, &["a.sii", "b.sui"])])).unwrap();
    let debut = std::time::Instant::now();
    let r = livrees(&d, "truck/x.y", "fr_fr").unwrap();
    assert!(debut.elapsed() < std::time::Duration::from_secs(5), "{:?}", debut.elapsed());
    assert_eq!(r.livrees[0].prix, Some(1));
    let _ = std::fs::remove_dir_all(d);
}

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue vraies_livrees -- --ignored --nocapture`
#[test]
#[ignore]
fn vraies_livrees() {
    use crate::livrees::livrees;
    let jeu = PathBuf::from(std::env::var("TCH_JEU").expect("TCH_JEU = dossier du jeu"));
    for vehicule in ["truck/scania.s_2016", "truck/daf.2021", "trailer_owned/scs.box"] {
        let debut = std::time::Instant::now();
        let r = livrees(&jeu, vehicule, "fr_fr").unwrap();
        let mut modes = std::collections::BTreeMap::new();
        for l in &r.livrees {
            *modes.entry(l.modes.iter().map(|m| m.cle()).collect::<Vec<_>>().join("+")).or_insert(0) += 1;
        }
        let libres = r.livrees.iter().filter(|l| l.couleurs.iter().any(|c| c.verrouillee == Some(false))).count();
        let non_traduits = r.livrees.iter().filter(|l| !l.nom_traduit).count();
        println!("{vehicule} : {} livrées en {:?}, modes {modes:?}, {libres} avec couleur libre, {non_traduits} noms non traduits, illisibles {:?}", r.livrees.len(), debut.elapsed(), r.illisibles);
        for l in r.livrees.iter().step_by(37) {
            println!("  {} | {} | {:?} € | niv. {:?} | {:?} | {} textures | {}", l.id, l.nom, l.prix, l.niveau, l.modes, l.textures().len(), l.source);
        }
        if vehicule.starts_with("truck/") {
            assert!(r.livrees.len() > 20);
        }
    }
}

#[test]
fn vehicules_nommes_dans_la_langue_du_jeu() {
    use crate::vehicules::vehicules_nommes;
    let d = dossier_temporaire("vehicules-nommes");
    let data_camion = "SiiNunit\n{\naccessory_truck_data : vehicle.scania.s_2016\n{\n\tinfo[]: \"@@brand_scania@@\"\n\tinfo[]: \"@@series_s@@\"\n\tinfo[]: \"@@series_autre@@\"\n}\n}\n";
    let data_remorque = "SiiNunit\n{\naccessory_trailer_data : vehicle.scs.box\n{\n\tinfo[]: \"\"\n\tinfo[]: \"@@series_box@@\"\n}\n}\n";
    let base = fabriquer(
        &[
            ("def/vehicle/truck/scania.s_2016/data.sii", data_camion.as_bytes(), true),
            ("def/vehicle/trailer_owned/scs.box/data.sii", data_remorque.as_bytes(), true),
            ("def/vehicle/truck/sans.nom/data.sii", b"SiiNunit\n{\n}\n", true),
        ],
        &[
            ("def/vehicle/truck", &["/scania.s_2016", "/sans.nom"]),
            ("def/vehicle/truck/scania.s_2016", &["/accessory", "data.sii"]),
            ("def/vehicle/truck/scania.s_2016/accessory", &[]),
            ("def/vehicle/truck/sans.nom", &["/accessory", "data.sii"]),
            ("def/vehicle/truck/sans.nom/accessory", &[]),
            ("def/vehicle/trailer_owned", &["/scs.box"]),
            ("def/vehicle/trailer_owned/scs.box", &["/accessory", "data.sii"]),
            ("def/vehicle/trailer_owned/scs.box/accessory", &[]),
        ],
    );
    std::fs::write(d.join("def.scs"), base).unwrap();
    let sii = "SiiNunit\n{\nlocalization_db : .localization\n{\n\tkey[]: \"brand_scania\"\n\tval[]: \"Scania\"\n\tkey[]: \"series_s\"\n\tval[]: \"S\"\n}\n}\n";
    std::fs::write(d.join("locale.scs"), fabriquer(&[("locale/fr_fr/local.sii", sii.as_bytes(), true)], &[])).unwrap();
    let r = vehicules_nommes(&d, "fr_fr").unwrap();
    let noms: Vec<_> = r.vehicules.iter().map(|v| (v.id.as_str(), v.nom.as_str(), v.nom_traduit)).collect();
    assert_eq!(
        noms,
        vec![
            ("trailer_owned/scs.box", "series_box", false),
            ("truck/sans.nom", "sans.nom", false),
            ("truck/scania.s_2016", "Scania S", true),
        ]
    );
    assert_eq!(r.vers_json()["vehicules"][2]["groupe"], "truck");
    assert!(vehicules_nommes(&d, "../x").is_err());
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn cache_lie_a_l_empreinte_du_jeu() {
    use crate::cache::{empreinte_du_jeu, Cache};
    let d = dossier_temporaire("cache");
    let jeu = d.join("jeu");
    std::fs::create_dir_all(&jeu).unwrap();
    std::fs::write(jeu.join("def.scs"), b"a").unwrap();
    let e1 = empreinte_du_jeu(&jeu).unwrap();
    assert_eq!(e1, empreinte_du_jeu(&jeu).unwrap(), "stable");
    let cache = Cache::new(d.join("cache"));
    let mut appels = 0;
    let mut lire = |c: &Cache, e: &str| c.obtenir("ets2/truck/x.y", e, || { appels += 1; Ok(json!({ "n": 1, "illisibles": [] })) }).unwrap();
    assert_eq!(lire(&cache, &e1)["n"], 1);
    assert_eq!(lire(&cache, &e1)["n"], 1);
    // nouveau cache (appli relancée) : relu dans le fichier, sans calcul
    let cache2 = Cache::new(d.join("cache"));
    lire(&cache2, &e1);
    // jeu mis à jour : nouvelle empreinte, nouveau calcul
    std::fs::write(jeu.join("dlc_x.scs"), b"bb").unwrap();
    let e2 = empreinte_du_jeu(&jeu).unwrap();
    assert_ne!(e1, e2);
    lire(&cache2, &e2);
    assert_eq!(appels, 2);
    assert!(std::fs::read_dir(d.join("cache")).unwrap().flatten().all(|f| f.file_name().to_string_lossy() == "ets2~truck~x.y.json"));
    // résultat avec un fichier illisible : pas écrit sur le disque, erreur gardée en mémoire seulement
    let cache3 = Cache::new(d.join("cache3"));
    cache3.obtenir("k", &e2, || Ok(json!({ "illisibles": [{ "fichier": "x" }] }))).unwrap();
    assert!(!d.join("cache3").exists());
    assert!(cache3.obtenir("k2", &e2, || Err("non".into())).is_err());
    let _ = std::fs::remove_dir_all(d);
}

/// Sur le vrai jeu : `TCH_JEU="D:\ETS2 - copie" cargo test -p tch-catalogue vrais_noms -- --ignored --nocapture`
#[test]
#[ignore]
fn vrais_noms() {
    use crate::vehicules::vehicules_nommes;
    let jeu = PathBuf::from(std::env::var("TCH_JEU").expect("TCH_JEU = dossier du jeu"));
    let debut = std::time::Instant::now();
    let r = vehicules_nommes(&jeu, "fr_fr").unwrap();
    let non = r.vehicules.iter().filter(|v| !v.nom_traduit).map(|v| v.id.as_str()).collect::<Vec<_>>();
    println!("{} modèles en {:?}, non traduits {non:?}, illisibles {:?}", r.vehicules.len(), debut.elapsed(), r.illisibles);
    for v in r.vehicules.iter().step_by(9) {
        println!("  {} | {}", v.id, v.nom);
    }
    let debut = std::time::Instant::now();
    println!("empreinte {} en {:?}", crate::cache::empreinte_du_jeu(&jeu).unwrap(), debut.elapsed());
}

#[test]
fn cache_d_un_ancien_format_relu() {
    use crate::cache::{Cache, FORMAT};
    let d = dossier_temporaire("cache-format");
    std::fs::write(d.join("k.json"), json!({ "format": FORMAT - 1, "empreinte": "e", "donnees": { "vieux": true } }).to_string()).unwrap();
    let v = Cache::new(d.clone()).obtenir("k", "e", || Ok(json!({ "neuf": true }))).unwrap();
    assert_eq!(v, json!({ "neuf": true }), "fichier d'une autre forme : recalculé");
    let relu: Value = serde_json::from_slice(&std::fs::read(d.join("k.json")).unwrap()).unwrap();
    assert_eq!(relu["format"], FORMAT);
    assert!(!d.join("k.json.tmp").exists());
    let _ = std::fs::remove_dir_all(d);
}
