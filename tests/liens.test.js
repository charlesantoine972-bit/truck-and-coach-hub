// Liens internes (Diamond 1.2, lot 1) : chaque entrée de menu, de la barre globale, de la liste des espaces et chaque
// lien interne (data-view, data-gopage) mène à une page qui existe et s'affiche ; Retour ramène d'où l'on vient.
// Dans un vrai navigateur (Chromium de Playwright), sans le pont Tauri. Sans Playwright, le test est sauté.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* pas de navigateur : test sauté */ }

const PAGE = 'file://' + path.join(__dirname, '..', 'app', 'index.html');

// Exécuté dans la page : la page affichée existe, une seule section est visible, et l'ancien menu Market ne revient pas.
function etat() {
  const visibles = [...document.querySelectorAll('main > section')].filter((s) => !s.classList.contains('hidden'));
  const vue = state.view, secId = vue.startsWith('mk-cat:') ? 'mk-cat' : vue.startsWith('mk-item:') ? 'mk-item' : vue;
  const navMarket = document.getElementById('navMarket');
  return {
    vue, rail: document.documentElement.dataset.rail || '',
    choixDuJeu: !document.getElementById('launcher').classList.contains('hidden'),
    sectionExiste: !!document.getElementById('v-' + secId),
    visibles: visibles.map((s) => s.id),
    ancienMenuMarket: !!navMarket && !navMarket.classList.contains('hidden') && getComputedStyle(document.querySelector('.side')).display !== 'none'
  };
}

async function ouvrir(navigateur) {
  const page = await navigateur.newPage({ viewport: { width: 1366, height: 860 }, reducedMotion: 'reduce' });
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(PAGE);
  await page.waitForTimeout(300);
  // Comme dans Diamond : marque de l'édition, jeu choisi (ETS2), Éditeur de partie affiché
  await page.evaluate(() => { document.documentElement.dataset.edition = 'diamond'; });
  await page.click('[data-game="ets2"]');
  await page.waitForTimeout(150);
  await page.evaluate(() => { applyAtelier(true); showLauncher(false); go('accueil'); });
  return { page, erreurs };
}

test('liens : chaque entrée de menu et lien interne mène à une page existante', { skip: !chromium && 'Playwright absent' }, async (t) => {
  let navigateur;
  try { navigateur = await chromium.launch(); } catch (e) { t.skip('navigateur de Playwright non installé'); return; }
  try {
    const { page, erreurs } = await ouvrir(navigateur);
    // 1. Toutes les destinations data-view / data-gopage écrites dans l'interface ont leur section
    const cibles = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-view], [data-gopage]')].map((e) => e.dataset.view || e.dataset.gopage))]);
    assert.ok(cibles.length > 20, 'destinations trouvées : ' + cibles.length);
    const manquantes = await page.evaluate((c) => c.filter((v) => !document.getElementById('v-' + (v.startsWith('mk-cat:') ? 'mk-cat' : v))), cibles);
    assert.deepStrictEqual(manquantes, [], 'destinations sans page');
    // 2. Chaque entrée de menu visible de chaque espace mène à une page affichée (une seule section visible)
    const echecs = [];
    for (const espace of ['accueil', 'at-saves', 'at-carriere', 'entreprise']) {
      const entrees = await page.evaluate((v) => { go(v); return [...document.querySelectorAll('.side .navbtn[data-view]')].filter((b) => b.getClientRects().length).map((b) => b.dataset.view); }, espace);
      for (const v of entrees) {
        const r = await page.evaluate((x) => { const b = [...document.querySelectorAll('.side .navbtn[data-view]')].find((e) => e.dataset.view === x && e.getClientRects().length); b.click(); return null; }, v)
          .then(() => page.evaluate(etat));
        if (!r.sectionExiste || r.visibles.length !== 1 || r.ancienMenuMarket) echecs.push(`${espace} → ${v} : ${JSON.stringify(r)}`);
        await page.evaluate((e) => go(e), espace);
      }
    }
    // 3. Liste des espaces : chaque entrée mène à une page ou au choix du jeu
    const items = await page.evaluate(() => { go('accueil'); openSpaces(); const r = [...document.querySelectorAll('#spaceMenu [role^="menuitem"]')].filter((x) => x.getClientRects().length).length; closeSpaces(); return r; });
    for (let i = 0; i < items; i++) {
      await page.evaluate(() => { showLauncher(false); go('accueil'); });
      await page.evaluate((n) => { openSpaces(); [...document.querySelectorAll('#spaceMenu [role^="menuitem"]')].filter((x) => x.getClientRects().length)[n].click(); }, i);
      const r = await page.evaluate(etat);
      if (!r.choixDuJeu && (!r.sectionExiste || r.visibles.length !== 1)) echecs.push(`liste des espaces n°${i} : ${JSON.stringify(r)}`);
    }
    // 4. Barre globale (hors espace) : chaque bouton mène à une page ou au choix du jeu
    for (const rail of ['news', 'market', 'map', 'settings', 'support', 'game']) {
      await page.evaluate(() => { showLauncher(false); go('news', 'news'); });
      await page.evaluate((x) => document.querySelector(`.railbtn[data-rail="${x}"]`).click(), rail);
      const r = await page.evaluate(etat);
      if (!r.choixDuJeu && (!r.sectionExiste || r.visibles.length !== 1 || r.ancienMenuMarket)) echecs.push(`barre globale ${rail} : ${JSON.stringify(r)}`);
    }
    assert.deepStrictEqual(echecs, [], 'liens qui ne mènent pas à une page');
    assert.deepStrictEqual(erreurs, [], 'erreurs JavaScript');
  } finally { await navigateur.close(); }
});

