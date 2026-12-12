/* Espace « Boîte noire » (Bloc 4, lots 4.7 et 4.8) : moments gardés pendant la conduite, courbes et tracé.
   Espace ajouté à la liste des espaces par décision de Charles (12 décembre, exception au Gel de l'existant).
   Données : window.tel.boite.* (CONTRAT-NOYAU.md) ; bnOuvrir est appelée par go() (commun/navigation.js). */
const BN_NOMS = { choc: 'Choc', amende: 'Amende', freinage: 'Freinage brusque', volant: 'Coup de volant', vitesse: 'Excès de vitesse', livraison: 'Livraison', marque: 'Moment marqué' };
const BN_PIECES = { engine: 'moteur', transmission: 'boîte de vitesses', cabin: 'cabine', chassis: 'châssis', wheels: 'roues', trailerChassis: 'châssis de la remorque', trailerWheels: 'roues de la remorque', trailerBody: 'caisse de la remorque', cargo: 'marchandise' };
const bn = { liste: null, ouvert: null, filtre: 'tous', demande: 0, lecture: 0 };
const bnEl = id => document.getElementById(id);
const bnDispo = () => !!(window.tel && window.tel.boite && window.tel.boite.liste);
const bnNombre = (v, n = 0) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n }).format(v);
const bnVitesse = kmh => kmh == null ? '—' : `${bnNombre(UNITS.fromKmh(kmh))} ${UNITS.sp}`;
const bnQuand = ms => new Date(ms).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const bnTrajet = e => e.mission && e.mission.from && e.mission.to ? `${e.mission.from} → ${e.mission.to}` : 'Hors mission';
function bnEtat(id, texte, erreur){ const e = bnEl(id); if (!e) return; e.textContent = texte || ''; e.classList.toggle('bn-erreur', !!erreur); }

/* Instant par rapport au moment : « 12 s avant », « au moment », « 3 s après » */
function bnInstant(ms, n = 0){
  const s = bnNombre(Math.abs(ms) / 1000, n);
  return +s.replace(',', '.') === 0 ? 'au moment' : `${s} s ${ms < 0 ? 'avant' : 'après'}`;
}
/* Phrase d'un moment : ce que la boîte noire a vu */
function bnPhrase(m, jeu){
  const nom = BN_NOMS[m.genre] || m.genre;
  if (m.genre === 'choc') return `${nom} : ${BN_PIECES[m.piece] || 'véhicule'}, ${bnNombre(m.hausse || 0, 1)} % de dégâts en plus`;
  if (m.genre === 'amende') {
    const i = m.infraction && ((typeof DEP_INFRACTIONS !== 'undefined' && DEP_INFRACTIONS[m.infraction]) || m.infraction);
    return nom + (i ? ` : ${i}` : '') + (m.montant != null ? ` (${bnNombre(m.montant)} ${jeu === 'ats' ? '$' : '€'})` : '');
  }
  if (m.genre === 'vitesse' && m.limite != null) return `${nom} : ${bnVitesse(m.kmh)} pour ${bnVitesse(m.limite)}`;
  if (m.g != null) return `${nom} : ${bnNombre(m.g, 1)} g à ${bnVitesse(m.kmh)}`;
  return `${nom}, à ${bnVitesse(m.kmh)}`;
}
/* Titre : les genres vus, sans répéter « Moment marqué » (l'étiquette « Marqué par toi » le dit déjà) */
function bnTitre(e){
  const g = [...new Set(e.moments.map(m => m.genre))], autres = g.filter(x => x !== 'marque');
  return (autres.length ? autres : g).map((x, i) => { const n = BN_NOMS[x] || x; return i ? n.toLowerCase() : n; }).join(', ');
}
const bnGarde = (e, f) => f === 'tous' || (f === 'marque' ? !!e.marque : e.moments.some(m => m.genre === f));

