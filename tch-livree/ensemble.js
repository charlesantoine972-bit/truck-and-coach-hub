'use strict';
// Véhicule entier pour la vue 3D (demande de Charles, 10 décembre : « une 3D comme si c'était un véhicule que le joueur
// avait acheté en jeu ») : la configuration de série d'un concessionnaire du jeu (def/vehicle/*_dealer) assemblée
// autour du template : châssis, cabine ou caisse, vitres, intérieur, accessoires de série et roues (pneu, jante,
// moyeu, écrous). Lecture seule du jeu du joueur ; les groupes sont ceux de la vue 3D (voir enregistrer3d).
const { lireSii } = require('./sii.js');
const { poser } = require('./modele.js');

const PEINT = 1, VERRE = 4;
const DOSSIERS = ['truck_dealer', 'bus_dealer', 'trailer_dealer'];
/** Couleur d'une pièce peinte qui ne porte pas le template montré (autre pièce, accessoire à texture propre). */
const PEINTURE = [196, 200, 206];

const texte = x => (Array.isArray(x) ? texte(x[0]) : x == null ? '' : String(x));
const sansBarre = p => texte(p).replace(/^\//, '');
/** Couleur rangée dans les 24 bits hauts des drapeaux d'un groupe (0 = couleur par défaut de la vue). */
const avecCouleur = (d, [r, g, b]) => ((d & 0xff) | (Math.max(1, r) << 24 >>> 0) | (g << 16) | (b << 8)) >>> 0;
const couleurDe = d => d >>> 8;

/** Configurations de série du jeu, lues une fois : [{data, pieces: {chassis, cabin, body, interior}, addons, roues}]. */
function lireConcessions(jeu) {
  const configs = [];
  for (const dossier of DOSSIERS) {
    const base = `def/vehicle/${dossier}`;
    for (const marque of jeu.lister(base).dirs) {
      for (const f of jeu.lister(`${base}/${marque}`).files) {
        if (!f.endsWith('.sii')) continue;
        let blocs;
        try { blocs = lireSii(p => jeu.lire(p), `${base}/${marque}/${f}`); } catch { continue; }
        const parNom = new Map(blocs.map(b => [b.nom, b]));
        const tete = blocs.find(b => b.classe === 'vehicle' || b.classe === 'trailer');
        if (!tete) continue;
        const c = { data: '', pieces: {}, addons: [], roues: [] };
        for (const nom of [].concat(tete.champs.accessories || [])) {
          const b = parNom.get(texte(nom)), p = b && sansBarre(b.champs.data_path);
          if (!p) continue;
          if (b.classe === 'vehicle_wheel_accessory') c.roues.push({ p, offset: parseInt(texte(b.champs.offset), 10) || 0 });
          else if (b.classe === 'vehicle_paint_job_accessory') continue;
          else if (/\/data\.sii$/.test(p)) c.data = p;
          else {
            const m = p.match(/\/(chassis|cabin|body|interior)\/[^/]+$/);
            if (m) c.pieces[m[1]] = p; else if (/\/accessory\/[^/]+\//.test(p)) c.addons.push(p);
          }
        }
        if (c.data) configs.push(c);
      }
    }
  }
  return configs;
}

/** Assembleur pour un jeu ouvert ; `modeles` = lecteur de creerLecteurModeles(jeu, true). */
function creerAssembleur(jeu, modeles) {
  let configs = null;
  const fiches = new Map();
  const fiche = p => {
    if (!fiches.has(p)) {
      let b = null;
      try { b = lireSii(x => jeu.lire(x), p)[0] || null; } catch { /* fiche illisible */ }
      fiches.set(p, b);
    }
    return fiches.get(p);
  };
  const modeleDe = b => texte(b && (b.champs.detail_model || b.champs.model || b.champs.exterior_model));

  /** Groupes du véhicule de série autour d'une pièce principale (`gr` : {modele, variante, fiches, fenetres}, `sorte` :
   *  cabin | body | chassis). `partages` : modèles des accessoires peints avec le template (gardent la livrée).
   *  {groupes, repere, montes (modèles des accessoires de série posés)}, ou null si le jeu n'a pas de configuration de série pour ce véhicule. */
  function assembler(cat, id, gr, sorte, partages) {
    if (!configs) configs = lireConcessions(jeu);
    const data = `def/vehicle/${cat}/${id}/data.sii`;
    const siennes = configs.filter(c => c.data === data);
    if (!siennes.length) return null;
    // La configuration qui monte cette pièce, sinon la première du véhicule avec cette pièce à la place
    const c = siennes.find(x => x.pieces[sorte] && gr.fiches.has(fiche(x.pieces[sorte]) && fiche(x.pieces[sorte]).nom)) || siennes[0];
    const pieces = {};
    for (const s of ['chassis', 'cabin', 'body']) {
      if (s === sorte) { pieces[s] = { modele: gr.modele, variante: gr.variante, fenetres: gr.fenetres, template: true }; continue; }
      const b = c.pieces[s] && fiche(c.pieces[s]), m = modeleDe(b);
      if (/\.pmd$/.test(m)) pieces[s] = { modele: m, variante: texte(b.champs.variant), fenetres: texte(b.champs.windows_model) };
    }
    const locs = p => (p ? modeles.locateurs(p.modele, p.variante) : []);
    const ident = { pos: [0, 0, 0], q: [1, 0, 0, 0] };
    // Repères : cabine et châssis partagent celui du véhicule ; la caisse d'une remorque est posée sur le point « body » du châssis.
    const T = { chassis: ident, cabin: ident, body: locs(pieces.chassis).find(l => l.nom === 'body') || ident };
    const interieur = c.pieces.interior && fiche(c.pieces.interior);
    const pInt = locs(pieces.cabin).find(l => l.nom === 'interior');
    if (/\.pmd$/.test(modeleDe(interieur)) && pInt) {
      pieces.interior = { modele: modeleDe(interieur), variante: texte(interieur.champs.variant) };
      T.interior = pInt;
    }
    // Point d'attache dans le repère du véhicule : celui de la pièce, déplacé par le repère de la pièce
    const monde = (l, t) => t === ident ? l : composer(t, l);
    const groupes = [];
    const ajouter = (gs, t, garderPeint, miroir = false) => {
      for (const g of gs) {
        let d = g.drapeaux;
        if ((d & PEINT) && !garderPeint) { d = (d & ~PEINT) >>> 0; if (!couleurDe(d)) d = avecCouleur(d, PEINTURE); }
        groupes.push({ ...(t === ident && !miroir ? g : poser(g, t, miroir)), drapeaux: d });
      }
    };
    for (const s of ['chassis', 'cabin', 'body', 'interior']) {
      const p = pieces[s];
      if (!p) continue;
      ajouter(modeles.groupes(p.modele, p.variante), T[s], !!p.template);
      if (/\.pmd$/.test(p.fenetres || '')) ajouter(modeles.groupes(p.fenetres, '').filter(x => x.drapeaux & VERRE), T[s], false);
    }
    // Accessoires de série : posés sur le point d'attache de leur type (cabine, châssis, caisse ou intérieur)
    const montes = new Set();
    for (const a of c.addons) {
      const type = a.match(/\/accessory\/([^/]+)\//)[1], b = fiche(a), m = modeleDe(b);
      if (!/\.pmd$/.test(m)) continue;
      let ls = [];
      for (const s of ['cabin', 'chassis', 'body', 'interior']) {
        if (!pieces[s]) continue;
        ls = locs(pieces[s]).filter(l => l.nom === type).map(l => monde(l, T[s]));
        if (ls.length) break;
      }
      const gs = modeles.groupes(m, texte(b.champs.variant)), garder = partages.has(m.replace(/^\//, ''));
      if (ls.length) montes.add(m.replace(/^\//, ''));
      for (const l of ls) ajouter(gs, l, garder, l.pos[0] * ls[0].pos[0] < 0);
    }
    // Roues : pour chaque point « wheel_<essieu>_<n> » du châssis, le pneu, la jante, le moyeu et les écrous de série
    // de ce type d'essieu (f, r, a, b…) dont le décalage est le plus grand sans dépasser n (remorques : 0, 2, 4…).
    const roues = c.roues.map(r => {
      const m = r.p.match(/(?:^|\/)([a-z])_(tire|disc|hub|nuts|rim|cover|wheel)\/[^/]+$/);
      return m && { essieu: m[1], sorte: m[2], offset: r.offset, modele: modeleDe(fiche(r.p)) };
    }).filter(r => r && /\.pmd$/.test(r.modele));
    for (const l of locs(pieces.chassis)) {
      const m = l.nom.match(/^wheel_([a-z])_(\d+)/);
      if (!m) continue;
      const n = +m[2], parSorte = new Map();
      for (const r of roues) if (r.essieu === m[1] && r.offset <= n && (!parSorte.has(r.sorte) || parSorte.get(r.sorte).offset < r.offset)) parSorte.set(r.sorte, r);
      // Les modèles de roue ont leur face extérieure (jante, moyeu) vers -x (vérifié sur le FH6) : retournés quand
      // elle regarderait vers l'intérieur du véhicule
      const versX = tourner(l.q, [-1, 0, 0])[0], miroir = Math.sign(versX) !== Math.sign(l.pos[0]) && l.pos[0] !== 0;
      for (const r of parSorte.values()) ajouter(modeles.groupes(r.modele, ''), l, false, miroir);
    }
    // repere : où la pièce du template est posée (null si elle est déjà dans le repère du véhicule)
    return { groupes, repere: T[sorte] === ident ? null : T[sorte], montes };
  }
  return assembler;
}

/** Rotation d'un vecteur par un quaternion (w, x, y, z). */
function tourner([w, x, y, z], [a, b, c]) {
  const n = Math.hypot(w, x, y, z) || 1;
  [w, x, y, z] = [w / n, x / n, y / n, z / n];
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + (y * tz - z * ty), b + w * ty + (z * tx - x * tz), c + w * tz + (x * ty - y * tx)];
}
/** Point d'attache `l` (dans le repère d'une pièce) exprimé dans le repère du véhicule, la pièce étant posée sur `t`. */
function composer(t, l) {
  const [w1, x1, y1, z1] = t.q, [w2, x2, y2, z2] = l.q, p = tourner(t.q, l.pos);
  return {
    nom: l.nom,
    pos: [p[0] + t.pos[0], p[1] + t.pos[1], p[2] + t.pos[2]],
    q: [w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2, w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2],
  };
}

module.exports = { creerAssembleur, lireConcessions, composer, tourner, avecCouleur };
