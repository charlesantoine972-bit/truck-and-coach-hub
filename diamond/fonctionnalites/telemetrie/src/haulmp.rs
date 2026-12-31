//! Tournées HaulMP à plusieurs livraisons. HaulMP les gère hors des missions du jeu : le SDK n'en dit rien, et
//! les kilomètres comptaient « à vide ». HaulMP écrit la tournée dans le dossier Documents d'ETS2
//! (`hmp_truckdrop_*.txt`). Diamond LIT ce fichier, sans jamais l'écrire ni parler au client ou au serveur HaulMP.
//!
//! Depuis sa version 926, HaulMP tient aussi un carnet (`hmp_truckbook_*.txt`) qui contient la même tournée : le
//! plus récent des deux fichiers est lu. Le carnet gagne une page au fil des livraisons ; la dernière est à jour.
//! Tournée finie : ligne « over » en tête, dernière livraison restée non cochée ; le compteur de la dernière ligne
//! « step » (livraisons faites + 1) dit si tout est livré.
//!
//! Formats non documentés, relevés sur une vraie tournée le 31 décembre 2026 (versions 7 et 10). Une autre version, ou une
//! ligne inattendue, et la tournée est ignorée : l'appli compte alors comme avant. Les nombres dont le sens n'est
//! pas confirmé (argent, poids) ne sont pas repris. Kilomètres d'une ligne : ceux de l'étape depuis la livraison
//! précédente de la liste (vérifié avec les coordonnées des villes) ; valeur prévue, pas mesurée.
use serde_json::{json, Map, Value};
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant, SystemTime};

