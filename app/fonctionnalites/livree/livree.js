/* Atelier livrée : templates de peinture (gabarits) tirés du jeu installé du joueur.
   Diamond lance le programme séparé tch-livree (GPL-3) par window.tel.livree (voir CONTRAT-NOYAU.md) : lecture seule du jeu,
   templates écrits dans le dossier de données de l'appli, puis copiés dans le dossier choisi par le joueur.
   Parcours : jeu → véhicule → « Préparer les templates » → configuration (châssis, cabine ou caisse) → cabine ou accessoire → vue 3D (importer sa livrée pour la voir
   sur le véhicule) ou aperçu à plat (second onglet) → export PNG. Moteur 3D : vue3d.js.
   Page ouverte depuis sa tuile de Modes de jeu ; son branchement est en bas de ce fichier (pas dans demarrage.js). */

const livree = { jeu: null, listes: {}, resultat: null, occupe: false, apercu: 0, vue: undefined, gabarit: null, importee: null,
  catalogue: null, choix: null, modeles3d: new Map() };   // véhicule entier de la vue 3D : voir config3d.js
/** Taille maximale d'une livrée importée (le décodage d'une image géante épuiserait la mémoire). */
const LIVREE_IMPORT_MAX = 200 * 1024 * 1024;
/* Livrée importée : son image est libérée dès qu'elle n'est plus posée sur le modèle */
function livreeLibererImport(){ if (livree.importee) livree.importee.close(); livree.importee = null; }
const CATS_LIVREE = [['truck', 'Camions'], ['bus', 'Cars'], ['trailer_owned', 'Remorques']];
const escLiv = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const livEl = (id) => document.getElementById(id);

function livreeEtat(texte, erreur){
  const e = livEl('livreeEtat');
  e.textContent = texte;
  e.classList.toggle('erreur', !!erreur);
}
/* Boutons et listes actifs selon l'étape : rien pendant un travail ; export seulement avec un template choisi */
function livreeBoutons(){
  const pret = !!(window.tel && window.tel.livree), occ = livree.occupe, r = livree.resultat;
  document.querySelectorAll('#livreeJeu button').forEach(b => { b.disabled = !pret || occ; });
  livEl('livreeVehicule').disabled = !pret || occ || !livree.listes[livree.jeu];
  livEl('livreeGenerer').disabled = !pret || occ || !livEl('livreeVehicule').value;
  livEl('livreeTemplate').disabled = occ || !r;
  livEl('livreeExporter').disabled = livEl('livreeExporter3d').disabled = occ || !r || !livEl('livreeTemplate').value;
  livEl('livreeExporterTout').disabled = occ || !r || !r.dossier;
  livEl('livreeChassis').disabled = livEl('livreeHaut').disabled = livEl('livreeEmplacement').disabled = livEl('livreeAccessoire').disabled = occ;
  livEl('livreeConfigBtn').disabled = occ;
}
function livreeApercuVide(texte){
  livEl('livreeFeuille').hidden = true;
  livEl('livreeImg').removeAttribute('src');
  livEl('livreeLegende').hidden = true;
  const v = livEl('livreeVide'); v.hidden = false; v.textContent = texte;
  livree3dVide(texte);
}
/* Vue 3D cachée, avec un message à la place */
function livree3dVide(texte){
  // Le focus était dans la vue ou ses boutons : il revient à l'onglet au lieu de repartir en haut de la page
  if (livEl('livreePan-3d').contains(document.activeElement) && document.activeElement !== livEl('livreeFichier')) livEl('livreeTab-3d').focus();
  ['livreeScene', 'livree3dAide', 'livree3dActions', 'livree3dCommandes'].forEach(id => { livEl(id).hidden = true; });
  livEl('livree3dEtat').textContent = '';
  if (livree.vue) livree.vue.vider();
  livree.gabarit = null; livreeLibererImport();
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
  livree.catalogue = null; livree.choix = null; livree.modeles3d = new Map();
  livEl('livreeConfigBtn').hidden = true; livEl('livreeConfigSerie').hidden = true; livEl('livreeConfig').hidden = true; livEl('livreeConfigBtn').setAttribute('aria-expanded', 'false');
  livree.apercu++;
  livEl('livreeTemplate').innerHTML = '';
  livreeApercuVide('Choisis un véhicule, prépare ses templates, puis choisis une cabine ou un accessoire.');
}

