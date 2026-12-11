//! Dessin vectoriel de l'Atelier livrée (`livree.dessin*`) : le moteur de VectorCraft (`tch-atelier-dessin`).
//! Un document par pièce ; l'interface n'envoie jamais de chemin : la pièce est désignée par une clé (jeu + template),
//! dont le brouillon est rangé sous `<données>/Atelier livrée/brouillons` par `tch_atelier_dessin`.
//! Le travail (moteur, rendu jusqu'à 4096²) se fait dans `spawn_blocking` : jamais sur un fil du runtime asynchrone.
use crate::noyau::{ok_data, texte};
use serde_json::Value;
use std::sync::Arc;
use tauri::ipc::Response;
use tauri::State;
use tch_atelier_dessin::{mods, AtelierDessin, Mods};

/// L'atelier de dessin, partagé entre les commandes.
pub type Atelier = Arc<AtelierDessin>;

fn nombre(v: &Value) -> f64 { v.as_f64().unwrap_or(f64::NAN) }
fn entier(v: &Value) -> u32 { v.as_u64().and_then(|n| u32::try_from(n).ok()).unwrap_or(0) }
fn oui(v: &Value) -> bool { v.as_bool().unwrap_or(false) }
fn modificateurs(e: &Value) -> Mods { mods(oui(&e["maj"]), oui(&e["alt"]), oui(&e["ctrl"])) }

/// Travail sur l'atelier, hors des fils du runtime.
async fn travail<R: Send + 'static>(a: &State<'_, Atelier>, f: impl FnOnce(&AtelierDessin) -> Result<R, String> + Send + 'static) -> Result<R, String> {
    let a = Arc::clone(a);
    tauri::async_runtime::spawn_blocking(move || f(&a)).await.map_err(|_| "Erreur interne de Diamond.".to_string())?
}

/// `livree.dessinOuvrir(cle, largeur, hauteur)` → `{ok, data: {repris, etat}}` : le document de la pièce (son brouillon s'il existe).
#[tauri::command]
pub async fn dessin_ouvrir(a: State<'_, Atelier>, cle: Value, largeur: Value, hauteur: Value) -> Result<Value, ()> {
    let (c, l, h) = (texte(&cle), entier(&largeur), entier(&hauteur));
    Ok(ok_data(travail(&a, move |a| a.ouvrir(&c, l, h)).await))
}

/// `livree.dessinOutil(outil)` → `{ok, data: {zone, reperes, etat}}`.
#[tauri::command]
pub async fn dessin_outil(a: State<'_, Atelier>, outil: Value) -> Result<Value, ()> {
    let o = texte(&outil);
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.outil(&o))).await))
}

/// `livree.dessinPointeur({sorte, x, y, maj, alt, ctrl, zoom})` → `{ok, data: {zone, reperes, etat}}`.
#[tauri::command]
pub async fn dessin_pointeur(a: State<'_, Atelier>, evenement: Value) -> Result<Value, ()> {
    let e = evenement;
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.pointeur(&texte(&e["sorte"]), nombre(&e["x"]), nombre(&e["y"]), modificateurs(&e), nombre(&e["zoom"])))).await))
}

/// `livree.dessinTouche({touche, maj, alt, ctrl, zoom})` → `{ok, data: {zone, reperes, etat}}`.
#[tauri::command]
pub async fn dessin_touche(a: State<'_, Atelier>, evenement: Value) -> Result<Value, ()> {
    let e = evenement;
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.touche(&texte(&e["touche"]), modificateurs(&e), nombre(&e["zoom"])))).await))
}

/// `livree.dessinTexte(saisie, zoom)` → `{ok, data: {zone, reperes, etat}}` (outil Texte).
#[tauri::command]
pub async fn dessin_texte(a: State<'_, Atelier>, saisie: Value, zoom: Value) -> Result<Value, ()> {
    let (t, z) = (texte(&saisie), nombre(&zoom));
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.texte(&t, z))).await))
}

/// `livree.dessinCommande(nom)` → `{ok, data: {zone, reperes, etat, refus?}}` ; `nom` pris dans une liste fermée.
#[tauri::command]
pub async fn dessin_commande(a: State<'_, Atelier>, nom: Value) -> Result<Value, ()> {
    let n = texte(&nom);
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.commande(&n))).await))
}

/// `livree.dessinCouleur(quoi, hex)` → `{ok, data: {zone, reperes, etat}}` : fond ou contour.
#[tauri::command]
pub async fn dessin_couleur(a: State<'_, Atelier>, quoi: Value, hex: Value) -> Result<Value, ()> {
    let (q, h) = (texte(&quoi), texte(&hex));
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.couleur(&q, &h))).await))
}

/// `livree.dessinCadre(champ, valeur)` → `{ok, data: {zone, reperes, etat}}` : position ou taille de la sélection
/// (champs X, Y, L, H des options de l'outil ; `champ` : `x`, `y`, `largeur` ou `hauteur`, en pixels du template).
#[tauri::command]
pub async fn dessin_cadre(a: State<'_, Atelier>, champ: Value, valeur: Value) -> Result<Value, ()> {
    let (c, v) = (texte(&champ), nombre(&valeur));
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.cadre(&c, v))).await))
}

/// `livree.dessinRendu([x, y, l, h])` → `ArrayBuffer` : pixels RGBA (non prémultipliés) de la zone de la pièce ouverte.
/// Réponse binaire : pas de base64 pour une zone qui change à chaque mouvement du pointeur.
#[tauri::command]
pub async fn dessin_rendu(a: State<'_, Atelier>, zone: Value) -> Result<Response, String> {
    let z = [entier(&zone[0]), entier(&zone[1]), entier(&zone[2]), entier(&zone[3])];
    travail(&a, move |a| a.avec(|d| d.rendu(z))).await.map(Response::new)
}

/// `livree.dessinImage(cle, largeur, hauteur)` → `ArrayBuffer` : tout le dessin d'une pièce, à la taille du template,
/// sans changer la pièce ouverte (aperçu 3D, mod .scs). Rejet si la pièce n'a pas de dessin.
#[tauri::command]
pub async fn dessin_image(a: State<'_, Atelier>, cle: Value, largeur: Value, hauteur: Value) -> Result<Response, String> {
    let (c, l, h) = (texte(&cle), entier(&largeur), entier(&hauteur));
    travail(&a, move |a| a.image(&c, l, h)).await.map(Response::new)
}

/// `livree.dessinEnregistrer()` → `{ok, data: vrai si le brouillon a été écrit}`.
#[tauri::command]
pub async fn dessin_enregistrer(a: State<'_, Atelier>) -> Result<Value, ()> {
    Ok(ok_data(travail(&a, |a| a.enregistrer().map(Value::Bool)).await))
}

/// `livree.dessinImporterSvg(texte)` → `{ok, data: {zone, reperes, etat}}` : le texte d'un fichier SVG choisi par la
/// personne (lu par l'interface, jamais un chemin), importé en formes modifiables au centre de la pièce ouverte.
#[tauri::command]
pub async fn dessin_importer_svg(a: State<'_, Atelier>, texte: Value) -> Result<Value, ()> {
    let t = texte.as_str().unwrap_or_default().to_owned();
    Ok(ok_data(travail(&a, move |a| a.avec(|d| d.importer_svg(&t))).await))
}
