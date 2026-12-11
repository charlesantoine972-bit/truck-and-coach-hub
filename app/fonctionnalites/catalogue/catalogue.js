/* Espace « Catalogue du jeu » (Bloc 4, lot 4.5b) : DLC installés, Camions, Remorques.
   Modèles du jeu (ce que le jeu vend), pas les véhicules de la partie du joueur.
   Données : window.tel.catalogue.* (lecture seule des archives du jeu, CONTRAT-NOYAU.md) ; catOuvrir est appelée par go()
   (commun/navigation.js). Exception au Gel de l'existant décidée par Charles le 11 décembre : une entrée de plus dans la
   liste des espaces ; aucun espace existant n'est modifié. */
const cat = { jeu: null, dlc: {}, vehicules: {}, fiches: {}, choix: { 'catalogue-camions': '', 'catalogue-remorques': '' }, livreeVue: null };
const catEl = id => document.getElementById(id);
const catEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const catJeu = () => (typeof activeGame !== 'undefined' && activeGame === 'ats') ? 'ats' : 'ets2';
const catNomJeu = g => g === 'ats' ? 'American Truck Simulator' : 'Euro Truck Simulator 2';
const catDispo = () => !!(window.tel && window.tel.catalogue && window.tel.catalogue.dlc);
const catPrix = p => p == null ? '—' : new Intl.NumberFormat('fr-FR').format(p) + (catJeu() === 'ats' ? ' $' : ' €');
const catPluriel = (n, mot) => `${new Intl.NumberFormat('fr-FR').format(n)} ${mot}${n > 1 ? 's' : ''}`;
const CAT_GROUPE = { 'catalogue-camions': 'truck', 'catalogue-remorques': 'trailer_owned' };
const CAT_MODES = { texture: 'Image', airbrush: 'Motif sur la couleur', colormask: 'Motif à plusieurs couleurs', flipflake: 'Métallisé', base_override: 'Remplace la peinture d’origine' };
const CAT_ROLES = { base: 'Couleur de base', masque_r: 'Couleur 1 du motif', masque_g: 'Couleur 2 du motif', masque_b: 'Couleur 3 du motif', paillettes: 'Paillettes', reflet: 'Reflet' };
const catNomDlc = x => (x.nom || x.id).replace(/^DLC\s*[-–]\s*/i, '');
/* Origine d'une pièce : même nom de DLC que sur la page DLC (liste lue avec la fiche) */
const CAT_SOURCE = s => {
  if (s === 'def.scs') return 'Jeu de base';
  if (s === 'dossier') return 'Dossier du jeu';
  const fichier = (s || '').replace(/\.scs$/, ''), d = cat.dlc[cat.jeu] && cat.dlc[cat.jeu].dlc.find(x => x.fichier === fichier);
  return d ? catNomDlc(d) : fichier.replace(/^dlc_/, 'DLC ');
};
/* Couleurs de la carrosserie (base et motif) : celles que le joueur règle ; paillettes et reflet à part */
const CAT_CARROSSERIE = ['base', 'masque_r', 'masque_g', 'masque_b'];

/* Couleur du jeu (linéaire, 0 à 1) en #rrggbb pour l'écran */
function catHex(c){
  if (!Array.isArray(c)) return null;
  return '#' + c.map(v => { const x = Math.min(1, Math.max(0, +v || 0)); const s = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return Math.round(s * 255).toString(16).padStart(2, '0'); }).join('');
}

function catEtat(id, texte, erreur){
  const e = catEl(id); if (!e) return;
  e.textContent = texte || '';
  e.classList.toggle('cat-erreur', !!erreur);
}

async function catAppel(nom, ...args){
  const r = await window.tel.catalogue[nom](...args).catch(e => ({ ok: false, error: e.message || String(e) }));
  if (!r || !r.ok) throw new Error((r && r.error) || 'Lecture impossible.');
  return r.data;
}

function catIllisibles(liste){
  const n = (liste || []).length;
  return n ? ` ${catPluriel(n, 'fichier')} du jeu n’${n > 1 ? 'ont' : 'a'} pas pu être lu${n > 1 ? 's' : ''} : la liste peut être incomplète.` : '';
}

