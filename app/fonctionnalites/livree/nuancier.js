/* Atelier livrée — panneau Nuancier (lot C bis, demande de Charles du 12 décembre 2026, maquette VALIDÉE : « Oui, code-la ») :
   des palettes rangées en dossiers, comme dans Illustrator et VectorCraft. REFERENTIEL-UI.md § 18.5.
   - Tes palettes : autant que tu veux, nommées, modifiables ; gardées sur ce PC (store, clé atelierCouleurs, lue par roue.js).
   - Palettes fournies avec l'appli (COULEUR_FOURNIES) : pas modifiables ; le bouton « Palettes » les montre ou les cache.
   - Clic sur une nuance : posée sur le fond ou le contour choisi ; double-clic ou F2 : fenêtre Sélecteur de couleurs (selecteur.js).
   - Clic sur le nom d'une palette : elle est choisie (les nouvelles nuances y vont, « Supprimer » la vise) ; F2 ou double-clic : renommer.
   - Vue en grille ou en liste (avec le code de chaque couleur). */

const NUANCIER_NOM_MAX = 60;
const NUANCIER_CONFIRMER_MS = 12000;   // le temps d'affichage du message : au-delà, la question est reposée
const nuancier = { renomme: null, confirmer: null, geste: false, aRendre: false };
const nuancierMienne = (id) => couleurDonnees.palettes.find(p => p.id === id) || null;
const nuancierVisibles = () => [...couleurDonnees.palettes, ...COULEUR_FOURNIES.filter(p => !couleurDonnees.cachees.includes(p.id))];
/* Palette où vont les nouvelles nuances : celle choisie si elle est à toi, sinon la première */
const nuancierCible = () => (couleur.choisie && nuancierMienne(couleur.choisie.p)) || couleurDonnees.palettes[0];
const NUANCIER_DOSSIER = '<svg aria-hidden="true" focusable="false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6h6l2 2h10v11H3z"/></svg>';

