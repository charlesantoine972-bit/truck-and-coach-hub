#!/usr/bin/env node
'use strict';
// TCH Livrée — templates de livrée tirés de l'installation du joueur (ETS2 / ATS).
// Lecture seule des archives du jeu ; écrit seulement des PNG (et, avec --3d, leur modèle .tch3d) sous le dossier de sortie demandé.
//
//   node tch-livree/gabarits.js <dossier du jeu> <dossier de sortie> [--vehicule volvo.fh_2024] [--taille 4096] [--langue fr_fr] [--json] [--3d]
//   node tch-livree/gabarits.js <dossier du jeu> --liste [--langue fr_fr] [--json]
//
// --json : une ligne JSON par message sur la sortie standard (pour Truck & Coach Hub, qui lance ce programme à part) :
//   {type:'liste', vehicules:[{categorie, id, nom}]}                  (avec --liste)
//   {type:'debut', vehicules}                                         (nombre de véhicules à traiter)
//   {type:'vehicule', categorie, id, nom, prevus}                     (début d'un véhicule ; prevus = templates au plus)
//   {type:'template', id, sorte:'cabine'|'accessoire', nom, fichier, modele3d?, fiches?, acc?}  (relatifs au dossier de sortie, séparateur / ;
//                                                                     modele3d avec --3d : modèle de la vue 3D, voir enregistrer3d ;
//                                                                     fiches : unités de la pièce (« l2h2.volvo.fh_2024.cabin »), pour le suitable_for
//                                                                     d'une livrée ; acc : accessoire à texture propre (« sunshld.dual »), pour son acc_list)
//   {type:'erreur', id?, message}                                     (avec id : ce véhicule est passé, les autres continuent)
//   {type:'fin', total, erreurs, code}
//
// Pour chaque véhicule (camions, cars, remorques à soi) :
//  - un PNG par cabine (ou caisse / châssis de remorque) : pièces peintes en noir,
//    accessoires qui partagent sa texture de peinture en bleu ;
//  - un PNG par accessoire qui a sa propre texture de peinture (dossier « Accessoires »).
// Codes de sortie : 0 = au moins un template écrit, 1 = rien écrit ou erreurs, 2 = mauvais arguments.
const fs = require('fs');
const path = require('path');
const { openArchive } = require('../tch-map/lecteur/archive.js');
const { lirePmd, lirePmg, trianglesUv, maillage, poser } = require('./modele.js');
const { creerCatalogue, avecCouleur } = require('./ensemble.js');
const { lireSii } = require('./sii.js');
const { png } = require('./png.js');
const { toile, remplir, tracer } = require('./dessin.js');

const VOILE = [10, 10, 10, 13];
const TRAIT = [0, 0, 0, 255];
const TRAIT_ACCESSOIRE = [30, 100, 220, 255];
const CATEGORIES = [['truck', 'Camions'], ['bus', 'Cars'], ['trailer_owned', 'Remorques']];
const PRINCIPAUX = ['cabin', 'body', 'chassis'];
const OPTIONS = new Set(['vehicule', 'taille', 'langue']);
const DRAPEAUX = new Set(['json', 'liste', '3d']);
/** Taille maximale d'un modèle 3D écrit (au-delà, pas de vue 3D pour ce template). */
const MAX_3D = 64 * 1024 * 1024;
/** Drapeaux d'un groupe de la vue 3D. */
const PEINT = 1, ACCESSOIRE = 2, VERRE = 4, DECOUPE = 8;
const PROFONDEUR_MAX = 6;

/** Valeur SII en liste (un champ peut être écrit seul ou en tableau). */
const liste = x => (Array.isArray(x) ? x : x == null ? [] : [x]);
/** Valeur SII en texte (un tableau inattendu donne son premier élément). */
const texte = x => (Array.isArray(x) ? texte(x[0]) : x == null ? '' : String(x));
/** Nom de dossier d'archive utilisable (ni vide, ni . / ..). */
const sousDossier = d => d && d !== '.' && d !== '..' && !/[\\/]/.test(d);

