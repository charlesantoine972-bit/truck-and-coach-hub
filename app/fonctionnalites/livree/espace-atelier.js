/* Espace Atelier livrée : INTERFACE FIGÉE (demande de Charles, 10 décembre 2026 : « que l'interface soit bloquée […] les outils
   soient présents, mais peut-être pas tous fonctionnels »). Structure décrite dans REFERENTIEL-UI.md § 18 ; ne pas la redessiner.
   Ce fichier : barre de menus, retour à l'espace précédent, modes Dessin / Peinture / 3D, colonne d'outils, options de l'outil,
   bandeau contextuel, panneaux, règles, barre d'état, fenêtres « Créer le mod .scs » et « Aide ».
   Le travail réel (véhicule, templates, vue 3D, import, export, mod .scs) est dans livree.js et vue3d.js.
   Un outil, une commande ou un réglage pas encore relié reste visible et utilisable au clavier, ne fait rien d'autre
   qu'afficher un message (jamais « bientôt ») : atelierNonRelie(). Pour relier un outil plus tard : lui donner `relie`
   dans ATELIER_OUTILS (ou `action` dans ATELIER_MENUS), sans toucher à la mise en page. */

const atEl = (id) => document.getElementById(id);
const atelier = Object.assign({ mode: 'peinture', outil: 'selection', panneaux: ['couleur', 'calques', 'pieces'], bandeau: true, regles: true, seconde: 300 },
  store.get('atelier', {}), { historique: [] });
// Disposition enregistrée abîmée : valeurs par défaut plutôt qu'un atelier qui ne s'ouvre plus
if (!Array.isArray(atelier.panneaux)) atelier.panneaux = ['couleur', 'calques', 'pieces'];
if (!Number.isFinite(atelier.seconde)) atelier.seconde = 300;
const atelierGarder = () => store.set('atelier', { mode: atelier.mode, panneaux: atelier.panneaux, bandeau: atelier.bandeau, regles: atelier.regles, seconde: atelier.seconde });
const ATELIER_MODES = { dessin: 'Dessin', peinture: 'Peinture', '3d': '3D', matieres: 'Matières' };
const atEsc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Message « pas encore relié » (jamais « bientôt ») ---------- */
let atelierMessageMinuterie = 0;
function atelierMessage(texte){
  const e = atEl('atelierMessage');
  e.textContent = texte;
  clearTimeout(atelierMessageMinuterie);
  atelierMessageMinuterie = setTimeout(() => { if (e.textContent === texte) e.textContent = ''; }, 12000);
}
function atelierNonRelie(nom, sorte){
  atelierMessage({
    outil: `« ${nom} » : outil pas encore relié — affiché pour l’essai de l’interface.`,
    reglage: `« ${nom} » : réglage pas encore relié — affiché pour l’essai de l’interface.`,
  }[sorte] || `« ${nom} » : commande pas encore reliée — affichée pour l’essai de l’interface.`);
}

/* ---------- Outils (niveau 1 de l'inventaire, diamond/propositions/atelier-applis-artcraft.md) ----------
   groupe : séparateur entre groupes ; modes : où l'outil apparaît ; famille : options affichées ; relie(mode) : vrai si l'outil marche. */