/* ---------- Liste ---------- */
async function bnOuvrir(view){
  if (view === 'boite-obs') { bnObsOuvrir(); return; }
  bn.ouvert = null; bnVue();
  const t = typeof rcToutes === 'function' && plPrefs && plPrefs.raccourcisJeu ? rcTexte(rcToutes().moment) : '';
  bnEl('bnAide').textContent = t ? `En conduisant : ${t}.` : 'Pour le faire en conduisant, active les raccourcis en jeu.';
  bnEl('bnRaccourcis').classList.toggle('hidden', !!t);
  bnEtat('bnEtatMarque', '');
  bnEl('bnMarquer').disabled = !bnDispo();
  await bnCharger();
}
async function bnCharger(){
  if (!bnDispo()) { bnEl('bnListe').innerHTML = ''; bnEtat('bnEtat', 'La boîte noire se remplit pendant la conduite : disponible dans l’appli installée.'); return; }
  const demande = ++bn.demande;
  if (!bn.liste) bnEtat('bnEtat', 'Lecture des moments…');
  const r = await window.tel.boite.liste().catch(e => ({ ok: false, error: e.message }));
  if (demande !== bn.demande) return;
  if (!r.ok) { bnEtat('bnEtat', r.error || 'Lecture impossible.', true); return; }
  bn.liste = r.data.enregistrements;
  bnRendreListe(r.data.erreur);
}
function bnRendreListe(erreur){
  const l = bn.liste.filter(e => bnGarde(e, bn.filtre)), n = bn.liste.length;
  bnEl('bnFiltreBloc').classList.toggle('hidden', !n);
  bnEtat('bnEtat', erreur ? `Le dernier moment n’a pas pu être enregistré. ${erreur}` : !n ? '' : l.length === n ? `${n} moment${n > 1 ? 's' : ''} gardé${n > 1 ? 's' : ''}.` : `${l.length} sur ${n}.`, !!erreur);
  const garde = document.activeElement && document.activeElement.closest('#bnListe .bn-lien');   // la liste peut se refaire toute seule : le focus reste sur son moment
  bnEl('bnListe').innerHTML = !n ? etatVide('Roule : les chocs, amendes, freinages brusques, coups de volant, excès de vitesse et livraisons arrivent ici tout seuls.', { titre: 'Aucun moment pour l’instant', compact: true })
    : !l.length ? '<p class="muted">Aucun moment de ce genre.</p>'
    : `<div class="fr-tab-wrap"><table class="fr-table bn-table"><caption class="sr-only">Moments gardés, du plus récent au plus ancien</caption>
      <thead><tr><th scope="col">Moment</th><th scope="col">Date</th><th scope="col">Trajet</th><th scope="col">Véhicule</th></tr></thead>
      <tbody>${l.map(e => `<tr><th scope="row"><button type="button" class="bn-lien" data-id="${esc(e.id)}">${esc(bnTitre(e))}<span class="sr-only">, ${esc(bnQuand(e.at))}</span></button>${e.marque ? '<span class="bn-marque">Marqué par toi</span>' : ''}</th><td>${esc(bnQuand(e.at))}</td><td>${esc(bnTrajet(e))}</td><td>${esc(e.camion || '—')}</td></tr>`).join('')}</tbody></table></div>`;
  if (garde) { const b = [...document.querySelectorAll('#bnListe .bn-lien')].find(x => x.dataset.id === garde.dataset.id); if (b) b.focus(); }
}
async function bnMarquer(){
  const ok = await window.tel.boite.marquer().catch(() => false);
  bnEtat('bnEtatMarque', ok === true ? 'Moment marqué. Il arrive dans la liste dans quelques secondes.' : 'Moment non marqué : le jeu doit être lancé, et pas en pause.', ok !== true);
}