/* focus : sélecteur CSS, dans le panneau, de l'élément qui prend le focus après le rendu */
function nuancierRendre(focus){
  const c = atEl('atelierNuancierGroupes'); if (!c) return;
  nuancier.aRendre = false;
  const ch = couleur.choisie, liste = couleurDonnees.nuancierVue === 'liste', premiere = couleurDonnees.palettes[0].id;
  c.innerHTML = nuancierVisibles().map(p => {
    const id = atEsc(p.id), nom = atEsc(p.nom), plie = couleurDonnees.repliees.includes(p.id), choisie = !!ch && ch.p === p.id && !ch.hex, n = p.nuances.length;
    const titre = nuancier.renomme === p.id
      ? `<input type="text" class="at-palette-champ" data-renommer value="${nom}" aria-label="Nouveau nom de la palette « ${nom} »" maxlength="${NUANCIER_NOM_MAX}" spellcheck="false" autocomplete="off">`
      : `<button type="button" class="at-palette-nom" data-nom aria-pressed="${choisie}" title="${nom}${p.fournie ? ' — fournie avec l’appli' : ' — F2 ou double-clic : renommer'}">${NUANCIER_DOSSIER}<span>${nom}</span> <small>${n}</small><span class="sr-only">&nbsp;nuance${n > 1 ? 's' : ''}${p.fournie ? ', palette fournie avec l’appli' : ''}</span></button>`;
    const aucune = p.id !== premiere ? '' : liste ? '<button type="button" class="at-nuance-ligne" data-aucune tabindex="-1"><span class="at-pastille at-aucune" aria-hidden="true"></span><span>Aucune</span></button>'
      : `<button type="button" class="at-pastille at-aucune" data-aucune aria-label="Aucune couleur" title="Aucune couleur" tabindex="-1"></button>`;
    const nuances = liste ? p.nuances.map(hex => `<button type="button" class="at-nuance-ligne" data-nuance="${hex}" aria-label="Nuance ${hex}" aria-pressed="${!!ch && ch.p === p.id && ch.hex === hex}" tabindex="-1"><span class="at-pastille" data-couleur="${hex}" aria-hidden="true"></span><span aria-hidden="true">${hex}</span></button>`).join('')
      : couleurPastilles(p.nuances, 'Nuance', ch && ch.p === p.id ? ch.hex : null);
    const vide = !n && !aucune ? '<span class="at-legende">Vide : « + » y ajoute la couleur du panneau Couleur.</span>' : '';
    return `<div class="at-palette" data-palette="${id}"><div class="at-palette-tete${choisie ? ' on' : ''}"><button type="button" class="at-calque-plier" data-plier aria-expanded="${!plie}" aria-label="Contenu de ${nom}" title="${plie ? 'Déplier' : 'Replier'}"><span aria-hidden="true">${plie ? '▸' : '▾'}</span></button>${titre}</div>
      <div class="at-nuances${liste ? ' at-nuances-liste' : ''}" role="group" aria-label="${nom}"${plie ? ' hidden' : ''}>${aucune}${nuances}${vide}</div></div>`;
  }).join('');
  atelierPastilles(c);   // couleurs posées par le script, pas par un attribut style (CSP)
  c.querySelectorAll('[data-nuance]').forEach(b => { b.title = `${b.dataset.nuance} — double-clic ou F2 : sélecteur de couleurs`; });
  c.querySelectorAll('.at-nuances').forEach(g => couleurItinerantMaj(g));
  const v = atEl('atelierNuancierVue');
  v.setAttribute('aria-pressed', String(liste)); v.title = liste ? 'Vue en grille' : 'Vue en liste, avec les codes';
  nuancierMajChoisie();
  const champ = c.querySelector('[data-renommer]');
  if (champ) { champ.focus(); champ.select(); return; }
  const f = focus && atEl('atelierPanNuancier').querySelector(focus);
  if (f) { if (f.matches('[data-nuance]')) couleurItinerantMaj(f.parentElement, f); f.focus(); }
}
/* Ligne toujours présente sous les palettes : ce que visent « + » et « Supprimer » */
function nuancierMajChoisie(){
  const e = atEl('atelierNuanceChoisie'); if (!e) return;
  const ch = couleur.choisie, p = ch && nuancierVisibles().find(x => x.id === ch.p);
  e.textContent = !p ? `Nouvelles nuances : « ${couleurDonnees.palettes[0].nom} »` : ch.hex ? `Nuance choisie : ${ch.hex}` : `Palette choisie : ${p.nom}`;
  e.title = e.textContent;
}
/* Montre ce qui est choisi sans refaire la liste : le second clic d'un double-clic doit tomber sur le même bouton */
function nuancierMarquer(){
  const ch = couleur.choisie;
  atEl('atelierNuancierGroupes').querySelectorAll('.at-palette').forEach(p => {
    const ici = !!ch && ch.p === p.dataset.palette, nom = p.querySelector('[data-nom]');
    p.querySelector('.at-palette-tete').classList.toggle('on', ici && !ch.hex);
    if (nom) nom.setAttribute('aria-pressed', String(ici && !ch.hex));
    p.querySelectorAll('[data-nuance]').forEach(b => b.setAttribute('aria-pressed', String(ici && ch.hex === b.dataset.nuance)));
  });
  nuancierMajChoisie();
}
const nuancierQ = (id, reste) => `[data-palette="${CSS.escape(id)}"] ${reste}`;
/* Autre chose est choisi ou fait : la confirmation de suppression demandée avant ne vaut plus */
function nuancierChoisir(p, hex){ couleur.choisie = p ? { p, hex: hex || null } : null; nuancier.confirmer = null; }