const ATELIER_OUTILS = [
  { id: 'selection', nom: 'Sélection', touche: 'V', groupe: 1, modes: 'dessin peinture 3d', famille: 'objet', relie: (m) => m === '3d' || (typeof dessinOutilRelie === 'function' && dessinOutilRelie('selection', m)), d: 'M5 3l14 9-6 1-3 6z', astuce: '<b>Clic</b> pour sélectionner · <b>Maj + clic</b> pour en ajouter · <b>Alt + glisser</b> pour dupliquer' },
  { id: 'direct', nom: 'Sélection directe', touche: 'A', groupe: 1, modes: 'dessin', famille: 'objet', relie: (m) => typeof dessinOutilRelie === 'function' && dessinOutilRelie('direct', m), d: 'M6 3v15l4-4 3 7 2-1-3-7h6z', astuce: '<b>Clic</b> sur un point du tracé pour le déplacer' },
  { id: 'rectangle', nom: 'Sélection rectangulaire', touche: 'R', groupe: 1, modes: 'peinture', famille: 'pixels', d: 'M4 6h3M10 6h4M17 6h3v3M20 12v3M20 18h-3M14 18h-4M7 18H4v-3M4 12V9', astuce: '<b>Glisser</b> pour sélectionner une zone · <b>Maj</b> : carré' },
  { id: 'ellipse', nom: 'Sélection elliptique', touche: 'O', groupe: 1, modes: 'peinture', famille: 'pixels', d: 'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z', astuce: '<b>Glisser</b> pour sélectionner une zone ronde · <b>Maj</b> : cercle' },
  { id: 'lasso', nom: 'Lasso', touche: 'L', groupe: 1, modes: 'peinture', famille: 'pixels', d: 'M7 16c-3-1-4-4-2-7s8-5 11-3 3 7-1 8-6 1-8 0M7 16l-2 5', astuce: '<b>Glisser</b> pour entourer une zone à main levée' },
  { id: 'baguette', nom: 'Baguette magique', touche: 'W', groupe: 1, modes: 'peinture', famille: 'pixels', d: 'M4 20L14 10M15 3v3M18 6h3M15 9l1 1M19 3l-1 1', astuce: '<b>Clic</b> pour sélectionner une couleur voisine' },
  { id: 'plume', nom: 'Plume', touche: 'P', groupe: 2, modes: 'dessin', famille: 'objet', relie: (m) => typeof dessinOutilRelie === 'function' && dessinOutilRelie('plume', m), d: 'M12 3l7 7-7 11-7-11zM12 3v8', astuce: '<b>Clic</b> pour poser un point · <b>glisser</b> pour une courbe · <b>Échap</b> pour finir' },
  { id: 'formes', nom: 'Formes', touche: 'M', groupe: 2, modes: 'dessin peinture', famille: 'objet', relie: (m) => typeof dessinOutilRelie === 'function' && dessinOutilRelie('formes', m), d: 'M4 4h16v16H4z', astuce: 'Rectangle, ellipse, polygone, étoile, ligne · <b>Maj</b> : proportions gardées' },
  { id: 'texte', nom: 'Texte', touche: 'T', groupe: 2, modes: 'dessin peinture 3d', famille: 'objet', relie: (m) => typeof dessinOutilRelie === 'function' && dessinOutilRelie('texte', m), d: 'M5 5h14M12 5v14M9 19h6', astuce: '<b>Clic</b> pour écrire · police, taille et approche dans les options' },
  { id: 'pinceau', nom: 'Pinceau', touche: 'B', groupe: 3, modes: 'peinture 3d', famille: 'peinture', d: 'M4 20c2 0 4-1 4-4l9-9-3-3-9 9c-3 0-4 2-4 4z', astuce: '<b>Glisser</b> pour peindre · <b>Maj + clic</b> : ligne droite' },
  { id: 'crayon', nom: 'Crayon', touche: 'N', groupe: 3, modes: 'peinture', famille: 'peinture', d: 'M4 20l4-1L19 8l-3-3L5 16z', astuce: '<b>Glisser</b> pour dessiner au pixel près' },
  { id: 'gomme', nom: 'Gomme', touche: 'E', groupe: 3, modes: 'peinture 3d', famille: 'peinture', d: 'M4 16l8-8 6 6-6 6H8zM12 20h8', astuce: '<b>Glisser</b> pour effacer' },
  { id: 'remplissage', nom: 'Remplissage', touche: 'G', groupe: 3, modes: 'dessin peinture 3d', famille: 'remplissage', d: 'M5 11l7-7 7 7-7 7zM19 15c0 2 1 3 1 4', astuce: '<b>Clic</b> pour remplir avec la couleur ou le motif' },
  { id: 'degrade', nom: 'Dégradé', touche: 'D', groupe: 3, modes: 'dessin peinture', famille: 'remplissage', d: 'M4 4h16v16H4zM4 20L20 4', astuce: '<b>Glisser</b> pour tracer le dégradé' },
  { id: 'decalcomanie', nom: 'Décalcomanie', touche: 'K', groupe: 3, modes: '3d', famille: 'decal', d: 'M4 4h12l4 4v12H4zM16 4v4h4', astuce: '<b>Clic</b> sur la carrosserie pour poser un logo ou une image' },
  { id: 'pipette', nom: 'Pipette', touche: 'I', groupe: 4, modes: 'dessin peinture 3d', famille: 'pipette', d: 'M14 4l6 6-9 9H5v-6z', astuce: '<b>Clic</b> pour prendre une couleur' },
  { id: 'main', nom: 'Main', touche: 'H', groupe: 4, modes: 'dessin peinture 3d matieres', famille: 'vue', relie: (m) => m === '3d' || (typeof dessinOutilRelie === 'function' && dessinOutilRelie('main', m)), d: 'M8 12V5a1.5 1.5 0 013 0v6M11 11V4a1.5 1.5 0 013 0v7M14 11V6a1.5 1.5 0 013 0v8a6 6 0 01-6 6h-1a5 5 0 01-4-2l-3-5a1.5 1.5 0 012.5-1.5L8 13', astuce: '<b>Glisser</b> pour te déplacer (en 3D : tourner autour du véhicule)' },
  { id: 'zoom', nom: 'Zoom', touche: 'Z', groupe: 4, modes: 'dessin peinture 3d matieres', famille: 'vue', relie: (m) => m === '3d' || (typeof dessinOutilRelie === 'function' && dessinOutilRelie('zoom', m)), d: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M8 11h6M11 8v6', astuce: '<b>Clic</b> : zoom avant · <b>Alt + clic</b> : zoom arrière' },
];
/* Message à la prise d'un outil relié au moteur de dessin (vue à plat) */
const ATELIER_DESSIN_AIDE = {
  selection: 'clic sur un objet pour le choisir, glisser pour le déplacer, poignées pour le redimensionner ; Suppr l’efface.',
  direct: 'clic sur un point du tracé, puis glisser pour le déplacer.',
  plume: 'clic pour poser un point, glisser pour une courbe, clic sur le premier point pour fermer, Échap pour finir.',
  formes: 'glisser sur la toile pour tracer un rectangle (Maj : carré).',
  texte: 'clic sur la toile, puis tape ton texte (polices installées sur ce PC) ; Échap pour finir.',
  main: 'glisser pour déplacer la toile ; molette pour défiler, Ctrl + molette pour zoomer.',
  zoom: 'clic pour zoomer, Alt + clic pour dézoomer.',
};
const atelierOutil = (id) => ATELIER_OUTILS.find(o => o.id === id) || ATELIER_OUTILS[0];
const atelierRelie = (o) => !!(o.relie && o.relie(atelier.mode));

/* Options de l'outil, par famille : [sorte, nom, valeur] ; « | » = séparateur */
const ATELIER_OPTIONS = {
  objet: [['pastille', 'Fond', '#FFFFFF'], ['pastille', 'Contour', '#1E3A5F'], ['champ', 'Opacité', '100 %'], '|', ['champ', 'X', '0 px', 'Position X'], ['champ', 'Y', '0 px', 'Position Y'], ['champ', 'L', '0 px', 'Largeur'], ['champ', 'H', '0 px', 'Hauteur'], ['champ', 'Rotation', '0°'], '|', ['aligner']],
  pixels: [['champ', 'Adoucir', '0 px'], ['champ', 'Tolérance', '32'], ['case', 'Pixels voisins seulement']],
  peinture: [['champ', 'Taille', '40 px'], ['champ', 'Dureté', '80 %'], ['champ', 'Opacité', '100 %'], '|', ['bascule', 'Symétrie G/D']],
  remplissage: [['champ', 'Tolérance', '32'], ['champ', 'Opacité', '100 %'], ['case', 'Toute la pièce']],
  decal: [['champ', 'Taille', '100 %'], ['champ', 'Rotation', '0°'], '|', ['bascule', 'Symétrie X']],
  pipette: [['choix', 'Échantillon', ['Un pixel', 'Moyenne 3 × 3', 'Moyenne 5 × 5']]],
  vue: [],
};
const ATELIER_ALIGNER = [['Aligner à gauche sur la pièce', 'M4 3v18M8 7h10M8 13h6', 'aligner-gauche'], ['Centrer horizontalement sur la pièce', 'M12 3v18M6 7h12M8 13h8', 'aligner-centre-h'], ['Aligner à droite sur la pièce', 'M20 3v18M6 7h10M10 13h6', 'aligner-droite'], ['Centrer sur la pièce', 'M3 12h18M12 3v18M8 8h8v8H8z', 'aligner']];
const atSvg = (d, t = 16) => `<svg aria-hidden="true" focusable="false" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/* ---------- Menus : chaque entrée est reliée (action) ou affichée pour l'essai (nr) ----------
   pret() : faux → entrée grisée (aria-disabled) avec un message qui dit quoi faire d'abord. coche() : case à cocher. */
const atPret = {
  piece: () => !!(livree.resultat && atEl('livreeTemplate').value) && !livree.occupe,
  vehicule: () => !!(livree.resultat && livree.resultat.dossier) && !livree.occupe,
  importer: () => !atEl('livreeImporter').disabled,
  retirer: () => !atEl('livreeRetirer').hidden && !atEl('livreeRetirer').disabled,
};
/* Commande reliée au moteur de dessin (dessin.js) : disponible en mode Dessin avec une pièce affichée */
const atD = (nom) => ({ pret: () => typeof dessinPret === 'function' && dessinPret(), pas: 'passe en mode Dessin (touche 1) avec une pièce affichée.', action: () => dessinCommande(nom) });
/* Zoom de la toile à plat (dessin.js) : en Dessin et en Peinture */
const atZ = (f) => ({ pret: () => typeof dessinDispo === 'function' && dessinDispo() && ['dessin', 'peinture'].includes(atelier.mode) && !atEl('livreeFeuille').hidden, pas: 'affiche une pièce en mode Dessin ou Peinture.', action: f });
const ATELIER_MENUS = [
  { nom: 'Fichier', items: [
    { nom: 'Nouveau projet de livrée…', rac: 'Ctrl+N', nr: true }, { nom: 'Ouvrir un projet…', rac: 'Ctrl+O', nr: true }, { nom: 'Projets récents', nr: true }, { nom: 'Enregistrer le projet', rac: 'Ctrl+S', nr: true }, '-',
    { nom: 'Importer ma livrée…', rac: 'Ctrl+I', pret: atPret.importer, pas: 'un travail est en cours.', action: () => atEl('livreeImporter').click() },
    { nom: 'Retirer ma livrée', pret: atPret.retirer, pas: 'aucune livrée n’est posée sur cette pièce.', action: () => atEl('livreeRetirer').click() },
    { nom: 'Importer un logo ou un dessin (SVG)…', pret: () => typeof dessinPret === 'function' && dessinPret(), pas: 'passe en mode Dessin (touche 1) avec une pièce affichée.', action: () => dessinImporterSvg() }, '-',
    { nom: 'Exporter le template (PNG)…', pret: atPret.piece, action: () => livreeExporter(false) },
    { nom: 'Exporter tout le véhicule (PNG)…', pret: atPret.vehicule, action: () => livreeExporter(true) }, '-',
    { nom: 'Créer le mod .scs…', rac: 'Ctrl+E', action: () => atelierOuvrirMod() }, '-',
    { nom: 'Format du projet…', nr: true },
    { nom: 'Quitter l’atelier', action: () => atelierRetour() },
  ] },
  { nom: 'Édition', items: [
    { nom: 'Annuler', rac: 'Ctrl+Z', ...atD('annuler') }, { nom: 'Rétablir', rac: 'Ctrl+Y', ...atD('retablir') }, '-',
    { nom: 'Couper', rac: 'Ctrl+X', ...atD('couper') }, { nom: 'Copier', rac: 'Ctrl+C', ...atD('copier') }, { nom: 'Coller', rac: 'Ctrl+V', ...atD('coller') }, '-',
    { nom: 'Transformation libre', rac: 'Ctrl+T', nr: true }, { nom: 'Préférences de l’atelier…', nr: true },
  ] },
  { nom: 'Objet', items: [
    { nom: 'Grouper', ...atD('grouper') }, { nom: 'Dissocier', ...atD('dissocier') }, '-',
    { nom: 'Refléter (symétrie gauche / droite)', ...atD('refleter') }, { nom: 'Aligner sur la pièce', ...atD('aligner') }, { nom: 'Décalage de tracé (liseré)…', nr: true }, '-',
    { nom: 'Unir les formes', ...atD('unir') }, { nom: 'Soustraire les formes', ...atD('soustraire') }, { nom: 'Intersection des formes', ...atD('intersection') }, '-',
    { nom: 'Masque d’écrêtage', ...atD('masque') }, { nom: 'Vectoriser le texte', ...atD('vectoriser') },
  ] },
  { nom: 'Calque', items: [
    { nom: 'Nouveau calque', nr: true }, { nom: 'Dupliquer le calque', nr: true }, { nom: 'Dupliquer et retourner (autre flanc)', nr: true }, '-',
    { nom: 'Ajouter un masque de calque', nr: true }, { nom: 'Opacité et mode de fusion…', nr: true }, { nom: 'Fusionner avec le dessous', nr: true }, { nom: 'Verrouiller le calque', nr: true },
  ] },
  { nom: 'Sélection', items: [
    { nom: 'Tout sélectionner', rac: 'Ctrl+A', ...atD('tout') }, { nom: 'Désélectionner', ...atD('aucun') }, { nom: 'Inverser la sélection', nr: true }, '-', { nom: 'Sélectionner la pièce', nr: true }, { nom: 'Adoucir le bord…', nr: true },
  ] },
  { nom: 'Affichage', items: [
    { nom: 'Mode Dessin', rac: '1', coche: () => atelier.mode === 'dessin', action: () => atelierMode('dessin') },
    { nom: 'Mode Peinture', rac: '2', coche: () => atelier.mode === 'peinture', action: () => atelierMode('peinture') },
    { nom: 'Mode 3D', rac: '3', coche: () => atelier.mode === '3d', action: () => atelierMode('3d') },
    { nom: 'Mode Matières', rac: '4', coche: () => atelier.mode === 'matieres', action: () => atelierMode('matieres') }, '-',
    { nom: 'Recentrer la vue 3D', rac: '0', pret: () => !!livree.vue && !atEl('livreeScene').hidden, pas: 'aucune vue 3D n’est affichée pour cette pièce.', action: () => atEl('livreeRecentrer').click() },
    { nom: 'Règles', coche: () => atelier.regles, action: () => atelierRegles(!atelier.regles) },
    { nom: 'Guides', nr: true }, { nom: 'Grille', nr: true }, { nom: 'Magnétisme', nr: true }, '-',
    { nom: 'Zoom avant (toile)', rac: 'Ctrl++', ...atZ(() => dessinZoomer(1.25)) }, { nom: 'Zoom arrière (toile)', rac: 'Ctrl+-', ...atZ(() => dessinZoomer(1 / 1.25)) }, { nom: 'Taille réelle (toile)', ...atZ(() => dessinTailleReelle()) },
  ] },
  { nom: 'Fenêtre', items: [
    { nom: 'Couleur', coche: () => atelier.panneaux.includes('couleur'), action: () => atelierPanneau('couleur') },
    { nom: 'Calques', coche: () => atelier.panneaux.includes('calques'), action: () => atelierPanneau('calques') },
    { nom: 'Pièces', coche: () => atelier.panneaux.includes('pieces'), action: () => atelierPanneau('pieces') },
    { nom: 'Propriétés', coche: () => atelier.panneaux.includes('proprietes'), action: () => atelierPanneau('proprietes') },
    { nom: 'Historique', coche: () => atelier.panneaux.includes('historique'), action: () => atelierPanneau('historique') }, '-',
    { nom: 'Bandeau contextuel', rac: 'Ctrl+.', coche: () => atelier.bandeau, action: () => atelierBandeau(!atelier.bandeau) },
    { nom: 'Rétablir la disposition', action: () => atelierDispositionInitiale() },
  ] },
  { nom: 'Aide', items: [
    { nom: 'Aide de l’atelier et raccourcis', rac: 'F1', action: () => atelierOuvrirAide() },
    { nom: 'Crédits des briques libres', action: () => atelierOuvrirCredits() },
  ] },
];
/* Menu « … » du bandeau contextuel */
const ATELIER_MENU_BANDEAU = [
  { nom: 'Exporter ce template (PNG)…', pret: atPret.piece, action: () => livreeExporter(false) },
  { nom: 'Coller dans la pièce', nr: true }, { nom: 'Couleur de base du camion…', nr: true }, '-',
  { nom: 'Masquer le bandeau', rac: 'Ctrl+.', action: () => atelierBandeau(false) },
];

/* ---------- Menus déroulants (motif ARIA « bouton de menu ») ----------
   Bouton : Entrée, Espace, flèche bas (1re entrée), flèche haut (dernière). Menu : flèches, Début, Fin, Échap (rend le focus),
   Tab (ferme). Barre de menus : ← / → passent au menu voisin. */
let atelierMenuOuvert = null;
function atelierFermerMenu(rendre){
  const o = atelierMenuOuvert; if (!o) return;
  atelierMenuOuvert = null;
  o.menu.hidden = true; o.bouton.setAttribute('aria-expanded', 'false');
  if (rendre) o.bouton.focus();
}
function atelierRemplirMenu(menu, items){
  menu.innerHTML = '';
  items.forEach(it => {
    if (it === '-') { const s = document.createElement('div'); s.setAttribute('role', 'separator'); menu.appendChild(s); return; }
    const b = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1;
    const coche = it.coche ? it.coche() : null;
    b.setAttribute('role', it.coche ? 'menuitemcheckbox' : 'menuitem');
    if (it.coche) b.setAttribute('aria-checked', coche ? 'true' : 'false');
    const pret = !it.pret || it.pret();
    if (!pret) b.setAttribute('aria-disabled', 'true');
    if (it.rac && !it.nr) b.setAttribute('aria-keyshortcuts', it.rac.replace('Ctrl', 'Control').replace(/\+\+$/, '+Plus').replace(/\+-$/, '+Minus'));
    b.innerHTML = `<span class="at-m-coche" aria-hidden="true">${coche ? '✓' : ''}</span><span class="at-m-nom">${atEsc(it.nom)}</span>${it.rac ? `<span class="at-m-rac" aria-hidden="true">${atEsc(it.rac)}</span>` : ''}`;
    b.onclick = () => {
      atelierFermerMenu(true);
      if (it.nr) { atelierNonRelie(it.nom.replace(/…$/, ''), 'commande'); return; }
      if (!pret) { atelierMessage(`« ${it.nom.replace(/…$/, '')} » : indisponible pour l’instant : ${it.pas || 'choisis d’abord un véhicule, prépare ses templates et choisis une pièce.'}`); return; }
      it.action();
    };
    menu.appendChild(b);
  });
}
function atelierOuvrirMenu(bouton, menu, items, focus){
  if (atelierMenuOuvert && atelierMenuOuvert.menu !== menu) atelierFermerMenu(false);
  if (typeof items === 'function') items = items();
  atelierRemplirMenu(menu, items);
  menu.hidden = false; bouton.setAttribute('aria-expanded', 'true');
  atelierMenuOuvert = { bouton, menu, items };
  const l = [...menu.querySelectorAll('[role^="menuitem"]')];
  const cible = focus === 'fin' ? l[l.length - 1] : focus === 'coche' ? (l.find(b => b.getAttribute('aria-checked') === 'true') || l[0]) : l[0];
  if (cible) cible.focus();
}
function atelierBrancherMenu(bouton, menu, items, voisins){
  bouton.addEventListener('click', () => { if (atelierMenuOuvert && atelierMenuOuvert.menu === menu) atelierFermerMenu(true); else atelierOuvrirMenu(bouton, menu, items, voisins === 'espaces' ? 'coche' : null); });
  bouton.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); atelierOuvrirMenu(bouton, menu, items, e.key === 'ArrowUp' ? 'fin' : null); }
  });
  menu.addEventListener('keydown', e => {
    const l = [...menu.querySelectorAll('[role^="menuitem"]')], i = l.indexOf(document.activeElement);
    const aller = (j) => { e.preventDefault(); l[(j + l.length) % l.length].focus(); };
    if (e.key === 'ArrowDown') aller(i + 1);
    else if (e.key === 'ArrowUp') aller(i - 1);
    else if (e.key === 'Home') aller(0);
    else if (e.key === 'End') aller(l.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); atelierFermerMenu(true); }
    else if (e.key === 'Tab') atelierFermerMenu(false);
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && Array.isArray(voisins)) {
      e.preventDefault();
      const k = voisins.findIndex(v => v.bouton === bouton), v = voisins[(k + (e.key === 'ArrowRight' ? 1 : -1) + voisins.length) % voisins.length];
      atelierFermerMenu(false); v.bouton.focus(); atelierOuvrirMenu(v.bouton, v.menu, v.items);
    } else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Première lettre : entrée suivante qui commence par elle
      const t = e.key.toLocaleLowerCase('fr');
      const n = l.map((b, j) => l[(i + 1 + j) % l.length]).find(b => b.querySelector('.at-m-nom').textContent.trim().toLocaleLowerCase('fr').startsWith(t));
      if (n) { e.preventDefault(); n.focus(); }
    }
  });
}
document.addEventListener('pointerdown', e => { if (atelierMenuOuvert && !atelierMenuOuvert.menu.contains(e.target) && !atelierMenuOuvert.bouton.contains(e.target) && !(atelierMenuOuvert.menu.id === 'atelierEspacesMenu' && e.target.closest('.at-espace'))) atelierFermerMenu(false); });   // l'autre moitié du bouton scindé referme la liste des espaces (son clic)

/* ---------- Changer d'espace (bouton scindé : les deux parties ouvrent la liste des espaces ; Alt + ← = retour) ---------- */
const atelierPrecedentSur = () => (typeof atelierPrecedent !== 'undefined' && atelierPrecedent && atelierPrecedent !== 'livree') ? atelierPrecedent : 'hub';
function atelierNomEspace(side){
  if (side === 'hub') return ENT_VIEWS.includes(lastView.hub) ? 'Entreprise' : nomEspace();
  return SIDE_NAMES[side] || nomEspace();
}
function atelierRetour(){
  if (typeof dessinEnregistrerMaintenant === 'function') dessinEnregistrerMaintenant();
  const s = atelierPrecedentSur();
  go(lastView[s] || 'accueil');
  const b = atEl('spaceTitleBtn'); if (b && b.offsetParent !== null) b.focus(); else atEl('mainContent').focus();
}
function atelierEspaces(){
  if (typeof majMenuRealiste === 'function') majMenuRealiste();
  const DESC = { hub: 'Conduite, carte, HUD, modes de jeu', market: 'Contenus du jeu', atelier: 'Sauvegardes, mods, jeu', editeur: 'Argent, XP, camions', catalogue: 'DLC, accessoires, livrées', livree: 'Tu es ici' };
  const cache = document.documentElement.hasAttribute('data-hide-soon');
  const liste = [...document.querySelectorAll('#spaceMenu [data-side-btn]')].filter(b => !b.classList.contains('hidden') && !(cache && b.classList.contains('is-soon')));
  const items = [];
  liste.forEach(b => {
    const s = b.dataset.sideBtn;
    items.push({ nom: s === 'hub' ? nomEspace() : SIDE_NAMES[s], desc: DESC[s] || '', ici: s === 'livree', action: () => { if (s !== 'livree') { go(lastView[s]); const t = atEl('spaceTitleBtn'); if (t) t.focus(); } } });
    if (s === 'hub') items.push({ nom: 'Entreprise', desc: 'Flotte, finances, feuille de route', action: () => { go('entreprise'); const t = atEl('spaceTitleBtn'); if (t) t.focus(); } });
  });
  return items;
}
function atelierOuvrirEspaces(focus, bouton = atEl('atelierEspacesBtn')){
  const menu = atEl('atelierEspacesMenu');
  if (atelierMenuOuvert && atelierMenuOuvert.menu !== menu) atelierFermerMenu(false);
  menu.innerHTML = '';
  atelierEspaces().forEach(it => {
    const b = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', it.ici ? 'true' : 'false');
    b.innerHTML = `<span class="at-m-coche" aria-hidden="true">${it.ici ? '✓' : ''}</span><span class="at-m-nom">${atEsc(it.nom)}<span class="at-m-desc">${atEsc(it.desc)}</span></span>`;
    b.onclick = () => { atelierFermerMenu(false); if (!it.ici && typeof dessinEnregistrerMaintenant === 'function') dessinEnregistrerMaintenant(); it.action(); };
    menu.appendChild(b);
  });
  const p = document.createElement('div'); p.className = 'at-m-pied';
  p.textContent = typeof dessinDispo === 'function' && dessinDispo() ? 'Ton dessin est enregistré : tu le retrouves en revenant sur la pièce. Une livrée importée reste dans l’atelier tant que l’appli est ouverte.' : 'Ton travail en cours reste dans l’atelier tant que l’appli est ouverte.';
  p.id = 'atelierEspacesPied'; p.setAttribute('aria-hidden', 'true'); menu.setAttribute('aria-describedby', 'atelierEspacesPied');
  menu.appendChild(p);
  menu.hidden = false; bouton.setAttribute('aria-expanded', 'true');
  atelierMenuOuvert = { bouton, menu };
  const l = [...menu.querySelectorAll('[role^="menuitem"]')];
  (focus === 'fin' ? l[l.length - 1] : l.find(b => b.getAttribute('aria-checked') === 'true') || l[0]).focus();
}

/* ---------- Barres d'outils à focus itinérant (un seul arrêt de tabulation, flèches dedans) ---------- */
function atelierItinerant(conteneur, vertical){
  const items = () => [...conteneur.querySelectorAll('button')].filter(b => !b.disabled && b.getClientRects().length > 0);
  const maj = (cible) => {
    const l = items(), tous = conteneur.querySelectorAll('button');
    if (!l.length) return;   // barre masquée (espace pas encore ouvert) : on garde l'arrêt existant, recalculé à l'entrée
    const c = (cible && l.includes(cible) && cible) || l.find(b => b.getAttribute('tabindex') === '0') || l.find(b => b.getAttribute('aria-pressed') === 'true') || l[0];
    tous.forEach(b => { b.tabIndex = b === c ? 0 : -1; });
  };
  conteneur.addEventListener('keydown', e => {
    const l = items(), i = l.indexOf(document.activeElement);
    if (i < 0) return;
    const suiv = vertical ? 'ArrowDown' : 'ArrowRight', prec = vertical ? 'ArrowUp' : 'ArrowLeft';
    const j = { [suiv]: i + 1, [prec]: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const c = l[(j + l.length) % l.length]; maj(c); c.focus();
  });
  conteneur.addEventListener('focusin', e => { if (e.target.closest('button') && conteneur.contains(e.target)) maj(e.target.closest('button')); });
  return maj;
}
let atelierMajOutils = () => {}, atelierMajBandeau = () => {}, atelierMajBande = () => {};

/* ---------- Modes Dessin / Peinture / 3D : la toile à plat et la vue 3D échangent leur place ---------- */
function atelierMode(mode, annoncer){
  if (!ATELIER_MODES[mode]) mode = 'peinture';
  atelier.mode = mode; atelierGarder();
  const sec = atEl('v-livree');
  sec.dataset.mode = mode;
  document.querySelectorAll('[data-atelier-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.atelierMode === mode ? 'true' : 'false'));
  const trois = mode === '3d', grande = atEl('atelierVuePrincipale'), petite = atEl('atelierVueSeconde');
  const focusDedans = atEl('atelier3d').contains(document.activeElement) || atEl('atelierPlat').contains(document.activeElement) ? document.activeElement : null;
  grande.insertBefore(trois ? atEl('atelier3d') : atEl('atelierPlat'), atEl('atelierBandeau'));
  petite.appendChild(trois ? atEl('atelierPlat') : atEl('atelier3d'));
  if (focusDedans) focusDedans.focus();
  // Matières : la vue principale est réservée à l'éditeur de matières (la toile à plat y reste, masquée), la 3D à droite
  const mat = mode === 'matieres';
  grande.setAttribute('aria-label', trois ? 'Vue 3D du véhicule' : mat ? 'Éditeur de matières' : 'Toile : template à plat');
  petite.setAttribute('aria-label', trois ? 'Template à plat' : 'Aperçu 3D');
  atEl('atelierVuePrincipaleNom').textContent = trois ? 'Aperçu 3D' : mat ? 'Éditeur de matières' : 'Toile — template à plat';
  atEl('atelierVueSecondeNom').textContent = trois ? 'Template à plat' : 'Aperçu 3D';
  atEl('atelierModeNom').textContent = 'Mode : ' + ATELIER_MODES[mode];
  // Les actions du bandeau suivent le mode
  const perdu = document.activeElement && document.activeElement.closest('#atelierBandeauBarre [data-modes]');
  document.querySelectorAll('#atelierBandeauBarre [data-modes]').forEach(b => { b.hidden = !b.dataset.modes.split(' ').includes(mode); });
  // Le bouton qui avait le focus vient d'être masqué (« Voir en 3D », « Voir à plat ») : le focus passe à son pendant
  if (perdu && perdu.hidden) { const v = atEl('atelierBandeauBarre').querySelector('[data-atelier-vers]:not([hidden])') || atEl('livreeImporter'); if (v) { atelierMajBandeau(v); v.focus(); } }
  if (!atelierOutil(atelier.outil).modes.split(' ').includes(mode)) atelier.outil = ATELIER_OUTILS.find(o => o.modes.split(' ').includes(mode)).id;
  atelierRendreOutils();
  atelierChoisirOutil(atelier.outil, false);
  atelierMajBandeau();
  if (livree.vue) livree.vue.redessiner();
  requestAnimationFrame(atelierCadrer);
  if (annoncer) announce('Mode ' + ATELIER_MODES[mode] + (trois ? ' : le véhicule en grand' : mode === 'matieres' ? ' : éditeur de matières pas encore relié, la 3D à droite' : ' : la toile en grand, la 3D à droite'));
}

/* ---------- Colonne d'outils et options de l'outil ---------- */
function atelierRendreOutils(){
  const c = atEl('atelierOutils'), dedans = c.contains(document.activeElement);
  let html = '', groupe = 0;
  ATELIER_OUTILS.filter(o => o.modes.split(' ').includes(atelier.mode)).forEach(o => {
    if (groupe && o.groupe !== groupe) html += '<span class="at-outils-sep" aria-hidden="true"></span>';
    groupe = o.groupe;
    const relie = atelierRelie(o);
    html += `<button type="button" class="at-outil" data-outil="${o.id}" aria-pressed="${o.id === atelier.outil}" aria-label="${atEsc(o.nom)}" aria-keyshortcuts="${o.touche}" title="${atEsc(o.nom)} (${o.touche})${relie ? '' : ' — pas encore relié'}">${atSvg(o.d, 18)}</button>`;
  });
  c.innerHTML = html;
  atelierMajOutils();
  if (dedans) { const b = c.querySelector('[aria-pressed="true"]') || c.querySelector('button'); if (b) b.focus(); }
}
function atelierChoisirOutil(id, dire){
  const o = atelierOutil(id);
  if (!o.modes.split(' ').includes(atelier.mode)) return;
  atelier.outil = o.id;
  if (typeof dessinChoisirOutil === 'function') dessinChoisirOutil(o.id);   // outil du moteur de dessin (sans effet hors du mode Dessin)
  document.querySelectorAll('#atelierOutils [data-outil]').forEach(b => b.setAttribute('aria-pressed', b.dataset.outil === o.id ? 'true' : 'false'));
  const presse = atEl('atelierOutils').querySelector('[aria-pressed="true"]');
  atelierMajOutils(presse);
  if (presse && atEl('atelierOutils').contains(document.activeElement)) presse.focus();
  atEl('atelierOutilNom').textContent = 'Outil : ' + o.nom;
  atEl('atelierAstuce').innerHTML = atelier.mode === '3d' && (o.id === 'selection' || o.id === 'main') ? '<b>Glisser</b> pour tourner · <b>molette</b> pour zoomer · sur la vue au clavier : <b>flèches</b>, <b>+</b> et <b>-</b>, <b>0</b> pour recentrer' : o.astuce;
  atelierRendreOptions(o);
  if (!dire) return;
  if (atelierRelie(o) && atelier.mode !== '3d') atelierMessage(`« ${o.nom} » : ${ATELIER_DESSIN_AIDE[o.id] || ''}`);
  else if (atelierRelie(o)) atelierMessage(o.id !== 'zoom' ? `« ${o.nom} » : glisse sur la vue pour tourner autour du véhicule.` : '« Zoom » : clic sur la vue pour zoomer, Alt + clic pour dézoomer.');
  else atelierNonRelie(o.nom, 'outil');
}
function atelierRendreOptions(o){
  const c = atEl('atelierOptions'), dedans = c.contains(document.activeElement);
  c.setAttribute('aria-label', 'Options de l’outil : ' + o.nom);
  let h = `<span class="at-opt-nom">${atEsc(o.nom)}</span>`;
  const opts = ATELIER_OPTIONS[o.famille] || [];
  if (o.famille === 'vue') {
    h += `<span class="at-opt-aide">${o.astuce.replace(/<\/?b>/g, '')}</span>`;
    if (atelier.mode === '3d') h += '<span class="at-sep" aria-hidden="true"></span><button type="button" class="at-b" data-atelier-recentrer>Recentrer la vue 3D</button>';
  }
  opts.forEach(x => {
    if (x === '|') { h += '<span class="at-sep" aria-hidden="true"></span>'; return; }
    const [sorte, nom, val, nomLong] = x;
    if (sorte === 'champ') h += `<label class="at-champ"><span>${atEsc(nom)}</span><input type="text"${nomLong ? ` aria-label="${atEsc(nomLong)}"` : ''} value="${atEsc(val)}" spellcheck="false" autocomplete="off" data-nr="${atEsc(nom)}" data-nr-sorte="reglage"></label>`;
    else if (sorte === 'pastille') h += `<span class="at-champ"><span id="atOpt${atEsc(nom)}">${atEsc(nom)}</span><button type="button" class="at-pastille" data-couleur="${val}" aria-labelledby="atOpt${atEsc(nom)}" aria-describedby="atOpt${atEsc(nom)}Val" data-roue="${nom === 'Fond' ? 'fond' : 'contour'}" aria-haspopup="dialog" aria-controls="atelierRoue" aria-expanded="${typeof roueOuverte === 'function' && roueOuverte() && !(roue.ouvreur && roue.ouvreur.isConnected && roue.ouvreur.closest('#atelierPanneaux')) && roue.quoi === (nom === 'Fond' ? 'fond' : 'contour')}"></button><span class="sr-only" id="atOpt${atEsc(nom)}Val">${val}</span></span>`;
    else if (sorte === 'case') h += `<label class="livree-case"><input type="checkbox" data-nr="${atEsc(nom)}" data-nr-sorte="reglage"> ${atEsc(nom)}</label>`;
    else if (sorte === 'bascule') h += `<button type="button" class="at-b" aria-pressed="false" data-nr="${atEsc(nom)}" data-nr-sorte="reglage">${atEsc(nom)}</button>`;
    else if (sorte === 'choix') h += `<label class="at-champ"><span>${atEsc(nom)}</span><select data-nr="${atEsc(nom)}" data-nr-sorte="reglage">${val.map(v => `<option>${atEsc(v)}</option>`).join('')}</select></label>`;
    else if (sorte === 'aligner') h += `<div class="at-groupe" role="group" aria-label="Aligner">${ATELIER_ALIGNER.map(([n, d, c]) => `<button type="button" class="at-b at-b-icone" aria-label="${n}" title="${n}" ${typeof dessinDispo === 'function' && dessinDispo() ? `data-dessin="${c}"` : `data-nr="${n}" data-nr-sorte="commande"`}>${atSvg(d, 14)}</button>`).join('')}</div>`;
  });
  c.innerHTML = h;
  atelierPastilles(c);
  if (dedans) { const x = c.querySelector('button, input, select'); (x || atEl('atelierOutils').querySelector('[aria-pressed="true"]')).focus(); }
}
const atelierPastilles = (racine) => racine.querySelectorAll('.at-pastille[data-couleur]').forEach(p => { p.style.background = p.dataset.couleur; });

/* ---------- Panneaux (bande d'icônes + colonne de droite) ---------- */
const ATELIER_PANNEAUX = { couleur: 'atelierPanCouleur', calques: 'atelierPanCalques', pieces: 'atelierPanPieces', proprietes: 'atelierPanProprietes', historique: 'atelierPanHistorique' };
function atelierAppliquerPanneaux(){
  Object.entries(ATELIER_PANNEAUX).forEach(([k, id]) => {
    const on = atelier.panneaux.includes(k);
    atEl(id).hidden = !on;
    const b = document.querySelector(`#atelierBande [data-panneau="${k}"]`); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  atEl('atelierPanneaux').hidden = !atelier.panneaux.length;
  requestAnimationFrame(atelierCadrer);
}
function atelierPanneau(k){
  atelier.panneaux = atelier.panneaux.includes(k) ? atelier.panneaux.filter(x => x !== k) : Object.keys(ATELIER_PANNEAUX).filter(x => x === k || atelier.panneaux.includes(x));
  atelierGarder(); atelierAppliquerPanneaux();
}
function atelierDispositionInitiale(){
  Object.assign(atelier, { panneaux: ['couleur', 'calques', 'pieces'], bandeau: true, regles: true, seconde: 300 });
  atelierGarder(); atelierAppliquerPanneaux(); atelierBandeau(true, true); atelierRegles(true); atelierSeconde(300);
  announce('Disposition de l’atelier rétablie.');
}

