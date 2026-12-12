/* Atelier livrée — panneaux Couleur et Nuancier (lot B de la coquille, décision de Charles du 11 décembre 2026 : « Oui, avec
   les correctifs » ; consigne VALIDÉE de la maquette : roue chromatique, nuancier). REFERENTIEL-UI.md § 18.5.
   - Couleur : proxy Fond / Contour (choisir, échanger, « Aucune » : pas de fond ou pas de contour, lot C), roue (anneau de
     teinte autour d'un carré saturation / luminosité, souris et clavier), curseurs T / S / L, hexadécimal, R V B, couleurs
     récentes, bouton Pipette (choisit l'outil Pipette, relié en mode Dessin au lot C : couleurPrendre).
   - Une seule roue : celle du panneau. Les pastilles Fond / Contour des options de l'outil (data-roue) amènent le panneau
     Couleur devant, sur le bon proxy, au lieu d'ouvrir une fenêtre (la roue flottante du 11 décembre est remplacée).
   - La couleur part au moteur de dessin (dessinPoserCouleur, dessin.js) au lâcher de la souris, après une courte pause au
     clavier, ou à la validation d'un champ : un pas d'historique par geste. Hors mode Dessin (P5 (b) de ux-researcher, décision
     VALIDÉE « On garde ce que UX Researcher a dit », lot C) : la roue garde la couleur choisie sans la poser, pour « Nouvelle
     nuance » ; ses quatre conditions : 1) les carrés Fond / Contour et la barre du haut gardent la couleur posée, seule la roue
     garde l'aperçu ; 2) le titre de la roue dit « pas posée » ; 3) en passant en mode Dessin, rien n'est posé tout seul ;
     4) si le moteur refuse la couleur, le panneau revient toujours à la couleur posée.
   - Nuancier : groupes « Livrée » (vide au départ) et « Couleurs de base », grille, « Nouvelle nuance » (couleur affichée du
     proxy choisi, dans « Livrée »), « Supprimer la nuance » (celle choisie) ; clic sur une nuance = couleur du proxy choisi.
     Gardé sur ce PC avec les couleurs récentes (store, clé atelierCouleurs). Plus tard : bibliothèques, nuances globales. */

const COULEUR_NOMS = { fond: 'fond', contour: 'contour' };
const COULEUR_BASE = ['#FFFFFF', '#C8CCD2', '#8A9099', '#4A4F57', '#000000', '#D7263D', '#F46036', '#F2C14E', '#2E933C', '#1B998B', '#2F6DB5', '#1E3A5F', '#6A4C93'];
const COULEUR_RECENTES_MAX = 10;
/* Roue : 168 px ; anneau entre les rayons 66 et 84 ; carré de 88 px au centre */
const ROUE_COTE = 168, ROUE_R = 84, ROUE_RI = 66, ROUE_CARRE = 88, ROUE_C0 = (ROUE_COTE - ROUE_CARRE) / 2;

/* ---------- Conversions (teinte 0-360, saturation et luminosité 0-1, R V B 0-255) ---------- */
function roueVersRvb(h, s, v){
  const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}
