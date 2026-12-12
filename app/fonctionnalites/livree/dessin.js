/* Atelier livrée — dessin vectoriel : le moteur de VectorCraft (Rust, diamond/fonctionnalites/atelier-dessin) branché sur la
   toile à plat de l'interface figée (REFERENTIEL-UI.md § 18), sans la redessiner. Demande de Charles du 10 décembre 2026.
   - Un document par pièce, à la taille exacte du template (1 unité = 1 pixel du template), ouvert quand la pièce s'affiche ;
     son brouillon est gardé par Rust sous <données>/Atelier livrée/brouillons (aucun chemin ne part d'ici : une clé jeu + pièce).
   - Toile WebGL (d'après tools/banc-toile) : Rust renvoie seulement la zone qui a changé, posée par texSubImage2D.
   - Repères du moteur (poignées, tracé en cours, cadre de sélection) dessinés sur un calque 2D au-dessus du template.
   - Outils reliés en mode Dessin : Sélection, Sélection directe, Plume, Formes (rectangle), Texte ; Main et Zoom en Dessin et
     Peinture (vue à plat) ; Pipette en Dessin (lot C : couleur affichée sur la toile). Les outils de peinture en pixels
     restent « pas encore reliés ». Panneaux Calques, Fond et contour, Propriétés, Historique : calques.js (lot C).
   - Sortie : dessinImagePiece() donne le dessin à la taille du template (sans le calque template), pour l'aperçu 3D et le mod .scs. */

const dessin = {
  cle: null, fichier: null, l: 0, h: 0, etat: null, reperes: [],
  gl: null, prog: null, tex: null, glOk: false,
  vue: { z: 1, x: 0, y: 0 },
  file: Promise.resolve(), deplacement: null, presse: false, main: null,
  dessinees: new Map(),   // fichier du template → nombre d'objets dessinés (pièces vues, ou retrouvées par dessinRetrouver)
  tailles: new Map(),     // fichier du template → [largeur, hauteur]
  minuterie3d: 0, minuterieBrouillon: 0,
};
const dessinDispo = () => !!(window.tel && window.tel.livree && window.tel.livree.dessinOuvrir);
const DESSIN_OUTILS = ['selection', 'direct', 'plume', 'formes', 'texte'];
// Pipette (lot C) : prend la couleur affichée sur la toile, en mode Dessin (ce n'est pas un outil du moteur)
const dessinOutilRelie = (id, mode) => dessinDispo() && (DESSIN_OUTILS.includes(id) || id === 'pipette' ? mode === 'dessin' : ['main', 'zoom'].includes(id) && ['dessin', 'peinture'].includes(mode));
const dessinActif = () => dessinDispo() && atelier.mode === 'dessin' && !!dessin.cle;
const dessinCle = (t) => `${livree.jeuResultat || livree.jeu}/${t.fichier}`;   // le jeu des templates préparés, même si l'autre jeu vient d'être choisi

