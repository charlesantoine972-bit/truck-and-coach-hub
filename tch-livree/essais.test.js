'use strict';
// Essais de TCH Livrée sur des fichiers fabriqués (aucun fichier du jeu n'est nécessaire).
const test = require('node:test');
const assert = require('node:assert');
const zlib = require('zlib');
const { jeton, lirePmd, lirePmg, trianglesUv } = require('./modele.js');
const { lireSii } = require('./sii.js');
const { png } = require('./png.js');
const { toile, remplir, tracer } = require('./dessin.js');

function enJeton(s) { let v = 0n; for (let i = s.length - 1; i >= 0; i--) v = v * 38n + BigInt(('\0' + '0123456789abcdefghijklmnopqrstuvwxyz_').indexOf(s[i])); return v; }

/** .pmg 0x15 minimal : 2 parties, 1 pièce chacune, un triangle par pièce, 2 jeux d'UV. */
function fauxPmg() {
  const b = Buffer.alloc(112 + 48 + 200 + 3 * 32 * 2 + 12);
  b[0] = 0x15; b.write('gmP', 1, 'latin1');
  b.writeInt32LE(2, 4); b.writeInt32LE(2, 8);
  const oPart = 112, oPiece = 160, oVert = 360, oIdx = oVert + 192;
  b.writeInt32LE(oPart, 76); b.writeInt32LE(oPiece, 84);
  ['eu', 'uk'].forEach((n, p) => { b.writeBigUInt64LE(enJeton(n), oPart + 24 * p); b.writeInt32LE(1, oPart + 24 * p + 8); b.writeInt32LE(p, oPart + 24 * p + 12); });
  for (let p = 0; p < 2; p++) {
    const o = oPiece + 100 * p, vb = oVert + 96 * p;
    b.writeInt32LE(3, o); b.writeInt32LE(3, o + 4); b.writeUInt32LE(0xfffff010, o + 8); b.writeInt32LE(2, o + 12); b.writeInt32LE(p, o + 16);
    b.writeInt32LE(32, o + 60); b.writeInt32LE(vb + 16, o + 72); b.writeInt32LE(oIdx + 6 * p, o + 96);
    [[0, 0], [1, 0], [0, 1]].forEach(([u, v], j) => {
      b.writeFloatLE(9, vb + 32 * j + 16); b.writeFloatLE(9, vb + 32 * j + 20); // jeu 0 : ailleurs
      b.writeFloatLE(u / 2 + p / 2, vb + 32 * j + 24); b.writeFloatLE(v / 2, vb + 32 * j + 28); // jeu 1 : peinture
    });
    b.writeUInt16LE(0, oIdx + 6 * p); b.writeUInt16LE(1, oIdx + 6 * p + 2); b.writeUInt16LE(2, oIdx + 6 * p + 4);
  }
  return b;
}

/** .pmd 0x04 minimal : 2 matériaux, 1 look, 2 variantes (default : eu seule, uk : uk seule). */
function fauxPmd() {
  const b = Buffer.alloc(64 + 8 + 16 + 16 + 16 + 16 + 8 + 64);
  const oLook = 64, oVar = 72, oLien = 88, oAttr = 104, oVal = 120, oMat = 136, oDon = 144;
  b.writeUInt32LE(4, 0); b.writeUInt32LE(2, 4); b.writeUInt32LE(1, 8); b.writeUInt32LE(2, 16); b.writeUInt32LE(2, 20);
  b.writeUInt32LE(1, 24); b.writeUInt32LE(4, 28);
  b.writeUInt32LE(oLook, 36); b.writeUInt32LE(oVar, 40); b.writeUInt32LE(oLien, 44); b.writeUInt32LE(oVal, 48); b.writeUInt32LE(oAttr, 52); b.writeUInt32LE(oMat, 56);
  b.writeBigUInt64LE(enJeton('default'), oLook);
  b.writeBigUInt64LE(enJeton('default'), oVar); b.writeBigUInt64LE(enJeton('uk'), oVar + 8);
  b.writeInt32LE(0, oLien); b.writeInt32LE(1, oLien + 4); b.writeInt32LE(0, oLien + 8); b.writeInt32LE(1, oLien + 12);
  b.writeBigUInt64LE(enJeton('visible'), oAttr); b.writeInt32LE(0, oAttr + 8); b.writeInt32LE(0, oAttr + 12);
  b.writeInt32LE(1, oVal); b.writeInt32LE(0, oVal + 4); // valeur de « visible » pour default puis pour uk
  b.writeUInt32LE(oDon, oMat); b.writeUInt32LE(oDon + 20, oMat + 4);
  b.write('peinture.mat\0', oDon, 'latin1'); b.write('/autre/verre.mat\0', oDon + 20, 'latin1');
  return b;
}

