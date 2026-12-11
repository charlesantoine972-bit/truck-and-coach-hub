// Entreprise → VTC (lot 11 de la 1.2) : fiche chauffeur, Discord de la VTC, Prêt pour le convoi.
// Calculs purs sur des données fabriquées (sans navigateur), et branchement dans l'interface et le pont.
// La logique du webhook (adresse, chiffrement, activation, messages) est testée en Rust (tch-discord, webhook.rs).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const FICHIERS = ['app/fonctionnalites/feuille-de-route/rentabilite.js', 'app/fonctionnalites/vtc/fiche.js', 'app/fonctionnalites/vtc/convoi.js'];

function charger(activeGame = 'ets2') {
  const ctx = { activeGame, fmt: (n) => n.toLocaleString('fr-FR'), escM: (x) => String(x), Date, Math, Number, JSON, Object, Array, String, Set, Uint8Array,
    km: (n) => (n == null ? '–' : Math.round(n).toLocaleString('fr-FR') + ' km'), kpi: (l, v) => `${l}:${v}` };
  vm.runInNewContext(FICHIERS.map(lire).join('\n') + '\nthis.api = { vtcFiche, vtcFicheLignes, vtcPdf, vtcLireListe, vtcComparer, vtcControles, vtcNorm };', ctx);
  return ctx.api;
}
const A = charger();
const plain = (x) => JSON.parse(JSON.stringify(x));

// Mercredi 9 décembre 2026, midi (heure locale)
const MAINTENANT = new Date(2026, 11, 9, 12).getTime();
const jour = (n) => { const d = new Date(2026, 11, 9 + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const livree = (over = 0, damage = 0, amendes = 0) => ({ status: 'livrée', game: 'ets2', from: 'Lyon', to: 'Paris', distance: 465, revenue: 10000, expenses: 0, overPct: over, damage,
  expenseItems: Array.from({ length: amendes }, () => ({ type: 'amende', amount: 100, offence: 'speeding' })) });

test('fiche chauffeur : km, livraisons, note moyenne du débrief, régularité', () => {
  const totals = { loaded: 12345.6, empty: 2100.4, deliveries: 42 };
  const jobs = [livree(), livree(10), livree(0, 0, 2), { status: 'annulée', overPct: 90 }];
  // 100, 80 (10 % d'excès → −20), 80 (2 amendes → −20) : moyenne 87 → B
  const days = { [jour(0)]: { loaded: 50, empty: 3 }, [jour(-1)]: { loaded: 10, empty: 0 }, [jour(-2)]: { loaded: 0, empty: 0 },
    [jour(-20)]: { loaded: 5, empty: 0 }, [jour(-29)]: { loaded: 0, empty: 7 }, [jour(-30)]: { loaded: 99, empty: 0 }, [jour(-60)]: { loaded: 1, empty: 0 } };
  const f = plain(A.vtcFiche(totals, jobs, days, MAINTENANT));
  assert.deepEqual(f, { kmCharges: 12345.6, kmVide: 2100.4, livraisons: 42, notees: 3, moyenne: 87, lettre: 'B',
    jours30: 4, semaines8: 3, depuis: jour(-60), vide: false });
  // 30 derniers jours : 9 et 8 décembre, 19 et 10 novembre (le 7 décembre n'a aucun km ; le 9 novembre, −30, est hors période).
  // Semaines (lundi → dimanche) : celle du 7 décembre, du 16 novembre et du 9 novembre ; le 10 octobre (−60) est hors des 8 semaines.
  const lignes = plain(A.vtcFicheLignes(f));
  assert.deepEqual(lignes.map((l) => l[0]), ['Km chargés', 'Km à vide', 'Livraisons', 'Note moyenne', 'Régularité', 'Semaines actives']);
  assert.equal(lignes[3][1], 'B (87/100)');
  assert.equal(lignes[4][1], '4 jours sur 30');
});

test('fiche chauffeur : historique vide = fiche vide, rien d’inventé', () => {
  const f = plain(A.vtcFiche({}, [], {}, MAINTENANT));
  assert.equal(f.vide, true);
  assert.equal(f.moyenne, null);
  assert.equal(f.lettre, null);
  assert.equal(f.depuis, null);
  assert.equal(A.vtcFicheLignes(f)[3][1], '—');
  assert.equal(plain(A.vtcFiche(undefined, undefined, undefined, MAINTENANT)).vide, true);
});

test('fiche chauffeur : PDF d’une page avec l’image, table des positions exacte', () => {
  const jpeg = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 0xFF, 0xD9]);
  const pdf = A.vtcPdf(jpeg, 1200, 675);
  const texte = Buffer.from(pdf).toString('latin1');
  assert.ok(texte.startsWith('%PDF-1.4\n'));
  assert.ok(texte.endsWith('%%EOF\n'));
  assert.ok(texte.includes('/Width 1200 /Height 675') && texte.includes('/Filter /DCTDecode /Length 9'));
  assert.ok(Buffer.from(pdf).includes(Buffer.from(jpeg)), 'image intégrée telle quelle');
  const xref = Number(texte.match(/startxref\n(\d+)\n/)[1]);
  assert.ok(texte.slice(xref).startsWith('xref\n0 7\n'));
  const positions = [...texte.slice(xref).matchAll(/(\d{10}) 00000 n \n/g)].map((m) => Number(m[1]));
  assert.equal(positions.length, 6);
  positions.forEach((p, i) => assert.ok(texte.slice(p).startsWith(`${i + 1} 0 obj\n`), `objet ${i + 1} à sa position`));
  // A4 paysage, image centrée dans les marges de 36 pt
  assert.ok(texte.includes('/MediaBox [0 0 842 595]') && /q 770 0 0 433\.13 36 80\.94 cm \/Im0 Do Q/.test(texte));
});

