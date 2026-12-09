'use strict';
// Lecture minimale des fichiers texte SCS (.sii / .sui) : blocs « classe : nom { clé: valeur } ».
// Les @include sont résolus par `lire(chemin)` (relatifs au fichier). Les .sii chiffrés ou binaires sont ignorés.
const path = require('path');

const INCLUSIONS_MAX = 256;

function texte(lire, chemin, profondeur = 0, compte = { n: 0 }) {
  // Profondeur et nombre total d'inclusions plafonn\u00E9s : un fichier qui s'inclut lui-m\u00EAme ne fait pas exploser la m\u00E9moire.
  if (profondeur > 8 || ++compte.n > INCLUSIONS_MAX) return '';
  const b = lire(chemin);
  if (!b) return '';
  const entete = b.toString('latin1', 0, 4);
  if (entete === 'ScsC' || entete === 'BSII' || b.includes(0)) return ''; // chiffr\u00E9 ou binaire
  const t = b.toString('utf8');
  return t.replace(/^\s*@include\s+"([^"]+)"\s*$/gm, (_, f) =>
    texte(lire, f.startsWith('/') ? f.slice(1) : path.posix.join(path.posix.dirname(chemin), f), profondeur + 1, compte));
}

function valeur(v) {
  v = v.trim();
  const m = v.match(/^"((?:[^"\\]|\\.)*)"/);
  return m ? m[1] : v.replace(/\s*#.*$/, '').replace(/\s*\/\/.*$/, '');
}

/** Blocs du fichier : [{ classe, nom, champs: { clé: valeur | [valeurs] } }]. */
function lireSii(lire, chemin) {
  const t = texte(lire, chemin).replace(/\/\*[\s\S]*?\*\//g, '');
  const blocs = [];
  let bloc = null;
  for (let ligne of t.split(/\r?\n/)) {
    ligne = ligne.trim();
    if (!ligne || ligne.startsWith('#') || ligne.startsWith('//')) continue;
    if (!bloc) {
      const m = ligne.match(/^([\w.]+)\s*:\s*([\w.]+)\s*\{?$/);
      if (m) { bloc = { classe: m[1], nom: m[2], champs: {} }; blocs.push(bloc); }
      continue;
    }
    if (ligne === '{') continue;
    if (ligne === '}') { bloc = null; continue; }
    const m = ligne.match(/^(\w+)(\[\d*\])?\s*:\s*(.*)$/);
    if (!m) continue;
    const v = valeur(m[3]);
    if (m[2]) (bloc.champs[m[1]] = Array.isArray(bloc.champs[m[1]]) ? bloc.champs[m[1]] : []).push(v);
    else bloc.champs[m[1]] = v;
  }
  return blocs;
}

module.exports = { lireSii };