test('jeton SCS', () => {
  const b = Buffer.alloc(8); b.writeBigUInt64LE(enJeton('cabin_uk'));
  assert.strictEqual(jeton(b, 0), 'cabin_uk');
});

test('pmd : matériaux relatifs et absolus, variantes', () => {
  const d = lirePmd(fauxPmd(), 'vehicle/truck/x/cabin');
  assert.deepStrictEqual(d.looks[0].materiaux, ['vehicle/truck/x/cabin/peinture.mat', 'autre/verre.mat']);
  assert.deepStrictEqual(d.variantes.map(v => v.nom), ['default', 'uk']);
  // attribut « visible » : 1 pour la variante default, 0 pour uk
  assert.deepStrictEqual(d.variantes.map(v => v.visibles), [[true, true], [false, false]]);
});

test('pmd : version inconnue refusée', () => {
  const b = fauxPmd(); b.writeUInt32LE(3, 0);
  assert.throws(() => lirePmd(b, ''), /version 3/);
});

test('pmg : parties, pièces et UV du jeu demandé', () => {
  const g = lirePmg(fauxPmg());
  assert.deepStrictEqual(g.parties.map(p => [p.nom, p.premier, p.nombre]), [['eu', 0, 1], ['uk', 1, 1]]);
  assert.strictEqual(g.pieces[0].masque, 0xfffff010);
  assert.deepStrictEqual(trianglesUv(g, g.pieces[1], 1), [[[0.5, 0], [1, 0], [0.5, 0.5]]]);
  assert.deepStrictEqual(trianglesUv(g, g.pieces[0], 0)[0][0], [9, 9]);
  assert.deepStrictEqual(trianglesUv(g, g.pieces[0], 5), []);
});

test('pmg : points d\'attache lus ; accessoire posé, tourné et retourné', () => {
  const { poser } = require('./modele.js');
  const base = fauxPmg(), b = Buffer.concat([base, Buffer.alloc(44)]), o = base.length;
  b.writeInt32LE(1, 20); b.writeInt32LE(o, 80);
  b.writeBigUInt64LE(enJeton('s_mirror'), o);
  [1, 2, 3].forEach((x, k) => b.writeFloatLE(x, o + 8 + 4 * k));
  [0, 0, 1, 0].forEach((x, k) => b.writeFloatLE(x, o + 24 + 4 * k)); // demi-tour autour de y (w, x, y, z)
  const [l] = lirePmg(b).locateurs;
  assert.deepStrictEqual([l.nom, l.pos, l.q], ['s_mirror', [1, 2, 3], [0, 0, 1, 0]]);
  const m = { pos: Float32Array.from([0.5, 0, 0.25]), nor: Float32Array.from([1, 0, 0]), uv: new Float32Array(2), idx: new Uint16Array(0) };
  const arrondi = a => [...a].map(x => Math.round(x * 1000) / 1000 + 0);
  assert.deepStrictEqual(arrondi(poser(m, l).pos), [0.5, 2, 2.75]);
  assert.deepStrictEqual(arrondi(poser(m, l).nor), [-1, 0, 0]);
  assert.deepStrictEqual(arrondi(poser(m, l, true).pos), [1.5, 2, 2.75]);
  assert.deepStrictEqual(arrondi(m.pos), [0.5, 0, 0.25]); // le maillage d'origine (en cache) n'est pas modifié
});