/** Archives du jeu, la dernière ouverte l'emporte (comme le jeu : les DLC après la base). */
function ouvrirJeu(dossier) {
  const noms = fs.readdirSync(dossier).filter(f => f.toLowerCase().endsWith('.scs'));
  noms.sort((a, b) => (a.startsWith('dlc_') - b.startsWith('dlc_')) || a.localeCompare(b));
  const archives = [];
  for (const n of noms) { try { archives.push(openArchive(path.join(dossier, n))); } catch { /* archive illisible : ignorée */ } }
  const essai = (f, defaut) => { try { return f(); } catch { return defaut; } };
  return {
    dossier,
    nombre: archives.length,
    lire(p) { for (let i = archives.length - 1; i >= 0; i--) { const b = essai(() => archives[i].read(p), null); if (b) return b; } return null; },
    lister(p) {
      const dirs = new Set(), files = new Set();
      for (const a of archives) { const l = essai(() => a.list(p), null); if (l) { l.dirs.forEach(d => dirs.add(d)); l.files.forEach(f => files.add(f)); } }
      return { dirs: [...dirs].filter(sousDossier).sort(), files: [...files].filter(sousDossier).sort() };
    },
    fermer() { archives.forEach(a => a.close()); },
  };
}

function traductions(jeu, langue) {
  const t = new Map();
  for (const f of jeu.lister(`locale/${langue}`).files) {
    if (!/^local.*\.sii$/.test(f)) continue;
    for (const b of lireSii(p => jeu.lire(p), `locale/${langue}/${f}`)) {
      const k = liste(b.champs.key), v = liste(b.champs.val);
      k.forEach((cle, i) => { if (v[i] !== undefined) t.set(cle, v[i]); });
    }
  }
  return s => texte(s).replace(/@@([\w.]+)@@/g, (_, k) => t.get(k) ?? k);
}

const RESERVES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
/** Nom de fichier ou de dossier sûr sous Windows, tiré de données du jeu (ou d'un mod). */
function nomFichier(s) {
  let n = texte(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 120);
  if (!n) n = '_';
  if (RESERVES.test(n)) n = `_${n}`;
  return n;
}
/** Nom court d'un modèle (« cab_121h4 »), sûr comme morceau de nom de fichier. */
const nomModele = m => nomFichier(texte(m).split(/[\\/]/).pop().replace(/\.pmd$/i, ''));

/** Couleur simple d'une pièce non peinte, pour la vue 3D (en attendant les vraies textures du jeu) : tirée de l'effet
 *  et de la texture nommés dans son matériau ; null = couleur par défaut de la vue. */
