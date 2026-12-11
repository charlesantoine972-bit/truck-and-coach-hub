'use strict';
/* Panneau « Configuration du véhicule » : module autonome, prêt à monter dans le panneau « Pièces » de l'interface figée
   de l'Atelier (décision de Charles du 10 décembre : « Panneau à droite »).

   Montage (lot de fusion avec l'interface figée, REFERENTIEL-UI.md § 18, branche claude/atelier-interface-277916) :
     <script src="fonctionnalites/livree/config3d.js"></script>          (déjà chargé par la page)
     <script src="fonctionnalites/livree/panneau-config3d.js"></script>
     const panneau = livreeMonterConfig(conteneur, {
       catalogue,                 // livreeLireCatalogue(…) : catalogue 3D du véhicule
       choix,                     // { chassis, haut, acc: Map } ; livreeConfigDepart(catalogue) pour la configuration de série
       nomHaut: 'Cabine',         // « Cabine », « Caisse » ou « Carrosserie »
       changer(choix) {},         // appelé à chaque changement : redessiner la 3D (livreeAssembler) avec ce choix
       annoncer(texte) {},        // message pour la zone d'état (role="status") de la page, lecteurs d'écran ; à fournir
       niveauTitre: 3,            // niveau des titres de partie (h3 par défaut), selon le titre du panneau
       icone(quoi) {},            // facultatif : image du jeu (élément décoratif, ou null) pour { piece: 'chassis' | 'haut' },
                                  // { acc: id } (accessoire posé) ou { partie: 'Intérieur'… }, posée à côté du nom
     });
     panneau.mettreAJour(catalogue, choix);   // autre véhicule
     panneau.choix();                         // choix actuel
     panneau.detruire();
   Le module ne crée que le contenu (listes) : le titre et la place du panneau sont ceux de l'interface figée.

   Contenu, comme le menu du jeu : Châssis et Cabine (cachés s'il n'y a qu'un choix), puis les emplacements d'accessoires
   rangés par partie du véhicule (Avant, Toit, Côtés et châssis, Arrière, Feux, Intérieur, Autres), une liste par emplacement :
   « Aucun » et les accessoires qui vont sur ce véhicule ; la pièce réellement posée est sélectionnée. */

/* Partie du véhicule d'un emplacement (codes du jeu) : premier motif qui correspond */
const LIV3D_PARTIES = [
  ['Intérieur', /^(toy|curtain|int_|intlight|swheel|steering_w|codrv_seat|p_seats|carpet|set_|frntglss|doortrim|l_pillow|rv_mirror|drv_plate|codrv_plate|cam_cabin)/],
  ['Feux', /(light|^beacon|^markers$|^hl_guard$)/],
  ['Toit', /^(r_grill|r_deflector|flag_|l_horn|r_horn|c_grill)/],
  ['Arrière', /^(r_bumper|r_chs_cover|r_panel|r_logo|trlr_cables|r_mudflap|r_fender|r_fendr)/],
  ['Avant', /^(f_|badge$|b_grill$|sunshld$|sunshield$)/],
  ['Côtés et châssis', /^(sideskirt|s_|cor_def|tank|exhaust|chs_|doorstep|doorhndl|mirror|mir_guard|windowtrim|decals|warnsticker|mudflaps|filter|p_decal)/],
];
const livreePartie = (type) => (LIV3D_PARTIES.find(([, re]) => re.test(type)) || ['Autres'])[0];
const LIV3D_ORDRE_PARTIES = ['Avant', 'Toit', 'Côtés et châssis', 'Arrière', 'Feux', 'Intérieur', 'Autres'];

/* Nouveau châssis ou nouvelle cabine : la pièce qui ne va plus avec l'autre est remplacée (série du concessionnaire
   d'abord) ; renvoie le choix et une note à annoncer */
function livreeChoixApres(cat, choix, sorte, nomHaut){
  const r = { chassis: choix.chassis, haut: choix.haut, acc: choix.acc };
  const hauts = livreeHautsPour(cat, r.chassis);
  let note = '';
  if (sorte === 'haut' && r.haut && !hauts.some(x => x.id === r.haut)) {
    const s = cat.series.find(x => x.haut === r.haut && livTrouver(cat.chassis, x.chassis));
    const ch = s ? livTrouver(cat.chassis, s.chassis) : cat.chassis.find(x => livreeHautsPour(cat, x.id).some(y => y.id === r.haut));
    if (ch) { r.chassis = ch.id; note = ` Châssis « ${ch.nom} » choisi pour aller avec cette ${nomHaut.toLowerCase()}.`; }
  } else if (!hauts.some(x => x.id === r.haut)) {
    const s = cat.series.find(x => x.chassis === r.chassis && hauts.some(y => y.id === x.haut)), avant = livTrouver(cat.hauts, r.haut);
    r.haut = s ? s.haut : hauts[0] ? hauts[0].id : null;
    const apres = livTrouver(cat.hauts, r.haut);
    if (avant && apres) note = ` « ${avant.nom} » ne va pas sur ce châssis : « ${apres.nom} » est choisie à la place.`;
  }
  return { choix: r, note };
}

