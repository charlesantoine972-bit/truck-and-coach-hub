'use strict';
// Lecture des modèles SCS (.pmd 0x04 et .pmg 0x15) : juste ce qu'il faut pour les templates de livrée.
// Dispositions binaires écrites d'après la documentation des formats (ConverterPIX, SCS Blender Tools),
// sans en reprendre le code. Champs vérifiés sur les fichiers d'ETS2 1.62.
const path = require('path');

const ALPHABET = '\0' + '0123456789abcdefghijklmnopqrstuvwxyz_';
/** Jeton SCS (u64, base 38) → texte. */
function jeton(b, o) {
  let v = b.readBigUInt64LE(o), s = '';
  while (v > 0n) { s += ALPHABET[Number(v % 38n)]; v /= 38n; }
  return s;
}

/** Descripteur .pmd : matériaux, variantes et pièces visibles par variante. */
function lirePmd(b, dossier) {
  const u = o => b.readUInt32LE(o);
  if (u(0) !== 4) throw new Error(`pmd version ${u(0)} non prise en charge`);
  const nMat = u(4), nLook = u(8), nVar = u(16), nPart = u(20), nAttr = u(24), tailleVal = u(28);
  const oLook = u(36), oVar = u(40), oLien = u(44), oVal = u(48), oAttr = u(52), oMat = u(56);
  // Comptes plafonnés : un fichier malformé ne doit pas faire boucler des milliards de fois.
  if (nMat * nLook > 65536 || nVar > 4096 || nPart > 4096 || nAttr > 4096) throw new Error('pmd : comptes invraisemblables');
  const chemin = o => { const e = b.indexOf(0, o); const s = b.toString('latin1', o, e); return s.startsWith('/') ? s.slice(1) : path.posix.join(dossier, s); };
  const looks = [];
  for (let l = 0; l < nLook; l++) {
    const mats = [];
    for (let j = 0; j < nMat; j++) mats.push(chemin(u(oMat + 4 * (l * nMat + j))));
    looks.push({ nom: jeton(b, oLook + 8 * l), materiaux: mats });
  }
  const attrs = [];
  for (let k = 0; k < nAttr; k++) attrs.push({ nom: jeton(b, oAttr + 16 * k), type: b.readInt32LE(oAttr + 16 * k + 8), decalage: b.readInt32LE(oAttr + 16 * k + 12) });
  const variantes = [];
  for (let v = 0; v < nVar; v++) {
    const visibles = [];
    for (let p = 0; p < nPart; p++) {
      const de = b.readInt32LE(oLien + 8 * p), a = b.readInt32LE(oLien + 8 * p + 4);
      let visible = true;
      for (let k = Math.max(0, de); k < Math.min(a, nAttr); k++) {
        if (attrs[k] && attrs[k].nom === 'visible' && attrs[k].type === 0) visible = b.readInt32LE(oVal + attrs[k].decalage + v * tailleVal) !== 0;
      }
      visibles.push(visible);
    }
    variantes.push({ nom: jeton(b, oVar + 8 * v), visibles });
  }
  return { looks, variantes };
}

/** Géométrie .pmg 0x15 : pièces (matériau, UV, triangles) et parties. */
function lirePmg(b) {
  const i = o => b.readInt32LE(o);
  if (b[0] !== 0x15 || b.toString('latin1', 1, 4) !== 'gmP') throw new Error(`pmg version 0x${b[0].toString(16)} non prise en charge`);
  const nPiece = i(4), nPart = i(8), oPart = i(76), oPiece = i(84);
  if (nPiece < 0 || nPart < 0 || oPiece + 100 * nPiece > b.length || oPart + 24 * nPart > b.length) throw new Error('pmg : en-tête incohérent');
  const parties = [];
  for (let p = 0; p < nPart; p++) { const o = oPart + 24 * p; parties.push({ nom: jeton(b, o), nombre: i(o + 8), premier: i(o + 12) }); }
  const pieces = [];
  for (let k = 0; k < nPiece; k++) {
    const o = oPiece + 100 * k;
    // o+20 : sphère englobante, o+36 et o+48 : boîte englobante ; puis le pas des sommets et les décalages de leurs champs.
    pieces.push({ index: i(o), sommets: i(o + 4), masque: b.readUInt32LE(o + 8), nbUv: i(o + 12), materiau: i(o + 16), pas: i(o + 60),
      position: i(o + 64), normale: i(o + 68), uv: i(o + 72), triangles: i(o + 96) });
  }
  return { b, parties, pieces };
}

