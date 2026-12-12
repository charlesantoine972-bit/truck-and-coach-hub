/* Espace « Catalogue du jeu » (Bloc 4, lot 4.5b) : DLC installés, Camions, Remorques.
   Modèles du jeu (ce que le jeu vend), pas les véhicules de la partie du joueur.
   Données : window.tel.catalogue.* (lecture seule des archives du jeu, CONTRAT-NOYAU.md) ; catOuvrir est appelée par go()
   (commun/navigation.js). Exception au Gel de l'existant décidée par Charles le 11 décembre : une entrée de plus dans la
   liste des espaces ; aucun espace existant n'est modifié. */

/* ---------- Images du jeu (emplacements A, B, C : « Oui, A B C », Charles, 11 décembre) ----------
   Lues à l'exécution dans le jeu du joueur par window.tel.catalogue.image (PNG, jamais copié dans l'appli). Partagées avec
   l'Atelier livrée (livree.js, panneau-config3d.js). L'affichage n'attend jamais : imgJeu rend tout de suite un élément
   masqué (ou un emplacement réservé de taille fixe, page DLC), remplacé par l'image quand elle est prête ; image absente ou
   illisible : il reste masqué (l'affichage actuel ne change pas).
   Toutes ces images accompagnent un nom écrit à côté : décoratives (alt="" ou aria-hidden). Masques du jeu (logos,
   icônes des emplacements et des catégories) : couches R / V / B recolorées par mask-image avec les couleurs de l'appli
   (R : couleur du texte autour ; V et B : la même, atténuée), jamais l'orange du jeu (accent réservé aux actions). */
const IMG_JEU = { cache: new Map(), couches: new WeakMap(), file: [], enCours: 0 };
const imgJeuDispo = () => !!(window.tel && window.tel.catalogue && window.tel.catalogue.image);
/* Image `chemin` du jeu `jeu` : promesse de {src, masque, largeur, hauteur} ou null (une seule lecture par image, deux à la fois).
   `garde` (facultatif) : la lecture est abandonnée si elle renvoie faux au moment de partir (page quittée, autre jeu).
   Un refus du noyau (jeu introuvable, dossier non réglé…) n'est pas gardé : l'image sera redemandée la prochaine fois. */
function imgJeuLire(jeu, chemin, garde){
  if (!imgJeuDispo() || !chemin) return Promise.resolve(null);
  const cle = `${jeu}|${chemin}`;
  if (!IMG_JEU.cache.has(cle)) {
    if (IMG_JEU.cache.size > 4000) IMG_JEU.cache.clear();
    IMG_JEU.cache.set(cle, new Promise(fini => { IMG_JEU.file.push({ cle, jeu, chemin, garde, fini }); imgJeuSuivante(); }));
  }
  return IMG_JEU.cache.get(cle);
}
function imgJeuSuivante(){
  while (IMG_JEU.enCours < 2 && IMG_JEU.file.length) {
    const { cle, jeu, chemin, garde, fini } = IMG_JEU.file.shift();
    if (garde && !garde()) { IMG_JEU.cache.delete(cle); fini(null); continue; }
    IMG_JEU.enCours++;
    window.tel.catalogue.image(jeu, chemin).then(r => {
      if (!r || !r.ok) { IMG_JEU.cache.delete(cle); return null; }
      return r.data && r.data.src ? r.data : null;
    }, () => { IMG_JEU.cache.delete(cle); return null; })
      .then(fini).finally(() => { IMG_JEU.enCours--; imgJeuSuivante(); });
  }
}
/* File vidée (page quittée, autre jeu) : les lectures pas encore parties sont abandonnées, sans rien garder */
function imgJeuVider(){
  IMG_JEU.file.splice(0).forEach(x => { IMG_JEU.cache.delete(x.cle); x.fini(null); });
}
/* Couches d'un masque (canaux R, V, B) en images blanches dont l'alpha est la couche ; null pour une couche vide.
   Calculées une fois par image. */
