//! Dessin vectoriel de l'Atelier livrée : le moteur de VectorCraft (`vectorcraft-engine`, sans son interface egui),
//! piloté par l'interface web de la Diamond (option A, décision de Charles du 10 décembre 2026).
//!
//! Un document par pièce (template du véhicule), à la taille exacte du template : 1 unité du document = 1 pixel du
//! template. L'interface envoie des événements de pointeur et de clavier, des choix d'outil et des commandes prises
//! dans une liste fermée ([`COMMANDES`]) ; elle reçoit l'état réel, les repères à dessiner (poignées, tracés en cours)
//! et la seule zone de la toile qui a changé, qu'elle redemande en pixels ([`Dessin::rendu`]).
//!
//! Sécurité : aucun chemin ne vient de l'interface. Le brouillon d'une pièce est rangé sous le dossier donné par la
//! coquille (`<données>/Atelier livrée/brouillons`), sous un nom tiré de la clé de la pièce et nettoyé
//! ([`nom_de_brouillon`]). Les commandes du moteur qui lisent ou écrivent des fichiers, lancent des scripts ou des
//! greffons ne sont jamais appelées : seules celles de [`COMMANDES`] le sont.
#![forbid(unsafe_code)]

use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use vectorcraft_color::{Color, Paint};
use vectorcraft_engine::doc::geom::{Affine, Point, Rect};
use vectorcraft_engine::doc::{Document, NodeId, TextStyleDef};
use vectorcraft_engine::tools::{Overlay, PointerEvent, PointerKind, ToolKey};
use vectorcraft_engine::{Session, ViewInfo};
use vectorcraft_render::{RenderOptions, Renderer};

/// Modificateurs du clavier (Maj, Alt, Ctrl), pour la coquille.
pub use vectorcraft_engine::tools::Mods;

#[cfg(test)]
mod tests;

/// Plus grand côté accepté pour un template (les templates du jeu font au plus 4096 px).
pub const COTE_MAX: u32 = 4096;
/// Plus grande zone renvoyée d'un coup (toute la toile).
const PIXELS_MAX: u64 = COTE_MAX as u64 * COTE_MAX as u64;
/// Taille maximale d'un brouillon relu (au-delà, il est ignoré plutôt que de remplir la mémoire).
const BROUILLON_MAX: u64 = 64 * 1024 * 1024;

/// Taille maximale d'un fichier SVG importé.
pub const SVG_MAX: usize = 16 * 1024 * 1024;

/// Fond des prochains objets à l'ouverture d'une pièce : la couleur de premier plan affichée par le panneau Couleur.
pub const FOND_DE_DEPART: &str = "#1E3A5F";
/// Style de texte par défaut du moteur (taille du texte créé par l'outil Texte).
const STYLE_NORMAL: &str = "[Normal Character Style]";

/// Outils de l'interface (identifiants de `ATELIER_OUTILS`) → outils du moteur. Seuls ceux-là sont reliés.
pub const OUTILS: &[(&str, &str)] = &[("selection", "selection"), ("direct", "directSelection"), ("plume", "pen"), ("formes", "rectangle"), ("texte", "type")];

/// Commandes des menus (nom donné par l'interface) → commande du moteur et ses paramètres. Liste fermée.
pub const COMMANDES: &[(&str, &str)] = &[
    ("annuler", "edit.undo"),
    ("retablir", "edit.redo"),
    ("couper", "edit.cut"),
    ("copier", "edit.copy"),
    ("coller", "edit.paste"),
    ("tout", "select.all"),
    ("aucun", "select.none"),
    ("supprimer", "edit.clear"),
    ("grouper", "object.group"),
    ("dissocier", "object.ungroup"),
    ("refleter", "object.reflect"),
    ("aligner", "object.align"),
    ("aligner-gauche", "object.align"),
    ("aligner-centre-h", "object.align"),
    ("aligner-droite", "object.align"),
    ("decalage", "object.path.offsetPath"),
    ("unir", "object.pathfinder.unite"),
    ("soustraire", "object.pathfinder.minusFront"),
    ("intersection", "object.pathfinder.intersect"),
    ("masque", "object.clippingMask.make"),
    ("vectoriser", "type.createOutlines"),
];