const MODS = [
  { nom: 'ProMods 2.71', cle: 'promods-271', workshopId: null, fichiers: ['promods-map-v271.scs'], actifDans: ['Maywood'] },
  { nom: 'Real Traffic Density', cle: 'mod_workshop_package.0000000001234567', workshopId: '1234567', fichiers: ['rtd.scs'], actifDans: ['Maywood', 'Solo'] },
  { nom: 'Sound Fixes Pack', cle: 'sfp', workshopId: '7654321', fichiers: ['sound_fixes_pack.scs'], actifDans: ['Solo'] },
  { nom: 'Skin Maywood', cle: 'skin', workshopId: null, fichiers: ['skin_maywood.zip'], actifDans: ['Maywood'] }
];

test('convoi : liste collée (noms, fichiers, liens du Workshop), doublons et commentaires ignorés', () => {
  const l = plain(A.vtcLireListe('# Convoi du vendredi\n- ProMods 2.71\n\nhttps://steamcommunity.com/sharedfiles/filedetails/?id=1234567\n2. sound_fixes_pack.scs\n7654321\nPromods 2.71\nMod inconnu\r\n'));
  assert.deepEqual(l, [
    { texte: 'ProMods 2.71', nom: 'promods 2 71' },
    { texte: 'https://steamcommunity.com/sharedfiles/filedetails/?id=1234567', id: '1234567' },
    { texte: 'sound_fixes_pack.scs', nom: 'sound fixes pack' },
    { texte: '7654321', id: '7654321' },
    { texte: 'Mod inconnu', nom: 'mod inconnu' }
  ]);
  assert.equal(A.vtcNorm('Éclairage_Réaliste.SCS'), 'eclairage realiste');
});

test('convoi : mods actifs, pas actifs dans ce profil, introuvables, et actifs en plus', () => {
  const demandes = A.vtcLireListe('ProMods 2.71\nhttps://steamcommunity.com/sharedfiles/filedetails/?id=1234567\nsound_fixes_pack.scs\nMod inconnu');
  const c = plain(A.vtcComparer(demandes, MODS, 'Maywood'));
  assert.deepEqual(c.lignes.map((x) => [x.etat, x.mod]), [['actif', 'ProMods 2.71'], ['actif', 'Real Traffic Density'], ['inactif', 'Sound Fixes Pack'], ['absent', null]]);
  assert.deepEqual(c.enPlus, ['Skin Maywood']);
  assert.equal(c.manquants, 2);
  // Une autre version ne compte pas : ProMods 2.70 demandé, 2.71 installé
  assert.equal(A.vtcComparer(A.vtcLireListe('ProMods 2.70'), MODS, 'Maywood').lignes[0].etat, 'absent');
});