function imgJeuCouches(image){
  if (!IMG_JEU.couches.has(image)) IMG_JEU.couches.set(image, (async () => {
    const i = new Image();
    i.src = image.src;
    await i.decode();
    const c = document.createElement('canvas');
    c.width = i.naturalWidth; c.height = i.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height);
    return [0, 1, 2].map(k => {
      const o = x.createImageData(c.width, c.height);
      let plein = false;
      for (let p = 0; p < d.data.length; p += 4) {
        const a = d.data[p + k];
        o.data[p] = o.data[p + 1] = o.data[p + 2] = 255; o.data[p + 3] = a;
        if (a) plein = true;
      }
      if (!plein) return null;
      x.putImageData(o, 0, 0);
      return c.toDataURL('image/png');
    });
  })());
  return IMG_JEU.couches.get(image);
}
const imgJeuCadre = (classe) => {
  const e = document.createElement('span');
  e.className = `img-jeu ${classe || ''}`;
  e.setAttribute('aria-hidden', 'true');
  return e;
};
/* Élément prêt (image décodée, masque recoloré) de l'image `chemin` (texte ou promesse de texte), ou null */
async function imgJeuPret(jeu, chemin, classe, garde){
  try {
    const image = await imgJeuLire(jeu, await chemin, garde);
    if (!image) return null;
    const e = imgJeuCadre(classe);
    if (!image.masque) {
      const img = document.createElement('img');
      img.alt = ''; img.src = image.src;
      await img.decode().catch(() => {});
      e.append(img);
    } else {
      const couches = await imgJeuCouches(image);
      e.append(...couches.map((u, k) => {
        if (!u) return null;
        const s = document.createElement('span');
        s.className = `img-jeu-couche img-jeu-couche-${k + 1}`;
        s.style.maskImage = s.style.webkitMaskImage = `url("${u}")`;
        return s;
      }).filter(Boolean));
      e.classList.add('img-jeu-masque');
    }
    return e;
  } catch { return null; }
}
/* Élément de l'image `chemin` (classe de taille `classe`, voir catalogue.css), rendu tout de suite et remplacé par l'image
   quand elle est prête. Sans `reserve` : masqué (ne prend aucune place), et le reste si le jeu n'a pas l'image.
   Avec `reserve` : emplacement vide de taille fixe, déjà à sa place. */