/// Paramètres propres à certaines commandes (alignement sur la pièce, décalage de tracé, symétrie verticale).
fn parametres(nom: &str) -> Value {
    match nom {
        "aligner" => json!({"to": "artboard", "horizontal": "center", "vertical": "center"}),
        "aligner-gauche" => json!({"to": "artboard", "horizontal": "left"}),
        "aligner-centre-h" => json!({"to": "artboard", "horizontal": "center"}),
        "aligner-droite" => json!({"to": "artboard", "horizontal": "right"}),
        "refleter" => json!({"axis": "vertical"}),
        "decalage" => json!({"offset": 4}),
        _ => json!({}),
    }
}

/// Nom de fichier du brouillon d'une pièce : lettres, chiffres, `-` et `_` gardés, le reste remplacé par `_`,
/// 120 caractères au plus. Aucun séparateur de dossier ne peut donc en sortir.
pub fn nom_de_brouillon(cle: &str) -> Option<String> {
    let nom: String = cle.chars().map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' }).take(120).collect();
    if nom.trim_matches('_').is_empty() { return None; }
    // FNV-1a 64 bits de la clé entière : deux clés que le nettoyage ou la coupe rendraient égales restent distinctes
    let h = cle.bytes().fold(0xcbf2_9ce4_8422_2325u64, |h, b| (h ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3));
    Some(format!("{nom}-{h:016x}.vectorcraft"))
}

/// Un rectangle en pixels du template, `[x, y, largeur, hauteur]`.
pub type Zone = [u32; 4];

/// Le dessin d'une pièce.
pub struct Dessin {
    cle: String,
    largeur: u32,
    hauteur: u32,
    session: Session,
    // Pas de Renderer gardé ici : il contient des Rc (non transmissible entre fils), or Tauri partage cet état entre fils.
    /// Pour chaque objet affiché : l'adresse de son nœud (une modification en crée un nouveau) et son cadre visible.
    empreintes: HashMap<NodeId, (usize, Option<[f64; 4]>)>,
    /// Document du dernier relevé, gardé en vie : les adresses des nœuds relevés ne peuvent pas être réutilisées.
    instantane: Option<std::sync::Arc<Document>>,
    /// Une panique du moteur a interrompu une commande : le document n'est plus enregistré (le brouillon reste sauf).
    casse: bool,
}

fn cadre(r: Rect) -> [f64; 4] { [r.x0, r.y0, r.x1, r.y1] }

