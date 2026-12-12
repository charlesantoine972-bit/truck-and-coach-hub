/* Atelier livrée : templates de peinture (gabarits) tirés du jeu installé du joueur.
   Diamond lance le programme séparé tch-livree (GPL-3) par window.tel.livree (voir CONTRAT-NOYAU.md) : lecture seule du jeu,
   templates écrits dans le dossier de données de l'appli, puis copiés dans le dossier choisi par le joueur.
   Parcours : jeu → véhicule → « Préparer les templates » → configuration du véhicule (châssis, cabine ou caisse, accessoires :
   panneau « Pièces », module panneau-config3d.js, assemblage config3d.js) → pièce (cabine ou accessoire) → vue 3D (importer sa livrée pour la voir
   sur le véhicule) et toile à plat → export PNG, ou mod du jeu (.scs) avec les livrées importées.
   Moteur 3D : vue3d.js. Interface de l'espace (menus, outils, modes, panneaux, fenêtre du mod) : espace-atelier.js,
   prévenu par atelierMaj() et atelierHisto() quand l'état change.
   Espace ouvert par le menu des espaces (#sideBtnLivree) ; son branchement est en bas de ce fichier (pas dans demarrage.js). */

const livree = { jeu: null, listes: {}, resultat: null, occupe: false, apercu: 0, vue: undefined, gabarit: null, livrees: new Map(),
  catalogue: null, choix: null, modeles3d: new Map(), config: null, configHaut: '' };   // véhicule entier de la vue 3D : voir config3d.js
/** Taille maximale d'une livrée importée (le décodage d'une image géante épuiserait la mémoire). */
const LIVREE_IMPORT_MAX = 200 * 1024 * 1024;
/* Livrées importées du véhicule affiché, par template : {image (ImageBitmap), nom, largeur, hauteur (du template)}.
   Gardées pour le mod du jeu ; libérées quand on change de véhicule ou qu'on retire la livrée. */
function livreeLibererImport(fichier){
  const l = livree.livrees.get(fichier);
  if (l) { l.image.close(); livree.livrees.delete(fichier); }
}
function livreeLibererTout(){ livree.livrees.forEach(l => l.image.close()); livree.livrees.clear(); }
const livreeTemplateChoisi = () => livree.resultat && livree.resultat.templates.find(x => x.fichier === livEl('livreeTemplate').value);
const CATS_LIVREE = [['truck', 'Camions'], ['bus', 'Cars'], ['trailer_owned', 'Remorques']];
const escLiv = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const livEl = (id) => document.getElementById(id);

/* Message d'état : visible pour une erreur ou ce qui demande une action (`action`) ; une simple confirmation n'est lue que par
   les lecteurs d'écran (demande de Charles, 11 décembre : « t'as beaucoup de texte qui viennent polluer l'écran ») */
function livreeEtat(texte, erreur, action){
  const e = livEl('livreeEtat');
  e.textContent = texte;
  e.classList.toggle('erreur', !!erreur);
  e.classList.toggle('sr-only', !erreur && !action);
}
/* Boutons et listes actifs selon l'étape : rien pendant un travail ; export seulement avec un template choisi */
function livreeBoutons(){
  const pret = !!(window.tel && window.tel.livree), occ = livree.occupe, r = livree.resultat;
  document.querySelectorAll('#livreeJeu button').forEach(b => { b.disabled = !pret || occ; });
  livEl('livreeVehicule').disabled = !pret || occ || !livree.listes[livree.jeu];
  livEl('livreeGenerer').disabled = !pret || occ || !livEl('livreeVehicule').value;
  livEl('livreeTemplate').disabled = occ || !r;
  livEl('livreeExporter').disabled = occ || !r || !livEl('livreeTemplate').value;
  livEl('livreeExporterTout').disabled = occ || !r || !r.dossier;
  livEl('livreeImporter').disabled = livEl('livreeRetirer').disabled = occ;
  livEl('livreeConfigListes').querySelectorAll('select').forEach(x => { x.disabled = occ; });
  livreeModBloc();
}
/* Pièce habillée : livrée importée, ou dessin fait dans l'atelier (dessin.js) */
const livreeHabillee = (t) => livree.livrees.has(t.fichier) || (typeof dessinPieceDessinee === 'function' && dessinPieceDessinee(t.fichier));
/* Mod du jeu : prêt dès qu'une cabine (caisse, châssis de remorque) qui peut la porter a une livrée importée ou un dessin */
function livreeModCabines(){
  const r = livree.resultat;
  return r ? r.templates.filter(t => t.mod && t.sorte === 'cabine' && livreeHabillee(t)) : [];
}
/* Pièce principale d'un véhicule : « caisse » pour une remorque, « cabine » sinon */
const livreePiece = (n) => (livree.resultat && livree.resultat.categorie === 'trailer_owned' ? 'caisse' : 'cabine') + (n > 1 ? 's' : '');
function livreeModEtat(texte, erreur){
  const e = livEl('livreeModEtat');
  e.textContent = texte;
  e.classList.toggle('erreur', !!erreur);
}
/* Nom refusé : message relié au champ (lu avec lui), champ marqué invalide jusqu'à la prochaine saisie */
function livreeNomInvalide(texte){
  const c = livEl('livreeModNom');
  livreeModEtat(texte, true);
  c.setAttribute('aria-invalid', 'true');
  c.setAttribute('aria-describedby', 'livreeModAide livreeModEtat');
  c.focus();
}
function livreeModBloc(){
  const r = livree.resultat, n = livreeModCabines().length;
  const acc = r ? r.templates.filter(t => t.mod && t.sorte === 'accessoire' && livreeHabillee(t)).length : 0;
  livEl('livreeCreerMod').disabled = livree.occupe || !n;
  livEl('livreeModResume').textContent = !r ? 'Choisis un véhicule, prépare ses templates, puis importe ta livrée sur une cabine.' : n
    ? `Dans le mod : ${n} ${livreePiece(n)}${acc ? ` et ${acc} accessoire${acc > 1 ? 's' : ''}` : ''} avec ta livrée.`
    : `Importe ta livrée sur au moins une ${livreePiece(1)} pour créer le mod.`;
  if (typeof atelierMaj === 'function') atelierMaj();
}
function livreeApercuVide(texte){
  livEl('livreeFeuille').hidden = true;
  livEl('livreeImg').removeAttribute('src');
  if (typeof dessinFermer === 'function') dessinFermer();
  livEl('livreeLegende').hidden = true;
  const v = livEl('livreeVide'); v.hidden = false; v.textContent = texte;
  livree3dVide(texte);
}
/* Vue 3D cachée, avec un message à la place */
function livree3dVide(texte){
  // Le focus était dans la vue ou ses boutons : il revient au choix de la pièce au lieu de repartir en haut de la page
  if (livEl('atelier3d').contains(document.activeElement)) (livEl('livreeTemplate').disabled ? livEl('livreeTitre') : livEl('livreeTemplate')).focus();
  ['livreeScene', 'livree3dAide', 'livree3dCommandes'].forEach(id => { livEl(id).hidden = true; });
  livEl('livree3dEtat').textContent = '';
  livreeModEtat('');
  if (livree.vue) livree.vue.vider();
  livree.gabarit = null;
  const v = livEl('livree3dVide'); v.hidden = false; v.textContent = texte;
}
/* La vue 3D est créée à la première utilisation ; null si la carte graphique ne permet pas WebGL2 */
function livreeVue(){
  if (livree.vue === undefined) livree.vue = livreeCreerVue(livEl('livreeCanvas'));
  return livree.vue;
}
/* base64 → ArrayBuffer */
function livreeOctets(b64){
  const t = atob(b64), o = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
  return o.buffer;
}
function livreeOublierResultat(){
  livree.resultat = null;
  livreeLibererTout();
  livree.catalogue = null; livree.choix = null; livree.modeles3d = new Map();
  livreeConfigAfficher();
  livree.apercu++;
  livEl('livreeTemplate').innerHTML = '';
  livreeIconePiece();
  livreeApercuVide('Choisis un véhicule, prépare ses templates, puis choisis une cabine ou un accessoire (panneau Pièces, à droite).');
}