function imgJeu(jeu, chemin, classe, { reserve = false, garde } = {}){
  const e = imgJeuCadre(classe);
  e.hidden = !reserve;
  imgJeuPret(jeu, chemin, classe, garde).then(x => { if (x) e.replaceWith(x); });
  return e;
}
/* Chemin de l'icône d'un accessoire (champ `icone` de catalogue.accessoires), ou null */
function imgJeuAccessoire(icone){
  if (!icone || typeof icone !== 'string') return null;
  const c = icone.startsWith('/') ? icone.slice(1) : `material/ui/accessory/${icone}`;
  return /^material\/ui\/accessory\/[a-z0-9_.\/-]+$/.test(c) && !c.includes('..') ? c : null;
}
/* Chemin du logo de la marque d'un véhicule (`scania.s_2016`, catégorie truck, bus ou trailer_owned), ou null */
function imgJeuLogo(categorie, id){
  const marque = String(id || '').split('.')[0];
  const dossier = { truck: 'brand_logo', bus: 'bus_brand_logo', trailer_owned: 'trailer_brand_logo' }[categorie];
  return dossier && /^[a-z0-9_]+$/.test(marque) ? `material/ui/${dossier}/${marque}` : null;
}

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
  if (cat.jeu !== catJeu()) { cat.jeu = catJeu(); cat.choix = { 'catalogue-camions': '', 'catalogue-remorques': '' }; imgJeuVider(); }
  if (view !== 'catalogue-dlc') imgJeuVider();   // images de la page DLC pas encore parties : abandonnées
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
  catEtat('catDlcEtat', d.dlc.length ? `${catPluriel(d.dlc.length, 'DLC installé')} dans ${catNomJeu(g)}.${catIllisibles(d.illisibles)}` : catIllisibles(d.illisibles).trim());
  corps.innerHTML = d.dlc.length ? `<label class="field cat-filtre" for="catDlcFiltre">Chercher un DLC<input id="catDlcFiltre" type="search" autocomplete="off"></label><p class="cat-etat" id="catDlcCompte" role="status"></p><div class="fr-tab-wrap"><table class="fr-table cat-table"><caption class="sr-only">DLC installés et ce qu’ils apportent</caption>
    <thead><tr><th scope="col">DLC</th><th scope="col">Apporte</th></tr></thead><tbody id="catDlcLignes">${d.dlc.map(x => `<tr data-fichier="${catEsc(x.fichier)}" data-nom="${catEsc(catNomDlc(x).toLowerCase())} ${catEsc((x.contenus || []).map(c => (lib[c] || c).toLowerCase()).join(' '))}"><th scope="row">${catEsc(catNomDlc(x))}</th><td>${(x.contenus || []).map(c => `<span class="cat-pastille" data-contenu="${catEsc(c)}">${catEsc(lib[c] || c)}</span>`).join(' ') || '<span class="muted">Non précisé</span>'}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Aucun DLC installé.</p>';
  catImagesDlc(g);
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
      <tbody id="${pre}Livrees">${groupes.map((gr, i) => `<tr data-nom="${catEsc((gr.nom || '').toLowerCase())}" data-libres="${gr.libres}"><th scope="row"><button type="button" class="cat-lien" data-i="${i}" aria-expanded="false">${catEsc(gr.nom)}</button></th><td>${catEsc(catModes(gr.x))}</td><td>${gr.libres || 'Aucune'}</td><td class="cat-prix cat-num">${catPrix(gr.x.prix)}</td><td>${catEsc(CAT_SOURCE(gr.x.source))}</td></tr>`).join('')}${groupes.length ? '' : '<tr><td colspan="5" class="muted">Le jeu ne vend aucune livrée pour ce modèle.</td></tr>'}</tbody></table></div>
    </section>
    <section class="panel" aria-labelledby="${pre}AccTitre">
      <h2 id="${pre}AccTitre">Accessoires</h2>
      <p class="muted">Ce que le garage du jeu propose pour ce modèle, rangé par emplacement. « Peint » : la couleur se règle dans le jeu.</p>
      ${Object.keys(parEmplacement).sort((x, y) => (noms[x] || x).localeCompare(noms[y] || y, 'fr')).map(e => `<details class="cat-groupe"><summary>${catEsc(noms[e] || e)} <span class="muted">(${parEmplacement[e].length})</span></summary>
        <div class="fr-tab-wrap"><table class="fr-table cat-table"><caption class="sr-only">${catEsc(noms[e] || e)}</caption><thead><tr><th scope="col">Accessoire</th><th scope="col" class="cat-num">Prix</th><th scope="col" class="cat-num">Niveau</th><th scope="col">Peint</th><th scope="col">Vient de</th></tr></thead>
        <tbody>${parEmplacement[e].map(x => `<tr data-icone="${catEsc(x.icone || '')}"><th scope="row">${catEsc(x.nom)}</th><td class="cat-prix cat-num">${catPrix(x.prix)}</td><td class="cat-num">${catEsc(x.niveau ?? '—')}</td><td>${x.peint ? 'Oui' : 'Non'}</td><td>${catEsc(CAT_SOURCE(x.source))}</td></tr>`).join('')}</tbody></table></div></details>`).join('') || '<p class="muted">Aucun accessoire.</p>'}
    </section>`;
  catEl(pre + 'Atelier').onclick = () => catVersAtelier(id);
  // icônes du jeu des accessoires : lues à l'ouverture d'un emplacement (pas des centaines d'un coup), posées en arrivant
  fiche.querySelectorAll('details.cat-groupe').forEach(d => d.addEventListener('toggle', () => {
    if (!d.open || d.dataset.icones) return;
    d.dataset.icones = '1';
    d.querySelectorAll('tr[data-icone]').forEach(tr => { const c = imgJeuAccessoire(tr.dataset.icone); if (c) tr.firstElementChild.prepend(imgJeu(g, c, 'img-jeu-acc')); });
  }));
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

/* Images du jeu de la page DLC : pastille et bannière de chaque DLC, icône de chaque genre (catégories du jeu) */
const CAT_ICONES_GENRES = { vehicules: 'vehicles', remorques: 'trailer', carte: 'map', cargaisons: 'cargo', accessoires: 'accessories', peintures: 'paint_jobs' };
async function catImagesDlc(g){
  const lignes = catEl('catDlcLignes');
  if (!lignes || !imgJeuDispo()) return;
  // lectures abandonnées si la page DLC est quittée ou le jeu changé
  const garde = () => cat.jeu === g && !catEl('v-catalogue-dlc').classList.contains('hidden');
  // une seule image d'abord : si le jeu en donne, la place de toutes est réservée d'un coup (rien ne saute ensuite) ;
  // sinon rien n'est réservé et la page reste comme avant
  const essai = await imgJeuLire(g, 'material/ui/dlc_browser/all', garde);
  if (!essai || catEl('catDlcLignes') !== lignes || !garde()) return;
  const options = { reserve: true, garde };
  lignes.querySelectorAll('tr[data-fichier]').forEach(tr => {
    const f = tr.dataset.fichier, th = tr.firstElementChild;
    if (!/^[a-z0-9_]+$/.test(f)) return;
    th.prepend(imgJeu(g, `material/ui/packages/${f}`, 'img-jeu-pastille', options));
    th.append(imgJeu(g, `material/ui/dlc/${f}`, 'img-jeu-banniere', options));
  });
  lignes.querySelectorAll('.cat-pastille[data-contenu]').forEach(p => {
    const c = CAT_ICONES_GENRES[p.dataset.contenu];
    if (c) p.prepend(imgJeu(g, `material/ui/dlc_browser/${c}`, 'img-jeu-ic', options));
  });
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
  const couleurs = (carrosserie ? `<li class="cat-sous-titre" role="presentation">Carrosserie</li>${carrosserie}` : '') + (effets ? `<li class="cat-sous-titre" role="presentation">Effet métallisé</li>${effets}` : '');
  const fichiers = [...new Set(gr.variantes.flatMap(v => [(v.remplacableParMod || {}).definition, ...((v.remplacableParMod || {}).textures || [])]).filter(Boolean))];
  const tailles = [...new Set(fichiers.map(f => (f.match(/size_(\d+x\d+)/) || [])[1]).filter(Boolean))];
  const detailId = corps.id + 'Detail' + bouton.dataset.i;   // le focus reste sur le bouton (modèle « disclosure »)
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
