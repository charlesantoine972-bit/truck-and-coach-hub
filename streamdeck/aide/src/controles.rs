//! Lecture de `controls.sii` (fichier des commandes d'un profil ETS2 / ATS), en lecture seule.
//! Seules les touches de clavier simples sont retenues : `keyboard.x?0`, ou
//! `modifier(<ctrl_only|shift_only|alt_only|ctr_shf|no_modifier>, keyboard.x?0)`. Tout le reste
//! (manettes, volant, `semantical`, souris, expressions) est ignoré : la commande n'a alors pas de touche.
use serde_json::Value;
use std::collections::HashMap;
use std::path::{Path, PathBuf};

/// Touche à envoyer : code matériel (jeu 1, celui que lit le jeu), touche étendue, modificateurs.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Touche { pub code: u16, pub etendue: bool, pub ctrl: bool, pub shift: bool, pub alt: bool }

pub const CTRL: Touche = Touche { code: 0x1D, etendue: false, ctrl: false, shift: false, alt: false };
pub const SHIFT: Touche = Touche { code: 0x2A, etendue: false, ctrl: false, shift: false, alt: false };
pub const ALT: Touche = Touche { code: 0x38, etendue: false, ctrl: false, shift: false, alt: false };

/// Nom SCS d'une touche (position sur un clavier QWERTY, donc juste aussi en AZERTY) → code matériel.
pub fn code_scs(nom: &str) -> Option<(u16, bool)> {
    const LETTRES: [(&str, u16); 26] = [
        ("q", 0x10), ("w", 0x11), ("e", 0x12), ("r", 0x13), ("t", 0x14), ("y", 0x15), ("u", 0x16), ("i", 0x17), ("o", 0x18),
        ("p", 0x19), ("a", 0x1E), ("s", 0x1F), ("d", 0x20), ("f", 0x21), ("g", 0x22), ("h", 0x23), ("j", 0x24), ("k", 0x25),
        ("l", 0x26), ("z", 0x2C), ("x", 0x2D), ("c", 0x2E), ("v", 0x2F), ("b", 0x30), ("n", 0x31), ("m", 0x32),
    ];
    const AUTRES: [(&str, u16); 39] = [
        ("esc", 0x01), ("minus", 0x0C), ("equal", 0x0D), ("backspace", 0x0E), ("tab", 0x0F), ("lbracket", 0x1A), ("rbracket", 0x1B),
        ("enter", 0x1C), ("semicolon", 0x27), ("apostrophe", 0x28), ("grave", 0x29), ("backslash", 0x2B), ("comma", 0x33),
        ("period", 0x34), ("slash", 0x35), ("nummultiply", 0x37), ("space", 0x39), ("caps", 0x3A), ("numlock", 0x45),
        ("scrollock", 0x46), ("num7", 0x47), ("num8", 0x48), ("num9", 0x49), ("numminus", 0x4A), ("num4", 0x4B), ("num5", 0x4C),
        ("num6", 0x4D), ("numplus", 0x4E), ("num1", 0x4F), ("num2", 0x50), ("num3", 0x51), ("num0", 0x52), ("numperiod", 0x53),
        ("f11", 0x57), ("f12", 0x58), ("lctrl", 0x1D), ("lshift", 0x2A), ("lalt", 0x38), ("rshift", 0x36),
    ];
    const ETENDUES: [(&str, u16); 14] = [
        ("numenter", 0x1C), ("rctrl", 0x1D), ("numslash", 0x35), ("ralt", 0x38), ("home", 0x47), ("uarrow", 0x48), ("pgup", 0x49),
        ("larrow", 0x4B), ("rarrow", 0x4D), ("end", 0x4F), ("darrow", 0x50), ("pgdn", 0x51), ("ins", 0x52), ("del", 0x53),
    ];
    if let Some(&(_, c)) = LETTRES.iter().chain(AUTRES.iter()).find(|(n, _)| *n == nom) { return Some((c, false)); }
    if let Some(&(_, c)) = ETENDUES.iter().find(|(n, _)| *n == nom) { return Some((c, true)); }
    if let Some(n) = nom.strip_prefix("key").and_then(|r| r.parse::<u16>().ok()).filter(|n| *n <= 9) {
        return Some((if n == 0 { 0x0B } else { 0x01 + n }, false));
    }
    if let Some(n) = nom.strip_prefix('f').and_then(|r| r.parse::<u16>().ok()).filter(|n| (1..=10).contains(n)) {
        return Some((0x3A + n, false));
    }
    None
}

