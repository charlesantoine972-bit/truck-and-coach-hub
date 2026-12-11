/* Atelier livrée — lot C de la coquille (feuille de route de la 1.2, 11 décembre 2026) : panneaux Calques, Fond et contour,
   Propriétés (transformation) et Historique reliés au moteur de dessin (dessin.js, diamond/fonctionnalites/atelier-dessin).
   REFERENTIEL-UI.md § 18.5. Présentation d'après la maquette v2 (consigne VALIDÉE) :
   - Calques : opacité et fusion de l'objet choisi ; arbre du dessin (template du jeu en tête, verrouillé, jamais exporté ;
     calques, groupes et objets du moteur ; la livrée importée en bas) ; œil, cadenas, replier ; choisir une ligne = sélection
     de la toile (Ctrl + clic : ajouter) ; renommer (F2, double-clic) ; monter / descendre (boutons, Alt + ↑ ↓, glisser) ;
     nouveau calque, dupliquer, grouper, dissocier, supprimer.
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
const CALQUES_CADENAS = ['M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', 'M4 11h12v9H4zM13 11V8a4 4 0 018 0v2'];
// focus : ligne qui porte les arrêts de tabulation ; ligne : ligne choisie dans le panneau quand rien n'est sélectionné sur la toile
// (un calque, un objet masqué ou verrouillé). La ligne surlignée est toujours celle que visent Monter, Descendre et Supprimer
const calques = { replies: new Set(), focus: null, ligne: null, renomme: null, glisse: null, geste: false, attente: false, signature: '', modeleCache: false };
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
function calquesLignes(){
  const t = livreeTemplateChoisi(), e = calquesPret() ? dessin.etat : null;
  if (!t) return null;
  const imp = livree.livrees.get(t.fichier), l = [];
  l.push({ cle: 'modele', nom: 'Template du jeu', detail: 'toujours au-dessus · jamais exporté', fixe: true, visible: !calques.modeleCache, verrou: true, niveau: 0 });
  if (e && Array.isArray(e.arbre)) {
    if (e.selection || !calquesNoeud(calques.ligne)) calques.ligne = null;
    const choisie = calques.ligne != null ? calques.ligne : e.calqueActif;
    const parcourir = (liste, niveau) => liste.forEach(n => {
      const enfants = Array.isArray(n.enfants) && n.enfants.length;
      l.push({ cle: String(n.id), id: n.id, nom: n.nom, sorte: n.sorte, calque: n.sorte === 'Calque', visible: n.visible, verrou: n.verrou, choisi: e.selection ? n.choisi : n.id === choisie, actif: n.sorte === 'Calque' && e.calqueActif === n.id, niveau, enfants: !!enfants, parent: niveau });
      if (enfants && !calques.replies.has(n.id)) parcourir(n.enfants, niveau + 1);
    });
    parcourir(e.arbre, 0);
  } else if (typeof dessinDispo === 'function' && dessinDispo()) l.push({ cle: 'info', info: atelier.mode === 'dessin' ? 'Dessin : ouverture de la pièce…' : 'Dessin : ses calques se modifient en mode Dessin (touche 1).' });
  l.push({ cle: 'livree', nom: imp ? 'Ma livrée' : 'Pas encore de livrée', detail: imp ? imp.nom : '« Importer ma livrée… » dans la barre contextuelle ou le menu Fichier.', fixe: true, sans: true, niveau: 0 });
  return l;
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
const calquesSvg = (d, plein) => `<svg${plein ? ' class="at-plein"' : ''} aria-hidden="true" focusable="false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/* Rendu de tout ce qui dépend de l'état du dessin (appelé par atelierMaj à chaque réponse du moteur) ;
   force : refaire même si rien n'a changé (champ refusé à remettre à sa valeur) */
