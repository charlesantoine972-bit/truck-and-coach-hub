//! Coquille Tauri de Truck & Coach Hub Diamond : elle ne fait que brancher les fonctionnalités
//! (dossier ../fonctionnalites) sur l'interface existante (app/index.html). Aucune logique ici.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod boucles;
#[cfg(test)]
mod coherence;
mod commandes;
mod copilote;
mod hud;
mod locaux;
mod noyau;
mod obs;

use commandes::{acces, atelier, boite, carte, catalogue, dessin, general, integrations, jeu, livree, mise_a_jour, mods, parametres_locaux, vtc};
use noyau::Noyau;
use tauri::{Manager, RunEvent, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};

pub(crate) const PONT: &str = include_str!("pont.js");
/// Écran Carte propre à Diamond (une seule carte, page allégée) : fenêtre principale seulement.
const ECRAN_CARTE: &str = include_str!("../../fonctionnalites/carte/ecran/carte-diamond.js");
/// Marketplace dans le menu principal (plus dans le burger) : fenêtre principale seulement.
const ECRAN_MARKETPLACE: &str = include_str!("../../fonctionnalites/marketplace/ecran/marketplace-diamond.js");
/// Notes de version de Diamond et réglages de mise à jour propres à Diamond.
const ECRAN_MAJ: &str = include_str!("../../fonctionnalites/mises-a-jour/ecran/mises-a-jour-diamond.js");
const NOTES_DIAMOND: &str = include_str!(concat!(env!("OUT_DIR"), "/notes-diamond.json"));
/// Tableau de bord du développement (TABLEAU-DE-BORD.md converti par build.rs) : Paramètres → Avancé, mode développeur.
const ECRAN_TABLEAU: &str = include_str!("../../fonctionnalites/tableau-de-bord/ecran/tableau-diamond.js");
const TABLEAU_DIAMOND: &str = include_str!(concat!(env!("OUT_DIR"), "/tableau-diamond.json"));

/// Seules les pages de l'appli elle-même peuvent s'afficher dans une fenêtre (S18).
pub(crate) fn page_interne(url: &tauri::Url) -> bool {
    url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost")
}

/// Réglages abîmés au démarrage (G5) : le joueur est prévenu, avec les mêmes mots que la version classique.
fn prevenir_reglages(app: &tauri::AppHandle, n: &Noyau) {
    if !n.lecture.a_signaler() { return; }
    let debut = if n.lecture.etat() == "restaure" {
        "Le fichier de tes réglages était abîmé (coupure de courant, disque plein…). La copie de secours la plus récente a été reprise."
    } else {
        "Le fichier de tes réglages était abîmé (coupure de courant, disque plein…). L’appli repart avec les réglages par défaut."
    };
    let nom = n.lecture.fichier_abime().and_then(|f| f.file_name()).map(|f| f.to_string_lossy().into_owned());
    let detail = nom.map(|f| format!("\n\nLe fichier abîmé n’a pas été effacé : il est gardé à côté sous le nom {f}.")).unwrap_or_default();
    app.dialog().message(format!("{debut}{detail}")).title("Réglages récupérés").kind(MessageDialogKind::Warning).show(|_| {});
}

