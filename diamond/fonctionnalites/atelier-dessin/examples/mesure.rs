//! Mesure de fluidité (développement seulement) : un template de 4096 × 4096 avec 60 formes, puis on déplace une
//! forme à la souris. Pour chaque mouvement : traitement par le moteur, puis rendu de la seule zone modifiée ; comparé
//! au rendu de toute la toile.
//!   cargo run -p tch-atelier-dessin --example mesure --release
use std::time::Instant;
use tch_atelier_dessin::{mods, Dessin};

fn main() {
    let dossier = std::env::temp_dir().join(format!("tch-mesure-{}", std::process::id()));
    let (mut d, _) = Dessin::ouvrir(&dossier, "mesure", 4096, 4096).expect("document");
    let m = mods(false, false, false);
    d.outil("formes").unwrap();
    for i in 0..60 {
        let (x, y) = (100.0 + (i % 10) as f64 * 390.0, 100.0 + (i / 10) as f64 * 600.0);
        for (s, p) in [("bas", (x, y)), ("glisse", (x + 150.0, y + 150.0)), ("glisse", (x + 300.0, y + 300.0)), ("haut", (x + 300.0, y + 300.0))] {
            d.pointeur(s, p.0, p.1, m, 0.25).unwrap();
        }
    }
    d.outil("selection").unwrap();
    d.commande("aucun").unwrap();
    let t = Instant::now();
    let tout = d.rendu([0, 0, 4096, 4096]).unwrap();
    let ms_tout = t.elapsed().as_secs_f64() * 1000.0;
    assert_eq!(tout.len(), 4096 * 4096 * 4);
    // Déplacer la première forme par 60 petits pas
    d.pointeur("bas", 250.0, 250.0, m, 0.25).unwrap();
    let (mut ms_moteur, mut ms_zone, mut pixels) = (Vec::new(), Vec::new(), 0u64);
    for i in 1..=60 {
        let t = Instant::now();
        let r = d.pointeur("glisse", 250.0 + i as f64 * 4.0, 250.0 + i as f64 * 2.0, m, 0.25).unwrap();
        ms_moteur.push(t.elapsed().as_secs_f64() * 1000.0);
        if let Some(z) = r["zone"].as_array() {
            let z: Vec<u32> = z.iter().map(|v| v.as_u64().unwrap() as u32).collect();
            let t = Instant::now();
            let p = d.rendu([z[0], z[1], z[2], z[3]]).unwrap();
            ms_zone.push(t.elapsed().as_secs_f64() * 1000.0);
            pixels += u64::from(z[2]) * u64::from(z[3]);
            assert_eq!(p.len() as u64, u64::from(z[2]) * u64::from(z[3]) * 4);
        }
    }
    d.pointeur("haut", 490.0, 370.0, m, 0.25).unwrap();
    let med = |v: &mut Vec<f64>| { v.sort_by(f64::total_cmp); v[v.len() / 2] };
    let (mo, zo) = (med(&mut ms_moteur), med(&mut ms_zone));
    println!("toile 4096 x 4096, 60 formes");
    println!("rendu de toute la toile : {ms_tout:.1} ms");
    println!("geste (moteur), médiane : {mo:.2} ms");
    println!("rendu de la zone modifiée, médiane : {zo:.2} ms ({} zones, {} px en moyenne)", ms_zone.len(), pixels / ms_zone.len().max(1) as u64);
    println!("total par mouvement : {:.2} ms, soit environ {:.0} images/s côté Rust", mo + zo, 1000.0 / (mo + zo));
    let _ = std::fs::remove_dir_all(dossier);
}