function nuancierAjouter(hex = couleurActuelle()){
  const g = nuancierCible();
  nuancierChoisir(g.id, hex);
  couleurDonnees.repliees = couleurDonnees.repliees.filter(x => x !== g.id);
  if (g.nuances.includes(hex)) { nuancierRendre(); atelierMessage(`La nuance ${hex} est déjà dans la palette « ${g.nom} ».`); return; }
  g.nuances.push(hex); couleurGarder();
  nuancierRendre();
  announce(`Nuance ${hex} ajoutée à la palette « ${g.nom} ».`);
}
/* Nuance d'une de tes palettes remplacée (fenêtre Sélecteur ouverte par un double-clic) ; faux si elle est fournie ou a disparu */
function nuancierRemplacer(p, avant, hex){
  const g = nuancierMienne(p), i = g ? g.nuances.indexOf(avant) : -1;
  if (i < 0) return false;
  if (avant !== hex) { if (g.nuances.includes(hex)) g.nuances.splice(i, 1); else g.nuances[i] = hex; couleurGarder(); }
  nuancierChoisir(p, hex);
  nuancierRendre();
  return true;
}
function nuancierSupprimer(){
  const ch = couleur.choisie;
  if (!ch) { atelierMessage('Choisis d’abord une nuance, ou le nom d’une palette, puis « Supprimer ».'); return; }
  const g = nuancierMienne(ch.p);
  if (!g) { nuancierMarquer(); atelierMessage('Cette palette est fournie avec l’appli : elle ne se modifie pas. Le bouton « Palettes » permet de la cacher.'); return; }
  if (ch.hex) {
    const i = g.nuances.indexOf(ch.hex); if (i < 0) { nuancierChoisir(null); nuancierRendre(); return; }
    g.nuances.splice(i, 1); couleurGarder();
    nuancierChoisir(g.id, g.nuances[Math.min(i, g.nuances.length - 1)]);
    nuancierRendre();
    atelierMessage(`Nuance ${ch.hex} supprimée de la palette « ${g.nom} ».`);
    return;
  }
  if (couleurDonnees.palettes.length === 1) { atelierMessage('Garde au moins une palette à toi : renomme-la (F2), ou supprime ses nuances une par une.'); return; }
  // Une palette supprimée ne revient pas (pas de Ctrl + Z ici) : un second « Supprimer », bien distinct du premier, confirme
  const n = g.nuances.length, q = nuancier.confirmer, age = q && q.id === g.id ? Date.now() - q.t : Infinity;
  if (age < 600) return;   // double-clic, touche répétée
  if (age > NUANCIER_CONFIRMER_MS) {
    nuancier.confirmer = { id: g.id, t: Date.now() };
    nuancierMarquer();
    atelierMessage(`Supprimer la palette « ${g.nom} »${n > 1 ? ` et ses ${n} nuances` : n ? ' et sa nuance' : ''} ? Appuie encore une fois sur « Supprimer » : elle ne reviendra pas.`);
    return;
  }
  couleurDonnees.palettes = couleurDonnees.palettes.filter(x => x !== g); couleurGarder();
  nuancierChoisir(null);
  nuancierRendre();
  atelierMessage(`Palette « ${g.nom} » supprimée.`);
}
function nuancierNouvelle(){
  const noms = new Set(couleurDonnees.palettes.map(p => p.nom));
  let nom = 'Nouvelle palette', k = 2; while (noms.has(nom)) nom = `Nouvelle palette ${k++}`;
  const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom, nuances: [] };
  couleurDonnees.palettes.push(p); couleurGarder();
  nuancierChoisir(p.id); nuancier.renomme = p.id;
  nuancierRendre();
  announce('Nouvelle palette : écris son nom, puis Entrée.');
}
function nuancierRenommer(id){
  if (!nuancierMienne(id)) { atelierMessage('Cette palette est fournie avec l’appli : son nom ne change pas.'); return; }
  nuancier.renomme = id; nuancierRendre();
}
/* sansRendu : un clic est en cours ailleurs dans le panneau ; la liste est refaite après lui (sinon il se perdrait) */
function nuancierFinRenommer(valider, sansRendu){
  const id = nuancier.renomme, g = id && nuancierMienne(id); if (!g) return;
  nuancier.confirmer = null;
  const i = atEl('atelierNuancierGroupes').querySelector('[data-renommer]'), nom = i ? i.value.trim().slice(0, NUANCIER_NOM_MAX) : '', dedans = i === document.activeElement;
  nuancier.renomme = null;
  const change = valider && nom && nom !== g.nom;
  if (change) { g.nom = nom; couleurGarder(); }
  if (sansRendu) nuancier.aRendre = true; else nuancierRendre(dedans ? nuancierQ(id, '[data-nom]') : null);
  if (change) announce(`Palette renommée : « ${nom} ».`);
}
/* Menu « Palettes » : montrer ou cacher celles fournies avec l'appli */
const nuancierMenu = () => COULEUR_FOURNIES.map(p => ({ nom: p.nom, coche: () => !couleurDonnees.cachees.includes(p.id), action: () => {
  const cachee = couleurDonnees.cachees.includes(p.id);
  couleurDonnees.cachees = cachee ? couleurDonnees.cachees.filter(x => x !== p.id) : [...couleurDonnees.cachees, p.id];
  if (!cachee && couleur.choisie && couleur.choisie.p === p.id) nuancierChoisir(null);
  couleurGarder(); nuancierRendre();
  announce(`Palette « ${p.nom} » ${cachee ? 'affichée' : 'cachée'}.`);
} }));