test('véhicule de série : configuration du concessionnaire lue (pièces, accessoires, roues)', () => {
  const { lireConcessions } = require('./ensemble.js');
  const sii = "SiiNunit\n{\nvehicle : .truck\n{\n accessories[]: .data\n accessories[]: .chassis\n accessories[]: .cabin\n accessories[]: .paint\n accessories[]: .ftire\n accessories[]: .tire2\n accessories[]: .mirror\n}\nvehicle_accessory : .data\n{\n data_path: \"/def/vehicle/truck/marque.modele/data.sii\"\n}\nvehicle_accessory : .chassis\n{\n data_path: \"/def/vehicle/truck/marque.modele/chassis/4x2.sii\"\n}\nvehicle_accessory : .cabin\n{\n data_path: \"/def/vehicle/truck/marque.modele/cabin/haute.sii\"\n}\nvehicle_paint_job_accessory : .paint\n{\n data_path: \"/def/vehicle/truck/marque.modele/paint_job/c1.sii\"\n}\nvehicle_wheel_accessory : .ftire\n{\n offset: 0\n data_path: \"/def/vehicle/f_tire/1.sii\"\n}\nvehicle_wheel_accessory : .tire2\n{\n offset: 2\n data_path: \"/def/vehicle/trailer_wheel/r_tire/2.sii\"\n}\nvehicle_addon_accessory : .mirror\n{\n data_path: \"/def/vehicle/truck/marque.modele/accessory/s_mirror/peint.sii\"\n}\n}\n";
  const jeu = {
    lister: p => ({ 'def/vehicle/truck_dealer': { dirs: ['marque'], files: [] }, 'def/vehicle/truck_dealer/marque': { dirs: [], files: ['a.sii'] } }[p] || { dirs: [], files: [] }),
    lire: p => (p === 'def/vehicle/truck_dealer/marque/a.sii' ? Buffer.from(sii) : null),
  };
  assert.deepStrictEqual(lireConcessions(jeu), [{ fichier: 'a',
    data: 'def/vehicle/truck/marque.modele/data.sii',
    pieces: { chassis: 'def/vehicle/truck/marque.modele/chassis/4x2.sii', cabin: 'def/vehicle/truck/marque.modele/cabin/haute.sii' },
    addons: ['def/vehicle/truck/marque.modele/accessory/s_mirror/peint.sii'],
    roues: [{ p: 'def/vehicle/f_tire/1.sii', offset: 0 }, { p: 'def/vehicle/trailer_wheel/r_tire/2.sii', offset: 2 }],
  }]);
});

test('véhicule de série : point d\'attache d\'une pièce posée (caisse sur châssis), couleur rangée dans les drapeaux', () => {
  const { composer, avecCouleur } = require('./ensemble.js');
  const arrondi = a => a.map(x => Math.round(x * 1000) / 1000 + 0);
  const l = composer({ pos: [0, 3, 0], q: [0, 0, 1, 0] }, { nom: 'x', pos: [1, 0, 2], q: [1, 0, 0, 0] });
  assert.deepStrictEqual([l.nom, arrondi(l.pos), arrondi(l.q)], ['x', [-1, 3, -2], [0, 0, 1, 0]]);
  const d = avecCouleur(1 | 4, [34, 35, 38]);
  assert.deepStrictEqual([d & 0xff, d >>> 24, (d >>> 16) & 255, (d >>> 8) & 255], [5, 34, 35, 38]);
});

