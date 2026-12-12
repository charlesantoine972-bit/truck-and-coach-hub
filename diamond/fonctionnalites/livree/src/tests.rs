use super::*;
use std::sync::Mutex;

/// Un seul travail à la fois (EN_COURS est global) : les essais qui lancent un programme passent l'un après l'autre.
static SERIE: Mutex<()> = Mutex::new(());

fn dossier(nom: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("tch-livree-essai-{nom}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

/// Faux `gabarits.js` : écrit `script` (JavaScript) dans un dossier, renvoie ce dossier.
fn faux_programme(nom: &str, script: &str) -> PathBuf {
    let d = dossier(nom);
    std::fs::write(d.join("gabarits.js"), script).unwrap();
    d
}

fn node_present() -> bool {
    Command::new("node").arg("--version").output().is_ok_and(|o| o.status.success())
}

#[test]
fn identifiants_de_vehicule() {
    for ok in ["volvo.fh_2024", "scania.touring_23", "krone.coolliner", "a"] { assert!(vehicule_valide(ok), "{ok}"); }
    for non in ["", "..", "../x", "a..b", ".a", "a.", "Volvo.fh", "a b", "a/b", "a\\b", "c:x", "--json", &"a".repeat(65)] {
        assert!(!vehicule_valide(non), "{non}");
    }
}

#[test]
fn langues() {
    assert!(langue_valide("fr_fr") && langue_valide("en_us"));
    for non in ["", "fr", "FR_FR", "fr-fr", "fr_fra", "../_x", "--json"] { assert!(!langue_valide(non), "{non}"); }
}

#[test]
fn chemins_hors_du_dossier_refuses() {
    let r = dossier("chemins");
    std::fs::create_dir_all(r.join("Camions/Volvo FH6")).unwrap();
    std::fs::write(r.join("Camions/Volvo FH6/cab.png"), b"x").unwrap();
    std::fs::write(r.with_extension("png"), b"x").unwrap(); // à côté du dossier, pas dedans
    assert!(chemin_sur(&r, "Camions/Volvo FH6/cab.png").is_ok());
    assert!(chemin_sur(&r, "Camions/Volvo FH6").is_ok());
    for non in ["", ".", "..", "../x.png", "Camions/../../x.png", "/etc/passwd", "C:x.png", "C:\\x.png", "Camions/absent.png"] {
        assert!(chemin_sur(&r, non).is_err(), "{non}");
    }
    let _ = std::fs::remove_file(r.with_extension("png"));
}

#[test]
fn apercu_en_image() {
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let r = dossier("apercu");
    std::fs::write(r.join("a.png"), [0x89, b'P', b'N', b'G']).unwrap();
    std::fs::write(r.join("a.txt"), b"x").unwrap();
    assert_eq!(apercu(&r, "a.png").unwrap(), "data:image/png;base64,iVBORw==");
    assert!(apercu(&r, "a.txt").is_err());
}

#[test]
fn export_sans_ecraser_et_jamais_dans_les_mods() {
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let r = dossier("export-src");
    let v = r.join("Camions/Volvo FH6");
    std::fs::create_dir_all(v.join("Accessoires")).unwrap();
    std::fs::write(v.join("cab.png"), b"1").unwrap();
    std::fs::write(v.join("Accessoires/jupe.png"), b"2").unwrap();
    std::fs::write(v.join("note.txt"), b"pas un template").unwrap();
    let dest = dossier("export-dest");
    let mods = dest.join("mod");
    std::fs::create_dir_all(&mods).unwrap();

    let a = exporter(&r, "Camions/Volvo FH6/cab.png", &dest, &[mods.clone()]).unwrap();
    assert_eq!(a["fichiers"], 1);
    let b = exporter(&r, "Camions/Volvo FH6/cab.png", &dest, &[mods.clone()]).unwrap();
    assert!(b["chemin"].as_str().unwrap().ends_with("cab (2).png"), "{b}");
    assert_eq!(std::fs::read(dest.join("cab.png")).unwrap(), b"1");

    let t = exporter(&r, "Camions/Volvo FH6", &dest, &[mods.clone()]).unwrap();
    assert_eq!(t["fichiers"], 2);
    assert!(dest.join("Volvo FH6/Accessoires/jupe.png").is_file());
    assert!(!dest.join("Volvo FH6/note.txt").exists());
    assert!(exporter(&r, "Camions/Volvo FH6", &dest, &[mods.clone()]).unwrap()["chemin"].as_str().unwrap().ends_with("Volvo FH6 (2)"));

    assert!(exporter(&r, "Camions/Volvo FH6/cab.png", &mods, &[mods.clone()]).is_err());
    assert!(exporter(&r, "Camions/Volvo FH6/cab.png", &v, &[]).is_err());   // dans le dossier des templates
    assert!(exporter(&r, "Camions/Volvo FH6/note.txt", &dest, &[]).is_err());
    assert!(exporter(&r, "../x.png", &dest, &[]).is_err());
}

#[test]
fn generation_avec_un_faux_programme() {
    if !node_present() { eprintln!("node absent : essai passé"); return; }
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    // Écrit un PNG sûr et annonce aussi un fichier hors du dossier (doit être ignoré).
    let prog = faux_programme("gen", r#"
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), sortie = a[1];
const dire = m => console.log(JSON.stringify(m));
dire({ type: 'debut', vehicules: 1 });
dire({ type: 'vehicule', id: a[3], nom: 'Volvo FH6', prevus: 2, categorie: 'truck' });
fs.mkdirSync(path.join(sortie, 'Camions/Volvo FH6'), { recursive: true });
// En-tête d'un PNG de 400 × 200 : la taille du template est lue sans le décoder
const png = Buffer.alloc(24); Buffer.from('89504e470d0a1a0a', 'hex').copy(png); png.write('IHDR', 12, 'latin1'); png.writeUInt32BE(400, 16); png.writeUInt32BE(200, 20);
fs.writeFileSync(path.join(sortie, 'Camions/Volvo FH6/cab.png'), png);
fs.writeFileSync(path.join(sortie, 'Camions/Volvo FH6/cab.tch3d'), 'TCH3');
console.log('ligne qui n est pas du JSON');
if (!a.includes('--3d')) process.exit(3);
dire({ type: 'template', id: a[3], sorte: 'cabine', nom: 'Globetrotter', fichier: 'Camions/Volvo FH6/cab.png', modele3d: 'Camions/Volvo FH6/cab.tch3d' });
dire({ type: 'template', id: a[3], sorte: 'cabine', nom: 'Piège 3D', fichier: 'Camions/Volvo FH6/cab.png', modele3d: '../../x.tch3d' });
dire({ type: 'template', id: a[3], sorte: 'cabine', nom: 'Piège', fichier: '../../x.png' });
dire({ type: 'fin', total: 1, erreurs: 0, code: 0 });
"#);
    let racine = dossier("gen-sortie");
    std::fs::write(racine.join("ancien.png"), b"x").unwrap();
    let vus = Mutex::new(Vec::new());
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let r = generer(&p, Path::new("jeu"), &racine, "volvo.fh_2024", "fr_fr", Duration::from_secs(60), &|m| vus.lock().unwrap().push(m)).unwrap();
    assert_eq!(r["nom"], "Volvo FH6");
    assert_eq!(r["dossier"], "Camions/Volvo FH6");
    let ts = r["templates"].as_array().unwrap();
    assert_eq!(ts.len(), 2);
    assert_eq!(ts[0]["taille"], json!([400, 200]), "pour écarter du mod un dessin d'une autre taille");
    assert_eq!(ts[0]["modele3d"], "Camions/Volvo FH6/cab.tch3d");
    assert!(ts[1].get("modele3d").is_none(), "modèle 3D hors du dossier ignoré");
    assert_eq!(modele3d(&racine, "Camions/Volvo FH6/cab.tch3d").unwrap(), "VENIMw==");
    assert!(modele3d(&racine, "Camions/Volvo FH6/cab.png").is_err());
    assert!(!racine.join("ancien.png").exists(), "dossier vidé avant");
    assert_eq!(vus.lock().unwrap().last().unwrap()["fait"], 2);
    assert!(!en_cours());
    // Valeurs refusées avant tout lancement
    assert!(generer(&p, Path::new("jeu"), &racine, "../x", "fr_fr", Duration::from_secs(5), &|_| {}).is_err());
    assert!(generer(&p, Path::new("jeu"), &racine, "volvo.fh", "--x", Duration::from_secs(5), &|_| {}).is_err());
}

#[test]
fn liste_avec_un_faux_programme() {
    if !node_present() { return; }
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let prog = faux_programme("liste", r#"
console.log(JSON.stringify({ type: 'liste', vehicules: [{ categorie: 'truck', id: 'volvo.fh_2024', nom: 'Volvo FH6' }, { categorie: 'truck', id: '../x', nom: 'Piège' }] }));
console.log(JSON.stringify({ type: 'fin', total: 2, erreurs: 0, code: 0 }));
"#);
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let l = lister(&p, Path::new("jeu"), "fr_fr", Duration::from_secs(60)).unwrap();
    assert_eq!(l, json!([{ "categorie": "truck", "id": "volvo.fh_2024", "nom": "Volvo FH6" }]));
}

#[test]
fn programme_trop_long_arrete() {
    if !node_present() { return; }
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let prog = faux_programme("long", "setInterval(() => {}, 1000);\n");
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let t0 = Instant::now();
    let e = lister(&p, Path::new("jeu"), "fr_fr", Duration::from_secs(2)).unwrap_err();
    assert!(e.contains("pas fini à temps"), "{e}");
    assert!(t0.elapsed() < Duration::from_secs(10));
    assert!(!en_cours());
}

#[test]
fn arret_demande_tue_le_programme() {
    if !node_present() { return; }
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let prog = faux_programme("arret", "setInterval(() => {}, 1000);
");
    let arreteur = std::thread::spawn(|| { std::thread::sleep(Duration::from_millis(800)); arreter(); });
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let t0 = Instant::now();
    let e = lister(&p, Path::new("jeu"), "fr_fr", Duration::from_secs(60)).unwrap_err();
    arreteur.join().unwrap();
    assert_eq!(e, "Arrêté.");
    assert!(t0.elapsed() < Duration::from_secs(10));
    assert!(!en_cours());
}

#[test]
fn erreur_du_programme_rapportee() {
    if !node_present() { return; }
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let prog = faux_programme("erreur", r#"
console.log(JSON.stringify({ type: 'erreur', message: 'véhicule inconnu : x.y' }));
console.log(JSON.stringify({ type: 'fin', total: 0, erreurs: 0, code: 1 }));
"#);
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let e = generer(&p, Path::new("jeu"), &dossier("erreur-sortie"), "x.y", "fr_fr", Duration::from_secs(60), &|_| {}).unwrap_err();
    assert!(e.contains("véhicule inconnu"), "{e}");
}

/// Vrai programme sur une vraie installation : `TCH_JEU=<dossier d'ETS2> cargo test -p tch-livree -- --ignored`.
#[test]
#[ignore]
fn vrai_jeu() {
    let Ok(jeu) = std::env::var("TCH_JEU") else { return };
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let prog = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../tch-livree");
    let p = Programme { node: Path::new("node"), dossier: &prog };
    let l = lister(&p, Path::new(&jeu), "fr_fr", DELAI_LISTE).unwrap();
    assert!(l.as_array().unwrap().iter().any(|v| v["categorie"] == "bus"));
    let racine = dossier("vrai");
    let r = generer(&p, Path::new(&jeu), &racine, "scania.touring_23", "fr_fr", DELAI_VEHICULE, &|_| {}).unwrap();
    assert!(!r["templates"].as_array().unwrap().is_empty(), "{r}");
    // Mod de livrée : chaque template qui peut en porter une reçoit son propre dessin comme livrée.
    let pieces: Vec<Value> = r["templates"].as_array().unwrap().iter().filter(|t| t["mod"] == true)
        .map(|t| json!({ "fichier": t["fichier"], "image": b64(&std::fs::read(racine.join(t["fichier"].as_str().unwrap())).unwrap()) })).collect();
    assert!(!pieces.is_empty(), "{r}");
    let dest = std::env::var("TCH_SORTIE").map_or_else(|_| dossier("vrai-mod"), PathBuf::from);
    let debut = Instant::now();
    let m = creer_mod(&racine, &json!({ "nom": "Essai TCH Touring", "pieces": pieces }), &dest, &[]).unwrap();
    eprintln!("mod : {m} en {:?}", debut.elapsed());
    assert!(m["cabines"].as_u64().unwrap() >= 1);
}

/// PNG RGBA uni de `w` × `h` (couleur `c`).
fn png_uni(w: u32, h: u32, c: [u8; 4]) -> Vec<u8> {
    let mut o = Vec::new();
    let mut e = png::Encoder::new(&mut o, w, h);
    e.set_color(png::ColorType::Rgba);
    e.set_depth(png::BitDepth::Eight);
    e.write_header().unwrap().write_image_data(&c.repeat((w * h) as usize)).unwrap();
    o
}

fn b64(o: &[u8]) -> String { base64::engine::general_purpose::STANDARD.encode(o) }

/// Racine de templates d'un FH6 : deux cabines, un châssis (sans livrée seule), un accessoire à texture propre.
fn racine_mod(nom: &str, categorie: &str) -> PathBuf {
    let r = dossier(nom);
    std::fs::create_dir_all(r.join("Camions/FH6/Accessoires")).unwrap();
    for f in ["cab1.png", "cab2.png", "chassis.png"] { std::fs::write(r.join("Camions/FH6").join(f), png_uni(16, 8, [0, 0, 0, 255])).unwrap(); }
    std::fs::write(r.join("Camions/FH6/Accessoires/pare-soleil.png"), png_uni(8, 8, [0, 0, 0, 255])).unwrap();
    let m = |sorte: &str, nom: &str, extra: Value| { let mut v = json!({ "sorte": sorte, "nom": nom }); v.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone()); v };
    let pieces = [
        scs::piece(&m("cabine", "Globetrotter", json!({ "fiches": ["l3h3.volvo.fh_2024.cabin", "l3h34_8x4.volvo.fh_2024.cabin", "../../x", "\"evil\".a"] })), "Camions/FH6/cab1.png"),
        scs::piece(&m("cabine", "Sleeper", json!({ "fiches": ["l2h2.volvo.fh_2024.cabin"] })), "Camions/FH6/cab2.png"),
        scs::piece(&m("cabine", "Châssis 4x2", json!({ "fiches": ["4x2.volvo.fh_2024.chassis"] })), "Camions/FH6/chassis.png"),
        scs::piece(&m("accessoire", "Pare-soleil", json!({ "acc": "sunshld.dual" })), "Camions/FH6/Accessoires/pare-soleil.png"),
        scs::piece(&m("accessoire", "Piège", json!({ "acc": "x\"\n}" })), "Camions/FH6/Accessoires/pare-soleil.png"),
    ];
    assert!(pieces[4].is_none(), "unité d'accessoire invalide refusée");
    scs::ecrire_index(&r, categorie, "volvo.fh_2024", pieces.into_iter().flatten().collect()).unwrap();
    r
}

fn lire_zip(f: &Path) -> std::collections::BTreeMap<String, Vec<u8>> {
    let o = std::fs::read(f).unwrap();
    let mut z = craft_zip::Archive::open(&o, craft_zip::Limits { max_entries: 1000, max_total_bytes: 1 << 30 }).unwrap();
    let noms: Vec<String> = z.names().map(|n| n.into_owned()).collect();
    noms.into_iter().filter(|n| !n.ends_with('/')).map(|n| { let v = z.read(&n, 1 << 30).unwrap().unwrap(); (n, v) }).collect()
}

#[test]
fn unites_et_suitable_for() {
    for ok in ["l2h2.volvo.fh_2024.cabin", "sunshld.dual", "a.b"] { assert!(scs::unite_valide(ok), "{ok}"); }
    for non in ["", "a", "a..b", "A.b", "a.b\"", "a b.c", "abcdefghijklm.b", "a/b.c", "../x.y"] { assert!(!scs::unite_valide(non), "{non}"); }
    assert_eq!(scs::suitable_for("truck", &["a.b.cabin", "x.b.chassis"]), Some(vec!["a.b.cabin"]));
    assert_eq!(scs::suitable_for("truck", &["x.b.chassis"]), None);
    assert_eq!(scs::suitable_for("bus", &["a.b.cabin"]), Some(vec!["a.b.cabin"]));
    assert_eq!(scs::suitable_for("trailer_owned", &["a.b.body"]), Some(vec!["a.b.body"]));
    assert_eq!(scs::suitable_for("trailer_owned", &["a.b.chassis"]), Some(vec![]));
}

#[test]
fn tobj_comme_le_mod_de_reference() {
    // Octets d'un .tobj d'un mod de livrée qui marche en jeu (ETS2 1.62).
    let attendu: Vec<u8> = [
        &[0x01, 0x0a, 0xb1, 0x70][..], &[0; 16], &[0x01, 0, 0x02, 0, 0x02, 0, 0x03, 0x03, 0x03, 0, 0x02, 0x02, 0, 0x01, 0, 0, 0, 0x01, 0, 0],
        &[0x16, 0, 0, 0, 0, 0, 0, 0], b"/maywood_test/a2_e.dds",
    ].concat();
    assert_eq!(scs::tobj("/maywood_test/a2_e.dds"), attendu);
}

#[test]
fn mod_de_livree() {
    let _s = SERIE.lock().unwrap_or_else(|e| e.into_inner());
    let r = racine_mod("mod", "truck");
    let dest = dossier("mod-dest");
    let mods = dossier("mod-mods");
    let demande = json!({ "nom": "Ma \"livrée\"\nMaywood", "pieces": [
        { "fichier": "Camions/FH6/cab1.png", "image": b64(&png_uni(16, 8, [200, 30, 30, 255])) },
        { "fichier": "Camions/FH6/Accessoires/pare-soleil.png", "image": b64(&png_uni(8, 8, [0, 0, 255, 255])) },
    ], "icone": b64(&png_uni(256, 64, [9, 9, 9, 255])) });
    let res = creer_mod(&r, &demande, &dest, std::slice::from_ref(&mods)).unwrap();
    assert_eq!((res["cabines"].as_u64(), res["accessoires"].as_u64()), (Some(1), Some(1)));
    let chemin = PathBuf::from(res["chemin"].as_str().unwrap());
    assert_eq!(chemin.file_name().unwrap(), "Ma  livrée  Maywood.scs");
    assert!(std::fs::read_dir(&dest).unwrap().count() == 1, "pas de fichier provisoire laissé");
    let z = lire_zip(&chemin);
    let texte = |n: &str| String::from_utf8(z[n].clone()).unwrap();
    assert!(texte("manifest.sii").contains("display_name: \"Ma  livrée  Maywood\""));
    let pj = z.keys().find(|k| k.starts_with("def/vehicle/truck/volvo.fh_2024/paint_job/tch") && k.ends_with("_1.sii")).unwrap().clone();
    let id = pj.rsplit('/').next().unwrap().trim_end_matches(".sii").to_string();
    let c = id.trim_end_matches("_1").to_string();
    assert!(id.len() <= 12 && scs::unite_valide(&format!("{id}.a")), "{id}");
    let sii = texte(&pj);
    assert!(sii.contains(&format!("accessory_paint_job_data: {id}.volvo.fh_2024.paint_job")));
    assert!(sii.contains("suitable_for[]: \"l3h3.volvo.fh_2024.cabin\"") && sii.contains("suitable_for[]: \"l3h34_8x4.volvo.fh_2024.cabin\""));
    assert!(!sii.contains("evil") && !sii.contains(".."), "unités invalides écartées");
    assert!(sii.contains(&format!("paint_job_mask: \"/tch_livree/{c}/c1.tobj\"")));
    assert!(texte(&format!("def/vehicle/truck/volvo.fh_2024/paint_job/{c}_settings.sui")).contains("airbrush: true"));
    let acc = texte(&format!("def/vehicle/truck/volvo.fh_2024/paint_job/accessory/{id}.sii"));
    assert!(acc.contains("simple_paint_job_data: .ovr0") && acc.contains("acc_list[]: \"sunshld.dual\"") && acc.contains(&format!("/tch_livree/{c}/a1.tobj")));
    assert_eq!(z[&format!("tch_livree/{c}/c1.tobj")], scs::tobj(&format!("/tch_livree/{c}/c1.dds")));
    let t = craft_dds::Texture::parse(&z[&format!("tch_livree/{c}/c1.dds")]).unwrap();
    assert_eq!((t.width(), t.height(), t.compression(), t.levels()), (16, 8, craft_dds::DdsCompression::Bc3, 5));
    // BC3 : couleurs en 5-6-5 bits, à quelques unités près.
    let px = t.decode().unwrap();
    assert!(px[..4].iter().zip([200u8, 30, 30, 255]).all(|(a, b)| a.abs_diff(b) <= 8), "{:?}", &px[..4]);
    let i = craft_dds::Texture::parse(&z[&format!("tch_livree/{c}/icone.dds")]).unwrap();
    assert_eq!((i.width(), i.height(), i.levels()), (256, 64, 1));
    assert!(texte(&format!("material/ui/accessory/{c}.mat")).contains(&format!("texture: \"{c}.tobj\"")));
    assert_eq!(z[&format!("material/ui/accessory/{c}.tobj")], scs::tobj(&format!("/tch_livree/{c}/icone.dds")));

    // Deuxième mod du même nom : jamais d'écrasement ; accessoire sans livrée : blanc uni.
    let d2 = json!({ "nom": "Ma \"livrée\"\nMaywood", "pieces": [{ "fichier": "Camions/FH6/cab2.png", "image": b64(&png_uni(16, 8, [1, 2, 3, 255])) }] });
    let r2 = creer_mod(&r, &d2, &dest, &[]).unwrap();
    assert!(r2["chemin"].as_str().unwrap().ends_with("Maywood (2).scs"));
    let z2 = lire_zip(Path::new(r2["chemin"].as_str().unwrap()));
    assert!(z2.keys().any(|k| k.ends_with("/blanc.dds")) && z2.keys().any(|k| k.starts_with("material/ui/accessory/")));

    // Refus.
    let essai = |d: Value, ou: &Path| creer_mod(&r, &d, ou, std::slice::from_ref(&mods)).unwrap_err();
    let cab = |f: &str, w, h| json!({ "nom": "x", "pieces": [{ "fichier": f, "image": b64(&png_uni(w, h, [0; 4])) }] });
    assert!(essai(cab("Camions/FH6/cab1.png", 16, 8), &mods).contains("dossier des mods"));
    assert!(essai(cab("Camions/FH6/cab1.png", 8, 8), &dest).contains("taille"));
    assert!(essai(cab("Camions/FH6/chassis.png", 16, 8), &dest).contains("Châssis 4x2"));
    assert!(essai(cab("Camions/FH6/absent.png", 16, 8), &dest).contains("inconnu"));
    assert!(essai(cab("../x.png", 16, 8), &dest).contains("inconnu"));
    assert!(essai(json!({ "nom": "x", "pieces": [{ "fichier": "Camions/FH6/Accessoires/pare-soleil.png", "image": b64(&png_uni(8, 8, [0; 4])) }] }), &dest).contains("cabine"));
    assert!(essai(json!({ "nom": " \n ", "pieces": [] }), &dest).contains("nom"));
    assert!(essai(json!({ "nom": "x", "pieces": [{ "fichier": "Camions/FH6/cab1.png", "image": "pas du base64" }] }), &dest).contains("illisible"));
    let mut icone = cab("Camions/FH6/cab1.png", 16, 8);
    icone["icone"] = json!(b64(&png_uni(64, 64, [0; 4])));
    assert!(essai(icone, &dest).contains("Icône"));
    assert_eq!(std::fs::read_dir(&dest).unwrap().count(), 2);
    assert_eq!(std::fs::read_dir(&mods).unwrap().count(), 0);
}

#[test]
fn preparer_un_vehicule_garde_les_brouillons_de_l_atelier() {
    let r = dossier("brouillons");
    std::fs::create_dir_all(r.join("Camions/Ancien")).unwrap();
    std::fs::write(r.join("Camions/Ancien/cabine.png"), b"x").unwrap();
    std::fs::write(r.join("tch-pieces.json"), b"{}").unwrap();
    std::fs::create_dir_all(r.join(BROUILLONS)).unwrap();
    std::fs::write(r.join(BROUILLONS).join("ets2_x.vectorcraft"), b"dessin").unwrap();
    vider_sauf_brouillons(&r).unwrap();
    assert!(!r.join("Camions").exists() && !r.join("tch-pieces.json").exists(), "templates du véhicule précédent effacés");
    assert_eq!(std::fs::read(r.join(BROUILLONS).join("ets2_x.vectorcraft")).unwrap(), b"dessin", "brouillon gardé");
}