impl Dessin {
    /// Nouveau document vide à la taille du template, ou celui du brouillon s'il est lisible et à la même taille.
    pub fn ouvrir(dossier: &Path, cle: &str, largeur: u32, hauteur: u32) -> Result<(Self, bool), String> {
        if largeur == 0 || hauteur == 0 || largeur > COTE_MAX || hauteur > COTE_MAX { return Err("Taille de template refusée.".into()); }
        if nom_de_brouillon(cle).is_none() { return Err("Pièce inconnue.".into()); }
        let fichier = dossier.join(nom_de_brouillon(cle).ok_or("Pièce inconnue.")?);
        let lu = lire_brouillon(dossier, cle).filter(|d| {
            d.artboards.first().is_some_and(|a| (a.rect.width() - f64::from(largeur)).abs() < 0.5 && (a.rect.height() - f64::from(hauteur)).abs() < 0.5)
        });
        let repris = lu.is_some();
        // Brouillon présent mais illisible ou d'une autre taille : mis de côté, jamais écrasé
        if !repris && fichier.exists() {
            let ms = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis());
            std::fs::rename(&fichier, fichier.with_extension(format!("ecarte-{ms}.vectorcraft")))
                .map_err(|_| "Brouillon impossible à mettre de côté : ferme le programme qui l’utilise.".to_string())?;
        }
        let mut doc = lu.unwrap_or_else(|| Document::new(f64::from(largeur), f64::from(hauteur)));
        let cote = f64::from(largeur.max(hauteur));
        // Texte à l'échelle du template (le corps 12 du moteur ne fait que 12 px sur 4096) ; un brouillon qui a déjà
        // son style de texte par défaut le garde.
        if !doc.char_styles.iter().any(|s| s.name == STYLE_NORMAL) {
            let mut attrs = serde_json::Map::new();
            attrs.insert("size".into(), json!((cote / 32.0).round().max(12.0)));
            doc.char_styles.push(TextStyleDef { name: STYLE_NORMAL.into(), attrs });
        }
        let mut session = Session::new();
        session.add_document(doc, None);
        // Prochains objets : le fond affiché par le panneau Couleur, un contour visible à l'échelle du template
        // (le blanc et le contour de 1 px du moteur ne se voyaient pas sur un template de 4096 px réduit à l'écran).
        session.paint.fill = Paint::solid(Color::from_hex(FOND_DE_DEPART).unwrap_or(Color::BLACK));
        session.paint.stroke_width = (cote / 512.0).round().max(1.0);
        let mut d = Dessin { cle: cle.to_owned(), largeur, hauteur, session, empreintes: HashMap::new(), instantane: None, casse: false };
        d.session.select_tool("selection", d.vue(1.0)).map_err(|e| e.to_string())?;
        d.empreintes = d.relever();
        d.instantane = d.session.doc().ok().map(|s| s.doc.clone());
        if let Ok(s) = d.session.doc_mut() { s.mark_saved(); }
        Ok((d, repris))
    }

    pub fn cle(&self) -> &str { &self.cle }
    pub fn taille(&self) -> (u32, u32) { (self.largeur, self.hauteur) }

    fn vue(&self, zoom: f64) -> ViewInfo {
        ViewInfo { zoom: if zoom.is_finite() && zoom > 0.0 { zoom.clamp(0.01, 256.0) } else { 1.0 }, ..Default::default() }
    }

    fn doc(&self) -> Option<&Document> { self.session.doc().ok().map(|s| &*s.doc) }

    /// Adresse, cadre et parent de chaque objet et groupe (pas des calques) : un objet modifié, ou qui change de
    /// groupe (masque, grouper, dissocier), compte dans la zone à redessiner.
    fn relever(&self) -> HashMap<NodeId, (usize, Option<[f64; 4]>)> {
        fn parcourir(enfants: &[std::sync::Arc<vectorcraft_engine::doc::Node>], parent: usize, m: &mut HashMap<NodeId, (usize, Option<[f64; 4]>)>) {
            for n in enfants {
                let adresse = std::sync::Arc::as_ptr(n) as usize;
                // Le parent entre dans l'empreinte : changer de groupe change l'empreinte
                m.insert(n.id, (adresse ^ parent.rotate_left(17), n.visual_bounds().map(cadre)));
                if let Some(c) = n.children() { parcourir(c, adresse, m); }
            }
        }
        let mut m = HashMap::new();
        if let Some(doc) = self.doc() {
            for l in &doc.layers { if let Some(c) = l.children() { parcourir(c, l.id.0 as usize, &mut m); } }
        }
        m
    }

    /// Zone de la toile qui a changé depuis le dernier relevé (objets ajoutés, retirés ou modifiés), bornée au template.
    fn zone_changee(&mut self) -> Option<Zone> {
        let avant = std::mem::take(&mut self.empreintes);
        self.empreintes = self.relever();
        self.instantane = self.session.doc().ok().map(|s| s.doc.clone());
        let mut u: Option<[f64; 4]> = None;
        let mut ajouter = |c: &Option<[f64; 4]>| if let Some(c) = c {
            u = Some(match u { None => *c, Some(a) => [a[0].min(c[0]), a[1].min(c[1]), a[2].max(c[2]), a[3].max(c[3])] });
        };
        for (id, (p, c)) in &self.empreintes {
            match avant.get(id) {
                Some((q, d)) if q == p => {}
                Some((_, d)) => { ajouter(d); ajouter(c); }
                None => ajouter(c),
            }
        }
        for (id, (_, d)) in &avant { if !self.empreintes.contains_key(id) { ajouter(d); } }
        let [x0, y0, x1, y1] = u?;
        // Marge pour le lissage des bords
        let x0 = (x0 - 2.0).floor().clamp(0.0, f64::from(self.largeur)) as u32;
        let y0 = (y0 - 2.0).floor().clamp(0.0, f64::from(self.hauteur)) as u32;
        let x1 = (x1 + 2.0).ceil().clamp(0.0, f64::from(self.largeur)) as u32;
        let y1 = (y1 + 2.0).ceil().clamp(0.0, f64::from(self.hauteur)) as u32;
        (x1 > x0 && y1 > y0).then(|| [x0, y0, x1 - x0, y1 - y0])
    }

    /// Choisit un outil (identifiant de l'interface).
    pub fn outil(&mut self, id: &str) -> Result<Value, String> {
        let m = OUTILS.iter().find(|(a, _)| *a == id).map(|(_, m)| *m).ok_or("Outil pas encore relié.")?;
        let v = self.vue(1.0);
        self.session.select_tool(m, v).map_err(|e| e.to_string())?;
        Ok(self.reponse(1.0))
    }

    /// Événement de pointeur, en pixels du template ; `zoom` : pixels d'écran par pixel du template.
    pub fn pointeur(&mut self, sorte: &str, x: f64, y: f64, mods: Mods, zoom: f64) -> Result<Value, String> {
        let kind = match sorte { "bas" => PointerKind::Down, "glisse" => PointerKind::Drag, "haut" => PointerKind::Up, "survol" => PointerKind::Move, _ => return Err("Événement inconnu.".into()) };
        let borne = 16.0 * f64::from(COTE_MAX);
        if !x.is_finite() || !y.is_finite() || x.abs() > borne || y.abs() > borne { return Err("Position refusée.".into()); }
        let ev = PointerEvent { kind, pos: Point::new(x, y), mods, backquote: false, pressure: 1.0, pen: None };
        let v = self.vue(zoom);
        self.session.pointer(&ev, v).map_err(|e| e.to_string())?;
        Ok(self.reponse(zoom))
    }

    /// Touche du clavier sur la toile (Échap, Entrée, Suppr, flèches…).
    pub fn touche(&mut self, touche: &str, mods: Mods, zoom: f64) -> Result<Value, String> {
        let k = match touche {
            "Escape" => ToolKey::Escape, "Enter" => ToolKey::Enter, "Backspace" => ToolKey::Backspace, "Delete" => ToolKey::Delete,
            "ArrowUp" => ToolKey::Up, "ArrowDown" => ToolKey::Down, "ArrowLeft" => ToolKey::Left, "ArrowRight" => ToolKey::Right,
            "Tab" => ToolKey::Tab, "Home" => ToolKey::Home, "End" => ToolKey::End,
            _ => return Err("Touche non prise.".into()),
        };
        let v = self.vue(zoom);
        let prise = self.session.tool_claims_key_with(k, mods, v);
        if prise {
            self.session.tool_key(k, mods, v).map_err(|e| e.to_string())?;
        } else if matches!(k, ToolKey::Delete | ToolKey::Backspace) && self.nombre_selection() > 0 {
            self.session.execute("edit.clear", &json!({})).map_err(|e| e.to_string())?;
        }
        Ok(self.reponse(zoom))
    }

    /// Texte tapé avec l'outil Texte.
    pub fn texte(&mut self, texte: &str, zoom: f64) -> Result<Value, String> {
        if texte.chars().count() > 4096 { return Err("Texte trop long.".into()); }
        let v = self.vue(zoom);
        if self.session.tool_wants_text() { self.session.tool_text(texte, v).map_err(|e| e.to_string())?; }
        Ok(self.reponse(zoom))
    }

    /// Commande d'un menu, prise dans [`COMMANDES`].
    pub fn commande(&mut self, nom: &str) -> Result<Value, String> {
        let cmd = COMMANDES.iter().find(|(a, _)| *a == nom).map(|(_, c)| *c).ok_or("Commande pas encore reliée.")?;
        let r = self.session.execute(cmd, &parametres(nom));
        let mut v = self.reponse(1.0);
        if let Err(e) = r { v["refus"] = Value::String(e.to_string()); }
        Ok(v)
    }

    /// Position (`x`, `y`) ou taille (`largeur`, `hauteur`) de la sélection, en pixels du template (coin haut gauche).
    pub fn cadre(&mut self, champ: &str, valeur: f64) -> Result<Value, String> {
        let cle = match champ { "x" => "x", "y" => "y", "largeur" => "width", "hauteur" => "height", _ => return Err("Champ inconnu.".into()) };
        let borne = 16.0 * f64::from(COTE_MAX);
        if !valeur.is_finite() || valeur.abs() > borne || (matches!(cle, "width" | "height") && valeur < 1.0) { return Err("Valeur refusée.".into()); }
        if self.nombre_selection() == 0 { return Err("Choisis d’abord un objet avec la Sélection.".into()); }
        self.session.execute("object.setBounds", &json!({ cle: valeur, "reference": 0 })).map_err(|e| e.to_string())?;
        Ok(self.reponse(1.0))
    }

    fn nombre_selection(&self) -> usize { self.session.doc().map(|s| s.selection.objects.len()).unwrap_or(0) }

    /// Couleur de remplissage (`fond`) ou de contour des prochains objets, et de la sélection s'il y en a une.
    pub fn couleur(&mut self, quoi: &str, hex: &str) -> Result<Value, String> {
        let c = Color::from_hex(hex).filter(|_| hex.trim().starts_with('#')).ok_or("Couleur refusée : écris-la en hexadécimal, par exemple #1E3A5F.")?;
        let fond = match quoi { "fond" => true, "contour" => false, _ => return Err("Couleur inconnue.".into()) };
        if fond { self.session.paint.fill = Paint::solid(c.clone()); } else { self.session.paint.stroke = Paint::solid(c.clone()); }
        if self.nombre_selection() > 0 {
            let cmd = if fond { "paint.setFill" } else { "paint.setStroke" };
            self.session.execute(cmd, &json!({ "color": c.to_hex() })).map_err(|e| e.to_string())?;
        }
        Ok(self.reponse(1.0))
    }

    /// Importe un fichier SVG (son texte, lu par l'interface) en formes vectorielles modifiables, au centre de la pièce,
    /// sélectionnées ; un Ctrl + Z les retire. Aucun fichier n'est lu par le moteur : les images liées par le SVG
    /// (`<image href="C:\…">`) restent des emplacements vides. Le presse-papiers interne (Ctrl + C) est gardé.
    pub fn importer_svg(&mut self, svg: &str) -> Result<Value, String> {
        if svg.len() > SVG_MAX { return Err("Fichier SVG trop gros (16 Mo au plus).".into()); }
        let garde = self.session.clipboard.clone();
        let centre = [f64::from(self.largeur) / 2.0, f64::from(self.hauteur) / 2.0];
        let r = vectorcraft_engine::file_access::confine(Some(&vectorcraft_engine::file_access::AutomationRoots::none()), || {
            self.session.execute("clipboard.importSvg", &json!({ "svg": svg }))?;
            self.session.execute("edit.paste", &json!({ "center": centre }))
        });
        self.session.clipboard = garde;
        r.map_err(|_| "Ce fichier SVG n’a pas pu être lu : il est abîmé, ou il ne contient aucune forme.".to_string())?;
        Ok(self.reponse(1.0))
    }

    /// Réponse commune : zone à redessiner, repères, état.
    fn reponse(&mut self, zoom: f64) -> Value {
        let zone = self.zone_changee();
        let v = self.vue(zoom);
        let reperes: Vec<Value> = self.session.overlays(v).iter().filter_map(repere).collect();
        json!({ "zone": zone, "reperes": reperes, "etat": self.etat() })
    }

    /// État réel du document, pour les options de l'outil et les panneaux.
    pub fn etat(&self) -> Value {
        let Ok(s) = self.session.doc() else { return Value::Null };
        let doc = &*s.doc;
        let ids = s.selection.objects.clone();
        let cadre = doc.bounds_of(&ids, false).map(|r| [r.x0, r.y0, r.width(), r.height()]);
        let calques: Vec<Value> = doc.layers.iter().rev().map(|l| json!({ "nom": l.name.clone().unwrap_or_default(), "objets": l.children().map_or(0, |c| c.len()), "visible": l.visible, "verrou": l.locked })).collect();
        json!({
            "cle": self.cle, "largeur": self.largeur, "hauteur": self.hauteur,
            "outil": self.session.tool_id(),
            "selection": ids.len(), "cadre": cadre,
            "objets": doc.layers.iter().map(|l| l.children().map_or(0, |c| c.len())).sum::<usize>(),
            "calques": calques,
            "fond": hex(&self.session.paint.fill), "contour": hex(&self.session.paint.stroke),
            "annuler": s.history.undo.iter().rev().take(30).map(|e| etape(&e.label)).collect::<Vec<_>>(), "retablir": s.history.redo.iter().rev().take(30).map(|e| etape(&e.label)).collect::<Vec<_>>(),
            "texte": self.session.tool_wants_text(),
            "points": points_de_la_selection(doc, &ids),
            "modifie": s.is_dirty(),
        })
    }

    /// Pixels (RGBA, non prémultipliés) de la zone `[x, y, l, h]` du template, à l'échelle 1, sur fond transparent.
    pub fn rendu(&mut self, zone: Zone) -> Result<Vec<u8>, String> {
        let [x, y, l, h] = zone;
        if l == 0 || h == 0 || x.saturating_add(l) > self.largeur || y.saturating_add(h) > self.hauteur || u64::from(l) * u64::from(h) > PIXELS_MAX {
            return Err("Zone hors du template.".into());
        }
        let doc = self.session.doc().map_err(|e| e.to_string())?.doc.clone();
        let opts = RenderOptions { artboards: false, background: None, ..RenderOptions::default() };
        let vue = Affine::translate((-f64::from(x), -f64::from(y)));
        Ok(Renderer::new().render(&doc, l, h, vue, &opts).to_straight())
    }

    /// Le dessin entier en PNG, à la taille exacte du template (sans le calque template, qui n'est pas dans le document).
    pub fn png(&mut self) -> Result<Vec<u8>, String> {
        let doc = self.session.doc().map_err(|e| e.to_string())?.doc.clone();
        let opts = RenderOptions { artboards: false, background: None, ..RenderOptions::default() };
        Renderer::new().render(&doc, self.largeur, self.hauteur, Affine::IDENTITY, &opts).to_png()
    }

    /// Le document a-t-il changé depuis le dernier enregistrement du brouillon ?
    pub fn modifie(&self) -> bool { self.session.doc().is_ok_and(|s| s.is_dirty()) }

    /// Enregistre le brouillon (fichier temporaire forcé sur le disque, puis renommé) s'il a changé.
    pub fn enregistrer(&mut self, dossier: &Path) -> Result<bool, String> {
        if self.casse || !self.modifie() { return Ok(false); }
        let nom = nom_de_brouillon(&self.cle).ok_or("Pièce inconnue.")?;
        let doc = self.session.doc().map_err(|e| e.to_string())?.doc.clone();
        let octets = vectorcraft_format::save_file(&doc);
        ecrire_sur(dossier, &nom, &octets)?;
        if let Ok(s) = self.session.doc_mut() { s.mark_saved(); }
        Ok(true)
    }
}

