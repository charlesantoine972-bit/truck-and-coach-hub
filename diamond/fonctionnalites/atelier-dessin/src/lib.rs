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
use vectorcraft_engine::doc::{Document, Node, NodeId, NodeKind, TextStyleDef};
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

/// Pièces regardées au plus par [`AtelierDessin::brouillons`] (un véhicule complet en a une cinquantaine).
const PIECES_MAX: usize = 1000;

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
    // Panneau Calques (lot C) : nouveau calque au-dessus du calque actif ; objets choisis dupliqués à leur place
    ("nouveau-calque", "layer.new"),
    ("dupliquer", "edit.duplicate"),
];

/// Modes de fusion du panneau Calques (noms du moteur, dans l'ordre de son panneau Transparence). Liste fermée.
pub const FUSIONS: &[&str] = &["Normal", "Darken", "Multiply", "Color Burn", "Lighten", "Screen", "Color Dodge", "Overlay", "Soft Light", "Hard Light", "Difference", "Exclusion", "Hue", "Saturation", "Color", "Luminosity"];
/// Lignes au plus dans l'arbre des calques renvoyé à l'interface (au-delà, `arbreCoupe` le dit).
const LIGNES_MAX: usize = 2000;
/// Pas d'historique au plus en un clic sur le panneau Historique.
const PAS_MAX: i64 = 200;
/// Étapes listées au plus de chaque côté (annuler, rétablir) pour le panneau Historique.
const HISTO_MAX: usize = 100;
/// Plus long nom accepté pour un calque ou un objet.
const NOM_MAX: usize = 120;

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
    /// Révision du document au dernier calcul de l'arbre des calques, et empreinte de l'arbre envoyé.
    revision_arbre: u64,
    empreinte_arbre: u64,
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
            let _ = std::fs::rename(&fichier, fichier.with_extension(format!("ecarte-{ms}.vectorcraft")));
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
        // Prochains objets : le fond affiché par le panneau Couleur, sans contour (demande de Charles du 12 décembre, comme
        // Photoshop et Illustrator). Dès qu'une couleur de contour est choisie, son épaisseur se voit à l'échelle du template
        // (le blanc et le contour de 1 px du moteur ne se voyaient pas sur un template de 4096 px réduit à l'écran).
        session.paint.fill = Paint::solid(Color::from_hex(FOND_DE_DEPART).unwrap_or(Color::BLACK));
        session.paint.stroke = Paint::None;
        session.paint.stroke_width = (cote / 512.0).round().max(1.0);
        let mut d = Dessin { cle: cle.to_owned(), largeur, hauteur, session, empreintes: HashMap::new(), instantane: None, casse: false, revision_arbre: u64::MAX, empreinte_arbre: 0 };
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

    /// Adresse, cadre, rang et parent de chaque objet et groupe (pas des calques) : un objet modifié, qui change de
    /// groupe (masque, grouper, dissocier) ou d'ordre, ou dont le calque change de rang, de visibilité, d'opacité ou de
    /// fusion, compte dans la zone à redessiner.
    fn relever(&self) -> HashMap<NodeId, (usize, Option<[f64; 4]>)> {
        fn parcourir(enfants: &[std::sync::Arc<vectorcraft_engine::doc::Node>], parent: usize, m: &mut HashMap<NodeId, (usize, Option<[f64; 4]>)>) {
            for (rang, n) in enfants.iter().enumerate() {
                let adresse = std::sync::Arc::as_ptr(n) as usize;
                // Le parent et le rang entrent dans l'empreinte : changer de groupe ou d'ordre change l'empreinte
                m.insert(n.id, (empreinte(&(adresse, parent, rang)) as usize, n.visual_bounds().map(cadre)));
                if let Some(c) = n.children() { parcourir(c, adresse, m); }
            }
        }
        let mut m = HashMap::new();
        if let Some(doc) = self.doc() {
            for (rang, l) in doc.layers.iter().enumerate() {
                // Pas l'adresse du calque : elle change dès qu'un seul de ses objets change
                let calque = empreinte(&(l.id.0, rang, l.visible, l.opacity.to_bits(), l.blend.label())) as usize;
                if let Some(c) = l.children() { parcourir(c, calque, &mut m); }
            }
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
        if matches!(nom, "annuler" | "retablir") { self.recaler_peintures(); }
        Ok(self.reponse_ou_refus(r))
    }

    /// Position (`x`, `y`) ou taille (`largeur`, `hauteur`) de la sélection, en pixels du template (coin haut gauche),
    /// ou son angle (`rotation`, en degrés, sens inverse des aiguilles d'une montre, comme le moteur).
    pub fn cadre(&mut self, champ: &str, valeur: f64) -> Result<Value, String> {
        let cle = match champ { "x" => "x", "y" => "y", "largeur" => "width", "hauteur" => "height", "rotation" => "angle", _ => return Err("Champ inconnu.".into()) };
        let borne = if cle == "angle" { 360.0 } else { 16.0 * f64::from(COTE_MAX) };
        if !valeur.is_finite() || valeur.abs() > borne || (matches!(cle, "width" | "height") && valeur < 1.0) { return Err("Valeur refusée.".into()); }
        if self.nombre_selection() == 0 { return Err("Choisis d’abord un objet avec la Sélection.".into()); }
        if cle == "angle" {
            self.session.execute("object.rotate", &json!({ "angle": valeur, "absolute": true })).map_err(|e| e.to_string())?;
        } else {
            self.session.execute("object.setBounds", &json!({ cle: valeur, "reference": 0 })).map_err(|e| e.to_string())?;
        }
        Ok(self.reponse(1.0))
    }

    /// Un objet ou un calque existant du document (identifiant venu de l'interface, vérifié).
    fn noeud(&self, id: u64) -> Result<NodeId, String> {
        let id = NodeId(id);
        self.doc().and_then(|d| d.node(id)).map(|_| id).ok_or_else(|| "Cet objet n’existe plus : la liste des calques a été mise à jour.".to_string())
    }
    /// Calque ou sous-calque.
    fn est_calque(&self, id: NodeId) -> bool { self.doc().and_then(|d| d.node(id)).is_some_and(Node::is_layer) }

    /// Après annuler ou rétablir : les prochains objets reprennent les couleurs de la sélection, comme quand on la choisit (le
    /// moteur ne le fait que si la sélection change : « Aucun » annulé laissait les formes suivantes sans fond).
    fn recaler_peintures(&mut self) {
        let Some(a) = self.session.doc().ok().map(|s| aspect(&s.doc, &s.selection.objects)) else { return };
        let (fond, contour) = self.session.proxy_paints();
        let unique = |v: &Value| v.as_str().is_some_and(|x| x == "aucune" || x.starts_with('#'));
        if unique(&a["fond"]) { self.session.paint.fill = fond; }
        if unique(&a["contour"]) { self.session.paint.stroke = contour; }
        if let Some(e) = a["epaisseur"].as_f64().filter(|e| *e > 0.0) { self.session.paint.stroke_width = e; }
    }

    /// Document gardé par la dernière étape d'historique : dit si une commande en a ajouté une (la longueur ne bouge plus
    /// quand l'historique est plein).
    fn derniere_etape(&self) -> Option<std::sync::Arc<Document>> { self.session.doc().ok().and_then(|s| s.history.undo.last().map(|e| e.doc.clone())) }
    /// Donne son nom français à l'étape ajoutée depuis `avant`, s'il y en a une.
    fn nommer_etape(&mut self, avant: &Option<std::sync::Arc<Document>>, nom: String) {
        let nouvelle = match (avant, self.derniere_etape()) { (Some(a), Some(b)) => !std::sync::Arc::ptr_eq(a, &b), (None, Some(_)) => true, _ => false };
        if nouvelle { if let Some(e) = self.session.doc_mut().ok().and_then(|s| s.history.undo.last_mut()) { e.label = nom; } }
    }

    /// Ni masqué ni verrouillé : lui-même, ses groupes et son calque.
    fn libre(&self, id: NodeId) -> bool { self.doc().is_some_and(|d| d.ancestry(id).is_some_and(|a| a.iter().all(|x| d.node(*x).is_some_and(|n| n.visible && !n.locked)))) }

    /// Retire de la sélection ce qui est masqué ou verrouillé (lui-même, son groupe ou son calque) : un objet que l'on
    /// vient de verrouiller ne se modifie plus par les panneaux, comme il ne se choisit plus sur la toile.
    fn lacher_verrouilles(&mut self) {
        let hors: Vec<u64> = self.session.doc().map(|s| s.selection.objects.iter().filter(|i| !self.libre(**i)).map(|i| i.0).collect()).unwrap_or_default();
        if !hors.is_empty() { let _ = self.session.execute("select.remove", &json!({ "ids": hors })); }
    }

    /// Une propriété d'un calque ou d'un objet (panneaux Calques et Fond et contour). `id` absent : la sélection.
    /// `champ` : `visible` et `verrou` (vrai / faux), `nom` (texte), `opacite` (0 à 100), `fusion` (un nom de [`FUSIONS`]),
    /// `epaisseur` (épaisseur du contour en pixels du template, 0 à 1000 : la sélection et les prochains objets),
    /// `supprimer` (vrai, avec `id` : la ligne et ce qu'elle contient ; le dernier calque reste).
    pub fn objet(&mut self, id: Option<u64>, champ: &str, valeur: &Value) -> Result<Value, String> {
        if champ == "supprimer" {
            let i = self.noeud(id.ok_or("Ligne inconnue.")?)?;
            if valeur.as_bool() != Some(true) { return Err("Valeur refusée.".into()); }
            let r = self.session.execute("layer.delete", &json!({ "ids": [i.0] }));
            return Ok(self.reponse_ou_refus(r));
        }
        let p = match champ {
            "visible" | "verrou" => { let b = valeur.as_bool().ok_or("Valeur refusée.")?; json!({ if champ == "visible" { "visible" } else { "locked" }: b }) }
            "nom" => {
                let n = valeur.as_str().map(str::trim).ok_or("Valeur refusée.")?;
                if n.is_empty() { return Err("Écris un nom.".into()); }
                if n.chars().count() > NOM_MAX || n.chars().any(char::is_control) { return Err(format!("Nom refusé : {NOM_MAX} caractères au plus, sans retour à la ligne.")); }
                json!({ "name": n })
            }
            "opacite" => { let o = valeur.as_f64().filter(|o| o.is_finite() && (0.0..=100.0).contains(o)).ok_or("L’opacité va de 0 à 100 %.")?; json!({ "opacity": o }) }
            "fusion" => { let f = valeur.as_str().filter(|f| FUSIONS.contains(f)).ok_or("Mode de fusion inconnu.")?; json!({ "blend": f }) }
            "epaisseur" => {
                let e = valeur.as_f64().filter(|e| e.is_finite() && (0.0..=1000.0).contains(e)).ok_or("L’épaisseur du contour va de 0 à 1000 px.")?;
                // La sélection d'abord : si le moteur refuse, l'épaisseur des prochains objets ne change pas non plus
                if self.nombre_selection() > 0 { self.session.execute("stroke.set", &json!({ "weight": e })).map_err(|e| e.to_string())?; }
                self.session.paint.stroke_width = e;
                return Ok(self.reponse(1.0));
            }
            _ => return Err("Champ inconnu.".into()),
        };
        let ids: Vec<u64> = match id {
            Some(i) => vec![self.noeud(i)?.0],
            None => self.session.doc().map(|s| s.selection.objects.iter().map(|i| i.0).collect()).unwrap_or_default(),
        };
        if ids.is_empty() { return Err("Choisis d’abord un objet, sur la toile ou dans le panneau Calques.".into()); }
        let calque = ids.len() == 1 && self.est_calque(NodeId(ids[0]));
        let mut p = p;
        p["ids"] = json!(ids);
        // Un calque prend nom, visibilité et verrou par ses options de calque ; le reste comme un objet
        let cmd = if calque && matches!(champ, "nom" | "visible" | "verrou") { "layer.setProps" } else { "object.setProps" };
        // Nom de l'étape d'historique : le moteur dit « Object Properties » pour tout ; le panneau Historique dit quoi et sur quoi
        let quoi = if ids.len() == 1 { self.doc().and_then(|d| d.node(NodeId(ids[0]))).map_or_else(|| "l’objet".to_string(), |n| format!("« {} »", nom_affiche(n))) } else { "la sélection".to_string() };
        let etape = match champ {
            "visible" => format!("{} {quoi}", if valeur.as_bool() == Some(true) { "Afficher" } else { "Masquer" }),
            "verrou" => format!("{} {quoi}", if valeur.as_bool() == Some(true) { "Verrouiller" } else { "Déverrouiller" }),
            "nom" => format!("Renommer en « {} »", valeur.as_str().map_or("", str::trim)),
            "opacite" => format!("Opacité de {quoi}"),
            _ => format!("Fusion de {quoi}"),
        };
        let avant = self.derniere_etape();
        let r = self.session.execute(cmd, &p);
        if r.is_ok() {
            self.nommer_etape(&avant, etape);
            if matches!(champ, "visible" | "verrou") { self.lacher_verrouilles(); }
        }
        Ok(self.reponse_ou_refus(r))
    }

    /// Range une ligne du panneau Calques au-dessus (`dessus`), au-dessous (`dessous`) ou dans (`dans`) une autre :
    /// boutons Monter / Descendre, Alt + flèches, glisser. Un pas d'historique.
    pub fn ranger(&mut self, id: u64, cible: u64, place: &str) -> Result<Value, String> {
        let place = match place { "dessus" => "above", "dessous" => "below", "dans" => "inside", _ => return Err("Place inconnue.".into()) };
        let (id, cible) = (self.noeud(id)?, self.noeud(cible)?);
        if id == cible { return Err("Place refusée.".into()); }
        let nom = self.doc().and_then(|d| d.node(id)).map(nom_affiche).unwrap_or_default();
        let avant = self.derniere_etape();
        let r = self.session.execute("layer.move", &json!({ "ids": [id.0], "target": cible.0, "place": place }));
        if r.is_ok() { self.nommer_etape(&avant, format!("Ordre de « {nom} »")); }
        Ok(self.reponse_ou_refus(r))
    }

    /// `contenu` (rond à droite de la ligne) : pour un calque, tout ce qu'il contient devient la sélection.
    pub fn choisir_contenu(&mut self, id: u64, ajouter: bool) -> Result<Value, String> {
        let i = self.noeud(id)?;
        if !self.est_calque(i) { return self.choisir(Some(id), ajouter); }
        // Les objets et groupes du calque et de ses sous-calques, sans ceux qui sont masqués ou verrouillés
        fn dedans(n: &Node, o: &mut Vec<NodeId>) { for c in n.children().into_iter().flatten() { if c.is_layer() { dedans(c, o); } else { o.push(c.id); } } }
        let mut ids = Vec::new();
        if let Some(n) = self.doc().and_then(|d| d.node(i)) { dedans(n, &mut ids); }
        ids.retain(|x| self.libre(*x));
        if ids.is_empty() { let mut v = self.reponse(1.0); v["refus"] = json!("nothing to select"); return Ok(v); }
        let ids: Vec<u64> = ids.iter().map(|x| x.0).collect();
        let r = self.session.execute("layer.setCurrent", &json!({ "id": i.0 })).and_then(|_| self.session.execute(if ajouter { "select.add" } else { "select.set" }, &json!({ "ids": ids })));
        Ok(self.reponse_ou_refus(r))
    }

    /// Ligne choisie dans le panneau Calques : un objet devient la sélection de la toile (`ajouter` : l'ajoute ou le
    /// retire, Ctrl + clic) ; un calque devient le calque actif (où vont les prochains objets) et plus aucun objet
    /// n'est choisi : les actions du panneau visent la ligne choisie. `None` : plus rien.
    /// Une ligne masquée ou verrouillée (elle-même, son groupe ou son calque) ne se choisit pas : `refus`.
    pub fn choisir(&mut self, id: Option<u64>, ajouter: bool) -> Result<Value, String> {
        let r = match id {
            None => self.session.execute("select.none", &json!({})),
            Some(i) => {
                let i = self.noeud(i)?;
                if self.est_calque(i) { self.session.execute("select.none", &json!({})).and_then(|_| self.session.execute("layer.setCurrent", &json!({ "id": i.0 }))) }
                else if !self.libre(i) {
                    // Le moteur l'accepterait : elle deviendrait modifiable par les panneaux
                    if !ajouter { let _ = self.session.execute("select.none", &json!({})); }
                    let mut v = self.reponse(1.0);
                    v["refus"] = json!("hidden or locked");
                    return Ok(v);
                } else if ajouter { self.session.execute("select.toggle", &json!({ "ids": [i.0] })) }
                else { self.session.execute("select.set", &json!({ "ids": [i.0] })) }
            }
        };
        Ok(self.reponse_ou_refus(r))
    }

    /// Revient de `pas` étapes dans l'historique (négatif : annuler, positif : rétablir) : clic sur une ligne du panneau
    /// Historique. S'arrête au bout de l'historique.
    pub fn historique(&mut self, pas: i64) -> Result<Value, String> {
        if pas == 0 || !(-PAS_MAX..=PAS_MAX).contains(&pas) { return Err("Étape refusée.".into()); }
        let cmd = if pas < 0 { "edit.undo" } else { "edit.redo" };
        for _ in 0..pas.abs() { if self.session.execute(cmd, &json!({})).is_err() { break; } }
        self.recaler_peintures();
        Ok(self.reponse(1.0))
    }

    fn nombre_selection(&self) -> usize { self.session.doc().map(|s| s.selection.objects.len()).unwrap_or(0) }

    /// Objets de la sélection (et des groupes choisis) qui n'ont pas de contour.
    fn selection_sans_contour(&self) -> Vec<u64> {
        fn chercher(n: &Node, ids: &mut Vec<u64>) {
            match peintures(n) {
                Some((_, _, e)) => if e == 0.0 { ids.push(n.id.0) },
                None => if let Some(enfants) = n.children() { for x in enfants { chercher(x, ids); } },
            }
        }
        let mut ids = vec![];
        if let (Ok(s), Some(doc)) = (self.session.doc(), self.doc()) {
            for i in s.selection.objects.iter() { if let Some(n) = doc.node(*i) { chercher(n, &mut ids); } }
        }
        ids
    }

    /// Couleur de remplissage (`fond`) ou de contour des prochains objets, et de la sélection s'il y en a une.
    /// `aucune` : pas de fond, ou pas de contour (bouton « Aucune » du panneau Couleur).
    pub fn couleur(&mut self, quoi: &str, hex: &str) -> Result<Value, String> {
        let aucune = hex == "aucune";
        let c = if aucune { None } else { Some(Color::from_hex(hex).filter(|_| hex.trim().starts_with('#')).ok_or("Couleur refusée : écris-la en hexadécimal, par exemple #1E3A5F.")?) };
        let fond = match quoi { "fond" => true, "contour" => false, _ => return Err("Couleur inconnue.".into()) };
        let peinture = c.clone().map_or(Paint::None, Paint::solid);
        if fond { self.session.paint.fill = peinture; } else { self.session.paint.stroke = peinture; }
        if self.nombre_selection() > 0 {
            let cmd = if fond { "paint.setFill" } else { "paint.setStroke" };
            let p = match &c { Some(c) => json!({ "color": c.to_hex() }), None => json!({ "none": true }) };
            // Texte en cours de frappe : rangé d'abord dans sa propre étape, sinon annuler la couleur l'effacerait aussi
            self.session.keep_typing().map_err(|e| e.to_string())?;
            let avant = self.derniere_etape();
            // Le moteur crée un contour neuf à 1 px : sur ces objets, l'épaisseur des prochains objets, dans la même étape
            let sans_contour = if fond || aucune { vec![] } else { self.selection_sans_contour() };
            self.session.begin_undo_group();
            let r = self.session.execute(cmd, &p).and_then(|_| if sans_contour.is_empty() { Ok(Value::Null) } else {
                let e = self.session.paint.stroke_width;
                self.session.execute("stroke.set", &json!({ "ids": sans_contour, "weight": e }))
            });
            self.session.end_undo_group(r.is_err());
            r.map_err(|e| e.to_string())?;
            if aucune { self.nommer_etape(&avant, if fond { "Enlever le fond" } else { "Enlever le contour" }.into()); }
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

    /// Réponse commune ; le moteur a refusé : `refus` (son texte, anglais) et `message` (en français) si la raison est connue.
    fn reponse_ou_refus<T>(&mut self, r: Result<T, vectorcraft_engine::EngineError>) -> Value {
        let mut v = self.reponse(1.0);
        if let Err(e) = r {
            let e = e.to_string();
            if let Some(m) = refus_francais(&e) { v["message"] = json!(m); }
            v["refus"] = Value::String(e);
        }
        v
    }

    /// Réponse commune : zone à redessiner, repères, état.
    fn reponse(&mut self, zoom: f64) -> Value {
        let zone = self.zone_changee();
        let v = self.vue(zoom);
        let reperes: Vec<Value> = self.session.overlays(v).iter().filter_map(repere).collect();
        // L'arbre des calques ne repart que s'il a changé : ni au survol (même révision), ni pendant qu'on déplace un objet
        // (nouvelle révision à chaque mouvement, mais les mêmes lignes)
        let mut etat = self.etat_avec(false);
        let revision = self.session.doc().map_or(0, |s| s.revision);
        if revision != self.revision_arbre {
            self.revision_arbre = revision;
            if let Some((a, coupe)) = self.session.doc().ok().map(|s| (json!(arbre(&s.doc, &s.selection.objects)), lignes(&s.doc) > LIGNES_MAX)) {
                let h = empreinte(&(a.to_string(), coupe));
                if h != self.empreinte_arbre { self.empreinte_arbre = h; etat["arbre"] = a; etat["arbreCoupe"] = json!(coupe); }
            }
        }
        json!({ "zone": zone, "reperes": reperes, "etat": etat })
    }

    /// État réel du document, pour les options de l'outil et les panneaux.
    pub fn etat(&self) -> Value { self.etat_avec(true) }

    /// L'état, avec ou sans l'arbre des calques (`arbre`, `arbreCoupe`).
    fn etat_avec(&self, avec_arbre: bool) -> Value {
        let Ok(s) = self.session.doc() else { return Value::Null };
        let doc = &*s.doc;
        let ids = s.selection.objects.clone();
        let cadre = doc.bounds_of(&ids, false).map(|r| [r.x0, r.y0, r.width(), r.height()]);
        let mut v = json!({
            "cle": self.cle, "largeur": self.largeur, "hauteur": self.hauteur,
            "outil": self.session.tool_id(),
            "selection": ids.len(), "cadre": cadre,
            "objets": doc.layers.iter().map(|l| l.children().map_or(0, |c| c.len())).sum::<usize>(),
            "fond": hex(&self.session.paint.fill), "contour": hex(&self.session.paint.stroke), "epaisseur": self.session.paint.stroke_width,
            // Calque actif disparu (Ctrl + Z de sa création) : celui où le moteur mettra les prochains objets
            "calqueActif": s.current_layer().or_else(|| doc.default_layer()).map(|i| i.0),
            "aspect": aspect(doc, &ids),
            "annuler": s.history.undo.iter().rev().take(HISTO_MAX).map(|e| etape(&e.label)).collect::<Vec<_>>(), "retablir": s.history.redo.iter().rev().take(HISTO_MAX).map(|e| etape(&e.label)).collect::<Vec<_>>(),
            // Plus d'étapes que celles listées : le panneau Historique ne propose pas de revenir à l'ouverture de la pièce
            "annulerPlus": s.history.undo.len() > HISTO_MAX,
            "texte": self.session.tool_wants_text(),
            "points": points_de_la_selection(doc, &ids),
            "modifie": s.is_dirty(),
        });
        if avec_arbre { v["arbre"] = json!(arbre(doc, &ids)); v["arbreCoupe"] = json!(lignes(doc) > LIGNES_MAX); }
        v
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
        "Paste" => "Coller", "Clear" | "Delete" | "Delete Selection" => "Supprimer", "Move Rows" | "Reorder" => "Ordre des calques",
        "Object Properties" => "Propriétés de l’objet", "Layer Options" => "Options du calque", "Stroke" | "Stroke Options" | "Stroke Weight" => "Épaisseur du contour", "Set Current Layer" => "Calque actif", "New Layer" => "Nouveau calque", "Duplicate" => "Dupliquer", "Transform" | "Set Bounds" => "Position et taille", "Direct Selection" | "Move Anchor" => "Point déplacé",
        autre => autre,
    }.to_owned()
}

/// Refus du moteur dont la raison est connue, en français (sinon l'interface dit quoi faire selon la commande).
fn refus_francais(e: &str) -> Option<&'static str> {
    if e.contains("at least one layer") { Some("Un dessin garde au moins un calque.") }
    else if e.contains("can't go into itself") { Some("Une ligne ne va pas dans elle-même.") }
    else if e.contains("can't go into") { Some("Cette ligne ne peut pas aller là : un calque ne va pas dans un groupe.") }
    else if e.contains("locked or hidden") { Some("Le calque actif est masqué ou verrouillé : son œil ou son cadenas le libère, puis recommence.") }
    else if e.contains("is locked") { Some("Cette ligne ne peut pas aller là : un calque ou un groupe verrouillé ne reçoit rien.") }
    else { None }
}

/// Empreinte d'une valeur, le temps de la session (jamais enregistrée).
fn empreinte(v: &impl std::hash::Hash) -> u64 {
    use std::hash::Hasher;
    let mut h = std::collections::hash_map::DefaultHasher::new();
    v.hash(&mut h);
    h.finish()
}

fn hex(p: &Paint) -> Option<String> { p.color().map(|c| c.to_hex()) }

/// Peinture pour l'interface : `#rrggbb`, `aucune`, ou `autre` (dégradé, motif : pas modifiable ici).
fn peinture(p: &Paint) -> String { if p.is_none() { "aucune".into() } else { hex(p).unwrap_or_else(|| "autre".into()) } }

/// Sorte d'une ligne du panneau Calques, en français (les noms du moteur sont anglais).
fn sorte(n: &Node) -> &'static str {
    match n.kind_label() {
        "Layer" => "Calque", "Group" => "Groupe", "Clip Group" => "Groupe d’écrêtage", "Path" => "Tracé", "Compound Path" => "Tracé transparent",
        "Type" => "Texte", "Image" => "Image", "Rectangle" => "Rectangle", "Rounded Rectangle" => "Rectangle arrondi", "Ellipse" => "Ellipse",
        "Polygon" => "Polygone", "Star" => "Étoile", "Line" | "Line Segment" => "Ligne", "Symbol" => "Symbole",
        _ => "Objet",
    }
}