/* ---------- Toile WebGL et calque des repères ---------- */
function dessinCanvas(){
  const f = atEl('livreeFeuille');
  let c = atEl('atelierDessinToile');
  if (!c) {
    c = document.createElement('canvas'); c.id = 'atelierDessinToile'; c.setAttribute('aria-hidden', 'true');
    f.insertBefore(c, atEl('livreeImg'));
    const r = document.createElement('canvas'); r.id = 'atelierReperes'; r.setAttribute('aria-hidden', 'true');
    f.appendChild(r);
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dessin.glOk = false; });
    c.addEventListener('webglcontextrestored', () => { dessinPreparerGl(); if (dessin.cle) dessinRedemander([0, 0, dessin.l, dessin.h]); });
  }
  return c;
}
function dessinPreparerGl(){
  const c = dessinCanvas();
  const gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
  dessin.gl = gl; dessin.glOk = false;
  if (!gl) { dessinSansToile('WebGL2 n’est pas disponible sur ce PC'); return; }
  const vs = '#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = '#version 300 es\nprecision mediump float;in vec2 uv;uniform sampler2D t;out vec4 o;void main(){o=texture(t,uv);}';
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(prog, o); });
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { dessinSansToile('le programme d’affichage de la carte graphique a échoué'); return; }
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  dessin.prog = prog; dessin.glOk = true;
  if (dessin.l) dessinTexture();
}
/* Toile impossible à afficher (dessin fait par Rust, mais rien à l'écran) : le dire, au lieu d'une toile vide muette */
function dessinSansToile(raison){
  console.warn('Toile de dessin indisponible :', raison);
  if (typeof atelierMessage === 'function') atelierMessage(`Ton dessin ne peut pas s’afficher sur la toile : ${raison}. Il reste enregistré et va dans le mod .scs.`);
}
/* Texture à la taille du template, vide (transparente) */
function dessinTexture(){
  const gl = dessin.gl; if (!dessin.glOk) return false;
  if (dessin.l > gl.getParameter(gl.MAX_TEXTURE_SIZE) || dessin.h > gl.getParameter(gl.MAX_TEXTURE_SIZE)) { dessin.glOk = false; dessinSansToile(`la carte graphique n’affiche pas un template de ${dessin.l} × ${dessin.h} px`); return false; }
  if (dessin.tex) gl.deleteTexture(dessin.tex);
  dessin.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, dessin.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, dessin.l, dessin.h);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return true;
}
/* Taille de la toile à l'écran (zoom compris), au plus celle du template */
function dessinTailleCanvas(){
  const c = atEl('atelierDessinToile'), r = atEl('atelierReperes'), f = atEl('livreeFeuille');
  if (!c || f.hidden || !dessin.l) return;
  const k = Math.min(1, (f.clientWidth * dessin.vue.z * (window.devicePixelRatio || 1)) / dessin.l);
  const l = Math.max(1, Math.round(dessin.l * k)), h = Math.max(1, Math.round(dessin.h * k));
  if (c.width !== l || c.height !== h) { c.width = l; c.height = h; }
  const lr = Math.max(1, Math.round(f.clientWidth * dessin.vue.z * (window.devicePixelRatio || 1))), hr = Math.max(1, Math.round(f.clientHeight * dessin.vue.z * (window.devicePixelRatio || 1)));
  if (r.width !== lr || r.height !== hr) { r.width = lr; r.height = hr; }   // au plus 8192 px : voir dessinZoomMax
  dessinAfficher(); dessinReperes();
}
function dessinAfficher(){
  const gl = dessin.gl; if (!dessin.glOk || !dessin.tex) return;
  // Ordre des calques : livrée importée, dessin, template (toujours au-dessus), repères
  const c = atEl('atelierDessinToile'), img = atEl('livreeImg');
  if (c.nextElementSibling !== img) img.parentNode.insertBefore(c, img);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
/* Pixels d'une zone reçus de Rust : posés dans la texture (seule la zone modifiée) */
function dessinPoser(z, octets){
  const gl = dessin.gl; if (!dessin.glOk || !dessin.tex) return;
  const [x, y, l, h] = z;
  if (octets.byteLength !== l * h * 4) return;
  gl.bindTexture(gl.TEXTURE_2D, dessin.tex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, l, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(octets));
  dessinAfficher();
}

/* ---------- Échanges avec Rust : une file, les mouvements du pointeur fusionnés ---------- */
function dessinEnvoyer(f){
  dessin.file = dessin.file.then(f).catch(() => {});
  return dessin.file;
}
function dessinRedemander(z){
  return window.tel.livree.dessinRendu(z).then(o => { if (o instanceof ArrayBuffer) dessinPoser(z, o); else console.warn('Rendu du dessin : réponse inattendue', o); }).catch(e => console.warn('Rendu du dessin impossible :', e));
}
/* Message quand le moteur n'a rien pu faire, selon la commande */
const DESSIN_REFUS = { annuler: 'Rien à annuler.', retablir: 'Rien à rétablir.', coller: 'Rien à coller : copie d’abord un objet (Ctrl + C).',
  dissocier: 'Rien à dissocier : choisis d’abord un groupe avec la Sélection (V).', vectoriser: 'Rien à vectoriser : choisis d’abord un texte avec la Sélection (V).',
  unir: 'Choisis d’abord au moins deux formes avec la Sélection (V), puis recommence.', soustraire: 'Choisis d’abord au moins deux formes avec la Sélection (V), puis recommence.',
  intersection: 'Choisis d’abord au moins deux formes avec la Sélection (V), puis recommence.', masque: 'Choisis d’abord au moins deux objets avec la Sélection (V) : celui du dessus sert de masque.',
  // Panneaux du lot C (calques.js)
  supprimer: 'Rien à supprimer : choisis d’abord un objet, sur la toile ou dans Calques.', dupliquer: 'Rien à dupliquer : choisis d’abord un objet, sur la toile ou dans Calques.',
  grouper: 'Choisis d’abord au moins deux objets, sur la toile ou dans Calques (Ctrl + clic), puis recommence.', 'nouveau-calque': 'Le nouveau calque n’a pas pu être créé.',
  choisir: 'Cet objet est masqué ou verrouillé, lui ou son calque : il ne se sélectionne pas sur la toile. Son œil ou son cadenas le libère.',
  contenu: 'Rien à sélectionner dans ce calque : il est vide, ou son contenu est masqué ou verrouillé.',
  ranger: 'Cette ligne ne peut pas aller là : un calque ou un groupe verrouillé ne reçoit rien.',
  objet: 'Ce changement n’a pas pu être fait sur cette ligne.' };
/* muet : l'appelant annonce lui-même le résultat (une seule annonce) */
async function dessinReponse(r, fin, nom, muet){
  if (!r || !r.ok) { if (r && r.error) atelierMessage(r.error); return; }
  const d = r.data;
  if (d.refus) { atelierMessage(d.message || DESSIN_REFUS[nom] || 'Rien n’a changé : choisis d’abord le ou les objets concernés avec la Sélection (V), puis recommence.'); console.info('Moteur de dessin :', d.refus); }
  // Étape nouvelle : nom différent, ou même nom et une étape de plus (deux rectangles de suite)
  else if (fin && !muet && d.etat && d.etat.annuler[0] && (!dessin.etat || d.etat.annuler[0] !== dessin.etat.annuler[0] || d.etat.annuler.length > dessin.etat.annuler.length)) announce(`Fait : ${d.etat.annuler[0]}.`);
  if (d.etat) {
    // Arbre des calques absent : il n'a pas changé depuis la réponse précédente (survol du pointeur)
    if (!('arbre' in d.etat) && dessin.etat) { d.etat.arbre = dessin.etat.arbre; d.etat.arbreCoupe = dessin.etat.arbreCoupe; }
    // Autre calque actif : la ligne choisie du panneau n'est plus la bonne (un nouveau calque la devient)
    if (dessin.etat && d.etat.calqueActif !== dessin.etat.calqueActif && calques.ligne !== d.etat.calqueActif) calques.ligne = nom === 'nouveau-calque' ? d.etat.calqueActif : null;
    dessin.etat = d.etat; dessin.dessinees.set(dessin.fichier, d.etat.objets || 0);
  }
  if (d.reperes) dessin.reperes = d.reperes;
  dessinReperes();
  dessinMajInterface();
  if (d.zone) await dessinRedemander(d.zone);
  if (d.zone || fin) { dessinPlus3d(); dessinPlusBrouillon(); }
}

/* Ouvre le document de la pièce affichée (appelé quand l'image du template est chargée) */
function dessinOuvrirPiece(){
  const t = livreeTemplateChoisi(), img = atEl('livreeImg');
  if (!dessinDispo() || !t || atEl('livreeFeuille').hidden || !img.naturalWidth) { dessinFermer(); return; }
  const cle = dessinCle(t), l = img.naturalWidth, h = img.naturalHeight;
  if (dessin.cle === cle && dessin.l === l && dessin.h === h) return;
  dessinCanvas();
  if (!dessin.gl) dessinPreparerGl();
  dessinEnvoyer(async () => {
    const r = await window.tel.livree.dessinOuvrir(cle, l, h).catch(e => ({ ok: false, error: e.message }));
    if (!r.ok) { atelierMessage(r.error); dessinFermer(); return; }
    Object.assign(dessin, { cle, fichier: t.fichier, l, h, etat: r.data.etat, reperes: [], vue: { z: 1, x: 0, y: 0 } });
    // Les identifiants du moteur repartent de 1 dans chaque pièce : rien de choisi ni de replié ne passe de l'une à l'autre
    calques.ligne = calques.focus = calques.renomme = null; calques.replies.clear();
    dessin.dessinees.set(t.fichier, r.data.etat.objets || 0); dessin.tailles.set(t.fichier, [l, h]);
    dessinTexture();
    dessinAppliquerVue();
    if (r.data.repris) atelierHisto(`Brouillon retrouvé : ${t.nom}`);
    await window.tel.livree.dessinOutil(atelierOutilMoteur()).catch(() => {});
    if (r.data.etat.objets) await dessinRedemander([0, 0, l, h]);
    dessinMajInterface();
    if (r.data.etat.objets) dessinPlus3d();
  });
}
/* Templates préparés : les pièces de ce véhicule déjà dessinées un autre jour vont aussi dans le mod et l'aperçu 3D, sans être
   rouvertes une par une. Un dessin d'une autre taille que son template (jeu mis à jour depuis) ferait refuser tout le mod : il est
   laissé de côté. Rend { retrouvees, ecartees } */
async function dessinRetrouver(templates){
  const n = { retrouvees: 0, ecartees: 0 };
  if (!dessinDispo() || !window.tel.livree.dessinBrouillons) return n;
  await dessin.file;   // les gestes déjà envoyés sont faits
  const parCle = new Map(templates.map(t => [dessinCle(t), t]));
  const r = await window.tel.livree.dessinBrouillons([...parCle.keys()]).catch(e => ({ ok: false, error: e.message }));
  if (!r.ok) { console.warn('Brouillons introuvables :', r.error); return n; }
  dessin.dessinees.clear(); dessin.tailles.clear();   // véhicule ou jeu d'avant ; la pièce ouverte est dans la réponse
  r.data.forEach(b => {
    const t = parCle.get(b.cle); if (!t) return;
    if (t.taille && (t.taille[0] !== b.largeur || t.taille[1] !== b.hauteur)) { if (t.mod) n.ecartees++; return; }
    if (t.mod) n.retrouvees++;   // seulement ce qui ira dans le mod (pas le châssis d'un camion)
    dessin.dessinees.set(t.fichier, b.objets); dessin.tailles.set(t.fichier, [b.largeur, b.hauteur]);
  });
  return n;
}
function dessinFermer(){
  dessin.cle = null; dessin.etat = null; dessin.reperes = [];
  const c = atEl('atelierDessinToile'); if (c && dessin.glOk) { dessin.gl.clearColor(0, 0, 0, 0); dessin.gl.clear(dessin.gl.COLOR_BUFFER_BIT); }
  dessinReperes(); dessinMajInterface();
}
const atelierOutilMoteur = () => DESSIN_OUTILS.includes(atelier.outil) ? atelier.outil : 'selection';
function dessinChoisirOutil(id){
  if (!dessinActif() || !DESSIN_OUTILS.includes(id)) return;
  dessinEnvoyer(async () => dessinReponse(await window.tel.livree.dessinOutil(id).catch(e => ({ ok: false, error: e.message }))));
}
/* Commande d'un menu (liste fermée côté Rust) */
function dessinCommande(nom){
  if (!dessinActif()) { atelierMessage('Le dessin se fait en mode Dessin, sur une pièce affichée : choisis le mode Dessin (touche 1) et une pièce.'); return; }
  dessinEnvoyer(async () => {
    // Annuler, rétablir : l'étape concernée est la dernière d'avant, pas celle où l'on arrive
    const sens = { annuler: 'Annulé', retablir: 'Rétabli' }[nom], etape = sens && dessin.etat && dessin.etat[nom][0];
    const r = await window.tel.livree.dessinCommande(nom).catch(e => ({ ok: false, error: e.message }));
    await dessinReponse(r, true, nom, !!sens);
    if (etape && r.ok && !r.data.refus) announce(`${sens} : ${etape}.`);
  });
}
const dessinPret = () => dessinActif();

/* ---------- Vue à plat : zoom et déplacement (Main, Zoom, menu Affichage) ---------- */
function dessinAppliquerVue(){
  const f = atEl('livreeFeuille'), v = dessin.vue;
  f.style.transform = v.z === 1 && !v.x && !v.y ? '' : `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
  // Les règles suivent le zoom et le déplacement de la feuille
  requestAnimationFrame(() => { dessinTailleCanvas(); atelierCadrer(); });
}
/* Zoom maximal : 32, et jamais un calque de repères de plus de 8192 px de côté */
const dessinZoomMax = () => { const f = atEl('livreeFeuille'), d = Math.max(f.clientWidth, f.clientHeight, 1) * (window.devicePixelRatio || 1); return Math.max(1, Math.min(32, 8192 / d)); };
function dessinZoomer(k, cx, cy){
  const f = atEl('livreeFeuille'); if (f.hidden) return;
  const v = dessin.vue, z = Math.min(dessinZoomMax(), Math.max(0.25, v.z * k)), q = z / v.z;
  // Le point sous le pointeur (ou le centre) reste en place
  const r = atEl('atelierToile').getBoundingClientRect();
  const ox = cx == null ? 0 : cx - (r.left + r.width / 2), oy = cy == null ? 0 : cy - (r.top + r.height / 2);
  v.x = ox - (ox - v.x) * q; v.y = oy - (oy - v.y) * q; v.z = z;
  dessinAppliquerVue();
  clearTimeout(dessin.minuterieZoom);
  dessin.minuterieZoom = setTimeout(() => announce(`Zoom de la toile : ${Math.round(dessin.vue.z * 100)} %.`), 500);
}
function dessinTailleReelle(){
  const f = atEl('livreeFeuille'); if (f.hidden || !f.clientWidth) return;
  const img = atEl('livreeImg');
  dessin.vue = { z: Math.min(dessinZoomMax(), (img.naturalWidth / (window.devicePixelRatio || 1)) / f.clientWidth), x: 0, y: 0 };
  dessinAppliquerVue();
  announce('Toile en taille réelle : 1 pixel du template = 1 pixel de l’écran.');
}

/* ---------- Pointeur et clavier sur la toile ---------- */
function dessinPoint(e){
  const r = atEl('livreeFeuille').getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * dessin.l, y: (e.clientY - r.top) / r.height * dessin.h, zoom: r.width / dessin.l };
}
function dessinPointeur(sorte, e){
  const p = dessinPoint(e), ev = { sorte, x: p.x, y: p.y, zoom: p.zoom, maj: e.shiftKey, alt: e.altKey, ctrl: e.ctrlKey || e.metaKey };
  if (sorte === 'glisse' || sorte === 'survol') {
    // Mouvements fusionnés : seul le dernier attend son tour
    const enAttente = !!dessin.deplacement; dessin.deplacement = ev;
    if (enAttente) return;
    dessinEnvoyer(async () => { const x = dessin.deplacement; dessin.deplacement = null; if (x) await dessinReponse(await window.tel.livree.dessinPointeur(x).catch(er => ({ ok: false, error: er.message }))); });
    return;
  }
  // Relâché avant que le dernier mouvement soit parti : il part d'abord, au point du relâchement (sinon la forme reste plus
  // petite que le geste, ou vide si le geste est rapide)
  // (geste interrompu par le système : l'évènement n'a pas de position utile, on garde celle du dernier mouvement)
  const der = sorte === 'haut' && dessin.deplacement && dessin.deplacement.sorte === 'glisse' ? (e.type === 'pointercancel' ? dessin.deplacement : { ...ev, sorte: 'glisse' }) : null;
  if (der) dessinEnvoyer(async () => dessinReponse(await window.tel.livree.dessinPointeur(der).catch(er => ({ ok: false, error: er.message }))));
  dessin.deplacement = null;
  dessinEnvoyer(async () => dessinReponse(await window.tel.livree.dessinPointeur(ev).catch(er => ({ ok: false, error: er.message })), sorte === 'haut'));
}
function dessinBrancherToile(){
  const toile = atEl('atelierToile');
  toile.addEventListener('pointerdown', (e) => {
    if (atEl('livreeFeuille').hidden || atelier.mode === '3d' || e.button !== 0) return;
    if (atelier.outil === 'main' && dessinDispo()) { dessin.main = { x: e.clientX - dessin.vue.x, y: e.clientY - dessin.vue.y }; toile.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    if (atelier.outil === 'zoom' && dessinDispo()) { dessinZoomer(e.altKey ? 1 / 1.25 : 1.25, e.clientX, e.clientY); e.preventDefault(); return; }
    if (atelier.outil === 'pipette' && dessinActif()) { e.preventDefault(); dessinPipette(e); return; }
    if (!dessinActif() || !DESSIN_OUTILS.includes(atelier.outil)) return;
    toile.tabIndex = -1; toile.focus({ preventScroll: true });
    dessin.saisie = atelier.outil === 'texte';   // la frappe va au texte dès ce clic, sans attendre la réponse du moteur
    toile.setPointerCapture(e.pointerId); dessin.presse = true; e.preventDefault();
    dessinPointeur('bas', e);
  });
  toile.addEventListener('pointermove', (e) => {
    if (dessin.main) { dessin.vue.x = e.clientX - dessin.main.x; dessin.vue.y = e.clientY - dessin.main.y; dessinAppliquerVue(); return; }
    if (!dessinActif() || !DESSIN_OUTILS.includes(atelier.outil)) return;
    dessinPointeur(dessin.presse ? 'glisse' : 'survol', e);
  });
  const fin = (e) => {
    if (dessin.main) { dessin.main = null; return; }
    if (!dessin.presse) return;
    dessin.presse = false;
    dessinPointeur('haut', e);
  };
  toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', fin);
  // Molette + Ctrl : zoom de la toile ; molette seule : déplacement
  toile.addEventListener('wheel', (e) => {
    if (atEl('livreeFeuille').hidden || atelier.mode === '3d' || !dessinDispo()) return;
    e.preventDefault();
    if (e.ctrlKey) dessinZoomer(e.deltaY > 0 ? 1 / 1.1 : 1.1, e.clientX, e.clientY);
    else { dessin.vue.x -= e.shiftKey ? e.deltaY : e.deltaX; dessin.vue.y -= e.shiftKey ? 0 : e.deltaY; dessinAppliquerVue(); }
  }, { passive: false });
  // Clavier sur la toile : texte de l'outil Texte, Échap, Entrée, Suppr, flèches (avant les raccourcis de l'atelier)
  document.addEventListener('keydown', (e) => {
    const altgr = e.ctrlKey && e.altKey && e.key.length === 1;   // AltGr (Windows) : @ # € { } [ ] ~ |
    if (state.view !== 'livree' || !dessinActif() || document.activeElement !== toile || ((e.ctrlKey || e.metaKey || e.altKey) && !altgr)) return;
    const texte = (dessin.etat && dessin.etat.texte) || dessin.saisie;
    const zoom = atEl('livreeFeuille').getBoundingClientRect().width / dessin.l;
    if (e.key === 'Escape') dessin.saisie = false;
    // Tab n'est jamais envoyé au moteur : il sort de la toile sans changer l'objet choisi (correctif du contradicteur, 11 décembre)
    if (['Escape', 'Enter', 'Delete', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && (e.key !== 'Escape' || texte || atelier.outil === 'plume')) {
      e.preventDefault(); e.stopImmediatePropagation();
      dessinEnvoyer(async () => dessinReponse(await window.tel.livree.dessinTouche({ touche: e.key, maj: e.shiftKey, alt: false, ctrl: false, zoom }).catch(er => ({ ok: false, error: er.message })), true));
    } else if (texte && e.key.length === 1) {
      e.preventDefault(); e.stopImmediatePropagation();
      dessinEnvoyer(async () => dessinReponse(await window.tel.livree.dessinTexte(e.key, zoom).catch(er => ({ ok: false, error: er.message })), true));
    }
  }, true);
}

/* Pipette (lot C) : la couleur affichée au point cliqué, sans le template (un guide, jamais exporté) : le dessin du moteur
   posé sur la livrée importée (sa copie réduite de la toile), sinon sur le blanc de base du camion ; elle va sur le proxy
   choisi du panneau Couleur (couleurPrendre, roue.js), comme une nuance */
async function dessinPipette(e){
  const p = dessinPoint(e), x = Math.floor(p.x), y = Math.floor(p.y);
  if (x < 0 || y < 0 || x >= dessin.l || y >= dessin.h) return;
  await dessin.file;   // les gestes déjà envoyés sont faits
  const o = await window.tel.livree.dessinRendu([x, y, 1, 1]).catch(() => null);
  const d = o instanceof ArrayBuffer && o.byteLength === 4 ? new Uint8Array(o) : new Uint8Array(4);
  let base = roueLire(DESSIN_BLANC_DE_BASE);
  const c = atEl('atelierLivreeToile');
  if (c && c.width) {
    const px = c.getContext('2d').getImageData(Math.min(c.width - 1, Math.floor(x * c.width / dessin.l)), Math.min(c.height - 1, Math.floor(y * c.height / dessin.h)), 1, 1).data, a = px[3] / 255;
    base = base.map((b, i) => Math.round(px[i] * a + b * (1 - a)));
  }
  const a = d[3] / 255, hex = roueHex(base.map((b, i) => Math.round(d[i] * a + b * (1 - a))));
  if (typeof couleurPrendre === 'function') couleurPrendre(hex);
}

/* ---------- Repères du moteur (au-dessus du template) ---------- */
function dessinReperes(){
  const c = atEl('atelierReperes'); if (!c) return;
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  if (!dessinActif() || !dessin.l) return;
  // Couleurs : tokens de l'atelier (contraste élevé de Windows : couleurs du système, celles du moteur ignorées)
  const st = getComputedStyle(atEl('atelierToile')), contraste = matchMedia('(forced-colors: active)').matches;
  const base = st.getPropertyValue('--at-repere').trim(), halo = st.getPropertyValue('--at-repere-halo').trim();
  const coul = (c2) => contraste || !c2 ? base : c2;
  const k = c.width / dessin.l, ky = c.height / dessin.h, px = (window.devicePixelRatio || 1);
  x.setTransform(k, 0, 0, ky, 0, 0);
  const e1 = px / k;   // un pixel d'écran, en unités du template
  // Chaque trait : un liseré clair dessous, puis la couleur (lisible sur le template comme sur une livrée foncée)
  const tracer = (dessiner, couleur, largeur, pointille) => {
    x.setLineDash([]); x.strokeStyle = halo; x.lineWidth = largeur + 2 * e1; dessiner(); x.stroke();
    x.setLineDash(pointille ? [4 * e1, 3 * e1] : []); x.strokeStyle = couleur; x.lineWidth = largeur; dessiner(); x.stroke();
  };
  const cadre = dessin.etat && dessin.etat.cadre;
  if (cadre && atelier.outil === 'selection') tracer(() => { x.beginPath(); x.rect(cadre[0], cadre[1], cadre[2], cadre[3]); }, base, e1, false);
  // Points d'ancrage des tracés sélectionnés (Sélection directe, Plume) : carré par point, poignées des courbes
  const points = (dessin.etat && dessin.etat.points) || [];
  if (points.length && (atelier.outil === 'direct' || atelier.outil === 'plume')) {
    const s = 3 * e1;
    points.forEach(([px0, py0, ix, iy, ox, oy]) => {
      [[ix, iy], [ox, oy]].forEach(([hx, hy]) => {
        if (atelier.outil !== 'direct' || Math.hypot(hx - px0, hy - py0) < e1) return;
        tracer(() => { x.beginPath(); x.moveTo(px0, py0); x.lineTo(hx, hy); }, base, e1, false);
        x.beginPath(); x.arc(hx, hy, 2.5 * e1, 0, Math.PI * 2); x.fillStyle = base; x.fill();
      });
      x.beginPath(); x.rect(px0 - s, py0 - s, 2 * s, 2 * s); x.fillStyle = halo; x.fill();
      tracer(() => { x.beginPath(); x.rect(px0 - s, py0 - s, 2 * s, 2 * s); }, base, e1, false);
    });
  }
  dessin.reperes.forEach(r => {
    const cr = coul(r.c);
    if (r.t === 'rect') tracer(() => { x.beginPath(); x.rect(r.x, r.y, r.l, r.h); }, cr, e1, r.p);
    else if (r.t === 'trace') { const p = new Path2D(r.d); x.setLineDash([]); x.strokeStyle = halo; x.lineWidth = Math.max(e1, (r.e || 1) * e1) + 2 * e1; x.stroke(p); x.setLineDash(r.p ? [4 * e1, 3 * e1] : []); x.strokeStyle = cr; x.lineWidth = Math.max(e1, (r.e || 1) * e1); x.stroke(p); }
    else if (r.t === 'ligne') tracer(() => { x.beginPath(); x.moveTo(r.a[0], r.a[1]); x.lineTo(r.b[0], r.b[1]); }, cr, e1, r.p);
    else if (r.t === 'point' || r.t === 'rond' || r.t === 'poignee') {
      const s = (r.t === 'poignee' ? 3 : (r.taille || 6) / 2) * e1;
      const forme = () => { x.beginPath(); if (r.t === 'point') x.rect(r.x - s, r.y - s, 2 * s, 2 * s); else x.arc(r.x, r.y, s, 0, Math.PI * 2); };
      forme(); x.fillStyle = r.plein ? cr : halo; x.fill();
      tracer(forme, cr, e1, false);
    } else if (r.t === 'texte') {
      x.font = `${12 * e1}px ${getComputedStyle(document.body).fontFamily}`; x.lineJoin = 'round';
      x.setLineDash([]); x.strokeStyle = halo; x.lineWidth = 3 * e1; x.strokeText(r.texte, r.x + 6 * e1, r.y - 6 * e1);
      x.fillStyle = contraste ? base : st.getPropertyValue('--at-repere-texte').trim(); x.fillText(r.texte, r.x + 6 * e1, r.y - 6 * e1);
    } else if (r.t === 'quad' && !contraste) { x.fillStyle = r.c; x.beginPath(); r.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); }
  });
}

/* ---------- État réel dans les options et les panneaux ---------- */
function dessinMajInterface(){
  const e = dessinActif() ? dessin.etat : null;
  const toile = atEl('atelierToile');
  if (e) { toile.setAttribute('role', 'application'); toile.setAttribute('aria-roledescription', 'toile de dessin'); toile.setAttribute('aria-label', `Toile de dessin : ${e.objets} objet${e.objets > 1 ? 's' : ''}, ${e.selection} sélectionné${e.selection > 1 ? 's' : ''}`); }
  else ['role', 'aria-roledescription', 'aria-label'].forEach(a => toile.removeAttribute(a));
  // Options de l'outil (famille « objet ») : position et taille de la sélection, couleurs des prochains objets
  const champ = (aria, v) => { const i = document.querySelector(`#atelierOptions input[aria-label="${aria}"]`); if (i && document.activeElement !== i) { i.value = v; i.defaultValue = v; } };
  const c = e && e.cadre, px = (n) => `${Math.round(n)} px`;
  champ('Position X', c ? px(c[0]) : ''); champ('Position Y', c ? px(c[1]) : ''); champ('Largeur', c ? px(c[2]) : ''); champ('Hauteur', c ? px(c[3]) : '');
  // Rotation et opacité de la sélection (lot C)
  const a = e && e.selection ? e.aspect : null;
  champ('Rotation', a ? `${Math.round((a.rotation || 0) * 10) / 10}°` : ''); champ('Opacité de l’objet', a && a.opacite != null ? `${a.opacite} %` : '');
  // Pastilles et proxy : les couleurs de la sélection, sinon celles des prochains objets ; « selon les objets » si elles diffèrent
  const past = (nom, v) => { const b = document.querySelector(`#atelierOptions .at-pastille[aria-labelledby="atOpt${nom}"]`); if (!b) return; calquesPastille(b, v); const s = atEl(`atOpt${nom}Val`); if (s) s.textContent = calquesPeinture(v); };
  if (e) { const f = a ? a.fond : e.fond || 'aucune', t = a ? a.contour : e.contour || 'aucune'; past('Fond', f); past('Contour', t); if (typeof couleurMoteur === 'function') couleurMoteur(f, t); }
  if (typeof couleurMajEtat === 'function') couleurMajEtat();   // mention « pas posée : … » du panneau Couleur (pièce ouverte ou fermée)
  if (typeof atelierMaj === 'function' && !dessinMajInterface.dedans) { dessinMajInterface.dedans = true; try { atelierMaj(); } finally { dessinMajInterface.dedans = false; } }
  // Historique : les étapes réelles du moteur, puis celles de l'atelier
  if (typeof atelierRendreHisto === 'function') atelierRendreHisto();
}
/* Pourquoi la couleur ne peut pas être posée maintenant (seule source de ces messages, pour dessin.js et roue.js) :
   { long : message affiché, court : mention sous le titre de la roue, qui parle des prochaines couleurs } ; null si elle peut l'être */
function dessinRaisonCouleur(){
  if (dessinActif()) return null;
  if (!dessinDispo()) return { long: 'La couleur ne peut pas être posée : le moteur de dessin n’est pas disponible.', court: 'moteur de dessin absent' };
  if (atelier.mode !== 'dessin') return { long: 'La couleur se pose en mode Dessin : passe en mode Dessin (touche 1).', court: 'se pose en mode Dessin' };
  if (!livreeTemplateChoisi() || atEl('livreeFeuille').hidden) return { long: 'La couleur se pose sur une pièce : choisis-en une dans le panneau Pièces.', court: 'se pose sur une pièce' };
  return { long: 'La pièce affichée n’est pas encore ouverte en dessin : attends un instant ; si rien ne change, choisis-la de nouveau dans le panneau Pièces.', court: 'pièce pas encore ouverte' };
}
const dessinMessageCouleur = () => { const r = dessinRaisonCouleur(); return r ? r.long : ''; };
/* Couleur du fond ou du contour (panneaux Couleur et Nuancier, roue.js) : prochains objets et sélection, en mode Dessin.
   muet : vrai = rien n'est annoncé ; texte = annoncé à la place de la phrase habituelle.
   Rend une promesse : vrai si le moteur a posé la couleur (« Échanger » n'envoie la seconde que si la première est posée). */
function dessinPoserCouleur(quoi, hex, muet){
  const reste = () => typeof couleurValeur === 'function' ? ` Le ${quoi} reste ${calquesPeinture(couleurValeur(quoi))}.` : '';
  if (!dessinActif()) { atelierMessage(dessinMessageCouleur() + reste()); return Promise.resolve(false); }
  let pose = false;
  return dessinEnvoyer(async () => {
    const r = await window.tel.livree.dessinCouleur(quoi, hex).catch(er => ({ ok: false, error: er.message }));
    if (!r.ok) { atelierMessage(r.error + reste()); if (typeof couleurRevenir === 'function') couleurRevenir(); return; }   // le panneau revient à la couleur posée
    pose = true;
    await dessinReponse(r, true, undefined, true);   // annoncé ci-dessous, une seule fois
    if (typeof muet === 'string') announce(muet);
    else if (!muet && hex === 'aucune') announce(`${quoi === 'fond' ? 'Aucun fond' : 'Aucun contour'}${r.data.etat.selection ? ' (aussi pour la sélection)' : ' pour les prochains objets'}.`);
    else if (!muet) announce(`${quoi === 'fond' ? 'Couleur de fond' : 'Couleur du contour'} : ${hex}${r.data.etat.selection ? ' (posée aussi sur la sélection)' : ' (pour les prochains objets)'}.`);
  }).then(() => pose);
}
/* Lignes des Propriétés propres au dessin (appelé par atelierMaj) ; position, taille et rotation : « Transformation »
   (calques.js) ; le panneau Calques : calques.js */
function dessinProprietes(){
  const e = dessinActif() ? dessin.etat : null;
  if (!e) return [];
  return [['Objets dessinés', String(e.objets)], ['Sélection', e.selection ? `${e.selection} objet${e.selection > 1 ? 's' : ''}` : 'aucune']];
}

/* ---------- Sortie : le dessin en pixels à la taille du template (aperçu 3D, mod .scs) ---------- */
/* Image (ImageBitmap) d'une pièce : sa livrée importée, puis le dessin par-dessus ; null si ni l'une ni l'autre.
   Le document de la pièce est ouvert le temps du rendu si ce n'est pas la pièce affichée. */
/* Couleur de base du camion sous le dessin quand aucune livrée n'est importée : donnée de la texture, pas de l'interface */
const DESSIN_BLANC_DE_BASE = '#ffffff';
/* entier (mod .scs) : rend null si le dessin de la pièce n'a pas pu être lu, au lieu de la livrée importée seule */
async function dessinImagePiece(t, largeur, hauteur, entier){
  const imp = livree.livrees.get(t.fichier);
  let pixels = null;
  const dessinee = dessinDispo() && (dessin.dessinees.get(t.fichier) || 0) > 0;
  if (dessinee) {
    await dessin.file;   // les gestes déjà envoyés sont faits
    const o = await window.tel.livree.dessinImage(dessinCle(t), largeur, hauteur).catch(() => null);
    if (o instanceof ArrayBuffer && o.byteLength === largeur * hauteur * 4) pixels = new ImageData(new Uint8ClampedArray(o), largeur, hauteur);
  }
  if (!pixels) return imp && !(entier && dessinee) ? imp.image : null;
  const c = new OffscreenCanvas(largeur, hauteur), x = c.getContext('2d');
  if (imp) x.drawImage(imp.image, 0, 0, largeur, hauteur);
  else { x.fillStyle = DESSIN_BLANC_DE_BASE; x.fillRect(0, 0, largeur, hauteur); }
  x.drawImage(await createImageBitmap(pixels), 0, 0);
  return createImageBitmap(c, { premultiplyAlpha: 'none' });
}
const dessinPieceDessinee = (fichier) => (dessin.dessinees.get(fichier) || 0) > 0;
/* Aperçu 3D : livrée importée + dessin, après chaque changement (un peu après, pour ne pas ralentir le geste) */
function dessinPlus3d(){
  clearTimeout(dessin.minuterie3d);
  dessin.minuterie3d = setTimeout(async () => {
    const t = livreeTemplateChoisi(), v = livree.vue;
    if (!t || !v || !dessin.cle || dessin.fichier !== t.fichier) return;
    if (!dessinPieceDessinee(t.fichier)) { const imp = livree.livrees.get(t.fichier); v.texture(imp ? imp.image : livree.gabarit); return; }
    const img = await dessinImagePiece(t, dessin.l, dessin.h);
    if (img && livree.vue === v && dessin.fichier === t.fichier) v.texture(img);
    if (typeof livreeModBloc === 'function') livreeModBloc();
  }, 250);
}
/* Brouillon enregistré par Rust peu après chaque changement */
function dessinPlusBrouillon(){
  clearTimeout(dessin.minuterieBrouillon);
  dessin.minuterieBrouillon = setTimeout(() => dessinEnvoyer(async () => {
    const r = await window.tel.livree.dessinEnregistrer().catch(e => ({ ok: false, error: e.message }));
    if (!r.ok) atelierMessage('Ton dessin n’a pas pu être enregistré : ' + r.error);
  }), 1500);
}
function dessinEnregistrerMaintenant(){
  if (!dessinDispo() || !dessin.cle) return Promise.resolve();
  clearTimeout(dessin.minuterieBrouillon);
  return dessinEnvoyer(() => window.tel.livree.dessinEnregistrer().catch(() => {}));
}

/* ---------- Import SVG (Fichier → Importer un logo ou un dessin) : le texte du fichier choisi, jamais son chemin ---------- */
const DESSIN_SVG_MAX = 16 * 1024 * 1024;
function dessinImporterSvg(){
  if (!dessinActif()) { atelierMessage('L’import SVG se fait en mode Dessin, sur une pièce affichée : choisis le mode Dessin (touche 1) et une pièce.'); return; }
  let i = atEl('atelierImportSvg');
  if (!i) {
    i = document.createElement('input'); i.type = 'file'; i.id = 'atelierImportSvg'; i.accept = '.svg,image/svg+xml'; i.hidden = true;
    atEl('v-livree').appendChild(i);
    i.addEventListener('change', async () => {
      const f = i.files && i.files[0]; i.value = '';
      if (!f) return;
      if (f.size > DESSIN_SVG_MAX) { atelierMessage('Fichier SVG trop gros (16 Mo au plus).'); return; }
      const texte = await f.text().catch(() => null);
      if (texte == null) { atelierMessage('Ce fichier n’a pas pu être lu.'); return; }
      if (!dessinActif()) return;
      dessinEnvoyer(async () => {
        const r = await window.tel.livree.dessinImporterSvg(texte).catch(e => ({ ok: false, error: e.message }));
        await dessinReponse(r, false);
        if (!r || !r.ok) return;
        dessinPlus3d(); dessinPlusBrouillon();
        const n = r.data.etat.selection;
        announce(`« ${f.name} » importé au centre de la pièce : ${n} objet${n > 1 ? 's' : ''} sélectionné${n > 1 ? 's' : ''}, modifiable${n > 1 ? 's' : ''} avec les outils. Ctrl + Z pour l’annuler.`);
      });
    });
  }
  i.click();
}

/* ---------- Branchement ---------- */
(function dessinBrancher(){
  if (!atEl('v-livree')) return;
  dessinBrancherToile();
  // Panneau Couleur (hexadécimal, R V B, roue) : roue.js, par dessinPoserCouleur
  const CHAMPS = { 'Position X': 'x', 'Position Y': 'y', 'Largeur': 'largeur', 'Hauteur': 'hauteur', 'Rotation': 'rotation', 'Opacité de l’objet': 'opacite' };
  atEl('v-livree').addEventListener('change', (e) => {
    const i = e.target.closest('#atelierOptions input[aria-label]'), champ = i && CHAMPS[i.getAttribute('aria-label')];
    if (!champ || !dessinActif()) return;
    e.stopImmediatePropagation();
    const v = parseFloat(String(i.value).replace(',', '.'));
    if (!Number.isFinite(v)) { i.value = i.defaultValue; atelierMessage(champ === 'rotation' ? 'Écris un angle en degrés, par exemple 15.' : champ === 'opacite' ? 'Écris une opacité de 0 à 100 %.' : 'Écris un nombre de pixels, par exemple 120.'); return; }
    dessinEnvoyer(async () => {
      // Opacité : celle des objets choisis (dessinObjet) ; le reste : leur cadre (dessinCadre)
      const r = await (champ === 'opacite' ? window.tel.livree.dessinObjet({ champ, valeur: v }) : window.tel.livree.dessinCadre(champ, v)).catch(er => ({ ok: false, error: er.message }));
      if (!r.ok) { i.value = i.defaultValue; atelierMessage(r.error); return; }
      await dessinReponse(r, true);
    });
  }, true);
  atEl('livreeImg').addEventListener('load', dessinOuvrirPiece);
  new ResizeObserver(() => dessinTailleCanvas()).observe(atEl('atelierToile'));
  // Fermeture de l'appli : Rust enregistre le brouillon lui-même (RunEvent::Exit)
})();