/// Touches jamais acceptées en secours : modificateurs seuls, Échap, verrouillages.
const INTERDITES_EN_SECOURS: [&str; 10] = ["lctrl", "rctrl", "lshift", "rshift", "lalt", "ralt", "esc", "caps", "numlock", "scrollock"];

/// Touche de secours choisie dans le Stream Deck : `{"touche": "<nom SCS>", "ctrl", "shift", "alt"}`.
/// `None` si absente, inconnue, interdite, ou Alt+F4 (fermerait le jeu).
pub fn touche_secours(v: &Value) -> Option<Touche> {
    let nom = v.get("touche")?.as_str()?;
    if INTERDITES_EN_SECOURS.contains(&nom) { return None; }
    let (code, etendue) = code_scs(nom)?;
    let b = |k: &str| v.get(k).and_then(Value::as_bool).unwrap_or(false);
    if nom == "f4" && b("alt") { return None; }
    Some(Touche { code, etendue, ctrl: b("ctrl"), shift: b("shift"), alt: b("alt") })
}

/// Un terme de l'expression : `keyboard.x?0` ou `modifier(<m>, keyboard.x?0)`.
fn terme(t: &str) -> Option<Touche> {
    let t = t.trim();
    let (modif, clavier) = match t.strip_prefix("modifier(").and_then(|r| r.strip_suffix(')')) {
        Some(r) => { let (m, k) = r.split_once(',')?; (m.trim(), k.trim()) }
        None => ("", t),
    };
    let nom = clavier.strip_prefix("keyboard.")?.strip_suffix("?0")?;
    let (code, etendue) = code_scs(nom)?;
    let (ctrl, shift, alt) = match modif {
        "" | "no_modifier" => (false, false, false),
        "ctrl_only" => (true, false, false),
        "shift_only" => (false, true, false),
        "alt_only" => (false, false, true),
        "ctr_shf" => (true, true, false),
        _ => return None,
    };
    Some(Touche { code, etendue, ctrl, shift, alt })
}

/// Première touche de clavier simple d'une expression `a | b | c` (ou `a || b`). Une expression avec
/// `&`, des calculs ou des fonctions autres que `modifier` n'en donne pas.
pub fn touche_expression(expr: &str) -> Option<Touche> {
    expr.split('|').filter(|t| !t.trim().is_empty()).find_map(terme)
}

/// Commandes du fichier : nom SCS → touche. Erreur si le fichier n'est pas un `controls.sii` en clair.
pub fn lire(texte: &str) -> Result<HashMap<String, Touche>, String> {
    let t = texte.trim_start_matches('\u{feff}');
    if !t.starts_with("SiiNunit") { return Err("format".into()); }
    let mut out = HashMap::new();
    for ligne in t.lines() {
        let Some(i) = ligne.find("\"mix ") else { continue };
        let reste = &ligne[i + 5..];
        let Some((nom, suite)) = reste.split_once(' ') else { continue };
        let (Some(a), Some(b)) = (suite.find('`'), suite.rfind('`')) else { continue };
        if b <= a { continue; }
        if let Some(touche) = touche_expression(&suite[a + 1..b]) { out.insert(nom.to_string(), touche); }
    }
    Ok(out)
}

/// Dossier du jeu dans les Documents.
pub fn dossier_jeu(documents: &Path, jeu: &str) -> PathBuf {
    documents.join(if jeu == "ats" { "American Truck Simulator" } else { "Euro Truck Simulator 2" })
}

/// `controls.sii` du profil le plus récemment modifié (profils locaux et Steam Cloud).
pub fn fichier_recent(documents: &Path, jeu: &str) -> Option<PathBuf> {
    let base = dossier_jeu(documents, jeu);
    let mut meilleur: Option<(std::time::SystemTime, PathBuf)> = None;
    for kind in ["profiles", "steam_profiles"] {
        let Ok(l) = std::fs::read_dir(base.join(kind)) else { continue };
        for e in l.flatten() {
            // Un dossier temporaire du Hub (« ….tch-… ») n'est pas un profil.
            if e.file_name().to_string_lossy().contains(".tch-") { continue; }
            let f = e.path().join("controls.sii");
            let Ok(m) = std::fs::metadata(&f).and_then(|m| m.modified()) else { continue };
            if meilleur.as_ref().is_none_or(|(d, _)| m > *d) { meilleur = Some((m, f)); }
        }
    }
    meilleur.map(|(_, f)| f)
}

#[cfg(test)]
mod tests {
    use super::*;