/// Nom affiché d'une ligne : son nom, le début d'un texte, sinon sa sorte ; « Layer 3 » du moteur devient « Calque 3 ».
fn nom_affiche(n: &Node) -> String {
    match (&n.name, &n.kind) {
        (Some(x), _) => x.strip_prefix("Layer ").filter(|r| !r.is_empty() && r.chars().all(|c| c.is_ascii_digit())).map_or_else(|| x.clone(), |r| format!("Calque {r}")),
        (None, NodeKind::Text(t)) => { let s: String = t.plain_text().chars().take(32).collect(); if s.trim().is_empty() { "Texte".into() } else { s } }
        _ => sorte(n).into(),
    }
}

/// Nombre de lignes de l'arbre (calques compris ; les membres d'un tracé transparent n'y sont pas, comme dans [`arbre`]).
fn lignes(doc: &Document) -> usize {
    fn n(e: &[std::sync::Arc<Node>]) -> usize { e.iter().map(|x| 1 + if matches!(x.kind, NodeKind::Compound { .. }) { 0 } else { x.children().map_or(0, |c| n(c)) }).sum() }
    doc.layers.iter().map(|l| 1 + l.children().map_or(0, |c| n(c))).sum()
}

/// Arbre du panneau Calques, du dessus vers le dessous : calques, groupes et objets, avec visibilité, verrou, opacité
/// (0 à 100) et fusion. Les membres d'un tracé transparent ne sont pas listés (ils n'ont pas de peinture à eux).
/// Au plus [`LIGNES_MAX`] lignes.
fn arbre(doc: &Document, choisis: &[NodeId]) -> Vec<Value> {
    fn ligne(n: &Node, choisis: &[NodeId], reste: &mut usize) -> Option<Value> {
        if *reste == 0 { return None; }
        *reste -= 1;
        let mut v = json!({ "id": n.id.0, "nom": nom_affiche(n), "sorte": sorte(n), "visible": n.visible, "verrou": n.locked,
            "opacite": (f64::from(n.opacity) * 100.0).round(), "fusion": n.blend.label(), "choisi": choisis.contains(&n.id) });
        if let Some((fond, contour, epaisseur)) = peintures(n) { v["fond"] = json!(fond); v["contour"] = json!(contour); v["epaisseur"] = json!(epaisseur); }
        if !matches!(n.kind, NodeKind::Compound { .. }) {
            if let Some(e) = n.children() { v["enfants"] = Value::Array(e.iter().rev().filter_map(|c| ligne(c, choisis, reste)).collect()); }
        }
        Some(v)
    }
    let mut reste = LIGNES_MAX;
    doc.layers.iter().rev().filter_map(|l| ligne(l, choisis, &mut reste)).collect()
}