test('vue 3D de l\'appli : cabines selon le châssis, véhicule assemblé (livrée sur la pièce choisie, roues des deux côtés)', async () => {
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const app = path.join(__dirname, '..', 'app', 'fonctionnalites', 'livree');
  const ctx = { Math, Float32Array, Uint16Array, Uint8Array, DataView, TextDecoder, JSON, Set, Map, Array, String, Error };
  vm.runInNewContext(['vue3d.js', 'config3d.js'].map(f => fs.readFileSync(path.join(app, f), 'utf8')).join('\n')
    + '\nthis.api = { livreeHautsPour, livreeConfigDepart, livreeEquipement, livreeAssembler, livreeAccessoiresPour, livreeCorrespond };', ctx);
  const { livreeHautsPour, livreeConfigDepart, livreeEquipement, livreeAssembler, livreeAccessoiresPour, livreeCorrespond } = ctx.api;
  // Points d'attache au nom décliné (r_grill_a, r_grill_sh, doorsteps, toyseat1), mais pas un autre emplacement (f_light_chs)
  assert.deepStrictEqual([['r_grill_a', 'r_grill'], ['r_grill_sh', 'r_grill'], ['doorsteps', 'doorstep'], ['toyseat1', 'toyseat'], ['f_light_chs', 'f_light'], ['mirror_bar', 'mirror']].map(([n, t]) => livreeCorrespond(n, t)), [true, true, true, true, false, false]);
  const cat = {
    sorteHaut: 'cabin',
    modeles: [{ f: 'c.tch3d', l: [['wheel_f_0', -1, 0.5, 0, 1, 0, 0, 0], ['wheel_f_1', 1, 0.5, 0, 1, 0, 0, 0], ['sideskirt', 0, 0.5, 0, 1, 0, 0, 0]] },
      { f: 'h.tch3d', l: [] }, { f: 'r.tch3d', l: [] }, { f: 'a.tch3d', l: [] }],
    chassis: [{ id: 'A', nom: '4x2', m: 0, pour: [], acc: [] }, { id: 'B', nom: '8x4', m: 0, pour: [], acc: [] }],
    hauts: [{ id: 'H1', nom: 'Basse', m: 1, fen: -1, pour: ['A'], acc: [], partages: ['sideskirt.peint'] }, { id: 'H2', nom: 'Haute', m: 1, fen: -1, pour: ['B'], acc: [], partages: [] }],
    interieurs: [], accessoires: [{ id: 'sideskirt.peint', type: 'sideskirt', nom: 'Jupe', m: 3, pour: [], cle: '@@jupe@@' }, { id: 'sideskirt.chrome', type: 'sideskirt', nom: 'Jupe chromée', m: 3, pour: ['H2'], cle: '@@jupe_chrome@@' },
      { id: 'sunshld.toit', type: 'sunshld', nom: 'Pare-soleil', m: 3, pour: [] }],
    series: [{ nom: 's', chassis: 'A', haut: 'H1', interieur: null, acc: ['sideskirt.peint'], roues: [{ essieu: 'f', sorte: 'tire', offset: 0, m: 2 }] }],
  };
  assert.deepStrictEqual([...livreeHautsPour(cat, 'A')].map(h => h.id), ['H1']);
  const d = livreeConfigDepart(cat);
  assert.deepStrictEqual([d.chassis, d.haut, d.acc.size], ['A', 'H1', 0]);
  assert.deepStrictEqual([...livreeEquipement(cat, d).acc].map(a => a.id), ['sideskirt.peint']);
  // Choix un par un : « aucun » retire, un accessoire réservé à une autre cabine est ignoré ; seuls les emplacements
  // qui ont un point d'attache sont proposés (pas de point « sunshld » sur le châssis de l'essai)
  assert.deepStrictEqual([...livreeEquipement(cat, { ...d, acc: new Map([['sideskirt', null]]) }).acc], []);
  assert.deepStrictEqual([...livreeEquipement(cat, { ...d, acc: new Map([['sideskirt', 'sideskirt.chrome']]) }).acc].map(a => a.id), ['sideskirt.peint']);
  // Choix sur un emplacement sans point d'attache (pas de « sunshld » ici) : ignoré
  assert.deepStrictEqual([...livreeEquipement(cat, { ...d, acc: new Map([['sunshld', 'sunshld.toit']]) }).acc].map(a => a.id), ['sideskirt.peint']);
  // Accessoire sur accessoire : le gyrophare a son point sur la barre de toit ; retirer la barre le retire aussi
  const cat2 = { ...cat, modeles: [...cat.modeles, { f: 'b.tch3d', l: [['beacon', 0, 1, 0, 1, 0, 0, 0]] }],
    accessoires: [...cat.accessoires, { id: 'r_grill.barre', type: 'r_grill', nom: 'Barre', m: 4, pour: [] }, { id: 'beacon.g', type: 'beacon', nom: 'Gyro', m: 3, pour: [] }] };
  cat2.modeles[0] = { ...cat.modeles[0], l: [...cat.modeles[0].l, ['r_grill_a', 0, 2, 0, 1, 0, 0, 0]] };
  const avec = new Map([['r_grill', 'r_grill.barre'], ['beacon', 'beacon.g']]);
  assert.deepStrictEqual([...livreeEquipement(cat2, { ...d, acc: avec }).acc].map(a => a.id).sort(), ['beacon.g', 'r_grill.barre', 'sideskirt.peint']);
  assert.deepStrictEqual([...livreeEquipement(cat2, { ...d, acc: new Map([...avec, ['r_grill', null]]) }).acc].map(a => a.id), ['sideskirt.peint']);
  assert.deepStrictEqual([...livreeAccessoiresPour(cat, d).entries()].map(([t, l]) => [t, [...l].map(a => a.id)]), [['sideskirt', ['sideskirt.peint']]]);
  // Sans nom dans le jeu (pièce imposée, absente du menu du jeu) : pas proposé
  const sansNom = { ...cat, accessoires: cat.accessoires.map(a => (a.id === 'sideskirt.peint' ? { ...a, cle: '' } : a)) };
  assert.deepStrictEqual([...livreeAccessoiresPour(sansNom, d).keys()], []);
  const groupe = () => ({ drapeaux: 1, pos: Float32Array.from([0.2, 0, 0, 0.3, 0, 0, 0.2, 1, 0]), nor: new Float32Array(9), uv: new Float32Array(6), idx: Uint16Array.from([0, 1, 2]) });
  const v = await livreeAssembler(cat, d, async () => ({ groupes: [groupe()] }), { sorte: 'haut', id: 'H1' });
  const peints = [...v.groupes].map(g => g.drapeaux & 1);
  // châssis (repeint en gris), cabine (livrée), jupe partagée (livrée), deux roues
  assert.deepStrictEqual(peints, [0, 1, 1, 0, 0]);
  assert.ok(v.groupes[0].drapeaux >>> 8, 'pièce peinte sans livrée : couleur « peinture »');
  // Roues : face extérieure vers -x, donc retournée à droite (x = 1) et pas à gauche (x = -1)
  assert.deepStrictEqual([v.groupes[3].pos[0], v.groupes[4].pos[0]].map(x => Math.round(x * 10) / 10), [-0.8, 0.8]);
});