/* ---------- Détail d'un enregistrement ---------- */
function bnVue(){ bnEl('bnVueListe').classList.toggle('hidden', !!bn.ouvert); bnEl('bnVueDetail').classList.toggle('hidden', !bn.ouvert); }
async function bnDetail(id){
  const demande = ++bn.lecture;
  const r = await window.tel.boite.lire(id).catch(e => ({ ok: false, error: e.message }));
  if (demande !== bn.lecture || state.view !== 'boite-moments') return;   // autre moment choisi, ou page quittée
  if (!r.ok) { bnEtat('bnEtat', r.error || 'Lecture impossible.', true); return; }
  bnRendreDetail(r.data); bn.ouvert = r.data; bnVue();
  document.querySelectorAll('#bnDetailCorps .bn-defile').forEach(d => { d.scrollLeft = d.scrollWidth; });   // fenêtre étroite : le moment d'abord
  document.querySelector('main').scrollTop = 0;
  bnEl('bnDetailTitre').focus();
}
function bnRetour(){
  const id = bn.ouvert && bn.ouvert.id; bn.ouvert = null; bnVue();
  const b = [...document.querySelectorAll('#bnListe .bn-lien')].find(x => x.dataset.id === id);
  (b || bnEl('bnTitre')).focus();
}
/* Une courbe : x = temps (ms), y = valeur ; `null` et les coupures de plus de 1,5 s interrompent le trait */
function bnChemin(t, v, x, y){
  let d = '', avant = null;
  t.forEach((ms, i) => {
    if (v[i] == null) { avant = null; return; }
    d += `${avant == null || ms - avant > 1500 ? 'M' : 'L'}${x(ms).toFixed(1)} ${y(v[i]).toFixed(1)}`;
    avant = ms;
  });
  return d;
}
/* Repères numérotés comme la liste « Ce qui s'est passé » ; deux repères trop proches partagent leur étiquette (« 1, 2 ») */
function bnReperes(positions){
  const l = [];
  positions.forEach((p, i) => { const d = l[l.length - 1]; if (d && Math.hypot(p[0] - d.x, p[1] - d.y) < 14 * d.n.length) d.n.push(i + 1); else l.push({ x: p[0], y: p[1], n: [i + 1] }); });
  return l.map(g => ({ x: g.x, y: g.y, texte: positions.length > 1 ? g.n.join(', ') : '' }));
}
const BN_L = 640, BN_H = 170, BN_G = 44, BN_D = 8, BN_HAUT = 22, BN_BAS = 24;
/* Graduations rondes : 3 à 7 traits */
function bnGraduations(min, max){
  const brut = (max - min) / 6 || 1, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 5, 10].map(k => k * p).find(k => k >= brut);
  const l = []; for (let v = Math.ceil(min / pas) * pas; v <= max + pas / 1e6; v += pas) l.push(Math.round(v * 1e6) / 1e6);
  return l;
}
function bnGraphe(g, e){
  const t = e.releves.t, t0 = t[0], t1 = Math.max(t[t.length - 1], t0 + 1000), bas = BN_H - BN_BAS;
  const x = ms => BN_G + (ms - t0) / (t1 - t0) * (BN_L - BN_G - BN_D), y = v => bas - (v - g.min) / (g.max - g.min) * (bas - BN_HAUT);
  g.x = x; g.y = y;
  const temps = []; for (let s = Math.ceil(t0 / 10000) * 10000; s <= t1; s += 10000) temps.push(s);
  return `<figure class="bn-figure"><figcaption>${g.titre}${g.limite ? `<span class="bn-cle">Vitesse</span><span class="bn-cle bn-cle-limite">Limitation</span>` : ''}</figcaption>
    <div class="bn-defile"><svg class="bn-svg" viewBox="0 0 ${BN_L} ${BN_H}" role="img" aria-label="${esc(g.resume)}" data-graphe="${g.id}">
    ${bnGraduations(g.min, g.max).map(v => `<line class="bn-grille" x1="${BN_G}" x2="${BN_L - BN_D}" y1="${y(v)}" y2="${y(v)}"/><text x="${BN_G - 8}" y="${y(v) + 4}" text-anchor="end">${bnNombre(v, g.decimales)}</text>`).join('')}
    ${temps.map(s => `<text x="${x(s)}" y="${BN_H - 6}" text-anchor="middle">${s === 0 ? '0 s' : `${bnNombre(s / 1000)} s`}</text>`).join('')}
    ${e.moments.map(m => x(Math.min(m.at - e.at, t1))).map(d => `<line class="bn-repere" x1="${d}" x2="${d}" y1="${BN_HAUT - 4}" y2="${bas}"/>`).join('')}
    ${bnReperes(e.moments.map(m => [x(Math.min(m.at - e.at, t1)), 0])).map(g => `<text class="bn-texte-moment" x="${g.x}" y="12" text-anchor="middle">${g.texte}</text>`).join('')}
    ${g.limite ? `<path class="bn-limite" d="${bnChemin(t, g.limite, x, y)}"/>` : ''}<path class="bn-courbe" d="${bnChemin(t, g.valeurs, x, y)}"/>
    <line class="bn-curseur" y1="${BN_HAUT}" y2="${bas}"/><circle class="bn-point" r="5"/></svg></div></figure>`;
}
const bnCap = (dx, dz) => Math.hypot(dx, dz) < 20 ? 'sur place' : 'vers ' + ['l’est', 'le sud-est', 'le sud', 'le sud-ouest', 'l’ouest', 'le nord-ouest', 'le nord', 'le nord-est'][(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8];
/* Tracé vu de dessus, nord en haut (x vers l'est, z vers le sud), même échelle dans les deux sens */
function bnTrace(e){
  const { x: xs, z: zs, t } = e.releves, L = 480, H = 300, M = 28;
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const k = Math.min((L - 2 * M) / Math.max(maxX - minX, 40), (H - 2 * M) / Math.max(maxZ - minZ, 40));
  const px = v => L / 2 + (v - (minX + maxX) / 2) * k, pz = v => H / 2 + (v - (minZ + maxZ) / 2) * k;
  e.trace = { px, pz };
  let d = '';
  xs.forEach((v, i) => { d += `${!i || Math.hypot(v - xs[i - 1], zs[i] - zs[i - 1]) > 100 ? 'M' : 'L'}${px(v).toFixed(1)} ${pz(zs[i]).toFixed(1)}`; });
  const proche = ms => t.reduce((m, v, i) => Math.abs(v - ms) < Math.abs(t[m] - ms) ? i : m, 0);
  const moments = e.moments.map(m => proche(m.at - e.at));
  return `<figure class="bn-figure bn-trace"><figcaption>Tracé</figcaption>
    <div class="bn-defile"><svg class="bn-svg" viewBox="0 0 ${L} ${H}" role="img" aria-label="Tracé de la route vu de dessus, nord en haut : du départ, le véhicule va ${bnCap(xs[xs.length - 1] - xs[0], zs[zs.length - 1] - zs[0])}." data-graphe="trace">
    <path class="bn-courbe" d="${d}"/><text x="${px(xs[0])}" y="${pz(zs[0]) + 18}" text-anchor="middle">Début</text>
    ${moments.map(i => `<circle class="bn-point-moment" r="6" cx="${px(xs[i])}" cy="${pz(zs[i])}"/>`).join('')}
    ${bnReperes(moments.map(i => [px(xs[i]), pz(zs[i])])).map(g => `<text class="bn-texte-moment" x="${g.x}" y="${g.y - 12}" text-anchor="middle">${g.texte}</text>`).join('')}
    <circle class="bn-point" r="5"/></svg></div><p class="muted">Vu de dessus, nord en haut. ${e.moments.length > 1 ? 'Les ronds vides sont les moments' : 'Le rond vide est le moment'}, le point plein suit l’instant choisi.</p></figure>`;
}
function bnGraphes(e){
  const r = e.releves, v = r.kmh.map(k => UNITS.fromKmh(k)), lim = r.limite.map(l => l == null ? null : UNITS.fromKmh(l));
  const haut = Math.max(20, ...v, ...lim.filter(l => l != null));
  const bornes = l => Math.max(0.5, Math.ceil(Math.max(...l.map(Math.abs)) * 10 + 0.5) / 10);
  const lon = bornes(r.lon), lat = r.lat.map(Math.abs), freine = Math.max(0, ...r.lon.map(g => -g));
  return [
    { id: 'vitesse', titre: `Vitesse (${UNITS.sp})`, valeurs: v, limite: lim, min: 0, max: Math.ceil(haut / 10) * 10 + 5, decimales: 0, resume: `Vitesse et limitation : de ${bnNombre(Math.min(...v))} à ${bnNombre(Math.max(...v))} ${UNITS.sp}.` },
    { id: 'lon', titre: 'Accélération et freinage (g ; sous zéro, le véhicule freine)', valeurs: r.lon, min: -lon, max: lon, decimales: 1, resume: `Accélération et freinage : freinage le plus fort ${bnNombre(freine, 1)} g.` },
    { id: 'lat', titre: 'Force de côté dans les virages (g)', valeurs: lat, min: 0, max: bornes(lat), decimales: 1, resume: `Force de côté : ${bnNombre(Math.max(...lat), 1)} g au plus.` },
  ];
}
function bnRendreDetail(e){
  const r = e.releves, n = r.t.length, graphes = bnGraphes(e), zero = r.t.reduce((m, v, i) => Math.abs(v) < Math.abs(r.t[m]) ? i : m, 0);
  bnEl('bnDetailTitre').textContent = `${bnTitre(e)}, ${bnQuand(e.at)}`;
  bnEl('bnDetailCorps').innerHTML = `
    <section class="panel" aria-labelledby="bnResumeTitre"><h3 id="bnResumeTitre">Ce qui s’est passé</h3>
      <ol class="bn-moments${e.moments.length > 1 ? '' : ' bn-seul'}">${e.moments.map(m => `<li>${esc(bnPhrase(m, e.jeu))}${m.at !== e.at ? ` <span class="muted">(${bnInstant(m.at - e.at)})</span>` : ''}</li>`).join('')}</ol>${e.moments.length > 1 ? '<p class="muted">Les mêmes numéros sont sur les courbes et le tracé.</p>' : ''}
      <p class="muted">${esc([e.camion, bnTrajet(e), e.mission && e.mission.cargo].filter(Boolean).join(' · '))}</p>
      <p>${e.marque ? 'Tu as marqué ce moment : il n’est jamais effacé tout seul.' : 'L’appli a gardé ce moment toute seule. Elle l’effacera après 100 moments plus récents. Pour qu’un moment ne soit jamais effacé, marque-le pendant que tu conduis.'}</p></section>
    <section class="panel" aria-labelledby="bnCourbesTitre"><h3 id="bnCourbesTitre">Courbes et tracé</h3>
      <p class="muted">Le « g » mesure la force que subit le véhicule : plus il est grand, plus le freinage ou le virage est fort.</p>
      <div class="bn-lecture"><label for="bnInstantR">Instant, en secondes autour du moment</label>
        <input type="range" id="bnInstantR" min="0" max="${n - 1}" step="1" value="${zero}">
        <dl class="bn-valeurs"><div><dt>Instant</dt><dd data-v="t"></dd></div><div><dt>Vitesse</dt><dd data-v="kmh"></dd></div><div><dt>Limitation</dt><dd data-v="limite"></dd></div><div><dt>Accélération</dt><dd data-v="lon"></dd></div><div><dt>Force de côté</dt><dd data-v="lat"></dd></div></dl></div>
      ${graphes.map(g => bnGraphe(g, e)).join('')}${bnTrace(e)}
      <details><summary>Voir les chiffres</summary>${bnChiffres(e)}</details></section>
    <div><button type="button" class="btn danger" id="bnEffacer">Effacer ce moment</button></div>`;
  const choisir = i => {
    const t = r.t[i], texte = { t: bnInstant(t, 1), kmh: bnVitesse(r.kmh[i]), limite: r.limite[i] == null ? 'Aucune' : bnVitesse(r.limite[i]), lon: `${bnNombre(r.lon[i], 2)} g`, lat: `${bnNombre(Math.abs(r.lat[i]), 2)} g` };
    Object.entries(texte).forEach(([k, v]) => { bnEl('bnDetailCorps').querySelector(`[data-v="${k}"]`).textContent = v; });
    bnEl('bnInstantR').setAttribute('aria-valuetext', `${texte.t} : ${texte.kmh}, limitation ${texte.limite}, accélération ${texte.lon}, force de côté ${texte.lat}`);
    graphes.forEach(g => {
      const s = bnEl('bnDetailCorps').querySelector(`[data-graphe="${g.id}"]`), c = s.querySelector('.bn-curseur'), p = s.querySelector('.bn-point');
      c.setAttribute('x1', g.x(t)); c.setAttribute('x2', g.x(t)); p.setAttribute('cx', g.x(t)); p.setAttribute('cy', g.y(g.valeurs[i]));
    });
    const p = bnEl('bnDetailCorps').querySelector('[data-graphe="trace"] .bn-point');
    p.setAttribute('cx', e.trace.px(r.x[i])); p.setAttribute('cy', e.trace.pz(r.z[i]));
  };
  const curseur = bnEl('bnInstantR');
  curseur.oninput = () => choisir(+curseur.value);
  // souris : survoler une courbe choisit l'instant (le curseur ci-dessus fait la même chose au clavier)
  bnEl('bnDetailCorps').querySelectorAll('svg[data-graphe]:not([data-graphe="trace"])').forEach(s => {
    s.onpointermove = ev => {
      const b = s.getBoundingClientRect(), part = ((ev.clientX - b.left) / b.width * BN_L - BN_G) / (BN_L - BN_G - BN_D), ms = r.t[0] + Math.min(1, Math.max(0, part)) * (r.t[n - 1] - r.t[0]);
      curseur.value = r.t.reduce((m, v, i) => Math.abs(v - ms) < Math.abs(r.t[m] - ms) ? i : m, 0); choisir(+curseur.value);
    };
  });
  bnEl('bnEffacer').onclick = () => bnEffacer(e);
  choisir(zero);
}
/* Les mêmes données en tableau : un relevé toutes les 5 secondes, chaque moment et le dernier relevé */
function bnChiffres(e){
  const r = e.releves, lignes = []; let prochain = -Infinity;
  r.t.forEach((ms, i) => { if (ms >= prochain) { lignes.push(i); prochain = Math.ceil((ms + 1) / 5000) * 5000; } });
  const proche = ms => r.t.reduce((m, v, i) => Math.abs(v - ms) < Math.abs(r.t[m] - ms) ? i : m, 0);
  const choisis = [...new Set([...lignes, ...e.moments.map(m => proche(m.at - e.at)), r.t.length - 1])].sort((a, b) => a - b);
  return `<div class="fr-tab-wrap"><table class="fr-table"><caption class="sr-only">Relevés toutes les 5 secondes, à chaque moment et à la fin</caption><thead><tr><th scope="col">Instant</th><th scope="col">Vitesse</th><th scope="col">Limitation</th><th scope="col">Accélération (g)</th><th scope="col">Force de côté (g)</th></tr></thead>
    <tbody>${choisis.map(i => `<tr><th scope="row">${bnInstant(r.t[i], 1)}</th><td>${bnVitesse(r.kmh[i])}</td><td>${r.limite[i] == null ? 'Aucune' : bnVitesse(r.limite[i])}</td><td>${bnNombre(r.lon[i], 2)}</td><td>${bnNombre(Math.abs(r.lat[i]), 2)}</td></tr>`).join('')}</tbody></table></div>`;
}
async function bnEffacer(e){
  if (!await ask('Effacer ce moment ?', `${esc(bnTitre(e))}, ${esc(bnQuand(e.at))}. Ses courbes et son tracé seront perdus.`, 'Effacer')) return;
  const r = await window.tel.boite.supprimer(e.id).catch(x => ({ ok: false, error: x.message }));
  bn.ouvert = null; bnVue(); await bnCharger();
  if (!r.ok) bnEtat('bnEtat', r.error, true); else announce('Moment effacé.');
  bnEl('bnTitre').focus();
}

/* ---------- Page « Vidéo OBS » ----------
   `formulaire` : remplit aussi la connexion (à l'ouverture et après son envoi seulement, jamais pendant une saisie) */
function bnObsRendre(d, formulaire){
  bnEl('bnObsActif').checked = d.actif; bnEl('bnObsQuand').value = d.quand;
  if (formulaire) { bnEl('bnObsAdresse').value = d.adresse; bnEl('bnObsPort').value = d.port; bnEl('bnObsMdp').value = ''; }
  bnEl('bnObsMdpAide').textContent = d.motDePasse ? 'Un mot de passe est enregistré, chiffré par Windows. Laisse vide pour le garder.' : 'Chiffré par Windows sur ce PC, comme la clé Steam. Jamais affiché ensuite.';
  bnEl('bnObsOublier').classList.toggle('hidden', !d.motDePasse);
  bnEl('bnObsPremiere').classList.toggle('hidden', d.motDePasse && d.actif);
  bnEtat('bnObsDerniere', d.derniere ? `Dernier échange avec OBS (${bnQuand(d.derniere.at)}) : ${d.derniere.message}` : '', d.derniere && !d.derniere.ok);
}
const bnObsChamps = () => document.querySelectorAll('#v-boite-obs input, #v-boite-obs select, #v-boite-obs button');
async function bnObsOuvrir(){
  ['bnObsEtat', 'bnObsEtatActif', 'bnObsEtatQuand'].forEach(id => bnEtat(id, ''));
  bnObsChamps().forEach(c => { c.disabled = !bnDispo(); });
  if (!bnDispo()) { bnEtat('bnObsEtatActif', HORS_APPLI); return; }
  const r = await window.tel.boite.obsEtat().catch(e => ({ ok: false, error: e.message }));
  if (!r.ok) { bnEtat('bnObsEtatActif', r.error, true); return; }
  bnObsRendre(r.data, true);
  if (r.data.actif) bnObsConnexion('');   // l'état se revoit à chaque visite
}
async function bnObsRegler(patch, formulaire){
  const r = await window.tel.boite.obsRegler(patch).catch(e => ({ ok: false, error: e.message }));
  if (r.ok) bnObsRendre(r.data, formulaire);
  return r;
}
async function bnObsTester(){
  const r = await window.tel.boite.obsEssai().catch(e => ({ ok: false, error: e.message }));
  const actif = bnEl('bnObsActif').checked;
  if (r.ok && actif) bnEl('bnObsPremiere').classList.add('hidden');   // tout est prêt, même sans mot de passe
  return r.ok ? { ok: true, texte: `Connecté à OBS${r.data.version ? ' ' + r.data.version : ''}. ${!actif ? 'Dernière étape : active « Demander une vidéo à OBS », en haut de la page.' : r.data.tampon ? 'Le tampon de relecture tourne.' : 'Le tampon de relecture démarrera avec le jeu.'}` } : { ok: false, texte: r.error };
}
/* État de la connexion sous l'interrupteur ; abandonné si un autre message ou une autre page l'a remplacé */
async function bnObsConnexion(debut){
  const attente = `${debut}Connexion à OBS…`;
  bnEtat('bnObsEtatActif', attente);
  const t = await bnObsTester();
  if (state.view !== 'boite-obs' || bnEl('bnObsEtatActif').textContent !== attente) return;
  bnEtat('bnObsEtatActif', t.ok ? debut + t.texte : `${debut}La connexion a échoué. ${t.texte}`, !t.ok);
}
bnEl('bnObsActif').onchange = async e => {
  const on = e.target.checked, r = await bnObsRegler({ actif: on });
  if (!r.ok) { e.target.checked = !on; bnEtat('bnObsEtatActif', r.error, true); return; }
  if (!on) { bnEtat('bnObsEtatActif', 'Vidéos désactivées.'); return; }
  bnObsConnexion('Activé. ');
};
bnEl('bnObsQuand').onchange = async e => {
  const choix = e.target.value, r = await bnObsRegler({ quand: choix });
  if (!r.ok) e.target.value = choix === 'tous' ? 'marques' : 'tous';
  bnEtat('bnObsEtatQuand', r.ok ? 'Choix enregistré.' : r.error, !r.ok);
};
bnEl('bnObsForm').onsubmit = async e => {
  e.preventDefault();
  const port = bnEl('bnObsPort').value.trim(), mdp = bnEl('bnObsMdp').value;
  const patch = { adresse: bnEl('bnObsAdresse').value, port: /^\d{1,5}$/.test(port) ? +port : 0 };
  if (mdp) patch.motDePasse = mdp;
  bnEtat('bnObsEtat', 'Connexion à OBS…');
  const r = await bnObsRegler(patch, true);
  // le cœur nomme le champ refusé dans son message
  const refuse = r.ok ? null : /^Adresse/.test(r.error) ? 'bnObsAdresse' : /^Port/.test(r.error) ? 'bnObsPort' : null;
  ['bnObsAdresse', 'bnObsPort'].forEach(id => bnEl(id).removeAttribute('aria-invalid'));
  if (refuse) { bnEl(refuse).setAttribute('aria-invalid', 'true'); bnEl(refuse).focus(); }
  if (!r.ok) { bnEtat('bnObsEtat', r.error, true); return; }
  const t = await bnObsTester();
  bnEtat('bnObsEtat', (t.ok ? 'Enregistré. ' : 'Enregistré, mais la connexion a échoué. ') + t.texte, !t.ok);
  if (bnEl('bnObsActif').checked) bnEtat('bnObsEtatActif', t.texte, !t.ok);   // même réponse en haut et en bas
};
bnEl('bnObsOublier').onclick = async () => {
  const r = await bnObsRegler({ motDePasse: '' }, true);
  bnEtat('bnObsEtat', r.ok ? 'Mot de passe oublié.' : r.error, !r.ok);
  bnEl('bnObsMdp').focus();   // le bouton vient de disparaître
};

bnEl('bnMarquer').onclick = bnMarquer;
bnEl('bnRaccourcis').onclick = () => ouvrirParametres('raccourcis', 'hub');
bnEl('bnRetour').onclick = bnRetour;
bnEl('bnFiltre').onchange = e => { bn.filtre = e.target.value; bnRendreListe(); };
bnEl('bnListe').onclick = e => { const b = e.target.closest('.bn-lien'); if (b) bnDetail(b.dataset.id); };
// Nouvel enregistrement écrit par le cœur : la liste se met à jour si elle est affichée
if (bnDispo()) window.tel.boite.onEnregistrement(async id => {
  if (state.view !== 'boite-moments' || bn.ouvert) return;
  await bnCharger();
  if (/-marque$/.test(id) && bnEl('bnEtatMarque').textContent) bnEtat('bnEtatMarque', 'Le moment est dans la liste.');
});