function couleurMatiere(jeu, couleursLues, mat, effetNom, pmd) {
  if (!couleursLues.has(mat)) {
    const t = ((mat && jeu.lire(mat)) || Buffer.alloc(0)).toString('latin1');
    const source = ((t.match(/source\s*:\s*"([^"]+)"/) || [])[1] || '').toLowerCase();
    const dif = (t.match(/diffuse\s*:\s*\{\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/) || []).slice(1).map(Number);
    const sombre = dif.length === 3 && (dif[0] + dif[1] + dif[2]) / 3 < 0.3;
    let c = null;
    if (/glass/.test(effetNom)) c = null;
    else if (/lamp|light/.test(effetNom)) c = [236, 234, 222];                     // feux
    else if (/tire|tyre|rubber|pneu/.test(source + pmd)) c = [34, 35, 38];          // pneus, caoutchouc
    else if (/chrom|metal_shiny|polish/.test(source + mat)) c = [168, 174, 182];    // chromes
    else if (/interior/.test(pmd)) c = sombre ? [44, 46, 50] : [92, 95, 100];       // intérieur
    else if (sombre || /black|plastic_dark/.test(source)) c = [62, 65, 70];         // plastiques noirs
    couleursLues.set(mat, c);
  }
  return couleursLues.get(mat);
}

/** `avec3d` : garde aussi la géométrie (groupes de la vue 3D) ; `modeles.groupes(pmd, variante)` la donne. */
function creerLecteurModeles(jeu, avec3d = false) {
  const effets = new Map(), modeles = new Map(), couleursLues = new Map(), materiaux = new Map();
  /** Texture de base et teinte (diffuse, 0 à 1) d'un matériau, lues une fois. */
  const materiau = mat => {
    if (!mat) return null;
    if (!materiaux.has(mat)) {
      const t = ((jeu.lire(mat)) || Buffer.alloc(0)).toString('latin1');
      const src = t.match(/texture\s*:\s*"texture_base"\s*\{[^}]*?source\s*:\s*"([^"]+)"/);
      const dif = (t.match(/diffuse\s*:\s*\{\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/) || []).slice(1).map(Number);
      materiaux.set(mat, { texture: src ? src[1] : null, diffuse: dif.length === 3 ? dif : [1, 1, 1] });
    }
    return materiaux.get(mat);
  };
  const effet = mat => {
    if (!mat) return '';
    if (!effets.has(mat)) { const b = jeu.lire(mat); const m = b && b.toString('latin1').match(/(?:effect|material)\s*:\s*"([^"]+)"/); effets.set(mat, m ? m[1] : ''); }
    return effets.get(mat);
  };
  const peint = mat => /truckpaint/.test(effet(mat));
  // Le masque de la pièce donne, par emplacement de texture (4 bits chacun), le jeu d'UV utilisé.
  // La peinture de livrée suit l'emplacement 1 (vérifié sur cabines, cars et accessoires d'ETS2 1.62).
  const jeuUvPeinture = p => { const k = (p.masque >>> 4) & 0xf; return k < p.nbUv ? k : Math.min(1, p.nbUv - 1); };
  /** Triangles UV de peinture d'un modèle (.pmd), pour une variante (toutes finitions confondues),
   *  et ses groupes 3D (pièces visibles sauf ombres : drapeaux PEINT, VERRE). */
  const lire = (pmd, variante) => {
    pmd = texte(pmd).replace(/^\//, '');
    const cle = `${pmd}|${texte(variante)}`;
    if (modeles.has(cle)) return modeles.get(cle);
    const tris = [], groupes = [];
    let locateurs = [];
    try {
      const bd = jeu.lire(pmd), bg = jeu.lire(pmd.replace(/\.pmd$/, '.pmg'));
      if (bd && bg) {
        const d = lirePmd(bd, path.posix.dirname(pmd)), g = lirePmg(bg);
        locateurs = g.locateurs;
        // Une pièce compte si elle est peinte dans au moins une finition (look) : le look porté
        // dépend du camion choisi par le joueur (ex. déflecteurs d'angle peints seulement en finition « gt »).
        const v = d.variantes.find(x => x.nom === texte(variante)) || d.variantes[0];
        const visibles = new Set();
        g.parties.forEach((p, i) => {
          if (v && v.visibles[i] === false) return;
          const fin = Math.min(g.pieces.length, p.premier + p.nombre);
          for (let k = Math.max(0, p.premier); k < fin; k++) visibles.add(k);
        });
        g.pieces.forEach((p, i) => {
          if (!visibles.has(i)) return;
          const estPeint = d.looks.some(l => peint(l.materiaux[p.materiau]));
          if (estPeint) for (const t of trianglesUv(g, p, jeuUvPeinture(p))) tris.push(t);
          if (!avec3d) return;
          const mat = d.looks[0] && d.looks[0].materiaux[p.materiau], e = effet(mat);
          // ombres seules (sans diffuse) : invisibles en jeu ; le chrome qui reçoit les ombres (« eut2.dif.spec…shadow ») reste
          if (/shadow/.test(e) && !/(^|\.)dif(\.|$)/.test(e)) return;
          // Pièce non peinte : sa texture de base (« texture_base » du matériau), lue avec le jeu d'UV de l'emplacement 0,
          // et la teinte du matériau (diffuse) ; la couleur simple reste pour les cas sans texture
          const verre = /glass/.test(e), base = !estPeint && !verre ? materiau(mat) : null;
          const jeuBase = base && base.texture && p.nbUv ? Math.min(p.masque & 0xf, p.nbUv - 1) : -1;
          const m = maillage(g, p, estPeint ? jeuUvPeinture(p) : jeuBase);
          if (m && m.idx.length) {
            const dr = (estPeint ? PEINT : 0) | (verre ? VERRE : 0) | (/\.over|decal/.test(e) ? DECOUPE : 0), c = estPeint ? null : couleurMatiere(jeu, couleursLues, mat, e, pmd);
            groupes.push({ ...m, drapeaux: c ? avecCouleur(dr, c) : dr, ...(jeuBase >= 0 ? { texture: base.texture, teinte: base.diffuse } : {}) });
          }
        });
      }
    } catch (e) { console.warn(`  modèle illisible ${pmd} : ${e.message}`); }
    const r = { tris, groupes, locateurs };
    modeles.set(cle, r);
    return r;
  };
  const modelesUv = (pmd, variante) => lire(pmd, variante).tris;
  modelesUv.groupes = (pmd, variante) => lire(pmd, variante).groupes;
  modelesUv.locateurs = (pmd, variante) => lire(pmd, variante).locateurs;
  // Catalogue du véhicule entier pour la vue 3D (voir ensemble.js)
  if (avec3d) modelesUv.catalogue = creerCatalogue(jeu, modelesUv, enregistrer3d);
  return modelesUv;
}

function blocs(jeu, dossier) {
  const out = [];
  for (const f of jeu.lister(dossier).files) if (f.endsWith('.sii')) out.push(...lireSii(p => jeu.lire(p), `${dossier}/${f}`));
  return out;
}

/** Dimensions de la toile : le plus grand côté vaut `taille`, avec les proportions de la texture du jeu
 *  (`format` = [largeur, hauteur] lu dans le nom du masque de livrée, ex. « size_4096x2048 » pour un car). */
function dimensions(taille, format) {
  if (!format) return [taille, taille];
  const [w, h] = format;
  return w >= h ? [taille, Math.max(1, Math.round(taille * h / w))] : [Math.max(1, Math.round(taille * w / h)), taille];
}

function enregistrer(racine, fichier, taille, couches, format) {
  // Garde-fou : jamais d'écriture hors du dossier de sortie, quels que soient les noms lus dans le jeu.
  const cible = path.resolve(fichier);
  if (!cible.startsWith(path.resolve(racine) + path.sep)) throw new Error(`chemin refusé : ${fichier}`);
  const [largeur, hauteur] = dimensions(taille, format);
  const t = toile(largeur, hauteur);
  // Voile sous la pièce principale seulement (dernière couche) : les accessoires superposés n'ajoutent que des traits.
  remplir(t, couches[couches.length - 1][0], VOILE);
  for (const [tris, trait] of couches) tracer(t, tris, trait);
  fs.mkdirSync(path.dirname(cible), { recursive: true });
  fs.writeFileSync(cible, png(largeur, hauteur, t.px));
}

/** Modèle 3D d'un template ou d'une pièce (fichier « .tch3d », lu par l'appli) : en-tête « TCH3 », version 2, nombre de groupes ;
 *  par groupe (drapeaux, sommets, indices, texture, teinte) ; puis par groupe : positions f32×3, normales f32×3, UV f32×2,
 *  indices u16 (complétés à 4 octets). Drapeaux : 1 peint (livrée), 2 accessoire partagé, 4 verre, 8 découpe (alpha) ; 24 bits
 *  hauts : couleur simple. Texture : numéro dans le catalogue du véhicule (`indexTexture`), 0xFFFFFFFF sans ; teinte : 0xRRGGBB.
 *  Renvoie false si le modèle est vide ou trop lourd (pas de vue 3D). */
function enregistrer3d(racine, fichier, groupes, indexTexture = null) {
  const cible = path.resolve(fichier);
  if (!cible.startsWith(path.resolve(racine) + path.sep)) throw new Error(`chemin refusé : ${fichier}`);
  if (!groupes.length) return false;
  const pad = n => (n * 2 + 3) & ~3;
  let taille = 12 + 20 * groupes.length;
  for (const g of groupes) taille += 32 * (g.pos.length / 3) + pad(g.idx.length);
  if (taille > MAX_3D) return false;
  const b = Buffer.alloc(taille);
  b.write('TCH3', 0, 'latin1'); b.writeUInt32LE(2, 4); b.writeUInt32LE(groupes.length, 8);
  let o = 12;
  for (const g of groupes) {
    const tx = indexTexture && g.texture ? indexTexture(g.texture) : -1, [r, v, bl] = (g.teinte || [1, 1, 1]).map(x => Math.max(0, Math.min(255, Math.round(x * 255))));
    b.writeUInt32LE(g.drapeaux, o); b.writeUInt32LE(g.pos.length / 3, o + 4); b.writeUInt32LE(g.idx.length, o + 8);
    b.writeUInt32LE(tx >= 0 ? tx : 0xffffffff, o + 12); b.writeUInt32LE((r << 16) | (v << 8) | bl, o + 16); o += 20;
  }
  const copier = t => { Buffer.from(t.buffer, t.byteOffset, t.byteLength).copy(b, o); o += t.byteLength; };
  for (const g of groupes) { copier(g.pos); copier(g.nor); copier(g.uv); copier(g.idx); o = (o + 3) & ~3; }
  fs.mkdirSync(path.dirname(cible), { recursive: true });
  fs.writeFileSync(cible, b);
  return true;
}

/** Pièces principales d'une sorte (cabin, body, chassis). Plusieurs fiches peuvent utiliser le même modèle
 *  (ex. cabine 4x2 et 8x4) : un seul template, avec les accessoires prévus pour l'une ou l'autre. */
function groupesDe(jeu, tr, base, sorte) {
  const groupes = new Map();
  for (const b of blocs(jeu, `${base}/${sorte}`)) {
    if (!b.classe.startsWith('accessory_')) continue; // ni animations (portes de car), ni arrimages
    const modele = texte(b.champs.detail_model || b.champs.model);
    if (!/\.pmd$/.test(modele)) continue;
    const variante = texte(b.champs.variant);
    const cle = `${modele}|${variante}`;
    // fenetres : vitres des portes, dans un modèle à part (animé quand on les ouvre), dans le repère de la cabine
    if (!groupes.has(cle)) groupes.set(cle, { modele, variante, nom: tr(b.champs.name || b.nom), fiches: new Set(), fenetres: texte(b.champs.windows_model) });
    groupes.get(cle).fiches.add(b.nom);
  }
  return groupes;
}

/** Nom d'un véhicule (« Volvo FH6 ») tiré de sa fiche, sinon son identifiant. */
function nomDuVehicule(jeu, tr, cat, id) {
  const data = blocs(jeu, `def/vehicle/${cat}/${id}`)[0];
  return nomFichier(tr(liste(data && data.champs.info).slice(0, 2).join(' ')) || id);
}

/** `signal` reçoit les messages du véhicule (début, puis un par template écrit) pour la sortie --json. */
function vehicule(jeu, tr, modeles, cat, id, racine, sortie, taille, nomsPris, signal = () => {}, avec3d = false) {
  const base = `def/vehicle/${cat}/${id}`;
  let nomVehicule = nomDuVehicule(jeu, tr, cat, id);
  // Deux véhicules du même nom (ex. iveco.hiway et iveco.stralis) : on ajoute l'identifiant.
  if (nomsPris.has(`${sortie}|${nomVehicule}`)) nomVehicule = nomFichier(`${nomVehicule} (${id})`);
  nomsPris.add(`${sortie}|${nomVehicule}`);
  const dossier = path.join(sortie, nomVehicule);

  // Accessoires qui ont leur propre texture de peinture : listés par les livrées (acc_list).
  // Format des textures de peinture (largeur × hauteur), lu dans le nom des masques des livrées :
  // par pièce principale (suitable_for d'une livrée) et par accessoire à texture propre (acc_list).
  const propres = new Set(), formatPiece = new Map(), formatAcc = new Map();
  const formatDe = b => { const m = texte(b.champs.paint_job_mask).match(/size_(\d+)x(\d+)/); return m ? [+m[1], +m[2]] : null; };
  const vus = new Set();
  const parcourir = (p, profondeur) => {
    if (profondeur > PROFONDEUR_MAX || vus.has(p)) return;
    vus.add(p);
    for (const b of blocs(jeu, p)) {
      const fmt = formatDe(b);
      liste(b.champs.acc_list).forEach(a => { propres.add(texte(a)); if (fmt && !formatAcc.has(texte(a))) formatAcc.set(texte(a), fmt); });
      if (fmt && b.classe === 'accessory_paint_job_data') liste(b.champs.suitable_for).forEach(x => { if (!formatPiece.has(texte(x))) formatPiece.set(texte(x), fmt); });
    }
    jeu.lister(p).dirs.forEach(d => parcourir(`${p}/${d}`, profondeur + 1));
  };
  parcourir(`${base}/paint_job`, 0);

  const accessoires = [];
  for (const type of jeu.lister(`${base}/accessory`).dirs) {
    for (const b of blocs(jeu, `${base}/accessory/${type}`)) {
      if (!b.classe.startsWith('accessory_')) continue;
      const modele = texte(b.champs.exterior_model || b.champs.model);
      if (!/\.pmd$/.test(modele)) continue;
      const court = `${type}.${b.nom.split('.')[0]}`;
      accessoires.push({ type, court, nom: tr(b.champs.name || court), modele, variante: texte(b.champs.variant), pour: liste(b.champs.suitable_for).map(texte), propre: propres.has(court) });
    }
  }

  let n = 0;
  const faits = new Set(), templates = new Map(), partagesDe = new Map();
  const parSorte = PRINCIPAUX.map(sorte => [sorte, groupesDe(jeu, tr, base, sorte)]);
  const prevus = parSorte.reduce((t, [, g]) => t + g.size, 0) + accessoires.filter(x => x.propre).length;
  signal({ type: 'vehicule', id, nom: nomVehicule, prevus });
  const relatif = f => path.relative(racine, f).split(path.sep).join('/');
  // Avec --3d : le modèle 3D du template à côté du PNG (même nom, « .tch3d »), annoncé par `modele3d`.
  const ecrit = (sorte, nom, fichier, groupes, unites) => {
    const m = { type: 'template', id, sorte, nom, fichier: relatif(fichier), ...unites };
    const f3d = fichier.replace(/\.png$/, '.tch3d');
    if (avec3d && f3d !== fichier && enregistrer3d(racine, f3d, groupes())) m.modele3d = relatif(f3d);
    signal(m);
  };
  // En 3D, un accessoire partagé est posé sur les points d'attache qui portent le nom de son type (« s_mirror ») :
  // ceux de la pièce d'abord, sinon ceux des pièces principales d'une autre sorte (châssis d'un camion, caisse d'une remorque),
  // qui sont dans le même repère ; jamais ceux d'une autre cabine. Le modèle est fait pour le premier point ; sur un point
  // du côté opposé (x de signe contraire), il est retourné. Sans point d'attache, l'accessoire n'est pas montré
  // (plutôt que posé au mauvais endroit).
  const poses = (a, gr, sorte) => {
    const sources = [gr, ...parSorte.filter(([s]) => s !== sorte).flatMap(([, g]) => [...g.values()])];
    let ls = [];
    for (const s of sources) {
      // nom exact d'abord, noms déclinés (« r_grill_a », « doorsteps ») seulement à défaut ; même règle que config3d.js
      const l = modeles.locateurs(s.modele, s.variante), exacts = l.filter(x => x.nom === a.type);
      ls = exacts.length ? exacts : l.filter(x => x.nom.startsWith(a.type) && /^(_[a-z]{1,2}|_?\d+|s)$/.test(x.nom.slice(a.type.length)));
      if (ls.length) break;
    }
    const peints = modeles.groupes(a.modele, a.variante).filter(x => x.drapeaux & PEINT);
    return ls.flatMap(l => peints.map(x => ({ ...poser(x, l, l.pos[0] * ls[0].pos[0] < 0), drapeaux: x.drapeaux | ACCESSOIRE })));
  };
  for (const [sorte, groupes] of parSorte) {
    const suffixe = `.${sorte}`;
    for (const gr of groupes.values()) {
      const tris = modeles(gr.modele, gr.variante);
      if (!tris.length) continue;
      // Accessoires peints avec la texture de cette pièce : pas de texture propre, pas réservés à une livrée,
      // et soit prévus pour elle, soit sans restriction sur ce type de pièce.
      const accPartages = accessoires.filter(a => !a.propre && !a.pour.some(s => s.endsWith('.paint_job'))
        && (!a.pour.some(s => s.endsWith(suffixe)) || a.pour.some(s => gr.fiches.has(s))));
      const partages = accPartages.flatMap(a => modeles(a.modele, a.variante));
      // La variante apparaît dans le nom quand ce n'est pas celle par défaut (ex. silo avec ou sans crochet).
      const variante = gr.variante && gr.variante !== 'default' ? `, ${gr.variante}` : '';
      const fichier = path.join(dossier, nomFichier(`${nomFichier(gr.nom)} (${nomModele(gr.modele)}${variante})`) + '.png');
      // Pour le catalogue 3D : template de chaque unité de la pièce et accessoires peints avec lui
      for (const u of gr.fiches) { if (!templates.has(u)) templates.set(u, relatif(fichier)); partagesDe.set(u, accPartages.map(a => a.court)); }
      if (faits.has(fichier)) continue;
      faits.add(fichier);
      const format = [...gr.fiches].map(x => formatPiece.get(x)).find(Boolean);
      enregistrer(racine, fichier, taille, [[partages, TRAIT_ACCESSOIRE], [tris, TRAIT]], format);
      // En 3D : toute la pièce principale, les vitres des portes, et les seules parties peintes des accessoires partagés
      // (à montrer sur demande). Le véhicule entier est dans le catalogue (plus bas).
      ecrit('cabine', `${gr.nom} (${nomModele(gr.modele)}${variante})`, fichier, () => [...modeles.groupes(gr.modele, gr.variante),
        ...(/\.pmd$/.test(gr.fenetres) ? modeles.groupes(gr.fenetres, '').filter(x => x.drapeaux & VERRE) : []),
        ...accPartages.flatMap(a => poses(a, gr, sorte))],
        { fiches: [...gr.fiches] });
      n++;
    }
  }
  for (const a of accessoires.filter(x => x.propre)) {
    const tris = modeles(a.modele, a.variante);
    if (!tris.length) continue;
    const fichier = path.join(dossier, 'Accessoires', nomFichier(`${a.type} - ${a.nom} (${nomModele(a.modele)})`) + '.png');
    if (faits.has(fichier)) continue;
    templates.set(a.court, relatif(fichier));
    faits.add(fichier);
    enregistrer(racine, fichier, taille, [[tris, TRAIT]], formatAcc.get(a.court));
    ecrit('accessoire', `${a.type} - ${a.nom} (${nomModele(a.modele)})`, fichier, () => modeles.groupes(a.modele, a.variante), { acc: a.court });
    n++;
  }
  // Catalogue du véhicule entier (configurations de série, pièces à choisir) pour la vue 3D de l'appli
  // Une erreur ici ne fait pas perdre les templates déjà écrits : l'appli montre alors chaque pièce seule
  if (avec3d && n) {
    try { modeles.catalogue({ cat, id, racine, dossier, tr, templates, partages: partagesDe }); }
    catch (e) { console.warn(`  catalogue 3D non écrit (${id}) : ${e.message}`); }
  }
  return { nom: nomVehicule, n };
}

const USAGE = 'usage : node tch-livree/gabarits.js <dossier du jeu> <dossier de sortie> [--vehicule id] [--taille 256-8192] [--langue fr_fr] [--json] [--3d]\n'
  + '        node tch-livree/gabarits.js <dossier du jeu> --liste [--langue fr_fr] [--json]';

/** `ecrire` : sortie des lignes JSON (la sortie standard ; remplaçable pour les essais). */
function principal(argv, ecrire = l => process.stdout.write(l + '\n')) {
  const args = argv.slice(2), opt = {}, pos = [];
  const json = args.includes('--json');
  const message = m => { if (json) ecrire(JSON.stringify(m)); };
  const finir = (code, total = 0, erreurs = 0) => { message({ type: 'fin', total, erreurs, code }); return code; };
  // Erreur : une ligne JSON avec --json, sinon un texte pour une personne.
  const erreur = (m, texteHumain) => { if (json) message({ type: 'erreur', ...m }); else console.error(texteHumain); };
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) { pos.push(args[i]); continue; }
    const cle = args[i].slice(2);
    if (DRAPEAUX.has(cle)) { opt[cle] = true; continue; }
    const val = args[i + 1];
    if (!OPTIONS.has(cle) || val === undefined || val.startsWith('--')) { erreur({ message: `option invalide : ${args[i]}` }, `option invalide : ${args[i]}\n${USAGE}`); return finir(2); }
    opt[cle] = val; i++;
  }
  if (pos.length !== (opt.liste ? 1 : 2)) { erreur({ message: 'arguments invalides' }, USAGE); return finir(2); }
  if ((opt.vehicule && !/^[a-z0-9_.]+$/.test(opt.vehicule)) || (opt.langue && !/^[a-z]{2}_[a-z]{2}$/.test(opt.langue))) { erreur({ message: 'valeur refusée' }, `valeur refusée\n${USAGE}`); return finir(2); }
  const [dossierJeu, sortie] = pos;
  const taille = Math.min(8192, Math.max(256, parseInt(opt.taille || '4096', 10) || 4096));
  let jeu;
  try { jeu = ouvrirJeu(dossierJeu); } catch (e) { erreur({ message: `dossier du jeu illisible (${e.code || e.message})` }, `dossier du jeu illisible : ${dossierJeu} (${e.code || e.message})`); return finir(1); }
  if (!jeu.nombre) { jeu.fermer(); erreur({ message: 'aucune archive .scs dans le dossier du jeu' }, `aucune archive .scs dans ${dossierJeu}`); return finir(1); }
  let total = 0, erreurs = 0, modelesOuverts = null;
  try {
    const tr = traductions(jeu, opt.langue || 'fr_fr');
    if (opt.liste) {
      const vehicules = [];
      for (const [cat] of CATEGORIES) {
        for (const id of jeu.lister(`def/vehicle/${cat}`).dirs) {
          let nom = id;
          try { nom = nomDuVehicule(jeu, tr, cat, id); } catch { /* fiche illisible : l'identifiant */ }
          vehicules.push({ categorie: cat, id, nom });
        }
      }
      if (json) message({ type: 'liste', vehicules });
      else for (const v of vehicules) console.log(`${v.categorie}\t${v.id}\t${v.nom}`);
      return finir(0, vehicules.length);
    }
    const aFaire = CATEGORIES.flatMap(([cat, libelle]) => jeu.lister(`def/vehicle/${cat}`).dirs
      .filter(id => !opt.vehicule || id === opt.vehicule).map(id => [cat, libelle, id]));
    if (opt.vehicule && !aFaire.length) { erreur({ message: `véhicule inconnu : ${opt.vehicule}` }, `véhicule inconnu : ${opt.vehicule}`); return finir(1); }
    message({ type: 'debut', vehicules: aFaire.length });
    const modeles = modelesOuverts = creerLecteurModeles(jeu, !!opt['3d']);
    const nomsPris = new Set();
    for (const [cat, libelle, id] of aFaire) {
      try {
        const r = vehicule(jeu, tr, modeles, cat, id, sortie, path.join(sortie, libelle), taille, nomsPris,
          m => message(m.type === 'vehicule' ? { ...m, categorie: cat } : m), !!opt['3d']);
        if (r.n && !json) console.log(`${libelle} / ${r.nom} : ${r.n} template(s)`);
        total += r.n;
      } catch (e) { erreurs++; erreur({ id, message: e.message }, `${libelle} / ${id} : erreur, véhicule passé (${e.message})`); }
    }
  } finally { if (modelesOuverts && modelesOuverts.catalogue && modelesOuverts.catalogue.fermer) modelesOuverts.catalogue.fermer(); jeu.fermer(); }
  if (!json) console.log(`${total} template(s) écrits dans ${sortie}${erreurs ? `, ${erreurs} véhicule(s) en erreur` : ''}`);
  return finir(total && !erreurs ? 0 : 1, total, erreurs);
}

if (require.main === module) process.exitCode = principal(process.argv);
module.exports = { ouvrirJeu, traductions, nomFichier, principal };
