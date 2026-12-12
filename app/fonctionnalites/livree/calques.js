/* Atelier livrée — lot C de la coquille (feuille de route de la 1.2, 11 décembre 2026) : panneaux Calques, Fond et contour,
   Propriétés (transformation) et Historique reliés au moteur de dessin (dessin.js, diamond/fonctionnalites/atelier-dessin).
   REFERENTIEL-UI.md § 18.5. Présentation d'après la maquette v2 (consigne VALIDÉE) :
   - Calques : opacité et fusion de l'objet choisi ; arbre du dessin (template du jeu en tête, verrouillé, jamais exporté ;
     calques, groupes et objets du moteur ; la livrée importée en bas) ; œil, cadenas, replier ; choisir une ligne = sélection
     de la toile (Ctrl + clic : ajouter) ; renommer (F2, double-clic) ; monter / descendre (boutons, Alt + ↑ ↓, glisser) ;
     nouveau calque, dupliquer, grouper, dissocier, supprimer.
   - Lot C bis (demande de Charles du 12 décembre, maquette VALIDÉE : « Oui, code-la ») : lignes comme dans VectorCraft : œil,
     cadenas, barre de la couleur du calque, vignette, nom, rond à droite (sélectionner l'objet, ou tout ce que contient le
     calque) ; recherche et filtre en haut ; nombre de calques et actions en bas.
   - Fond et contour : fond, contour, épaisseur du contour, opacité de la sélection (sinon : les prochains objets).
   - Propriétés : X, Y, L, H et rotation de la sélection.
   - Historique : les étapes du moteur, de la plus ancienne à la plus récente ; clic ou Entrée pour revenir à une étape.
   Rien n'est envoyé hors du mode Dessin : un message dit quoi faire (§ 18.7). */

/* Modes de fusion : nom du moteur → nom affiché (celui des logiciels de dessin en français) */
const CALQUES_FUSIONS = [['Normal', 'Normal'], ['Darken', 'Obscurcir'], ['Multiply', 'Produit'], ['Color Burn', 'Densité couleur +'], ['Lighten', 'Éclaircir'],
  ['Screen', 'Superposition'], ['Color Dodge', 'Densité couleur -'], ['Overlay', 'Incrustation'], ['Soft Light', 'Lumière tamisée'], ['Hard Light', 'Lumière crue'],
  ['Difference', 'Différence'], ['Exclusion', 'Exclusion'], ['Hue', 'Teinte'], ['Saturation', 'Saturation'], ['Color', 'Couleur'], ['Luminosity', 'Luminosité']];
const CALQUES_OEIL = ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM3 3l18 18'];
// Fermé : corps plein, anse fermée ; ouvert : contour seul, anse basculée sur le côté
const CALQUES_CADENAS_CORPS = 'M6 11h12v9H6z';
const CALQUES_CADENAS = ['M8 11V8a4 4 0 018 0v3', 'M4 11h12v9H4zM13 11V8a4 4 0 018 0v2'];
// focus : ligne qui porte les arrêts de tabulation ; ligne : ligne choisie dans le panneau quand rien n'est sélectionné sur la toile
// (un calque, un objet masqué ou verrouillé). La ligne surlignée est toujours celle que visent Monter, Descendre et Supprimer
const calques = { replies: new Set(), focus: null, ligne: null, renomme: null, glisse: null, geste: false, attente: false, signature: '', choisis: '', modeleCache: false, recherche: '', filtre: 'tout' };
/* Couleur de repère d'un calque (comme dans les logiciels de dessin) : une donnée, pas l'interface ; tirée de son identifiant, elle ne change pas */
const CALQUES_COULEURS = ['#4F8DFF', '#38B76C', '#F2A33A', '#E0566F', '#A06BE0', '#2BB8C4', '#C9B037', '#B07A4B'];
const CALQUES_FILTRES = [['tout', 'Tout'], ['Calque', 'Calques'], ['Groupe', 'Groupes'], ['Texte', 'Textes'], ['Image', 'Images'], ['forme', 'Formes'], ['masque', 'Masqués'], ['verrou', 'Verrouillés']];
const calquesTrie = () => calques.filtre !== 'tout' || !!calques.recherche;
const calquesPret = () => typeof dessinActif === 'function' && dessinActif();
const CALQUES_HORS_DESSIN = 'Le dessin se modifie en mode Dessin, sur une pièce affichée : choisis le mode Dessin (touche 1) et une pièce.';

/* ---------- Échanges avec le moteur ---------- */
/* Appel du pont (livree.dessinObjet, dessinRanger, dessinChoisir, dessinHistorique) dans la file du dessin ;
   nom : clé du message de refus (DESSIN_REFUS de dessin.js) ; puis(r) : après la réponse, annonce lui-même le résultat */
function calquesAppel(appel, arg, nom, puis){
  if (!calquesPret()) { atelierMessage(CALQUES_HORS_DESSIN); calquesRendre(true); return; }
  const ligne = calques.ligne;   // un rendu avant la réponse l'oublie si la toile a encore une sélection
  dessinEnvoyer(async () => {
    const r = await window.tel.livree[appel](arg).catch(e => ({ ok: false, error: e.message }));
    await dessinReponse(r, true, nom, !!puis);
    if (ligne != null && calques.ligne == null && dessin.etat && !dessin.etat.selection) { calques.ligne = ligne; calquesRendre(); }
    if (!r || !r.ok) calquesRendre(true);   // un champ refusé revient à sa valeur
    if (puis) puis(r);
  });
}