/* ---------- Bandeau contextuel ---------- */
function atelierBandeau(visible, sansFocus){
  atelier.bandeau = !!visible; atelierGarder();
  const avait = atEl('atelierBandeau').contains(document.activeElement);
  atEl('atelierBandeau').hidden = !visible;
  atEl('atelierBandeauAfficher').hidden = visible;
  if (sansFocus) return;
  if (visible) { atelierMajBandeau(); const b = atEl('atelierBandeauBarre').querySelector('button[tabindex="0"]'); if (b) b.focus(); }
  else if (avait || document.activeElement === document.body) atEl('atelierBandeauAfficher').focus();
}

/* ---------- Règles ---------- */
function atelierRegles(on){
  atelier.regles = !!on; atelierGarder();
  atEl('v-livree').dataset.regles = on ? 'oui' : 'non';
  requestAnimationFrame(atelierCadrer);
}

/* ---------- Seconde vue : largeur (glisser ou flèches) ---------- */
function atelierSeconde(l){
  const vues = document.querySelector('.at-vues'), max = Math.max(180, Math.min(720, Math.round((vues.clientWidth || 1200) * 0.6)));
  atelier.seconde = Math.round(Math.min(max, Math.max(180, l)));
  vues.style.setProperty('--at-seconde', atelier.seconde + 'px');
  const s = atEl('atelierSeparateur');
  s.setAttribute('aria-valuenow', atelier.seconde); s.setAttribute('aria-valuemax', max);
  s.setAttribute('aria-valuetext', atelier.seconde + ' pixels');
}