/// Points d'ancrage des tracés sélectionnés, en pixels du template : `[x, y, entrée x, entrée y, sortie x, sortie y]`
/// (l'interface egui de VectorCraft les dessinait elle-même ; ici, l'interface web). 4000 points au plus.
fn points_de_la_selection(doc: &Document, ids: &[NodeId]) -> Vec<[f64; 6]> {
    let mut v = Vec::new();
    for id in ids {
        let Some(chemin) = doc.node(*id).and_then(|n| n.anchor_path()) else { continue };
        for s in &chemin.subpaths {
            for a in s.anchors.iter() {
                if v.len() >= 4000 { return v; }
                v.push([a.p.x, a.p.y, a.h_in.x, a.h_in.y, a.h_out.x, a.h_out.y]);
            }
        }
    }
    v
}

/// Nom d'une étape de l'historique, en français (les noms du moteur sont anglais).
fn etape(nom: &str) -> String {
    match nom {
        "Rectangle" => "Rectangle", "Ellipse" => "Ellipse", "Pen" => "Plume", "Move" => "Déplacement", "Scale" => "Mise à l’échelle",
        "Rotate" => "Rotation", "Typing" => "Saisie du texte", "Area Type" | "Point Type" | "Type" => "Texte", "Fill Color" => "Couleur de fond",
        "Stroke Color" => "Couleur du contour", "Group" => "Grouper", "Ungroup" => "Dissocier", "Reflect" => "Refléter", "Align" => "Aligner",
        "Offset Path" => "Décalage de tracé", "Unite" => "Unir", "Minus Front" => "Soustraire", "Intersect" => "Intersection",
        "Make Clipping Mask" | "Clipping Mask" => "Masque d’écrêtage", "Create Outlines" => "Vectoriser le texte", "Cut" => "Couper",
        "Paste" => "Coller", "Clear" | "Delete" => "Supprimer", "Transform" | "Set Bounds" => "Position et taille", "Direct Selection" | "Move Anchor" => "Point déplacé",
        autre => autre,
    }.to_owned()
}

