/* Espace du jeu → VTC → Fiche chauffeur (lot 11 de la 1.2, demande de Charles : une sorte de « CV » pour
   candidater à une VTC). Km chargés et à vide, livraisons, note moyenne (la note A à E du débrief), régularité.
   Seulement l'historique réel de l'appli : snapshot().totals et journal() (300 dernières missions, jours roulés).
   Marquée « Déclaratif » : sans serveur, la VTC ne peut pas vérifier ces chiffres.
   Export : image dessinée ici (canvas, couleurs du thème), PNG ou PDF (une page A4 avec l'image), enregistrée par
   vtc.exporterFiche (Rust vérifie la signature du fichier et demande où l'enregistrer).
   Fonctions pures testées dans tests/vtc.test.js : vtcFiche, vtcPdf. */

const vtcNb = v => (typeof v === 'number' && Number.isFinite(v)) ? v : 0;
const vtcLettre = p => p >= 90 ? 'A' : p >= 75 ? 'B' : p >= 60 ? 'C' : p >= 40 ? 'D' : 'E';
const vtcCleJour = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const vtcJourDecale = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Chiffres de la fiche. `days` : { 'AAAA-MM-JJ': {loaded, empty} } ; `jobs` : missions du journal. */
function vtcFiche(totals, jobs, days, maintenant = Date.now()){
  const t = totals || {};
  const points = (jobs || []).filter(j => j && j.status === 'livrée').map(j => debriefMission(j)).filter(Boolean).map(d => d.points);
  const moyenne = points.length ? Math.round(points.reduce((a, b) => a + b, 0) / points.length) : null;
  const actifs = new Set(Object.entries(days || {}).filter(([, v]) => v && vtcNb(v.loaded) + vtcNb(v.empty) > 0).map(([k]) => k));
  const auj = new Date(maintenant);
  let jours30 = 0;
  for (let i = 0; i < 30; i++) if (actifs.has(vtcCleJour(vtcJourDecale(auj, -i)))) jours30++;
  const lundi = vtcJourDecale(auj, -((auj.getDay() + 6) % 7));
  let semaines8 = 0;
  for (let s = 0; s < 8; s++) {
    for (let i = 0; i < 7; i++) if (actifs.has(vtcCleJour(vtcJourDecale(lundi, i - 7 * s)))) { semaines8++; break; }
  }
  const f = { kmCharges: vtcNb(t.loaded), kmVide: vtcNb(t.empty), livraisons: vtcNb(t.deliveries), notees: points.length, moyenne,
    lettre: moyenne == null ? null : vtcLettre(moyenne), jours30, semaines8, depuis: [...actifs].sort()[0] || null };
  f.vide = !f.livraisons && !f.kmCharges && !f.kmVide;
  return f;
}

