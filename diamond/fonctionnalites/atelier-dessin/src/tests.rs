use super::*;

fn dossier(nom: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("tch-atelier-dessin-{nom}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    d
}

/// Glisser de `a` à `b` ; la réponse finale porte, dans `zone`, l'union des zones renvoyées pendant le geste
/// (l'interface redessine chacune au fil du geste).
fn glisser(d: &mut Dessin, a: (f64, f64), b: (f64, f64)) -> Value {
    let m = mods(false, false, false);
    let mut u: Option<[u64; 4]> = None;
    let mut r = Value::Null;
    for (sorte, p) in [("bas", a), ("glisse", ((a.0 + b.0) / 2.0, (a.1 + b.1) / 2.0)), ("glisse", b), ("haut", b)] {
        r = d.pointeur(sorte, p.0, p.1, m, 1.0).unwrap();
        if let Some(z) = r["zone"].as_array() {
            let z: Vec<u64> = z.iter().map(|v| v.as_u64().unwrap()).collect();
            let (x0, y0, x1, y1) = (z[0], z[1], z[0] + z[2], z[1] + z[3]);
            u = Some(match u { None => [x0, y0, x1, y1], Some(w) => [w[0].min(x0), w[1].min(y0), w[2].max(x1), w[3].max(y1)] });
        }
    }
    r["zone"] = u.map_or(Value::Null, |w| json!([w[0], w[1], w[2] - w[0], w[3] - w[1]]));
    r
}

fn cliquer(d: &mut Dessin, p: (f64, f64)) -> Value {
    let m = mods(false, false, false);
    d.pointeur("bas", p.0, p.1, m, 1.0).unwrap();
    d.pointeur("haut", p.0, p.1, m, 1.0).unwrap()
}

/// Alpha du pixel (x, y) du dessin rendu en entier.
fn alpha(d: &mut Dessin, x: u32, y: u32) -> u8 {
    let (l, _) = d.taille();
    let p = d.rendu([0, 0, l, d.taille().1]).unwrap();
    p[((y * l + x) * 4 + 3) as usize]
}

#[test]
fn nom_de_brouillon_sans_chemin() {
    assert!(nom_de_brouillon("ets2/Camions/Volvo FH6/cabine.png").unwrap().starts_with("ets2_Camions_Volvo_FH6_cabine_png-"));
    assert_ne!(nom_de_brouillon("a/b").unwrap(), nom_de_brouillon("a.b").unwrap(), "clés distinctes, brouillons distincts");
    assert!(nom_de_brouillon("../../Windows/x").unwrap().starts_with("______Windows_x-"));
    assert!(nom_de_brouillon("").is_none());
    assert!(nom_de_brouillon("/../").is_none());
    assert!(!nom_de_brouillon("C:\\a\\b").unwrap().contains(['\\', '/', ':']));
}

#[test]
fn taille_refusee() {
    let d = dossier("taille");
    assert!(Dessin::ouvrir(&d, "a", 0, 10).is_err());
    assert!(Dessin::ouvrir(&d, "a", COTE_MAX + 1, 10).is_err());
    assert!(Dessin::ouvrir(&d, "", 10, 10).is_err());
}

#[test]
fn formes_dessine_un_rectangle_et_renvoie_sa_zone() {
    let (mut d, repris) = Dessin::ouvrir(&dossier("formes"), "ets2/x.png", 256, 128).unwrap();
    assert!(!repris);
    assert_eq!(alpha(&mut d, 60, 60), 0, "toile vide au départ");
    d.outil("formes").unwrap();
    let r = glisser(&mut d, (40.0, 30.0), (120.0, 90.0));
    let z = r["zone"].as_array().expect("zone modifiée");
    let z: Vec<u64> = z.iter().map(|v| v.as_u64().unwrap()).collect();
    assert!(z[0] <= 40 && z[1] <= 30 && z[0] + z[2] >= 120 && z[1] + z[3] >= 90, "zone {z:?}");
    assert!(z[2] < 256 || z[3] < 128, "seulement la zone, pas toute la toile : {z:?}");
    assert_eq!(r["etat"]["objets"], 1);
    assert_eq!(alpha(&mut d, 80, 60), 255, "le rectangle est peint");
    assert_eq!(alpha(&mut d, 200, 110), 0, "hors du rectangle : transparent");
    // La zone demandée a exactement la taille demandée
    assert_eq!(d.rendu([10, 20, 30, 40]).unwrap().len(), 30 * 40 * 4);
    assert!(d.rendu([250, 0, 10, 10]).is_err(), "hors du template");
}

#[test]
fn annuler_retablir() {
    let (mut d, _) = Dessin::ouvrir(&dossier("annuler"), "k", 200, 200).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (10.0, 10.0), (60.0, 60.0));
    let r = d.commande("annuler").unwrap();
    assert_eq!(r["etat"]["objets"], 0);
    assert!(r["zone"].is_array(), "l'annulation redessine la zone du rectangle");
    let r = d.commande("retablir").unwrap();
    assert_eq!(r["etat"]["objets"], 1);
    assert!(d.commande("ouvrir-fichier").is_err(), "commande hors liste refusée");
}

