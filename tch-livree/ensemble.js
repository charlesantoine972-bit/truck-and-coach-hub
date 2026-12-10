'use strict';
// Véhicule entier pour la vue 3D (demandes de Charles, 10 décembre : « une 3D comme si c'était un véhicule que le joueur
// avait acheté en jeu », puis « sélection véhicule […] selon le véhicule que tu choisis, tu as plus ou moins d'options »).
// tch-livree écrit, une fois par véhicule, son catalogue (châssis, cabines ou caisses, intérieurs, accessoires et roues
// des configurations de série des concessionnaires du jeu, def/vehicle/*_dealer) et le modèle 3D de chaque pièce dans
// son propre repère, avec ses points d'attache ; l'appli assemble la configuration choisie (voir
// app/fonctionnalites/livree/config3d.js). Lecture seule du jeu du joueur.
const fs = require('fs');
const path = require('path');
const { lireSii } = require('./sii.js');
const { ouvrirTextures, texture3d } = require('./textures.js');

const VERRE = 4;
const DOSSIERS = ['truck_dealer', 'bus_dealer', 'trailer_dealer'];
/** Version du fichier catalogue (« TCH3 », version 3, puis le JSON en UTF-8). */
const CATALOGUE = 3;

const texte = x => (Array.isArray(x) ? texte(x[0]) : x == null ? '' : String(x));
const liste = x => (Array.isArray(x) ? x : x == null ? [] : [x]).map(texte);
const sansBarre = p => texte(p).replace(/^\//, '');
/** Couleur rangée dans les 24 bits hauts des drapeaux d'un groupe (0 = couleur par défaut de la vue). */
const avecCouleur = (d, [r, g, b]) => ((d & 0xff) | (Math.max(1, r) << 24 >>> 0) | (g << 16) | (b << 8)) >>> 0;
const arrondi = x => Math.round(x * 1e4) / 1e4;

/** Configurations de série du jeu, lues une fois : [{fichier, data, pieces: {chassis, cabin, body, interior}, addons, roues}]. */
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
        const c = { fichier: f.replace(/\.sii$/, ''), data: '', pieces: {}, addons: [], roues: [] };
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

/** Écrivain de catalogues pour un jeu ouvert ; `modeles` = lecteur de creerLecteurModeles(jeu, true) ;
 *  `enregistrer3d(racine, fichier, groupes)` écrit un modèle .tch3d (voir gabarits.js). */
function creerCatalogue(jeu, modeles, enregistrer3d) {
  let configs = null, textures = null;
  const fiches = new Map();
  /** Premier bloc d'une fiche .sii (chemin sans « / » de tête), ou null. */
  const fiche = p => {
    p = sansBarre(p);
    if (!fiches.has(p)) {
      let b = null;
      try { b = lireSii(x => jeu.lire(x), p)[0] || null; } catch { /* fiche illisible */ }
      fiches.set(p, b);
    }
    return fiches.get(p);
  };
  const modeleDe = b => texte(b && (b.champs.detail_model || b.champs.model || b.champs.exterior_model));

  /** Écrit `<dossier>/3d/vehicule.tch3d` (catalogue) et `<dossier>/3d/m<n>.tch3d` (une pièce chacun).
   *  `templates` : unité (« l2h2.volvo.fh_2024.cabin ») ou accessoire court (« sunshld.dual ») → PNG relatif ;
   *  `partages` : unité → accessoires courts peints avec son template. Renvoie le chemin relatif du catalogue, ou null. */
  function ecrire({ cat, id, racine, dossier, tr, templates, partages }) {
    if (!configs) configs = lireConcessions(jeu);
    const base = `def/vehicle/${cat}/${id}`;
    const rel = path.relative(racine, dossier).split(path.sep).join('/');
    const fichiersModeles = [], indexModeles = new Map(), fichiersTextures = [], indexTextures = new Map();
    // Textures du jeu (vraies textures, réduites à 512 px) : écrites une fois par véhicule, « 3d/t<n>.tch3d »
    const indexTexture = chemin => {
      if (!indexTextures.has(chemin)) {
        if (!textures && jeu.dossier) { try { textures = ouvrirTextures(jeu.dossier); } catch { textures = { lire: () => null }; } }
        const t = textures && textures.lire(chemin), f = `${rel}/3d/t${fichiersTextures.length}.tch3d`;
        if (t) {
          const cible = path.resolve(racine, f);
          fs.mkdirSync(path.dirname(cible), { recursive: true });
          fs.writeFileSync(cible, texture3d(t));
          indexTextures.set(chemin, fichiersTextures.length);
          fichiersTextures.push(f);
        } else indexTextures.set(chemin, -1);
      }
      return indexTextures.get(chemin);
    };
    /** Index d'un modèle (écrit une seule fois), -1 s'il est vide ou illisible. `verre` : seulement ses vitres.
     *  Un modèle sans pièce visible mais avec des points d'attache (châssis d'un car : roues) garde ses points, sans fichier (f: null). */
    const modele = (pmd, variante = '', verre = false) => {
      pmd = sansBarre(pmd);
      if (!/\.pmd$/.test(pmd)) return -1;
      const cle = `${pmd}|${variante}|${verre}`;
      if (!indexModeles.has(cle)) {
        let groupes = modeles.groupes(pmd, variante);
        if (verre) groupes = groupes.filter(g => g.drapeaux & VERRE);
        const f = `${rel}/3d/m${fichiersModeles.length}.tch3d`;
        const l = modeles.locateurs(pmd, variante).map(x => [x.nom, ...x.pos.map(arrondi), ...x.q.map(arrondi)]);
        const ecrit = groupes.length && enregistrer3d(racine, path.join(racine, f), groupes, indexTexture);
        if (ecrit || (!verre && l.length)) {
          indexModeles.set(cle, fichiersModeles.length);
          fichiersModeles.push({ f: ecrit ? f : null, l });
        } else indexModeles.set(cle, -1);
      }
      return indexModeles.get(cle);
    };
    /** Unités d'une sorte de pièce principale, avec le fichier qui les décrit. */
    const unites = sorte => {
      const r = [];
      for (const f of jeu.lister(`${base}/${sorte}`).files) {
        if (!f.endsWith('.sii')) continue;
        const p = `${base}/${sorte}/${f}`;
        let blocs = [];
        try { blocs = lireSii(x => jeu.lire(x), p); } catch { /* fiche illisible */ }
        // Portes d'un car : un modèle animé à part (vehicle_animation_data « entrance_doors »), décrit dans le même fichier
        const portes = blocs.find(b => b.classe === 'vehicle_animation_data' && texte(b.champs.type) === 'entrance_doors');
        for (const b of blocs) if (b.classe.startsWith('accessory_')) { if (!fiches.has(p)) fiches.set(p, b); r.push({ p, b, portes: portes ? texte(portes.champs.model) : '' }); }
      }
      return r;
    };
    const parFichier = new Map();
    const piece = (sorte, { p, b, portes }) => {
      // detail : nom court du modèle (et sa variante), pour distinguer deux pièces du même nom (ex. châssis porte-conteneurs)
      const v = texte(b.champs.variant), detail = path.posix.basename(modeleDe(b)).replace(/\.pmd$/i, '') + (v && v.toLowerCase() !== 'default' ? `, ${v}` : '');
      const e = { id: b.nom, nom: tr(b.champs.name || b.nom), detail, m: modele(modeleDe(b), v), pour: liste(b.champs.suitable_for),
        defauts: liste(b.champs.defaults).map(sansBarre), template: templates.get(b.nom) || null, partages: partages.get(b.nom) || [] };
      if (sorte === 'cabin') { e.fen = modele(texte(b.champs.windows_model), '', true); e.portes = modele(portes); }
      parFichier.set(p, e.id);
      return e;
    };
    const chassis = unites('chassis').map(u => piece('chassis', u)).filter(e => e.m >= 0);
    const sorteHaut = jeu.lister(`${base}/cabin`).files.length ? 'cabin' : jeu.lister(`${base}/body`).files.length ? 'body' : null;
    const hauts = sorteHaut ? unites(sorteHaut).map(u => piece(sorteHaut, u)).filter(e => e.m >= 0) : [];
    if (!chassis.length && !hauts.length) {
      // Pas de catalogue : un ancien, d'une préparation précédente, ne doit pas être relu
      fs.rmSync(path.resolve(racine, `${rel}/3d/vehicule.tch3d`), { force: true });
      return null;
    }

    const interieurs = new Map(), accessoires = new Map();
    const interieur = p => {
      p = sansBarre(p);
      if (!interieurs.has(p)) { const b = fiche(p); interieurs.set(p, b ? { id: p, nom: tr(b.champs.name || b.nom), m: modele(modeleDe(b), texte(b.champs.variant)) } : null); }
      return interieurs.get(p) && interieurs.get(p).m >= 0 ? p : null;
    };
    /** Accessoire posé (« type.nom », comme les templates), à partir du fichier qui le décrit. */
    const accessoireBloc = (type, b) => {
      const court = `${type}.${b.nom.split('.')[0]}`;
      if (!accessoires.has(court)) {
        const m = modele(modeleDe(b), texte(b.champs.variant));
        // usine : pièce d'origine du constructeur (part_type « factory »), pour remplacer une pièce de série qui ne va pas
        // cle : nom non traduit (« @@f_intake_cab_stock@@ » = pièce d'origine) ; force / defauts (champs overrides / defaults du
        // jeu) : accessoires que celui-ci impose ou pose par défaut (ex. la grille d'origine de la cabine impose celle du châssis)
        accessoires.set(court, m < 0 ? null : { id: court, type, nom: tr(b.champs.name || court), m, pour: liste(b.champs.suitable_for), template: templates.get(court) || null,
          usine: texte(b.champs.part_type) === 'factory', cle: texte(b.champs.name), _force: liste(b.champs.overrides), _defauts: liste(b.champs.defaults) });
      }
      return accessoires.get(court) ? court : null;
    };
    const accessoire = p => {
      const t = sansBarre(p).match(/\/accessory\/([^/]+)\//), b = t && fiche(p);
      return b ? accessoireBloc(t[1], b) : null;
    };
    // Tous les accessoires du véhicule, pour les choisir un par un (demande de Charles : « Accessoires un par un ») ;
    // ceux réservés à une livrée du jeu (suitable_for « …paint_job ») viennent avec elle et ne sont pas proposés
    for (const type of jeu.lister(`${base}/accessory`).dirs) {
      for (const f of jeu.lister(`${base}/accessory/${type}`).files) {
        if (!f.endsWith('.sii')) continue;
        let blocs = [];
        try { blocs = lireSii(x => jeu.lire(x), `${base}/accessory/${type}/${f}`); } catch { /* fiche illisible */ }
        for (const b of blocs) if (b.classe.startsWith('accessory_') && !liste(b.champs.suitable_for).some(s => s.endsWith('.paint_job'))) accessoireBloc(type, b);
      }
    }
    const unique = l => [...new Set(l.filter(Boolean))];
    // Liens entre accessoires, une fois tous connus (un lien peut viser un accessoire lu plus loin)
    for (const a of [...accessoires.values()]) {
      if (!a) continue;
      a.force = unique(a._force.map(accessoire)); a.defauts = unique(a._defauts.map(accessoire));
      delete a._force; delete a._defauts;
    }
    const roue = r => {
      const t = r.p.match(/(?:^|\/)([a-z])_(tire|disc|hub|nuts|rim|cover|wheel)\/[^/]+$/), m = t ? modele(modeleDe(fiche(r.p))) : -1;
      return m < 0 ? null : { essieu: t[1], sorte: t[2], offset: r.offset, m };
    };
    // Défauts des pièces principales : intérieur et accessoires de la fiche (servent quand aucune configuration de série ne convient)
    for (const e of [...chassis, ...hauts]) {
      e.interieur = e.defauts.map(p => (/\/interior\//.test(p) ? interieur(p) : null)).find(Boolean) || null;
      e.acc = unique(e.defauts.map(p => (/\/accessory\//.test(p) ? accessoire(p) : null)));
      delete e.defauts;
    }
    const series = configs.filter(c => c.data === `${base}/data.sii`).map(c => ({
      nom: c.fichier,
      chassis: c.pieces.chassis ? parFichier.get(c.pieces.chassis) || null : null,
      haut: sorteHaut && c.pieces[sorteHaut] ? parFichier.get(c.pieces[sorteHaut]) || null : null,
      interieur: c.pieces.interior ? interieur(c.pieces.interior) : null,
      acc: unique(c.addons.map(accessoire)),
      roues: c.roues.map(roue).filter(Boolean),
    }));
    const cat3d = { version: 1, sorteHaut, modeles: fichiersModeles, textures: fichiersTextures, chassis, hauts, interieurs: [...interieurs.values()].filter(e => e && e.m >= 0),
      accessoires: [...accessoires.values()].filter(Boolean), series };
    // Noms des emplacements donnés par le jeu (locale : la clé est le code, « f_intake_cab » = « Calandres »)
    cat3d.emplacements = Object.fromEntries([...new Set(cat3d.accessoires.map(a => a.type))].map(t => [t, tr(`@@${t}@@`)]).filter(([t, n]) => n && n !== t));
    const json = Buffer.from(JSON.stringify(cat3d), 'utf8'), b = Buffer.alloc(8);
    b.write('TCH3', 0, 'latin1'); b.writeUInt32LE(CATALOGUE, 4);
    const f = `${rel}/3d/vehicule.tch3d`, cible = path.resolve(racine, f);
    if (!cible.startsWith(path.resolve(racine) + path.sep)) throw new Error(`chemin refusé : ${f}`);
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, Buffer.concat([b, json]));
    return f;
  };
  ecrire.fermer = () => { if (textures && textures.fermer) textures.fermer(); textures = null; };
  return ecrire;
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

module.exports = { creerCatalogue, lireConcessions, composer, tourner, avecCouleur };