function roueDepuisRvb(r, g, b){
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, max ? d / max : 0, max];
}
const roueHex = (rvb) => '#' + rvb.map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
const roueLire = (hex) => { const n = parseInt(String(hex).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const roueHexOk = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/* ---------- État : couleurs posées (celles du moteur en mode Dessin), proxy choisi, aperçu en cours, nuancier ---------- */
const COULEUR_DEPART = Object.fromEntries((ATELIER_OPTIONS.objet || []).filter(o => Array.isArray(o) && o[0] === 'pastille').map(o => [o[1] === 'Fond' ? 'fond' : 'contour', o[2]]));
const couleur = { quoi: 'fond', fond: COULEUR_DEPART.fond || '#FFFFFF', contour: COULEUR_DEPART.contour || '#1E3A5F', h: 0, s: 0, v: 0, geste: null, minuterie: 0, anneau: null, choisie: null, curseurSouris: false, recenteEnAttente: null,
  nonPosee: false, refusDit: null, aucun: { fond: false, contour: true },   // au départ : un fond, pas de contour (demande de Charles du 12 décembre)
  mixte: { fond: false, contour: false } };   // objets choisis de couleurs différentes : la roue garde la sienne, la reposer a un effet
const couleurDonnees = (function couleurLireDonnees(){
  const d = store.get('atelierCouleurs', {}) || {};
  const nuances = (l) => Array.isArray(l) ? [...new Set(l.filter(roueHexOk).map(x => x.toUpperCase()))] : null;
  const g = Array.isArray(d.groupes) && d.groupes.length === 2 && d.groupes.every(x => x && typeof x.nom === 'string' && nuances(x.nuances)) ? d.groupes : null;
  return {
    recentes: (nuances(d.recentes) || []).slice(0, COULEUR_RECENTES_MAX),
    groupes: g ? g.map(x => ({ nom: x.nom, nuances: nuances(x.nuances) })) : [{ nom: 'Livrée', nuances: [] }, { nom: 'Couleurs de base', nuances: COULEUR_BASE.slice() }],
  };
})();
const couleurGarder = () => store.set('atelierCouleurs', couleurDonnees);
const couleurActuelle = () => roueHex(roueVersRvb(couleur.h, couleur.s, couleur.v));
/* Couleur posée du fond ou du contour (options de l'outil) ; 'aucune' : pas de fond, ou pas de contour */
const couleurValeur = (quoi) => couleur.aucun[quoi] ? 'aucune' : couleur[quoi];

/* Charge une couleur dans la roue ; un gris garde sa teinte, un noir garde aussi sa saturation (la roue ne saute pas) */
function couleurCharger(hex){
  const [h, s, v] = roueDepuisRvb(...roueLire(hex));
  if (v > 0 && s > 0) couleur.h = h;
  if (v > 0) couleur.s = s;
  couleur.v = v;
}

/* ---------- Dessin de la roue (canevas, net sur un écran à haute densité : devicePixelRatio) ---------- */
function roueAnneau(k){
  if (couleur.anneau && couleur.anneau.k === k) return couleur.anneau.img;
  const n = Math.round(ROUE_COTE * k), img = new ImageData(n, n), r0 = ROUE_R * k, ri = ROUE_RI * k;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = i + 0.5 - r0, dy = j + 0.5 - r0, d = Math.hypot(dx, dy);
    if (d > r0 || d < ri) continue;
    const [r, g, b] = roueVersRvb((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, 1, 1), o = (j * n + i) * 4;
    img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = d > r0 - 1 || d < ri + 1 ? 128 : 255;
  }
  couleur.anneau = { k, img };
  return img;
}
function roueDessiner(){
  const c = document.querySelector('#atelierRoue canvas'); if (!c) return;
  const k = Math.min(4, Math.max(1, window.devicePixelRatio || 1)), n = Math.round(ROUE_COTE * k);
  if (c.width !== n) { c.width = n; c.height = n; }
  const x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, n, n);
  x.putImageData(roueAnneau(k), 0, 0);
  // Carré : saturation de gauche à droite, luminosité de bas en haut, pour la teinte choisie
  const m = Math.round(ROUE_CARRE * k), carre = new ImageData(m, m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const [r, g, b] = roueVersRvb(couleur.h, i / (m - 1), 1 - j / (m - 1)), o = (j * m + i) * 4;
    carre.data[o] = r; carre.data[o + 1] = g; carre.data[o + 2] = b; carre.data[o + 3] = 255;
  }
  x.putImageData(carre, Math.round(ROUE_C0 * k), Math.round(ROUE_C0 * k));
  // Repères (unités CSS) : cercle foncé puis clair, lisibles sur toutes les couleurs
  x.setTransform(k, 0, 0, k, 0, 0);
  const a = couleur.h * Math.PI / 180, rm = (ROUE_R + ROUE_RI) / 2;
  const reperes = [[ROUE_R + Math.sin(a) * rm, ROUE_R - Math.cos(a) * rm, 6], [ROUE_C0 + couleur.s * ROUE_CARRE, ROUE_C0 + (1 - couleur.v) * ROUE_CARRE, 5]];
  reperes.forEach(([px, py, r]) => [['#000', 4], ['#fff', 2]].forEach(([st, w]) => { x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.strokeStyle = st; x.lineWidth = w; x.stroke(); }));
}

/* ---------- Affichage ---------- */
/* Proxy : la couleur posée, ou l'aperçu en cours pour le proxy choisi */
function couleurProxys(apercu){
  ['fond', 'contour'].forEach(q => {
    const b = atEl(q === 'fond' ? 'atelierProxyFond' : 'atelierProxyContour'); if (!b) return;
    // Hors mode Dessin, le carré garde la couleur posée : seule la roue montre l'aperçu (P5 (b), condition 1)
    const apercuIci = q === couleur.quoi && apercu && couleurMoteurPret() && !couleur.nonPosee && apercu !== couleur[q];
    const aucun = !apercuIci && couleur.aucun[q], hex = apercuIci ? apercu : couleur[q];
    b.dataset.couleur = aucun ? '' : hex;
    if (q === 'fond') b.style.background = aucun ? '' : hex; else b.style.borderColor = aucun ? '' : hex;
    b.classList.toggle('at-aucune', aucun);
    b.setAttribute('aria-pressed', String(q === couleur.quoi));
    b.setAttribute('aria-label', `${q === 'fond' ? 'Fond' : 'Contour'} : ${aucun ? 'aucun' : hex}`);
    // Un seul arrêt de tabulation pour Fond / Contour : celui qui a le focus, sinon celui qu'on modifie
    const f = document.activeElement, dedans = b.parentElement.contains(f) ? f : null;
    b.tabIndex = (dedans ? b === dedans : q === couleur.quoi) ? 0 : -1;
  });
}
/* Aperçu de la couleur de la roue partout dans le panneau (sauf le champ en cours de saisie), sans rien poser */
function couleurApercu(sauf){
  if (!atEl('atelierRoue')) return;
  const rvb = roueVersRvb(couleur.h, couleur.s, couleur.v), hex = roueHex(rvb);
  const h = Math.round(couleur.h) % 360, s = Math.round(couleur.s * 100), v = Math.round(couleur.v * 100);
  const pose = (id, val) => { const i = atEl(id); if (i && i !== sauf) { i.value = val; i.defaultValue = val; } };
  pose('atelierCouleurT', h); pose('atelierCouleurS', s); pose('atelierCouleurL', v);
  pose('atelierHex', hex); pose('atelierR', rvb[0]); pose('atelierV', rvb[1]); pose('atelierB', rvb[2]);
  [['atelierCouleurT', h, `${h} degré${h > 1 ? 's' : ''}`], ['atelierCouleurS', s, `${s} %`], ['atelierCouleurL', v, `${v} %`]].forEach(([id, n, t]) => {
    atEl(id).setAttribute('aria-valuetext', t); atEl(id + 'Val').textContent = String(n);
  });
  const an = atEl('atelierRoueAnneau'), ca = atEl('atelierRoueCarre');
  an.setAttribute('aria-valuenow', String(h)); an.setAttribute('aria-valuetext', `${h} degré${h > 1 ? 's' : ''}`);
  ca.setAttribute('aria-valuenow', String(s)); ca.setAttribute('aria-valuetext', `saturation ${s} %, luminosité ${v} %`);
  couleurProxys(hex);
  roueDessiner();
}
function couleurAfficher(){
  if (!atEl('atelierRoue')) return;
  couleurMajTitre();
  couleurApercu();
  couleurRendreRecentes();
  couleurMajEtat();
}
/* Titre de la roue : « — pas posée » tant que la roue garde une couleur que le moteur n'a pas reçue (P5 (b), condition 2) */
function couleurMajTitre(){
  const t = atEl('atelierRoueT'); if (!t) return;
  const r = couleur.nonPosee && typeof dessinRaisonCouleur === 'function' ? dessinRaisonCouleur() : null;
  t.textContent = `Couleur du ${COULEUR_NOMS[couleur.quoi]}${couleur.nonPosee ? ` — pas posée${r && r.court === 'se pose en mode Dessin' ? ' (mode Dessin)' : ''}` : ''}`;
  t.title = t.textContent;
}
/* La couleur de la roue n'est plus « pas posée » (posée, abandonnée, autre proxy) */
function couleurPosee(){
  if (!couleur.nonPosee) return;
  couleur.nonPosee = false; couleur.refusDit = null;
  couleurMajTitre();
}
/* Mention à côté du titre de la roue : vide quand la couleur peut être posée, sinon pourquoi (version courte) */
function couleurMajEtat(){
  const e = atEl('atelierRoueEtat'); if (!e) return;
  const r = typeof dessinRaisonCouleur === 'function' ? dessinRaisonCouleur() : null;
  e.textContent = r ? r.court : '';
  e.title = r ? r.long : '';   // texte complet si la ligne est coupée
  couleurMajTitre();
}
function couleurPastilles(liste, nom, choisie){
  return liste.map(hex => `<button type="button" class="at-pastille" data-nuance="${hex}" data-couleur="${hex}" aria-label="${nom} ${hex}" title="${hex}"${choisie !== undefined ? ` aria-pressed="${hex === choisie}"` : ''} tabindex="-1"></button>`).join('');
}
function couleurRendreRecentes(){
  const c = atEl('atelierRecentes'); if (!c) return;
  const l = couleurDonnees.recentes;
  // La pastille qui a le focus le garde après le rendu (elle a pu changer de place)
  const garde = c.contains(document.activeElement) ? document.activeElement.dataset.nuance : null;
  c.innerHTML = l.length ? couleurPastilles(l, 'Couleur récente') : '<span class="at-legende">Aucune pour l’instant : chaque couleur posée s’ajoute ici.</span>';
  atelierPastilles(c);   // couleur posée par le script, pas par un attribut style (CSP)
  const b = garde ? c.querySelector(`[data-nuance="${garde}"]`) || c.querySelector('button') : null;
  couleurItinerantMaj(c, b);
  if (b) b.focus();
}
function nuancierRendre(focus){
  const c = atEl('atelierNuancierGroupes'); if (!c) return;
  const ch = couleur.choisie;
  c.innerHTML = couleurDonnees.groupes.map((g, i) => `<p class="at-legende at-nuancier-nom" id="atelierNuGrp${i}">${atEsc(g.nom)}</p>`
    + (g.nuances.length ? `<div class="at-nuances" role="group" aria-labelledby="atelierNuGrp${i}" data-groupe="${i}">${couleurPastilles(g.nuances, 'Nuance', ch && ch.g === i ? ch.hex : null)}</div>`
      : '<p class="at-legende at-nuancier-vide" title="« Nouvelle nuance » ajoute à ce groupe la couleur affichée dans le panneau Couleur." aria-describedby="atelierNuancierVideAide">Aucune nuance.</p>')).join('');
  atelierPastilles(c);
  nuancierMajChoisie();
  c.querySelectorAll('.at-nuances').forEach(g => couleurItinerantMaj(g));
  if (focus) { const b = c.querySelector(`[data-groupe="${focus.g}"] [data-nuance="${focus.hex}"]`); if (b) { couleurItinerantMaj(b.parentElement, b); b.focus(); } }
}

/* Ligne toujours présente sous les groupes : code de la nuance choisie, ou un tiret */
function nuancierMajChoisie(){
  const e = atEl('atelierNuanceChoisie'); if (!e) return;
  const ch = couleur.choisie;
  e.textContent = `Nuance choisie : ${ch ? ch.hex : '—'}`;
}

/* Grilles de pastilles (récentes, groupes du nuancier) : un seul arrêt de tabulation, flèches dedans, Début, Fin */
function couleurItinerantMaj(grille, cible){
  const l = [...grille.querySelectorAll('button')];
  const c = (cible && l.includes(cible) && cible) || l.find(b => b.tabIndex === 0) || l.find(b => b.getAttribute('aria-pressed') === 'true') || l[0];
  l.forEach(b => { b.tabIndex = b === c ? 0 : -1; });
}
function couleurItinerantTouche(e){
  const grille = e.target.closest('.at-nuances'); if (!grille || !e.target.matches('button')) return;
  const l = [...grille.querySelectorAll('button')], i = l.indexOf(e.target);
  // Haut / bas : rangée voisine (même colonne, d'après la position affichée)
  const parRangee = (sens) => { const x = e.target.offsetLeft, y = e.target.offsetTop; const r = l.filter(b => sens > 0 ? b.offsetTop > y : b.offsetTop < y); if (!r.length) return i; const ry = sens > 0 ? Math.min(...r.map(b => b.offsetTop)) : Math.max(...r.map(b => b.offsetTop)); const ligne = r.filter(b => b.offsetTop === ry); return l.indexOf(ligne.reduce((m, b) => Math.abs(b.offsetLeft - x) < Math.abs(m.offsetLeft - x) ? b : m)); };
  const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1, ArrowDown: parRangee(1), ArrowUp: parRangee(-1) }[e.key];
  if (j === undefined) return;
  e.preventDefault();
  const c = l[Math.max(0, Math.min(l.length - 1, j))]; couleurItinerantMaj(grille, c); c.focus();
}