async function renderLivree(){
  if (!livree.jeu) livree.jeu = typeof activeGame !== 'undefined' && activeGame === 'ats' ? 'ats' : 'ets2';
  document.querySelectorAll('#livreeJeu button').forEach(b => { const on = b.dataset.jeu === livree.jeu; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (!window.tel || !window.tel.livree) {
    livreeBoutons();
    if (!livree.resultat) livreeApercuVide('Les templates sont tirés de ton jeu installé.');
    livreeEtat('Disponible dans l’application installée.');
    return;
  }
  if (!livree.resultat) livreeOublierResultat();
  await livreeListe();
}

/* Liste des véhicules du jeu choisi (lue une fois par jeu, moins d'une seconde) */
async function livreeListe(){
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
  const liste = livree.listes[g], garde = sel.value;
  const compte = {}; liste.forEach(v => { compte[v.nom] = (compte[v.nom] || 0) + 1; });
  sel.innerHTML = '<option value="">Choisis un véhicule</option>' + CATS_LIVREE.map(([cat, titre]) => {
    const vs = liste.filter(v => v.categorie === cat).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    // Deux véhicules du même nom (ex. deux Iveco Stralis) : l'identifiant du jeu les distingue
    return vs.length ? `<optgroup label="${titre}">${vs.map(v => `<option value="${escLiv(v.id)}">${escLiv(compte[v.nom] > 1 ? `${v.nom} (${v.id})` : v.nom)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  if (liste.some(v => v.id === garde)) sel.value = garde;
  livreeBoutons();
  if (!livree.resultat && !livree.occupe) livreeEtat(`${liste.length} véhicules trouvés dans ${g === 'ats' ? 'American Truck Simulator' : 'Euro Truck Simulator 2'}.`);
}

/* Dessine les templates du véhicule choisi (Volvo FH6 complet : environ 1 min 20 sur ETS2 1.62) */
async function livreeGenerer(){
  const id = livEl('livreeVehicule').value;
  if (!id || livree.occupe) return;
  const nom = livEl('livreeVehicule').selectedOptions[0].textContent;
  livree.occupe = true;
  livreeOublierResultat();
  livreeBoutons();
  livreeProgression({ fait: 0, prevus: 0 });
  livEl('livreeProgres').hidden = false;
  livreeEtat(`Préparation des templates de ${nom}… Un camion complet prend 1 à 2 minutes. Tu peux quitter la page : la préparation continue.`);
  const r = await window.tel.livree.generer(livree.jeu, id).catch(e => ({ ok: false, error: e.message }));
  livree.occupe = false;
  livEl('livreeProgres').hidden = true;
  if (!r.ok) { livreeBoutons(); livreeEtat(`${r.error} Vérifie le dossier du jeu dans Paramètres → Jeu, ou choisis un autre véhicule.`, true); livEl('livreeGenerer').focus(); return; }
  livree.resultat = r.data;
  const ts = r.data.templates;
  await livreeChargerCatalogue();
  livreeListeTemplates();
  livreeBoutons();
  livEl('livreeTemplate').focus();
  const fin = `${ts.length} template${ts.length > 1 ? 's' : ''} prêt${ts.length > 1 ? 's' : ''} pour ${r.data.nom}.` + (r.data.erreurs.length ? ` ${r.data.erreurs.length} pièce(s) illisible(s) ont été passées.` : '');
  livreeEtat(fin);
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
/* Y a-t-il un choix à faire (plus d'un châssis, ou plus d'une cabine pour ce châssis) ? */
function livreeConfigChoix(){
  const c = livree.catalogue;
  return !!c && (c.chassis.length > 1 || livreeHautsPour(c, livree.choix.chassis).length > 1 || livreeAccessoiresPour(c, livree.choix).size > 0);
}
/* Listes Emplacement et Accessoire : chaque emplacement montre l'accessoire posé (« Pare-soleil : Peint ») */
function livreeAccAfficher(){
  const c = livree.catalogue, parType = livreeAccessoiresPour(c, livree.choix), selE = livEl('livreeEmplacement');
  const poses = new Map(livreeEquipement(c, livree.choix).acc.map(a => [a.type, a]));
  const garde = selE.value;
  livEl('livreeAccChamp').hidden = !parType.size;
  // Deux codes du jeu au même nom (ex. deux sortes de gyrophare) : le code entre parenthèses les distingue
  const nomE = t => { const n = livreeEmplacement(t); return [...parType.keys()].some(u => u !== t && livreeEmplacement(u) === n) ? `${n} (${t})` : n; };
  selE.innerHTML = [...parType.keys()].map(t => `<option value="${escLiv(t)}">${escLiv(`${nomE(t)} : ${poses.has(t) ? poses.get(t).nom : 'Aucun'}`)}</option>`).join('');
  if (parType.has(garde)) selE.value = garde;
  const l = parType.get(selE.value) || [], pose = poses.get(selE.value);
  // Deux accessoires du même nom : numérotés (« Painted 2 »)
  const nomA = a => { const memes = l.filter(b => b.nom === a.nom); return memes.length > 1 ? `${a.nom} ${memes.indexOf(a) + 1}` : a.nom; };
  livEl('livreeAccessoire').innerHTML = '<option value="">Aucun</option>' + l.map(a => `<option value="${escLiv(a.id)}"${pose && pose.id === a.id ? ' selected' : ''}>${escLiv(nomA(a))}</option>`).join('');
}
/* Accessoire choisi pour l'emplacement affiché : la 3D et la liste des templates suivent, et c'est annoncé */
function livreeAccChanger(){
  const type = livEl('livreeEmplacement').value, id = livEl('livreeAccessoire').value || null;
  if (!livree.catalogue || !type) return;
  livree.choix.acc.set(type, id);
  // La liste qui a le focus n'est pas reconstruite : seul le texte de l'emplacement change (lecteurs d'écran)
  const a = id && livTrouver(livree.catalogue.accessoires, id), o = livEl('livreeEmplacement').selectedOptions[0];
  // Ce qui est réellement posé (le jeu peut imposer une autre pièce, ex. la grille du châssis assortie à celle de la cabine)
  const pose = livreeEquipement(livree.catalogue, livree.choix).acc.find(x => x.type === type) || null;
  const reel = pose ? pose.nom : 'Aucun', impose = (pose && pose.id) !== id;
  if (o) o.textContent = o.textContent.replace(/ : .*$/, ` : ${reel}`);
  // Un accessoire peut porter les points d'autres emplacements (barre de toit et gyrophare) : si la liste des emplacements
  // change, elle est reconstruite
  const avant = [...livEl('livreeEmplacement').options].map(x => x.value).join('|');
  if ([...livreeAccessoiresPour(livree.catalogue, livree.choix).keys()].join('|') !== avant) livreeAccAfficher();
  livreeEtat(`${livreeEmplacement(type)} : ${reel}.` + (impose ? ` (${a ? a.nom : 'Aucun'} ne va pas avec les autres pièces : ${reel} est posé à la place.)` : ''));
  if (impose) livEl('livreeAccessoire').value = pose ? pose.id : '';
  livreeListeTemplates();
  livreeVoir();
}
/* Bouton « Configuration » (résumé du choix) et listes du panneau ; une liste à un seul choix reste cachée ;
   rien à choisir : un simple texte « Configuration de série » à la place du bouton */
function livreeConfigAfficher(){
  const c = livree.catalogue, btn = livEl('livreeConfigBtn');
  btn.hidden = !c; livEl('livreeConfigSerie').hidden = true;
  if (!c) { livEl('livreeConfig').hidden = true; return; }
  const nomHaut = c.sorteHaut === 'body' ? 'Caisse' : livree.resultat && livree.resultat.categorie === 'bus' ? 'Carrosserie' : 'Cabine';
  livEl('livreeHautNom').textContent = nomHaut;
  // Deux pièces du même nom (ex. châssis porte-conteneurs) : le nom court du modèle les distingue
  const options = (l, choisi) => l.map(x => `<option value="${escLiv(x.id)}"${x.id === choisi ? ' selected' : ''}>${escLiv(l.filter(y => y.nom === x.nom).length > 1 && x.detail ? `${x.nom} (${x.detail})` : x.nom)}</option>`).join('');
  const hauts = livreeHautsPour(c, livree.choix.chassis);
  livEl('livreeChassis').innerHTML = options(c.chassis, livree.choix.chassis);
  livEl('livreeHaut').innerHTML = options(hauts, livree.choix.haut);
  livEl('livreeChassisChamp').hidden = c.chassis.length < 2;
  livEl('livreeHautChamp').hidden = hauts.length < 2;
  livreeAccAfficher();
  const ch = livTrouver(c.chassis, livree.choix.chassis), h = livTrouver(c.hauts, livree.choix.haut);
  const resume = [ch && ch.nom, h && h.nom].filter(Boolean).join(' · ');
  // La flèche est décorative (aria-hidden) : l'état ouvert ou fermé est donné par aria-expanded
  livEl('livreeConfigResume').textContent = `Configuration : ${resume}`;
  livEl('livreeConfigFleche').textContent = btn.getAttribute('aria-expanded') === 'true' ? '▴' : '▾';
  if (!livreeConfigChoix()) {
    btn.hidden = true; livEl('livreeConfig').hidden = true; btn.setAttribute('aria-expanded', 'false');
    const p = livEl('livreeConfigSerie'); p.hidden = false; p.textContent = `Configuration de série : ${resume}.`;
  }
  livreeBoutons();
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
/* Changement de châssis ou de cabine : la pièce qui ne va plus avec l'autre est remplacée, et c'est annoncé */
function livreeConfigChanger(ev){
  const c = livree.catalogue;
  if (!c) return;
  const choix = { chassis: livEl('livreeChassis').value, haut: livEl('livreeHaut').value, acc: livree.choix.acc };
  const hauts = livreeHautsPour(c, choix.chassis);
  let note = '';
  // Nouvelle cabine qui ne va pas sur le châssis : le châssis de série de cette cabine, sinon le premier qui lui va
  if (ev && ev.target === livEl('livreeHaut') && choix.haut && !hauts.some(x => x.id === choix.haut)) {
    const s = c.series.find(x => x.haut === choix.haut && livTrouver(c.chassis, x.chassis)), avant = livTrouver(c.chassis, choix.chassis);
    const ch = s ? livTrouver(c.chassis, s.chassis) : c.chassis.find(x => livreeHautsPour(c, x.id).some(y => y.id === choix.haut));
    if (ch) { choix.chassis = ch.id; if (avant) note = ` Châssis « ${ch.nom} » choisi pour aller avec cette ${livEl('livreeHautNom').textContent.toLowerCase()}.`; }
  } else if (!hauts.some(x => x.id === choix.haut)) {
    const s = c.series.find(x => x.chassis === choix.chassis && hauts.some(y => y.id === x.haut)), avant = livTrouver(c.hauts, choix.haut);
    choix.haut = s ? s.haut : hauts[0] ? hauts[0].id : null;
    const apres = livTrouver(c.hauts, choix.haut);
    if (avant && apres) note = ` « ${avant.nom} » ne va pas sur ce châssis : « ${apres.nom} » est choisie à la place.`;
  }
  livree.choix = choix;
  livreeConfigAfficher();
  // La liste qui avait le focus a pu être cachée (un seul choix) : le focus reste dans le panneau
  const f = document.activeElement;
  if (f && f !== document.body && !f.offsetParent) (livEl('livreeChassisChamp').hidden ? livEl('livreeConfigBtn') : livEl('livreeChassis')).focus();
  livreeListeTemplates();
  const ch = livTrouver(c.chassis, choix.chassis), h = livTrouver(c.hauts, choix.haut);
  livreeEtat(`Configuration : ${[ch && ch.nom, h && h.nom].filter(Boolean).join(' · ')}.${note}`);
  livreeVoir();
}

/* Template choisi : vue 3D (avec le template comme texture) et aperçu à plat */
async function livreeVoir(){
  const r = livree.resultat, f = livEl('livreeTemplate').value;
  livreeBoutons();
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
  await livree3dMontrer(t, a.data, m, n);
}
async function livree3dMontrer(t, dataUrl, m, n){
  const porteur = livree.catalogue && livreePorteur(t);
  if (!porteur && !m) { livree3dVide('Pas de vue 3D pour ce template : son modèle est vide ou trop lourd. L’onglet « À plat » le montre.'); return; }
  if (!porteur && !m.ok) { livree3dVide(`${m.error} L’onglet « À plat » montre le template.`); return; }
  const vue = livreeVue();
  if (!vue) { livree3dVide('Vue 3D indisponible : ta carte graphique ou son pilote ne permet pas WebGL 2. L’onglet « À plat » montre le template.'); return; }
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
  } catch { if (n === livree.apercu) livree3dVide('Modèle 3D illisible. Prépare à nouveau les templates du véhicule ; l’onglet « À plat » montre le template.'); return; }
  const image = new Image();
  image.src = dataUrl;
  try { await image.decode(); } catch { /* texture absente : pièces peintes en gris */ }
  if (n !== livree.apercu) return;
  livree.gabarit = image.naturalWidth ? image : null;
  livreeLibererImport();
  livEl('livree3dVide').hidden = true;
  livEl('livreeScene').hidden = false;
  livEl('livree3dAide').hidden = false;
  livEl('livree3dActions').hidden = false;
  livEl('livree3dCommandes').hidden = false;
  livEl('livreeRetirer').hidden = true;
  livEl('livreeCanvas').setAttribute('aria-label', `${t.nom} en 3D, avec le template`);
  vue.charger(modele);
  vue.texture(livree.gabarit);
  livEl('livreeAccCase').hidden = !vue.aDesAccessoires();
  vue.accessoires(livEl('livreeAccessoires').checked);
}

/* Message de la vue 3D, sous ses boutons (près de l'action) */
function livree3dEtat(texte, erreur){
  const e = livEl('livree3dEtat');
  e.textContent = texte;
  e.classList.toggle('erreur', !!erreur);
}
/* Importer sa livrée (PNG, JPEG ou WebP) : elle remplace le template sur le modèle 3D, rien n'est écrit */
async function livreeImporter(fichier){
  const vue = livreeVue(), t = livree.resultat && livree.resultat.templates.find(x => x.fichier === livEl('livreeTemplate').value);
  if (!fichier || !vue || !t) return;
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
  livreeLibererImport();
  livree.importee = image;
  livEl('livreeRetirer').hidden = false;
  livEl('livreeCanvas').setAttribute('aria-label', `${t.nom} en 3D, avec ta livrée « ${fichier.name} »`);
  const g = livree.gabarit, ecart = g && Math.abs(image.width / image.height - g.naturalWidth / g.naturalHeight) > 0.02;
  livree3dEtat(`Ta livrée « ${fichier.name} » est posée sur le modèle (rien n’est écrit sur le disque).`
    + (ecart ? ` Attention : elle fait ${image.width} × ${image.height} px, le template a les proportions ${g.naturalWidth} × ${g.naturalHeight} : elle est étirée, et le serait aussi en jeu.` : ''));
}
function livreeRetirer(){
  if (!livree.vue) return;
  livree.vue.texture(livree.gabarit);
  livreeLibererImport();
  livEl('livreeRetirer').hidden = true;
  const t = livree.resultat && livree.resultat.templates.find(x => x.fichier === livEl('livreeTemplate').value);
  if (t) livEl('livreeCanvas').setAttribute('aria-label', `${t.nom} en 3D, avec le template`);
  livEl('livreeImporter').focus();
  livree3dEtat('Ta livrée est retirée : le template est de nouveau posé sur le modèle.');
}

/* Onglets Vue 3D / À plat (motif ARIA : flèches, Début, Fin) */
function livreeOnglet(nom, focus){
  document.querySelectorAll('#livreeOnglets [role="tab"]').forEach(b => {
    const on = b.dataset.livreeOnglet === nom;
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
    livEl(b.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) b.focus();
  });
  if (nom === '3d' && livree.vue) livree.vue.redessiner();
}

/* Export : un template, ou tout le véhicule (son dossier), dans un dossier choisi par le joueur ; rien n'est écrasé */
async function livreeExporter(tout, depuis3d){
  const r = livree.resultat;
  if (!r || livree.occupe) return;
  const chemin = tout ? r.dossier : livEl('livreeTemplate').value;
  if (!chemin) return;
  livree.occupe = true; livreeBoutons();
  const e = await window.tel.livree.exporter(chemin).catch(x => ({ ok: false, error: x.message }));
  livree.occupe = false; livreeBoutons();
  livEl(tout ? 'livreeExporterTout' : depuis3d ? 'livreeExporter3d' : 'livreeExporter').focus();   // le bouton désactivé pendant l'export avait perdu le focus
  // Export lancé depuis la vue 3D : le message s'affiche sous ses boutons
  const etat = depuis3d ? livree3dEtat : livreeEtat;
  if (!e.ok) { etat(e.error, true); return; }
  if (e.data.annule) { etat('Export annulé : aucun fichier copié.'); return; }
  const n = e.data.fichiers, txt = `${n} template${n > 1 ? 's' : ''} copié${n > 1 ? 's' : ''} dans ${e.data.chemin}.`;
  etat(txt);
}

/* Branchement */
(function livreeBrancher(){
  // Depuis la tuile des Modes de jeu : on change d'espace, annoncé comme depuis la liste des espaces
  livEl('livreeOuvrir').onclick = () => { go('livree'); livEl('livreeTitre').focus(); announce('Atelier livrée, page Atelier livrée'); };
  livEl('livreeJeu').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-jeu]');
    if (!b || b.disabled || b.dataset.jeu === livree.jeu) return;
    livree.jeu = b.dataset.jeu;   // les templates déjà préparés restent affichés et exportables
    renderLivree();
  });
  // Autre véhicule choisi : les templates préparés restent (ils ont pris du temps), mais l'écart est dit
  livEl('livreeVehicule').onchange = () => {
    livreeBoutons();
    const r = livree.resultat, sel = livEl('livreeVehicule');
    if (r && sel.value && sel.value !== r.id && !livree.occupe) livreeEtat(`Templates affichés : ${r.nom}. Choisis « Préparer les templates » pour ${sel.selectedOptions[0].textContent}.`);
  };
  livEl('livreeGenerer').onclick = livreeGenerer;
  livEl('livreeTemplate').onchange = livreeVoir;
  livEl('livreeExporter').onclick = () => livreeExporter(false);
  livEl('livreeExporterTout').onclick = () => livreeExporter(true);
  // Onglets
  const onglets = [...document.querySelectorAll('#livreeOnglets [role="tab"]')];
  livEl('livreeOnglets').addEventListener('click', (ev) => { const b = ev.target.closest('[role="tab"]'); if (b) livreeOnglet(b.dataset.livreeOnglet); });
  livEl('livreeOnglets').addEventListener('keydown', (ev) => {
    const i = onglets.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: onglets.length - 1 }[ev.key];
    if (i < 0 || j === undefined) return;
    ev.preventDefault();
    livreeOnglet(onglets[(j + onglets.length) % onglets.length].dataset.livreeOnglet, true);
  });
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
  livEl('livreeExporter3d').onclick = () => livreeExporter(false, true);
  // Pilote graphique réinitialisé : la vue est recréée puis le template rechargé
  toile.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); livree3dVide('Vue 3D interrompue par le pilote graphique : rechargement…'); });
  toile.addEventListener('webglcontextrestored', () => { livree.vue = undefined; livreeVoir(); });
  livEl('livreeAccessoires').onchange = (ev) => { if (livree.vue) livree.vue.accessoires(ev.target.checked); };
  livEl('livreeImporter').onclick = () => livEl('livreeFichier').click();
  livEl('livreeFichier').onchange = (ev) => { const fi = ev.target.files[0]; ev.target.value = ''; livreeImporter(fi); };
  livEl('livreeRetirer').onclick = livreeRetirer;
  // Configuration du véhicule : le bouton ouvre ou ferme le panneau (motif « disclosure »)
  livEl('livreeConfigBtn').onclick = () => { const b = livEl('livreeConfigBtn'), ouvert = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', ouvert ? 'true' : 'false'); livEl('livreeConfig').hidden = !ouvert; livreeConfigAfficher(); };
  livEl('livreeChassis').onchange = livEl('livreeHaut').onchange = livreeConfigChanger;
  livEl('livreeEmplacement').onchange = livreeAccAfficher;
  livEl('livreeAccessoire').onchange = livreeAccChanger;
  if (window.tel && window.tel.livree) window.tel.livree.onProgression(livreeProgression);
})();
