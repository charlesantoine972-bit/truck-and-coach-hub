'use strict';
// Textures du jeu pour la vue 3D (étape 2 : « vraies textures », demande de Charles du 10 décembre).
// Dans les archives HashFS v2 (ETS2 / ATS 1.50 et plus), une texture (.tobj) est rangée « empaquetée » : une métadonnée
// IMG (taille, nombre de mipmaps, format DXGI, alignements), puis ses mipmaps compressés (le plus souvent en GDeflate) ;
// les deux plus grands peuvent être rangés à part (MIP_0, MIP_1). Le lecteur d'archives de la carte ne lit pas ces entrées :
// elles sont indexées ici, en lecture seule. Format d'après truckermudgeon/maps et TruckLib (sans en reprendre le code).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { city64 } = require('../tch-map/lecteur/cityhash.js');
const { gdeflate } = require('./gdeflate.js');

const IMG = 1, MIP_0 = 130, MIP_1 = 131, MIP_TAIL = 132;
/** Formats DXGI gardés → format de la vue 3D : bc1, bc3, bc7 (envoyés tels quels à la carte graphique), rgba. */
const FORMATS = { 71: 'bc1', 72: 'bc1', 77: 'bc3', 78: 'bc3', 98: 'bc7', 99: 'bc7', 28: 'rgba', 29: 'rgba', 87: 'bgra', 91: 'bgra' };
const OCTETS_BLOC = { bc1: 8, bc3: 16, bc7: 16 };
/** Code du format dans le fichier de texture de la vue 3D. */
const CODES = { bc1: 1, bc3: 3, bc7: 7, rgba: 32 };

const lireA = (fd, pos, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, Number(pos)); return b; };