/* ---------- Pose ---------- */
const couleurMoteurPret = () => typeof dessinActif === 'function' && dessinActif();
/* Pose la couleur de la roue sur le proxy choisi. Hors mode Dessin : message, et retour à la couleur posée. */
/* source (couleurs récentes) : 'geste' fin d'un geste (lâcher, champ validé, focus qui part) ; 'pause' pause du clavier
   (retenue jusqu'à la fin du geste) ; 'reprise' couleur récente ou nuance (l'ordre des récentes ne change pas) */
function couleurPoser(muet, source = 'geste'){
  clearTimeout(couleur.minuterie); couleur.minuterie = 0;
  const hex = couleurActuelle(), quoi = couleur.quoi;
  if (!couleurMoteurPret()) { couleurGarderSansPoser(); return; }
  if (hex === couleur[quoi] && !couleur.aucun[quoi] && !couleur.mixte[quoi]) { couleurPosee(); if (source === 'geste') couleurFinGeste(); return; }   // rien n'a changé : pas de pas d'historique vide
  dessinPoserCouleur(quoi, hex, muet).then(ok => { if (ok) { couleurPosee(); couleurRetenir(hex, source); } });
}
/* Hors mode Dessin (P5 (b)) : la roue garde la couleur choisie, rien n'est posé ; « Nouvelle nuance » peut la garder.
   Le message n'est dit qu'au premier refus pour une même raison ; le titre de la roue le rappelle ensuite. */