/* ---------- Toile à plat : cadrage du template (proportions du jeu) et règles en pixels du template ---------- */
let atelierLivreeDessinee = null;
function atelierCadrer(){
  const toile = atEl('atelierToile'), f = atEl('livreeFeuille'), img = atEl('livreeImg');
  const w = img.naturalWidth, h = img.naturalHeight;
  if (f.hidden || !w || !h) { atEl('atelierRegleH').innerHTML = ''; atEl('atelierRegleV').innerHTML = ''; atelierToileLivree(); return; }
  const cs = getComputedStyle(toile);
  const W = toile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = toile.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (W <= 0 || H <= 0) return;
  const k = Math.min(W / w, H / h);
  f.style.width = Math.max(1, Math.floor(w * k)) + 'px'; f.style.height = Math.max(1, Math.floor(h * k)) + 'px';
  atelierToileLivree();
  if (!atelier.regles || !atEl('atelierPlat').closest('#atelierVuePrincipale')) return;
  // Règles : graduations en pixels du template, alignées sur la feuille
  const rt = toile.getBoundingClientRect(), rf = f.getBoundingClientRect();
  const x0 = rf.left - rt.left, y0 = rf.top - rt.top, lw = rf.width, lh = rf.height;
  const graduer = (long, n, pos) => { let s = ''; for (let i = 0; i <= 32; i++) { const g = i % 4 === 0; s += `<i class="${g ? 'g' : ''}" style="${pos}:${(long * i / 32).toFixed(1)}px"></i>`; if (g && i < 32) s += `<span style="${pos}:${(long * i / 32).toFixed(1)}px">${Math.round(n * i / 32)}</span>`; } return s; };
  const rh = atEl('atelierRegleH'), rv = atEl('atelierRegleV');
  rh.innerHTML = `<div style="position:absolute;inset:0;left:${x0}px">${graduer(lw, w, 'left')}</div>`;
  rv.innerHTML = `<div style="position:absolute;inset:0;top:${y0}px">${graduer(lh, h, 'top')}</div>`;
}
/* Livrée importée dessinée sous le template (le template reste au-dessus, comme dans le jeu de calques prévu) */
function atelierToileLivree(){
  const t = livreeTemplateChoisi(), imp = t && livree.livrees.get(t.fichier);
  let c = atEl('atelierLivreeToile');
  if (!imp) { if (c) c.remove(); atelierLivreeDessinee = null; return; }
  if (!c) { c = document.createElement('canvas'); c.id = 'atelierLivreeToile'; c.setAttribute('aria-hidden', 'true'); atEl('livreeFeuille').insertBefore(c, atEl('livreeImg')); }
  if (atelierLivreeDessinee === imp) return;
  const k = Math.min(1, 2048 / Math.max(imp.largeur, imp.hauteur));
  c.width = Math.max(1, Math.round(imp.largeur * k)); c.height = Math.max(1, Math.round(imp.hauteur * k));
  c.getContext('2d').drawImage(imp.image, 0, 0, c.width, c.height);
  atelierLivreeDessinee = imp;
}

