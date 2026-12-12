// Construit le dossier du plugin à partir de commandes.json et touches.json : manifest.json, icônes, profil
// MK.2, inspecteur de propriétés. Lancé par `npm run build` ; vérifié par tests/manifeste.test.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONES, touche } from '../src/dessins.mjs';
import { profil } from './profils.mjs';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
export const UUID = 'fr.truckcoachhub.telecommande';
export const DOSSIER = join(racine, `${UUID}.sdPlugin`);
export const PROFIL_MK2 = 'profils/Camion 15 touches';
const lire = (f) => JSON.parse(readFileSync(join(racine, f), 'utf8'));

export function manifeste() {
  const commandes = lire('commandes.json');
  return {
    $schema: 'https://schemas.elgato.com/streamdeck/plugins/manifest.json',
    UUID,
    Name: 'Truck & Coach Hub — Télécommande',
    Version: `${lire('package.json').version}.0`,
    Author: 'Truck & Coach Hub',
    Description: 'Les commandes du jeu de camion sur tes touches, avec les touches de ton propre profil. Gratuit, sans autre logiciel.',
    URL: 'https://github.com/charlesantoine972-bit/truck-and-coach-hub',
    Icon: 'imgs/plugin',
    Category: 'Truck & Coach Hub — Télécommande',
    CategoryIcon: 'imgs/categorie',
    CodePath: 'bin/plugin.js',
    SDKVersion: 3,
    Software: { MinimumVersion: '7.1' },
    OS: [{ Platform: 'windows', MinimumVersion: '10' }],
    Nodejs: { Version: '24', Debug: 'disabled' },
    Profiles: [{ Name: PROFIL_MK2, DeviceType: 0, DontAutoSwitchWhenInstalled: true, AutoInstall: true }],
    Actions: commandes.map((c) => ({
      UUID: `${UUID}.${c.id}`,
      Name: c.nom,
      Icon: `imgs/commandes/${c.id}`,
      Tooltip: `${c.nom} : la touche réglée dans ton profil du jeu.`,
      Controllers: ['Keypad'],
      PropertyInspectorPath: 'ui/secours.html',
      // Pas de multi-action : un appui sur le Stream Deck = un appui dans le jeu, jamais une macro.
      SupportedInMultiActions: false,
      DisableAutomaticStates: true,
      UserTitleEnabled: false,
      States: [{ Image: `imgs/touches/${c.id}`, ShowTitle: false }],
    })),
  };
}

export function ecrire() {
  const commandes = lire('commandes.json');
  for (const d of ['imgs/commandes', 'imgs/touches', 'licences', 'profils', 'ui']) mkdirSync(join(DOSSIER, d), { recursive: true });
  for (const c of commandes) {
    writeFileSync(join(DOSSIER, 'imgs/commandes', `${c.id}.svg`), ICONES[c.id]('#ffffff', 20));
    writeFileSync(join(DOSSIER, 'imgs/touches', `${c.id}.svg`), touche({ icone: c.id, titre: c.titre }));
  }
  writeFileSync(join(DOSSIER, 'imgs/categorie.svg'), ICONES.plugin('#ffffff', 28));
  // Le manifeste exige un PNG (256 et 512 px) : rendu une fois depuis images/plugin.svg, versionné tel quel.
  for (const f of ['plugin.png', 'plugin@2x.png']) copyFileSync(join(racine, 'images', f), join(DOSSIER, 'imgs', f));
  for (const f of ['CREDITS.txt', 'Apache-2.0.txt']) copyFileSync(join(racine, 'licences', f), join(DOSSIER, 'licences', f));
  copyFileSync(join(racine, 'ui/secours.html'), join(DOSSIER, 'ui/secours.html'));
  writeFileSync(join(DOSSIER, 'ui/touches.js'), `window.TOUCHES = ${JSON.stringify(lire('touches.json').map(({ touche: t, nom }) => ({ touche: t, nom })))};\n`);
  // Stream Deck 15 touches : modèle « 20GBA9901 » (MK.2), grille de 5 × 3.
  writeFileSync(join(DOSSIER, `${PROFIL_MK2}.streamDeckProfile`), profil({
    nom: 'Camion 15 touches', modele: '20GBA9901',
    cases: commandes.filter((c) => c.case).map((c) => [c.case, `${UUID}.${c.id}`, c.nom]),
  }));
  writeFileSync(join(DOSSIER, 'manifest.json'), JSON.stringify(manifeste(), null, 2) + '\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) ecrire();
