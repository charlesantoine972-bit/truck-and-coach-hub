import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vue } from '../src/vue.mjs';

const feux = { id: 'feux' }, contact = { id: 'contact' };
const etat = { devant: 'jeu', profil: 'ok', commandes: { feux: true, contact: false } };
const ctx = (e, refus = new Map()) => ({ aide: true, etat: e, refus });

test('programme d’aide arrêté', () => {
  assert.deepEqual(vue(feux, { aide: false }), { etat: 'indispo', note: 'Aide arrêtée' });
});

test('touche du profil, sinon secours, sinon « Touche non réglée »', () => {
  assert.deepEqual(vue(feux, ctx(etat)), { etat: 'neutre', note: '' });
  assert.deepEqual(vue(contact, ctx(etat)), { etat: 'indispo', note: 'Non réglée' });
  assert.deepEqual(vue(contact, ctx(etat), 'Maj+K'), { etat: 'neutre', note: 'Maj+K' });
});

test('profil illisible : le secours marche quand même', () => {
  const e = { ...etat, profil: 'format', commandes: {} };
  assert.deepEqual(vue(feux, ctx(e)), { etat: 'indispo', note: 'Profil illisible' });
  assert.equal(vue(feux, ctx(e), 'L').etat, 'neutre');
});

test('jeu en administrateur', () => {
  assert.deepEqual(vue(feux, ctx({ ...etat, devant: 'admin' })), { etat: 'indispo', note: 'Jeu en admin' });
});

test('refus affiché 2,5 s puis oublié', () => {
  const refus = new Map([['feux', { raison: 'jeu-derriere', jusqua: 1000 }]]);
  assert.deepEqual(vue(feux, ctx(etat, refus), '', 500), { etat: 'refus', note: 'Jeu pas devant' });
  assert.equal(vue(feux, ctx(etat, refus), '', 1500).etat, 'neutre');
});