function couleurGarderSansPoser(){
  const r = typeof dessinRaisonCouleur === 'function' ? dessinRaisonCouleur() : null;
  couleur.nonPosee = !!r && couleurActuelle() !== couleur[couleur.quoi];
  couleurMajTitre();
  if (!couleur.nonPosee || couleur.refusDit === (r && r.court)) return;
  couleur.refusDit = r.court;
  atelierMessage(r.court === 'se pose en mode Dessin' ? 'La couleur se pose en mode Dessin : elle reste dans le panneau, « Nouvelle nuance » peut la garder.'
    : `${r.long} Elle reste dans le panneau ; « Nouvelle nuance » peut la garder.`);
}
/* Abandonne l'aperçu en cours (pause du clavier comprise) et revient à la couleur posée ; appelé aussi par dessin.js
   quand le moteur refuse une couleur */
function couleurRevenir(){
  clearTimeout(couleur.minuterie); couleur.minuterie = 0;
  couleur.nonPosee = false; couleur.refusDit = null;
  couleurCharger(couleur[couleur.quoi]);
  couleurMajTitre();
  couleurApercu();
}
/* Clavier (roue, curseurs) : une flèche = un pas d'aperçu ; la couleur est posée après une courte pause (un pas d'historique) */
function couleurPoserBientot(){
  clearTimeout(couleur.minuterie);
  couleur.minuterie = setTimeout(() => couleurPoser(true, 'pause'), 400);
}
/* Une couleur toute faite (récente, nuance) sur le proxy choisi */
function couleurPoserHex(hex){
  couleurCharger(hex); couleurApercu();
  couleurPoser(false, 'reprise');
}
/* Couleurs récentes : seulement à la fin d'un geste, jamais à chaque pause du clavier ; reprendre une couleur déjà
   présente ne change pas l'ordre (la pastille sous la souris reste la même) */
