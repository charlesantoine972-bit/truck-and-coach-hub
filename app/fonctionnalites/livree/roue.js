/* Atelier livrée — roue chromatique (demande de Charles du 11 décembre 2026 : « Il faudrait que tu me rajoutes une roue
   chromatique parce que les couleurs, je peux pas les modifier. »).
   - S'ouvre depuis les pastilles existantes : grande pastille du panneau Couleur (fond), pastilles Fond et Contour des
     options de l'outil. Aucun élément ajouté à l'écran figé tant qu'elle est fermée.
   - Roue (teinte autour, saturation du centre au bord) à la souris ; au clavier, trois curseurs Teinte, Saturation,
     Luminosité ; valeurs hexadécimale et R, V, B. Échap referme et rend le focus à la pastille.
   - La couleur est posée par le moteur de dessin (dessinPoserCouleur, dessin.js) au lâcher : un seul pas d'historique
     par geste, pas un par mouvement. */

const roue = { quoi: 'fond', h: 0, s: 0, v: 0, ouvreur: null, disque: null, vDisque: -1, glisse: false };
const ROUE_COTE = 176;
const ROUE_NOMS = { fond: 'Couleur de fond', contour: 'Couleur du contour' };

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
const roueCouleur = () => roueVersRvb(roue.h, roue.s, roue.v);

/* ---------- Construction (une fois, dans l'espace de l'atelier) ---------- */
function roueConstruire(){
  const d = document.createElement('div');
  d.className = 'at-roue'; d.id = 'atelierRoue'; d.hidden = true;
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-labelledby', 'atelierRoueTitre');
  const curseur = (id, nom, max) => `<label class="at-champ at-champ-col" for="${id}"><span>${nom}</span><input type="range" id="${id}" min="0" max="${max}" step="1"></label>`;
  const nombre = (id, nom) => `<label class="at-champ at-champ-col" for="${id}"><span>${nom}</span><input type="number" id="${id}" min="0" max="255"></label>`;
  d.innerHTML = `<div class="at-roue-tete"><h2 id="atelierRoueTitre">${ROUE_NOMS.fond}</h2>`
    + '<button type="button" class="at-b at-b-icone" data-roue-fermer aria-label="Fermer la roue chromatique" title="Fermer (Échap)"><svg aria-hidden="true" focusable="false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
    + '<div class="at-groupe" role="group" aria-label="Couleur à modifier"><button type="button" class="at-b" data-roue-quoi="fond" aria-pressed="true">Fond</button><button type="button" class="at-b" data-roue-quoi="contour" aria-pressed="false">Contour</button></div>'
    + `<canvas class="at-roue-disque" width="${ROUE_COTE}" height="${ROUE_COTE}" aria-hidden="true"></canvas>`
    + curseur('atelierRoueTeinte', 'Teinte', 359) + curseur('atelierRoueSat', 'Saturation', 100) + curseur('atelierRoueLum', 'Luminosité', 100)
    + '<div class="at-ligne"><span class="at-pastille at-pastille-grande" aria-hidden="true"></span>'
    + '<label class="at-champ at-champ-col" for="atelierRoueHex"><span>Hexadécimal</span><input type="text" id="atelierRoueHex" spellcheck="false" autocomplete="off"></label></div>'
    + '<div class="at-ligne at-rvb" role="group" aria-label="Couleur en RVB">' + nombre('atelierRoueR', 'R') + nombre('atelierRoueV', 'V') + nombre('atelierRoueB', 'B') + '</div>';
  atEl('v-livree').appendChild(d);
  roue.el = d;
  roueBrancher(d);
}