fn hex(p: &Paint) -> Option<String> { p.color().map(|c| c.to_hex()) }

/// Un repère du moteur, pour l'interface (coordonnées en pixels du template).
fn repere(o: &Overlay) -> Option<Value> {
    let rvb = |c: &[u8; 3]| format!("#{:02x}{:02x}{:02x}", c[0], c[1], c[2]);
    Some(match o {
        Overlay::Marquee(r) | Overlay::SelectionMarquee { rect: r, .. } => json!({"t": "rect", "x": r.x0, "y": r.y0, "l": r.width(), "h": r.height()}),
        Overlay::Path { path, color, width, dashed } => json!({"t": "trace", "d": path.to_svg(), "c": rvb(color), "e": width, "p": dashed}),
        Overlay::SharedPath { path, color, width, dash } => json!({"t": "trace", "d": path.to_svg(), "c": rvb(color), "e": width, "p": dash.is_some()}),
        Overlay::Line { a, b, color, dashed } => json!({"t": "ligne", "a": [a.x, a.y], "b": [b.x, b.y], "c": rvb(color), "p": dashed}),
        Overlay::Anchor { p, color, filled, size } => json!({"t": "point", "x": p.x, "y": p.y, "c": rvb(color), "plein": filled, "taille": size}),
        Overlay::CurvePoint { p, color, filled, size } => json!({"t": "rond", "x": p.x, "y": p.y, "c": rvb(color), "plein": filled, "taille": size}),
        Overlay::Handle { p, color } => json!({"t": "poignee", "x": p.x, "y": p.y, "c": rvb(color)}),
        Overlay::Label { p, text, color } => json!({"t": "texte", "x": p.x, "y": p.y, "texte": text, "c": rvb(color)}),
        Overlay::Measure { p, text } => json!({"t": "texte", "x": p.x, "y": p.y, "texte": text, "c": "#ffffff"}),
        Overlay::Highlight { quad, color } => json!({"t": "quad", "pts": quad.iter().map(|q| [q.x, q.y]).collect::<Vec<_>>(), "c": format!("rgba({},{},{},{:.3})", color[0], color[1], color[2], f64::from(color[3]) / 255.0)}),
        _ => return None,
    })
}

