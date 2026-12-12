/* Atelier livrée — panneau Couleur et couleurs gardées (lot B de la coquille, décision de Charles du 11 décembre 2026 : « Oui, avec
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
   - Lot C bis (demande de Charles du 12 décembre, maquette VALIDÉE : « Oui, code-la ») : deux vues au choix, « Palette » (toutes
     les teintes d'un coup, comme Illustrator et VectorCraft) ou « Roue » ; curseurs R V B ; couleurs rapides (aucune, noir,
     blanc) ; les carrés Fond / Contour aussi sous la barre d'outils (mêmes boutons data-proxy, même état).
   - Nuancier (palettes) : nuancier.js ; fenêtre Sélecteur de couleurs : selecteur.js. Palettes, couleurs récentes et vues sont
     gardées sur ce PC (store, clé atelierCouleurs). */

const COULEUR_NOMS = { fond: 'fond', contour: 'contour' };
const COULEUR_BASE = ['#FFFFFF', '#C8CCD2', '#8A9099', '#4A4F57', '#000000', '#D7263D', '#F46036', '#F2C14E', '#2E933C', '#1B998B', '#2F6DB5', '#1E3A5F', '#6A4C93'];
/* Palettes fournies avec l'appli : couleurs pour une livrée, sans marque ; pas modifiables (nuancier.js) */
const COULEUR_FOURNIES = [
  { id: 'f-base', nom: 'T&C · Couleurs de base', nuances: COULEUR_BASE, fournie: true },
  { id: 'f-autocars', nom: 'T&C · Autocars', nuances: ['#F7F8F9', '#0B3C5D', '#1D6FA5', '#6EC1E4', '#A31621', '#E4572E', '#F2B705', '#3C6E47', '#7A7F87'], fournie: true },
  { id: 'f-transport', nom: 'T&C · Transport', nuances: ['#FFFFFF', '#14213D', '#2B59C3', '#00A6A6', '#FCA311', '#D62828', '#588157', '#343A40'], fournie: true },
  { id: 'f-retro', nom: 'T&C · Rétro', nuances: ['#F3E9D2', '#C9A227', '#B5541C', '#7B2D26', '#2F4B3C', '#3E5C76', '#8D6B48', '#2B2118'], fournie: true },
];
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
  const textes = (l) => Array.isArray(l) ? l.filter(x => typeof x === 'string') : [];
  // Tes palettes ; avant le lot C bis : deux groupes, « Livrée » et « Couleurs de base » (gardé seulement si tu l'avais changé)
  let p = Array.isArray(d.palettes) ? d.palettes.filter(x => x && typeof x.id === 'string' && typeof x.nom === 'string' && nuances(x.nuances)).map(x => ({ id: x.id, nom: x.nom.slice(0, 60), nuances: nuances(x.nuances) })) : [];
  if (!p.length && Array.isArray(d.groupes)) p = d.groupes.filter(x => x && typeof x.nom === 'string' && nuances(x.nuances)).map((x, i) => ({ id: 'p' + i, nom: i ? x.nom : 'Ma livrée', nuances: nuances(x.nuances) })).filter((x, i) => !i || x.nuances.join() !== COULEUR_BASE.join());
  if (!p.length) p = [{ id: 'p0', nom: 'Ma livrée', nuances: [] }];
  return {
    recentes: (nuances(d.recentes) || []).slice(0, COULEUR_RECENTES_MAX),
    palettes: p,
    cachees: Array.isArray(d.cachees) ? textes(d.cachees) : ['f-transport', 'f-retro'],
    repliees: textes(d.repliees),
    vue: d.vue === 'roue' ? 'roue' : 'palette',
    nuancierVue: d.nuancierVue === 'liste' ? 'liste' : 'grille',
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

/* Vue « Palette » : toutes les teintes de gauche à droite, du blanc (haut) au noir (bas) en passant par la couleur vive (milieu) */
const spectreHsv = (x, y) => { const l = 1 - y, v = l + Math.min(l, 1 - l); return [x * 360, v ? 2 * (1 - l / v) : 0, v]; };
function spectreDessiner(){
  const c = document.querySelector('#atelierSpectre canvas'); if (!c || !c.clientWidth) return;
  const k = Math.min(4, Math.max(1, window.devicePixelRatio || 1)), l = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(l * k) || c.height !== Math.round(h * k)) { c.width = Math.round(l * k); c.height = Math.round(h * k); }
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
  let g = x.createLinearGradient(0, 0, l, 0); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, roueHex(roueVersRvb(i * 60 % 360, 1, 1)));
  x.fillStyle = g; x.fillRect(0, 0, l, h);
  g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, l, h);
  // Repère : à la teinte et à la clarté de la couleur (une couleur peu saturée n'a pas sa place exacte ici)
  const px = couleur.h / 360 * l, py = (1 - couleur.v * (1 - couleur.s / 2)) * h;
  [['#000', 4], ['#fff', 2]].forEach(([st, w]) => { x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.strokeStyle = st; x.lineWidth = w; x.stroke(); });
}