/* ---------- État affiché (appelé par livree.js à chaque changement) ---------- */
function atelierMaj(){
  if (!atEl('atelierDoc')) return;
  const r = livree.resultat, t = livreeTemplateChoisi(), img = atEl('livreeImg');
  const imp = t && livree.livrees.get(t.fichier);
  const taille = !atEl('livreeFeuille').hidden && img.naturalWidth ? `${img.naturalWidth} × ${img.naturalHeight}` : '';
  atEl('atelierDoc').textContent = r ? `${r.nom}${t ? ' · ' + t.nom : ''}${imp ? ' — avec ta livrée' : ''}` : 'Aucun véhicule';
  atEl('atelierTaille').textContent = taille ? `Template ${taille}${t ? (t.sorte === 'accessoire' ? ' (accessoire)' : ' (cabine)') : ''}` : 'Aucun template';
  const li = (titre, detail, on) => `<li${on ? ' class="on"' : ''}><span>${atEsc(titre)}</span>${detail ? `<small>${atEsc(detail)}</small>` : ''}</li>`;
  atEl('atelierCalques').innerHTML = !t ? li('Aucun calque', 'Prépare un véhicule et choisis une pièce.')
    : li('Template du jeu', 'Verrouillé · toujours au-dessus · jamais exporté') + (typeof dessinCalques === 'function' ? dessinCalques(li) : '') + (imp ? li('Ma livrée', imp.nom, true) : li('Pas encore de livrée', '« Importer ma livrée… » dans le bandeau ou le menu Fichier.'));
  atEl('atelierPieceInfo').textContent = !t ? 'Aucune pièce affichée.'
    : `${t.nom} — ${t.sorte === 'accessoire' ? 'accessoire à texture propre' : 'cabine, caisse ou châssis'}${t.mod ? '' : ' ; ne peut pas porter de livrée seule dans le mod'}${taille ? ` ; ${taille} px` : ''}.`;
  const avec = r ? r.templates.filter(x => livree.livrees.has(x.fichier)) : [];
  atEl('atelierLivrees').innerHTML = avec.length ? avec.map(x => li(x.nom, livree.livrees.get(x.fichier).nom, t && x.fichier === t.fichier)).join('') : li('Aucune pour l’instant', '');
  const jeu = livree.jeu === 'ats' ? 'American Truck Simulator' : 'Euro Truck Simulator 2';
  atEl('atelierProps').innerHTML = [['Jeu', jeu], ['Véhicule', r ? r.nom : '—'], ['Pièce', t ? t.nom : '—'], ['Taille', taille ? taille + ' px' : '—'], ['Livrée', imp ? imp.nom : '—'], ...(typeof dessinProprietes === 'function' ? dessinProprietes() : [])]
    .map(([a, b]) => `<dt>${atEsc(a)}</dt><dd>${atEsc(b)}</dd>`).join('');
  atelierMajBandeau();
  requestAnimationFrame(atelierCadrer);
}
function atelierHisto(texte){
  const h = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  atelier.historique.push({ texte, h });
  if (atelier.historique.length > 50) atelier.historique.shift();
  atelierRendreHisto();
}
function atelierRendreHisto(){
  const ol = atEl('atelierHistorique'); if (!ol) return;
  const e = typeof dessinActif === 'function' && dessinActif() ? dessin.etat : null;
  const moteur = e ? e.retablir.slice().reverse().map(n => `<li><span>${atEsc(n)}</span><small>annulé</small></li>`).join('') + e.annuler.map((n, i) => `<li${i === 0 ? ' class="on"' : ''}><span>${atEsc(n)}</span><small>dessin</small></li>`).join('') : '';
  ol.innerHTML = moteur + atelier.historique.slice().reverse().map((x, i) => `<li${i === 0 && !moteur ? ' class="on"' : ''}><span>${atEsc(x.texte)}</span><small>${x.h}</small></li>`).join('');
}