function couleurRetenir(hex, source){
  if (source === 'pause') { couleur.recenteEnAttente = hex; return; }
  couleur.recenteEnAttente = null;
  const l = couleurDonnees.recentes;
  if (source === 'reprise' && l.includes(hex)) return;
  couleurDonnees.recentes = [hex, ...l.filter(x => x !== hex)].slice(0, COULEUR_RECENTES_MAX);
  couleurGarder();
  couleurRendreRecentes();
}
/* Fin d'un geste au clavier (le focus quitte la roue ou un curseur) : la couleur en attente part, ou celle déjà posée
   pendant une pause entre dans les couleurs récentes */
function couleurFinGeste(){
  if (couleur.minuterie) { couleurPoser(true, 'geste'); return; }
  if (couleur.recenteEnAttente) couleurRetenir(couleur.recenteEnAttente, 'geste');
}
/* Appelé par dessin.js à chaque réponse du moteur : couleurs réelles du fond et du contour (prochains objets, sélection) */
function couleurMoteur(fond, contour){
  let change = false;
  [['fond', fond], ['contour', contour]].forEach(([q, v]) => {
    // Couleurs différentes, dégradé, image : pas de couleur unique, le carré garde la sienne
    couleur.mixte[q] = v !== 'aucune' && !roueHexOk(v);
    if (couleur.mixte[q]) return;
    const aucun = v === 'aucune';   // « Aucune » : pas de fond ou pas de contour (la roue garde la dernière couleur)
    if (aucun !== couleur.aucun[q]) { couleur.aucun[q] = aucun; change = true; }
    if (roueHexOk(v) && v.toUpperCase() !== couleur[q]) { couleur[q] = v.toUpperCase(); change = true; }
  });
  if (!change || !atEl('atelierRoue')) return;
  // Pendant un geste (glisser, pause du clavier), ou tant qu'elle garde une couleur pas posée, la roue garde son aperçu
  if (!couleur.geste && !couleur.minuterie && !couleur.nonPosee) couleurCharger(couleur[couleur.quoi]);
  couleurApercu();
}