/** Triangles UV (jeu `jeu`) d'une pièce : [[u,v],[u,v],[u,v]][]. */
function trianglesUv(g, piece, jeu) {
  const { b } = g;
  const { uv, pas, sommets, triangles } = piece;
  // Pièce incohérente (fichier malformé) : ignorée plutôt que lue de travers.
  if (uv < 0 || jeu < 0 || jeu >= piece.nbUv || sommets <= 0 || sommets > 65536 || pas < 8 * (jeu + 1)
    || uv + pas * (sommets - 1) + 8 * jeu + 8 > b.length || triangles < 0) return [];
  const nTri = Math.floor(piece.index / 3);
  if (nTri <= 0 || triangles + 6 * nTri > b.length) return [];
  const V = new Array(sommets);
  for (let j = 0; j < sommets; j++) { const o = uv + pas * j + 8 * jeu; V[j] = [b.readFloatLE(o), b.readFloatLE(o + 4)]; }
  const t = [];
  for (let k = 0; k < nTri; k++) {
    const o = triangles + 6 * k, a = b.readUInt16LE(o), c = b.readUInt16LE(o + 2), d = b.readUInt16LE(o + 4);
    if (a < sommets && c < sommets && d < sommets) t.push([V[a], V[c], V[d]]);
  }
  return t;
}

/** Sommets d'une pièce pour la vue 3D : positions, normales (zéros si absentes), UV du jeu `jeu` (zéros si -1)
 *  et triangles (indices 16 bits). null si la pièce est incohérente. */
function maillage(g, piece, jeu) {
  const { b } = g;
  const { pas, sommets, triangles, position, normale, uv } = piece;
  const nTri = Math.floor(piece.index / 3);
  const fin = (o, t) => o >= 0 && o + pas * (sommets - 1) + t <= b.length;
  if (sommets <= 0 || sommets > 65536 || pas < 12 || !fin(position, 12) || nTri <= 0 || triangles < 0 || triangles + 6 * nTri > b.length) return null;
  const avecNormale = normale >= 0 && fin(normale, 12);
  const avecUv = jeu >= 0 && jeu < piece.nbUv && uv >= 0 && pas >= 8 * (jeu + 1) && fin(uv, 8 * jeu + 8);
  const pos = new Float32Array(3 * sommets), nor = new Float32Array(3 * sommets), tex = new Float32Array(2 * sommets);
  for (let j = 0; j < sommets; j++) {
    for (let c = 0; c < 3; c++) {
      pos[3 * j + c] = b.readFloatLE(position + pas * j + 4 * c);
      if (avecNormale) { const x = b.readFloatLE(normale + pas * j + 4 * c); nor[3 * j + c] = Number.isFinite(x) ? x : 0; }
    }
    if (avecUv) { const o = uv + pas * j + 8 * jeu; const u = b.readFloatLE(o), v = b.readFloatLE(o + 4); tex[2 * j] = Number.isFinite(u) ? u : 0; tex[2 * j + 1] = Number.isFinite(v) ? v : 0; }
  }
  const idx = [];
  for (let k = 0; k < nTri; k++) {
    const o = triangles + 6 * k, a = b.readUInt16LE(o), c = b.readUInt16LE(o + 2), d = b.readUInt16LE(o + 4);
    if (a < sommets && c < sommets && d < sommets) idx.push(a, c, d);
  }
  if (!pos.every(Number.isFinite)) return null;
  return { pos, nor, uv: tex, idx: Uint16Array.from(idx) };
}

module.exports = { jeton, lirePmd, lirePmg, trianglesUv, maillage };