function calquesRendre(force){
  if (!atEl('atelierCalques')) return;
  const lignes = calquesLignes(), e = calquesPret() ? dessin.etat : null;
  const sig = JSON.stringify([lignes, calques.focus, calques.renomme, e && e.arbreCoupe]);
  // Un geste en cours (clic, glisser, nom en cours de saisie) garde la liste telle quelle : elle est refaite à la fin
  if (calquesOccupee()) calques.attente = true;
  else if (force || sig !== calques.signature) { calques.attente = false; calques.signature = sig; calquesRendreListe(lignes); }
  calquesRendreReglages(e, force);
  calquesRendreAspect(e, force);
  calquesRendreTransfo(e, force);
}
const calquesOccupee = () => calques.geste || calques.glisse != null || (calques.renomme != null && !!atEl('atelierCalques').querySelector('[data-renommer]'));
function calquesFinGeste(){ calques.geste = false; if (calques.attente && !calquesOccupee()) calquesRendre(true); }
function calquesRendreListe(lignes){
  const ul = atEl('atelierCalques'), dedans = ul.contains(document.activeElement) ? document.activeElement : null;
  const garde = dedans ? { cle: dedans.closest('[data-ligne]') && dedans.closest('[data-ligne]').dataset.ligne, sorte: ['data-oeil', 'data-cadenas', 'data-nom'].find(a => dedans.hasAttribute(a)) } : null;
  if (!lignes) { ul.innerHTML = '<li class="at-calque-info"><span>Aucun calque</span><small>Prépare un véhicule et choisis une pièce.</small></li>'; return; }
  const actives = lignes.filter(l => !l.info);
  // Ligne qui porte les arrêts de tabulation : la dernière choisie au clavier ou à la souris, sinon la première choisie, sinon le template
  if (!actives.some(l => l.cle === calques.focus)) calques.focus = (actives.find(l => l.choisi && !l.fixe) || actives[0]).cle;
  ul.innerHTML = lignes.map(l => {
    if (l.info) return `<li class="at-calque-info"><small>${atEsc(l.info)}</small></li>`;
    const tab = l.cle === calques.focus ? 0 : -1, nom = atEsc(l.nom);
    const oeil = l.sans ? '<span class="at-calque-case" aria-hidden="true"></span>'
      : `<button type="button" class="at-calque-b" data-oeil aria-pressed="${l.visible}" aria-label="Visible : ${nom}" title="${l.visible ? 'Masquer' : 'Afficher'}${l.cle === 'modele' ? ' le template à l’écran' : ''}" tabindex="${tab}">${calquesSvg(CALQUES_OEIL[l.visible ? 0 : 1])}</button>`;
    const cadenas = l.sans ? '<span class="at-calque-case" aria-hidden="true"></span>'
      : `<button type="button" class="at-calque-b${l.verrou ? ' at-calque-verrou' : ''}" data-cadenas aria-pressed="${l.verrou}" aria-label="Verrouillé : ${nom}${l.fixe ? ' (toujours)' : ''}"${l.fixe ? ' aria-disabled="true"' : ''} title="${l.fixe ? 'Toujours verrouillé' : l.verrou ? 'Déverrouiller' : 'Verrouiller'}" tabindex="${tab}">${calquesSvg(CALQUES_CADENAS[l.verrou ? 0 : 1], l.verrou)}</button>`;
    const plier = l.enfants ? `<button type="button" class="at-calque-plier" data-plier aria-expanded="${!calques.replies.has(l.id)}" aria-label="${calques.replies.has(l.id) ? 'Déplier' : 'Replier'} ${nom}" tabindex="-1"><span aria-hidden="true">${calques.replies.has(l.id) ? '▸' : '▾'}</span></button>` : '<span class="at-calque-plier" aria-hidden="true"></span>';
    // Sorte sous le nom, sauf si le nom la répète déjà (« Rectangle »)
    const detail = l.fixe ? l.detail : [l.nom !== l.sorte ? l.sorte : '', l.actif ? 'calque actif' : ''].filter(Boolean).join(' · ');
    const titre = calques.renomme === l.cle
      ? `<input type="text" class="at-calque-champ" data-renommer value="${nom}" aria-label="Nouveau nom de « ${nom} »" maxlength="120" spellcheck="false" autocomplete="off">`
      : `<button type="button" class="at-calque-nom" data-nom aria-pressed="${!!l.choisi}"${l.enfants ? ` aria-expanded="${!calques.replies.has(l.id)}"` : ''} tabindex="${tab}"><span class="at-calque-titre">${nom}</span>${detail ? `<small>${atEsc(detail)}</small>` : ''}</button>`;
    return `<li class="at-calque${l.choisi ? ' on' : ''}${l.visible === false ? ' at-calque-masque' : ''}" data-ligne="${atEsc(l.cle)}"${l.fixe ? '' : ' draggable="true"'} style="--niveau:${l.niveau}">${oeil}${cadenas}${plier}${titre}</li>`;
  }).join('') + (calquesPret() && dessin.etat && dessin.etat.arbreCoupe ? '<li class="at-calque-info"><small>Liste coupée : le dessin a plus de 2000 lignes.</small></li>' : '');
  const champ = ul.querySelector('[data-renommer]');
  if (champ) { champ.focus(); champ.select(); return; }
  if (garde && garde.cle) { const li = ul.querySelector(`[data-ligne="${CSS.escape(garde.cle)}"]`); const b = li && (li.querySelector(`[${garde.sorte}]`) || li.querySelector('[data-nom]')); if (b) b.focus(); else { const n = ul.querySelector('[data-nom][tabindex="0"]'); if (n) n.focus(); } }
}
/* Opacité et fusion de l'objet choisi (en tête du panneau Calques) */
function calquesRendreReglages(e, force){
  const op = atEl('atelierCalqueOpacite'), fu = atEl('atelierCalqueFusion'); if (!op) return;
  if (!fu.options.length) fu.innerHTML = CALQUES_FUSIONS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  const a = e && e.selection ? e.aspect : null;
  if (document.activeElement !== op || force) op.value = a ? String(a.opacite) : '';
  op.placeholder = '—';
  if (document.activeElement !== fu || force) fu.value = a ? a.fusion : 'Normal';
}
/* Peinture affichée : #hex, aucune, autre (dégradé, motif) */
function calquesPeinture(p){ return p === 'aucune' || p == null ? 'aucun' : p === 'autre' ? 'dégradé ou motif' : p.toUpperCase(); }
function calquesPastille(b, p){
  const hex = /^#[0-9a-f]{6}$/i.test(p || '') ? p.toUpperCase() : null;
  b.dataset.couleur = hex || ''; b.style.background = hex || '';
  b.classList.toggle('at-aucune', !hex);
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
  const ep = atEl('atelierAspectEpaisseur'), op = atEl('atelierAspectOpacite');
  const epV = a ? a.epaisseur : e ? e.epaisseur : null;
  if (document.activeElement !== ep || force) ep.value = epV == null ? '' : String(Math.round(epV * 100) / 100);
  if (document.activeElement !== op || force) op.value = a ? String(a.opacite) : '';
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
  calques.ligne = id;
  calquesAppel('dessinChoisir', { id, ajouter: !!ajouter }, 'choisir', (r) => {
    if (r && r.ok && !r.data.refus && n) announce(n.sorte === 'Calque' ? `« ${n.nom} » : calque actif, les prochains objets y vont.` : `« ${n.nom} » ${ajouter ? 'ajouté à la sélection ou retiré' : 'choisi'} : ${r.data.etat.selection} objet${r.data.etat.selection > 1 ? 's' : ''} sélectionné${r.data.etat.selection > 1 ? 's' : ''}.`);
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
  if (calques.replies.has(id)) calques.replies.delete(id); else calques.replies.add(id);
  calques.focus = cle;
  calquesRendre(true);
}
/* Monter (sens -1) ou descendre (+1) une ligne parmi ses frères. Référence des boutons : la sélection de la toile (la ligne où
   l'on est si elle en fait partie, sinon la première), sinon la ligne choisie dans le panneau ; au clavier : la ligne où l'on est */
function calquesReference(){
  const e = dessin.etat; if (!e || !e.arbre) return null;
  const f = Number(calques.focus), l = (calquesLignes() || []).filter(x => x.choisi && x.id != null);
  return e.selection && l.length ? (l.find(x => x.id === f) || l[0]).id : calques.ligne;
}
function calquesMonter(sens, ligne){
  if (!calquesPret()) { atelierMessage(CALQUES_HORS_DESSIN); return; }
  const id = ligne != null ? ligne : calquesReference();
  if (id == null) { atelierMessage('Choisis d’abord une ligne dans Calques (ou un objet sur la toile), puis recommence.'); return; }
  const f = calquesFreres(id), i = f.findIndex(n => n.id === id), voisin = f[i + sens], n = f[i];
  if (!voisin) { atelierMessage(`« ${n.nom} » est déjà ${sens < 0 ? 'en haut' : 'en bas'} de son groupe.`); return; }
  calques.focus = String(id);
  calquesAppel('dessinRanger', { id, cible: voisin.id, place: sens < 0 ? 'dessus' : 'dessous' }, 'ranger', (r) => { if (r && r.ok && !r.data.refus) announce(`« ${n.nom} » ${sens < 0 ? 'monté' : 'descendu'}.`); });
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
  if (!valider || !n || !nom || nom === n.nom) { calquesRendre(true); const b = atEl('atelierCalques').querySelector(`[data-ligne="${CSS.escape(cle)}"] [data-nom]`); if (b) b.focus(); if (valider && !nom) atelierMessage('Écris un nom.'); return; }
  calquesRendre(true);
  const b = atEl('atelierCalques').querySelector(`[data-ligne="${CSS.escape(cle)}"] [data-nom]`); if (b) b.focus();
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
  l.forEach(x => x.querySelectorAll('[data-oeil], [data-cadenas], [data-nom]').forEach(b => { b.tabIndex = x === c ? 0 : -1; }));
  c.querySelector('[data-nom]').focus();
}

/* ---------- Historique : les étapes du moteur (appelé par atelierRendreHisto quand le dessin est ouvert) ---------- */
function histoRendre(ol, e){
  const dedans = ol.contains(document.activeElement);
  const faites = e.annuler.slice().reverse();
  const lignes = [...(e.annulerPlus ? [] : [{ nom: 'Ouverture de la pièce', pas: -faites.length }]),
    ...faites.map((n, i) => ({ nom: n, pas: i + 1 - faites.length })), ...e.retablir.map((n, i) => ({ nom: n, pas: i + 1, annulee: true }))];
  ol.innerHTML = lignes.map(l => `<li><button type="button" class="at-histo-pas${l.annulee ? ' at-histo-annulee' : ''}" data-pas="${l.pas}" aria-current="${l.pas === 0 ? 'step' : 'false'}" tabindex="${l.pas === 0 ? 0 : -1}"><span>${atEsc(l.nom)}</span>${l.annulee ? '<small>annulée</small>' : l.pas === 0 ? '<small>état actuel</small>' : ''}</button></li>`).join('');
  const c = ol.querySelector('[aria-current="step"]');
  if (c) { if (dedans) c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); }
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
    else if (e.target.closest('[data-nom]')) calquesChoisir(cle, e.ctrlKey || e.metaKey);
  });
  // Geste en cours : du bouton enfoncé à son relâchement (après le clic), ou à la fin du glisser
  ul.addEventListener('pointerdown', () => { calques.geste = true; });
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
    const r = li.getBoundingClientRect(), place = e.clientY < r.top + r.height / 2 ? 'dessus' : 'dessous', n = calquesNoeud(id), c = calquesNoeud(Number(li.dataset.ligne));
    calques.focus = String(id);
    calquesAppel('dessinRanger', { id, cible: Number(li.dataset.ligne), place }, 'ranger', (rep) => { if (rep && rep.ok && !rep.data.refus && n && c) announce(`« ${n.nom} » placé ${place === 'dessus' ? 'au-dessus' : 'au-dessous'} de « ${c.nom} ».`); });
  });
  ul.addEventListener('dragend', () => { nettoyer(); calques.glisse = null; calquesFinGeste(); });
  // Actions des calques (barre d'outils : un seul arrêt de tabulation)
  const barre = atEl('atelierCalquesActions');
  atelierItinerant(barre, false);
  barre.addEventListener('click', e => {
    const b = e.target.closest('[data-calques]'); if (!b) return;
    const a = b.dataset.calques;
    if (a === 'monter' || a === 'descendre') calquesMonter(a === 'monter' ? -1 : 1);
    else if (a === 'supprimer') calquesSupprimer();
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
