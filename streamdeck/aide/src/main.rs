//! `tch-touches.exe` : lancé par le plugin Stream Deck, qui lui écrit une ligne JSON par message sur
//! l'entrée standard et lit les réponses sur la sortie standard (voir `tch_touches::traiter`).
//! S'arrête quand le plugin ferme l'entrée ; les touches maintenues sont alors relâchées.
use std::io::{BufRead, Read, Write};
use std::sync::Arc;
use std::time::Duration;

/// Une ligne de plus de 4 Kio n'est pas un message du plugin : elle est ignorée.
const LIGNE_MAX: u64 = 4096;

fn main() {
    #[cfg(windows)]
    let (systeme, documents): (Arc<dyn tch_touches::Systeme>, _) = (Arc::new(tch_touches::Windows), tch_touches::documents());
    #[cfg(not(windows))]
    let (systeme, documents): (Arc<dyn tch_touches::Systeme>, Option<std::path::PathBuf>) = (Arc::new(tch_touches::Aucun), None);
    let documents = documents
        .or_else(|| std::env::var_os("USERPROFILE").map(|u| std::path::PathBuf::from(u).join("Documents")))
        .unwrap_or_default();
    let e = Arc::new(tch_touches::Envoyeur::new(systeme, &documents));
    let entretien = e.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(250));
        entretien.entretien();
    });
    let entree = std::io::stdin();
    let mut entree = entree.lock();
    let mut sortie = std::io::stdout().lock();
    let mut ligne = Vec::new();
    loop {
        ligne.clear();
        let lu = (&mut entree).take(LIGNE_MAX + 1).read_until(b'\n', &mut ligne);
        match lu {
            Ok(0) | Err(_) => break,
            Ok(_) if ligne.last() != Some(&b'\n') && ligne.len() as u64 > LIGNE_MAX => {
                // Trop long : on jette la suite jusqu'à la fin de ligne.
                let mut reste = Vec::new();
                if entree.read_until(b'\n', &mut reste).unwrap_or(0) == 0 { break; }
                continue;
            }
            Ok(_) => {}
        }
        let r = tch_touches::traiter(&e, String::from_utf8_lossy(&ligne).trim());
        if writeln!(sortie, "{r}").and_then(|_| sortie.flush()).is_err() { break; }
    }
    e.fermer();
}