fn lire_brouillon(dossier: &Path, cle: &str) -> Option<Document> {
    let f = dossier.join(nom_de_brouillon(cle)?);
    if std::fs::metadata(&f).ok()?.len() > BROUILLON_MAX { return None; }
    vectorcraft_format::load(&std::fs::read(f).ok()?).ok()
}

/// Écriture sûre : `.tmp` forcé sur le disque, puis renommé à la place du fichier.
fn ecrire_sur(dossier: &Path, nom: &str, octets: &[u8]) -> Result<(), String> {
    use std::io::Write;
    std::fs::create_dir_all(dossier).map_err(|e| format!("Dossier des brouillons impossible à créer : {e}"))?;
    let fin = dossier.join(nom);
    let tmp = dossier.join(format!("{nom}.tmp"));
    let mut f = std::fs::File::create(&tmp).map_err(|e| format!("Brouillon impossible à écrire : {e}"))?;
    f.write_all(octets).and_then(|_| f.sync_all()).map_err(|e| format!("Brouillon impossible à écrire : {e}"))?;
    drop(f);
    std::fs::rename(&tmp, &fin).map_err(|e| format!("Brouillon impossible à écrire : {e}"))
}

/// L'atelier de dessin de l'appli : un seul document ouvert à la fois (la pièce affichée).
pub struct AtelierDessin {
    dossier: PathBuf,
    courant: Mutex<Option<Dessin>>,
}

