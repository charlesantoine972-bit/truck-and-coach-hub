use super::*;

/// Système d'essai : fenêtre au premier plan réglable, touches notées.
struct Faux { devant: Mutex<Devant>, journal: Mutex<Vec<(u16, bool)>> }

impl Systeme for Faux {
    fn devant(&self) -> Devant { *verrou(&self.devant) }
    fn envoyer(&self, e: &[(Touche, bool)]) -> bool { verrou(&self.journal).extend(e.iter().map(|(t, b)| (t.code, *b))); true }
}

fn installer(nom: &str, controles: &str) -> (Arc<Faux>, Envoyeur, PathBuf) {
    let docs = std::env::temp_dir().join(format!("tch-envoyeur-{nom}-{}", std::process::id()));
    let profil = controles::dossier_jeu(&docs, "ets2").join("profiles").join("4A65616E");
    std::fs::create_dir_all(&profil).unwrap();
    std::fs::write(profil.join("controls.sii"), controles).unwrap();
    let f = Arc::new(Faux { devant: Mutex::new(Devant::Jeu("ets2")), journal: Mutex::new(Vec::new()) });
    let e = Envoyeur::new(f.clone(), &docs);
    (f, e, docs)
}

const CONTROLES: &str = "SiiNunit\n{\ninput_config : .config {\n\
 config_lines[0]: \"mix light `keyboard.l?0 | semantical.light?0`\"\n\
 config_lines[1]: \"mix horn `keyboard.h?0 | joy.b21?0`\"\n\
 config_lines[2]: \"mix flasher4way `modifier(ctrl_only, keyboard.f?0)`\"\n\
 config_lines[3]: \"mix engineelect `semantical.engineelect?0`\"\n}\n}\n";


