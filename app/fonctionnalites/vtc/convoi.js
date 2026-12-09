/* Espace du jeu → VTC → Prêt pour le convoi (lot 11 de la 1.2, demande de Charles).
   La liste des mods requis (collée par le joueur) est comparée aux mods actifs du profil choisi, d'après l'analyse
   des mods existante (mods.analyser, même cache que Santé de la partie → Mods). Vérifie aussi les 128 places
   (atelier.convoy), le profil (atelier.profiles) et le plugin (pluginStatus). Rien n'est modifié ici : chaque
   réglage se fait à son endroit habituel. Fonctions pures testées dans tests/vtc.test.js. */

const vtcNorm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\.(scs|zip)$/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Lignes collées → demandes { texte, id (Workshop) ou nom normalisé }. Lignes vides et « # … » ignorées. */
function vtcLireListe(texte){
  const vues = new Set(), out = [];
  for (let ligne of String(texte || '').split(/\r?\n/)) {
    ligne = ligne.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').trim();
    if (!ligne || ligne.startsWith('#')) continue;
    const lien = ligne.match(/[?&]id=(\d{6,})/), nombre = ligne.match(/^(\d{6,})$/);
    const d = lien || nombre ? { texte: ligne, id: (lien || nombre)[1] } : { texte: ligne, nom: vtcNorm(ligne) };
    const cle = d.id || d.nom;
    if (!cle || vues.has(cle)) continue;
    vues.add(cle); out.push(d);
  }
  return out;
}

/** Compare les demandes aux mods de l'analyse pour un profil (nom du profil, comme `actifDans`). */
function vtcComparer(demandes, mods, profil){
  const trouves = new Set();
  const lignes = demandes.map(d => {
    const candidats = (mods || []).filter(m => d.id ? String(m.workshopId || '') === d.id
      : [m.nom, m.cle, ...(m.fichiers || [])].some(x => vtcNorm(x) === d.nom));
    const actif = candidats.find(m => (m.actifDans || []).includes(profil));
    const m = actif || candidats[0] || null;
    if (m) trouves.add(m);
    return { demande: d.texte, mod: m ? m.nom : null, etat: actif ? 'actif' : m ? 'inactif' : 'absent' };
  });
  const enPlus = (mods || []).filter(m => (m.actifDans || []).includes(profil) && !trouves.has(m)).map(m => m.nom);
  return { lignes, enPlus, manquants: lignes.filter(l => l.etat !== 'actif').length };
}

/** Les quatre contrôles : [{ titre, etat: 'ok' | 'non' | 'attention', detail, vue? }]. */
function vtcControles({ analyse, demandes, comparaison, profil, convoi, plugin }){
  const c = [];
  if (!analyse) c.push({ titre: 'Mods', etat: 'attention', detail: 'Lance la vérification : l’analyse des mods est faite d’abord.' });
  else if (!demandes.length) c.push({ titre: 'Mods', etat: 'attention', detail: 'Colle la liste des mods requis par l’organisateur.' });
  else if (!comparaison.manquants) c.push({ titre: 'Mods', etat: 'ok', detail: `Les ${demandes.length} mods demandés sont actifs dans ce profil.` });
  else {
    const absents = comparaison.lignes.filter(l => l.etat === 'absent').length, inactifs = comparaison.manquants - absents;
    const s = n => n > 1 ? 's' : '';
    c.push({ titre: 'Mods', etat: 'non', vue: 'at-mods', detail: [
      absents && `${absents} introuvable${s(absents)} sur ce PC : installe-${absents > 1 ? 'les' : 'le'} (Workshop ou site du mod)`,
      inactifs && `${inactifs} installé${s(inactifs)} mais pas actif${s(inactifs)} dans ce profil : active-${inactifs > 1 ? 'les' : 'le'} dans le Gestionnaire de mods du jeu`
    ].filter(Boolean).join(' ; ') + '.' });
  }
  if (!convoi || !convoi.found) c.push({ titre: '128 places', etat: 'attention', vue: 'at-jeu', detail: 'Réglage du jeu introuvable (config.cfg) : lance le jeu une fois, puis vérifie de nouveau.' });
  else if (Number(convoi.size) >= 128) c.push({ titre: '128 places', etat: 'ok', detail: 'Le jeu accepte 128 joueurs en convoi.' });
  else c.push({ titre: '128 places', etat: 'non', vue: 'at-jeu', detail: `Le jeu est réglé à ${Number(convoi.size) || 8} places. Passe-le à 128 dans Santé de la partie → Jeu.` });
  c.push(profil ? { titre: 'Profil', etat: 'ok', detail: `Les mods sont comparés à ceux du profil « ${profil} » : lance ce profil-là dans le jeu pour le convoi.` }
    : { titre: 'Profil', etat: 'non', detail: 'Aucun profil trouvé pour ce jeu.' });
  const pl = (plugin || []).filter(p => p && p.id === (activeGame === 'ats' ? 'ats' : 'ets2'));
  c.push(pl.some(p => p.status === 'ok') ? { titre: 'Plugin', etat: 'ok', detail: 'Plugin de l’appli installé : le HUD et la télémétrie suivront le convoi.' }
    : { titre: 'Plugin', etat: 'non', detail: pl.length ? 'Plugin non installé dans le jeu : installe-le dans Paramètres → Jeu & plugin.' : 'Jeu introuvable : ajoute son dossier dans Paramètres → Jeu & plugin.' });
  return c;
}