impl AtelierDessin {
    /// `dossier` : dossier des brouillons, fixé par la coquille (`<données>/Atelier livrée/brouillons`).
    pub fn new(dossier: PathBuf) -> Self { AtelierDessin { dossier, courant: Mutex::new(None) } }

    fn verrou(&self) -> MutexGuard<'_, Option<Dessin>> { self.courant.lock().unwrap_or_else(|e| e.into_inner()) }

    /// Ouvre le document de la pièce `cle` (le précédent est enregistré d'abord). → `{repris, etat}`.
    pub fn ouvrir(&self, cle: &str, largeur: u32, hauteur: u32) -> Result<Value, String> {
        let mut g = self.verrou();
        if let Some(d) = g.as_mut() {
            if d.cle == cle && d.taille() == (largeur, hauteur) && !d.casse { return Ok(json!({"repris": true, "etat": d.etat()})); }
            d.enregistrer(&self.dossier)?;
        }
        let (d, repris) = rattraper(|| Dessin::ouvrir(&self.dossier, cle, largeur, hauteur))?;
        let etat = d.etat();
        *g = Some(d);
        Ok(json!({"repris": repris, "etat": etat}))
    }

    /// Travail sur le document ouvert.
    pub fn avec<R>(&self, f: impl FnOnce(&mut Dessin) -> Result<R, String>) -> Result<R, String> {
        let mut g = self.verrou();
        let d = g.as_mut().ok_or("Aucune pièce ouverte dans l’atelier.")?;
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| f(&mut *d))) {
            Ok(r) => r,
            // Panique du moteur : le document est peut-être à moitié modifié, il ne sera plus enregistré par-dessus le brouillon
            Err(_) => { d.casse = true; Err("Le moteur de dessin a rencontré une erreur : la dernière action n’a pas été faite. Rouvre la pièce pour continuer depuis ton brouillon.".into()) }
        }
    }

    /// Le dessin entier d'une pièce (RGBA non prémultiplié, à la taille du template), sans changer la pièce ouverte :
    /// le document ouvert si c'est elle, sinon son brouillon. Erreur si elle n'a pas de dessin.
    pub fn image(&self, cle: &str, largeur: u32, hauteur: u32) -> Result<Vec<u8>, String> {
        if largeur == 0 || hauteur == 0 || largeur > COTE_MAX || hauteur > COTE_MAX { return Err("Taille de template refusée.".into()); }
        let doc = {
            let g = self.verrou();
            match g.as_ref() {
                Some(d) if d.cle == cle && d.taille() == (largeur, hauteur) => d.session.doc().map_err(|e| e.to_string())?.doc.clone(),
                _ => std::sync::Arc::new(lire_brouillon(&self.dossier, cle).ok_or("Pas de dessin sur cette pièce.")?),
            }
        };
        rattraper(|| {
            let opts = RenderOptions { artboards: false, background: None, ..RenderOptions::default() };
            Ok(Renderer::new().render(&doc, largeur, hauteur, Affine::IDENTITY, &opts).to_straight())
        })
    }

    /// Enregistre le brouillon de la pièce ouverte s'il a changé. → vrai si un fichier a été écrit.
    pub fn enregistrer(&self) -> Result<bool, String> {
        match self.verrou().as_mut() { Some(d) => d.enregistrer(&self.dossier), None => Ok(false) }
    }

    pub fn dossier(&self) -> &Path { &self.dossier }
}

/// Une panique du moteur devient une erreur (l'interface reçoit une réponse, l'appli continue).
fn rattraper<R>(f: impl FnOnce() -> Result<R, String>) -> Result<R, String> {
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).unwrap_or_else(|_| Err("Le moteur de dessin a rencontré une erreur : la dernière action n’a pas été faite.".into()))
}

/// Modificateurs du clavier envoyés par l'interface.
pub fn mods(maj: bool, alt: bool, ctrl: bool) -> Mods { Mods { shift: maj, alt, cmd: ctrl, ctrl, ..Default::default() } }