/** Lignes de la fiche : [libellé, valeur, précision]. Même contenu à l'écran et dans l'export. */
function vtcFicheLignes(f){
  return [
    ['Km chargés', km(f.kmCharges), 'avec une remorque ou des passagers'],
    ['Km à vide', km(f.kmVide), 'sans chargement'],
    ['Livraisons', fmt(f.livraisons), 'missions livrées'],
    ['Note moyenne', f.moyenne == null ? '—' : `${f.lettre} (${f.moyenne}/100)`, f.notees ? `sur ${fmt(f.notees)} livraison${f.notees > 1 ? 's' : ''} récente${f.notees > 1 ? 's' : ''}` : 'aucune livraison notée'],
    ['Régularité', `${f.jours30} jour${f.jours30 > 1 ? 's' : ''} sur 30`, 'jours roulés sur les 30 derniers jours'],
    ['Semaines actives', `${f.semaines8} sur 8`, 'au moins un jour roulé']
  ];
}
const vtcDateLongue = cle => cle ? new Date(cle + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

let vtcFicheCourante = null;
/** Message dans une zone role="status", relu même s'il est identique au précédent. */
function vtcDire(el, t){ el.textContent = ''; requestAnimationFrame(() => { el.textContent = t; }); }

const vtcExportPossible = ok => { document.getElementById('vtcFichePng').disabled = !ok; document.getElementById('vtcFichePdf').disabled = !ok; };
async function renderVtcFiche(){
  const corps = document.getElementById('vtcFicheCorps'), msg = document.getElementById('vtcFicheMsg');
  msg.textContent = '';
  vtcExportPossible(false);
  if (!window.tel || !window.tel.journal) { corps.innerHTML = '<p class="muted">Disponible dans l’application installée.</p>'; return; }
  let sn = {}, jr = {}, reg = {};
  try { [sn, jr, reg] = await Promise.all([window.tel.snapshot(), window.tel.journal(), window.tel.getSettings()]); } catch { corps.innerHTML = '<p class="muted">Historique illisible pour le moment.</p>'; return; }
  const f = vtcFiche(sn && sn.totals, jr && jr.jobs, jr && jr.days);
  f.pseudo = String((reg && reg.pseudo) || '').trim();
  vtcFicheCourante = f;
  const depuis = vtcDateLongue(f.depuis);
  corps.innerHTML = `<article class="panel vtc-fiche" aria-labelledby="vtcFicheNom">
      <div class="vtc-fiche-tete"><div><h2 id="vtcFicheNom">${escM(f.pseudo || 'Chauffeur')}</h2>
        <p class="muted">Fiche chauffeur · Truck &amp; Coach Hub</p></div><span class="vtc-declaratif">Déclaratif</span></div>
      ${f.vide ? '<p class="muted">Aucun trajet enregistré pour l’instant. Roule avec le jeu connecté : la fiche se remplit toute seule.</p>'
        : `<div class="kpis">${vtcFicheLignes(f).map(([l, v, p]) => kpi(`${l}<br><span class="t-meta">${escM(p)}</span>`, escM(v))).join('')}</div>`}
      <p class="muted">${depuis ? `Relevé par l’appli sur ce PC depuis le ${escM(depuis)}. ` : ''}Déclaratif : sans serveur, la VTC ne peut pas vérifier ces chiffres.${f.pseudo ? '' : ' Ton pseudo se règle dans Paramètres du jeu → Conduite.'}</p>
    </article>`;
  vtcExportPossible(!f.vide);
}

/* ---------- Export ---------- */
/** Image de la fiche (1200 × 675), aux couleurs du thème courant. */
function vtcDessiner(f){
  const cs = getComputedStyle(document.documentElement), c = n => cs.getPropertyValue(n).trim();
  const police = getComputedStyle(document.body).fontFamily;
  const W = 1200, H = 675, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = c('--bg'); g.fillRect(0, 0, W, H);
  g.fillStyle = c('--panel'); g.strokeStyle = c('--line'); g.lineWidth = 2;
  g.beginPath(); g.roundRect(32, 32, W - 64, H - 64, 16); g.fill(); g.stroke();
  const texte = (t, x, y, taille, couleur, poids = 400, align = 'left') => { g.font = `${poids} ${taille}px ${police}`; g.fillStyle = c(couleur); g.textAlign = align; g.fillText(t, x, y); };
  texte(f.pseudo || 'Chauffeur', 80, 122, 46, '--text', 600);
  texte('Fiche chauffeur · Truck & Coach Hub', 80, 162, 22, '--muted');
  g.font = `600 22px ${police}`;
  const lb = g.measureText('Déclaratif').width + 36;
  g.strokeStyle = c('--ctl'); g.beginPath(); g.roundRect(W - 80 - lb, 92, lb, 44, 22); g.stroke();
  texte('Déclaratif', W - 80 - lb / 2, 122, 22, '--text', 600, 'center');
  vtcFicheLignes(f).forEach(([l, v, p], i) => {
    const x = 80 + (i % 3) * 360, y = 250 + Math.floor(i / 3) * 170;
    texte(l, x, y, 22, '--muted');
    texte(v, x, y + 50, 40, '--text', 600);
    texte(p, x, y + 84, 18, '--muted');
  });
  const depuis = vtcDateLongue(f.depuis);
  texte(`${depuis ? `Relevé sur ce PC depuis le ${depuis}. ` : ''}Déclaratif : chiffres non vérifiés par un serveur. Exportée le ${new Date().toLocaleDateString('fr-FR')}.`, 80, H - 72, 18, '--muted');
  return cv;
}

const vtcOctets = url => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), ch => ch.charCodeAt(0));
function vtcBase64(o){ let s = ''; for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000)); return btoa(s); }

/** PDF d'une page A4 paysage contenant l'image JPEG (largeur w, hauteur h), centrée avec 36 pt de marge. */
function vtcPdf(jpeg, w, h){
  const PW = 842, PH = 595, k = Math.min((PW - 72) / w, (PH - 72) / h);
  const r = x => +x.toFixed(2), iw = r(w * k), ih = r(h * k);
  const enc = s => Uint8Array.from(s, ch => ch.charCodeAt(0) & 255);
  const joindre = l => { const o = new Uint8Array(l.reduce((a, p) => a + p.length, 0)); let i = 0; for (const p of l) { o.set(p, i); i += p.length; } return o; };
  const dessin = `q ${iw} 0 0 ${ih} ${r((PW - iw) / 2)} ${r((PH - ih) / 2)} cm /Im0 Do Q`;
  const objets = [
    enc('<< /Type /Catalog /Pages 2 0 R >>'),
    enc('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`),
    joindre([enc(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, enc('\nendstream')]),
    enc(`<< /Length ${dessin.length} >>\nstream\n${dessin}\nendstream`),
    enc('<< /Title (Fiche chauffeur) /Producer (Truck & Coach Hub Diamond) >>')
  ];
  const parts = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], positions = [];
  let n = parts[0].length;
  objets.forEach((o, i) => { const p = joindre([enc(`${i + 1} 0 obj\n`), o, enc('\nendobj\n')]); positions.push(n); parts.push(p); n += p.length; });
  parts.push(enc(`xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}`
    + `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${n}\n%%EOF\n`));
  return joindre(parts);
}

async function vtcExporterFiche(format){
  const msg = document.getElementById('vtcFicheMsg');
  if (!vtcFicheCourante || vtcFicheCourante.vide || !window.tel || !window.tel.vtc) return;
  vtcDire(msg, 'Préparation de la fiche…');
  try {
    await document.fonts.ready;   // Mona Sans chargée avant de dessiner l'image
    const cv = vtcDessiner(vtcFicheCourante);
    const octets = format === 'pdf' ? vtcPdf(vtcOctets(cv.toDataURL('image/jpeg', 0.92)), cv.width, cv.height) : vtcOctets(cv.toDataURL('image/png'));
    const r = await window.tel.vtc.exporterFiche(format, vtcBase64(octets));
    vtcDire(msg, !r.ok ? r.error : r.data ? `Fiche enregistrée : ${r.data.fichier}.` : 'Export annulé : rien n’a été enregistré.');
  } catch { vtcDire(msg, 'Export impossible : la fiche n’a pas pu être dessinée.'); }
}