/* ---------- Affichage ---------- */
/* Proxy : la couleur posée, ou l'aperçu en cours pour le proxy choisi */
function couleurProxys(apercu){
  // Deux paires de carrés : panneau Couleur et bas de la barre d'outils
  document.querySelectorAll('#v-livree [data-proxy]').forEach(b => {
    const q = b.dataset.proxy;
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
  pose('atelierHex', hex);
  ['R', 'V', 'B'].forEach((x, i) => { pose('atelier' + x, rvb[i]); pose('atelierCur' + x, rvb[i]); });
  [['atelierCouleurT', h, `${h} degré${h > 1 ? 's' : ''}`], ['atelierCouleurS', s, `${s} %`], ['atelierCouleurL', v, `${v} %`]].forEach(([id, n, t]) => {
    atEl(id).setAttribute('aria-valuetext', t); atEl(id + 'Val').textContent = String(n);
  });
  const an = atEl('atelierRoueAnneau'), ca = atEl('atelierRoueCarre');
  an.setAttribute('aria-valuenow', String(h)); an.setAttribute('aria-valuetext', `${h} degré${h > 1 ? 's' : ''}`);
  ca.setAttribute('aria-valuenow', String(s)); ca.setAttribute('aria-valuetext', `saturation ${s} %, luminosité ${v} %`);
  const l = Math.round(couleur.v * (1 - couleur.s / 2) * 100), sp = atEl('atelierSpectre');
  sp.setAttribute('aria-valuenow', String(h)); sp.setAttribute('aria-valuetext', `teinte ${h} degré${h > 1 ? 's' : ''}, clarté ${l} %, ${hex}`);
  // Curseurs R V B : chaque piste montre la couleur que donnerait ce curseur
  ['R', 'V', 'B'].forEach((x, i) => atEl('atelierCur' + x).style.setProperty('--piste', `linear-gradient(to right, ${[0, 255].map(n => roueHex(rvb.map((c, j) => j === i ? n : c))).join(', ')})`));
  couleurProxys(hex);
  if (couleurDonnees.vue === 'roue') roueDessiner(); else spectreDessiner();
}
/* Vue « Palette » ou « Roue » du panneau Couleur */
const couleurCible = () => atEl(couleurDonnees.vue === 'roue' ? 'atelierRoueAnneau' : 'atelierSpectre');
function couleurVue(vue){
  if (vue) { couleurDonnees.vue = vue; couleurGarder(); }
  const roue = couleurDonnees.vue === 'roue';
  atEl('atelierSpectre').hidden = roue; atEl('atelierVueRoue').hidden = !roue;
  document.querySelectorAll('#atelierPanCouleur [data-vue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vue === couleurDonnees.vue)));
  couleurApercu();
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
  couleurRendreRecentesDans(atEl('atelierRecentes'), COULEUR_RECENTES_MAX);
  couleurRendreRecentesDans(atEl('atelierNuancierRecentes'), 8);   // une seule rangée : les palettes dessous ne bougent pas entre les deux clics d'un double-clic
}
function couleurRendreRecentesDans(c, max){
  if (!c) return;
  const l = couleurDonnees.recentes.slice(0, max);
  // La pastille qui a le focus le garde après le rendu (elle a pu changer de place)
  const garde = c.contains(document.activeElement) ? document.activeElement.dataset.nuance : null;
  c.innerHTML = l.length ? couleurPastilles(l, 'Couleur récente') : '<span class="at-legende">Aucune pour l’instant.</span>';
  atelierPastilles(c);   // couleur posée par le script, pas par un attribut style (CSP)
  const b = garde ? c.querySelector(`[data-nuance="${garde}"]`) || c.querySelector('button') : null;
  couleurItinerantMaj(c, b);
  if (b) b.focus();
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
  atelierRendrePanneaux(couleurCible());
  couleurApercu();   // la palette se dessine à la taille du panneau, connue une fois affiché
  if (!couleurMoteurPret()) atelierMessage(dessinMessageCouleur());
}

/* ---------- Branchement ---------- */
(function couleurBrancher(){
  const sec = atEl('v-livree'), roue = atEl('atelierRoue'); if (!sec || !roue) return;
  const anneau = atEl('atelierRoueAnneau'), carre = atEl('atelierRoueCarre'), spectre = atEl('atelierSpectre');
  // Vue « Palette » : glisser ou cliquer ; posée au lâcher, comme la roue
  const viserSpectre = (e) => {
    const r = spectre.getBoundingClientRect(), b = (n) => Math.max(0, Math.min(1, n));
    [couleur.h, couleur.s, couleur.v] = spectreHsv(Math.min(0.999, b((e.clientX - r.left) / r.width)), b((e.clientY - r.top) / r.height));
    couleurApercu();
  };
  spectre.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    if (couleur.minuterie) couleurRevenir();
    couleur.geste = 'spectre'; spectre.focus({ preventScroll: true }); spectre.setPointerCapture(e.pointerId); viserSpectre(e);
  });
  spectre.addEventListener('pointermove', e => { if (couleur.geste === 'spectre') viserSpectre(e); });
  spectre.addEventListener('pointerup', e => { if (couleur.geste !== 'spectre') return; viserSpectre(e); couleur.geste = null; couleurPoser(false); });
  spectre.addEventListener('keydown', e => {
    const p = e.shiftKey ? 15 : 1, l = couleur.v * (1 - couleur.s / 2), q = (e.shiftKey ? 10 : 1) / 100;
    const f = { ArrowRight: [p, 0], ArrowLeft: [-p, 0], ArrowUp: [0, q], ArrowDown: [0, -q], PageUp: [0, 0.1], PageDown: [0, -0.1], Home: [-Math.round(couleur.h), 0], End: [359 - Math.round(couleur.h), 0] }[e.key];
    if (!f) return;
    e.preventDefault();
    const h = (Math.round(couleur.h + f[0]) % 360 + 360) % 360;
    [couleur.h, couleur.s, couleur.v] = spectreHsv(h / 360, 1 - Math.max(0, Math.min(1, Math.round((l + f[1]) * 100) / 100)));
    couleurApercu(); couleurPoserBientot();
  });
  new ResizeObserver(() => { if (couleurDonnees.vue !== 'roue') spectreDessiner(); }).observe(spectre);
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
  [roue, spectre].forEach(z => { z.addEventListener('pointercancel', interrompre); z.addEventListener('lostpointercapture', interrompre); });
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
  // Curseurs T / S / L et R / V / B : aperçu pendant le geste ; couleur posée tout de suite au lâcher (souris), après une pause (clavier)
  const curseurRvb = () => couleurCharger(roueHex(['R', 'V', 'B'].map(x => Number(atEl('atelierCur' + x).value))));
  const curseurs = { atelierCurR: curseurRvb, atelierCurV: curseurRvb, atelierCurB: curseurRvb, atelierCouleurT: (n) => { couleur.h = n; }, atelierCouleurS: (n) => { couleur.s = n / 100; }, atelierCouleurL: (n) => { couleur.v = n / 100; } };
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
    const vue = e.target.closest('[data-vue]'); if (vue) { couleurVue(vue.dataset.vue); return; }
    const rapide = e.target.closest('[data-rapide]'); if (rapide) { couleurPoserHex(rapide.dataset.rapide); return; }
    if (e.target.closest('#atelierSelecteurOuvrir')) { selecteurOuvrir(couleurActuelle()); return; }
    if (e.target.closest('#atelierEchanger')) { couleurEchanger(); return; }
    if (e.target.closest('#atelierPipette')) { couleurPipette(); return; }
    if (e.target.closest('#atelierAucune')) { couleurAucune(); return; }
    const n = e.target.closest('#atelierRecentes [data-nuance]'); if (n) { couleurItinerantMaj(n.parentElement, n); couleurPoserHex(n.dataset.nuance); }
  });
  pan.addEventListener('keydown', couleurItinerantTouche);
  // Double-clic sur un carré Fond ou Contour : la fenêtre Sélecteur
  sec.addEventListener('dblclick', e => { if (e.target.closest('[data-proxy]')) selecteurOuvrir(couleurActuelle()); });
  // Bas de la barre d'outils : un clic choisit Fond ou Contour et amène le panneau Couleur ; échanger ; aucune
  atEl('atelierOutilsCouleur').addEventListener('click', e => {
    const p = e.target.closest('[data-proxy]'); if (p) { couleurAmener(p.dataset.proxy); return; }
    if (e.target.closest('[data-outil-couleur="echanger"]')) couleurEchanger();
    else if (e.target.closest('[data-outil-couleur="aucune"]')) couleurAucune();
  });
  // Le focus quitte la roue ou un curseur : fin du geste au clavier
  pan.addEventListener('focusout', e => { if (['atelierSpectre', 'atelierRoueAnneau', 'atelierRoueCarre', 'atelierCouleurT', 'atelierCouleurS', 'atelierCouleurL', 'atelierCurR', 'atelierCurV', 'atelierCurB'].includes(e.target.id)) couleurFinGeste(); });
  // Fond / Contour : un seul arrêt de tabulation, les flèches passent de l'un à l'autre (Entrée ou Espace le choisit)
  sec.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.matches('[data-proxy]')) return;
    e.preventDefault();
    const autre = [...e.target.parentElement.querySelectorAll('[data-proxy]')].find(b => b !== e.target);
    e.target.tabIndex = -1; autre.tabIndex = 0; autre.focus();
  });
  // Pastilles Fond / Contour des options de l'outil
  sec.addEventListener('click', e => { const b = e.target.closest('#atelierOptions [data-roue]'); if (b) couleurAmener(b.dataset.roue); });
  couleurCharger(couleur[couleur.quoi]);
  couleurAfficher();
  couleurVue();
})();