test('liens : Retour et « Game » ramènent d’où l’on vient (Market, Ctrl+F, Aide, Actus)', { skip: !chromium && 'Playwright absent' }, async (t) => {
  let navigateur;
  try { navigateur = await chromium.launch(); } catch (e) { t.skip('navigateur de Playwright non installé'); return; }
  try {
    const { page, erreurs } = await ouvrir(navigateur);
    // Game depuis le Market : retour à l'espace du jeu, jamais l'ancien menu Market
    await page.evaluate(() => { go('modes'); openMarketplace(); document.querySelector('.railbtn[data-rail="game"]').click(); });
    let r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail, r.ancienMenuMarket, r.choixDuJeu], ['modes', 'game', false, false], 'Game depuis le Market');
    // Settings depuis le Market, puis Retour : le Market
    await page.evaluate(() => { openMarketplace(); document.querySelector('.railbtn[data-rail="settings"]').click(); });
    assert.strictEqual(await page.evaluate(() => state.view), 'reglages');
    await page.evaluate(() => document.getElementById('optBack').click());
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail, r.choixDuJeu], ['mk-discover', 'market', false], 'Retour des Paramètres ouverts depuis le Market');
    // Ctrl+F depuis un espace, puis Échap : la page de départ
    await page.evaluate(() => { showLauncher(false); go('feuilleRoute'); document.getElementById('mainContent').focus(); });
    await page.keyboard.press('Control+f');
    await page.waitForTimeout(150);
    assert.strictEqual(await page.evaluate(() => state.view), 'reglages', 'Ctrl+F ouvre les Paramètres');
    await page.evaluate(() => document.getElementById('mainContent').focus());
    await page.keyboard.press('Escape');
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.choixDuJeu], ['feuilleRoute', false], 'Échap après Ctrl+F');
    // Aide ouverte depuis le menu de l'espace → « Ouvrir Settings → Aide & infos » → Retour : Aide, dans l'espace
    await page.evaluate(() => { go('accueil'); document.querySelector('.side .navbtn[data-view="support"]').click(); document.getElementById('supHelp').click(); });
    assert.strictEqual(await page.evaluate(() => state.view), 'reglages');
    await page.evaluate(() => document.getElementById('optBack').click());
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail], ['support', 'game'], 'Retour vers Aide dans l’espace');
    assert.strictEqual(await page.evaluate(() => document.activeElement.dataset.view), 'support', 'focus sur l’entrée Aide du menu (pas sur un bouton caché)');
    // Aide ouverte depuis le menu de l'espace, puis Ctrl+F et Échap : Aide, dans l'espace
    await page.evaluate(() => { go('accueil'); document.querySelector('.side .navbtn[data-view="support"]').click(); document.getElementById('mainContent').focus(); });
    await page.keyboard.press('Control+f');
    await page.waitForTimeout(150);
    await page.evaluate(() => document.getElementById('mainContent').focus());
    await page.keyboard.press('Escape');
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail], ['support', 'game'], 'Ctrl+F depuis Aide de l’espace, puis Échap');
    // Actus ouvertes depuis le menu de l'espace → carte d'une note de version → Retour : Actus, dans l'espace
    await page.evaluate(() => {
      window.NOTES_VERSION = [{ version: 'Diamond 1.1.4', date: '2026-12-07', titre: 'Essai', notes: [['Corrigé', 'Essai']] }];
      go('accueil'); document.querySelector('.side .navbtn[data-view="news"]').click();
      newsTab = 'app'; renderNewsPage(); document.querySelector('#newsBody [data-notes-ver]').click();
    });
    assert.strictEqual(await page.evaluate(() => state.view), 'reglages', 'note de version ouverte dans les Paramètres');
    await page.evaluate(() => document.getElementById('optBack').click());
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail], ['news', 'game'], 'Retour vers Actus dans l’espace');
    // Aide ouverte par la barre globale (Support) : Retour garde la barre globale
    await page.evaluate(() => { go('support', 'support'); document.getElementById('supHelp').click(); document.getElementById('optBack').click(); });
    r = await page.evaluate(etat);
    assert.deepStrictEqual([r.vue, r.rail], ['support', 'support'], 'Retour vers Support (barre globale)');
    assert.deepStrictEqual(erreurs, [], 'erreurs JavaScript');
  } finally { await navigateur.close(); }
});