#[test]
fn selection_deplace_l_objet() {
    let (mut d, _) = Dessin::ouvrir(&dossier("selection"), "k", 300, 200).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (20.0, 20.0), (60.0, 60.0));
    d.outil("selection").unwrap();
    cliquer(&mut d, (40.0, 40.0));
    let r = glisser(&mut d, (40.0, 40.0), (140.0, 40.0));
    assert_eq!(r["etat"]["selection"], 1);
    let c = r["etat"]["cadre"].as_array().unwrap();
    assert!((c[0].as_f64().unwrap() - 120.0).abs() < 2.0, "cadre {c:?}");
    assert_eq!(alpha(&mut d, 40, 40), 0, "ancienne place vide");
    assert_eq!(alpha(&mut d, 140, 40), 255, "nouvelle place peinte");
}

#[test]
fn plume_trace_un_chemin() {
    let (mut d, _) = Dessin::ouvrir(&dossier("plume"), "k", 300, 300).unwrap();
    d.outil("plume").unwrap();
    cliquer(&mut d, (20.0, 20.0));
    cliquer(&mut d, (200.0, 20.0));
    cliquer(&mut d, (200.0, 200.0));
    let r = d.touche("Escape", mods(false, false, false), 1.0).unwrap();
    assert_eq!(r["etat"]["objets"], 1, "un tracé");
}

#[test]
fn selection_directe_deplace_un_point() {
    let (mut d, _) = Dessin::ouvrir(&dossier("direct"), "k", 300, 300).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (20.0, 20.0), (100.0, 100.0));
    d.commande("aucun").unwrap();
    d.outil("direct").unwrap();
    // Le coin bas droit tiré vers le bas droit : la forme s'étend
    let r = glisser(&mut d, (100.0, 100.0), (180.0, 180.0));
    assert_eq!(r["etat"]["objets"], 1);
    assert_eq!(alpha(&mut d, 150, 150), 255, "la forme a suivi le point");
}

#[test]
fn brouillon_retrouve_a_la_reouverture() {
    let dir = dossier("brouillon");
    let a = AtelierDessin::new(dir.clone());
    a.ouvrir("ets2/piece.png", 128, 64).unwrap();
    a.avec(|d| { d.outil("formes")?; glisser(d, (10.0, 10.0), (50.0, 40.0)); Ok(()) }).unwrap();
    assert!(a.enregistrer().unwrap(), "écrit");
    assert!(!a.enregistrer().unwrap(), "rien de neuf : pas réécrit");
    let b = AtelierDessin::new(dir.clone());
    let r = b.ouvrir("ets2/piece.png", 128, 64).unwrap();
    assert_eq!(r["repris"], true);
    assert_eq!(r["etat"]["objets"], 1);
    // Autre taille : le brouillon n'est pas pris
    let c = AtelierDessin::new(dir.clone());
    assert_eq!(c.ouvrir("ets2/piece.png", 256, 64).unwrap()["repris"], false);
    // Rien d'écrit hors du dossier des brouillons
    for e in std::fs::read_dir(&dir).unwrap().flatten() { assert!(e.path().extension().is_some_and(|x| x == "vectorcraft"), "{:?}", e.path()); }
}

#[test]
fn png_a_la_taille_exacte() {
    let (mut d, _) = Dessin::ouvrir(&dossier("png"), "k", 300, 150).unwrap();
    let png = d.png().unwrap();
    assert_eq!(&png[1..4], b"PNG");
    let l = u32::from_be_bytes(png[16..20].try_into().unwrap());
    let h = u32::from_be_bytes(png[20..24].try_into().unwrap());
    assert_eq!((l, h), (300, 150));
}

/// Deux rectangles qui se chevauchent, tous deux sélectionnés.
fn deux_formes() -> Dessin {
    let (mut d, _) = Dessin::ouvrir(&dossier("menus"), "k", 400, 300).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (20.0, 20.0), (120.0, 120.0));
    glisser(&mut d, (80.0, 80.0), (200.0, 160.0));
    d.commande("tout").unwrap();
    d
}

#[test]
fn chaque_commande_des_menus_marche() {
    for (nom, objets) in [("grouper", 1), ("refleter", 2), ("aligner", 2), ("aligner-gauche", 2), ("aligner-centre-h", 2), ("aligner-droite", 2),
        ("decalage", 4), ("unir", 1), ("soustraire", 1), ("intersection", 1), ("masque", 1), ("supprimer", 0), ("copier", 2), ("couper", 0)] {
        let mut d = deux_formes();
        let r = d.commande(nom).unwrap();
        assert!(r.get("refus").is_none(), "{nom} : {}", r["refus"]);
        assert_eq!(r["etat"]["objets"], objets, "{nom}");
    }
    let mut d = deux_formes();
    d.commande("grouper").unwrap();
    let r = d.commande("dissocier").unwrap();
    assert!(r.get("refus").is_none(), "dissocier : {}", r["refus"]);
    let mut d = deux_formes();
    d.commande("copier").unwrap();
    let r = d.commande("coller").unwrap();
    assert!(r.get("refus").is_none(), "coller : {}", r["refus"]);
    assert_eq!(r["etat"]["objets"], 4);
    let r = d.commande("aucun").unwrap();
    assert_eq!(r["etat"]["selection"], 0);
}

#[test]
fn texte_ecrit_avec_une_police_du_pc() {
    let (mut d, _) = Dessin::ouvrir(&dossier("texte"), "k", 400, 200).unwrap();
    d.outil("texte").unwrap();
    let r = cliquer(&mut d, (40.0, 100.0));
    assert_eq!(r["etat"]["texte"], true, "l'outil attend du texte");
    let r = d.texte("VTC", 1.0).unwrap();
    assert!(r["zone"].is_array(), "le texte est peint");
    let r = d.touche("Escape", mods(false, false, false), 1.0).unwrap();
    assert_eq!(r["etat"]["objets"], 1);
    let r = d.commande("vectoriser").unwrap();
    assert!(r.get("refus").is_none(), "vectoriser : {}", r["refus"]);
}