/* ---------- Lignes du panneau Calques ---------- */
/* Tout ce qui peut être choisi dans la ligne l'est (rond plein) : ni les masqués ni les verrouillés ne comptent */
function calquesPlein(n){
  if (n.sorte !== 'Calque') return !!n.choisi;
  const l = (n.enfants || []).filter(x => x.visible && !x.verrou && (x.sorte !== 'Calque' || (x.enfants || []).length));
  return l.length > 0 && l.every(calquesPlein);
}
function calquesLignes(){
  const t = livreeTemplateChoisi(), e = calquesPret() ? dessin.etat : null;
  if (!t) return null;
  const imp = livree.livrees.get(t.fichier), l = [];
  l.push({ cle: 'modele', nom: 'Template du jeu', detail: 'toujours au-dessus · jamais exporté', fixe: true, visible: !calques.modeleCache, verrou: true, niveau: 0 });
  if (e && Array.isArray(e.arbre)) {
    if (e.selection || !calquesNoeud(calques.ligne)) calques.ligne = null;
    const parcourir = (liste, niveau, dans, repere) => liste.forEach(n => {
      const couleurRepere = niveau ? repere : CALQUES_COULEURS[n.id % CALQUES_COULEURS.length];
      const enfants = Array.isArray(n.enfants) && n.enfants.length;
      l.push({ cle: String(n.id), id: n.id, nom: n.nom, sorte: n.sorte, calque: n.sorte === 'Calque', visible: n.visible, verrou: n.verrou, choisi: e.selection ? n.choisi : n.id === calques.ligne, fond: n.fond, contour: n.contour, epaisseur: n.epaisseur, actif: n.sorte === 'Calque' && e.calqueActif === n.id, niveau, enfants: !!enfants, dans, repere: couleurRepere, tout: calquesPlein(n) });
      if (enfants && (calquesTrie() || !calques.replies.has(n.id))) parcourir(n.enfants, niveau + 1, n.nom, couleurRepere);
    });
    parcourir(e.arbre, 0);
  } else if (typeof dessinDispo === 'function' && dessinDispo()) l.push({ cle: 'info', info: atelier.mode === 'dessin' ? 'Dessin : ouverture de la pièce…' : 'Dessin : ses calques se modifient en mode Dessin (touche 1).' });
  l.push({ cle: 'livree', nom: imp ? 'Ma livrée' : 'Pas encore de livrée', detail: imp ? imp.nom : '« Importer ma livrée… » dans la barre contextuelle ou le menu Fichier.', fixe: true, sans: true, niveau: 0 });
  return l;
}
/* Recherche et filtre : les lignes qui répondent, avec le calque et les groupes qui les contiennent (en retrait : « autour ») */
const calquesSimple = (t) => String(t).toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function calquesFiltrer(lignes){
  if (!lignes || !calquesTrie() || !lignes.some(l => l.id != null)) return { lignes, trouves: null };   // dessin pas ouvert : son message reste
  const mot = calquesSimple(calques.recherche), f = calques.filtre;
  const sorte = (l) => f === 'tout' || (f === 'masque' ? !l.visible : f === 'verrou' ? l.verrou : f === 'forme' ? !!l.fond && l.sorte !== 'Texte' : f === 'Groupe' ? l.sorte.startsWith('Groupe') : l.sorte === f);
  const garde = new Set(), autour = [];
  let trouves = 0;
  lignes.forEach((l, i) => {
    if (l.id == null) return;
    autour.length = l.niveau; autour[l.niveau] = i;
    if (!sorte(l) || !calquesSimple(l.nom + ' ' + l.sorte).includes(mot)) return;
    trouves++; autour.forEach(j => garde.add(j));
  });
  const r = lignes.filter((l, i) => garde.has(i));
  return { lignes: r.length ? r : [{ cle: 'info', info: 'Aucune ligne ne correspond.' }], trouves };
}
/* Ligne qui contient celle-ci (calque ou groupe) ; null : un calque du premier niveau */
function calquesParent(id){
  const e = dessin.etat; if (!e || !e.arbre) return null;
  const chercher = (liste, parent) => { for (const n of liste) { if (n.id === id) return { parent }; const r = Array.isArray(n.enfants) && chercher(n.enfants, n); if (r) return r; } return null; };
  const r = chercher(e.arbre, null);
  return r && r.parent;
}
/* Frères d'une ligne du moteur (même parent), du dessus vers le dessous */
function calquesFreres(id){
  const e = dessin.etat; if (!e || !e.arbre) return null;
  let r = null;
  const chercher = (liste) => liste.some(n => { if (n.id === id) { r = liste; return true; } return Array.isArray(n.enfants) && chercher(n.enfants); });
  chercher(e.arbre);
  return r;
}
const calquesNoeud = (id) => { const f = calquesFreres(id); return f && f.find(n => n.id === id); };
const calquesSvg = (d, plein) => `<svg aria-hidden="true" focusable="false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${plein ? `<path fill="currentColor" d="${plein}"/>` : ''}<path d="${d}"/></svg>`;
/* Défile la liste seule (jamais la colonne des panneaux) jusqu'à montrer cet élément */
function calquesMontrer(liste, el){
  const a = liste.getBoundingClientRect(), b = el.getBoundingClientRect();
  if (b.top < a.top) liste.scrollTop -= a.top - b.top; else if (b.bottom > a.bottom) liste.scrollTop += b.bottom - a.bottom;
}
const calquesFocus = (b) => { b.focus({ preventScroll: true }); calquesMontrer(atEl('atelierCalques'), b); };
const CALQUES_VIGNETTES = { Calque: 'M3 6h6l2 2h10v11H3z', Groupe: 'M4 4h10v10H4zM10 10h10v10H10z', Image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01', modele: 'M3 7h11v8H3zM14 10h4l3 3v2h-7', livree: 'M12 16V4M7 9l5-5 5 5M4 20h16', Texte: 'M5 6h14M12 6v13M9 19h6' };
/* Vignette d'une ligne : un objet montre ses couleurs (intérieur = fond, anneau = contour ; barrée : pas de fond) ; un calque, un
   groupe, un texte, une image : une icône. Les couleurs sont posées par le script (calquesCouleurs), pas par un attribut style (CSP) */
function calquesPeint(l){
  const ic = l.fixe ? CALQUES_VIGNETTES[l.cle] : CALQUES_VIGNETTES[l.sorte] || (l.fond ? null : CALQUES_VIGNETTES.Groupe);
  if (ic) return `<span class="at-calque-vignette" aria-hidden="true" data-peint>${calquesSvg(ic)}</span>`;
  const hex = (p) => /^#[0-9a-f]{6}$/i.test(p) ? p : null, c = l.epaisseur > 0 && hex(l.contour);
  return `<span class="at-calque-peinture${l.fond === 'aucune' ? ' at-aucune' : hex(l.fond) ? '' : ' at-degrade'}" aria-hidden="true" data-peint data-fond="${hex(l.fond) || ''}" data-contour="${c || ''}"></span>`;
}
function calquesCouleurs(ul){
  ul.querySelectorAll('.at-calque-peinture').forEach(p => { p.style.background = p.dataset.fond; p.style.boxShadow = p.dataset.contour ? `inset 0 0 0 3px ${p.dataset.contour}` : ''; });
  ul.querySelectorAll('[data-repere]').forEach(b => { b.style.background = b.dataset.repere; });
  ul.querySelectorAll('[data-niveau]').forEach(li => li.style.setProperty('--niveau', li.dataset.niveau));
}

/* Rendu de tout ce qui dépend de l'état du dessin (appelé par atelierMaj à chaque réponse du moteur) ;
   force : refaire même si rien n'a changé (champ refusé à remettre à sa valeur) */
function calquesRendre(force){
  if (!atEl('atelierCalques')) return;
  const toutes = calquesLignes(), e = calquesPret() ? dessin.etat : null, { lignes, trouves } = calquesFiltrer(toutes);
  const n = (toutes || []).filter(l => l.calque).length, nb = atEl('atelierCalquesNombre');
  const compte = trouves != null ? `${trouves} résultat${trouves > 1 ? 's' : ''}` : n ? `${n} calque${n > 1 ? 's' : ''}` : '';
  if (nb.textContent !== compte) nb.textContent = compte;   // zone annoncée : réécrite seulement si elle change
  const sig = JSON.stringify([lignes, calques.focus, calques.renomme, e && e.arbreCoupe]);
  // Un geste en cours (clic, glisser, nom en cours de saisie) garde la liste telle quelle : elle est refaite à la fin
  if (calquesOccupee()) calques.attente = true;
  else if (force || sig !== calques.signature) {
    calques.attente = false; calques.signature = sig; calquesRendreListe(lignes);
    // Autre sélection (toile ou liste) : sa ligne en vue dans la liste
    const choisis = (lignes || []).filter(l => l.choisi).map(l => l.cle).join();
    if (choisis !== calques.choisis) { calques.choisis = choisis; const li = atEl('atelierCalques').querySelector('.at-calque.on'); if (li && li.offsetParent) calquesMontrer(atEl('atelierCalques'), li); }
  }
  calquesRendreReglages(e, force);
  calquesRendreAspect(e, force);
  calquesRendreTransfo(e, force);
}
const calquesOccupee = () => calques.geste || calques.glisse != null || (calques.renomme != null && !!atEl('atelierCalques').querySelector('[data-renommer]'));
function calquesFinGeste(){ calques.geste = false; if (calques.attente && !calquesOccupee()) calquesRendre(true); }
function calquesRendreListe(lignes){
  const ul = atEl('atelierCalques'), dedans = ul.contains(document.activeElement) ? document.activeElement : null;
  const garde = dedans ? { cle: dedans.closest('[data-ligne]') && dedans.closest('[data-ligne]').dataset.ligne, sorte: ['data-oeil', 'data-cadenas', 'data-nom', 'data-rond'].find(a => dedans.hasAttribute(a)) } : null;
  if (!lignes) { ul.innerHTML = '<li class="at-calque-info"><span>Aucun calque</span><small>Prépare un véhicule et choisis une pièce.</small></li>'; return; }
  const actives = lignes.filter(l => !l.info);
  // Ligne qui porte les arrêts de tabulation : la dernière choisie au clavier ou à la souris, sinon la première choisie, sinon le template
  if (actives.length && !actives.some(l => l.cle === calques.focus)) calques.focus = (actives.find(l => l.choisi && !l.fixe) || actives[0]).cle;
  ul.innerHTML = lignes.map(l => {
    if (l.info) return `<li class="at-calque-info"><small>${atEsc(l.info)}</small></li>`;
    const tab = l.cle === calques.focus ? 0 : -1, nom = atEsc(l.nom), plie = !calquesTrie() && calques.replies.has(l.id);   // recherche ou filtre : tout est déplié
    const oeil = l.sans ? '<span class="at-calque-case" aria-hidden="true"></span>'
      : `<button type="button" class="at-calque-b" data-oeil aria-pressed="${l.visible}" aria-label="Visible : ${nom}" title="${l.visible ? 'Masquer' : 'Afficher'}${l.cle === 'modele' ? ' le template à l’écran' : ''}" tabindex="${tab}">${calquesSvg(CALQUES_OEIL[l.visible ? 0 : 1])}</button>`;
    const cadenas = l.sans ? '<span class="at-calque-case" aria-hidden="true"></span>'
      : `<button type="button" class="at-calque-b${l.verrou ? ' at-calque-verrou' : ''}" data-cadenas aria-pressed="${l.verrou}" aria-label="Verrouillé : ${nom}${l.fixe ? ' (toujours)' : ''}"${l.fixe ? ' aria-disabled="true"' : ''} title="${l.fixe ? 'Toujours verrouillé' : l.verrou ? 'Déverrouiller' : 'Verrouiller'}" tabindex="${tab}">${calquesSvg(CALQUES_CADENAS[l.verrou ? 0 : 1], l.verrou && CALQUES_CADENAS_CORPS)}</button>`;
    const plier = l.enfants ? `<button type="button" class="at-calque-plier" data-plier aria-expanded="${!plie}" aria-label="Contenu de ${nom}" title="${plie ? 'Déplier' : 'Replier'}" tabindex="-1"><span aria-hidden="true">${plie ? '▸' : '▾'}</span></button>` : '<span class="at-calque-feuille" aria-hidden="true"></span>';
    const barre = `<span class="at-calque-barre" aria-hidden="true"${l.repere ? ` data-repere="${l.repere}"` : ''}></span>`;
    const rond = l.fixe ? ''
      : `<button type="button" class="at-calque-b at-calque-rond" data-rond aria-pressed="${!!l.tout}" aria-label="${l.calque ? 'Sélectionner tout ce que contient' : 'Sélectionner'} ${nom}" title="${l.calque ? 'Sélectionner tout ce que contient ce calque' : 'Sélectionner sur la toile (Ctrl : ajouter)'}" tabindex="${tab}"><span aria-hidden="true"></span></button>`;
    // Sorte sous le nom, sauf si le nom la répète déjà (« Rectangle »)
    const detail = l.fixe ? l.detail : [l.calque ? (l.actif || l.nom.startsWith(l.sorte) ? '' : l.sorte) : l.nom !== l.sorte ? l.sorte : '', l.actif ? 'calque actif' : ''].filter(Boolean).join(' · ');
    // Dit au lecteur d'écran ce que montrent le retrait, l'œil, le cadenas et la pastille
    const dit = l.fixe ? '' : [l.dans ? `dans « ${l.dans} »` : '', l.visible ? '' : 'masqué', l.verrou ? 'verrouillé' : '', l.fond ? `fond ${calquesPeinture(l.fond)}` : '', l.fond && l.epaisseur > 0 && l.contour !== 'aucune' ? `contour ${calquesPeinture(l.contour)}` : ''].filter(Boolean).map(x => ', ' + x).join('');
    const titre = calques.renomme === l.cle
      ? `<input type="text" class="at-calque-champ" data-renommer value="${nom}" aria-label="Nouveau nom de « ${nom} »" maxlength="120" spellcheck="false" autocomplete="off">`
      : `<button type="button" class="at-calque-nom" data-nom title="${nom}${detail ? ` — ${atEsc(detail)}` : ''}" aria-pressed="${!!l.choisi}"${l.enfants ? ` aria-expanded="${!plie}"` : ''} tabindex="${tab}"><span class="at-calque-titre">${nom}</span>${detail ? `<small>${atEsc(detail)}</small>` : ''}${dit ? `<span class="sr-only">${atEsc(dit)}</span>` : ''}</button>`;
    return `<li class="at-calque${l.choisi ? ' on' : ''}${l.visible === false ? ' at-calque-masque' : ''}" data-ligne="${atEsc(l.cle)}"${l.fixe ? '' : ' draggable="true"'} data-niveau="${l.niveau || 0}">${oeil}${cadenas}${barre}${plier}${calquesPeint(l)}${titre}${rond}</li>`;
  }).join('') + (calquesPret() && dessin.etat && dessin.etat.arbreCoupe ? '<li class="at-calque-info"><small>Liste coupée : le dessin a plus de 2000 lignes.</small></li>' : '');
  calquesCouleurs(ul);
  const champ = ul.querySelector('[data-renommer]');
  if (champ) { calquesFocus(champ); champ.select(); return; }
  if (garde && garde.cle) { const li = ul.querySelector(`[data-ligne="${CSS.escape(garde.cle)}"]`); const b = li && (li.querySelector(`[${garde.sorte}]`) || li.querySelector('[data-nom]')); if (b) calquesFocus(b); else { const n = ul.querySelector('[data-nom][tabindex="0"]'); if (n) calquesFocus(n); } }
}
/* Opacité et fusion de l'objet choisi (en tête du panneau Calques) */
function calquesRendreReglages(e, force){
  const op = atEl('atelierCalqueOpacite'), fu = atEl('atelierCalqueFusion'); if (!op) return;
  if (!fu.options.length) fu.innerHTML = '<option value="" disabled hidden>—</option>' + CALQUES_FUSIONS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  const a = e && e.selection ? e.aspect : null;
  if (document.activeElement !== op || force) op.value = a && a.opacite != null ? String(a.opacite) : '';
  op.placeholder = '—';
  if (document.activeElement !== fu || force) fu.value = (a && a.fusion) || '';   // rien de choisi, ou modes différents : vide
}
/* Peinture affichée : #hex, aucune, autre (dégradé, motif), mixte (différente selon les objets choisis), null (image) */
function calquesPeinture(p){ return p == null ? '—' : { aucune: 'aucun', autre: 'dégradé ou motif', mixte: 'selon les objets' }[p] || p.toUpperCase(); }
function calquesPastille(b, p){
  const hex = /^#[0-9a-f]{6}$/i.test(p || '') ? p.toUpperCase() : null;
  b.dataset.couleur = hex || ''; b.style.background = hex || '';
  // Barrée : seulement « aucun » ; « ? » : couleurs différentes selon les objets ; dégradé ou motif : dégradé neutre
  b.classList.toggle('at-aucune', p === 'aucune'); b.classList.toggle('at-mixte', p === 'mixte'); b.classList.toggle('at-degrade', p === 'autre');
}
function calquesRendreAspect(e, force){
  const titre = atEl('atelierAspectTitre'); if (!titre) return;
  const a = e && e.selection ? e.aspect : null;
  const n = e ? e.selection : 0;
  if (a) titre.textContent = `${a.sorte}${a.nom !== a.sorte ? ' · ' + a.nom : ''}${n > 1 ? ` (et ${n - 1} autre${n > 2 ? 's' : ''} objet${n > 2 ? 's' : ''})` : ''}`;
  else { const r = typeof dessinRaisonCouleur === 'function' ? dessinRaisonCouleur() : null; titre.textContent = r ? `Prochains objets (${r.court})` : 'Prochains objets'; }
  const fond = a ? a.fond : e ? (e.fond || 'aucune') : (typeof couleurValeur === 'function' ? couleurValeur('fond') : '#FFFFFF');
  const contour = a ? a.contour : e ? (e.contour || 'aucune') : (typeof couleurValeur === 'function' ? couleurValeur('contour') : '#1E3A5F');
  calquesPastille(atEl('atelierAspectFond'), fond); calquesPastille(atEl('atelierAspectContour'), contour);
  atEl('atelierAspectFondVal').textContent = calquesPeinture(fond); atEl('atelierAspectContourVal').textContent = calquesPeinture(contour);
  ['Fond', 'Contour'].forEach(q => { const v = atEl(`atelierAspect${q}Val`); v.title = v.textContent; });   // texte complet s'il est coupé
  const ep = atEl('atelierAspectEpaisseur'), op = atEl('atelierAspectOpacite');
  const epV = a ? a.epaisseur : e ? e.epaisseur : null;
  if (document.activeElement !== ep || force) ep.value = epV == null ? '' : String(Math.round(epV * 100) / 100);
  if (document.activeElement !== op || force) op.value = a && a.opacite != null ? String(a.opacite) : '';
  op.placeholder = '—';
}
function calquesRendreTransfo(e, force){
  const g = atEl('atelierTransfo'), titre = atEl('atelierTransfoTitre'); if (!g) return;
  const a = e && e.selection ? e.aspect : null, c = e && e.cadre;
  g.hidden = !(a && c);
  if (!e) titre.textContent = 'La sélection se règle en mode Dessin, sur une pièce.';
  else if (!a || !c) titre.textContent = 'Aucune sélection : choisis un objet sur la toile ou dans Calques.';
  else titre.textContent = `${a.sorte}${a.nom !== a.sorte ? ' · ' + a.nom : ''}${e.selection > 1 ? ` (et ${e.selection - 1} autre${e.selection > 2 ? 's' : ''})` : ''}`;
  if (!a || !c) return;
  const val = { x: c[0], y: c[1], largeur: c[2], hauteur: c[3], rotation: a.rotation || 0 };
  g.querySelectorAll('[data-transfo]').forEach(i => { if (document.activeElement !== i || force) i.value = String(i.dataset.transfo === 'rotation' ? Math.round(val.rotation * 10) / 10 : Math.round(val[i.dataset.transfo])); });
}

/* ---------- Gestes du panneau Calques ---------- */
function calquesChoisir(cle, ajouter){
  calques.focus = cle;
  if (cle === 'modele' || cle === 'livree') { calquesRendre(true); return; }
  const id = Number(cle), n = calquesNoeud(id);
  calques.ligne = ajouter ? null : id;
  calquesAppel('dessinChoisir', { id, ajouter: !!ajouter }, 'choisir', (r) => {
    if (r && r.ok && !r.data.refus && n) announce(n.sorte === 'Calque' ? `« ${n.nom} » : calque actif, les prochains objets y vont.` : `« ${n.nom} » ${!ajouter ? 'choisi' : (calquesNoeud(id) || {}).choisi ? 'ajouté à la sélection' : 'retiré de la sélection'} : ${r.data.etat.selection} objet${r.data.etat.selection > 1 ? 's' : ''} sélectionné${r.data.etat.selection > 1 ? 's' : ''}.`);
  });
}
function calquesFiltre(k){
  const fi = atEl('atelierCalquesFiltre'), f = CALQUES_FILTRES.find(x => x[0] === k);
  calques.filtre = k; fi.classList.toggle('on', k !== 'tout');
  fi.setAttribute('aria-label', k === 'tout' ? 'Filtrer les calques' : `Filtrer les calques : ${f[1]}`); fi.title = fi.getAttribute('aria-label');
}
function calquesToutMontrer(){ atEl('atelierCalquesRecherche').value = ''; calques.recherche = ''; calquesFiltre('tout'); calquesRendre(true); }
/* Rond à droite : l'objet, ou tout ce que contient le calque, choisi sur la toile */
function calquesRond(cle, ajouter){
  const n = calquesNoeud(Number(cle)); if (!n) return;
  calques.focus = cle; calques.ligne = ajouter ? null : n.id;
  calquesAppel('dessinChoisir', { id: n.id, ajouter: !!ajouter, contenu: true }, n.sorte === 'Calque' ? 'contenu' : 'choisir', (r) => {
    if (r && r.ok && !r.data.refus) { const s = r.data.etat.selection; announce(`« ${n.nom} » : ${s} objet${s > 1 ? 's' : ''} sélectionné${s > 1 ? 's' : ''}.`); }
  });
}
function calquesOeil(cle){
  if (cle === 'modele') {
    calques.modeleCache = !calques.modeleCache;
    atEl('livreeImg').classList.toggle('at-modele-cache', calques.modeleCache);
    calquesRendre(true);
    announce(calques.modeleCache ? 'Template du jeu masqué à l’écran (il n’est jamais exporté).' : 'Template du jeu affiché.');
    return;
  }
  const n = calquesNoeud(Number(cle)); if (!n) return;
  calques.focus = cle; calques.ligne = n.id;
  calquesAppel('dessinObjet', { id: n.id, champ: 'visible', valeur: !n.visible }, 'objet');
}
function calquesCadenas(cle){
  if (cle === 'modele') { atelierMessage('Le template du jeu reste toujours verrouillé : il guide le dessin et n’est jamais exporté.'); return; }
  const n = calquesNoeud(Number(cle)); if (!n) return;
  calques.focus = cle; calques.ligne = n.id;
  calquesAppel('dessinObjet', { id: n.id, champ: 'verrou', valeur: !n.verrou }, 'objet', (r) => {
    if (r && r.ok && !r.data.refus) atelierMessage(n.verrou ? `« ${n.nom} » déverrouillé.` : `« ${n.nom} » verrouillé : ne se choisit plus et ne se modifie plus. Son cadenas le déverrouille.`);
  });
}
function calquesPlier(cle){
  const id = Number(cle); if (!Number.isFinite(id)) return;
  if (calquesTrie()) { atelierMessage('Pendant une recherche ou un filtre, tout est déplié.'); return; }
  if (calques.replies.has(id)) calques.replies.delete(id); else calques.replies.add(id);
  calques.focus = cle;
  calquesRendre(true);
}
/* Monter (sens -1) ou descendre (+1) une ligne parmi ses frères. Référence des boutons : la sélection de la toile (la ligne où
   l'on est si elle en fait partie, sinon la première), sinon la ligne choisie dans le panneau ; au clavier : la ligne où l'on est */
function calquesReference(){
  const e = dessin.etat; if (!e || !e.arbre) return null;
  const f = Number(calques.focus), l = (calquesLignes() || []).filter(x => x.choisi && x.id != null);
  return e.selection && l.length ? (l.find(x => x.id === f) || l[0]).id : calquesTrie() && !calquesFiltrer(calquesLignes()).lignes.some(x => x.id === calques.ligne) ? null : calques.ligne;   // jamais une ligne que la recherche cache
}
function calquesMonter(sens, ligne){
  if (!calquesPret()) { atelierMessage(CALQUES_HORS_DESSIN); return; }
  if (calquesTrie()) { atelierMessage('Efface la recherche ou le filtre pour déplacer une ligne : sa place dépend aussi des lignes cachées.'); return; }
  const id = ligne != null ? ligne : calquesReference();
  if (id == null) { atelierMessage('Choisis d’abord une ligne dans Calques (ou un objet sur la toile), puis recommence.'); return; }
  const f = calquesFreres(id), i = f.findIndex(n => n.id === id), n = f[i], avant = calquesParent(id);
  let cible = f[i + sens], place = sens < 0 ? 'dessus' : 'dessous';
  // Au bord de son groupe : il en sort ; au bord de son calque : il passe dans le calque voisin (comme au glisser)
  if (!cible && avant && (calquesParent(avant.id) || n.sorte === 'Calque')) cible = avant;
  else if (!cible && avant) {
    const l = dessin.etat.arbre, v = l[l.findIndex(x => x.id === avant.id) + sens], dedans = v && v.enfants && v.enfants.length;
    if (dedans) { cible = sens < 0 ? v.enfants[v.enfants.length - 1] : v.enfants[0]; place = sens < 0 ? 'dessous' : 'dessus'; }
    else if (v) { cible = v; place = 'dans'; }
  }
  if (!cible) { atelierMessage(`« ${n.nom} » est déjà tout en ${sens < 0 ? 'haut' : 'bas'} du dessin.`); return; }
  calques.focus = String(id);
  calquesAppel('dessinRanger', { id, cible: cible.id, place }, 'ranger', (r) => { if (r && r.ok && !r.data.refus) calquesDirePlace(n, avant, `« ${n.nom} » ${sens < 0 ? 'monté' : 'descendu'}.`); });
}
/* Place annoncée après un rangement : le calque ou le groupe où la ligne vient d'entrer (déplié), sinon la phrase habituelle */
function calquesDirePlace(n, avant, phrase){
  const p = calquesParent(n.id);
  if (!p || (avant && p.id === avant.id)) { announce(phrase); return; }
  if (calques.replies.delete(p.id)) calquesRendre(true);
  announce(`« ${n.nom} » placé dans « ${p.nom} ».`);
}
function calquesRenommer(cle){
  if (!calquesNoeud(Number(cle))) return;
  calques.renomme = cle; calques.focus = cle;
  calquesRendre(true);
}
function calquesFinRenommer(valider){
  const cle = calques.renomme; if (cle == null) return;
  const i = atEl('atelierCalques').querySelector('[data-renommer]'), n = calquesNoeud(Number(cle));
  const nom = i ? i.value.trim() : '';
  calques.renomme = null;
  if (!valider || !n || !nom || nom === n.nom) { calquesRendre(true); const b = atEl('atelierCalques').querySelector(`[data-ligne="${CSS.escape(cle)}"] [data-nom]`); if (b) calquesFocus(b); if (valider && !nom) atelierMessage('Écris un nom.'); return; }
  calquesRendre(true);
  const b = atEl('atelierCalques').querySelector(`[data-ligne="${CSS.escape(cle)}"] [data-nom]`); if (b) calquesFocus(b);
  calquesAppel('dessinObjet', { id: n.id, champ: 'nom', valeur: nom }, 'objet');
}
function calquesSupprimer(){
  if (!calquesPret()) { atelierMessage(CALQUES_HORS_DESSIN); return; }
  if (dessin.etat.selection) { dessinCommande('supprimer'); return; }
  const id = calquesReference(), n = calquesNoeud(id);
  if (!n) { atelierMessage('Choisis d’abord une ligne dans Calques (ou un objet sur la toile), puis recommence.'); return; }
  calquesAppel('dessinObjet', { id, champ: 'supprimer', valeur: true }, 'supprimer', (r) => { if (r && r.ok && !r.data.refus) announce(`« ${n.nom} » supprimé. Ctrl + Z pour l’annuler.`); });
}
/* Ligne voisine au clavier (flèches, Début, Fin) : le focus va sur son nom */
function calquesAller(li, j){
  const l = [...atEl('atelierCalques').querySelectorAll('li[data-ligne]')];
  const k = j === 'debut' ? 0 : j === 'fin' ? l.length - 1 : l.indexOf(li) + j;
  const c = l[Math.max(0, Math.min(l.length - 1, k))]; if (!c) return;
  calques.focus = c.dataset.ligne;
  l.forEach(x => x.querySelectorAll('[data-oeil], [data-cadenas], [data-nom], [data-rond]').forEach(b => { b.tabIndex = x === c ? 0 : -1; }));
  calquesFocus(c.querySelector('[data-nom]'));
}

/* ---------- Historique : les étapes du moteur (appelé par atelierRendreHisto quand le dessin est ouvert) ---------- */
function histoRendre(ol, e){
  // Rien de nouveau (survol de la toile, valeur changée) : ni la liste, ni le focus, ni le défilement ne bougent
  const sig = JSON.stringify([e.cle, e.annuler, e.retablir, e.annulerPlus]);
  if (ol.dataset.etapes === sig) return;
  const dedans = ol.contains(document.activeElement);
  const faites = e.annuler.slice().reverse();
  const lignes = [...(e.annulerPlus ? [] : [{ nom: 'Ouverture de la pièce', pas: -faites.length }]),
    ...faites.map((n, i) => ({ nom: n, pas: i + 1 - faites.length })), ...e.retablir.map((n, i) => ({ nom: n, pas: i + 1, annulee: true }))];
  ol.innerHTML = lignes.map(l => `<li><button type="button" class="at-histo-pas${l.annulee ? ' at-histo-annulee' : ''}" data-pas="${l.pas}" aria-current="${l.pas === 0 ? 'step' : 'false'}" tabindex="${l.pas === 0 ? 0 : -1}"><span>${atEsc(l.nom)}</span>${l.annulee ? '<small>annulée</small>' : l.pas === 0 ? '<small>état actuel</small>' : ''}</button></li>`).join('');
  ol.dataset.etapes = sig;
  const c = ol.querySelector('[aria-current="step"]');
  if (c && dedans) c.focus({ preventScroll: true });
  histoMontrer();
}
/* L'étape actuelle en vue dans la liste (aussi quand l'onglet Historique s'ouvre : espace-atelier.js) */
function histoMontrer(){
  const ol = atEl('atelierHistorique'), c = ol && ol.querySelector('[aria-current="step"]');
  if (c && ol.clientHeight) calquesMontrer(ol, c);
}
function histoAller(pas){
  if (!pas) return;
  calquesAppel('dessinHistorique', pas, 'historique', (r) => { if (r && r.ok) { const e = r.data.etat; announce(e.annuler.length ? `Retour à l’étape « ${e.annuler[0]} ».` : 'Retour à l’ouverture de la pièce.'); } });
}

/* ---------- Branchement ---------- */
(function calquesBrancher(){
  const ul = atEl('atelierCalques'); if (!ul) return;
  const cleDe = (x) => { const li = x.closest('[data-ligne]'); return li && li.dataset.ligne; };
  ul.addEventListener('click', e => {
    const cle = cleDe(e.target); if (cle == null) return;
    if (e.target.closest('[data-oeil]')) calquesOeil(cle);
    else if (e.target.closest('[data-cadenas]')) calquesCadenas(cle);
    else if (e.target.closest('[data-plier]')) calquesPlier(cle);
    else if (e.target.closest('[data-rond]')) calquesRond(cle, e.ctrlKey || e.metaKey);
    else if (e.target.closest('[data-nom], [data-peint]')) calquesChoisir(cle, e.ctrlKey || e.metaKey);
  });
  // Geste en cours : du bouton enfoncé à son relâchement (après le clic), ou à la fin du glisser
  ul.addEventListener('pointerdown', () => { calques.geste = true; calques.glisse = null; });
  ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => { if (calques.geste) setTimeout(calquesFinGeste, 0); }));
  ul.addEventListener('dblclick', e => { const cle = cleDe(e.target); if (cle != null && e.target.closest('[data-nom]') && cle !== 'modele' && cle !== 'livree') calquesRenommer(cle); });
  ul.addEventListener('keydown', e => {
    if (e.target.matches('[data-renommer]')) {
      if (e.key === 'Enter') { e.preventDefault(); calquesFinRenommer(true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); calquesFinRenommer(false); }
      e.stopPropagation();   // les raccourcis de l'atelier n'agissent pas pendant la saisie du nom
      return;
    }
    const li = e.target.closest('li[data-ligne]'); if (!li) return;
    const cle = li.dataset.ligne, id = Number(cle);
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); if (Number.isFinite(id)) { calques.focus = cle; calquesMonter(e.key === 'ArrowUp' ? -1 : 1, id); } else atelierMessage('Le template du jeu et ta livrée restent à leur place.'); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const j = { ArrowDown: 1, ArrowUp: -1, Home: 'debut', End: 'fin' }[e.key];
    if (j !== undefined) { e.preventDefault(); calquesAller(li, j); return; }
    if (e.key === 'F2' && Number.isFinite(id)) { e.preventDefault(); calquesRenommer(cle); return; }
    const n = Number.isFinite(id) && calquesNoeud(id);
    if (n && Array.isArray(n.enfants) && n.enfants.length && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      if ((e.key === 'ArrowLeft') !== calques.replies.has(id)) calquesPlier(cle);
    }
  });
  ul.addEventListener('focusout', e => { if (e.target.matches('[data-renommer]') && calques.renomme != null) calquesFinRenommer(true); });
  // Glisser une ligne au-dessus ou au-dessous d'une autre (même effet qu'Alt + ↑ ↓ ou les boutons)
  ul.addEventListener('dragstart', e => {
    const cle = cleDe(e.target); if (cle == null || !Number.isFinite(Number(cle)) || !calquesPret()) { e.preventDefault(); return; }
    calques.glisse = Number(cle); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', cle);
  });
  const nettoyer = () => ul.querySelectorAll('.at-depot-dessus, .at-depot-dessous').forEach(x => x.classList.remove('at-depot-dessus', 'at-depot-dessous'));
  ul.addEventListener('dragover', e => {
    const li = e.target.closest('li[data-ligne]'); if (calques.glisse == null || !li || !Number.isFinite(Number(li.dataset.ligne)) || Number(li.dataset.ligne) === calques.glisse) return;
    e.preventDefault(); nettoyer();
    const r = li.getBoundingClientRect();
    li.classList.add(e.clientY < r.top + r.height / 2 ? 'at-depot-dessus' : 'at-depot-dessous');
  });
  ul.addEventListener('dragleave', e => { if (!ul.contains(e.relatedTarget)) nettoyer(); });
  ul.addEventListener('drop', e => {
    const li = e.target.closest('li[data-ligne]'), id = calques.glisse; nettoyer();
    if (id == null || !li || !Number.isFinite(Number(li.dataset.ligne)) || Number(li.dataset.ligne) === id) return;
    e.preventDefault();
    const r = li.getBoundingClientRect(), place = e.clientY < r.top + r.height / 2 ? 'dessus' : 'dessous', n = calquesNoeud(id), c = calquesNoeud(Number(li.dataset.ligne)), avant = calquesParent(id);
    calques.focus = String(id);
    calquesAppel('dessinRanger', { id, cible: Number(li.dataset.ligne), place }, 'ranger', (rep) => { if (rep && rep.ok && !rep.data.refus && n && c) calquesDirePlace(n, avant, `« ${n.nom} » placé ${place === 'dessus' ? 'au-dessus' : 'au-dessous'} de « ${c.nom} ».`); });
  });
  ul.addEventListener('dragend', () => { nettoyer(); calques.glisse = null; calquesFinGeste(); });
  // Recherche et filtre
  const ch = atEl('atelierCalquesRecherche');
  ch.addEventListener('input', () => { calques.recherche = ch.value.trim(); calquesRendre(); });
  ch.addEventListener('keydown', e => { if (e.key === 'Escape' && ch.value) { e.preventDefault(); e.stopPropagation(); ch.value = ''; calques.recherche = ''; calquesRendre(); } });
  atelierBrancherMenu(atEl('atelierCalquesFiltre'), atEl('atelierCalquesFiltreMenu'), () => CALQUES_FILTRES.map(([k, nom]) => ({ nom, radio: true, coche: () => calques.filtre === k, action: () => { calquesFiltre(k); calquesRendre(true); } })), null);
  // Actions des calques (barre d'outils : un seul arrêt de tabulation)
  const barre = atEl('atelierCalquesActions');
  atelierItinerant(barre, false);
  barre.addEventListener('click', e => {
    const b = e.target.closest('[data-calques]'); if (!b) return;
    const a = b.dataset.calques;
    if (a === 'monter' || a === 'descendre') calquesMonter(a === 'monter' ? -1 : 1);
    else if (a === 'supprimer') calquesSupprimer();
    else if (a === 'nouveau' && calquesTrie()) { calquesToutMontrer(); dessinCommande('nouveau-calque'); }   // sinon le nouveau calque serait caché
    else dessinCommande({ nouveau: 'nouveau-calque', dupliquer: 'dupliquer', grouper: 'grouper', dissocier: 'dissocier' }[a]);
  });
  // Opacité et fusion (Calques), épaisseur et opacité (Fond et contour) : la sélection
  const nombre = (i, min, max, texte) => { const v = Number(String(i.value).replace(',', '.')); if (String(i.value).trim() === '' || !Number.isFinite(v) || v < min || v > max) { atelierMessage(texte); calquesRendre(true); return null; } return v; };
  const opacite = (i) => { const v = nombre(i, 0, 100, 'L’opacité va de 0 à 100 %.'); if (v != null) calquesAppel('dessinObjet', { champ: 'opacite', valeur: v }, 'objet'); };
  atEl('atelierCalqueOpacite').addEventListener('change', e => opacite(e.target));
  atEl('atelierAspectOpacite').addEventListener('change', e => opacite(e.target));
  atEl('atelierCalqueFusion').addEventListener('change', e => calquesAppel('dessinObjet', { champ: 'fusion', valeur: e.target.value }, 'objet'));
  atEl('atelierAspectEpaisseur').addEventListener('change', e => { const v = nombre(e.target, 0, 1000, 'L’épaisseur du contour va de 0 à 1000 px.'); if (v == null) return;
    const a = calquesPret() && dessin.etat.selection ? dessin.etat.aspect : null;
    if (a && a.contour === 'aucune' && v > 0) atelierMessage('Cet objet n’a pas de contour : choisis d’abord sa couleur (pastille Contour), puis son épaisseur.');
    calquesAppel('dessinObjet', { champ: 'epaisseur', valeur: v }, 'objet'); });
  // Fond et contour : la pastille amène le panneau Couleur sur ce proxy ; « Aucun » retire le fond ou le contour
  const aspect = atEl('atelierPanAspect');
  aspect.addEventListener('click', e => {
    const p = e.target.closest('[data-aspect]'); if (p && typeof couleurAmener === 'function') { couleurAmener(p.dataset.aspect); return; }
    const a = e.target.closest('[data-aspect-aucun]'); if (a && typeof couleurAucune === 'function') couleurAucune(a.dataset.aspectAucun);
  });
  // Propriétés : X, Y, L, H, rotation de la sélection
  atEl('atelierTransfo').addEventListener('change', e => {
    const i = e.target.closest('[data-transfo]'); if (!i) return;
    const champ = i.dataset.transfo, rot = champ === 'rotation';
    const v = nombre(i, rot ? -360 : -65536, rot ? 360 : 65536, rot ? 'Écris un angle de -360 à 360 degrés.' : 'Écris un nombre de pixels, par exemple 120.');
    if (v == null) return;
    if (!calquesPret()) { atelierMessage(CALQUES_HORS_DESSIN); calquesRendre(true); return; }
    dessinEnvoyer(async () => {
      const r = await window.tel.livree.dessinCadre(champ, v).catch(er => ({ ok: false, error: er.message }));
      if (!r.ok) { atelierMessage(r.error); calquesRendre(true); return; }
      await dessinReponse(r, true);
    });
  });
  // Historique : clic ou Entrée sur une étape ; flèches, Début, Fin d'une étape à l'autre (un seul arrêt de tabulation)
  const ol = atEl('atelierHistorique');
  ol.addEventListener('click', e => { const b = e.target.closest('[data-pas]'); if (b) histoAller(Number(b.dataset.pas)); });
  ol.addEventListener('keydown', e => {
    const b = e.target.closest('[data-pas]'); if (!b) return;
    const l = [...ol.querySelectorAll('[data-pas]')], i = l.indexOf(b);
    const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const c = l[Math.max(0, Math.min(l.length - 1, j))];
    l.forEach(x => { x.tabIndex = x === c ? 0 : -1; }); c.focus();
  });
  calquesRendre(true);
})();
