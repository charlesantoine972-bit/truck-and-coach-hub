/* Atelier livrée : templates de peinture (gabarits) tirés du jeu installé du joueur.
   Diamond lance le programme séparé tch-livree (GPL-3) par window.tel.livree (voir CONTRAT-NOYAU.md) : lecture seule du jeu,
   templates écrits dans le dossier de données de l'appli, puis copiés dans le dossier choisi par le joueur.
   Parcours : jeu → véhicule → « Préparer les templates » → cabine ou accessoire → vue 3D (importer sa livrée pour la voir
   sur le véhicule) ou aperçu à plat (second onglet) → export PNG. Moteur 3D : vue3d.js.
   Page ouverte depuis sa tuile de Modes de jeu ; son branchement est en bas de ce fichier (pas dans demarrage.js). */

const livree = { jeu: null, listes: {}, resultat: null, occupe: false, apercu: 0, vue: undefined, gabarit: null, importee: null };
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
  const groupe = (sorte, titre) => { const l = ts.filter(t => t.sorte === sorte); return l.length ? `<optgroup label="${titre}">${l.map(t => `<option value="${escLiv(t.fichier)}">${escLiv(t.nom)}</option>`).join('')}</optgroup>` : ''; };
  livEl('livreeTemplate').innerHTML = groupe('cabine', 'Cabines, caisses et châssis') + groupe('accessoire', 'Accessoires à texture propre');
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

/* Template choisi : vue 3D (avec le template comme texture) et aperçu à plat */
async function livreeVoir(){
  const r = livree.resultat, f = livEl('livreeTemplate').value;
  livreeBoutons();
  if (!r || !f) return;
  const t = r.templates.find(x => x.fichier === f), n = ++livree.apercu;
  livreeApercuVide('Chargement de l’aperçu…');
  const [a, m] = await Promise.all([
    window.tel.livree.apercu(f).catch(e => ({ ok: false, error: e.message })),
    t && t.modele3d ? window.tel.livree.modele(t.modele3d).catch(e => ({ ok: false, error: e.message })) : null,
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
  if (!m) { livree3dVide('Pas de vue 3D pour ce template : son modèle est vide ou trop lourd. L’onglet « À plat » le montre.'); return; }
  if (!m.ok) { livree3dVide(`${m.error} L’onglet « À plat » montre le template.`); return; }
  const vue = livreeVue();
  if (!vue) { livree3dVide('Vue 3D indisponible : ta carte graphique ou son pilote ne permet pas WebGL 2. L’onglet « À plat » montre le template.'); return; }
  let modele;
  try { modele = livreeLireTch3d(livreeOctets(m.data)); } catch { livree3dVide('Modèle 3D illisible. Prépare à nouveau les templates du véhicule ; l’onglet « À plat » montre le template.'); return; }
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
  if (window.tel && window.tel.livree) window.tel.livree.onProgression(livreeProgression);
})();