/* ---------- Affichage ---------- */
function roueDessiner(){
  const c = roue.el.querySelector('canvas'), x = c.getContext('2d'), r = ROUE_COTE / 2;
  // Le disque ne change qu'avec la luminosité : recalculé seulement alors
  if (roue.vDisque !== roue.v) {
    const img = x.createImageData(ROUE_COTE, ROUE_COTE);
    for (let j = 0; j < ROUE_COTE; j++) for (let i = 0; i < ROUE_COTE; i++) {
      const dx = i + 0.5 - r, dy = j + 0.5 - r, d = Math.hypot(dx, dy) / r;
      if (d > 1) continue;
      const [cr, cg, cb] = roueVersRvb((Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360, d, roue.v), o = (j * ROUE_COTE + i) * 4;
      img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb; img.data[o + 3] = d > 1 - 1 / r ? 128 : 255;
    }
    roue.disque = img; roue.vDisque = roue.v;
  }
  x.putImageData(roue.disque, 0, 0);
  // Repère : cercle clair puis foncé, lisible sur toutes les couleurs
  const a = roue.h * Math.PI / 180, px = r + Math.cos(a) * roue.s * (r - 1), py = r - Math.sin(a) * roue.s * (r - 1);
  [['#000', 4], ['#fff', 2]].forEach(([s, w]) => { x.beginPath(); x.arc(px, py, 6, 0, Math.PI * 2); x.strokeStyle = s; x.lineWidth = w; x.stroke(); });
}
function roueMaj(sauf){
  const rvb = roueCouleur(), hex = roueHex(rvb);
  const pose = (id, v, texte) => { const i = atEl(id); if (i !== sauf) i.value = v; if (texte) i.setAttribute('aria-valuetext', texte); };
  pose('atelierRoueTeinte', Math.round(roue.h), `${Math.round(roue.h)} degrés`);
  pose('atelierRoueSat', Math.round(roue.s * 100), `${Math.round(roue.s * 100)} %`);
  pose('atelierRoueLum', Math.round(roue.v * 100), `${Math.round(roue.v * 100)} %`);
  pose('atelierRoueHex', hex); pose('atelierRoueR', rvb[0]); pose('atelierRoueV', rvb[1]); pose('atelierRoueB', rvb[2]);
  roue.el.querySelector('.at-pastille').style.background = hex;
  roueDessiner();
}
function roueCharger(hex){
  [roue.h, roue.s, roue.v] = roueDepuisRvb(...roueLire(hex));
  roueMaj();
}
/* Couleur actuelle du fond ou du contour : celle du moteur, sinon celle des pastilles */
function roueCouleurActuelle(quoi){
  const e = typeof dessinActif === 'function' && dessinActif() && dessin.etat;
  const v = e && e[quoi];
  if (v && /^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
  const p = quoi === 'fond' ? document.querySelector('#atelierPanCouleur .at-pastille-grande') : document.querySelector('#atelierOptions [data-roue="contour"]');
  return (p && /^#[0-9a-f]{6}$/i.test(p.dataset.couleur || '') ? p.dataset.couleur : '#000000').toUpperCase();
}
function roueCible(quoi){
  roue.quoi = quoi;
  atEl('atelierRoueTitre').textContent = ROUE_NOMS[quoi];
  roue.el.querySelectorAll('[data-roue-quoi]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.roueQuoi === quoi)));
  roueCharger(roueCouleurActuelle(quoi));
}

/* ---------- Ouverture et fermeture ---------- */
const roueOuverte = () => !!(roue.el && !roue.el.hidden);
/* Seule la pastille qui a ouvert la roue est « développée » (la barre des options peut l'avoir redessinée) */
function roueOuvreurs(etat){
  const o = roueOuvreurActuel();
  document.querySelectorAll('#v-livree [data-roue]').forEach(b => b.setAttribute('aria-expanded', String(!!etat && b === o)));
}
const roueOuvreurActuel = () => roue.ouvreur && roue.ouvreur.isConnected ? roue.ouvreur : document.querySelector(`#v-livree [data-roue="${roue.quoi}"]`);
function roueOuvrir(ouvreur){
  if (!roue.el) roueConstruire();
  roue.ouvreur = ouvreur;
  roue.el.hidden = false;
  roueCible(ouvreur.dataset.roue);
  roueOuvreurs(true);
  // Depuis le panneau Couleur : à gauche des panneaux ; ailleurs : sous la pastille (au-dessus s'il n'y a pas la place).
  // Toujours dans la fenêtre (la roue défile si la fenêtre est trop basse, par exemple zoomée).
  const b = ouvreur.getBoundingClientRect(), r = roue.el.getBoundingClientRect(), marge = 8, pan = ouvreur.closest('#atelierPanneaux, .at-grp-flottant');
  const h = Math.min(r.height, innerHeight - 2 * marge);
  let haut, gauche;
  if (pan) { haut = b.top; gauche = pan.getBoundingClientRect().left - r.width - marge; }
  else { haut = b.bottom + 6 + h <= innerHeight - marge ? b.bottom + 6 : b.top - 6 - h; gauche = b.left; }
  roue.el.style.top = `${Math.round(Math.max(marge, Math.min(haut, innerHeight - h - marge)))}px`;
  roue.el.style.left = `${Math.round(Math.max(marge, Math.min(gauche, innerWidth - r.width - marge)))}px`;
  if (typeof dessinActif === 'function' && !dessinActif()) atelierMessage('La couleur se pose en mode Dessin, sur une pièce affichée : choisis le mode Dessin (touche 1) et une pièce.');
  atEl('atelierRoueTeinte').focus();
}
function roueFermer(rendreFocus){
  if (!roueOuverte()) return;
  if (roue.minuterie) { clearTimeout(roue.minuterie); roue.minuterie = 0; roueAppliquer(true); }
  const o = roueOuvreurActuel();
  roue.el.hidden = true;
  roueOuvreurs(false);
  if (rendreFocus && o) o.focus();
  return o;
}

/* ---------- Pose de la couleur ---------- */
/* muet : pas d'annonce (curseurs, dont aria-valuetext dit déjà la valeur). Hors mode Dessin : la roue revient à la
   couleur réellement posée. */
function roueAppliquer(muet){
  roue.glisse = false;
  if (typeof dessinActif === 'function' && !dessinActif()) { if (typeof dessinPoserCouleur === 'function') dessinPoserCouleur(roue.quoi, roueHex(roueCouleur())); roueCharger(roueCouleurActuelle(roue.quoi)); return; }
  if (typeof dessinPoserCouleur === 'function') dessinPoserCouleur(roue.quoi, roueHex(roueCouleur()), muet);
}
/* Curseurs au clavier : une flèche = un pas d'aperçu ; la couleur est posée après une courte pause (un pas d'historique) */
function roueAppliquerBientot(){
  clearTimeout(roue.minuterie);
  roue.minuterie = setTimeout(() => { roue.minuterie = 0; roueAppliquer(true); }, 400);
}

function roueBrancher(d){
  const disque = d.querySelector('canvas');
  const viser = (e) => {
    const r = disque.getBoundingClientRect(), k = ROUE_COTE / r.width;
    const dx = (e.clientX - r.left) * k - ROUE_COTE / 2, dy = (e.clientY - r.top) * k - ROUE_COTE / 2;
    roue.h = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
    roue.s = Math.min(1, Math.hypot(dx, dy) / (ROUE_COTE / 2 - 1));
    if (!roue.v) roue.v = 1;   // un clic sur la roue quand la couleur est noire : la teinte doit se voir
    roueMaj();
  };
  disque.addEventListener('pointerdown', e => { if (e.button !== 0) return; disque.setPointerCapture(e.pointerId); roue.glisse = true; viser(e); e.preventDefault(); });
  disque.addEventListener('pointermove', e => { if (roue.glisse) viser(e); });
  disque.addEventListener('pointerup', e => { if (roue.glisse) { viser(e); roueAppliquer(); } });
  disque.addEventListener('pointercancel', () => { roue.glisse = false; roueCharger(roueCouleurActuelle(roue.quoi)); });
  // Curseurs : aperçu pendant le geste ; couleur posée après une pause (clavier) ou au lâcher (souris)
  const curseurs = { atelierRoueTeinte: (v) => { roue.h = v; }, atelierRoueSat: (v) => { roue.s = v / 100; }, atelierRoueLum: (v) => { roue.v = v / 100; } };
  d.addEventListener('input', e => { const f = curseurs[e.target.id]; if (f) { f(Number(e.target.value)); roueMaj(e.target); } });
  d.addEventListener('change', e => {
    const id = e.target.id;
    if (curseurs[id]) { roueAppliquerBientot(); return; }
    if (id === 'atelierRoueHex') {
      const v = String(e.target.value).trim();
      if (!/^#?[0-9a-f]{6}$/i.test(v)) { roueMaj(); atelierMessage('Écris la couleur en hexadécimal, par exemple #1E3A5F.'); return; }
      roueCharger('#' + v.replace('#', '')); roueAppliquer(); return;
    }
    if (['atelierRoueR', 'atelierRoueV', 'atelierRoueB'].includes(id)) {
      const champs = ['atelierRoueR', 'atelierRoueV', 'atelierRoueB'].map(i => String(atEl(i).value).trim());
      const v = champs.map(t => Math.round(Number(t)));
      if (champs.some(t => t === '') || v.some(n => !Number.isFinite(n) || n < 0 || n > 255)) { roueMaj(); atelierMessage('Chaque valeur R, V, B va de 0 à 255.'); return; }
      roueCharger(roueHex(v)); roueAppliquer();
    }
  });
  d.addEventListener('click', e => {
    const q = e.target.closest('[data-roue-quoi]');
    if (q) { roueCible(q.dataset.roueQuoi); roueOuvreurs(true); return; }
    if (e.target.closest('[data-roue-fermer]')) roueFermer(true);
  });
  // Clavier : Échap referme et rend le focus à la pastille ; Tab après le dernier champ (ou Maj + Tab avant le premier)
  // referme et reprend le parcours à la pastille, comme si la roue était juste après elle
  d.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); roueFermer(true); return; }
    if (e.key !== 'Tab') return;
    const f = [...d.querySelectorAll('button, input')].filter(x => !x.disabled);
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i === 0) { e.preventDefault(); roueFermer(true); }
    else if (!e.shiftKey && i === f.length - 1) {
      e.preventDefault();
      const o = roueFermer(false);
      const tous = [...document.querySelectorAll('#v-livree button:not([disabled]), #v-livree input:not([disabled]):not([type="file"]), #v-livree select:not([disabled]), #v-livree [tabindex="0"]')].filter(x => x.offsetParent !== null);
      const suivant = o ? tous[tous.indexOf(o) + 1] : null;
      (suivant || o || document.body).focus();
    }
  });
  // Fenêtre non modale : le focus ou un clic qui part ailleurs (fenêtre comprise) la referme, sans déplacer le focus
  d.addEventListener('focusout', e => {
    const v = e.relatedTarget;
    if (v ? !d.contains(v) && !v.closest('[data-roue]') : !document.hasFocus()) roueFermer(false);
  });
  document.addEventListener('pointerdown', e => { if (roueOuverte() && !d.contains(e.target) && !e.target.closest('[data-roue]')) roueFermer(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && roueOuverte() && !d.contains(document.activeElement)) { e.preventDefault(); roueFermer(true); } }, true);
}

(function roueBrancherOuvreurs(){
  const sec = atEl('v-livree'); if (!sec) return;
  sec.addEventListener('click', e => {
    const b = e.target.closest('[data-roue]'); if (!b) return;
    if (roueOuverte() && roue.quoi === b.dataset.roue) roueFermer(true); else roueOuvrir(b);
  });
})();