test('convoi : 128 places, profil et plugin vérifiés ; tout prêt seulement si tout est bon', () => {
  const demandes = A.vtcLireListe('ProMods 2.71\nskin_maywood.zip');
  const comparaison = A.vtcComparer(demandes, MODS, 'Maywood');
  const pluginOk = [{ id: 'ets2', status: 'ok' }, { id: 'ats', status: 'error' }];
  const tout = plain(A.vtcControles({ analyse: { mods: MODS }, demandes, comparaison, profil: 'Maywood', convoi: { found: true, size: 128 }, plugin: pluginOk }));
  assert.deepEqual(tout.map((x) => [x.titre, x.etat]), [['Mods', 'ok'], ['128 places', 'ok'], ['Profil', 'ok'], ['Plugin', 'ok']]);
  const mauvais = plain(A.vtcControles({ analyse: { mods: MODS }, demandes: A.vtcLireListe('Sound Fixes Pack\nMod inconnu'),
    comparaison: A.vtcComparer(A.vtcLireListe('Sound Fixes Pack\nMod inconnu'), MODS, 'Maywood'), profil: null, convoi: { found: true, size: 8 }, plugin: [{ id: 'ets2', status: 'error' }] }));
  assert.deepEqual(mauvais.map((x) => x.etat), ['non', 'non', 'non', 'non']);
  assert.match(mauvais[0].detail, /1 introuvable sur ce PC : installe-le .* ; 1 installé mais pas actif dans ce profil : active-le dans le Gestionnaire/);
  assert.match(mauvais[1].detail, /réglé à 8 places/);
  assert.equal(mauvais[1].vue, 'at-jeu', 'le réglage se fait à son endroit habituel');
  const sansRien = plain(A.vtcControles({ analyse: null, demandes: [], comparaison: { lignes: [], enPlus: [], manquants: 0 }, profil: 'Maywood', convoi: { found: false }, plugin: [] }));
  assert.deepEqual(sansRien.map((x) => x.etat), ['attention', 'attention', 'ok', 'non']);
  // ATS : le plugin d'ETS2 ne compte pas
  const B = charger('ats');
  assert.equal(plain(B.vtcControles({ analyse: null, demandes: [], comparaison: { manquants: 0 }, profil: 'x', convoi: null, plugin: pluginOk }))[3].etat, 'non');
});

test('VTC branché : menu d’Entreprise (plus dans l’espace du jeu), pages, pont, contrat, sans style en ligne', () => {
  const html = lire('app/index.html');
  const hub = html.slice(html.indexOf('<nav class="navscroll" id="navHub"'), html.indexOf('</nav>', html.indexOf('id="navHub"')));
  const ent = html.slice(html.indexOf('id="navEntreprise"'), html.indexOf('</nav>', html.indexOf('id="navEntreprise"')));
  for (const v of ['vtc-fiche', 'vtc-discord', 'vtc-convoi']) {
    assert.ok(ent.includes(`data-view="${v}"`), `${v} dans le menu d’Entreprise`);
    assert.ok(!hub.includes(v), `${v} plus dans le menu de l’espace du jeu`);
    const sec = html.slice(html.indexOf(`<section id="v-${v}"`), html.indexOf('</section>', html.indexOf(`<section id="v-${v}"`)));
    assert.ok(sec.length > 100 && !/style="/.test(sec), `section v-${v} présente, sans style en ligne`);
  }
  // une page VTC ouvre l’espace Entreprise (son menu, avec Retour)
  assert.ok(/ENT_VIEWS = \[[^\]]*'vtc-fiche', 'vtc-discord', 'vtc-convoi'\]/.test(lire('app/commun/navigation.js')), 'pages VTC dans ENT_VIEWS');
  for (const f of ['fiche.js', 'discord.js', 'convoi.js', 'vtc.js']) {
    assert.ok(html.includes(`<script src="fonctionnalites/vtc/${f}"></script>`), f);
    assert.ok(lire(`app/fonctionnalites/vtc/${f}`).split('\n').length < 300, `${f} : moins de 300 lignes`);
  }
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(lire('app/fonctionnalites/vtc/vtc.css')), 'couleurs en tokens seulement');
  const pont = lire('diamond/coquille/src/pont.js'), contrat = lire('CONTRAT-NOYAU.md');
  for (const f of ['exporterFiche', 'webhook', 'webhookEnregistrer', 'webhookEffacer', 'webhookActiver', 'webhookEssai', 'webhookSemaine']) {
    assert.ok(pont.includes(`'vtc.${f}'`), `pont : vtc.${f}`);
    assert.ok(contrat.includes(`\`vtc.${f}(`), `contrat : vtc.${f}`);
  }
});
