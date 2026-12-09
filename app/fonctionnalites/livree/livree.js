/* Atelier livrée : templates de peinture (gabarits) tirés du jeu installé du joueur.
   Diamond lance le programme séparé tch-livree (GPL-3) par window.tel.livree (voir CONTRAT-NOYAU.md) : lecture seule du jeu,
   templates écrits dans le dossier de données de l'appli, puis copiés dans le dossier choisi par le joueur.
   Parcours : jeu → véhicule → « Préparer les templates » → cabine ou accessoire → aperçu à plat → export PNG.
   Page ouverte depuis sa tuile de Modes de jeu ; son branchement est en bas de ce fichier (pas dans demarrage.js). */

const livree = { jeu: null, listes: {}, resultat: null, occupe: false, apercu: 0 };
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
  livEl('livreeExporter').disabled = occ || !r || !livEl('livreeTemplate').value;
  livEl('livreeExporterTout').disabled = occ || !r || !r.dossier;
}
function livreeApercuVide(texte){
  livEl('livreeFeuille').hidden = true;
  livEl('livreeImg').removeAttribute('src');
  livEl('livreeLegende').hidden = true;
  const v = livEl('livreeVide'); v.hidden = false; v.textContent = texte;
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

/* Aperçu à plat du template choisi */
async function livreeVoir(){
  const r = livree.resultat, f = livEl('livreeTemplate').value;
  livreeBoutons();
  if (!r || !f) return;
  const t = r.templates.find(x => x.fichier === f), n = ++livree.apercu;
  livreeApercuVide('Chargement de l’aperçu…');
  const a = await window.tel.livree.apercu(f).catch(e => ({ ok: false, error: e.message }));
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
  livEl(tout ? 'livreeExporterTout' : 'livreeExporter').focus();   // le bouton désactivé pendant l'export avait perdu le focus
  if (!e.ok) { livreeEtat(e.error, true); return; }
  if (e.data.annule) { livreeEtat('Export annulé : aucun fichier copié.'); return; }
  const n = e.data.fichiers, txt = `${n} template${n > 1 ? 's' : ''} copié${n > 1 ? 's' : ''} dans ${e.data.chemin}.`;
  livreeEtat(txt);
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
  if (window.tel && window.tel.livree) window.tel.livree.onProgression(livreeProgression);
})();