test('vue 3D de l\'appli : accessoires liés entre eux (pièce aéro seulement avec le pare-chocs aéro, pièce imposée)', () => {
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const app = path.join(__dirname, '..', 'app', 'fonctionnalites', 'livree');
  const ctx = { Math, Float32Array, Uint16Array, Uint8Array, DataView, TextDecoder, JSON, Set, Map, Array, String, Error };
  vm.runInNewContext(['vue3d.js', 'config3d.js'].map(f => fs.readFileSync(path.join(app, f), 'utf8')).join('\n') + '\nthis.eq = livreeEquipement;', ctx);
  const pts = ['f_bumper', 'f_intake_cab', 'f_intake_chs'].map(n => [n, 0, 0, 0, 1, 0, 0, 0]);
  const acc = (id, pour = [], plus = {}) => ({ id, type: id.split('.')[0], nom: id, m: 1, pour, usine: true, cle: '', force: [], defauts: [], ...plus });
  const cat = {
    modeles: [{ f: 'c', l: pts }, { f: 'a', l: [] }],
    chassis: [{ id: 'A', m: 0, pour: [], acc: [] }],
    hauts: [{ id: 'N', m: 0, pour: [], acc: ['f_bumper.normal'] }, { id: 'AE', m: 0, pour: [], acc: [] }],
    interieurs: [],
    accessoires: [acc('f_bumper.aero', ['AE']), acc('f_bumper.normal', ['N']),
      acc('f_intake_cab.aero', ['aero.marque.modele.f_bumper']),
      acc('f_intake_cab.origine', ['normal.marque.modele.f_bumper'], { cle: '@@f_intake_cab_stock@@', force: ['f_intake_chs.origine'] }),
      acc('f_intake_cab.exclusif', ['normal.marque.modele.f_bumper']),
      acc('f_intake_chs.aero'), acc('f_intake_chs.origine')],
    series: [{ nom: 's', chassis: 'A', haut: 'AE', interieur: null, acc: ['f_bumper.aero', 'f_intake_cab.aero', 'f_intake_chs.aero'], roues: [] }],
  };
  const ids = haut => [...ctx.eq(cat, { chassis: 'A', haut, acc: new Map() }).acc].map(a => a.id).sort();
  assert.deepStrictEqual(ids('AE'), ['f_bumper.aero', 'f_intake_cab.aero', 'f_intake_chs.aero']);
  // Cabine normale : la série aéro ne va pas ; pièce d'origine de la grille, qui impose sa grille de châssis
  assert.deepStrictEqual(ids('N'), ['f_bumper.normal', 'f_intake_cab.origine', 'f_intake_chs.origine']);
});