#[test]
fn appui_bref_avec_modificateur_dans_l_ordre() {
    let (f, e, docs) = installer("bref", CONTROLES);
    assert_eq!(e.executer(1, "warnings", true, None), Ok(()));
    e.attendre_file();
    assert_eq!(*verrou(&f.journal), vec![(0x1D, true), (0x21, true), (0x21, false), (0x1D, false)]);
    // Le relâchement d'une commande brève ne renvoie rien.
    assert_eq!(e.executer(1, "warnings", false, None), Ok(()));
    assert_eq!(verrou(&f.journal).len(), 4);
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn refus_clairs() {
    let (f, e, docs) = installer("refus", CONTROLES);
    assert_eq!(e.executer(1, "inconnue", true, None), Err(Refus::Inconnue));
    assert_eq!(e.executer(1, "contact", true, None), Err(Refus::SansTouche), "commande liée seulement au volant");
    *verrou(&f.devant) = Devant::Autre;
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::JeuDerriere));
    *verrou(&f.devant) = Devant::Admin;
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::Admin));
    *verrou(&f.devant) = Devant::Jeu("ats");
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::ProfilAbsent), "aucun profil ATS");
    assert!(verrou(&f.journal).is_empty(), "rien envoyé");
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn fichier_non_lisible() {
    let (_f, e, docs) = installer("chiffre", "ScsC\u{1}binaire");
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::Format));
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn maintien_suit_la_touche_et_se_relache_d_office() {
    let (f, e, docs) = installer("maintien", CONTROLES);
    assert_eq!(e.executer(7, "klaxon", true, None), Ok(()));
    assert_eq!(e.executer(7, "klaxon", true, None), Ok(()), "deuxième appui : pas de seconde touche");
    e.attendre_file();
    assert_eq!(*verrou(&f.journal), vec![(0x23, true)]);
    assert_eq!(e.executer(7, "klaxon", false, None), Ok(()));
    e.attendre_file();
    assert_eq!(*verrou(&f.journal), vec![(0x23, true), (0x23, false)]);
    // Client parti : relâché.
    e.executer(7, "klaxon", true, None).unwrap();
    e.depart(7);
    e.attendre_file();
    assert_eq!(verrou(&f.journal).last(), Some(&(0x23, false)));
    // Jeu passé derrière : relâché à l'entretien.
    e.executer(8, "klaxon", true, None).unwrap();
    *verrou(&f.devant) = Devant::Autre;
    e.entretien();
    e.attendre_file();
    assert_eq!(verrou(&f.journal).last(), Some(&(0x23, false)));
    assert!(verrou(&e.tenues).is_empty());
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn nombre_d_envois_limite() {
    let (_f, e, docs) = installer("limite", CONTROLES);
    let acceptes = (0..ENVOIS_PAR_SECONDE + 5).filter(|_| e.executer(1, "feux", true, None).is_ok()).count();
    assert_eq!(acceptes, ENVOIS_PAR_SECONDE);
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::TropVite));
    e.attendre_file();
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn etat_pour_le_plugin() {
    let (f, e, docs) = installer("etat", CONTROLES);
    let s = e.etat();
    assert_eq!(s["devant"], "jeu");
    assert_eq!(s["profil"], "ok");
    assert_eq!(s["commandes"]["feux"], true);
    assert_eq!(s["commandes"]["contact"], false);
    assert_eq!(s["commandes"].as_object().unwrap().len(), COMMANDES.len());
    *verrou(&f.devant) = Devant::Autre;
    *verrou(&f.devant) = Devant::Jeu("ats");
    assert_eq!(e.etat()["profil"], "profil-absent");
    *verrou(&f.devant) = Devant::Autre;
    assert_eq!(e.etat()["jeu"], "ats", "dernier jeu vu");
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn liste_fermee_sans_doublon_et_noms_connus() {
    let mut ids: Vec<_> = COMMANDES.iter().map(|c| c.id).collect();
    ids.sort();
    ids.dedup();
    assert_eq!(ids.len(), COMMANDES.len());
    assert!(COMMANDES.iter().all(|c| c.id.bytes().all(|b| b.is_ascii_lowercase() || b == b'-')));
    assert!(COMMANDES.iter().all(|c| ["conduite", "lumieres", "camion", "cabine"].contains(&c.page)));
}

/// Essai manuel sur le vrai profil du PC : `cargo test -- --ignored --nocapture (dans streamdeck/aide)`.
#[test]
#[ignore]
fn vrai_profil_du_pc() {
    let docs = std::path::PathBuf::from(std::env::var("USERPROFILE").unwrap()).join("Documents");
    let f = controles::fichier_recent(&docs, "ets2").expect("profil ETS2");
    let t = controles::lire(&std::fs::read_to_string(&f).unwrap()).unwrap();
    let (avec, sans): (Vec<_>, Vec<_>) = COMMANDES.iter().partition(|c| t.contains_key(c.scs));
    println!("{} : {} commandes avec touche, sans : {:?}", f.display(), avec.len(), sans.iter().map(|c| c.id).collect::<Vec<_>>());
}

/// Chaque commande du plugin (streamdeck/commandes.json) existe ici, sur la même page.
#[test]
fn commandes_du_plugin_connues() {
    let f = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../commandes.json");
    let v: Value = serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap();
    for c in v.as_array().unwrap() {
        let id = c["id"].as_str().unwrap();
        assert_eq!(commande(id).map(|x| x.page), c["page"].as_str(), "{id}");
    }
}

/// Chaque touche de secours proposée par le plugin (streamdeck/touches.json) est connue.
#[test]
fn touches_de_secours_du_plugin_connues() {
    let f = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../touches.json");
    let v: Value = serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap();
    for t in v.as_array().unwrap() {
        let nom = t["touche"].as_str().unwrap();
        assert!(controles::code_scs(nom).is_some(), "{nom}");
    }
}

#[test]
fn secours_si_le_profil_n_a_pas_de_touche() {
    let (f, e, docs) = installer("secours", CONTROLES);
    let s = controles::touche_secours(&serde_json::json!({ "touche": "k", "shift": true }));
    assert_eq!(e.executer(1, "contact", true, s), Ok(()));
    e.attendre_file();
    assert_eq!(*verrou(&f.journal), vec![(0x2A, true), (0x25, true), (0x25, false), (0x2A, false)]);
    // La touche du profil passe avant le secours.
    verrou(&f.journal).clear();
    e.executer(1, "feux", true, s).unwrap();
    e.attendre_file();
    assert_eq!(verrou(&f.journal)[0], (0x26, true));
    assert_eq!(controles::touche_secours(&serde_json::json!({ "touche": "pause" })), None);
    assert_eq!(controles::touche_secours(&Value::Null), None);
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn secours_meme_sans_profil_lisible() {
    let (f, e, docs) = installer("secours-format", "ScsC");
    let s = controles::touche_secours(&serde_json::json!({ "touche": "l" }));
    assert_eq!(e.executer(1, "feux", true, None), Err(Refus::Format));
    assert_eq!(e.executer(1, "feux", true, s), Ok(()));
    e.attendre_file();
    assert_eq!(verrou(&f.journal).len(), 2);
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn messages_du_plugin() {
    let (_f, e, docs) = installer("messages", CONTROLES);
    let r = traiter(&e, r#"{"op":"commande","id":"feux","appui":true,"secours":null}"#);
    assert_eq!(r, serde_json::json!({ "op": "commande", "id": "feux", "appui": true, "ok": true, "raison": null }));
    let r = traiter(&e, r#"{"op":"commande","id":"<script>","appui":true}"#);
    assert_eq!((r["id"].as_str(), r["raison"].as_str()), (Some(""), Some("inconnue")));
    assert_eq!(traiter(&e, r#"{"op":"etat"}"#)["commandes"]["feux"], true);
    assert_eq!(traiter(&e, "pas du json")["op"], "erreur");
    assert_eq!(traiter(&e, r#"{"op":"autre"}"#)["op"], "erreur");
    e.attendre_file();
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn appuis_rapproches_jamais_melanges() {
    let (f, e, docs) = installer("ordre", CONTROLES);
    // Warnings = Ctrl+F (bref), puis Feux = L tout de suite : L ne doit jamais partir avec Ctrl enfoncé.
    e.executer(1, "warnings", true, None).unwrap();
    e.executer(1, "feux", true, None).unwrap();
    e.attendre_file();
    assert_eq!(*verrou(&f.journal), vec![(0x1D, true), (0x21, true), (0x21, false), (0x1D, false), (0x26, true), (0x26, false)]);
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn fermer_attend_les_appuis_en_cours() {
    let (f, e, docs) = installer("fermer", CONTROLES);
    e.executer(1, "klaxon", true, None).unwrap();
    e.executer(1, "feux", true, None).unwrap();
    e.fermer();
    let j = verrou(&f.journal).clone();
    assert_eq!(j.iter().filter(|(_, b)| *b).count(), j.iter().filter(|(_, b)| !*b).count(), "tout ce qui est enfoncé est relâché : {j:?}");
    assert_eq!(e.executer(1, "feux", true, None), Ok(()), "après fermeture, plus rien n'est envoyé");
    assert_eq!(verrou(&f.journal).len(), j.len());
    let _ = std::fs::remove_dir_all(docs);
}

#[test]
fn secours_dangereux_refuses() {
    for v in [serde_json::json!({ "touche": "lalt" }), serde_json::json!({ "touche": "esc" }), serde_json::json!({ "touche": "f4", "alt": true }), serde_json::json!({ "touche": "caps" })] {
        assert_eq!(controles::touche_secours(&v), None, "{v}");
    }
    assert!(controles::touche_secours(&serde_json::json!({ "touche": "f4" })).is_some());
}

#[test]
fn jeu_reverifie_au_moment_de_l_envoi() {
    let (f, e, docs) = installer("file-derriere", CONTROLES);
    // Plusieurs appuis acceptés pendant que le jeu est devant, puis le joueur change de fenêtre.
    e.executer(1, "feux", true, None).unwrap();
    e.executer(1, "feux", true, None).unwrap();
    e.executer(1, "feux", true, None).unwrap();
    *verrou(&f.devant) = Devant::Autre;
    e.attendre_file();
    let j = verrou(&f.journal).clone();
    assert!(j.len() < 6, "les appuis encore en file ne partent pas hors du jeu : {j:?}");
    assert_eq!(j.iter().filter(|(_, b)| *b).count(), j.iter().filter(|(_, b)| !*b).count());
    let _ = std::fs::remove_dir_all(docs);
}
