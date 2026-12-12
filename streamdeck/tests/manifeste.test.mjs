import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { DOSSIER, manifeste, PROFIL_MK2, UUID } from '../outils/manifeste.mjs';
import { crc32, dossierPage, profil } from '../outils/profils.mjs';
import { ICONES, touche } from '../src/dessins.mjs';
import { PICTOS } from '../src/pictos.mjs';

const lire = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const commandes = lire('../commandes.json');

test('manifest.json à jour (npm run build)', () => {
  assert.deepEqual(JSON.parse(readFileSync(`${DOSSIER}/manifest.json`, 'utf8')), manifeste());
});

test('une action par commande, sans multi-action ni doublon, chacune avec son icône', () => {
  const m = manifeste();
  assert.ok(commandes.length >= 10 && commandes.length <= 15);
  assert.equal(new Set(m.Actions.map((a) => a.UUID)).size, commandes.length);
  for (const a of m.Actions) {
    assert.ok(a.UUID.startsWith(UUID + '.'));
    assert.equal(a.SupportedInMultiActions, false);
    assert.deepEqual(a.Controllers, ['Keypad']);
  }
  for (const c of commandes) assert.ok(ICONES[c.id], c.id);
});

test('nom du plugin sans marque d’autrui', () => {
  assert.doesNotMatch(manifeste().Name, /stream ?deck|euro truck|american truck|scs/i);
});

test('libellés courts (une ligne de 13 caractères au plus)', () => {
  for (const c of commandes) assert.ok(!c.titre.includes('\n') && [...c.titre].length <= 13, c.id);
});

test('un message remplace le nom, sauf sur une touche prête (secours)', () => {
  assert.match(touche({ icone: 'contact', titre: 'Contact', note: 'Maj+K' }), />Contact</);
  assert.match(touche({ icone: 'contact', titre: 'Contact', etat: 'indispo', note: 'Non réglée' }), />Non réglée</);
});

test('pictogrammes crédités, avec leur licence', () => {
  const credits = readFileSync(`${DOSSIER}/licences/CREDITS.txt`, 'utf8');
  for (const p of Object.values(PICTOS)) if (p.mdi) assert.ok(credits.includes(p.mdi), p.mdi);
  assert.match(readFileSync(`${DOSSIER}/licences/Apache-2.0.txt`, 'utf8'), /Apache License\s+Version 2\.0/);
});

test('icône du plugin en PNG de 256 et 512 px', () => {
  for (const [f, t] of [['plugin.png', 256], ['plugin@2x.png', 512]]) {
    const b = readFileSync(`${DOSSIER}/imgs/${f}`);
    assert.deepEqual([b.toString('latin1', 1, 4), b.readUInt32BE(16), b.readUInt32BE(20)], ['PNG', t, t]);
  }
});

test('profil 15 touches : les 15 cases de la grille 5 × 3, une seule fois chacune', () => {
  const cases = commandes.map((c) => c.case);
  assert.equal(new Set(cases).size, 15);
  for (const c of cases) { const [x, y] = c.split(',').map(Number); assert.ok(x >= 0 && x < 5 && y >= 0 && y < 3, c); }
});

test('nom de dossier des pages comme les profils d’Elgato', () => {
  assert.equal(dossierPage('a1d66fc0-5847-44eb-a7a9-951aa75a58bd'), 'K7B6WG2O8T2EN9T9IKDAEMIONKZ');
  assert.equal(dossierPage('ffc25978-2fa8-4ae5-b659-695ea4f2c272'), 'WW15IV1FL15EBDIPD5FA9SM2E8Z');
});

test('archive du profil lisible : manifestes et actions', () => {
  const z = profil({ nom: 'Essai', modele: '20GBA9901', cases: [['0,0', `${UUID}.feux`, 'Feux']] });
  const fichiers = [];
  for (let i = 0; z.readUInt32LE(i) === 0x04034b50;) {
    const taille = z.readUInt32LE(i + 18), n = z.readUInt16LE(i + 26), nom = z.toString('utf8', i + 30, i + 30 + n);
    const donnees = inflateRawSync(z.subarray(i + 30 + n, i + 30 + n + taille));
    assert.equal(crc32(donnees), z.readUInt32LE(i + 14));
    fichiers.push([nom, JSON.parse(donnees)]);
    i += 30 + n + taille;
  }
  assert.equal(fichiers.length, 3);
  const [, racine] = fichiers[0];
  assert.equal(racine.Version, '2.0');
  assert.equal(racine.Device.Model, '20GBA9901');
  assert.ok(fichiers[1][0].endsWith(`Profiles/${dossierPage(racine.Pages.Pages[0])}/manifest.json`));
  assert.equal(fichiers[1][1].Controllers[0].Actions['0,0'].UUID, `${UUID}.feux`);
  assert.ok(fichiers[2][0].includes(dossierPage(racine.Pages.Default)));
  assert.ok(manifeste().Profiles.some((p) => p.Name === PROFIL_MK2 && p.DeviceType === 0));
});