(function nuancierBrancher(){
  const nu = atEl('atelierPanNuancier'); if (!nu) return;
  const idDe = (x) => { const p = x.closest('[data-palette]'); return p && p.dataset.palette; };
  nu.addEventListener('click', e => {
    const id = idDe(e.target), n = e.target.closest('[data-nuance]');
    if (n) {
      if (id) {   // nuance d'une palette (les couleurs récentes ne sont pas dans une palette)
        nuancierChoisir(id, n.dataset.nuance); nuancierMarquer();
      } else if (couleur.choisie) { nuancierChoisir(couleur.choisie.p); nuancierMarquer(); }   // « Supprimer » ne vise plus la nuance d'avant
      couleurItinerantMaj(n.parentElement, n);
      couleurPoserHex(n.dataset.nuance);
      return;
    }
    if (e.target.closest('[data-aucune]')) { couleurAucune(); return; }
    if (id && e.target.closest('[data-plier]')) {
      couleurDonnees.repliees = couleurDonnees.repliees.includes(id) ? couleurDonnees.repliees.filter(x => x !== id) : [...couleurDonnees.repliees, id];
      couleurGarder(); nuancierRendre(nuancierQ(id, '[data-plier]')); return;
    }
    if (id && e.target.closest('[data-nom]')) {
      nuancierChoisir(id); nuancierMarquer(); return;
    }
    if (e.target.closest('#atelierNuanceAjouter')) nuancierAjouter();
    else if (e.target.closest('#atelierNuanceSupprimer')) nuancierSupprimer();
    else if (e.target.closest('#atelierPaletteNouvelle')) nuancierNouvelle();
    else if (e.target.closest('#atelierNuancierVue')) { couleurDonnees.nuancierVue = couleurDonnees.nuancierVue === 'liste' ? 'grille' : 'liste'; couleurGarder(); nuancierRendre(); }
  });
  nu.addEventListener('dblclick', e => {
    const id = idDe(e.target), n = e.target.closest('[data-nuance]');
    if (n) selecteurOuvrir(n.dataset.nuance, id ? { p: id, hex: n.dataset.nuance } : null);
    else if (id && e.target.closest('[data-nom]')) nuancierRenommer(id);
  });
  nu.addEventListener('keydown', e => {
    if (e.target.matches('[data-renommer]')) {
      if (e.key === 'Enter') { e.preventDefault(); nuancierFinRenommer(true); }
      else if (e.key === 'Escape') { e.preventDefault(); nuancierFinRenommer(false); }
      e.stopPropagation();   // les raccourcis de l'atelier n'agissent pas pendant la saisie du nom
      return;
    }
    if (e.key === 'F2' && e.target.matches('.at-palette [data-nuance]')) { e.preventDefault(); const hex = e.target.dataset.nuance, id = idDe(e.target); nuancierChoisir(id, hex); nuancierMarquer(); selecteurOuvrir(hex, { p: id, hex }); return; }
    if (e.key === 'F2' && e.target.matches('[data-nom]')) { e.preventDefault(); nuancierRenommer(idDe(e.target)); return; }
    if (e.key === 'Delete' && e.target.matches('.at-palette [data-nuance], .at-palette [data-nom]')) {
      e.preventDefault();
      if (e.repeat) return;   // touche gardée enfoncée : une seule suppression
      const id = idDe(e.target), hex = e.target.dataset.nuance;
      const garde = nuancier.confirmer; nuancierChoisir(id, hex); if (!hex) nuancier.confirmer = garde;
      nuancierSupprimer();
      const ch = couleur.choisie, f = ch && nu.querySelector(nuancierQ(ch.p, ch.hex ? `[data-nuance="${ch.hex}"]` : '[data-nom]'));
      if (f) { if (ch.hex) couleurItinerantMaj(f.parentElement, f); f.focus(); } else { const x = nu.querySelector('[data-nom]'); if (x) x.focus(); }
      return;
    }
    couleurItinerantTouche(e);
  });
  nu.addEventListener('focusout', e => { if (e.target.matches('[data-renommer]') && nuancier.renomme) nuancierFinRenommer(true, nuancier.geste); });
  nu.addEventListener('pointerdown', e => { if (!e.target.matches('[data-renommer]')) nuancier.geste = true; });
  ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => { if (nuancier.geste) setTimeout(() => { nuancier.geste = false; if (nuancier.aRendre) { nuancier.aRendre = false; nuancierRendre(); } }, 0); }));
  atelierBrancherMenu(atEl('atelierPalettes'), atEl('atelierPalettesMenu'), nuancierMenu, null);
  nuancierRendre();
})();