/* ---------- Fenêtres ---------- */
let atelierOuvreur = null;
function atelierOuvrirDialogue(d){
  atelierFermerMenu(false);
  atelierOuvreur = document.activeElement;
  d.setAttribute('aria-modal', 'true');   // lu par les raccourcis de l’atelier (atelierClavier, dont Alt + ←) : pas de retour pendant une fenêtre ouverte
  d.showModal();
}
function atelierOuvrirMod(){
  livreeModBloc();
  livreeModEtat('');
  atelierOuvrirDialogue(atEl('livreeModDialog'));
  const nom = atEl('livreeModNom'), creer = atEl('livreeCreerMod');
  (creer.disabled ? atEl('livreeModFermer') : nom).focus();
}
/* Modes où un outil marche aujourd'hui, pour l'aide */
function atelierRelieDans(o){
  const m = Object.keys(ATELIER_MODES).filter(x => o.modes.split(' ').includes(x) && o.relie && o.relie(x));
  return m.length ? ' — relié en ' + m.map(x => ATELIER_MODES[x]).join(', ') : ' — pas encore relié';
}
function atelierOuvrirAide(){
  atEl('atelierAideTitre').textContent = 'Aide de l’atelier';
  const outils = ATELIER_OUTILS.map(o => `<dt>${o.touche}</dt><dd>${atEsc(o.nom)} (${o.modes.split(' ').map(m => ATELIER_MODES[m]).join(', ')})${atelierRelieDans(o)}</dd>`).join('');
  atEl('atelierAideCorps').innerHTML = `
    <section><h3>Ce qui marche aujourd’hui</h3><ul>
      <li>Choisir le jeu et le véhicule, puis « Préparer les templates » (bandeau du haut).</li>
      <li>Choisir la pièce (cabine, caisse, accessoire) et la voir à plat et en 3D (modes Dessin, Peinture, 3D).</li>
      <li>Tourner et zoomer la vue 3D (souris, boutons, clavier ; outils Main et Zoom en mode 3D).</li>
      <li>Exporter le template en PNG (panneau Pièces, menu Fichier, « … » du bandeau).</li>
      <li>Importer ta livrée (PNG, JPEG, WebP) et la voir sur le véhicule et sur la toile, sous le template.</li>
      <li>Dessiner en vectoriel en mode Dessin (moteur de VectorCraft) : Sélection, Sélection directe, Plume, Formes (rectangle), Texte (polices de ce PC) ; annuler, rétablir, couper, copier, coller, grouper, refléter, aligner sur la pièce, unir, soustraire, intersection (menus Édition, Objet, Sélection).</li>
      <li>Choisir la couleur du fond et du contour sur une roue chromatique, en hexadécimal ou en R, V, B (pastilles du panneau Couleur et des options de l’outil).</li>
      <li>Importer un logo ou un dessin SVG en formes modifiables (menu Fichier).</li>
      <li>Zoomer et déplacer la toile à plat (outils Main et Zoom, menu Affichage, Ctrl + molette).</li>
      <li>Ton dessin est gardé : il est enregistré pièce par pièce et retrouvé à la réouverture.</li>
      <li>« Créer le mod .scs » avec les livrées importées et les pièces dessinées (le dessin passe aussi sur l’aperçu 3D).</li>
      <li>Menus, panneaux, règles, bandeau, largeur des vues, retour à l’espace précédent.</li>
    </ul></section>
    <section><h3>Affiché pour l’essai, pas encore relié</h3><p>Les outils de peinture en pixels (pinceau, crayon, gomme, remplissage, dégradé, sélections de pixels, pipette, décalcomanie) et les autres commandes et réglages : ils sont à leur place définitive et affichent « pas encore relié » quand on les utilise. Ils seront reliés aux moteurs un par un, sans changer l’écran.</p></section>
    <section><h3>Raccourcis</h3><dl>
      <dt>1, 2, 3, 4</dt><dd>Mode Dessin, Peinture, 3D, Matières (comme les lettres des outils : quand le focus est dans les outils, la toile, la vue 3D ou les options)</dd>
      <dt>Ctrl + I</dt><dd>Importer ma livrée</dd><dt>Ctrl + E</dt><dd>Créer le mod .scs</dd>
      <dt>Ctrl + .</dt><dd>Afficher ou masquer le bandeau contextuel</dd><dt>F6</dt><dd>Aller au bandeau contextuel ; Échap revient</dd>
      <dt>Alt + ←</dt><dd>Revenir à l’espace précédent</dd><dt>F1</dt><dd>Cette aide</dd>
      <dt>Sur la vue 3D</dt><dd>Flèches : tourner · + et - : zoomer · 0 : recentrer</dd>
      ${outils}</dl></section>`;
  atelierOuvrirDialogue(atEl('atelierAide'));
  atEl('atelierAideFermer').focus();
}