/** Index des textures empaquetées des archives HashFS v2 du jeu (la dernière ouverte l'emporte, comme le jeu). */
function ouvrirTextures(dossier) {
  const noms = fs.readdirSync(dossier).filter(f => f.toLowerCase().endsWith('.scs'));
  noms.sort((a, b) => (a.startsWith('dlc_') - b.startsWith('dlc_')) || a.localeCompare(b));
  const entrees = new Map(), fds = [];
  for (const n of noms) {
    let fd;
    try {
      fd = fs.openSync(path.join(dossier, n), 'r');
      const t = lireA(fd, 0, 64);
      if (t.readUInt32LE(0) !== 0x23534353 || t.readUInt16LE(4) !== 2) { fs.closeSync(fd); continue; }
      const nb = t.readUInt32LE(12), etC = t.readUInt32LE(16), mtT = t.readUInt32LE(20), mtC = t.readUInt32LE(24);
      const gonfler = (b, n2) => (b.length !== n2 ? zlib.inflateSync(b) : b);
      const et = gonfler(lireA(fd, t.readBigUInt64LE(28), etC), nb * 16), mt = gonfler(lireA(fd, t.readBigUInt64LE(36), mtC), mtT);
      fds.push(fd);
      for (let i = 0; i < nb; i++) {
        const o = i * 16, mI = et.readUInt32LE(o + 8), mN = et.readUInt16LE(o + 12);
        let img = null, queue = null, proxies = 0;
        for (let k = 0; k < mN; k++) {
          const h = 4 * (mI + k), type = mt[h + 3], idx = mt.readUIntLE(h, 3) * 4;
          if (type === IMG) {
            const d = mt.readUInt32LE(idx + 4);
            img = { l: mt.readUInt16LE(idx) + 1, h: mt.readUInt16LE(idx + 2) + 1, mips: (d & 0xf) + 1, format: (d >> 4) & 0xff,
              cube: (d >> 12) & 3, nombre: ((d >> 14) & 0x3f) + 1, pas: 1 << ((d >> 20) & 0xf), alignement: 1 << ((d >> 24) & 0xf) };
          } else if (type === MIP_0 || type === MIP_1) proxies++;
          else if (type === MIP_TAIL) {
            const p = mt.readUInt32LE(idx);
            queue = { taille: p & 0x0fffffff, compression: p >>> 28, brut: mt.readUInt32LE(idx + 4) & 0x0fffffff, pos: BigInt(mt.readUInt32LE(idx + 12)) * 16n };
          }
        }
        if (img && queue) entrees.set(et.readBigUInt64LE(o), { fd, img, queue, proxies });
      }
    } catch { if (fd !== undefined && !fds.includes(fd)) try { fs.closeSync(fd); } catch { /* déjà fermé */ } }
  }
  /** Texture `chemin` (.tobj) réduite : premier mipmap dont le plus grand côté ≤ `max`, puis les suivants jusqu'à 1 px.
   *  {format, l, h, mips: [Buffer]} (données sans marge d'alignement), ou null si absente, cubique ou d'un format non gardé. */
  function lire(chemin, max = 512) {
    const e = entrees.get(city64(String(chemin).replace(/^\/+/, '')));
    const format = e && FORMATS[e.img.format];
    if (!format || e.img.cube || e.img.nombre !== 1) return null;
    let donnees;
    try {
      const brut = lireA(e.fd, e.queue.pos, e.queue.taille);
      donnees = e.queue.compression === 3 ? gdeflate(brut, e.queue.brut) : e.queue.compression === 1 ? zlib.inflateSync(brut)
        : e.queue.compression === 0 ? brut : null;
    } catch { return null; }
    if (!donnees) return null;
    // La queue commence au mipmap n° proxies ; chaque mipmap commence à un multiple de l'alignement, ses lignes au pas
    const mips = [];
    let pos = 0, l0 = 0, h0 = 0;
    for (let m = e.proxies; m < e.img.mips; m++) {
      const l = Math.max(1, e.img.l >> m), h = Math.max(1, e.img.h >> m);
      const bloc = OCTETS_BLOC[format], lignes = bloc ? Math.ceil(h / 4) : h, ligne = bloc ? Math.ceil(l / 4) * bloc : l * 4;
      const pas = Math.ceil(ligne / e.img.pas) * e.img.pas;
      pos = Math.ceil(pos / e.img.alignement) * e.img.alignement;
      if (Math.max(l, h) <= max) {
        if (!mips.length) { l0 = l; h0 = h; }
        const m2 = Buffer.alloc(ligne * lignes);
        for (let y = 0; y < lignes; y++) {
          if (pos + y * pas + ligne > donnees.length) return null;
          donnees.copy(m2, y * ligne, pos + y * pas, pos + y * pas + ligne);
        }
        if (format === 'bgra') for (let k = 0; k < m2.length; k += 4) { const r = m2[k + 2]; m2[k + 2] = m2[k]; m2[k] = r; }
        mips.push(m2);
      }
      pos += pas * lignes;
    }
    return mips.length ? { format: format === 'bgra' ? 'rgba' : format, l: l0, h: h0, mips } : null;
  }
  return { lire, fermer() { fds.forEach(fd => { try { fs.closeSync(fd); } catch { /* déjà fermé */ } }); } };
}

/** Fichier de texture de la vue 3D : « TCH3 », version 4, code du format, largeur, hauteur, nombre de mipmaps,
 *  puis pour chaque mipmap sa taille (u32) et ses octets (complétés à 4). */
function texture3d(t) {
  const tete = Buffer.alloc(24);
  tete.write('TCH3', 0, 'latin1'); tete.writeUInt32LE(4, 4); tete.writeUInt32LE(CODES[t.format], 8);
  tete.writeUInt32LE(t.l, 12); tete.writeUInt32LE(t.h, 16); tete.writeUInt32LE(t.mips.length, 20);
  const parts = [tete];
  for (const m of t.mips) {
    const n = Buffer.alloc(4); n.writeUInt32LE(m.length, 0);
    parts.push(n, m, Buffer.alloc((4 - (m.length % 4)) % 4));
  }
  return Buffer.concat(parts);
}

module.exports = { ouvrirTextures, texture3d };