/* ---------- Commandes du panneau ---------- */
function couleurChoisirProxy(quoi){
  couleurFinGeste();   // la couleur en attente part d'abord sur l'ancien proxy (fin du geste)
  couleur.quoi = quoi;
  couleur.nonPosee = false; couleur.refusDit = null;
  couleurCharger(couleur[quoi]);
  couleurAfficher();
  nuancierRendre();
}
/* Le moteur n'a pas de commande d'échange : deux poses, donc deux pas d'historique (deux Ctrl + Z). L'annonce vient de la
   réponse du moteur à la seconde pose ; un refus est affiché par dessinPoserCouleur. */
function couleurEchanger(){
  if (!couleurMoteurPret()) { atelierMessage(dessinMessageCouleur()); return; }   // la couleur gardée dans la roue reste
  couleurRevenir();   // un aperçu en attente (pause du clavier) est abandonné, pas posé
  if (couleur.mixte.fond || couleur.mixte.contour) { atelierMessage('Rien à échanger : les objets choisis n’ont pas tous les mêmes couleurs. Choisis un seul objet, puis recommence.'); return; }
  const fond = couleurValeur('fond'), contour = couleurValeur('contour'), dit = (c) => c === 'aucune' ? 'aucun' : c;
  if (fond === contour) { atelierMessage(`Rien à échanger : le fond et le contour sont pareils (${dit(fond)}).`); return; }
  // La seconde couleur ne part que si la première a été posée (sinon le fond et le contour finiraient identiques)
  dessinPoserCouleur('fond', contour, true).then(ok => { if (ok) dessinPoserCouleur('contour', fond, `Fond et contour échangés : fond ${dit(contour)}, contour ${dit(fond)}.`); });
}
/* « Aucune » (lot C) : pas de fond ou pas de contour, pour la sélection et les prochains objets (proxy choisi, ou quoi) */
function couleurAucune(quoi = couleur.quoi){
  if (!couleurMoteurPret()) { atelierMessage(dessinMessageCouleur()); return; }
  if (couleur.aucun[quoi] && !(dessin.etat && dessin.etat.selection)) { atelierMessage(`Le ${COULEUR_NOMS[quoi]} est déjà sur « aucun » pour les prochains objets.`); return; }
  couleurRevenir();
  dessinPoserCouleur(quoi, 'aucune');
}
/* Pipette (dessin.js) : couleur prise sur la toile, posée sur le proxy choisi comme une nuance */
function couleurPrendre(hex){
  couleurCharger(hex); couleurApercu();
  if (hex === couleur[couleur.quoi] && !couleur.aucun[couleur.quoi] && !couleur.mixte[couleur.quoi]) { announce(`Pipette : ${hex}, déjà la couleur du ${COULEUR_NOMS[couleur.quoi]}.`); return; }
  couleurPoser(`Pipette : ${hex} pris pour le ${COULEUR_NOMS[couleur.quoi]}.`, 'reprise');
}
function couleurPipette(){
  const o = ATELIER_OUTILS.find(x => x.id === 'pipette');
  if (o && o.modes.split(' ').includes(atelier.mode)) atelierChoisirOutil('pipette', true);
  else atelierNonRelie('Pipette', 'outil');
}
/* Pastilles Fond / Contour des options de l'outil : le panneau Couleur devant, sur ce proxy (volet en mode icônes) */
function couleurAmener(quoi){
  couleurChoisirProxy(quoi);
  const g = atelierMontrerPanneau('couleur', true);
  if (atelier.icones && !g.flottant) atelierVolet = { k: 'couleur', id: g.id };
  atelierRendrePanneaux(atEl('atelierRoueAnneau'));
  if (!couleurMoteurPret()) atelierMessage(dessinMessageCouleur());
}
function nuancierAjouter(){
  const hex = couleurActuelle(), g = couleurDonnees.groupes[0];
  if (g.nuances.includes(hex)) { couleur.choisie = { g: 0, hex }; nuancierRendre(); atelierMessage(`La nuance ${hex} est déjà dans le groupe « ${g.nom} ».`); return; }
  g.nuances.push(hex); couleurGarder();
  couleur.choisie = { g: 0, hex };
  nuancierRendre();
  announce(`Nuance ${hex} ajoutée au groupe « ${g.nom} ».`);
}
function nuancierSupprimer(){
  const ch = couleur.choisie, g = ch && couleurDonnees.groupes[ch.g];
  if (!g || !g.nuances.includes(ch.hex)) { atelierMessage('Choisis d’abord une nuance dans le nuancier, puis « Supprimer la nuance ».'); return; }
  g.nuances = g.nuances.filter(x => x !== ch.hex); couleurGarder();
  couleur.choisie = null;
  nuancierRendre();
  announce(`Nuance ${ch.hex} supprimée du groupe « ${g.nom} ».`);
}