/// Fond, contour et épaisseur d'un objet ; `None` : un calque, un groupe, une image ou un symbole n'en ont pas à eux.
fn peintures(n: &Node) -> Option<(String, String, f64)> {
    match &n.kind {
        // Un texte porte la peinture de ses caractères (celle du premier passage), comme le lit le moteur
        NodeKind::Text(t) => {
            let defaut = vectorcraft_engine::doc::CharStyle::default();
            let st = t.runs.first().map_or(&defaut, |r| &r.style);
            Some((peinture(&st.fill), peinture(&st.stroke), if st.stroke.is_none() { 0.0 } else { st.stroke_width }))
        }
        _ if n.is_container() && !matches!(n.kind, NodeKind::Compound { .. }) => None,
        _ if matches!(sorte(n), "Image" | "Symbole") => None,
        _ => Some((peinture(&n.appearance.fill_paint()), peinture(&n.appearance.stroke_paint()), n.appearance.stroke_width())),
    }
}

/// Peintures de tout ce que contient un objet (lui-même s'il n'est pas un groupe).
fn peintures_dedans(n: &Node, o: &mut Vec<(String, String, f64)>) {
    if let Some(p) = peintures(n) { o.push(p); } else { for c in n.children().into_iter().flatten() { peintures_dedans(c, o); } }
}