const VTC_ETATS = { ok: 'Prêt', non: 'À faire', attention: 'À vérifier' };
let vtcConvoiProfils = [];

async function renderVtcConvoi(){
  const g = activeGame === 'ats' ? 'ats' : 'ets2', sel = document.getElementById('vtcConvoiProfil');
  if (!window.tel || !window.tel.atelier) { vtcDire(document.getElementById('vtcConvoiMsg'), 'Disponible dans l’application installée.'); return; }
  const r = await window.tel.atelier.profiles().catch(() => null);
  vtcConvoiProfils = (r && r.ok && Array.isArray(r.data) ? r.data : []).filter(p => p.game === g).map(p => p.name).filter(Boolean);
  const avant = sel.value;
  sel.innerHTML = vtcConvoiProfils.map(n => `<option>${escM(n)}</option>`).join('');
  if (vtcConvoiProfils.includes(avant)) sel.value = avant;
}

async function vtcVerifierConvoi(relancer){
  const g = activeGame === 'ats' ? 'ats' : 'ets2', msg = document.getElementById('vtcConvoiMsg'), btn = document.getElementById('vtcConvoiVerifier');
  if (!window.tel || !window.tel.mods) return;
  const avant = document.activeElement;
  btn.disabled = true;
  try {
    if (relancer || !modsCache[g]) {
      vtcDire(msg, 'Analyse des mods en cours…');
      const a = await window.tel.mods.analyser(g).catch(e => ({ ok: false, error: (e && e.message) || 'erreur inattendue.' }));
      if (!a.ok) { vtcDire(msg, 'Analyse impossible : ' + a.error); return; }
      modsCache[g] = a.data;
    }
    const [cv, pl] = await Promise.all([window.tel.atelier.convoy(g).catch(() => null), window.tel.pluginStatus().catch(() => [])]);
    const profil = document.getElementById('vtcConvoiProfil').value || null;
    const demandes = vtcLireListe(document.getElementById('vtcConvoiListe').value);
    const comparaison = vtcComparer(demandes, modsCache[g].mods, profil);
    const ctl = vtcControles({ analyse: modsCache[g], demandes, comparaison, profil, convoi: cv && cv.ok ? cv.data : null, plugin: pl });
    const pret = ctl.every(x => x.etat === 'ok');
    const res = document.getElementById('vtcConvoiResultat');
    res.hidden = false;
    res.innerHTML = `<h2>${pret ? 'Prêt pour le convoi' : 'Pas encore prêt'}</h2>
      <p class="muted">Analyse des mods du ${escM(new Date(modsCache[g].date).toLocaleString('fr-FR'))}.</p>
      <ul class="vtc-controles">${ctl.map(x => `<li><span class="vtc-etat ${x.etat}">${x.etat === 'ok' ? '✓' : x.etat === 'non' ? '✗' : '!'} ${VTC_ETATS[x.etat]}</span>
        <div><b>${escM(x.titre)}</b><span class="soft">${escM(x.detail)}</span>${x.vue && x.etat !== 'ok' ? `<button type="button" class="btn" data-vtc-vue="${x.vue}">${x.vue === 'at-jeu' ? 'Ouvrir Santé → Jeu' : 'Ouvrir Santé → Mods'}</button>` : ''}</div></li>`).join('')}</ul>
      ${comparaison.lignes.length ? `<h3 class="t-sous">Mods demandés</h3><ul class="vtc-mods">${comparaison.lignes.map(l => `<li><b>${l.etat === 'actif' ? '✓ Actif' : l.etat === 'inactif' ? '✗ Pas actif' : '✗ Introuvable'}</b> — ${escM(l.demande)}${l.mod && vtcNorm(l.mod) !== vtcNorm(l.demande) ? ` <span class="muted">(${escM(l.mod)})</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${comparaison.enPlus.length ? `<h3 class="t-sous">Actifs en plus de la liste</h3><p class="muted">Ils ne sont pas demandés ; selon le convoi, ils peuvent gêner : ${comparaison.enPlus.map(escM).join(', ')}.</p>` : ''}`;
    res.querySelectorAll('[data-vtc-vue]').forEach(b => b.onclick = () => go(b.dataset.vtcVue));
    vtcDire(msg, pret ? 'Tout est prêt pour le convoi.' : `${ctl.filter(x => x.etat !== 'ok').length} point(s) à régler avant le convoi.`);
  } catch { vtcDire(msg, 'Vérification impossible pour le moment.'); }
  finally {
    btn.disabled = false;
    const ici = document.activeElement;
    if (avant && avant !== document.body && (!ici || ici === document.body)) avant.focus();   // focus jamais perdu
  }
}

function brancherVtcConvoi(){
  document.getElementById('vtcConvoiVerifier').onclick = () => vtcVerifierConvoi(false);
  document.getElementById('vtcConvoiAnalyser').onclick = () => vtcVerifierConvoi(true);
}
