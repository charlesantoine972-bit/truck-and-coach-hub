// Construit le plugin du jeu (truck_coach_hub_diamond.dll) et le pose dans resources/plugin/, d'où
// l'installeur de Diamond l'embarque (coquille/tauri.conf.json → resources).
// Utilisation (dans diamond/) : npm run plugin   — aussi lancé par le workflow GitHub avant la coquille.
//
// CRT statique (+crt-static) : la DLL n'a besoin d'aucune DLL d'exécution Visual C++ chez le joueur.
// Le drapeau ne vaut que pour cette construction : dossier de compilation à part (target-plugin),
// le reste de l'espace de travail n'est pas touché.
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

if (process.platform !== 'win32') {
  console.error('Le plugin du jeu se construit sous Windows (DLL x64 pour ETS2 / ATS).');
  process.exit(1);
}
const diamond = path.resolve(__dirname, '..', '..');
const cible = path.join(diamond, 'target-plugin');
execFileSync('cargo', ['build', '-p', 'tch-plugin', '--release', '--lib', '--target-dir', cible], {
  cwd: diamond,
  stdio: 'inherit',
  env: { ...process.env, RUSTFLAGS: [process.env.RUSTFLAGS, '-C target-feature=+crt-static'].filter(Boolean).join(' ') },
});
// Compilée sous le nom de la crate (tch_plugin.dll), posée sous le nom installé dans le jeu.
const dll = path.join(cible, 'release', 'tch_plugin.dll');

// Contrôle de la DLL produite : x64, les deux fonctions du SDK exportées, aucune DLL d'exécution C / C++
// importée (preuve que le CRT est bien statique : rien à installer chez le joueur).
const { exportees, importees, machine } = lirePE(fs.readFileSync(dll));
const manque = ['scs_telemetry_init', 'scs_telemetry_shutdown'].filter((f) => !exportees.includes(f));
const crt = importees.filter((n) => /^(vcruntime|msvcp|ucrtbase|api-ms-win-crt-)/i.test(n));
if (machine !== 0x8664 || manque.length || crt.length) {
  console.error(`DLL refusée : machine ${machine.toString(16)}, exports manquants [${manque}], CRT dynamique [${crt}]`);
  process.exit(1);
}
console.log(`Exports : ${exportees.join(', ')} · imports : ${importees.join(', ')}`);

const dossier = path.join(diamond, '..', 'resources', 'plugin');
fs.mkdirSync(dossier, { recursive: true });
fs.copyFileSync(dll, path.join(dossier, 'truck_coach_hub_diamond.dll'));
console.log(`Plugin prêt : resources/plugin/truck_coach_hub_diamond.dll (${fs.statSync(dll).size} octets)`);

/** Lecture minimale d'un fichier PE : machine, noms exportés, DLL importées. */
function lirePE(d) {
  const pe = d.readUInt32LE(0x3c);
  if (d.readUInt32LE(pe) !== 0x4550) throw new Error('pas un fichier PE');
  const machine = d.readUInt16LE(pe + 4);
  const nSections = d.readUInt16LE(pe + 6);
  const opt = pe + 24;
  const tailleOpt = d.readUInt16LE(pe + 20);
  const repertoires = opt + (d.readUInt16LE(opt) === 0x20b ? 112 : 96);
  const versFichier = (rva) => {
    for (let i = 0; i < nSections; i++) {
      const s = opt + tailleOpt + i * 40;
      const va = d.readUInt32LE(s + 12);
      const taille = Math.max(d.readUInt32LE(s + 8), d.readUInt32LE(s + 16));
      if (rva >= va && rva < va + taille) return rva - va + d.readUInt32LE(s + 20);
    }
    throw new Error(`adresse ${rva} hors des sections`);
  };
  const chaine = (o) => { let f = o; while (d[f]) f++; return d.toString('latin1', o, f); };
  const exportees = [];
  const rvaExp = d.readUInt32LE(repertoires);
  if (rvaExp) {
    const e = versFichier(rvaExp);
    const noms = versFichier(d.readUInt32LE(e + 32));
    for (let i = 0; i < d.readUInt32LE(e + 24); i++) exportees.push(chaine(versFichier(d.readUInt32LE(noms + 4 * i))));
  }
  const importees = [];
  const rvaImp = d.readUInt32LE(repertoires + 8);
  for (let o = rvaImp ? versFichier(rvaImp) : 0; o && d.readUInt32LE(o + 12); o += 20) importees.push(chaine(versFichier(d.readUInt32LE(o + 12))));
  return { exportees, importees, machine };
}