/* Crédits des briques libres (menu Aide) : dans la fenêtre d'aide */
function atelierOuvrirCredits(){
  atEl('atelierAideTitre').textContent = 'Crédits des briques libres';
  atEl('atelierAideCorps').innerHTML = `
    <section><h3>Moteur de dessin vectoriel</h3><p>Le dessin de l’atelier utilise le moteur de <b>VectorCraft</b> (ArtCraft Team et contributeurs de VectorCraft), sans son interface.</p></section>
    <section><h3>Textures et archive du mod</h3><p>Les textures DDS et l’archive du mod <code>.scs</code> utilisent <b>craft-libs</b> (ArtCraft Team et contributeurs de craft-libs).</p></section>
    <section><h3>Licence</h3><p>Ces briques sont distribuées sous « MIT OR Apache-2.0 » et utilisées ici sous la licence MIT :</p>
      <p>Copyright (c) 2026 ArtCraft Team and the VectorCraft contributors<br>Copyright (c) 2026 ArtCraft Team and the craft-libs contributors</p>
      <p lang="en">Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:</p>
      <p lang="en">The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.</p>
      <p lang="en">THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</p>
      <p>Le texte complet, avec les autres briques de l’appli, est dans le fichier THIRD_PARTY_NOTICES.txt du code source de la Diamond (dépôt truck-and-coach-hub). Le nom, le logo et les icônes ArtCraft ne sont pas repris.</p></section>`;
  atelierOuvrirDialogue(atEl('atelierAide'));
  atEl('atelierAideFermer').focus();
}

/* ---------- Raccourcis clavier de l'espace ---------- */
let atelierAvantF6 = null;
function atelierClavier(e){
  if (state.view !== 'livree' || document.querySelector('dialog[open]') || document.querySelector('[aria-modal="true"]:not(.hidden)')) return;
  const saisie = e.target.matches && e.target.matches('input:not([type=checkbox]):not([type=radio]), select, textarea, [contenteditable="true"]');
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key === 'F1') { e.preventDefault(); atelierOuvrirAide(); return; }
  // Alt + ← : retour à l'espace précédent, pas derrière le choix du jeu (fond inert), comme les autres boutons Retour
  if (e.altKey && e.key === 'ArrowLeft' && !ctrl && !e.shiftKey && !atEl('atelierRetour').closest('[inert]')) { e.preventDefault(); atelierFermerMenu(false); atelierRetour(); return; }
  if (e.key === 'F6' && !ctrl && !e.altKey) {
    if (!atelier.bandeau) return;
    e.preventDefault();
    if (atEl('atelierBandeau').contains(document.activeElement)) { (atelierAvantF6 && atelierAvantF6.isConnected ? atelierAvantF6 : atEl('livreeTitre')).focus(); return; }
    atelierAvantF6 = document.activeElement;
    atelierMajBandeau();
    const b = atEl('atelierBandeauBarre').querySelector('button[tabindex="0"]'); if (b) b.focus();
    return;
  }
  // Ctrl + . : « . » demande Maj sur un clavier AZERTY
  if (ctrl && !e.altKey && e.key === '.') { e.preventDefault(); atelierBandeau(!atelier.bandeau); return; }
  // Ctrl + + : « + » demande Maj sur un clavier AZERTY
  if (ctrl && !e.altKey && e.key === '+' && typeof dessinDispo === 'function' && dessinDispo() && ['dessin', 'peinture'].includes(atelier.mode) && !atEl('livreeFeuille').hidden) { e.preventDefault(); dessinZoomer(1.25); return; }
  if (ctrl && !e.altKey && !e.shiftKey) {
    const k = e.key.toLowerCase();
    // Enregistrer, ouvrir, nouveau : jamais laissés au navigateur, même depuis un champ
    if (saisie && !['s', 'o', 'n'].includes(k)) return;
    if (k === 'i') { e.preventDefault(); atEl('livreeImporter').disabled ? atelierMessage('« Importer ma livrée » : indisponible pendant un travail en cours.') : atEl('livreeImporter').click(); return; }
    if (k === 'e') { e.preventDefault(); atelierOuvrirMod(); return; }
    // Annuler, copier… : reliés au moteur de dessin en mode Dessin (la saisie d'un champ garde les siens, voir plus haut)
    const relie = { z: 'annuler', y: 'retablir', a: 'tout', c: 'copier', x: 'couper', v: 'coller' }[k];
    if (relie && typeof dessinActif === 'function' && dessinActif()) { e.preventDefault(); dessinCommande(relie); return; }
    if (['+', '=', '-'].includes(k) && typeof dessinDispo === 'function' && dessinDispo() && ['dessin', 'peinture'].includes(atelier.mode) && !atEl('livreeFeuille').hidden) { e.preventDefault(); dessinZoomer(k === '-' ? 1 / 1.25 : 1.25); return; }
    const nr = { n: 'Nouveau projet de livrée', o: 'Ouvrir un projet', s: 'Enregistrer le projet', z: 'Annuler', y: 'Rétablir', t: 'Transformation libre', a: 'Tout sélectionner', c: 'Copier', x: 'Couper', v: 'Coller', '+': 'Zoom avant (toile)', '=': 'Zoom avant (toile)', '-': 'Zoom arrière (toile)' }[k];
    if (nr) { e.preventDefault(); atelierNonRelie(nr, 'commande'); }
    return;
  }
  if (e.altKey || saisie || e.target.closest('[role="menu"]')) return;
  // Touches seules : actives seulement quand le focus est dans les outils, les vues ou les options (WCAG 2.1.4)
  if (!e.target.closest('#atelierOutils, .at-vues, #atelierOptions')) return;
  if (['1', '2', '3', '4'].includes(e.key) && e.target.id !== 'livreeCanvas') { e.preventDefault(); atelierMode({ 1: 'dessin', 2: 'peinture', 3: '3d', 4: 'matieres' }[e.key], true); return; }
  if (e.key.length === 1 && /[a-z]/i.test(e.key) && !e.shiftKey) {
    const o = ATELIER_OUTILS.find(x => x.touche === e.key.toUpperCase() && x.modes.split(' ').includes(atelier.mode));
    if (o) { e.preventDefault(); atelierChoisirOutil(o.id, true); }
  }
}

