import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { EventEmitter } from 'node:events';
import { Aide } from '../src/aide.mjs';
import { DOSSIER } from '../outils/manifeste.mjs';

/** Faux programme d'aide : répond à chaque ligne. */
function faux(repondre) {
  const lances = [];
  const lancer = () => {
    const p = new EventEmitter();
    p.stdin = new PassThrough(); p.stdout = new PassThrough();
    setImmediate(() => p.emit('spawn'));
    p.stdin.setEncoding('utf8');
    p.stdin.on('data', (t) => { for (const l of t.split('\n').filter(Boolean)) { const r = repondre(JSON.parse(l)); if (r) p.stdout.write(JSON.stringify(r) + '\n'); } });
    lances.push(p);
    return p;
  };
  return { lancer, lances };
}

test('appui transmis avec la touche de secours ; relance après un arrêt', async () => {
  const recus = [];
  const f = faux((m) => { recus.push(m); return m.op === 'etat' ? { op: 'etat', devant: 'autre', profil: 'ok', commandes: {} } : { op: 'commande', id: m.id, appui: m.appui, ok: false, raison: 'jeu-derriere' }; });
  const a = new Aide({ chemin: 'x', lancer: f.lancer, relance: 20, periode: 1000 });
  const etat = new Promise((r) => a.once('etat', r));
  a.demarrer();
  assert.equal((await etat).devant, 'autre');
  const rep = new Promise((r) => a.once('commande', r));
  assert.equal(a.envoyer('feux', true, { touche: 'l', ctrl: false, shift: false, alt: false }), true);
  assert.equal((await rep).raison, 'jeu-derriere');
  assert.deepEqual(recus[1], { op: 'commande', id: 'feux', appui: true, secours: { touche: 'l', ctrl: false, shift: false, alt: false } });
  const arret = new Promise((r) => a.once('arret', r));
  f.lances[0].emit('exit');
  await arret;
  assert.equal(a.envoyer('feux', true), false);
  await new Promise((r) => a.once('pret', r));
  assert.equal(f.lances.length, 2);
  a.arreter();
});

const exe = `${DOSSIER}/bin/tch-touches.exe`;
test('programme introuvable : jamais « prêt », relancé plus tard', async () => {
  let essais = 0;
  const lancer = () => { essais++; const p = new EventEmitter(); p.stdin = new PassThrough(); p.stdout = new PassThrough(); setImmediate(() => p.emit('error', new Error('ENOENT'))); return p; };
  const a = new Aide({ chemin: 'absent.exe', lancer, relance: 10, periode: 1000 });
  let pret = false;
  a.on('pret', () => { pret = true; });
  a.demarrer();
  await new Promise((r) => setTimeout(r, 80));
  a.arreter();
  assert.equal(pret, false);
  assert.ok(essais >= 2);
});

test('longue ligne sans fin jetée, les réponses suivantes passent', async () => {
  let proc;
  const lancer = () => { const p = new EventEmitter(); p.stdin = new PassThrough(); p.stdout = new PassThrough(); proc = p; setImmediate(() => p.emit('spawn')); return p; };
  const a = new Aide({ chemin: 'x', lancer, periode: 60000 });
  a.demarrer();
  await new Promise((r) => a.once('pret', r));
  proc.stdout.write('x'.repeat(70 * 1024));
  const e = new Promise((r) => a.once('etat', r));
  proc.stdout.write('\n{"op":"etat","devant":"jeu"}\n');
  assert.equal((await e).devant, 'jeu');
  a.arreter();
});

test('vrai programme d’aide : état, et refus quand le jeu n’est pas devant', { skip: !existsSync(exe) && 'npm run aide d’abord' }, async () => {
  const a = new Aide({ chemin: exe, periode: 60000 });
  const etat = new Promise((r) => a.once('etat', r));
  a.demarrer();
  const e = await etat;
  assert.equal(e.devant, 'autre', 'pendant les essais, le jeu n’est pas au premier plan');
  assert.ok('feux' in e.commandes);
  const rep = new Promise((r) => a.once('commande', r));
  a.envoyer('feux', true);
  assert.deepEqual(await rep, { op: 'commande', id: 'feux', appui: true, ok: false, raison: 'jeu-derriere' });
  const inconnue = new Promise((r) => a.once('commande', r));
  a.envoyer('<x>', true);
  assert.equal((await inconnue).raison, 'inconnue');
  a.arreter();
});