/// La sélection, pour les panneaux : nom, sorte et angle du premier objet ; fond et contour communs à tout ce qui est choisi
/// (contenu des groupes compris), `mixte` s'ils diffèrent, `null` s'il n'y en a pas (image) ; épaisseur, opacité et fusion
/// communes, sinon `null`.
fn aspect(doc: &Document, ids: &[NodeId]) -> Value {
    fn commun<T: PartialEq>(mut v: impl Iterator<Item = T>) -> Option<T> { let a = v.next()?; v.all(|x| x == a).then_some(a) }
    let objets: Vec<&Node> = ids.iter().filter_map(|i| doc.node(*i)).collect();
    let Some(n) = objets.first() else { return Value::Null };
    let mut p = Vec::new();
    for o in &objets { peintures_dedans(o, &mut p); }
    let couleur = |c: Option<String>| if p.is_empty() { None } else { Some(c.unwrap_or_else(|| "mixte".into())) };
    json!({ "id": n.id.0, "nom": nom_affiche(n), "sorte": sorte(n),
        "fond": couleur(commun(p.iter().map(|x| x.0.clone()))), "contour": couleur(commun(p.iter().map(|x| x.1.clone()))), "epaisseur": commun(p.iter().map(|x| x.2)),
        "opacite": commun(objets.iter().map(|n| (f64::from(n.opacity) * 100.0).round())), "fusion": commun(objets.iter().map(|n| n.blend.label())), "rotation": n.bbox_angle })
}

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
            if d.cle == cle && d.taille() == (largeur, hauteur) { return Ok(json!({"repris": true, "etat": d.etat()})); }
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

    /// Parmi ces pièces, celles qui ont un dessin (pièce ouverte ou brouillon), avec sa taille et son nombre d'objets :
    /// `[{cle, largeur, hauteur, objets}]`. Une pièce dessinée un autre jour va ainsi dans le mod sans être rouverte.
    pub fn brouillons(&self, cles: &[String]) -> Vec<Value> {
        let decrire = |cle: &str, d: &Document| {
            let objets: usize = d.layers.iter().map(|l| l.children().map_or(0, |c| c.len())).sum();
            let a = d.artboards.first().filter(|_| objets > 0)?;
            let (l, h) = (a.rect.width().round(), a.rect.height().round());
            (l >= 1.0 && h >= 1.0 && l <= f64::from(COTE_MAX) && h <= f64::from(COTE_MAX)).then(|| json!({ "cle": cle, "largeur": l as u32, "hauteur": h as u32, "objets": objets }))
        };
        // La pièce ouverte d'abord, puis les fichiers sans garder le verrou : le dessin en cours n'attend pas leur lecture
        let ouverte = self.verrou().as_ref().map(|d| (d.cle.clone(), d.doc().and_then(|x| decrire(&d.cle, x))));
        cles.iter().take(PIECES_MAX).filter_map(|cle| match &ouverte {
            Some((c, v)) if c == cle => v.clone(),
            _ => rattraper(|| Ok(lire_brouillon(&self.dossier, cle).and_then(|x| decrire(cle, &x)))).ok().flatten(),
        }).collect()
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