fn fond(reglages: &serde_json::Value) -> Option<tauri::window::Color> {
    match reglages["look"]["theme"].as_str() {
        Some("sombre") => Some(tauri::window::Color(0x20, 0x20, 0x20, 0xFF)),
        Some("clair") => Some(tauri::window::Color(0xF3, 0xF3, 0xF3, 0xFF)),
        _ => None,
    }
}

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _dir| {
            if let Some(f) = app.get_webview_window("principale") { let _ = f.unminimize(); let _ = f.set_focus(); }
        }))
        // Liens : seulement par openLink (table fixe côté Rust) ; pas d'ouverture automatique des liens de la page.
        .plugin(tauri_plugin_opener::Builder::new().open_js_links_on_click(false).build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(locaux::plugin_raccourcis())
        .register_asynchronous_uri_scheme_protocol("tchmap", carte::protocole)
        // Fenêtre principale fermée : l'appli s'arrête, même si la fenêtre du HUD est ouverte
        // (sinon un processus invisible resterait, et relancer Diamond ne ferait plus rien).
        .on_window_event(|fenetre, evenement| {
            if fenetre.label() == "principale" && matches!(evenement, tauri::WindowEvent::Destroyed) { fenetre.app_handle().exit(0); }
        })
        .setup(|app| {
            let handle = app.handle().clone();
            let n = Noyau::creer(&handle)?;
            n.installer_plugin();
            let reglages = n.reglages();
            let etat_carte = carte::EtatCarte::creer(&handle, &n);
            app.manage(locaux::Locaux::creer(&n.dossier));
            app.manage(std::sync::Arc::new(tch_atelier_dessin::AtelierDessin::new(n.dossier.join("Atelier livrée").join(tch_livree::BROUILLONS))));
            app.manage(catalogue::cache(&n));
            app.manage(catalogue::cache_images(&n));
            app.manage(n);
            app.manage(etat_carte);
            app.manage(mise_a_jour::creer(&handle));
            let version = tch_mises_a_jour::version_affichee(&app.package_info().version.to_string());
            // v : numéro affiché (« Diamond 1.1 ») ; n : numéro complet (1.1.4), pour retrouver la bonne note de version.
            let adresse = format!("index.html?v={}&n={}", version.replace(' ', "%20"), app.package_info().version.to_string().replace('+', "%2B"));
            let mut fenetre = WebviewWindowBuilder::new(app, "principale", WebviewUrl::App(adresse.into()))
                .title("Truck & Coach Hub Diamond")
                .inner_size(1280.0, 820.0)
                .min_inner_size(720.0, 560.0)
                .initialization_script(PONT)
                .initialization_script(ECRAN_CARTE)
                .initialization_script(ECRAN_MARKETPLACE)
                .initialization_script(ECRAN_MAJ.replace("__NOTES_DIAMOND__", NOTES_DIAMOND))
                .initialization_script(ECRAN_TABLEAU.replace("__TABLEAU_DIAMOND__", TABLEAU_DIAMOND))
                .on_navigation(page_interne);
            if let Some(c) = fond(&reglages) { fenetre = fenetre.background_color(c); }
            fenetre.build()?;
            prevenir_reglages(&handle, &handle.state::<Noyau>());
            boucles::demarrer(&handle);
            locaux::demarrer(&handle);
            obs::demarrer(&handle);
            // Restes d'une analyse des mods interrompue (sauvegardes déchiffrées dans le dossier temporaire du
            // système) et fichiers temporaires de plus d'une heure : effacés au démarrage, comme « Nettoyer ».
            let d = handle.state::<Noyau>().dossier.clone();
            std::thread::spawn(move || {
                tch_parametres_locaux::stockage::nettoyer(&d, &std::env::temp_dir(), std::time::Duration::from_secs(3600), std::time::SystemTime::now());
            });
            mise_a_jour::surveiller(&handle);
            // Comme la version classique : 20 s après le démarrage, la carte du jeu se prépare si besoin.
            let a = handle.clone();
            std::thread::spawn(move || { std::thread::sleep(std::time::Duration::from_secs(20)); carte::preparer_auto(&a); });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            general::parametres_lire, general::parametres_ecrire, general::parametres_jeu, general::parametres_cle_jeu,
            general::parametres_copier_jeu, general::accent_systeme, general::telemetrie_instantane,
            general::telemetrie_journal, general::telemetrie_capacites, general::hud_test,
            mise_a_jour::version_etat, mise_a_jour::version_verifier, mise_a_jour::version_telecharger, mise_a_jour::version_installer,
            jeu::plugin_etat, jeu::plugin_installer, jeu::plugin_choisir, jeu::jeu_lancer, jeu::lien_ouvrir, jeu::jeu_contenu,
            integrations::steam_actus, integrations::integration_etat, integrations::steam_cle_ecrire,
            integrations::steam_cle_effacer, integrations::steam_profil, integrations::discord_tester,
            acces::acces_info, acces::acces_session, acces::acces_rangs, acces::acces_rang_ecrire,
            acces::acces_rang_supprimer, acces::acces_cles, acces::acces_cles_creer, acces::acces_cle_revoquer,
            acces::acces_cle_utiliser, acces::acces_apercu, acces::acces_effacer, acces::acces_vtc,
            atelier::atelier_etat, atelier::atelier_profils, atelier::atelier_profils_supprimes, atelier::atelier_editeur,
            atelier::atelier_analyser, atelier::atelier_copier, atelier::atelier_supprimer_profil, atelier::atelier_purger,
            atelier::atelier_console, atelier::atelier_sauvegardes, atelier::atelier_cams, atelier::atelier_convoi,
            atelier::atelier_dupliquer, atelier::atelier_restaurer, atelier::atelier_supprimer_copie, atelier::atelier_bilan,
            atelier::atelier_regler_console, atelier::atelier_regler_convoi, atelier::atelier_modifier,
            atelier::atelier_copier_reglages, atelier::atelier_ouvrir_copies,
            carte::carte_info, carte::carte_historique, carte::carte_choisir, carte::carte_ancienne, carte::carte_cache, carte::carte_vider_cache, carte::tchmap_demarrer, carte::tchmap_visible, carte::tchmap_theme, carte::tchmap_statut, carte::tchmap_preparer, carte::tchmap_annuler, mods::mods_analyser, mods::mods_ouvrir,
            catalogue::catalogue_dlc, catalogue::catalogue_vehicules, catalogue::catalogue_accessoires, catalogue::catalogue_livrees, catalogue::catalogue_image,
            livree::livree_vehicules, livree::livree_generer, livree::livree_apercu, livree::livree_modele, livree::livree_exporter, livree::livree_creer_mod,
            dessin::dessin_ouvrir, dessin::dessin_outil, dessin::dessin_pointeur, dessin::dessin_touche, dessin::dessin_texte, dessin::dessin_commande, dessin::dessin_couleur, dessin::dessin_cadre, dessin::dessin_rendu, dessin::dessin_image, dessin::dessin_brouillons, dessin::dessin_enregistrer, dessin::dessin_importer_svg,
            dessin::dessin_objet, dessin::dessin_ranger, dessin::dessin_choisir, dessin::dessin_historique,
            parametres_locaux::locaux_preferences, parametres_locaux::locaux_preferences_ecrire, parametres_locaux::locaux_notifier,
            parametres_locaux::locaux_alerte_hud, parametres_locaux::locaux_stockage, parametres_locaux::locaux_nettoyer,
            parametres_locaux::locaux_ouvrir_dossier, parametres_locaux::locaux_exporter, parametres_locaux::locaux_importer,
            parametres_locaux::locaux_importer_confirmer, parametres_locaux::locaux_copies, parametres_locaux::locaux_copie_restaurer,
            parametres_locaux::locaux_journal, parametres_locaux::locaux_diagnostic, parametres_locaux::locaux_exporter_tableau,
            vtc::vtc_fiche_exporter, vtc::vtc_webhook_etat, vtc::vtc_webhook_enregistrer, vtc::vtc_webhook_effacer,
            vtc::vtc_webhook_activer, vtc::vtc_webhook_essai, vtc::vtc_webhook_semaine,
            boite::boite_liste, boite::boite_lire, boite::boite_supprimer, boite::boite_marquer,
            boite::boite_obs_etat, boite::boite_obs_regler, boite::boite_obs_essai,
        ])
        .build(tauri::generate_context!())
        .expect("Truck & Coach Hub Diamond n'a pas pu démarrer");
    app.run(|app, evenement| {
        if let RunEvent::Exit = evenement {
            let n = app.state::<Noyau>();
            n.telemetrie.arreter();
            n.discord.disconnect();
            app.state::<carte::EtatCarte>().arreter();
            tch_livree::fermer();
            // Brouillon de la pièce ouverte dans l'atelier de dessin : gardé pour la prochaine ouverture
            let _ = app.state::<dessin::Atelier>().enregistrer();
            mise_a_jour::installer_a_la_fermeture(app);
        }
    });
}