function catOuvrir(view){
  if (cat.jeu !== catJeu()) { cat.jeu = catJeu(); cat.choix = { 'catalogue-camions': '', 'catalogue-remorques': '' }; }
  document.querySelectorAll('.cat-jeu').forEach(e => { e.textContent = catNomJeu(cat.jeu); });
  if (view === 'catalogue-dlc') catRenderDlc();
  else catRenderModeles(view);
}

/* ---------- DLC installés ---------- */
async function catRenderDlc(){
  const corps = catEl('catDlcCorps'), g = cat.jeu;
  if (!catDispo()) { corps.innerHTML = ''; catEtat('catDlcEtat', 'Le catalogue se lit dans les fichiers du jeu : disponible dans l’application installée.'); return; }
  if (!cat.dlc[g]) {
    catEtat('catDlcEtat', 'Lecture des DLC du jeu… La première fois, cela peut prendre quelques secondes.');
    try { cat.dlc[g] = await catAppel('dlc', g); }
    catch (e) { if (cat.jeu === g) catEtat('catDlcEtat', `${e.message} Vérifie le dossier du jeu dans Paramètres du jeu → Jeu & plugin.`, true); return; }
  }
  if (cat.jeu !== g) return;
  const d = cat.dlc[g], lib = d.libelles || {};
  catEtat('catDlcEtat', `${catPluriel(d.dlc.length, 'DLC installé')} dans ${catNomJeu(g)}.${catIllisibles(d.illisibles)}`);
  corps.innerHTML = d.dlc.length ? `<label class="field cat-filtre" for="catDlcFiltre">Chercher un DLC<input id="catDlcFiltre" type="search" autocomplete="off"></label><p class="cat-etat" id="catDlcCompte" role="status"></p><div class="fr-tab-wrap"><table class="fr-table cat-table"><caption class="sr-only">DLC installés et ce qu’ils apportent</caption>
    <thead><tr><th scope="col">DLC</th><th scope="col">Apporte</th></tr></thead><tbody id="catDlcLignes">${d.dlc.map(x => `<tr data-nom="${catEsc(catNomDlc(x).toLowerCase())} ${catEsc((x.contenus || []).map(c => (lib[c] || c).toLowerCase()).join(' '))}"><th scope="row">${catEsc(catNomDlc(x))}</th><td>${(x.contenus || []).map(c => `<span class="cat-pastille">${catEsc(lib[c] || c)}</span>`).join(' ') || '<span class="muted">Non précisé</span>'}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Aucun DLC installé.</p>';
  const filtre = catEl('catDlcFiltre');
  if (filtre) filtre.oninput = () => {
    const q = filtre.value.trim().toLowerCase(); let n = 0;
    catEl('catDlcLignes').querySelectorAll('tr').forEach(tr => { tr.hidden = !!q && !tr.dataset.nom.includes(q); if (!tr.hidden) n++; });
    catEtat('catDlcCompte', !q ? '' : n ? `${new Intl.NumberFormat('fr-FR').format(n)} DLC sur ${d.dlc.length} (nom ou ce qu’il apporte).` : 'Aucun DLC ne correspond à cette recherche.');
  };
}

/* ---------- Camions et Remorques : un modèle, ses accessoires et ses livrées ---------- */
async function catRenderModeles(view){
  const pre = view === 'catalogue-camions' ? 'catCam' : 'catRem', g = cat.jeu, sel = catEl(pre + 'Modele');
  if (!catDispo()) { sel.innerHTML = ''; sel.disabled = true; catEl(pre + 'Fiche').innerHTML = ''; catEtat(pre + 'Etat', 'Le catalogue se lit dans les fichiers du jeu : disponible dans l’application installée.'); return; }
  if (!cat.vehicules[g]) {
    sel.disabled = true;
    catEtat(pre + 'Etat', 'Lecture des modèles du jeu…');
    try { cat.vehicules[g] = await catAppel('vehicules', g); }
    catch (e) { if (cat.jeu === g) catEtat(pre + 'Etat', `${e.message} Vérifie le dossier du jeu dans Paramètres du jeu → Jeu & plugin.`, true); return; }
  }
  if (cat.jeu !== g) return;
  const liste = cat.vehicules[g].vehicules.filter(v => v.groupe === CAT_GROUPE[view]);
  const compte = {}; liste.forEach(v => { compte[v.nom] = (compte[v.nom] || 0) + 1; });
  sel.innerHTML = `<option value="">Choisis un modèle</option>` + liste.map(v => `<option value="${catEsc(v.id)}">${catEsc(compte[v.nom] > 1 ? `${v.nom} (${v.id.split('/')[1]})` : v.nom)}</option>`).join('');
  sel.disabled = false;
  sel.value = cat.choix[view] || '';
  if (!sel.value) { catEl(pre + 'Fiche').innerHTML = ''; catEtat(pre + 'Etat', `${catPluriel(liste.length, 'modèle')} dans ${catNomJeu(g)}.${catIllisibles(cat.vehicules[g].illisibles)}`); return; }
  catRenderFiche(view);
}

