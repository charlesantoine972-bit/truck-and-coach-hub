/* Atelier livrée — fenêtre « Sélecteur de couleurs » (lot C bis, demande de Charles du 12 décembre 2026, maquette VALIDÉE :
   « Oui, code-la » ; « l'espace chromatique […] où tu as toutes les couleurs possibles »). REFERENTIEL-UI.md § 18.5.
   Ouverte par un double-clic sur le carré Fond ou Contour (panneau Couleur, bas de la barre d'outils) ou sur une nuance, ou par
   « Sélecteur… » du panneau Couleur (au clavier : F2 sur une nuance). La fenêtre ne pose rien avant OK (Annuler, Échap : fermer) ;
   le premier clic d'un double-clic sur une nuance, lui, l'a déjà posée, comme un clic simple.
   Conversions, pose et couleurs récentes : roue.js ; palettes : nuancier.js. */

const selecteur = { h: 0, s: 0, v: 0, depart: '#000000', nuance: null, geste: null, faux: null };   // faux : champ dont la valeur n'est pas lisible
const selecteurHex = () => roueHex(roueVersRvb(selecteur.h, selecteur.s, selecteur.v));
function selecteurCharger(hex){
  const [h, s, v] = roueDepuisRvb(...roueLire(hex));
  if (v > 0 && s > 0) selecteur.h = h;   // un gris garde la teinte, un noir garde aussi la saturation (comme la roue)
  if (v > 0) selecteur.s = s;
  selecteur.v = v;
}
const selecteurPour = () => {
  const n = selecteur.nuance, p = n && nuancierMienne(n.p);
  atEl('atelierSelecteurPour').textContent = p ? `Modifie la nuance ${n.hex} de « ${p.nom} », et la couleur du ${COULEUR_NOMS[couleur.quoi]}.` : `Couleur du ${COULEUR_NOMS[couleur.quoi]}.`;
};
/* nuance : { p: palette, hex } si la fenêtre modifie une nuance d'une palette */
function selecteurOuvrir(hex, nuance){
  if (atEl('atelierSelecteur').open) return;
  const mienne = nuance && nuancierMienne(nuance.p);
  Object.assign(selecteur, { depart: hex, nuance: mienne ? nuance : null, geste: null, faux: null, h: couleur.h });
  selecteurCharger(hex);
  selecteurPour();
  atEl('atelierSelecteurAvant').dataset.couleur = hex; atEl('atelierSelecteurAvantVal').textContent = hex;
  atelierPastilles(atEl('atelierSelecteur'));
  atelierOuvrirDialogue(atEl('atelierSelecteur'));
  selecteurMontrer();
  atEl('atelierSelCarre').focus();
}
/* Canevas net sur un écran à haute densité */
function selecteurToile(c){
  const k = Math.min(4, Math.max(1, window.devicePixelRatio || 1)), l = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(l * k) || c.height !== Math.round(h * k)) { c.width = Math.round(l * k); c.height = Math.round(h * k); }
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
  return { x, l, h };
}
/* Repère rond foncé puis clair, lisible sur toutes les couleurs (comme la roue) */
const selecteurRepere = (x, px, py, r) => [['#000', 4], ['#fff', 2]].forEach(([st, w]) => { x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.strokeStyle = st; x.lineWidth = w; x.stroke(); });
function selecteurMontrer(sauf){
  const hex = selecteurHex(), rvb = roueLire(hex), h = Math.round(selecteur.h) % 360, s = Math.round(selecteur.s * 100), v = Math.round(selecteur.v * 100);
  const a = selecteurToile(atEl('atelierSelCarre').querySelector('canvas'));
  let g = a.x.createLinearGradient(0, 0, a.l, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, roueHex(roueVersRvb(selecteur.h, 1, 1)));
  a.x.fillStyle = g; a.x.fillRect(0, 0, a.l, a.h);
  g = a.x.createLinearGradient(0, 0, 0, a.h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
  a.x.fillStyle = g; a.x.fillRect(0, 0, a.l, a.h);
  selecteurRepere(a.x, selecteur.s * a.l, (1 - selecteur.v) * a.h, 5);
  const b = selecteurToile(atEl('atelierSelTeinte').querySelector('canvas'));
  g = b.x.createLinearGradient(0, 0, 0, b.h); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, roueHex(roueVersRvb(i * 60 % 360, 1, 1)));
  b.x.fillStyle = g; b.x.fillRect(0, 0, b.l, b.h);
  const y = Math.max(3, Math.min(b.h - 3, selecteur.h / 360 * b.h));
  [['#000', 4], ['#fff', 2]].forEach(([st, w]) => { b.x.strokeStyle = st; b.x.lineWidth = w; b.x.strokeRect(1, y - 2, b.l - 2, 4); });
  const ca = atEl('atelierSelCarre'), te = atEl('atelierSelTeinte');
  ca.setAttribute('aria-valuenow', String(s)); ca.setAttribute('aria-valuetext', `saturation ${s} %, luminosité ${v} %, ${hex}`);
  te.setAttribute('aria-valuenow', String(h)); te.setAttribute('aria-valuetext', `${h} degré${h > 1 ? 's' : ''}, ${hex}`);
  atEl('atelierSelecteurApres').style.background = hex; atEl('atelierSelecteurApresVal').textContent = hex;
  const pose = (id, val) => { const i = atEl(id); if (i !== sauf) i.value = val; };
  pose('atelierSelHex', hex); ['atelierSelR', 'atelierSelV', 'atelierSelB'].forEach((id, i) => pose(id, rvb[i]));
}
function selecteurErreur(texte){
  atEl('atelierSelecteurErreur').textContent = texte || '';
  document.querySelectorAll('#atelierSelecteur input').forEach(i => { if (texte && i === selecteur.faux) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
}
/* Champs : vrai si tout est lisible (OK lit un champ encore en cours de saisie, et ne passe pas outre un champ faux) */
function selecteurLireChamp(i){
  selecteur.faux = i;
  if (i.id === 'atelierSelHex') {
    const v = i.value.trim().replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(v)) { selecteurErreur('Écris la couleur en hexadécimal, par exemple #1E3A5F.'); return false; }
    if (('#' + v).toUpperCase() !== selecteurHex()) selecteurCharger('#' + v);
  } else {
    const t = ['atelierSelR', 'atelierSelV', 'atelierSelB'].map(id => atEl(id).value.trim()), v = t.map(x => Math.round(Number(x)));
    if (t.some(x => x === '') || v.some(n => !Number.isFinite(n) || n < 0 || n > 255)) { selecteurErreur('Chaque valeur R, V, B va de 0 à 255.'); return false; }
    if (roueHex(v) !== selecteurHex()) selecteurCharger(roueHex(v));
  }
  selecteur.faux = null;
  selecteurErreur(''); selecteurMontrer();
  return true;
}
function selecteurValider(){
  const a = document.activeElement;
  const i = a && a.matches('#atelierSelecteur input') ? a : selecteur.faux;
  if (i && !selecteurLireChamp(i)) { i.focus(); return; }
  const hex = selecteurHex(), n = selecteur.nuance;
  atEl('atelierSelecteur').close();
  if (n && nuancierRemplacer(n.p, n.hex, hex)) announce(`Nuance ${n.hex} remplacée par ${hex}.`);
  couleurPoserHex(hex);
}
(function selecteurBrancher(){
  const d = atEl('atelierSelecteur'); if (!d) return;
  const carre = atEl('atelierSelCarre'), teinte = atEl('atelierSelTeinte'), b = (x) => Math.max(0, Math.min(1, x));
  const viser = (e, z) => {
    const r = z.getBoundingClientRect(), x = b((e.clientX - r.left) / r.width), y = b((e.clientY - r.top) / r.height);
    if (z === carre) { selecteur.s = x; selecteur.v = 1 - y; } else { selecteur.h = Math.min(359.9, y * 360); if (selecteur.s < 0.05 || selecteur.v < 0.05) { selecteur.s = 1; selecteur.v = Math.max(selecteur.v, 0.6); } }
    selecteur.faux = null; selecteurErreur(''); selecteurMontrer();
  };
  [carre, teinte].forEach(z => {
    z.addEventListener('pointerdown', e => { if (e.button !== 0) return; e.preventDefault(); z.focus(); selecteur.geste = z; z.setPointerCapture(e.pointerId); viser(e, z); });
    z.addEventListener('pointermove', e => { if (selecteur.geste === z) viser(e, z); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => z.addEventListener(t, () => { selecteur.geste = null; }));
  });
  carre.addEventListener('keydown', e => {
    const p = e.shiftKey ? 0.1 : 0.01, q = (x) => b(Math.round(x * 100) / 100);
    const f = { ArrowRight: () => { selecteur.s = q(selecteur.s + p); }, ArrowLeft: () => { selecteur.s = q(selecteur.s - p); }, ArrowUp: () => { selecteur.v = q(selecteur.v + p); }, ArrowDown: () => { selecteur.v = q(selecteur.v - p); },
      Home: () => { selecteur.s = 0; }, End: () => { selecteur.s = 1; }, PageUp: () => { selecteur.v = 1; }, PageDown: () => { selecteur.v = 0; } }[e.key];
    if (f) { e.preventDefault(); f(); selecteurMontrer(); }
  });
  teinte.addEventListener('keydown', e => {
    const p = e.shiftKey ? 15 : 1, n = { ArrowDown: selecteur.h + p, ArrowRight: selecteur.h + p, ArrowUp: selecteur.h - p, ArrowLeft: selecteur.h - p, PageDown: selecteur.h + 15, PageUp: selecteur.h - 15, Home: 0, End: 359 }[e.key];
    if (n === undefined) return;
    e.preventDefault(); selecteur.h = (Math.round(n) % 360 + 360) % 360; selecteurMontrer();
  });
  d.addEventListener('change', e => { if (e.target.matches('input')) selecteurLireChamp(e.target); });
  // Entrée : OK, depuis la fenêtre entière sauf les boutons (chacun garde son action)
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); selecteurValider(); } });
  atEl('atelierSelecteurOk').onclick = selecteurValider;
  atEl('atelierSelecteurAnnuler').onclick = () => d.close();
  atEl('atelierSelecteurAjouter').onclick = () => {
    if (selecteur.faux && !selecteurLireChamp(selecteur.faux)) { selecteur.faux.focus(); return; }
    const hex = selecteurHex(), g = nuancierCible(), deja = g.nuances.includes(hex);
    nuancierAjouter(hex);
    selecteur.nuance = null; selecteurPour();   // ajoutée à côté : OK ne remplace plus la nuance d'origine
    selecteurErreur(deja ? `${hex} est déjà dans « ${g.nom} ».` : `${hex} ajoutée à « ${g.nom} ».`);
  };
  d.addEventListener('close', () => {
    selecteurErreur(''); d.removeAttribute('aria-modal');
    // Le focus revient d'où l'on vient ; une nuance refaite entre-temps est retrouvée par sa couleur
    const ch = couleur.choisie, o = atelierOuvreur;
    const f = (o && o.isConnected && o.getClientRects().length && o) || (ch && ch.hex && atEl('atelierPanNuancier').querySelector(nuancierQ(ch.p, `[data-nuance="${ch.hex}"]`))) || atEl(couleur.quoi === 'fond' ? 'atelierOutilFond' : 'atelierOutilContour');
    if (f.matches('[data-nuance]')) couleurItinerantMaj(f.parentElement, f);
    f.focus();
  });
})();