test('lot 3 de la 1.2 : liens externes par openLink, Market masqué avec les pages en préparation, deux interrupteurs HUD synchronisés', { skip: !chromium && 'Playwright absent' }, async (t) => {
  let navigateur;
  try { navigateur = await chromium.launch(); } catch (e) { t.skip('navigateur de Playwright non installé'); return; }
  try {
    const { page, erreurs } = await ouvrir(navigateur);
    // Chaque lien externe (nouvel onglet) passe par openLink (data-link) : jamais une adresse ouverte par la page
    const sansCle = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !a.dataset.link).map((a) => a.getAttribute('href')));
    assert.deepStrictEqual(sansCle, [], 'liens externes sans clé openLink');
    // Market : masqué quand « Pages en préparation » est éteint, visible quand il est allumé (Diamond compris)
    const market = () => page.evaluate(() => getComputedStyle(document.querySelector('.railbtn[data-rail="market"]')).display !== 'none');
    await page.evaluate(() => { showLauncher(true); applySoon(false); });
    assert.strictEqual(await market(), false, 'Market masqué (pages en préparation éteintes)');
    await page.evaluate(() => applySoon(true));
    assert.strictEqual(await market(), true, 'Market visible (pages en préparation allumées)');
    // HUD : l'interrupteur de la page HUD et celui de la tuile de Modes de jeu restent d'accord
    await page.evaluate(() => { showLauncher(false); go('hud'); });
    await page.click('#v-hud .switch');
    assert.deepStrictEqual(await page.evaluate(() => [document.getElementById('hudOn').checked, document.getElementById('hudOnNav').checked]), [true, true], 'page HUD → tuile');
    await page.evaluate(() => go('modes'));
    await page.click('#modeCarte-hud .switch');
    assert.deepStrictEqual(await page.evaluate(() => [document.getElementById('hudOn').checked, document.getElementById('hudOnNav').checked]), [false, false], 'tuile → page HUD');
    assert.deepStrictEqual(erreurs, [], 'erreurs JavaScript');
  } finally { await navigateur.close(); }
});

test('lot 4 de la 1.2 (accessibilité) : focus jamais caché sous la barre d’état, pas d’arrêt invisible, rôles justes', { skip: !chromium && 'Playwright absent' }, async (t) => {
  let navigateur;
  try { navigateur = await chromium.launch(); } catch (e) { t.skip('navigateur de Playwright non installé'); return; }
  try {
    const { page, erreurs } = await ouvrir(navigateur);
    await page.setViewportSize({ width: 683, height: 384 });
    // Tabulation dans Modes de jeu en petite fenêtre : chaque élément du contenu reste visible au-dessus de la barre d'état
    await page.evaluate(() => go('modes'));
    const caches = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => { const a = document.activeElement; if (!a.closest('main') || a.closest('.barre-etat')) return null;
        const b = a.getBoundingClientRect(), e = document.getElementById('barreEtat').getBoundingClientRect();
        return { nom: a.id || a.textContent.trim().slice(0, 20), visible: (Math.min(b.bottom, e.top) - Math.max(b.top, 0)) / b.height }; });
      if (r && r.visible < 0.99) caches.push(`${r.nom} : ${Math.round(r.visible * 100)} %`);
    }
    assert.deepStrictEqual(caches, [], 'éléments en partie cachés sous la barre d’état');
    const r = await page.evaluate(() => ({
      main: document.getElementById('mainContent').tabIndex,
      tabpanels: [...document.querySelectorAll('#v-reglages [role="tabpanel"]')].length,
      recherche: document.getElementById('optResults').getAttribute('role'),
      details: [...document.querySelectorAll('#v-modes .mode-details')].every((b) => /^Détails : ./.test(b.getAttribute('aria-label') || '')),
      suivi: document.getElementById('autoTelSwitch').getAttribute('aria-label')
    }));
    assert.deepStrictEqual(r, { main: -1, tabpanels: 0, recherche: 'group', details: true, suivi: 'Ouvrir le Suivi de flotte au lancement du jeu' });
    assert.deepStrictEqual(erreurs, [], 'erreurs JavaScript');
  } finally { await navigateur.close(); }
});