async function renderLivree(){
  if (typeof atelierEntrer === 'function') atelierEntrer();
  if (!livree.jeu) livree.jeu = typeof activeGame !== 'undefined' && activeGame === 'ats' ? 'ats' : 'ets2';
  const voulu = livree.voulu, vouluNom = livree.vouluNom; livree.voulu = livree.vouluNom = null;   // modèle demandé par le Catalogue du jeu, lu une seule fois
  document.querySelectorAll('#livreeJeu button').forEach(b => { const on = b.dataset.jeu === livree.jeu; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (!window.tel || !window.tel.livree) {
    livreeBoutons();
    if (!livree.resultat) livreeApercuVide('Les templates sont tirés de ton jeu installé.');
    livreeEtat(voulu ? `${vouluNom || voulu} choisi dans le Catalogue du jeu : il sera proposé ici dans l’application installée.` : 'Disponible dans l’application installée.', false, true);
    return;
  }
  if (!livree.resultat) livreeOublierResultat();
  await livreeListe(voulu);
}

/* Liste des véhicules du jeu choisi (lue une fois par jeu, moins d'une seconde) */
async function livreeListe(voulu){
  const g = livree.jeu, sel = livEl('livreeVehicule');
  if (!livree.listes[g]) {
    if (livree.occupe) return;
    livree.occupe = true; livreeBoutons();
    sel.innerHTML = '';
    livreeEtat('Lecture des véhicules de ton jeu…');
    const r = await window.tel.livree.vehicules(g).catch(e => ({ ok: false, error: e.message }));
    livree.occupe = false;
    if (!r.ok) { livreeBoutons(); livreeEtat(`${r.error} Vérifie le dossier du jeu dans Paramètres → Jeu, puis rouvre cette page.`, true); return; }
    livree.listes[g] = r.data;
  }
  if (livree.jeu !== g) return;
  // modèle demandé par le Catalogue du jeu (« Ouvrir dans l’Atelier livrée »)
  const liste = livree.listes[g], garde = voulu || sel.value;
  const compte = {}; liste.forEach(v => { compte[v.nom] = (compte[v.nom] || 0) + 1; });
  sel.innerHTML = '<option value="">Choisis un véhicule</option>' + CATS_LIVREE.map(([cat, titre]) => {
    const vs = liste.filter(v => v.categorie === cat).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    // Deux véhicules du même nom (ex. deux Iveco Stralis) : l'identifiant du jeu les distingue
    return vs.length ? `<optgroup label="${titre}">${vs.map(v => `<option value="${escLiv(v.id)}">${escLiv(compte[v.nom] > 1 ? `${v.nom} (${v.id})` : v.nom)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  if (liste.some(v => v.id === garde)) sel.value = garde;
  livreeBoutons();
  livreeLogo();
  if (voulu && sel.value === voulu) { sel.onchange(); if (!livree.resultat) livreeEtat(`${sel.selectedOptions[0].textContent} choisi depuis le Catalogue du jeu. Choisis « Préparer les templates ».`); return; }
  if (voulu) { livreeEtat('Ce modèle du catalogue n’est pas dans la liste de l’Atelier : choisis un véhicule.', false, true); return; }
  if (!livree.resultat && !livree.occupe) livreeEtat(`${liste.length} véhicule${liste.length > 1 ? 's' : ''} trouvé${liste.length > 1 ? 's' : ''} dans ${g === 'ats' ? 'American Truck Simulator' : 'Euro Truck Simulator 2'}.`);
}

/* Dessine les templates du véhicule choisi (Volvo FH6 complet : environ 1 min 20 sur ETS2 1.62) */
async function livreeGenerer(){
  const id = livEl('livreeVehicule').value;
  if (!id || livree.occupe) return;
  const nom = livEl('livreeVehicule').selectedOptions[0].textContent, jeu = livree.jeu;   // jeu de départ : le Catalogue peut en ouvrir un autre pendant la préparation
  livree.occupe = true;
  livreeOublierResultat();
  livreeBoutons();
  livreeProgression({ fait: 0, prevus: 0 });
  livEl('livreeProgres').hidden = false;
  livreeEtat(`Préparation des templates de ${nom}… Un camion complet prend 1 à 2 minutes. Tu peux quitter la page : la préparation continue.`, false, true);
  const r = await window.tel.livree.generer(jeu, id).catch(e => ({ ok: false, error: e.message }));
  livree.occupe = false;
  livEl('livreeProgres').hidden = true;
  if (!r.ok) { livreeBoutons(); livreeEtat(`${r.error} Vérifie le dossier du jeu dans Paramètres → Jeu, ou choisis un autre véhicule.`, true); livEl('livreeGenerer').focus(); return; }
  livree.resultat = r.data;
  livree.jeuResultat = jeu;   // jeu des templates préparés (images du jeu du panneau Pièces, brouillons du dessin)
  const ts = r.data.templates;
  await livreeChargerCatalogue();
  const { retrouvees, ecartees } = typeof dessinRetrouver === 'function' ? await dessinRetrouver(ts) : {};
  if (livree.resultat !== r.data) return;   // un autre véhicule a été préparé entre-temps
  livreeListeTemplates();
  livreeBoutons();
  livEl('livreeTemplate').focus();
  const fin = `${ts.length} template${ts.length > 1 ? 's' : ''} prêt${ts.length > 1 ? 's' : ''} pour ${r.data.nom}.` + (r.data.erreurs.length ? ` ${r.data.erreurs.length} pièce(s) illisible(s) ont été passées.` : '') + (retrouvees ? ` ${retrouvees} pièce${retrouvees > 1 ? 's' : ''} déjà dessinée${retrouvees > 1 ? 's' : ''} : ${retrouvees > 1 ? 'elles iront' : 'elle ira'} dans le mod.` : '') + (ecartees ? ` ${ecartees} dessin${ecartees > 1 ? 's' : ''} d’une autre taille que ${ecartees > 1 ? 'leur' : 'son'} template (jeu mis à jour ?) : pas dans le mod.` : '') + ' Véhicule, accessoires et export : panneau Pièces, à droite (export aussi dans le menu Fichier).';
  livreeEtat(fin, false, r.data.erreurs.length > 0 || ecartees > 0);
  if (typeof atelierHisto === 'function') atelierHisto(`Templates préparés : ${r.data.nom}`);
  livreeVoir();
}
function livreeProgression(m){
  const p = livEl('livreeProgres'), total = Math.max(m.prevus || 0, m.fait || 0, 1);
  p.setAttribute('aria-valuemax', String(total)); p.setAttribute('aria-valuenow', String(m.fait || 0));
  p.setAttribute('aria-valuetext', m.prevus ? `${m.fait || 0} template${m.fait > 1 ? 's' : ''} sur ${m.prevus} au plus` : 'Lecture du jeu');
  p.firstElementChild.style.width = Math.round(100 * (m.fait || 0) / total) + '%';
}

/* Configuration du véhicule de la vue 3D (demande de Charles, 10 décembre : « tu sélectionnes ton véhicule et selon le véhicule
   que tu choisis, tu as plus ou moins d'options ») : catalogue écrit par tch-livree à côté des templates, assemblé par config3d.js */
async function livreeChargerCatalogue(){
  const r = livree.resultat;
  livree.catalogue = null; livree.choix = null; livree.modeles3d = new Map();
  if (!r || !r.dossier) return livreeConfigAfficher();
  const c = await window.tel.livree.modele(`${r.dossier}/3d/vehicule.tch3d`).catch(() => null);
  if (livree.resultat !== r) return;   // un autre véhicule a été préparé entre-temps
  try { if (c && c.ok) { livree.catalogue = livreeLireCatalogue(livreeOctets(c.data)); livree.choix = livreeConfigDepart(livree.catalogue); } }
  catch { livree.catalogue = null; }   // catalogue absent ou illisible : chaque template montre sa pièce seule, comme avant
  livreeConfigAfficher();
}
/* Modèle n° i du catalogue `cat`, lu une seule fois (un échec n'est pas gardé : il sera relu la prochaine fois) */
function livreeModele3d(cat, i){
  if (cat !== livree.catalogue) return Promise.reject(new Error('catalogue remplacé'));
  if (!livree.modeles3d.has(i)) {
    livree.modeles3d.set(i, window.tel.livree.modele(cat.modeles[i].f).then(m => {
      if (!m.ok) throw new Error(m.error);
      return livreeLireTch3d(livreeOctets(m.data));
    }).catch(e => { if (cat === livree.catalogue) livree.modeles3d.delete(i); throw e; }));
  }
  return livree.modeles3d.get(i);
}
/* Texture du jeu n° i du catalogue `cat`, lue une seule fois (un échec n'est pas gardé) */
function livreeTexture3d(cat, i){
  if (cat !== livree.catalogue) return Promise.reject(new Error('catalogue remplacé'));
  const cle = `t${i}`;
  if (!livree.modeles3d.has(cle)) {
    livree.modeles3d.set(cle, window.tel.livree.modele(cat.textures[i]).then(m => {
      if (!m.ok) throw new Error(m.error);
      return livreeLireTexture(livreeOctets(m.data));
    }).catch(e => { if (cat === livree.catalogue) livree.modeles3d.delete(cle); throw e; }));
  }
  return livree.modeles3d.get(cle);
}
/* Pièce qui porte le template choisi (châssis, cabine ou caisse, accessoire monté), ou null */
function livreePorteur(t){
  const c = livree.catalogue;
  if (!c || !t) return null;
  const ch = livTrouver(c.chassis, livree.choix.chassis), h = livTrouver(c.hauts, livree.choix.haut);
  if (h && h.template === t.fichier) return { sorte: 'haut', id: h.id };
  if (ch && ch.template === t.fichier) return { sorte: 'chassis', id: ch.id };
  const a = livreeEquipement(c, livree.choix).acc.find(x => x.template === t.fichier);
  return a ? { sorte: 'acc', id: a.id } : null;
}
/* Configuration du véhicule dans le panneau « Pièces » de l'interface figée (décision de Charles, 10 décembre :
   « Panneau à droite ») : module panneau-config3d.js, monté une fois, mis à jour à chaque véhicule */
function livreeConfigAfficher(){
  const c = livree.catalogue, zone = livEl('livreeConfig');
  zone.hidden = !c;
  if (!c) { if (livree.config) livree.config.mettreAJour(null, null); livreeBoutons(); return; }
  const nomHaut = c.sorteHaut === 'body' ? 'Caisse' : livree.resultat && livree.resultat.categorie === 'bus' ? 'Carrosserie' : 'Cabine';
  // Le nom de la pièce principale change avec le véhicule : le module est remonté pour le prendre
  if (livree.config && livree.configHaut !== nomHaut) { livree.config.detruire(); livree.config = null; }
  if (!livree.config) {
    livree.configHaut = nomHaut;
    livree.config = livreeMonterConfig(livEl('livreeConfigListes'), { catalogue: c, choix: livree.choix, nomHaut, niveauTitre: 4,
      // Pendant une préparation de templates, une annonce en retard du panneau n'écrase pas son message
      // Annonce du panneau (accessoire posé…) : pour les lecteurs d'écran seulement (demande de Charles, « les masquer »)
      annoncer: (t) => { if (!livree.occupe) announce(t); }, changer: livreeConfigChanger, icone: livreeIcone });
  } else livree.config.mettreAJour(c, livree.choix);
  livreeBoutons();
}
/* Images du jeu dans l'Atelier (emplacements A et B, « Oui, A B C », Charles, 11 décembre ; aides imgJeu* de
   fonctionnalites/catalogue/catalogue.js) : icônes des emplacements (atelier du jeu, `truck_config`) et des accessoires
   dans « Véhicule et accessoires » et à côté de la Pièce, logo de la marque à côté du Véhicule. Décoratives, posées quand
   elles arrivent ; sans image du jeu, l'affichage reste celui d'avant. */
/* Chemin de l'image du jeu (texte, ou promesse pour un accessoire) pour { piece }, { partie } ou { acc } ; null sinon */
function livreeCheminIcone(quoi){
  const r = livree.resultat;
  if (!r) return null;
  const remorque = r.categorie === 'trailer_owned', car = r.categorie === 'bus';
  if (quoi.acc) return livreeIconesJeu(livree.jeuResultat || livree.jeu).then(m => (m && imgJeuAccessoire(m.get(quoi.acc))) || null);
  const nom = quoi.piece === 'chassis' ? (remorque ? 'trailer_chassis' : 'chassis')
    : quoi.piece === 'haut' ? (remorque ? 'trailer_body' : car ? 'cabin_bus' : 'cabin')
    : quoi.partie === 'Intérieur' ? 'i_accessories'
    : quoi.partie ? (remorque ? 'trailer_e_accessories' : car ? 'e_accessories_bus' : 'e_accessories') : null;
  return nom ? `material/ui/truck_config/${nom}` : null;
}
/* Élément pour le panneau « Véhicule et accessoires » (option `icone` de panneau-config3d.js) */
function livreeIcone(quoi){
  const chemin = typeof imgJeu === 'function' ? livreeCheminIcone(quoi) : null;
  return chemin ? imgJeu(livree.jeuResultat || livree.jeu, chemin, quoi.acc ? 'img-jeu-acc' : 'img-jeu-ic') : null;
}
/* Icônes des accessoires du véhicule préparé, lues par catalogue.accessoires (gardées tant que le jeu ne change pas) :
   Map « emplacement.bloc » (identifiant des accessoires de la vue 3D) → icône du jeu */
function livreeIconesJeu(jeu){
  const r = livree.resultat;
  if (!r || !window.tel || !window.tel.catalogue || !window.tel.catalogue.accessoires) return Promise.resolve(null);
  const cle = `${jeu}|${r.categorie}|${r.id}`;
  if (livree.iconesCle !== cle) {
    livree.iconesCle = cle;
    livree.icones = window.tel.catalogue.accessoires(jeu, `${r.categorie === 'trailer_owned' ? 'trailer_owned' : 'truck'}/${r.id}`)
      .then(x => (x && x.ok ? new Map(x.data.accessoires.filter(a => a.icone).map(a => [`${a.emplacement}.${a.id.split('.')[0]}`, a.icone])) : null), () => null);
  }
  return livree.icones;
}
/* Image d'une liste du bandeau (après son nom) : rien ne change si la clé est la même ; l'ancienne image reste jusqu'à
   ce que la nouvelle soit prête (pas de clignotement), et ne part tout de suite que s'il n'y en a plus */
function livreeImageChamp(idListe, jeu, cle, chemin, classe){
  const l = document.querySelector(`label[for="${idListe}"]`);
  if (!l || l.dataset.imgCle === cle) return;
  l.dataset.imgCle = cle;
  const poser = (e) => { l.querySelectorAll('.img-jeu').forEach(x => x.remove()); if (e) l.firstElementChild.after(e); };
  if (!chemin || typeof imgJeuPret !== 'function') { poser(null); return; }
  imgJeuPret(jeu, chemin, classe).then(e => { if (l.dataset.imgCle === cle) poser(e); });
}
/* Pièce choisie : icône de l'emplacement (châssis, cabine ou caisse) ou de l'accessoire */
function livreeIconePiece(){
  const t = livreeTemplateChoisi(), p = t && livreePorteur(t);
  const quoi = !t ? null : p ? (p.sorte === 'acc' ? { acc: p.id } : { piece: p.sorte }) : t.sorte === 'cabine' ? { piece: 'haut' } : null;
  const jeu = livree.jeuResultat || livree.jeu, r = livree.resultat;
  livreeImageChamp('livreeTemplate', jeu, quoi && r ? `${jeu}|${r.categorie}|${r.id}|${JSON.stringify(quoi)}` : '',
    quoi ? livreeCheminIcone(quoi) : null, quoi && quoi.acc ? 'img-jeu-acc' : 'img-jeu-ic');
}
/* Véhicule choisi : logo de sa marque (logos du jeu : camions, cars, remorques) */
function livreeLogo(){
  const v = (livree.listes[livree.jeu] || []).find(x => x.id === livEl('livreeVehicule').value);
  const chemin = v && typeof imgJeuLogo === 'function' ? imgJeuLogo(v.categorie, v.id) : null;
  livreeImageChamp('livreeVehicule', livree.jeu, chemin ? `${livree.jeu}|${chemin}` : '', chemin, 'img-jeu-logo');
}

/* Liste des templates : avec un catalogue, les pièces du véhicule configuré (châssis, cabine ou caisse, accessoires montés),
   puis les autres accessoires à texture propre, montrés seuls comme avant */
function livreeListeTemplates(){
  const r = livree.resultat, sel = livEl('livreeTemplate'), garde = sel.value;
  if (!r) return;
  let ts = r.templates, autres = [];
  if (livree.catalogue) {
    const c = livree.catalogue, ch = livTrouver(c.chassis, livree.choix.chassis), h = livTrouver(c.hauts, livree.choix.haut);
    const permis = new Set([ch && ch.template, h && h.template, ...livreeEquipement(c, livree.choix).acc.map(a => a.template)].filter(Boolean));
    autres = ts.filter(t => t.sorte === 'accessoire' && !permis.has(t.fichier));
    ts = ts.filter(t => permis.has(t.fichier));
  }
  const options = l => l.map(t => `<option value="${escLiv(t.fichier)}">${escLiv(t.nom)}</option>`).join('');
  const groupe = (l, titre) => (l.length ? `<optgroup label="${titre}">${options(l)}</optgroup>` : '');
  sel.innerHTML = groupe(ts.filter(t => t.sorte === 'cabine'), livree.catalogue ? 'Pièces du véhicule' : 'Cabines, caisses et châssis')
    + groupe(ts.filter(t => t.sorte === 'accessoire'), livree.catalogue ? 'Accessoires montés' : 'Accessoires à texture propre')
    + groupe(autres, 'Autres accessoires (vus seuls)');
  ts = [...ts, ...autres];
  // Garder le template choisi s'il est encore là, sinon celui de la cabine (ou de la caisse)
  const h = livree.catalogue && livTrouver(livree.catalogue.hauts, livree.choix.haut);
  if (ts.some(t => t.fichier === garde)) sel.value = garde;
  else if (h && h.template && ts.some(t => t.fichier === h.template)) sel.value = h.template;
}
/* Choix changé dans le panneau (châssis, cabine, accessoire) : la liste des pièces et la 3D suivent ; le module l'annonce */
function livreeConfigChanger(choix){
  if (!livree.catalogue) return;
  livree.choix = choix;
  const avant = livEl('livreeTemplate').value;
  livreeListeTemplates();
  livreeIconePiece();
  // Même pièce affichée : seule la 3D est refaite (la toile, son zoom et son dessin restent)
  const t = livreeTemplateChoisi();
  if (t && t.fichier === avant && livreePorteur(t) && !livEl('livreeFeuille').hidden) { livree3dMontrer(t, livEl('livreeImg').src, null, ++livree.apercu); return; }
  livreeVoir();
}

/* Template choisi : vue 3D (avec le template comme texture) et aperçu à plat */
async function livreeVoir(){
  const r = livree.resultat, f = livEl('livreeTemplate').value;
  livreeBoutons();
  livreeIconePiece();
  if (!r || !f) return;
  const t = r.templates.find(x => x.fichier === f), n = ++livree.apercu;
  livreeApercuVide('Chargement de l’aperçu…');
  const [a, m] = await Promise.all([
    window.tel.livree.apercu(f).catch(e => ({ ok: false, error: e.message })),
    t && t.modele3d && !(livree.catalogue && livreePorteur(t)) ? window.tel.livree.modele(t.modele3d).catch(e => ({ ok: false, error: e.message })) : null,
  ]);
  if (n !== livree.apercu) return;   // un autre template a été choisi entre-temps
  if (!a.ok) { livreeApercuVide(a.error); return; }
  const img = livEl('livreeImg');
  img.alt = `Template à plat : ${t ? t.nom : f}`;
  img.src = a.data;
  livEl('livreeVide').hidden = true;
  livEl('livreeFeuille').hidden = false;
  livEl('livreeLegende').hidden = false;
  livEl('livreeLegende').textContent = t && t.sorte === 'accessoire'
    ? 'En noir : les pièces peintes de cet accessoire. Fond transparent : ouvre le PNG comme calque dans ton logiciel de dessin et peins dessous.'
    : 'En noir : les pièces peintes. En bleu : les accessoires qui partagent cette peinture (pare-chocs, déflecteurs, grilles…). Fond transparent : ouvre le PNG comme calque dans ton logiciel de dessin et peins dessous.';
  if (typeof atelierHisto === 'function' && t) atelierHisto(`Pièce affichée : ${t.nom}`);
  await livree3dMontrer(t, a.data, m, n);
}
async function livree3dMontrer(t, dataUrl, m, n){
  const porteur = livree.catalogue && livreePorteur(t);
  if (!porteur && !m) { livree3dVide('Pas de vue 3D pour ce template : son modèle est vide ou trop lourd. Tu peux toujours le peindre à plat.'); return; }
  if (!porteur && !m.ok) { livree3dVide(`${m.error} La toile à plat montre le template.`); return; }
  const vue = livreeVue();
  if (!vue) { livree3dVide('Vue 3D indisponible : ta carte graphique ou son pilote ne permet pas WebGL 2. La toile à plat montre le template.'); return; }
  let modele;
  try {
    // Véhicule entier de la configuration choisie (catalogue), sinon la pièce seule
    if (porteur) {
      const cat = livree.catalogue;
      // Véhicule entier ; s'il ne peut pas être assemblé, la pièce seule du template
      try { modele = await livreeAssembler(cat, livree.choix, i => livreeModele3d(cat, i), porteur, i => livreeTexture3d(cat, i)); }
      catch (e) {
        if (n !== livree.apercu || !t.modele3d) throw e;
        const seul = await window.tel.livree.modele(t.modele3d);
        if (!seul.ok) throw e;
        modele = livreeLireTch3d(livreeOctets(seul.data));
      }
    } else modele = livreeLireTch3d(livreeOctets(m.data));
  } catch { if (n === livree.apercu) livree3dVide('Modèle 3D illisible. Prépare à nouveau les templates du véhicule ; la toile à plat montre le template.'); return; }
  const image = new Image();
  image.src = dataUrl;
  try { await image.decode(); } catch { /* texture absente : pièces peintes en gris */ }
  if (n !== livree.apercu) return;
  livree.gabarit = image.naturalWidth ? image : null;
  const importee = livree.livrees.get(t.fichier);
  livEl('livree3dVide').hidden = true;
  livEl('livreeScene').hidden = false;
  livEl('livree3dAide').hidden = false;
  livEl('livree3dCommandes').hidden = false;
  livEl('livreeRetirer').hidden = !importee;
  livEl('livreeCanvas').setAttribute('aria-label', importee ? `${t.nom} en 3D, avec ta livrée « ${importee.nom} »` : `${t.nom} en 3D, avec le template`);
  vue.charger(modele);
  vue.texture(importee ? importee.image : livree.gabarit);
  livEl('livreeAccCase').hidden = !vue.aDesAccessoires();
  vue.accessoires(livEl('livreeAccessoires').checked);
  // L'assemblage du véhicule finit après l'ouverture de la toile : le dessin de la pièce est reposé sur la 3D
  if (typeof dessinPlus3d === 'function') dessinPlus3d();
}

/* Message de la vue 3D, sous ses boutons (près de l'action) */
function livree3dEtat(texte, erreur){
  const e = livEl('livree3dEtat');
  // Même message deux fois (« Vue recentrée. ») : vidé puis remis, pour qu'il soit annoncé de nouveau
  if (e.textContent === texte) { e.textContent = ''; setTimeout(() => { if (!e.textContent) e.textContent = texte; }, 60); } else e.textContent = texte;
  e.classList.toggle('erreur', !!erreur);
  // Demande de Charles (10 décembre, « Il faudra juste les masquer ») : messages de la vue 3D lus seulement par les
  // lecteurs d'écran ; une erreur reste affichée (seul retour quand une livrée est refusée)
  e.classList.toggle('sr-only', !erreur);
}
/* Importer sa livrée (PNG, JPEG ou WebP) : elle remplace le template sur le modèle 3D, rien n'est écrit */
async function livreeImporter(fichier){
  const vue = livreeVue(), t = livreeTemplateChoisi(), g = livree.gabarit;
  if (!fichier || !vue || !t || livree.occupe) return;
  if (!g) { livree3dEtat('Le template n’a pas pu être chargé : choisis-le à nouveau, puis importe ta livrée.', true); return; }
  if (!/^image\/(png|jpeg|webp)$/.test(fichier.type)) { livree3dEtat('Format non lu : exporte ta livrée en PNG depuis ton logiciel de dessin (le DDS du jeu n’est pas lu ici).', true); return; }
  if (fichier.size > LIVREE_IMPORT_MAX) { livree3dEtat('Image trop lourde (plus de 200 Mo) : enregistre ta livrée en PNG à la taille du template.', true); return; }
  const n = livree.apercu;
  let image;
  // Alpha non prémultiplié : la vue mélange elle-même la livrée avec le blanc (zones transparentes)
  try {
    image = await createImageBitmap(fichier, { premultiplyAlpha: 'none' });
    const max = vue.tailleMax();
    if (image.width > max || image.height > max) {
      const k = max / Math.max(image.width, image.height), l = Math.floor(image.width * k) || 1, h = Math.floor(image.height * k) || 1;
      image.close();
      image = await createImageBitmap(fichier, { resizeWidth: l, resizeHeight: h, resizeQuality: 'high', premultiplyAlpha: 'none' });
    }
  } catch { livree3dEtat('Image illisible : exporte ta livrée en PNG depuis ton logiciel de dessin.', true); return; }
  if (n !== livree.apercu) { image.close(); return; }
  vue.texture(image);
  livreeLibererImport(t.fichier);
  livree.livrees.set(t.fichier, { image, nom: fichier.name, largeur: g.naturalWidth, hauteur: g.naturalHeight });
  livEl('livreeRetirer').hidden = false;
  livreeModBloc();
  if (typeof dessinPlus3d === 'function') dessinPlus3d();   // le dessin de la pièce reste par-dessus la livrée
  if (typeof atelierHisto === 'function') atelierHisto(`Livrée importée : ${fichier.name}`);
  livEl('livreeCanvas').setAttribute('aria-label', `${t.nom} en 3D, avec ta livrée « ${fichier.name} »`);
  const ecart = Math.abs(image.width / image.height - g.naturalWidth / g.naturalHeight) > 0.02;
  livree3dEtat(`Ta livrée « ${fichier.name} » est posée sur le modèle (rien n’est écrit sur le disque).`
    + (t.mod ? ' Elle ira dans le mod si tu le crées.' : ` Cette pièce ne peut pas porter de livrée seule dans le mod : importe aussi ta livrée sur une ${livreePiece(1)}.`)
    + (ecart ? ` Attention : elle fait ${image.width} × ${image.height} px, le template a les proportions ${g.naturalWidth} × ${g.naturalHeight} : elle est étirée, et le serait aussi en jeu.` : ''));
}
function livreeRetirer(){
  if (!livree.vue || livree.occupe) return;
  livree.vue.texture(livree.gabarit);
  const t = livreeTemplateChoisi();
  if (t) livreeLibererImport(t.fichier);
  livEl('livreeRetirer').hidden = true;
  livreeModBloc();
  if (typeof dessinPlus3d === 'function') dessinPlus3d();
  if (typeof atelierHisto === 'function') atelierHisto('Livrée retirée');
  if (t) livEl('livreeCanvas').setAttribute('aria-label', `${t.nom} en 3D, avec le template`);
  livEl('livreeImporter').focus();
  livree3dEtat('Ta livrée est retirée : le template est de nouveau posé sur le modèle.');
}

/* Export : un template, ou tout le véhicule (son dossier), dans un dossier choisi par le joueur ; rien n'est écrasé */
async function livreeExporter(tout){
  const r = livree.resultat;
  if (!r || livree.occupe) return;
  const chemin = tout ? r.dossier : livEl('livreeTemplate').value;
  if (!chemin) return;
  livree.occupe = true; livreeBoutons();
  const e = await window.tel.livree.exporter(chemin).catch(x => ({ ok: false, error: x.message }));
  livree.occupe = false; livreeBoutons();
  // Le bouton désactivé pendant l'export avait perdu le focus ; lancé depuis un menu, le focus reste sur le menu
  const actif = document.activeElement;
  if (!actif || actif === document.body || actif.disabled) livEl(tout ? 'livreeExporterTout' : 'livreeExporter').focus();
  if (!e.ok) { livreeEtat(e.error, true); return; }
  if (e.data.annule) { livreeEtat('Export annulé : aucun fichier copié.'); return; }
  const n = e.data.fichiers, txt = `${n} template${n > 1 ? 's' : ''} copié${n > 1 ? 's' : ''} dans ${e.data.chemin}.`;
  livreeEtat(txt);
  if (typeof atelierHisto === 'function') atelierHisto(tout ? 'Véhicule exporté (PNG)' : 'Template exporté (PNG)');
}

/* Fond de l'icône du mod (contenu du fichier produit, pas de l'interface : couleur fixe) */
const LIVREE_FOND_ICONE = '#202326';
/* Image → PNG en base64 (sans l'en-tête data:), dessinée à la taille demandée */
async function livreePng(image, largeur, hauteur, contenir){
  const c = new OffscreenCanvas(largeur, hauteur), x = c.getContext('2d');
  if (contenir) {   // icône : l'image entière, centrée sur un fond sombre
    x.fillStyle = LIVREE_FOND_ICONE; x.fillRect(0, 0, largeur, hauteur);
    const k = Math.min(largeur / image.width, hauteur / image.height), l = image.width * k, h = image.height * k;
    x.drawImage(image, (largeur - l) / 2, (hauteur - h) / 2, l, h);
  } else x.drawImage(image, 0, 0, largeur, hauteur);
  const blob = await c.convertToBlob({ type: 'image/png' });
  const url = await new Promise((ok, ko) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = ko; f.readAsDataURL(blob); });
  return url.slice(url.indexOf(',') + 1);
}
/* Mod du jeu (.scs) : les livrées importées sur les templates du véhicule, à la taille de chaque template,
   écrites par Diamond dans un dossier choisi par le joueur (jamais dans le dossier des mods du jeu) */
async function livreeCreerMod(){
  const r = livree.resultat, cabines = livreeModCabines();
  if (!r || livree.occupe || !cabines.length) return;
  const nom = livEl('livreeModNom').value.trim();
  if (!nom) { livreeNomInvalide('Donne un nom à ta livrée : c’est celui que tu verras dans le jeu.'); return; }
  livree.occupe = true; livreeBoutons();
  livreeModEtat('Préparation de tes livrées…');
  let e;
  const illisibles = [];   // dessin qui n'a pas pu être lu : dit à la fin, jamais oublié en silence
  try {
    const pieces = [];
    // Chaque pièce : sa livrée importée, puis son dessin par-dessus, à la taille exacte du template (sans le calque template)
    // Une seule image de pièce en mémoire à la fois (64 Mo en 4096 × 4096) : l'icône est faite au passage
    let icone = null;
    for (const t of r.templates.filter(x => x.mod && livreeHabillee(x))) {
      const l = livree.livrees.get(t.fichier), tl = l ? [l.largeur, l.hauteur] : typeof dessin !== 'undefined' && dessin.tailles.get(t.fichier);
      if (!tl) continue;
      let image = typeof dessinImagePiece === 'function' ? await dessinImagePiece(t, tl[0], tl[1], true) : l.image;
      if (!image) { illisibles.push(t.nom); if (!l) continue; image = l.image; }
      pieces.push({ fichier: t.fichier, image: await livreePng(image, tl[0], tl[1]) });
      if (!icone || t === cabines[0]) icone = await livreePng(image, 256, 64, true);
      if ((!l || image !== l.image) && image.close) image.close();
    }
    if (pieces.length) livreeModEtat('Choisis où enregistrer ton mod (l’appli n’écrit jamais dans le dossier « mod » du jeu), puis patiente quelques secondes : les textures de ta livrée sont préparées.');
    e = !pieces.length ? { ok: false, error: 'Tes dessins n’ont pas pu être lus : aucun mod créé. Rouvre la pièce dans l’Atelier, puis recommence.' } : await window.tel.livree.creerMod({ nom, pieces, icone }).catch(x => ({ ok: false, error: x.message }));
  } catch { e = { ok: false, error: 'Une de tes livrées n’a pas pu être préparée (mémoire pleine ?). Réessaie avec moins de ' + livreePiece(2) + '.' }; }
  livree.occupe = false; livreeBoutons();
  if (livEl('livreeModDialog').open) livEl('livreeCreerMod').focus();
  if (!e.ok) { livreeModEtat(e.error, true); return; }
  if (e.data.annule) { livreeModEtat('Création du mod annulée : aucun fichier écrit.'); return; }
  const jeu = (livree.jeuResultat || livree.jeu) === 'ats' ? 'American Truck Simulator' : 'Euro Truck Simulator 2';
  if (typeof atelierHisto === 'function') atelierHisto(`Mod créé : ${nom}`);
  livreeModEtat(`Mod créé : ${e.data.chemin}. Pour jouer avec, copie-le dans Documents\\${jeu}\\mod, puis active-le dans le gestionnaire de mods du jeu.${illisibles.length ? ` Attention, sans le dessin de : ${illisibles.join(', ')} (illisible).` : ''}`, illisibles.length > 0);
}

/* Branchement */
(function livreeBrancher(){
  livEl('livreeJeu').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-jeu]');
    if (!b || b.disabled || b.dataset.jeu === livree.jeu) return;
    livree.jeu = b.dataset.jeu;   // les templates déjà préparés restent affichés et exportables
    renderLivree();
  });
  // Autre véhicule choisi : les templates préparés restent (ils ont pris du temps), mais l'écart est dit
  livEl('livreeVehicule').onchange = () => {
    livreeBoutons();
    livreeLogo();
    const r = livree.resultat, sel = livEl('livreeVehicule');
    if (r && sel.value && sel.value !== r.id && !livree.occupe) livreeEtat(`Templates affichés : ${r.nom}. Choisis « Préparer les templates » pour ${sel.selectedOptions[0].textContent}.`, false, true);
  };
  livEl('livreeGenerer').onclick = livreeGenerer;
  livEl('livreeTemplate').onchange = livreeVoir;
  livEl('livreeExporter').onclick = () => livreeExporter(false);
  livEl('livreeExporterTout').onclick = () => livreeExporter(true);
  // Vue 3D : souris (glisser, molette) et clavier (flèches, + / −, 0)
  const toile = livEl('livreeCanvas');
  let glisse = null;
  toile.addEventListener('pointerdown', (ev) => { glisse = { x: ev.clientX, y: ev.clientY }; toile.setPointerCapture(ev.pointerId); });
  toile.addEventListener('pointermove', (ev) => {
    if (!glisse || !livree.vue) return;
    livree.vue.tourner((glisse.x - ev.clientX) * 0.01, (ev.clientY - glisse.y) * 0.01);
    glisse = { x: ev.clientX, y: ev.clientY };
  });
  ['pointerup', 'pointercancel'].forEach(t => toile.addEventListener(t, () => { glisse = null; }));
  toile.addEventListener('wheel', (ev) => { if (!livree.vue) return; ev.preventDefault(); livree.vue.zoomer(ev.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  toile.addEventListener('keydown', (ev) => {
    const v = livree.vue; if (!v) return;
    const pas = 0.26;
    const a = { ArrowLeft: () => v.tourner(pas, 0), ArrowRight: () => v.tourner(-pas, 0), ArrowUp: () => v.tourner(0, pas), ArrowDown: () => v.tourner(0, -pas),
      '+': () => v.zoomer(1 / 1.15), '=': () => v.zoomer(1 / 1.15), '-': () => v.zoomer(1.15), '−': () => v.zoomer(1.15), '0': () => v.recentrer() }[ev.key];
    if (a) { ev.preventDefault(); a(); }
  });
  livEl('livreeRecentrer').onclick = () => { if (livree.vue) { livree.vue.recentrer(); livree3dEtat('Vue recentrée.'); } };
  // Boutons pour tourner et zoomer sans glisser (souris, doigt)
  livEl('livree3dCommandes').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-livree-geste]'), v = livree.vue;
    if (!b || !v) return;
    ({ gauche: () => v.tourner(0.26, 0), droite: () => v.tourner(-0.26, 0), haut: () => v.tourner(0, 0.26), bas: () => v.tourner(0, -0.26),
      plus: () => v.zoomer(1 / 1.15), moins: () => v.zoomer(1.15) })[b.dataset.livreeGeste]();
  });
  // Pilote graphique réinitialisé : la vue est recréée puis le template rechargé
  toile.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); livree3dVide('Vue 3D interrompue par le pilote graphique : rechargement…'); });
  toile.addEventListener('webglcontextrestored', () => { livree.vue = undefined; livreeVoir(); });
  livEl('livreeAccessoires').onchange = (ev) => { if (livree.vue) livree.vue.accessoires(ev.target.checked); };
  // Sans pièce affichée, rien à habiller : on le dit au lieu d'ouvrir la boîte de fichiers pour rien
  livEl('livreeImporter').onclick = () => { if (livreeTemplateChoisi()) livEl('livreeFichier').click(); else livree3dEtat('Choisis d’abord un véhicule, « Préparer les templates », puis une pièce : ta livrée se pose sur elle.', true); };
  livEl('livreeFichier').onchange = (ev) => { const fi = ev.target.files[0]; ev.target.value = ''; livreeImporter(fi); };
  livEl('livreeRetirer').onclick = livreeRetirer;
  livEl('livreeCreerMod').onclick = livreeCreerMod;
  livEl('livreeModNom').addEventListener('input', (ev) => { ev.target.removeAttribute('aria-invalid'); ev.target.setAttribute('aria-describedby', 'livreeModAide'); });
  if (window.tel && window.tel.livree) window.tel.livree.onProgression(livreeProgression);
})();