test('panneau de configuration (module autonome) : parties du véhicule, cabine qui ne va pas sur le châssis', () => {
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const app = path.join(__dirname, '..', 'app', 'fonctionnalites', 'livree');
  const ctx = { Math, Float32Array, Uint16Array, Uint8Array, DataView, TextDecoder, JSON, Set, Map, Array, String, Error, Object };
  vm.runInNewContext(['vue3d.js', 'config3d.js', 'panneau-config3d.js'].map(f => fs.readFileSync(path.join(app, f), 'utf8')).join('\n')
    + '\nthis.partie = livreePartie; this.apres = livreeChoixApres;', ctx);
  assert.deepStrictEqual(['f_intake_cab', 'badge', 'r_grill_a', 'sideskirt', 'r_bumper', 'f_light_top', 'toyseat', 'inconnu'].map(ctx.partie),
    ['Avant', 'Avant', 'Toit', 'Côtés et châssis', 'Arrière', 'Feux', 'Intérieur', 'Autres']);
  const cat = { chassis: [{ id: 'A', nom: '4x2' }, { id: 'B', nom: '6x2' }], hauts: [{ id: 'H1', nom: 'Basse', pour: ['A'] }, { id: 'H2', nom: 'Haute', pour: ['B'] }],
    series: [{ chassis: 'B', haut: 'H2' }], accessoires: [] };
  const r = ctx.apres(cat, { chassis: 'A', haut: 'H2', acc: new Map() }, 'haut', 'Cabine');
  assert.strictEqual(r.choix.chassis, 'B');
  assert.match(r.note, /6x2/);
  const r2 = ctx.apres(cat, { chassis: 'B', haut: 'H1', acc: new Map() }, 'chassis', 'Cabine');
  assert.strictEqual(r2.choix.haut, 'H2');
});

test('GDeflate : flux à une tuile, bloc stocké réparti sur les voies ; en-tête refusé', () => {
  const { gdeflate } = require('./gdeflate.js');
  // Voie 0 : BFINAL 1, BTYPE 00, LEN 2 (16 bits), puis le premier octet ; voie 1 : le second octet (un octet par voie)
  const tuile = Buffer.alloc(128);
  tuile.writeUInt32LE((1 | (0 << 1) | (2 << 3) | (0x41 << 19)) >>> 0, 0);
  tuile.writeUInt32LE(0x42, 4);
  const tete = Buffer.alloc(12);
  tete[0] = 4; tete[1] = 0xfb; tete.writeUInt16LE(1, 2); tete.writeUInt32LE(1 | (2 << 2), 4); tete.writeUInt32LE(128, 8);
  assert.strictEqual(gdeflate(Buffer.concat([tete, tuile]), 2).toString('latin1'), 'AB');
  assert.throws(() => gdeflate(Buffer.from([1, 2, 3, 4, 5, 6, 7, 8])), /en-tête/);
});

test('texture de la vue 3D : écrite par tch-livree, relue par l\'appli', () => {
  const { texture3d } = require('./textures.js'), vm = require('vm'), fs = require('fs'), path = require('path');
  const ctx = { Math, Float32Array, Uint16Array, Uint8Array, DataView, TextDecoder, JSON, Set, Map, Array, String, Error };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'fonctionnalites', 'livree', 'vue3d.js'), 'utf8') + '\nthis.lire = livreeLireTexture;', ctx);
  const b = texture3d({ format: 'bc1', l: 8, h: 4, mips: [Buffer.alloc(16, 7), Buffer.alloc(8, 1), Buffer.alloc(8, 2), Buffer.alloc(8, 3)] });
  const t = ctx.lire(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.deepStrictEqual([t.format, t.l, t.h, t.mips.length, t.mips[0].length, t.mips[3][0]], [1, 8, 4, 4, 16, 3]);
});

test('pmg : autre version refusée', () => {
  const b = fauxPmg(); b[0] = 0x13;
  assert.throws(() => lirePmg(b), /0x13/);
});

test('sii : blocs, tableaux, include et commentaires', () => {
  const fichiers = {
    'def/a.sii': 'SiiNunit\n{\naccessory_cabin_data : l2h2.volvo.fh.cabin\n{\n@include "b.sui"\n\tmodel: "/vehicle/c.pmd" # commentaire\n\tsuitable_for[]: "x.cabin"\n\tsuitable_for[]: "y.cabin"\n}\n}\n',
    'def/b.sui': '\tname: "@@cabin_gt@@"\n\tvariant: default\n',
  };
  const [b] = lireSii(p => (fichiers[p] ? Buffer.from(fichiers[p]) : null), 'def/a.sii');
  assert.strictEqual(b.classe, 'accessory_cabin_data');
  assert.strictEqual(b.nom, 'l2h2.volvo.fh.cabin');
  assert.deepStrictEqual(b.champs, { name: '@@cabin_gt@@', variant: 'default', model: '/vehicle/c.pmd', suitable_for: ['x.cabin', 'y.cabin'] });
});