/// Versions connues de la tournée, avec le nombre de colonnes d'une livraison.
const VERSIONS: [(&str, usize); 2] = [("hmp_truckdrop 7", 12), ("hmp_truckdrop 10", 13)];
const CARNET: &str = "hmp_truckbook 2";
const TAILLE_MAX: u64 = 64 * 1024;
const JOURNAL_MAX: u64 = 64 * 1024 * 1024;
const CADENCE: Duration = Duration::from_secs(2);
/// Lectures ratées de suite avant de croire la tournée finie : le fichier peut être lu pendant son écriture.
const ABSENCES: u8 = 3;
/// Fichier oublié (tournée abandonnée un autre jour) : HaulMP le réécrit à chaque livraison.
const AGE_MAX: Duration = Duration::from_secs(3 * 24 * 3600);

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct Arret {
    pub societe: String,
    pub ville: String,
    pub marchandise: String,
    /// Kilomètres prévus de l'étape.
    pub km: u32,
    pub livre: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct Tournee {
    /// Profil du jeu (en hexadécimal), vide hors lecture d'un fichier.
    pub profil: String,
    pub id: String,
    pub societe: String,
    pub ville: String,
    pub arrets: Vec<Arret>,
}

/// Identifiant du jeu (« wilnet_trans ») en texte lisible (« Wilnet trans »). Le fichier ne donne pas les vrais noms.
pub(crate) fn lisible(id: &str) -> String {
    let t = id.replace('_', " ");
    let mut c = t.chars();
    c.next().map_or(String::new(), |p| p.to_uppercase().chain(c).collect())
}

/// Tournée décrite par le fichier ; `None` si le format n'est pas exactement celui qu'on connaît.
pub(crate) fn lire(texte: &str) -> Option<Tournee> {
    let mut lignes = texte.lines().map(str::trim).filter(|l| !l.is_empty()).collect::<Vec<_>>().into_iter();
    let mut entete = lignes.next()?;
    let carnet = entete == CARNET;
    // Carnet d'une tournée finie : son numéro, et le compteur de la dernière page.
    let mut fini: Option<(&str, Option<usize>)> = None;
    if carnet {
        // Le carnet finit par « end » : sans lui, il est en cours d'écriture.
        if !texte.lines().rfind(|l| !l.trim().is_empty())?.starts_with("end ") { return None; }
        let pages: Vec<&str> = lignes.collect();
        let derniere = pages.iter().rposition(|l| l.starts_with("hmp_truckdrop "))?;
        entete = pages[derniere];
        if pages.iter().any(|l| l.starts_with("over ")) {
            let compteur = pages[derniere..].iter().rfind(|l| l.starts_with("step ")).and_then(|l| l.split_whitespace().nth(4)?.parse().ok());
            fini = Some((pages.iter().find_map(|l| l.strip_prefix("key "))?.split_whitespace().next()?, compteur));
        }
        lignes = pages[derniere + 1..].to_vec().into_iter();
    }
    let colonnes = VERSIONS.iter().find(|(v, _)| *v == entete)?.1;
    let run: Vec<&str> = lignes.next()?.split_whitespace().collect();
    let ["run", id, societe, ville, ..] = run[..] else { return None };
    let mut arrets = lignes.filter(|l| !(carnet && (l.starts_with("step ") || l.starts_with("end ")))).map(|l| {
        let c: Vec<&str> = l.split_whitespace().collect();
        let ["drop", societe, ville, marchandise, _, _, km, _, livre @ ("0" | "1"), ..] = c[..] else { return None };
        if c.len() != colonnes { return None; }
        Some(Arret { societe: societe.into(), ville: ville.into(), marchandise: marchandise.into(), km: km.parse().ok()?, livre: livre == "1" })
    }).collect::<Option<Vec<_>>>()?;
    if arrets.is_empty() { return None; }
    // « over » d'une autre tournée : celle de la dernière page est en cours.
    if let Some((_, compteur)) = fini.filter(|(cle, _)| *cle == id) {
        if compteur != Some(arrets.len() + 1) { return None; } // finie sans tout livrer
        for a in &mut arrets { a.livre = true; }
    }
    Some(Tournee { profil: String::new(), id: id.into(), societe: societe.into(), ville: ville.into(), arrets })
}

impl Tournee {
    pub fn cle(&self) -> String { format!("haulmp|{}", self.id) }
    pub fn livrees(&self) -> usize { self.arrets.iter().filter(|a| a.livre).count() }
    pub fn finie(&self) -> bool { self.livrees() == self.arrets.len() }

    /// Ce qui change d'une livraison à l'autre. L'ordre des livraisons est libre : tant qu'il en reste plusieurs, la
    /// destination n'est pas connue (`toId` nul : ni drapeau sur la carte, ni aires choisies vers une ville au hasard).
    pub fn avancement(&self) -> [(&'static str, Value); 9] {
        let (faits, reste): (Vec<&Arret>, Vec<&Arret>) = self.arrets.iter().partition(|a| a.livre);
        let km = |l: &[&Arret]| json!(l.iter().map(|a| u64::from(a.km)).sum::<u64>());
        let villes = |l: &[&Arret]| json!(l.iter().map(|a| lisible(&a.ville)).collect::<Vec<_>>());
        let (to, societe, id) = match reste[..] {
            [a] => (json!(lisible(&a.ville)), json!(lisible(&a.societe)), json!(a.ville)),
            _ => (json!(format!("{} livraisons", reste.len())), Value::Null, Value::Null),
        };
        [("stageCount", json!(self.arrets.len())), ("stageCurrent", json!(self.livrees())),
         ("delivered", villes(&faits)), ("remaining", villes(&reste)),
         ("tourKm", km(&faits)), ("tourPlanned", json!(self.arrets.iter().map(|a| u64::from(a.km)).sum::<u64>())),
         ("to", to), ("toCompany", societe), ("toId", id)]
    }

    /// Mission suivie par l'appli, ou `None` quand tout est livré.
    pub fn mission(&self) -> Option<Map<String, Value>> {
        if self.finie() { return None; }
        let mut marchandises: Vec<String> = Vec::new();
        for a in &self.arrets { let m = lisible(&a.marchandise); if !marchandises.contains(&m) { marchandises.push(m); } }
        let mut o = Map::new();
        for (k, v) in [
            ("key", json!(self.cle())), ("missionType", json!("haulmp")),
            ("from", json!(lisible(&self.ville))), ("fromCompany", json!(lisible(&self.societe))),
            ("fromId", json!(self.ville)),
            ("cargo", json!(marchandises.join(", "))), ("mass", json!(0)), ("income", Value::Null), ("planned", json!(0)),
        ] { o.insert(k.into(), v); }
        for (k, v) in self.avancement() { o.insert(k.into(), v); }
        Some(o)
    }
}

/// Journal de la partie en cours, lu au fur et à mesure : lancée par HaulMP ? quel profil ?
#[derive(Default)]
struct Journal { lu: u64, haulmp: bool, profil: Option<String> }

impl Journal {
    fn suivre(&mut self, dossier: &Path) {
        let Ok(mut f) = std::fs::File::open(dossier.join("game.log.txt")) else { *self = Journal::default(); return };
        if f.metadata().map_or(0, |m| m.len()) < self.lu { *self = Journal::default(); } // nouvelle partie
        let mut octets = Vec::new();
        if f.seek(SeekFrom::Start(self.lu)).is_err() || f.take(JOURNAL_MAX).read_to_end(&mut octets).is_err() { return; }
        // Une ligne en cours d'écriture sera relue entière la fois suivante.
        let Some(fin) = octets.iter().rposition(|o| *o == b'\n') else { return };
        self.lu += fin as u64 + 1;
        for l in String::from_utf8_lossy(&octets[..fin]).lines() {
            if l.contains("'haulmp-telemetry'") { self.haulmp = true; }
            if let Some((_, p)) = l.split_once("New profile selected: '") { self.profil = p.trim_end().strip_suffix('\'').map(String::from); }
        }
    }

    /// Profil joué, écrit en hexadécimal comme à la fin du nom des fichiers de HaulMP.
    fn profil(&self) -> Option<String> {
        let p = self.profil.as_ref().filter(|_| self.haulmp)?;
        Some(p.bytes().map(|o| format!("{o:02X}")).collect())
    }
}

fn lire_fichier(chemin: &Path) -> Option<Tournee> {
    let m = std::fs::metadata(chemin).ok().filter(|m| m.is_file() && m.len() <= TAILLE_MAX)?;
    if SystemTime::now().duration_since(m.modified().ok()?).is_ok_and(|age| age > AGE_MAX) { return None; }
    lire(&std::fs::read_to_string(chemin).ok()?)
}

/// Lecture régulière, faite par le fil de réception hors du verrou de l'état.
pub(crate) struct Lecteur {
    dossier: PathBuf,
    prochaine: Option<Instant>,
    connecte: bool,
    journal: Journal,
    derniere: Option<Tournee>,
    /// Dernier fichier lu, pour savoir si HaulMP l'a effacé ou si le joueur est passé à une autre partie.
    vu: Option<PathBuf>,
    absences: u8,
    /// Date du dernier carnet lu : un fichier de tournée plus récent est celui d'une nouvelle tournée.
    carnet_lu: Option<SystemTime>,
}

impl Lecteur {
    pub fn nouveau(dossier: PathBuf) -> Self {
        Lecteur { dossier, prochaine: None, connecte: false, journal: Journal::default(), derniere: None, vu: None, absences: 0, carnet_lu: None }
    }

    /// Même partie HaulMP, même profil, et le fichier n'existe plus.
    pub fn efface(&self) -> bool {
        self.journal.profil().is_some_and(|p| self.vu.as_ref().is_some_and(|v| self.chemins(&p).contains(v) && !v.exists()))
    }

    /// Carnet, puis fichier de tournée d'origine.
    fn chemins(&self, profil: &str) -> [PathBuf; 2] {
        ["hmp_truckbook", "hmp_truckdrop"].map(|n| self.dossier.join(format!("{n}_{profil}.txt")))
    }

    /// Le plus récent des deux. Un carnet déjà lu puis effacé ne ramène pas à l'ancien fichier, resté en arrière.
    fn chemin(&self, profil: &str) -> PathBuf {
        let [carnet, tournee] = self.chemins(profil);
        let date = |p: &Path| std::fs::metadata(p).and_then(|m| m.modified()).ok();
        match (date(&carnet), date(&tournee)) {
            (Some(c), Some(t)) if t > c => tournee,
            (None, t) if self.vu.as_ref() != Some(&carnet) || t > self.carnet_lu => tournee,
            _ => carnet,
        }
    }

    /// `None` : rien de sûr à dire. `Some(x)` : tournée en cours, ou plus de tournée. Une tournée n'est annoncée
    /// qu'après deux lectures identiques : le fichier peut être lu pendant que HaulMP l'écrit.
    pub fn tic(&mut self, connecte: bool, t: Instant) -> Option<Option<Tournee>> {
        let arrivee = connecte && !self.connecte;
        self.connecte = connecte;
        if !connecte { return None; }
        if !arrivee && self.prochaine.is_some_and(|p| t < p) { return None; }
        self.prochaine = Some(t + CADENCE);
        if arrivee { self.journal = Journal::default(); }
        self.journal.suivre(&self.dossier);
        let lue = self.journal.profil().and_then(|p| {
            let chemin = self.chemin(&p);
            let lue = Tournee { profil: p, ..lire_fichier(&chemin)? };
            if chemin == self.chemins(&lue.profil)[0] { self.carnet_lu = std::fs::metadata(&chemin).and_then(|m| m.modified()).ok(); }
            self.vu = Some(chemin);
            Some(lue)
        });
        let avant = std::mem::replace(&mut self.derniere, lue);
        if self.derniere.is_some() {
            self.absences = 0;
            return (self.derniere == avant).then(|| self.derniere.clone());
        }
        self.absences = self.absences.saturating_add(1);
        (self.absences >= ABSENCES).then_some(None)
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    /// Forme du fichier relevée le 31 décembre 2026 ; tournée et valeurs inventées.
    pub(crate) const TOURNEE: &str = "hmp_truckdrop 7\nrun 1234 bhv lille 1 1 50000 3 1 900 40 100 1 1\n\
        drop wilnet_trans lille tyres 5 2000 2 8 1 50010 0 15000\n\
        drop batisse_hs paris pears 4 2500 220 10 0 0 0 12000\n\
        drop quarry bern pears 3 2600 570 8 0 0 0 11000\n";

    #[test]
    fn tournee_lue() {
        let t = lire(TOURNEE).unwrap();
        assert_eq!((t.arrets.len(), t.livrees(), t.finie()), (3, 1, false));
        let m = t.mission().unwrap();
        assert_eq!((&m["from"], &m["fromCompany"], &m["to"]), (&json!("Lille"), &json!("Bhv"), &json!("2 livraisons")));
        assert_eq!((&m["cargo"], &m["delivered"]), (&json!("Tyres, Pears"), &json!(["Lille"])));
        assert_eq!((&m["stageCurrent"], &m["stageCount"], &m["remaining"]), (&json!(1), &json!(3), &json!(["Paris", "Bern"])));
        assert_eq!((&m["tourKm"], &m["tourPlanned"]), (&json!(2), &json!(792)));
        assert!(m["income"].is_null(), "l'argent n'est pas confirmé : pas affiché");
        assert_eq!(lire(&TOURNEE.replace('\n', "\r\n")), Some(t));
    }

    #[test]
    fn format_inconnu_ignore() {
        for (cas, texte) in [
            ("vide", String::new()), ("en-tête seul", "hmp_truckdrop 7\n".into()),
            ("autre version", TOURNEE.replace("truckdrop 7", "truckdrop 8")),
            ("sans livraison", TOURNEE.lines().take(2).collect::<Vec<_>>().join("\n")),
            ("ligne coupée", TOURNEE[..TOURNEE.len() - 12].into()),
            ("état inconnu", TOURNEE.replace("220 10 0 0", "220 10 2 0")),
            ("kilomètres illisibles", TOURNEE.replace("220 10", "abc 10")),
            ("ligne en plus", format!("{TOURNEE}bonus 1\n")),
        ] { assert_eq!(lire(&texte), None, "{cas}"); }
    }

    /// La même tournée dans le carnet de la version 926.
    fn carnet() -> String {
        let t = TOURNEE.replace("truckdrop 7", "truckdrop 10").replace("121 1 1", "121 1 1 0 0").replace("100 1 1\n", "100 1 1 0 0\n")
            .replace("000\n", "000 0\n");
        format!("hmp_truckbook 2\nkey 1234 0 1\nline 50010 50010 1 1 400\n0\n{t}\nstep 50010 1 2 3 0\nend 500\n")
    }

    #[test]
    fn carnet_lu_comme_la_tournee() {
        assert_eq!(lire(&carnet()), lire(TOURNEE));
        assert_eq!(lire(&carnet().replace("end 500\n", "")), None, "en cours d'écriture");
        assert_eq!(lire("hmp_truckbook 2\nkey 0 0 0\nend 40\n"), None, "carnet sans tournée");
        assert_eq!(lire(&carnet().replace("truckdrop 10", "truckdrop 11")), None);
    }

    /// Relevé après deux livraisons de plus : l'ancienne page reste en tête, la nouvelle suit.
    #[test]
    fn carnet_a_plusieurs_pages_la_derniere_compte() {
        let page = |c: String| c.split_once("line ").unwrap().1.split_once("end ").unwrap().0.to_string();
        let livre = carnet().replace(" 220 10 0 ", " 220 10 1 ");
        let texte = format!("hmp_truckbook 2\nkey 1234 1 2\nline {}line {}step 50400 1 2 3 0\nend 900\n",
            page(carnet()), page(livre).replacen("\n0\n", "\n3 50100 1 50101 2 50102 3\n", 1));
        assert_eq!(lire(&texte).unwrap().livrees(), 2);
    }

    /// Relevé à la fin de la tournée : la dernière livraison n'est pas cochée.
    #[test]
    fn carnet_termine() {
        let fini = |n: u8| carnet().replace("hmp_truckbook 2\n", "hmp_truckbook 2\nover 50900\n").replace("step 50010 1 2 3 0", &format!("step 50010 1 2 3 0\nstep 50900 1 2 {n} 0"));
        assert!(lire(&fini(4)).unwrap().finie(), "trois livraisons sur trois");
        assert_eq!(lire(&fini(3)), None, "finie sans tout livrer : pas annoncée livrée");
        // Nouvelle tournée écrite à la suite d'une tournée finie.
        assert!(!lire(&fini(4).replace("key 1234 ", "key 99 ")).unwrap().finie());
    }

    #[test]
    fn le_fichier_le_plus_recent_est_lu() {
        let d = crate::historique::tests::dossier("haulmp-carnet");
        let ecrire = |nom: &str, texte: String, age: u64| {
            let p = d.join(format!("{nom}_4C6561.txt"));
            std::fs::write(&p, texte).unwrap();
            std::fs::File::options().write(true).open(p).unwrap().set_modified(SystemTime::now() - Duration::from_secs(age)).unwrap();
        };
        std::fs::write(d.join("game.log.txt"), "loading 'haulmp-telemetry'\n00:01 : New profile selected: 'Lea'\n").unwrap();
        let (mut l, t0) = (Lecteur::nouveau(d.clone()), Instant::now());
        let mut n = 0;
        let mut lire2 = |l: &mut Lecteur| { n += 2; l.tic(true, t0 + CADENCE * (n - 1)); l.tic(true, t0 + CADENCE * n).flatten().map(|t| t.livrees()) };
        ecrire("hmp_truckdrop", TOURNEE.into(), 600);
        assert_eq!(lire2(&mut l), Some(1), "ancienne version : fichier d'origine");
        ecrire("hmp_truckbook", carnet().replace(" 220 10 0 ", " 220 10 1 "), 60);
        assert_eq!(lire2(&mut l), Some(2), "carnet plus récent");
        ecrire("hmp_truckdrop", TOURNEE.into(), 5);
        assert_eq!(lire2(&mut l), Some(1), "fichier d'origine plus récent");
        ecrire("hmp_truckdrop", TOURNEE.into(), 600);
        lire2(&mut l);
        std::fs::remove_file(d.join("hmp_truckbook_4C6561.txt")).unwrap();
        assert_eq!((lire2(&mut l), l.efface()), (None, true), "carnet effacé : pas de retour à l'ancien fichier");
        ecrire("hmp_truckdrop", TOURNEE.into(), 5);
        assert_eq!(lire2(&mut l), Some(1), "nouvelle tournée, sans carnet");
        let _ = std::fs::remove_dir_all(d);
    }

    #[test]
    fn tout_livre_plus_de_mission() {
        let t = lire(&TOURNEE.replace(" 10 0 0 0 ", " 10 1 73500 0 ").replace(" 8 0 0 0 ", " 8 1 73900 0 ")).unwrap();
        assert!(t.finie());
        assert_eq!(t.mission(), None);
    }

    #[test]
    fn destination_connue_seulement_pour_la_derniere_livraison() {
        let m = lire(TOURNEE).unwrap().mission().unwrap();
        assert_eq!((&m["to"], &m["toId"]), (&json!("2 livraisons"), &Value::Null));
        let m = lire(&TOURNEE.replace(" 8 0 0 0 ", " 8 1 73900 0 ")).unwrap().mission().unwrap();
        assert_eq!((&m["to"], &m["toId"], &m["toCompany"]), (&json!("Paris"), &json!("paris"), &json!("Batisse hs")));
    }

    #[test]
    fn lecture_du_dossier() {
        let d = crate::historique::tests::dossier("haulmp");
        let t0 = Instant::now();
        let pas = |n: u32| t0 + CADENCE * n;
        let journal = |lignes: &str| std::fs::write(d.join("game.log.txt"), lignes).unwrap();
        let tournee = |profil: &str, id: &str| std::fs::write(d.join(format!("hmp_truckdrop_{profil}.txt")), TOURNEE.replace("run 1234", &format!("run {id}"))).unwrap();
        tournee("4A65616E2031", "1234"); // profil « Jean 1 »
        tournee("4C6561", "99"); // profil « Lea »
        // Partie lancée sans HaulMP : un ancien fichier de tournée ne compte pas.
        journal("00:00 : New profile selected: 'Jean 1'\n");
        let mut l = Lecteur::nouveau(d.clone());
        assert_eq!(l.tic(false, t0), None, "jeu fermé : rien n'est lu");
        assert!((0..5).all(|n| !matches!(l.tic(true, pas(n)), Some(Some(_)))));
        // Partie lancée par HaulMP : seulement la tournée du profil joué.
        journal("00:00 : loading 'haulmp-telemetry' 'x.dll'\n00:01 : New profile selected: 'Jean 1'\n");
        let mut l = Lecteur::nouveau(d.clone());
        assert_eq!(l.tic(true, pas(0)), None, "une seule lecture ne suffit pas");
        assert_eq!(l.tic(true, pas(0)), None, "pas plus d'une lecture toutes les 2 s");
        assert_eq!(l.tic(true, pas(1)).unwrap().unwrap().id, "1234");
        journal("00:00 : loading 'haulmp-telemetry' 'x.dll'\n00:01 : New profile selected: 'Jean 1'\n00:02 : New profile selected: 'Lea'\n");
        assert_eq!(l.tic(true, pas(2)), None);
        assert_eq!(l.tic(true, pas(3)).unwrap().unwrap().id, "99", "changement de profil suivi");
        std::fs::remove_file(d.join("hmp_truckdrop_4C6561.txt")).unwrap();
        assert_eq!((l.tic(true, pas(4)), l.tic(true, pas(5))), (None, None), "une lecture ratée ne finit pas la tournée");
        assert_eq!(l.tic(true, pas(6)), Some(None));
        assert!(l.efface());
        journal("00:01 : New profile selected: 'Lea'\n"); // relancé sans HaulMP
        l.tic(false, pas(7));
        assert_eq!(l.tic(true, pas(7)), Some(None));
        assert!(!l.efface(), "autre partie : rien ne dit que la livraison est faite");
        let _ = std::fs::remove_dir_all(d);
    }

    /// Essai sur une vraie tournée : TCH_HAULMP=<dossier Documents d'ETS2> cargo test -p tch-telemetrie vraie_tournee -- --ignored --nocapture
    #[test]
    #[ignore = "lit une vraie tournée HaulMP du PC"]
    fn vraie_tournee() {
        let mut l = Lecteur::nouveau(std::env::var_os("TCH_HAULMP").expect("TCH_HAULMP").into());
        let t0 = Instant::now();
        l.tic(true, t0);
        println!("{}", serde_json::to_string_pretty(&l.tic(true, t0 + CADENCE).flatten().and_then(|t| t.mission())).unwrap());
    }
}