async function catRenderFiche(view){
  const pre = view === 'catalogue-camions' ? 'catCam' : 'catRem', g = cat.jeu, id = catEl(pre + 'Modele').value, fiche = catEl(pre + 'Fiche');
  cat.choix[view] = id;
  if (!id) { fiche.innerHTML = ''; return; }
  const cle = `${g}|${id}`;
  if (!cat.fiches[cle]) {
    fiche.innerHTML = '';
    catEtat(pre + 'Etat', 'Lecture des accessoires et des livrées de ce modèle… La première fois, cela peut prendre quelques secondes.');
    try {
      const [a, l] = await Promise.all([catAppel('accessoires', g, id), catAppel('livrees', g, id)]);
      if (!cat.dlc[g]) cat.dlc[g] = await catAppel('dlc', g).catch(() => null);
      cat.fiches[cle] = { a, l };
    }
    catch (e) { if (catEl(pre + 'Modele').value === id && cat.jeu === g) catEtat(pre + 'Etat', e.message, true); return; }
  }
  if (catEl(pre + 'Modele').value !== id || cat.jeu !== g) return;
  const { a, l } = cat.fiches[cle];
  const acc = a.accessoires.filter(x => x.propose), groupes = catGrouperLivrees(l.livrees);
  const nom = catEl(pre + 'Modele').selectedOptions[0].textContent;
  catEtat(pre + 'Etat', `${nom} : ${catPluriel(groupes.length, 'livrée')}, ${catPluriel(acc.length, 'accessoire')}.${catIllisibles([...a.illisibles, ...l.illisibles])}`);
  const parEmplacement = {}, noms = a.nomsEmplacements || {};
  acc.forEach(x => { (parEmplacement[x.emplacement] = parEmplacement[x.emplacement] || []).push(x); });
  // livrées d'abord : c'est ce que cherche le designer de livrée (parcours du 11 décembre)
  fiche.innerHTML = `
    <div class="cat-actions"><button type="button" class="btn primary" id="${pre}Atelier">Ouvrir dans l’Atelier livrée</button></div>
    <section class="panel" aria-labelledby="${pre}LivTitre">
      <h2 id="${pre}LivTitre">Livrées</h2>
      <p class="muted">Les peintures que le jeu vend pour ce modèle. Choisis-en une pour voir ses couleurs et ce qu’un mod peut remplacer.</p>
      <div class="cat-filtres">
        <label class="field cat-filtre" for="${pre}Filtre">Chercher une livrée<input id="${pre}Filtre" type="search" autocomplete="off"></label>
        <label class="cat-case"><input type="checkbox" id="${pre}Libres"> Seulement celles où je choisis les couleurs de carrosserie</label>
      </div>
      <p class="cat-etat" id="${pre}Compte" role="status"></p>
      <div class="fr-tab-wrap"><table class="fr-table cat-table"><caption class="sr-only">Livrées de ${catEsc(nom)}</caption><thead><tr><th scope="col">Livrée</th><th scope="col">Façon de peindre</th><th scope="col">Couleurs de carrosserie à choisir</th><th scope="col" class="cat-num">Prix</th><th scope="col">Vient de</th></tr></thead>
      <tbody id="${pre}Livrees">${groupes.map((gr, i) => `<tr data-nom="${catEsc((gr.nom || '').toLowerCase())}" data-libres="${gr.libres}"><th scope="row"><button type="button" class="cat-lien" data-i="${i}" aria-expanded="false">${catEsc(gr.nom)}</button></th><td>${catEsc(catModes(gr.x))}</td><td>${gr.libres || 'Aucune'}</td><td class="cat-prix cat-num">${catPrix(gr.x.prix)}</td><td>${catEsc(CAT_SOURCE(gr.x.source))}</td></tr>`).join('')}</tbody></table></div>
    </section>
    <section class="panel" aria-labelledby="${pre}AccTitre">
      <h2 id="${pre}AccTitre">Accessoires</h2>
      <p class="muted">Ce que le garage du jeu propose pour ce modèle, rangé par emplacement. « Peint » : la couleur se règle dans le jeu.</p>
      ${Object.keys(parEmplacement).sort((x, y) => (noms[x] || x).localeCompare(noms[y] || y, 'fr')).map(e => `<details class="cat-groupe"><summary>${catEsc(noms[e] || e)} <span class="muted">(${parEmplacement[e].length})</span></summary>
        <div class="fr-tab-wrap"><table class="fr-table cat-table"><caption class="sr-only">${catEsc(noms[e] || e)}</caption><thead><tr><th scope="col">Accessoire</th><th scope="col" class="cat-num">Prix</th><th scope="col" class="cat-num">Niveau</th><th scope="col">Peint</th><th scope="col">Vient de</th></tr></thead>
        <tbody>${parEmplacement[e].map(x => `<tr><th scope="row">${catEsc(x.nom)}</th><td class="cat-prix cat-num">${catPrix(x.prix)}</td><td class="cat-num">${catEsc(x.niveau ?? '—')}</td><td>${x.peint ? 'Oui' : 'Non'}</td><td>${catEsc(CAT_SOURCE(x.source))}</td></tr>`).join('')}</tbody></table></div></details>`).join('') || '<p class="muted">Aucun accessoire.</p>'}
    </section>`;
  catEl(pre + 'Atelier').onclick = () => catVersAtelier(id);
  const filtrer = () => {
    const q = catEl(pre + 'Filtre').value.trim().toLowerCase(), libres = catEl(pre + 'Libres').checked;
    let n = 0;
    catEl(pre + 'Livrees').querySelectorAll('tr[data-nom]').forEach(tr => {
      tr.hidden = (!!q && !tr.dataset.nom.includes(q)) || (libres && tr.dataset.libres === '0');
      if (!tr.hidden) n++;
      const d = tr.nextElementSibling; if (d && d.classList.contains('cat-detail-ligne')) d.hidden = tr.hidden;
    });
    catEtat(pre + 'Compte', !(q || libres) ? '' : n ? `${catPluriel(n, 'livrée')} sur ${groupes.length}.` : 'Aucune livrée ne correspond.');
  };
  catEl(pre + 'Filtre').oninput = filtrer;
  catEl(pre + 'Libres').onchange = filtrer;
  catEl(pre + 'Livrees').onclick = e => { const b = e.target.closest('.cat-lien'); if (b) catDetailLivree(b, groupes[+b.dataset.i]); };
}

