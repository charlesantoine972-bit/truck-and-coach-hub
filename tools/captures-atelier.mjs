#!/usr/bin/env node
// Captures de l'Atelier livrée avec Edge (ou Chrome) sans fenêtre, piloté par le protocole DevTools : rien à installer.
// Sert à l'avant / après et aux captures de référence (REFERENTIEL-UI.md § 18.9), quand Playwright n'est pas installé.
//   node tools/captures-atelier.mjs <url de base> <dossier de sortie> [prefixe] [vues séparées par des virgules]
//   <url de base> : un serveur tools/pont-simule-livree.mjs (pont simulé et démonstration #demo=…)
// Chaque vue = [nom, largeur, hauteur, démonstration] ; la capture est prise quand la page affiche le titre « PRET ».
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [base, sortie, prefixe = '', filtre = ''] = process.argv.slice(2);   // filtre : noms de vues séparés par des virgules (toutes par défaut)
if (!base || !sortie) { console.error('usage : node tools/captures-atelier.mjs <url de base> <dossier de sortie> [prefixe]'); process.exit(2); }
const VUES = [
  ['atelier-vide-1440x900', 1440, 900, 'vide'],
  ['atelier-peinture-1440x900', 1440, 900, 'vehicule,peinture'],
  ['atelier-3d-1440x900', 1440, 900, 'vehicule,3d'],
  ['atelier-dessin-menu-fichier-1440x900', 1440, 900, 'vehicule,dessin,menu'],
  ['atelier-matieres-1440x900', 1440, 900, 'vehicule,matieres'],
  ['atelier-espaces-1440x900', 1440, 900, 'vide,espaces'],
  ['atelier-aide-1440x900', 1440, 900, 'vide,aide'],
  ['atelier-peinture-1280x800', 1280, 800, 'vehicule,peinture'],
  ['atelier-3d-1024x768', 1024, 768, 'vehicule,3d'],
];
const NAV = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!NAV) { console.error('Ni Edge ni Chrome trouvé.'); process.exit(1); }
mkdirSync(sortie, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const profil = mkdtempSync(path.join(tmpdir(), 'tch-cap-'));
const nav = spawn(NAV, ['--headless=new', '--hide-scrollbars', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force-device-scale-factor=1', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const attendre = (ms) => new Promise(r => setTimeout(r, ms));
let cible;
for (let i = 0; i < 50 && !cible; i++) { await attendre(200); try { cible = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
if (!cible) { console.error('Navigateur sans réponse.'); nav.kill(); process.exit(1); }
const ws = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let n = 0; const attente = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && attente.has(m.id)) { attente.get(m.id)(m); attente.delete(m.id); } });
// Chaque appel a un délai maximal : une réponse perdue ne bloque pas tout le script
const cdp = (method, params = {}) => new Promise(r => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => { if (attente.delete(id)) r({}); }, 30000); });
for (const [nom, l, h, demo] of VUES.filter(v => !filtre || filtre.split(',').includes(v[0]))) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: 'about:blank' });
  await cdp('Page.navigate', { url: `${base}/?cap=${Date.now()}#demo=${demo}` });
  let pret = false;
  for (let i = 0; i < 300 && !pret; i++) { await attendre(200); const r = await cdp('Runtime.evaluate', { expression: 'document.title' }); pret = r.result && r.result.result && r.result.result.value === 'PRET'; }
  await attendre(800);
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  if (!r.result) { console.log('ÉCHEC ' + nom); continue; }
  const f = path.join(sortie, `${prefixe}${nom}.png`);
  writeFileSync(f, Buffer.from(r.result.data, 'base64'));
  console.log(`${pret ? 'ok ' : 'SANS « PRET »'} ${f}`);
}
ws.close(); nav.kill();
await attendre(1000);
try { rmSync(profil, { recursive: true, force: true }); } catch { /* Edge peut garder un fichier quelques secondes */ }