test('sii : fichier absent ou binaire ignoré', () => {
  assert.deepStrictEqual(lireSii(() => null, 'x.sii'), []);
  assert.deepStrictEqual(lireSii(() => Buffer.from([0x53, 0x63, 0x73, 0x43, 0, 1]), 'x.sii'), []);
});

test('dessin : voile dans le triangle, trait sur les arêtes', () => {
  const t = toile(16);
  const tri = [[[0, 0], [1, 0], [0, 1]]];
  remplir(t, tri, [10, 10, 10, 13]); tracer(t, tri, [0, 0, 0, 255]);
  const a = (x, y) => t.px[(y * 16 + x) * 4 + 3];
  assert.strictEqual(a(3, 3), 13);   // intérieur
  assert.strictEqual(a(15, 15), 0);  // dehors
  assert.strictEqual(a(0, 5), 255);  // arête
});

test('png : en-tête et données décompressables', () => {
  const f = png(2, 1, Buffer.from([255, 0, 0, 255, 0, 0, 0, 0]));
  assert.strictEqual(f.toString('latin1', 1, 4), 'PNG');
  const debut = f.indexOf('IDAT') + 4, long = f.readUInt32BE(debut - 8);
  assert.deepStrictEqual([...zlib.inflateSync(f.subarray(debut, debut + long))], [0, 255, 0, 0, 255, 0, 0, 0, 0]);
});

test('noms de fichiers sûrs (données du jeu ou d\'un mod)', () => {
  const { nomFichier } = require('./gabarits.js');
  assert.strictEqual(nomFichier(String.raw`x\..\..\Windows\evil`), 'x-..-..-Windows-evil');
  assert.strictEqual(nomFichier('a/../b'), 'a-..-b');
  assert.strictEqual(nomFichier('..'), '_');
  assert.strictEqual(nomFichier(' . '), '_');
  assert.strictEqual(nomFichier('CON'), '_CON');
  assert.strictEqual(nomFichier('nul.txt'), '_nul.txt');
  assert.strictEqual(nomFichier('Globetrotter XL. '), 'Globetrotter XL');
});

test('sii : inclusion de soi-même bornée', () => {
  const bombe = 'SiiNunit\n{\na : b\n{\n' + '@include "x.sui"\n'.repeat(10) + '}\n}\n';
  const t0 = Date.now();
  const r = lireSii(p => Buffer.from(p.endsWith('.sui') ? '@include "x.sui"\n'.repeat(10) : bombe), 'def/a.sii');
  assert.strictEqual(r.length, 1);
  assert.ok(Date.now() - t0 < 2000);
});

test('pmg malformé : indice de sommet hors limites et UV aberrants ignorés', () => {
  const b = fauxPmg();
  const g = lirePmg(b);
  b.writeUInt16LE(7, g.pieces[0].triangles + 2); // sommet 7 alors qu'il y en a 3
  assert.deepStrictEqual(trianglesUv(g, g.pieces[0], 1), []);
  assert.deepStrictEqual(trianglesUv(g, { ...g.pieces[1], pas: 0 }, 1), []);
  assert.deepStrictEqual(trianglesUv(g, g.pieces[1], -1), []);
  const t = toile(64), t0 = Date.now();
  tracer(t, [[[0, 0], [1e9, 0], [0, Infinity]]], [0, 0, 0, 255]);
  remplir(t, [[[0, 0], [1e9, 0], [0, 1]]], [0, 0, 0, 255]);
  assert.ok(Date.now() - t0 < 1000);
});

test('dessin : toile aux proportions de la texture (2:1 pour un car)', () => {
  const t = toile(32, 16);
  const tri = [[[0, 0], [1, 0], [0, 1]]];
  remplir(t, tri, [10, 10, 10, 13]); tracer(t, tri, [0, 0, 0, 255]);
  assert.strictEqual(t.px.length, 32 * 16 * 4);
  const a = (x, y) => t.px[(y * 32 + x) * 4 + 3];
  assert.strictEqual(a(31, 0), 255);  // coin haut droit : u = 1 sur toute la largeur
  assert.strictEqual(a(0, 15), 255);  // coin bas gauche : v = 1 sur toute la hauteur
  assert.strictEqual(a(20, 4), 13);   // intérieur
  assert.strictEqual(a(30, 14), 0);   // dehors
});