function livreeMonterConfig(conteneur, options){
  const o = { ...options, nomHaut: options.nomHaut || 'Cabine', changer: options.changer || (() => {}), niveauTitre: options.niveauTitre || 3 };
  // Annonces espacées : parcourir une liste fermée aux flèches déclenche un changement à chaque pas (Windows)
  let minuteur = 0;
  const annoncer = (t) => { clearTimeout(minuteur); minuteur = setTimeout(() => options.annoncer && options.annoncer(t), 500); };
  // Copie du choix : la Map des accessoires de l'appelant n'est pas modifiée en douce (il reçoit le choix par changer)
  const copie = (x) => (x ? { ...x, acc: new Map(x.acc) } : x);
  let cat = o.catalogue, choix = copie(o.choix), n = 0;
  const prefixe = `livCfg${Math.random().toString(36).slice(2, 8)}`;
  const racine = document.createElement('div');
  racine.className = 'livree-config3d';
  conteneur.appendChild(racine);

  const el = (tag, props = {}, enfants = []) => { const e = Object.assign(document.createElement(tag), props); enfants.forEach(x => e.append(x)); return e; };
  // Deux pièces ou accessoires du même nom : distingués (détail du modèle, sinon numéro)
  const nomPiece = (l, x) => (l.filter(y => y.nom === x.nom).length > 1 && x.detail ? `${x.nom} (${x.detail})` : x.nom);
  const nomAcc = (l, a) => { const memes = l.filter(b => b.nom === a.nom); return memes.length > 1 ? `${a.nom} ${memes.indexOf(a) + 1}` : a.nom; };
  const liste = (etiquette, valeurs, choisi, donnees) => {
    const id = `${prefixe}-${n++}`, sel = el('select', { id });
    valeurs.forEach(([v, t]) => sel.append(el('option', { value: v, textContent: t, selected: v === choisi })));
    Object.assign(sel.dataset, donnees);
    const champ = el('div', { className: 'livree-config3d-champ' }, [el('label', { htmlFor: id, className: 'livree-config3d-etiquette' }, [el('span', { textContent: etiquette })]), sel]);
    poserIcone(sel);
    return champ;
  };
  // Image du jeu à côté du nom (emplacement A, option `icone`) : décorative, posée quand elle arrive, rien si le jeu n'en a pas
  function poserIcone(sel){
    const etiquette = sel.previousElementSibling, cle = sel.dataset.sorte + ':' + sel.value;
    if (!etiquette || etiquette.dataset.icone === cle) return;
    etiquette.dataset.icone = cle;
    etiquette.querySelectorAll('.img-jeu').forEach(x => x.remove());
    const quoi = sel.dataset.sorte === 'acc' ? (sel.value ? { acc: sel.value } : null) : { piece: sel.dataset.sorte };
    const image = quoi && o.icone ? o.icone(quoi) : null;
    if (image) etiquette.append(image);
  }
  const poses = () => new Map(livreeEquipement(cat, choix).acc.map(a => [a.type, a]));
  // Groupe d'une partie du véhicule : légende titrée, pour sauter d'une partie à l'autre au lecteur d'écran
  const groupe = (titre, champs, partie) => {
    const image = partie && o.icone ? o.icone({ partie: titre }) : null;
    return el('fieldset', { className: 'livree-config3d-groupe' }, [el('legend', {}, [el(`h${o.niveauTitre}`, {}, [titre, ...(image ? [image] : [])])]), ...champs]);
  };
  // Ce que proposent les listes (emplacements et accessoires) : si ça change, le panneau est reconstruit
  const signature = (parType) => [...parType].map(([t, l]) => t + ':' + l.map(a => a.id).join(',')).join('|');
  let propose = '';

  function afficher(){
    const focus = document.activeElement && racine.contains(document.activeElement) ? document.activeElement.dataset : null;
    racine.replaceChildren();
    if (!cat || !choix) return;
    const hauts = livreeHautsPour(cat, choix.chassis);
    const vehicule = [];
    if (cat.chassis.length > 1) vehicule.push(liste('Châssis', cat.chassis.map(x => [x.id, nomPiece(cat.chassis, x)]), choix.chassis, { sorte: 'chassis' }));
    if (hauts.length > 1) vehicule.push(liste(o.nomHaut, hauts.map(x => [x.id, nomPiece(hauts, x)]), choix.haut, { sorte: 'haut' }));
    if (vehicule.length) racine.append(groupe('Véhicule', vehicule));
    const parType = livreeAccessoiresPour(cat, choix), p = poses(), parties = new Map();
    propose = signature(parType);
    for (const [type, l0] of parType) {
      // Pièce imposée par le jeu sans être proposée : ajoutée à la liste, pour qu'elle reste affichée
      const l = p.has(type) && !l0.includes(p.get(type)) ? [...l0, p.get(type)] : l0;
      const partie = livreePartie(type);
      if (!parties.has(partie)) parties.set(partie, []);
      // Deux codes du jeu au même nom (ex. deux sortes de gyrophare) : le code entre parenthèses les distingue
      const nom = [...parType.keys()].some(u => u !== type && livreeEmplacement(u) === livreeEmplacement(type)) ? `${livreeEmplacement(type)} (${type})` : livreeEmplacement(type);
      parties.get(partie).push(liste(nom, [['', 'Aucun'], ...l.map(a => [a.id, nomAcc(l, a)])], p.has(type) ? p.get(type).id : '', { sorte: 'acc', type, nom }));
    }
    for (const partie of LIV3D_ORDRE_PARTIES) {
      if (parties.has(partie)) racine.append(groupe(partie, parties.get(partie), true));
    }
    if (!racine.children.length) racine.append(el('p', { textContent: 'Configuration de série : rien à choisir pour ce véhicule.' }));
    // Le focus revient sur la même liste après une reconstruction ; si elle a disparu, sur la première liste (sinon le panneau)
    if (focus) {
      const l = [...racine.querySelectorAll('select')];
      const s = l.find(x => x.dataset.sorte === focus.sorte && (x.dataset.type || '') === (focus.type || '')) || l[0];
      if (s) s.focus(); else { racine.tabIndex = -1; racine.focus(); }
    }
  }

  function changement(ev){
    const s = ev.target;
    if (!(s instanceof HTMLSelectElement) || !cat) return;
    if (s.dataset.sorte === 'chassis' || s.dataset.sorte === 'haut') {
      const r = livreeChoixApres(cat, { ...choix, [s.dataset.sorte]: s.value }, s.dataset.sorte, o.nomHaut);
      choix = r.choix;
      const ch = livTrouver(cat.chassis, choix.chassis), h = livTrouver(cat.hauts, choix.haut);
      afficher();
      annoncer(`Configuration : ${[ch && ch.nom, h && h.nom].filter(Boolean).join(' · ')}.${r.note}`);
    } else {
      const type = s.dataset.type, id = s.value || null, voulu = id && livTrouver(cat.accessoires, id);
      choix.acc.set(type, id);
      const p = poses(), pose = p.get(type) || null, reel = pose ? pose.nom : 'Aucun';
      // Le jeu peut imposer une autre pièce (ex. la grille du châssis assortie à celle de la cabine) : ce qui est posé est annoncé
      const impose = (pose && pose.id) !== id;
      let refaire = signature(livreeAccessoiresPour(cat, choix)) !== propose;
      if (!refaire) {
        // Les autres listes suivent (pièces imposées ou retirées), sans reconstruire celle qui a le focus
        for (const x of racine.querySelectorAll('select[data-type]')) {
          const q = p.get(x.dataset.type), v = q ? q.id : '';
          if (x !== s || impose) x.value = v;
          if (x.value !== v) refaire = true;   // pièce absente de la liste : reconstruction
        }
      }
      if (refaire) afficher();
      else racine.querySelectorAll('select[data-type]').forEach(poserIcone);
      annoncer(`${s.dataset.nom} : ${reel}.` + (impose ? ` (${voulu ? voulu.nom : 'Aucun'} ne va pas avec les autres pièces : ${reel} est posé à la place.)` : ''));
    }
    o.changer(copie(choix));
  }
  racine.addEventListener('change', changement);
  afficher();

  return {
    mettreAJour(c, x){ cat = c; choix = copie(x); afficher(); },
    choix: () => copie(choix),
    detruire(){ clearTimeout(minuteur); racine.removeEventListener('change', changement); racine.remove(); },
  };
}