#[test]
fn couleur_du_fond_et_de_la_selection() {
    let (mut d, _) = Dessin::ouvrir(&dossier("couleur"), "k", 100, 100).unwrap();
    assert!(d.couleur("fond", "rouge").is_err());
    let r = d.couleur("fond", "#ff0000").unwrap();
    assert_eq!(r["etat"]["fond"], "#ff0000");
    d.outil("formes").unwrap();
    glisser(&mut d, (10.0, 10.0), (60.0, 60.0));
    let p = d.rendu([30, 30, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[255, 0, 0, 255], "rectangle rouge");
    d.couleur("fond", "#0000ff").unwrap();
    let p = d.rendu([30, 30, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[0, 0, 255, 255], "la sélection a pris le bleu");
}

#[test]
fn masque_redessine_toute_la_forme_masquee() {
    let mut d = deux_formes();
    let r = d.commande("masque").unwrap();
    let z: Vec<u64> = r["zone"].as_array().expect("zone").iter().map(|v| v.as_u64().unwrap()).collect();
    assert!(z[0] <= 20 && z[1] <= 20 && z[0] + z[2] >= 200 && z[1] + z[3] >= 160, "les deux formes sont dans la zone : {z:?}");
}

#[test]
fn selection_seule_ne_reecrit_pas_le_brouillon() {
    let dir = dossier("propre");
    let a = AtelierDessin::new(dir.clone());
    a.ouvrir("k", 100, 100).unwrap();
    a.avec(|d| { d.outil("formes")?; glisser(d, (10.0, 10.0), (50.0, 50.0)); Ok(()) }).unwrap();
    assert!(a.enregistrer().unwrap());
    a.avec(|d| { d.outil("selection")?; cliquer(d, (30.0, 30.0)); cliquer(d, (90.0, 90.0)); Ok(()) }).unwrap();
    assert!(!a.enregistrer().unwrap(), "cliquer pour choisir ne modifie pas le dessin");
}

#[test]
fn brouillon_d_une_autre_taille_mis_de_cote() {
    let dir = dossier("ecarte");
    let a = AtelierDessin::new(dir.clone());
    a.ouvrir("k", 100, 100).unwrap();
    a.avec(|d| { d.outil("formes")?; glisser(d, (10.0, 10.0), (50.0, 50.0)); Ok(()) }).unwrap();
    a.enregistrer().unwrap();
    let b = AtelierDessin::new(dir.clone());
    assert_eq!(b.ouvrir("k", 200, 100).unwrap()["repris"], false);
    let ecartes = std::fs::read_dir(&dir).unwrap().flatten().filter(|e| e.file_name().to_string_lossy().contains("ecarte-")).count();
    assert_eq!(ecartes, 1, "l'ancien dessin est gardé à part, pas écrasé");
}

#[test]
fn image_d_une_autre_piece_sans_changer_la_piece_ouverte() {
    let dir = dossier("image");
    let a = AtelierDessin::new(dir.clone());
    a.ouvrir("a", 64, 64).unwrap();
    a.avec(|d| { d.outil("formes")?; glisser(d, (0.0, 0.0), (64.0, 64.0)); Ok(()) }).unwrap();
    a.ouvrir("b", 64, 64).unwrap();
    let p = a.image("a", 64, 64).unwrap();
    assert_eq!(p.len(), 64 * 64 * 4);
    assert_eq!(p[(32 * 64 + 32) * 4 + 3], 255, "le dessin de la pièce a");
    assert_eq!(a.avec(|d| Ok(d.cle().to_owned())).unwrap(), "b", "la pièce ouverte n'a pas changé");
    assert!(a.image("c", 64, 64).is_err(), "pièce sans dessin");
}

#[test]
fn position_et_taille_au_clavier() {
    let (mut d, _) = Dessin::ouvrir(&dossier("cadre"), "k", 300, 300).unwrap();
    assert!(d.cadre("x", 10.0).is_err(), "rien de sélectionné");
    d.outil("formes").unwrap();
    glisser(&mut d, (20.0, 20.0), (60.0, 60.0));
    d.outil("selection").unwrap();
    cliquer(&mut d, (40.0, 40.0));
    d.cadre("x", 100.0).unwrap();
    let r = d.cadre("largeur", 80.0).unwrap();
    let c = r["etat"]["cadre"].as_array().unwrap();
    assert!((c[0].as_f64().unwrap() - 100.0).abs() < 1.5 && (c[2].as_f64().unwrap() - 80.0).abs() < 1.5, "{c:?}");
    assert!(d.cadre("largeur", 0.0).is_err());
    assert!(d.pointeur("bas", 1e300, 0.0, mods(false, false, false), 1.0).is_err(), "position démesurée refusée");
}

#[test]
fn deplacer_une_forme_ne_renvoie_que_sa_zone() {
    let (mut d, _) = Dessin::ouvrir(&dossier("petite-zone"), "k", 1000, 1000).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (10.0, 10.0), (60.0, 60.0));
    glisser(&mut d, (800.0, 800.0), (990.0, 990.0));
    d.outil("selection").unwrap();
    d.commande("aucun").unwrap();
    let r = glisser(&mut d, (30.0, 30.0), (40.0, 40.0));
    let z: Vec<u64> = r["zone"].as_array().expect("zone").iter().map(|v| v.as_u64().unwrap()).collect();
    assert!(z[0] + z[2] < 200 && z[1] + z[3] < 200, "l'autre forme n'est pas redessinée : {z:?}");
}

/// Essai de Charles dans l'appli installée (11 décembre) : sur un template de 4096 px, le fond blanc, le contour de
/// 1 px et le texte en corps 12 du moteur ne se voyaient pas ; les réglages de départ suivent la taille du template.
#[test]
fn reglages_de_depart_visibles_sur_un_grand_template() {
    let (mut d, _) = Dessin::ouvrir(&dossier("depart"), "k", 4096, 2048).unwrap();
    assert_eq!(d.etat()["fond"], FOND_DE_DEPART.to_lowercase(), "fond du panneau Couleur");
    assert_eq!(d.session.paint.stroke_width, 8.0, "contour de 8 px sur 4096");
    assert!(d.etat()["contour"].is_null(), "pas de contour au départ (demande de Charles du 12 décembre)");
    d.outil("formes").unwrap();
    let r = glisser(&mut d, (100.0, 100.0), (600.0, 400.0));
    assert_eq!(r["etat"]["aspect"]["contour"], "aucune");
    let p = d.rendu([300, 250, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[0x1e, 0x3a, 0x5f, 255], "rectangle du fond de départ");
    let p = d.rendu([103, 250, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[0x1e, 0x3a, 0x5f, 255], "aucun bord");
    d.couleur("contour", "#000000").unwrap();
    let p = d.rendu([103, 250, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[0, 0, 0, 255], "contour noir de 8 px dès qu'on en choisit un");
    let (mut d, _) = Dessin::ouvrir(&dossier("depart-texte"), "k", 4096, 2048).unwrap();
    d.outil("texte").unwrap();
    cliquer(&mut d, (1000.0, 1000.0));
    d.texte("VTC", 1.0).unwrap();
    d.touche("Escape", mods(false, false, false), 1.0).unwrap();
    d.commande("tout").unwrap();
    let h = d.etat()["cadre"][3].as_f64().unwrap();
    assert!(h > 60.0, "texte d'environ 128 px de corps : {h} px de haut");
}

/// Import SVG (demande de Charles, 11 décembre) : formes modifiables au centre de la pièce, sélectionnées, annulables ;
/// presse-papiers gardé ; fichier abîmé refusé.
#[test]
fn importer_un_svg() {
    let (mut d, _) = Dessin::ouvrir(&dossier("svg"), "k", 400, 200).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (10.0, 10.0), (30.0, 30.0));
    d.commande("copier").unwrap();
    let svg = r##"<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="100" height="50" fill="#ff0000"/><circle cx="20" cy="20" r="10" fill="#00ff00"/></svg>"##;
    let r = d.importer_svg(svg).unwrap();
    assert!(r["etat"]["objets"].as_u64().unwrap() >= 2, "{}", r["etat"]);
    assert!(r["etat"]["selection"].as_u64().unwrap() >= 1, "formes importées sélectionnées");
    let c = r["etat"]["cadre"].as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect::<Vec<_>>();
    assert!((c[0] + c[2] / 2.0 - 200.0).abs() < 1.0 && (c[1] + c[3] / 2.0 - 100.0).abs() < 1.0, "au centre de la pièce : {c:?}");
    assert!(r["zone"].is_array(), "les formes sont peintes");
    let p = d.rendu([150, 76, 1, 1]).unwrap();
    assert_eq!(&p[..4], &[255, 0, 0, 255], "rectangle rouge du SVG");
    // Ctrl + Z retire l'import ; le presse-papiers est toujours l'objet copié avant
    let avant = d.commande("annuler").unwrap()["etat"]["objets"].as_u64().unwrap();
    assert_eq!(avant, 1);
    let r = d.commande("coller").unwrap();
    assert_eq!(r["etat"]["objets"], 2, "le rectangle copié se colle encore");
    assert!(d.importer_svg("<svg").is_err(), "SVG abîmé");
    assert!(d.importer_svg("<svg xmlns=\"http://www.w3.org/2000/svg\"/>").is_err(), "SVG sans forme");
}

/// Un SVG qui lie un fichier du PC ne le fait pas lire au moteur.
#[test]
fn importer_un_svg_ne_lit_aucun_fichier() {
    let dir = dossier("svg-lien");
    std::fs::create_dir_all(&dir).unwrap();
    let png = dir.join("secret.png");
    // Vrai PNG 1 × 1 rouge opaque : lu, il laisserait taille et empreinte dans le lien (un fichier illisible n'en laisse pas)
    std::fs::write(&png, [137u8, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 207, 192, 240, 31, 0, 5, 0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]).unwrap();
    let (mut d, _) = Dessin::ouvrir(&dir, "k", 400, 200).unwrap();
    let chemin = png.to_string_lossy().replace('\\', "/");
    let svg = format!(r##"<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="50"><rect width="10" height="10"/><image href="file:///{chemin}" width="50" height="50"/><image xlink:href="{chemin}" width="50" height="50"/></svg>"##);
    let r = d.importer_svg(&svg).unwrap();
    let texte = serde_json::to_string(&*d.session.doc().unwrap().doc).unwrap();
    assert!(texte.contains("secret.png"), "le lien est gardé comme emplacement ({r})");
    // Un fichier lu laisse sa taille, sa date et son empreinte dans le lien ; un emplacement vide n'a que le chemin
    fn liens(v: &Value, n: &mut usize) {
        match v {
            Value::Object(m) => { if let Some(l) = m.get("link") { *n += 1; assert_eq!(l.as_object().map(|o| o.len()), Some(1), "lien sans lecture : {l}"); } m.values().for_each(|x| liens(x, n)); }
            Value::Array(a) => a.iter().for_each(|x| liens(x, n)),
            _ => {}
        }
    }
    let mut n = 0;
    liens(&serde_json::from_str(&texte).unwrap(), &mut n);
    assert_eq!(n, 2, "les deux images liées sont des emplacements");
}

/// Lignes de l'arbre des calques, à plat (du dessus vers le dessous).
fn lignes_arbre(r: &Value) -> Vec<Value> {
    fn plat(v: &[Value], o: &mut Vec<Value>) { for x in v { o.push(x.clone()); if let Some(e) = x["enfants"].as_array() { plat(e, o); } } }
    let mut o = Vec::new();
    plat(r["etat"]["arbre"].as_array().expect("arbre"), &mut o);
    o
}

#[test]
fn arbre_des_calques_et_proprietes_d_un_objet() {
    let mut d = deux_formes();
    let r = d.commande("aucun").unwrap();
    let l = lignes_arbre(&r);
    assert_eq!(l[0]["sorte"], "Calque", "un calque en tête : {l:?}");
    assert!(l[0]["nom"].as_str().unwrap().starts_with("Calque"), "nom traduit : {}", l[0]["nom"]);
    assert_eq!(l.len(), 3, "un calque, deux rectangles");
    let (haut, bas) = (l[1]["id"].as_u64().unwrap(), l[2]["id"].as_u64().unwrap());
    // Choisir dans le panneau = sélection de la toile
    let r = d.choisir(Some(haut), false).unwrap();
    assert_eq!(r["etat"]["selection"], 1);
    assert_eq!(r["etat"]["aspect"]["id"], haut);
    let r = d.choisir(Some(bas), true).unwrap();
    assert_eq!(r["etat"]["selection"], 2, "Ctrl + clic ajoute");
    d.choisir(Some(haut), false).unwrap();
    // Renommer, opacité, fusion, masquer, verrouiller
    let r = d.objet(Some(haut), "nom", &json!("Bande bleue")).unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    assert_eq!(lignes_arbre(&r)[1]["nom"], "Bande bleue");
    assert_eq!(r["etat"]["annuler"][0], "Renommer en « Bande bleue »", "étape d'historique nommée");
    assert!(d.objet(Some(haut), "nom", &json!("  ")).is_err());
    assert!(d.objet(Some(haut), "nom", &json!("a\nb")).is_err());
    let r = d.objet(None, "opacite", &json!(40)).unwrap();
    assert_eq!(lignes_arbre(&r)[1]["opacite"], 40.0);
    assert!(d.objet(None, "opacite", &json!(140)).is_err());
    let r = d.objet(None, "fusion", &json!("Multiply")).unwrap();
    assert_eq!(r["etat"]["aspect"]["fusion"], "Multiply");
    assert!(d.objet(None, "fusion", &json!("Magie")).is_err());
    let r = d.objet(Some(bas), "verrou", &json!(true)).unwrap();
    assert_eq!(lignes_arbre(&r)[2]["verrou"], true);
    let r = d.objet(Some(haut), "visible", &json!(false)).unwrap();
    assert_eq!(lignes_arbre(&r)[1]["visible"], false);
    assert_eq!(alpha(&mut d, 150, 140), 0, "objet masqué : plus peint");
    assert!(d.objet(Some(999_999), "visible", &json!(true)).is_err(), "objet inconnu");
    // Un calque se renomme et se verrouille par ses options
    let calque = l[0]["id"].as_u64().unwrap();
    let r = d.objet(Some(calque), "nom", &json!("Logos")).unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    assert_eq!(lignes_arbre(&r)[0]["nom"], "Logos");
    let r = d.choisir(Some(calque), false).unwrap();
    assert_eq!(r["etat"]["calqueActif"], calque);
}

#[test]
fn monter_descendre_et_historique() {
    let mut d = deux_formes();
    let r = d.commande("aucun").unwrap();
    let l = lignes_arbre(&r);
    let (haut, bas) = (l[1]["id"].as_u64().unwrap(), l[2]["id"].as_u64().unwrap());
    let r = d.ranger(bas, haut, "dessus").unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    assert!(r["zone"].is_array(), "la toile est redessinée : {}", r["zone"]);
    let l = lignes_arbre(&r);
    assert_eq!((l[1]["id"].as_u64().unwrap(), l[2]["id"].as_u64().unwrap()), (bas, haut), "l'ordre a changé");
    assert_eq!(r["etat"]["annuler"][0], "Ordre de « Rectangle »");
    assert!(d.ranger(bas, bas, "dessus").is_err());
    assert!(d.ranger(bas, haut, "ailleurs").is_err());
    // Historique : revenir trois étapes en arrière puis deux en avant
    let avant = r["etat"]["annuler"].as_array().unwrap().len();
    let r = d.historique(-3).unwrap();
    assert_eq!(r["etat"]["annuler"].as_array().unwrap().len(), avant - 3);
    assert_eq!(r["etat"]["retablir"].as_array().unwrap().len(), 3);
    let r = d.historique(2).unwrap();
    assert_eq!(r["etat"]["retablir"].as_array().unwrap().len(), 1);
    assert!(d.historique(0).is_err());
    assert!(d.historique(10_000).is_err());
    assert!(d.historique(i64::MIN).is_err() && d.historique(i64::MAX).is_err());
    let r = d.historique(-150).unwrap();
    assert_eq!(r["etat"]["objets"], 0, "s'arrête au début de l'historique");
}

#[test]
fn fond_et_contour_aucune_epaisseur_rotation() {
    let (mut d, _) = Dessin::ouvrir(&dossier("aspect"), "k", 200, 200).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (20.0, 20.0), (120.0, 120.0));
    let r = d.couleur("contour", "#ff0000").unwrap();
    assert_eq!(r["etat"]["aspect"]["contour"], "#ff0000");
    let r = d.objet(None, "epaisseur", &json!(6)).unwrap();
    assert_eq!(r["etat"]["aspect"]["epaisseur"], 6.0);
    assert_eq!(r["etat"]["epaisseur"], 6.0, "aussi pour les prochains objets");
    assert!(d.objet(None, "epaisseur", &json!(-1)).is_err());
    let r = d.couleur("fond", "aucune").unwrap();
    assert_eq!(r["etat"]["aspect"]["fond"], "aucune");
    assert_eq!(r["etat"]["annuler"][0], "Enlever le fond");
    assert_eq!(lignes_arbre(&r)[1]["fond"], "aucune", "pastille de la ligne");
    assert!(r["etat"]["fond"].is_null(), "prochains objets sans fond");
    assert_eq!(alpha(&mut d, 70, 70), 0, "plus de fond au centre");
    let r = d.commande("annuler").unwrap();
    assert_eq!(r["etat"]["fond"], r["etat"]["aspect"]["fond"], "« Aucun » annulé : les prochains objets retrouvent le fond");
    assert!(r["etat"]["fond"].is_string());
    let r = d.commande("retablir").unwrap();
    assert!(r["etat"]["fond"].is_null());
    let r = d.cadre("rotation", 30.0).unwrap();
    assert!((r["etat"]["aspect"]["rotation"].as_f64().unwrap() - 30.0).abs() < 0.01, "{}", r["etat"]["aspect"]);
    assert!(d.cadre("rotation", 1000.0).is_err());
}

/// Parcours de la 1.2.4 : un contour enlevé puis remis revenait à 1 px, donc invisible sur un template de 4096.
#[test]
fn contour_enleve_puis_remis_garde_une_epaisseur_visible() {
    let (mut d, _) = Dessin::ouvrir(&dossier("contour-remis"), "k", 4096, 2048).unwrap();
    d.outil("formes").unwrap();
    glisser(&mut d, (200.0, 200.0), (1200.0, 1200.0));
    let r = d.couleur("contour", "#ff0000").unwrap();
    assert_eq!(r["etat"]["aspect"]["epaisseur"], 8.0, "premier contour");
    d.couleur("contour", "aucune").unwrap();
    let r = d.couleur("contour", "#00ff00").unwrap();
    assert_eq!(r["etat"]["aspect"]["contour"], "#00ff00");
    assert_eq!(r["etat"]["aspect"]["epaisseur"], 8.0, "contour remis");
    let r = d.commande("annuler").unwrap();
    assert_eq!(r["etat"]["aspect"]["contour"], "aucune", "une seule étape à annuler");
    // Une épaisseur choisie par le joueur ne change pas avec la couleur
    d.commande("retablir").unwrap();
    d.objet(None, "epaisseur", &json!(20)).unwrap();
    d.session.paint.stroke_width = 8.0;
    assert_eq!(d.couleur("contour", "#0000ff").unwrap()["etat"]["aspect"]["epaisseur"], 20.0);
    // Dans un groupe aussi
    glisser(&mut d, (1500.0, 200.0), (1900.0, 700.0));
    d.commande("tout").unwrap();
    d.couleur("contour", "aucune").unwrap();
    d.commande("grouper").unwrap();
    let r = d.couleur("contour", "#123456").unwrap();
    let e: Vec<Value> = lignes_arbre(&r).iter().filter(|l| l["contour"] == "#123456").map(|l| l["epaisseur"].clone()).collect();
    assert_eq!(e, vec![json!(8.0), json!(8.0)], "objets du groupe");
}

/// Couleur choisie pendant la frappe : l'annuler garde le texte.
#[test]
fn couleur_pendant_la_frappe_annulee_sans_effacer_le_texte() {
    for (quoi, c) in [("fond", "#ff0000"), ("contour", "#00ff00"), ("fond", "aucune")] {
        let (mut d, _) = Dessin::ouvrir(&dossier(&format!("frappe-{quoi}-{}", c.trim_start_matches('#'))), "k", 400, 200).unwrap();
        d.outil("texte").unwrap();
        cliquer(&mut d, (40.0, 100.0));
        d.texte("VTC", 1.0).unwrap();
        d.couleur(quoi, c).unwrap();
        let r = d.commande("annuler").unwrap();
        assert_eq!(r["etat"]["objets"], 1, "{quoi} {c} : le texte reste");
    }
}

#[test]
fn nouveau_calque_dupliquer_supprimer_une_ligne() {
    let mut d = deux_formes();
    let r = d.commande("dupliquer").unwrap();
    assert!(r.get("refus").is_none(), "dupliquer : {}", r["refus"]);
    assert_eq!(r["etat"]["objets"], 4);
    let r = d.commande("nouveau-calque").unwrap();
    assert!(r.get("refus").is_none(), "nouveau calque : {}", r["refus"]);
    let calques: Vec<Value> = r["etat"]["arbre"].as_array().unwrap().clone();
    assert_eq!(calques.len(), 2, "deux calques");
    let nouveau = calques[0]["id"].as_u64().unwrap();
    assert_eq!(r["etat"]["calqueActif"], nouveau, "le nouveau calque est actif");
    assert!(d.objet(Some(nouveau), "supprimer", &json!(false)).is_err());
    let r = d.objet(Some(nouveau), "supprimer", &json!(true)).unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    assert_eq!(r["etat"]["arbre"].as_array().unwrap().len(), 1);
    let objet = lignes_arbre(&r)[1]["id"].as_u64().unwrap();
    let r = d.objet(Some(objet), "supprimer", &json!(true)).unwrap();
    assert_eq!(r["etat"]["objets"], 3);
}

/// Un objet verrouillé ou masqué n'est plus choisi (il ne se modifie plus par les panneaux) et ne se choisit plus.
#[test]
fn verrouiller_ou_masquer_lache_la_selection() {
    let mut d = deux_formes();
    d.commande("aucun").unwrap();
    let r = d.commande("tout").unwrap();
    assert_eq!(r["etat"]["selection"], 2);
    let l = lignes_arbre(&r);
    let (haut, bas) = (l[1]["id"].as_u64().unwrap(), l[2]["id"].as_u64().unwrap());
    let r = d.objet(Some(haut), "verrou", &json!(true)).unwrap();
    assert_eq!(r["etat"]["selection"], 1);
    assert_eq!(r["etat"]["aspect"]["id"], bas, "l'autre reste choisi");
    assert_eq!(r["etat"]["annuler"][0], "Verrouiller « Rectangle »");
    let r = d.choisir(Some(haut), false).unwrap();
    assert!(r.get("refus").is_some() && r["etat"]["selection"] == 0, "verrouillé : ne se choisit pas");
    d.choisir(Some(bas), false).unwrap();
    let r = d.objet(Some(bas), "visible", &json!(false)).unwrap();
    assert_eq!(r["etat"]["selection"], 0);
    // Le calque entier
    d.objet(Some(bas), "visible", &json!(true)).unwrap();
    d.choisir(Some(bas), false).unwrap();
    let calque = l[0]["id"].as_u64().unwrap();
    let r = d.objet(Some(calque), "visible", &json!(false)).unwrap();
    assert_eq!(r["etat"]["selection"], 0);
    assert!(r["zone"].is_array(), "calque masqué : la toile est redessinée");
    assert_eq!(alpha(&mut d, 150, 140), 0);
}

#[test]
fn choisir_un_calque_vide_la_selection_et_refus_en_francais() {
    let mut d = deux_formes();
    d.commande("aucun").unwrap();
    let r = d.commande("tout").unwrap();
    let l = lignes_arbre(&r);
    let (calque, haut) = (l[0]["id"].as_u64().unwrap(), l[1]["id"].as_u64().unwrap());
    let r = d.choisir(Some(calque), false).unwrap();
    assert_eq!(r["etat"]["selection"], 0, "les actions du panneau visent le calque choisi");
    let r = d.objet(Some(calque), "supprimer", &json!(true)).unwrap();
    assert_eq!(r["message"], "Un dessin garde au moins un calque.", "{}", r["refus"]);
    let r = d.ranger(calque, haut, "dessus").unwrap();
    assert_eq!(r["message"], "Une ligne ne va pas dans elle-même.", "{}", r["refus"]);
    // Un sous-calque est un calque : il devient actif
    let r = d.commande("nouveau-calque").unwrap();
    let nouveau = r["etat"]["calqueActif"].as_u64().unwrap();
    let r = d.ranger(nouveau, haut, "dessus").unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    d.choisir(Some(calque), false).unwrap();
    let r = d.choisir(Some(nouveau), false).unwrap();
    assert_eq!(r["etat"]["calqueActif"], nouveau);
    let r = d.objet(Some(nouveau), "nom", &json!("Logos")).unwrap();
    assert!(r.get("refus").is_none(), "{}", r["refus"]);
    assert_eq!(r["etat"]["annuler"][0], "Renommer en « Logos »");
    // Objet disparu après Ctrl + Z
    d.commande("tout").unwrap();
    let r = d.commande("dupliquer").unwrap();
    let copie = r["etat"]["aspect"]["id"].as_u64().unwrap();
    d.commande("annuler").unwrap();
    assert!(d.objet(Some(copie), "visible", &json!(false)).is_err());
    assert!(d.choisir(Some(copie), false).is_err());
}

#[test]
fn arbre_renvoye_seulement_s_il_change() {
    let mut d = deux_formes();
    d.commande("aucun").unwrap();
    d.outil("selection").unwrap();
    let m = mods(false, false, false);
    let r = d.pointeur("bas", 150.0, 140.0, m, 1.0).unwrap();
    assert_eq!(r["etat"]["selection"], 1);
    d.pointeur("glisse", 155.0, 145.0, m, 1.0).unwrap();
    let r = d.pointeur("glisse", 160.0, 150.0, m, 1.0).unwrap();
    assert!(r["etat"].get("arbre").is_none(), "déplacer un objet ne change pas les lignes");
    d.pointeur("haut", 160.0, 150.0, m, 1.0).unwrap();
    let r = d.commande("aucun").unwrap();
    assert!(r["etat"].get("arbre").is_some(), "la ligne choisie a changé");
}

/// Plusieurs objets ou un groupe : une couleur seulement si elle est vraie pour tous, sinon `mixte`.
#[test]
fn aspect_de_plusieurs_objets_et_coller_sur_un_calque_masque() {
    let mut d = deux_formes();
    d.commande("aucun").unwrap();
    let r = d.commande("tout").unwrap();
    let l = lignes_arbre(&r);
    let (calque, haut) = (l[0]["id"].as_u64().unwrap(), l[1]["id"].as_u64().unwrap());
    let r = d.couleur("fond", "#00ff00").unwrap();
    assert_eq!(r["etat"]["aspect"]["fond"], "#00ff00", "la même partout");
    d.choisir(Some(haut), false).unwrap();
    d.couleur("fond", "#ff0000").unwrap();
    let r = d.commande("tout").unwrap();
    assert_eq!(r["etat"]["aspect"]["fond"], "mixte");
    let r = d.commande("grouper").unwrap();
    assert_eq!(r["etat"]["aspect"]["fond"], "mixte");
    let r = d.couleur("fond", "#0000ff").unwrap();
    assert_eq!(r["etat"]["aspect"]["fond"], "#0000ff", "groupe d'une seule couleur : cette couleur");
    d.historique(-2).unwrap();
    d.objet(Some(haut), "opacite", &json!(50)).unwrap();
    let r = d.commande("tout").unwrap();
    assert!(r["etat"]["aspect"]["opacite"].is_null());
    let r = d.commande("grouper").unwrap();
    assert_eq!(r["etat"]["aspect"]["sorte"], "Groupe");
    assert_eq!(r["etat"]["aspect"]["fond"], "mixte");
    assert!(lignes_arbre(&r)[1].get("fond").is_none(), "un groupe n'a pas de couleur à lui");
    d.commande("copier").unwrap();
    d.objet(Some(calque), "visible", &json!(false)).unwrap();
    let r = d.commande("coller").unwrap();
    assert!(r["message"].as_str().unwrap_or("").starts_with("Le calque actif est masqué"), "{}", r["refus"]);
    // Création d'un calque annulée : un calque reste actif
    d.objet(Some(calque), "visible", &json!(true)).unwrap();
    d.commande("nouveau-calque").unwrap();
    let r = d.commande("annuler").unwrap();
    assert_eq!(r["etat"]["calqueActif"], calque);
}

/// Rond à droite d'un calque : tout ce qu'il contient est choisi, sauf ce qui est verrouillé ou masqué.
#[test]
fn choisir_le_contenu_d_un_calque() {
    let mut d = deux_formes();
    let r = d.commande("aucun").unwrap();
    let l = lignes_arbre(&r);
    let (calque, haut) = (l[0]["id"].as_u64().unwrap(), l[1]["id"].as_u64().unwrap());
    assert_eq!(d.choisir_contenu(calque, false).unwrap()["etat"]["selection"], 2);
    assert_eq!(d.choisir_contenu(haut, false).unwrap()["etat"]["selection"], 1, "un objet : lui seul");
    d.objet(Some(haut), "verrou", &json!(true)).unwrap();
    assert_eq!(d.choisir_contenu(calque, false).unwrap()["etat"]["selection"], 1);
    let nouveau = d.commande("nouveau-calque").unwrap()["etat"]["calqueActif"].as_u64().unwrap();
    assert!(d.choisir_contenu(nouveau, false).unwrap().get("refus").is_some(), "calque vide");
    assert!(d.choisir_contenu(999_999, false).is_err());
}

/// Pièces déjà dessinées retrouvées après un redémarrage (elles manquaient dans le mod), sans ouvrir leur document.
#[test]
fn brouillons_retrouves_apres_un_redemarrage() {
    let d = dossier("retrouver");
    let a = AtelierDessin::new(d.clone());
    let tracer = |a: &AtelierDessin, cle: &str| {
        a.ouvrir(cle, 400, 200).unwrap();
        a.avec(|x| { x.outil("formes")?; glisser(x, (10.0, 10.0), (100.0, 100.0)); Ok(()) }).unwrap();
        a.enregistrer().unwrap();
    };
    tracer(&a, "ets2/Camions/cabine.png");
    a.ouvrir("ets2/Camions/vide.png", 400, 200).unwrap();
    let cles: Vec<String> = ["ets2/Camions/cabine.png", "ets2/Camions/vide.png", "ets2/Camions/jamais.png", ""].map(String::from).to_vec();
    // Nouvelle session : rien n'est ouvert
    let b = AtelierDessin::new(d);
    let r = b.brouillons(&cles);
    assert_eq!(r, vec![json!({ "cle": "ets2/Camions/cabine.png", "largeur": 400, "hauteur": 200, "objets": 1 })]);
    assert_eq!(b.image("ets2/Camions/cabine.png", 400, 200).unwrap().len(), 400 * 200 * 4);
    // Pièce ouverte : son état actuel, même pas encore enregistré
    b.ouvrir("ets2/Camions/cabine.png", 400, 200).unwrap();
    b.avec(|x| { x.commande("tout")?; x.commande("supprimer") }).unwrap();
    assert!(b.brouillons(&cles).is_empty());
}