const catModes = x => (x.modes || []).map(m => CAT_MODES[m] || m).join(', ') || 'Couleur unie';

/* Une livrée par nom : le jeu en définit une par cabine (même nom, mêmes réglages) */
function catGrouperLivrees(livrees){
  const parCle = new Map();
  livrees.forEach(x => {
    const cle = [x.nom || x.id, x.prix, (x.modes || []).join('+'), x.source].join('|');
    if (!parCle.has(cle)) parCle.set(cle, { nom: x.nom || x.id, x, variantes: [], libres: (x.couleurs || []).filter(c => CAT_CARROSSERIE.includes(c.role) && c.verrouillee === false).length });
    parCle.get(cle).variantes.push(x);
  });
  return [...parCle.values()];
}

/* Détail sous la ligne choisie (un seul ouvert) */
function catDetailLivree(bouton, gr){
  if (!gr) return;
  const tr = bouton.closest('tr'), corps = tr.parentElement, deja = tr.nextElementSibling && tr.nextElementSibling.classList.contains('cat-detail-ligne');
  corps.querySelectorAll('.cat-detail-ligne').forEach(d => d.remove());
  corps.querySelectorAll('.cat-lien[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (deja) return;
  const x = gr.x;
  const ligneCouleur = c => {
    const libre = c.verrouillee === false, donnee = c.verrouillee === true || libre, hex = donnee ? catHex(c.valeur) : null;
    const etat = libre ? `à choisir dans le jeu${hex ? ` (par défaut ${hex})` : ''}` : c.verrouillee === true ? `imposée${hex ? ` : ${hex}` : ''}` : 'imposée par la peinture';
    return `<li>${hex ? `<span class="cat-teinte" style="background:${hex}" aria-hidden="true"></span>` : ''}${catEsc(CAT_ROLES[c.role] || c.role)} : ${etat}</li>`;
  };
  const carrosserie = (x.couleurs || []).filter(c => CAT_CARROSSERIE.includes(c.role)).map(ligneCouleur).join('');
  const effets = (x.couleurs || []).filter(c => !CAT_CARROSSERIE.includes(c.role)).map(ligneCouleur).join('');
  const couleurs = (carrosserie ? `<li class="cat-sous-titre">Carrosserie</li>${carrosserie}` : '') + (effets ? `<li class="cat-sous-titre">Effet métallisé</li>${effets}` : '');
  const fichiers = [...new Set(gr.variantes.flatMap(v => [(v.remplacableParMod || {}).definition, ...((v.remplacableParMod || {}).textures || [])]).filter(Boolean))];
  const tailles = [...new Set(fichiers.map(f => (f.match(/size_(\d+x\d+)/) || [])[1]).filter(Boolean))];
  const detailId = 'catDetail' + bouton.dataset.i;   // le focus reste sur le bouton (modèle « disclosure »)
  const ligne = document.createElement('tr');
  ligne.className = 'cat-detail-ligne';
  ligne.innerHTML = `<td colspan="5"><div class="cat-detail" id="${detailId}">
    <h3>${catEsc(gr.nom)}</h3>
    <p>Façon de peindre : ${catEsc(catModes(x))}${x.dUsine ? ' · livrée d’usine' : ''}${x.niveau ? ` · niveau ${catEsc(x.niveau)}` : ''}${gr.variantes.length > 1 ? ` · ${catPluriel(gr.variantes.length, 'version')} selon la cabine` : ''}.</p>
    ${couleurs ? `<ul class="cat-couleurs">${couleurs}</ul>` : '<p class="muted">Aucune couleur réglable.</p>'}
    ${tailles.length ? `<p>Tailles des textures : ${tailles.map(catEsc).join(', ')} pixels.</p>` : ''}
    <details class="cat-groupe"><summary>Pour un mod : ${catPluriel(fichiers.length, 'fichier')} à remplacer</summary>
      <p class="muted">Un mod remplace cette livrée en posant un fichier au même chemin dans le jeu. L’Atelier livrée le fait pour toi.</p>
      <ul class="cat-fichiers">${fichiers.map(f => `<li><code>${catEsc(f)}</code></li>`).join('')}</ul></details>
  </div></td>`;
  tr.after(ligne);
  bouton.setAttribute('aria-expanded', 'true');
  bouton.setAttribute('aria-controls', detailId);
}

/* « Ouvrir dans l'Atelier livrée » : le même jeu et le même modèle y sont choisis (livree.js lit livree.voulu) */
function catVersAtelier(id){
  const sel = document.querySelector('#v-catalogue-camions:not(.hidden) select, #v-catalogue-remorques:not(.hidden) select');
  if (typeof livree !== 'undefined') { livree.jeu = cat.jeu; livree.voulu = id.split('/')[1]; livree.vouluNom = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : ''; }
  go('livree');
  const titre = document.getElementById('livreeTitre'); if (titre) titre.focus();   // la section du bouton est masquée : le focus suit
}

['catCam', 'catRem'].forEach(pre => {
  const view = pre === 'catCam' ? 'catalogue-camions' : 'catalogue-remorques';
  // au clavier, chaque flèche change le modèle : lecture après un court arrêt (pas une lecture par modèle traversé)
  let attente = 0;
  catEl(pre + 'Modele').onchange = () => { clearTimeout(attente); attente = setTimeout(() => catRenderFiche(view), 300); };
});
