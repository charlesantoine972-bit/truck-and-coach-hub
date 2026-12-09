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
fs.writeFileSync(path.join(sortie, 'Camions/Volvo FH6/cab.png'), 'x');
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
    let r = generer(&p, Path::new(&jeu), &dossier("vrai"), "scania.touring_23", "fr_fr", DELAI_VEHICULE, &|_| {}).unwrap();
    assert!(!r["templates"].as_array().unwrap().is_empty(), "{r}");
}