/* ---------- Branchement ---------- */
(function couleurBrancher(){
  const sec = atEl('v-livree'), roue = atEl('atelierRoue'); if (!sec || !roue) return;
  const anneau = atEl('atelierRoueAnneau'), carre = atEl('atelierRoueCarre');
  // Souris : l'anneau règle la teinte, le carré la saturation et la luminosité ; la couleur est posée au lâcher
  const viser = (e) => {
    const r = roue.getBoundingClientRect(), k = ROUE_COTE / r.width;
    const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    if (couleur.geste === 'anneau') {
      couleur.h = (Math.atan2(x - ROUE_R, -(y - ROUE_R)) * 180 / Math.PI + 360) % 360;
      if (couleur.s < 0.05) { couleur.s = 1; couleur.v = Math.max(couleur.v, 0.6); }   // sur un gris, la teinte doit se voir
    } else {
      couleur.s = Math.max(0, Math.min(1, (x - ROUE_C0) / ROUE_CARRE));
      couleur.v = Math.max(0, Math.min(1, 1 - (y - ROUE_C0) / ROUE_CARRE));
    }
    couleurApercu();
  };
  roue.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const r = roue.getBoundingClientRect(), k = ROUE_COTE / r.width;
    const d = Math.hypot((e.clientX - r.left) * k - ROUE_R, (e.clientY - r.top) * k - ROUE_R);
    if (d > ROUE_R) return;
    e.preventDefault();
    if (couleur.minuterie) couleurRevenir();   // l'aperçu du clavier en attente est abandonné
    couleur.geste = d > ROUE_RI - 3 ? 'anneau' : 'carre';
    (couleur.geste === 'anneau' ? anneau : carre).focus({ preventScroll: true });
    roue.setPointerCapture(e.pointerId);
    viser(e);
  });
  roue.addEventListener('pointermove', e => { if (couleur.geste) viser(e); });
  roue.addEventListener('pointerup', e => { if (!couleur.geste) return; viser(e); couleur.geste = null; couleurPoser(false); });
  // Geste interrompu (capture perdue, annulation) : rien n'est posé, retour à la couleur posée
  const interrompre = () => { if (!couleur.geste) return; couleur.geste = null; couleurRevenir(); };
  roue.addEventListener('pointercancel', interrompre);
  roue.addEventListener('lostpointercapture', interrompre);
  // Clavier : anneau (flèches : 1 degré, Maj : 15), carré (gauche / droite : saturation, haut / bas : luminosité ; Maj : 10 %)
  anneau.addEventListener('keydown', e => {
    const p = e.shiftKey ? 15 : 1;
    const n = { ArrowRight: couleur.h + p, ArrowUp: couleur.h + p, ArrowLeft: couleur.h - p, ArrowDown: couleur.h - p, PageUp: couleur.h + 15, PageDown: couleur.h - 15, Home: 0, End: 359 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    couleur.h = (Math.round(n) % 360 + 360) % 360;
    if (couleur.s < 0.05) { couleur.s = 1; couleur.v = Math.max(couleur.v, 0.6); }
    couleurApercu(); couleurPoserBientot();
  });
  carre.addEventListener('keydown', e => {
    const p = e.shiftKey ? 0.1 : 0.01, b = (x) => Math.max(0, Math.min(1, Math.round(x * 100) / 100));
    const f = { ArrowRight: () => { couleur.s = b(couleur.s + p); }, ArrowLeft: () => { couleur.s = b(couleur.s - p); }, ArrowUp: () => { couleur.v = b(couleur.v + p); }, ArrowDown: () => { couleur.v = b(couleur.v - p); },
      Home: () => { couleur.s = 0; }, End: () => { couleur.s = 1; }, PageUp: () => { couleur.v = 1; }, PageDown: () => { couleur.v = 0; } }[e.key];
    if (!f) return;
    e.preventDefault(); f();
    couleurApercu(); couleurPoserBientot();
  });
  // Curseurs T / S / L : aperçu pendant le geste ; couleur posée tout de suite au lâcher (souris), après une pause (clavier)
  const curseurs = { atelierCouleurT: (n) => { couleur.h = n; }, atelierCouleurS: (n) => { couleur.s = n / 100; }, atelierCouleurL: (n) => { couleur.v = n / 100; } };
  const pan = atEl('atelierPanCouleur');
  pan.addEventListener('pointerdown', e => { if (curseurs[e.target.id]) couleur.curseurSouris = true; });
  pan.addEventListener('keydown', e => { if (curseurs[e.target.id]) couleur.curseurSouris = false; });
  pan.addEventListener('input', e => { const f = curseurs[e.target.id]; if (f) { f(Number(e.target.value)); couleurApercu(e.target); } });
  pan.addEventListener('change', e => {
    const id = e.target.id;
    if (curseurs[id]) { if (couleur.curseurSouris) { couleur.curseurSouris = false; couleurPoser(true); } else couleurPoserBientot(); return; }
    if (id === 'atelierHex') {
      const v = String(e.target.value).trim();
      if (!/^#?[0-9a-f]{6}$/i.test(v)) { couleurApercu(); atelierMessage('Écris la couleur en hexadécimal, par exemple #1E3A5F.'); return; }
      couleurCharger('#' + v.replace('#', '')); couleurApercu(); couleurPoser(false); return;
    }
    if (['atelierR', 'atelierV', 'atelierB'].includes(id)) {
      const champs = ['atelierR', 'atelierV', 'atelierB'].map(i => String(atEl(i).value).trim());
      const v = champs.map(t => Math.round(Number(t)));
      if (champs.some(t => t === '') || v.some(n => !Number.isFinite(n) || n < 0 || n > 255)) { couleurApercu(); atelierMessage('Chaque valeur R, V, B va de 0 à 255.'); return; }
      couleurCharger(roueHex(v)); couleurApercu(); couleurPoser(false);
    }
  });
  // Proxy, échanger, pipette, couleurs récentes
  pan.addEventListener('click', e => {
    const p = e.target.closest('[data-proxy]'); if (p) { couleurChoisirProxy(p.dataset.proxy); return; }
    if (e.target.closest('#atelierEchanger')) { couleurEchanger(); return; }
    if (e.target.closest('#atelierPipette')) { couleurPipette(); return; }
    if (e.target.closest('#atelierAucune')) { couleurAucune(); return; }
    const n = e.target.closest('#atelierRecentes [data-nuance]'); if (n) { couleurItinerantMaj(n.parentElement, n); couleurPoserHex(n.dataset.nuance); }
  });
  // Nuancier : clic = choisir la nuance et la poser sur le proxy choisi
  const nu = atEl('atelierPanNuancier');
  nu.addEventListener('click', e => {
    const n = e.target.closest('[data-nuance]');
    if (n) {
      couleur.choisie = { g: Number(n.parentElement.dataset.groupe), hex: n.dataset.nuance };
      nu.querySelectorAll('[data-nuance]').forEach(b => b.setAttribute('aria-pressed', String(b === n)));
      couleurItinerantMaj(n.parentElement, n);
      nuancierMajChoisie();
      couleurPoserHex(n.dataset.nuance);
      return;
    }
    if (e.target.closest('#atelierNuanceAjouter')) nuancierAjouter();
    if (e.target.closest('#atelierNuanceSupprimer')) nuancierSupprimer();
  });
  [pan, nu].forEach(z => z.addEventListener('keydown', couleurItinerantTouche));
  // Le focus quitte la roue ou un curseur : fin du geste au clavier
  pan.addEventListener('focusout', e => { if (['atelierRoueAnneau', 'atelierRoueCarre', 'atelierCouleurT', 'atelierCouleurS', 'atelierCouleurL'].includes(e.target.id)) couleurFinGeste(); });
  // Fond / Contour : un seul arrêt de tabulation, les flèches passent de l'un à l'autre (Entrée ou Espace le choisit)
  pan.querySelector('.at-proxy').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.matches('[data-proxy]')) return;
    e.preventDefault();
    const autre = atEl(e.target.dataset.proxy === 'fond' ? 'atelierProxyContour' : 'atelierProxyFond');
    e.target.tabIndex = -1; autre.tabIndex = 0; autre.focus();
  });
  // Pastilles Fond / Contour des options de l'outil
  sec.addEventListener('click', e => { const b = e.target.closest('#atelierOptions [data-roue]'); if (b) couleurAmener(b.dataset.roue); });
  couleurCharger(couleur[couleur.quoi]);
  couleurAfficher();
  nuancierRendre();
})();