    const EXTRAIT: &str = "SiiNunit\r\n{\r\ninput_config : .config {\r\n\
 config_lines[0]: \"device keyboard `sys.keyboard`\"\r\n\
 config_lines[1]: \"mix light `keyboard.l?0 | joy.b33?0 | semantical.light?0`\"\r\n\
 config_lines[2]: \"mix lblinker `keyboard.lbracket?0 | joy.b13?0 | semantical.lblinker?0`\"\r\n\
 config_lines[3]: \"mix engineelect `semantical.engineelect?0`\"\r\n\
 config_lines[4]: \"mix teleport `modifier(ctrl_only, keyboard.f9?0)`\"\r\n\
 config_lines[5]: \"mix sndedittool `keyboard.lshift?0 & keyboard.rshift?0`\"\r\n\
 config_lines[6]: \"mix hmp_mvolup `unbound?0 | keyboard.numperiod?0`\"\r\n\
 config_lines[7]: \"mix copy `modifier(ctrl_only, keyboard.c?0) || modifier(ctrl_only, keyboard.ins?0)`\"\r\n\
 config_lines[8]: \"mix camwnd ``\"\r\n\
 config_lines[9]: \"mix prv_itm `keyboard.uarrow?0`\"\r\n\
 config_lines[10]: \"mix cam1 `keyboard.key1?0 | semantical.cam1?0`\"\r\n}\r\n}\r\n";

    #[test]
    fn touches_simples_seulement() {
        let t = lire(EXTRAIT).unwrap();
        assert_eq!(t["light"], Touche { code: 0x26, etendue: false, ctrl: false, shift: false, alt: false });
        assert_eq!(t["lblinker"].code, 0x1A, "position QWERTY : la touche ^ d'un clavier AZERTY");
        assert!(!t.contains_key("engineelect"), "volant ou commande sans touche de clavier");
        assert_eq!(t["teleport"], Touche { code: 0x43, etendue: false, ctrl: true, shift: false, alt: false });
        assert!(!t.contains_key("sndedittool"), "combinaison avec & refusée");
        assert_eq!(t["hmp_mvolup"].code, 0x53);
        assert_eq!(t["copy"].code, 0x2E);
        assert!(!t.contains_key("camwnd"));
        assert_eq!(t["prv_itm"], Touche { code: 0x48, etendue: true, ctrl: false, shift: false, alt: false });
        assert_eq!(t["cam1"].code, 0x02);
    }

    #[test]
    fn fichier_chiffre_ou_inconnu_refuse() {
        assert_eq!(lire("ScsC\u{1}\u{2}").unwrap_err(), "format");
        assert!(lire("").is_err());
        assert!(lire("\u{feff}SiiNunit\n{\n}").unwrap().is_empty());
    }

    #[test]
    fn codes_de_touches() {
        assert_eq!(code_scs("key0"), Some((0x0B, false)));
        assert_eq!(code_scs("key9"), Some((0x0A, false)));
        assert_eq!(code_scs("f1"), Some((0x3B, false)));
        assert_eq!(code_scs("f10"), Some((0x44, false)));
        assert_eq!(code_scs("f11"), Some((0x57, false)));
        assert_eq!(code_scs("rshift"), Some((0x36, false)));
        assert_eq!(code_scs("numenter"), Some((0x1C, true)));
        assert_eq!(code_scs("pause"), None);
        assert_eq!(code_scs("lcmd"), None);
        assert_eq!(code_scs("key10"), None);
        assert_eq!(touche_expression("modifier(cmd_only, keyboard.a?0)"), None);
        assert_eq!(touche_expression("modifier(ctr_shf, keyboard.f12?0)").map(|t| (t.ctrl, t.shift)), Some((true, true)));
    }

    #[test]
    fn profil_le_plus_recent() {
        let docs = std::env::temp_dir().join(format!("tch-commandes-{}", std::process::id()));
        let base = dossier_jeu(&docs, "ets2");
        for (kind, nom) in [("profiles", "A"), ("steam_profiles", "B"), ("profiles", "C.tch-tmp")] {
            std::fs::create_dir_all(base.join(kind).join(nom)).unwrap();
            std::fs::write(base.join(kind).join(nom).join("controls.sii"), "SiiNunit").unwrap();
            std::thread::sleep(std::time::Duration::from_millis(30));
        }
        assert_eq!(fichier_recent(&docs, "ets2"), Some(base.join("steam_profiles").join("B").join("controls.sii")));
        assert_eq!(fichier_recent(&docs, "ats"), None);
        let _ = std::fs::remove_dir_all(&docs);
    }
}