/* ---------- Branchement ---------- */
(function atelierBrancher(){
  const sec = atEl('v-livree'); if (!sec) return;
  // Barre de menus
  const nav = atEl('atelierMenus'), voisins = [];
  ATELIER_MENUS.forEach((m, i) => {
    const w = document.createElement('div');
    w.innerHTML = `<button type="button" id="atelierMenuBtn${i}" aria-haspopup="menu" aria-expanded="false" aria-controls="atelierMenu${i}">${atEsc(m.nom)}</button><div class="at-menu" id="atelierMenu${i}" role="menu" aria-label="${atEsc(m.nom)}" hidden></div>`;
    nav.appendChild(w);
    voisins.push({ bouton: w.firstElementChild, menu: w.lastElementChild, items: m.items });
  });
  voisins.forEach(v => atelierBrancherMenu(v.bouton, v.menu, v.items, voisins));
  // Survol de la barre quand un menu est ouvert : le menu suit la souris (comme une barre de menus de bureau)
  voisins.forEach(v => v.bouton.addEventListener('pointerenter', () => { if (atelierMenuOuvert && atelierMenuOuvert.menu !== v.menu && voisins.some(x => x.menu === atelierMenuOuvert.menu)) atelierOuvrirMenu(v.bouton, v.menu, v.items); }));
  // Retour et liste des espaces
  // Les deux parties ouvrent la liste des espaces, comme le nom de l'espace dans les autres espaces (défaut signalé par Charles le 11 décembre)
  const em = atEl('atelierEspacesMenu');
  ['atelierRetour', 'atelierEspacesBtn'].map(atEl).forEach(eb => {
    eb.addEventListener('click', () => { if (atelierMenuOuvert && atelierMenuOuvert.menu === em) atelierFermerMenu(true); else atelierOuvrirEspaces(null, eb); });
    eb.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); atelierOuvrirEspaces(e.key === 'ArrowUp' ? 'fin' : null, eb); } });
  });
  // Clavier de la liste des espaces (flèches, Échap…) : même code que les menus ; le bouton créé ici ne sert qu'à satisfaire la signature
  atelierBrancherMenu(document.createElement('button'), em, [], null);
  // Modes
  sec.querySelectorAll('[data-atelier-mode]').forEach(b => { b.onclick = () => atelierMode(b.dataset.atelierMode, true); });
  sec.querySelectorAll('[data-atelier-vers]').forEach(b => { b.onclick = () => atelierMode(b.dataset.atelierVers, true); });
  // Outils
  atEl('atelierOutils').addEventListener('click', e => { const b = e.target.closest('[data-outil]'); if (b) atelierChoisirOutil(b.dataset.outil, true); });
  atelierMajOutils = atelierItinerant(atEl('atelierOutils'), true);
  atelierMajBandeau = atelierItinerant(atEl('atelierBandeauBarre'), false);
  atelierMajBande = atelierItinerant(atEl('atelierBande'), true);
  atEl('atelierOptions').addEventListener('click', e => { if (e.target.closest('[data-atelier-recentrer]')) atEl('livreeRecentrer').click(); });
  // Bouton relié au moteur de dessin (aligner dans les options, annuler / rétablir de l'Historique)
  sec.addEventListener('click', e => { const b = e.target.closest('button[data-dessin]'); if (b && typeof dessinCommande === 'function') dessinCommande(b.dataset.dessin); });
  // Tout élément « pas encore relié » : un message, rien d'autre (un réglage revient à sa valeur)
  sec.addEventListener('click', e => {
    const b = e.target.closest('button[data-nr]');
    if (b) atelierNonRelie(b.dataset.nr, b.dataset.nrSorte);
  });
  sec.addEventListener('change', e => {
    const c = e.target.closest('[data-nr]'); if (!c) return;
    if (c.type === 'checkbox') c.checked = c.defaultChecked;
    else if (c.tagName === 'SELECT') c.selectedIndex = 0;
    else c.value = c.defaultValue;
    atelierNonRelie(c.dataset.nr, c.dataset.nrSorte);
  });
  // Toile à plat : un clic avec un outil pas encore relié le dit
  atEl('atelierToile').addEventListener('pointerdown', () => { if (!atEl('livreeFeuille').hidden) { const o = atelierOutil(atelier.outil); if (!atelierRelie(o) || atelier.mode === '3d') atelierNonRelie(o.nom, 'outil'); } });
  // Outil Zoom en 3D : clic = zoom avant, Alt + clic = zoom arrière (un glisser tourne toujours la vue)
  let depart = null;
  atEl('livreeCanvas').addEventListener('pointerdown', e => { depart = { x: e.clientX, y: e.clientY }; });
  atEl('livreeCanvas').addEventListener('click', e => {
    const glisse = depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > 4;
    if (glisse || atelier.mode !== '3d' || atelier.outil !== 'zoom' || !livree.vue) return;
    livree.vue.zoomer(e.altKey ? 1.25 : 0.8);
  });
  // Bandeau contextuel
  atelierBrancherMenu(atEl('atelierBandeauPlus'), atEl('atelierBandeauMenu'), ATELIER_MENU_BANDEAU, null);
  atEl('atelierBandeauMasquer').onclick = () => atelierBandeau(false);
  atEl('atelierBandeauAfficher').onclick = () => atelierBandeau(true);
  atEl('atelierBandeauBarre').addEventListener('keydown', e => { if (e.key === 'Escape' && atelierAvantF6 && atelierAvantF6.isConnected) { e.preventDefault(); atelierAvantF6.focus(); } });
  // Panneaux
  atEl('atelierBande').addEventListener('click', e => { const b = e.target.closest('[data-panneau]'); if (b) atelierPanneau(b.dataset.panneau); });
  // Séparateur des deux vues
  const s = atEl('atelierSeparateur');
  s.addEventListener('keydown', e => {
    const pas = e.shiftKey ? 64 : 16;
    const n = { ArrowLeft: atelier.seconde + pas, ArrowRight: atelier.seconde - pas, Home: 720, End: 180 }[e.key];
    if (n === undefined) return;
    e.preventDefault(); atelierSeconde(n); atelierGarder();
  });
  s.addEventListener('pointerdown', e => {
    s.setPointerCapture(e.pointerId);
    const x0 = e.clientX, l0 = atelier.seconde;
    const bouge = ev => atelierSeconde(l0 + (x0 - ev.clientX));
    // Un clic sans glisser alterne entre étroite et normale (WCAG 2.5.7 : pas seulement au glisser)
    const fin = (ev) => { s.removeEventListener('pointermove', bouge); s.removeEventListener('pointerup', fin); s.removeEventListener('pointercancel', fin); if (ev.type === 'pointerup' && Math.abs(ev.clientX - x0) < 3) atelierSeconde(atelier.seconde > 240 ? 180 : 300); atelierGarder(); };
    s.addEventListener('pointermove', bouge); s.addEventListener('pointerup', fin); s.addEventListener('pointercancel', fin);
  });
  s.addEventListener('dblclick', () => { atelierSeconde(300); atelierGarder(); });
  // Fenêtres
  atEl('atelierModOuvrir').onclick = atelierOuvrirMod;
  atEl('livreeModFermer').onclick = () => atEl('livreeModDialog').close();
  atEl('atelierAideFermer').onclick = () => atEl('atelierAide').close();
  ['livreeModDialog', 'atelierAide'].forEach(id => atEl(id).addEventListener('close', () => {
    atEl(id).removeAttribute('aria-modal');
    if (atelierOuvreur && atelierOuvreur.isConnected && atelierOuvreur.getClientRects().length) atelierOuvreur.focus(); else atEl('atelierModOuvrir').focus();
  }));
  atEl('livreeModNom').addEventListener('keydown', e => { if (e.key === 'Enter' && !atEl('livreeCreerMod').disabled) { e.preventDefault(); atEl('livreeCreerMod').click(); } });
  // Cadrage de la toile et des règles
  new ResizeObserver(() => atelierCadrer()).observe(atEl('atelierToile'));
  // Hauteur du bandeau contextuel (une ou deux lignes) : la toile et les commandes 3D gardent leur place au-dessus
  new ResizeObserver(() => { const b = atEl('atelierBandeau'); atEl('atelierVuePrincipale').style.setProperty('--at-bandeau-h', (b.hidden ? 0 : atEl('atelierBandeauBarre').offsetHeight) + 'px'); }).observe(atEl('atelierBandeauBarre'));
  atEl('livreeImg').addEventListener('load', atelierMaj);
  document.addEventListener('keydown', atelierClavier);
  window.addEventListener('resize', () => { atelierFermerMenu(false); atelierSeconde(atelier.seconde); });
  // État de départ
  atelierAppliquerPanneaux();
  atelierRegles(atelier.regles);
  atelierBandeau(atelier.bandeau, true);
  atelierSeconde(atelier.seconde);
  atelierPastilles(sec);
  atelierMode(atelier.mode);
  atelierMajBande();
  atelierMaj();
  atelierHisto('Atelier ouvert');
})();

/* Nom du bouton de retour : mis à jour à chaque ouverture de l'espace (appelé par renderLivree) */
function atelierEntrer(){
  atelierFermerMenu(false);
  atEl('atelierRetourNom').textContent = atelierNomEspace(atelierPrecedentSur());
  atelierMaj();
  requestAnimationFrame(() => { atelierCadrer(); atelierMajOutils(atEl('atelierOutils').querySelector('[aria-pressed="true"]')); atelierMajBande(); atelierMajBandeau(); });
}
