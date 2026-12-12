#!/usr/bin/env node
// Atelier livrée dans un navigateur, sans Tauri : sert app/ et ajoute un pont « window.tel.livree » simulé.
// Les templates viennent d'un dossier déjà préparé par tch-livree (vrais PNG et modèles .tch3d du jeu) :
//   node tch-livree/gabarits.js "<dossier du jeu>" <dossier> --vehicule volvo.fh_2024 --json --3d
//   node tools/pont-simule-livree.mjs <dossier> [port] [--app <dossier app/>]   puis ouvrir http://localhost:<port>/
// Démonstration sans clic (captures de référence) : http://localhost:<port>/#demo=vehicule,3d,menu
//   vehicule : prépare le premier véhicule, affiche « Globetrotter XL » et importe une livrée d'essai ;
//   dessin / peinture / 3d / matieres : mode ; menu : ouvre le menu Fichier ; espaces : ouvre la liste des espaces ; aide : fenêtre d'aide.
// Dessin vectoriel : avec --dessin <port>, les appels « dessin* » vont au vrai moteur Rust servi par
//   cargo run -p tch-atelier-dessin --example pont_essai --release -- <dossier des brouillons> <port>   (dans diamond/)
// Simulé (rien n'est écrit) : la boîte « choisir un dossier » de l'export et du mod .scs, la progression de la préparation.
// Outil de développement : jamais livré dans l'appli.
import http from 'node:http';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iApp = process.argv.indexOf('--app');
const appli = iApp > 0 ? path.resolve(process.argv[iApp + 1]) : path.join(racine, 'app');
if (iApp > 0) process.argv.splice(iApp, 2);
const iDessin = process.argv.indexOf('--dessin');
const portDessin = iDessin > 0 ? Number(process.argv[iDessin + 1]) : 0;
if (iDessin > 0) process.argv.splice(iDessin, 2);
const gab = path.resolve(process.argv[2] || '');
const port = Number(process.argv[3] || 5181);
if (!process.argv[2] || !existsSync(gab)) { console.error('usage : node tools/pont-simule-livree.mjs <dossier des templates> [port]'); process.exit(2); }

const CATS = { Camions: 'truck', Cars: 'bus', Remorques: 'trailer_owned' };
function vehicules(){
  const l = [];
  for (const [dossier, categorie] of Object.entries(CATS)) {
    const d = path.join(gab, dossier);
    if (!existsSync(d)) continue;
    for (const v of readdirSync(d)) if (statSync(path.join(d, v)).isDirectory()) l.push({ categorie, id: `${dossier}/${v}`, nom: v });
  }
  return l;
}
function templates(id){
  const d = path.join(gab, id), rel = (f) => path.relative(gab, f).split(path.sep).join('/');
  const t = [];
  const lire = (dossier, sorte) => {
    if (!existsSync(dossier)) return;
    for (const f of readdirSync(dossier).filter(x => x.endsWith('.png')).sort((a, b) => a.localeCompare(b, 'fr'))) {
      const p = path.join(dossier, f), m = p.replace(/\.png$/, '.tch3d');
      t.push({ sorte, nom: f.replace(/\.png$/, ''), fichier: rel(p), modele3d: existsSync(m) ? rel(m) : undefined, mod: true });
    }
  };
  lire(d, 'cabine'); lire(path.join(d, 'Accessoires'), 'accessoire');
  return t;
}
const sur = (f) => { const p = path.resolve(gab, f); return p.startsWith(gab + path.sep) ? p : null; };

// Pont simulé, injecté APRÈS les scripts de l'appli : elle démarre comme dans un navigateur (sans window.tel), puis l'Atelier reçoit son pont
const PONT = `<script>
(() => {
  const ecoute = new Set();
  const json = (u, o) => fetch(u, o).then(r => r.json());
  const b64 = (buf) => { let s = ''; const o = new Uint8Array(buf); for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(null, o.subarray(i, i + 32768)); return btoa(s); };
  window.tel = {};
  window.tel.livree = {
    vehicules: () => json('/__pont/vehicules'),
    generer: async (g, id) => {
      const r = await json('/__pont/templates?id=' + encodeURIComponent(id));
      if (!r.ok) return r;
      const n = r.data.templates.length;
      for (let i = 0; i <= n; i += Math.max(1, Math.ceil(n / 6))) { ecoute.forEach(cb => cb({ etape: 'template', fait: i, prevus: n })); await new Promise(f => setTimeout(f, 120)); }
      return r;
    },
    apercu: async (f) => { const r = await fetch('/__gab/' + encodeURI(f)); if (!r.ok) return { ok: false, error: 'Template introuvable.' }; return { ok: true, data: 'data:image/png;base64,' + b64(await r.arrayBuffer()) }; },
    modele: async (f) => { const r = await fetch('/__gab/' + encodeURI(f)); if (!r.ok) return { ok: false, error: 'Modèle introuvable.' }; return { ok: true, data: b64(await r.arrayBuffer()) }; },
    exporter: async (chemin) => ({ ok: true, data: { chemin: 'C:\\\\Users\\\\(simulé)\\\\Documents\\\\Livrées', fichiers: chemin.endsWith('.png') ? 1 : 12 } }),
    creerMod: async (d) => { await new Promise(f => setTimeout(f, 300)); window.__dernierMod = { nom: d.nom, pieces: d.pieces.length, octets: d.pieces.reduce((t, p) => t + p.image.length, 0), icone: !!d.icone };
      return { ok: true, data: { chemin: 'C:\\\\Users\\\\(simulé)\\\\Documents\\\\' + d.nom + '.scs', cabines: d.pieces.length, accessoires: 0 } }; },
    onProgression: (cb) => { ecoute.add(cb); return () => ecoute.delete(cb); },
  };
  if (__DESSIN__) {
    const d = (c, corps) => fetch('/__dessin/' + c, { method: 'POST', body: JSON.stringify(corps) });
    const j = (c, corps) => d(c, corps).then(r => r.json());
    Object.assign(window.tel.livree, {
      dessinOuvrir: (cle, largeur, hauteur) => j('ouvrir', { cle, largeur, hauteur }), dessinOutil: (outil) => j('outil', { outil }),
      dessinPointeur: (e) => j('pointeur', e), dessinTouche: (e) => j('touche', e), dessinTexte: (texte, zoom) => j('texte', { texte, zoom }),
      dessinCommande: (nom) => j('commande', { nom }), dessinCouleur: (quoi, hex) => j('couleur', { quoi, hex }), dessinEnregistrer: () => j('enregistrer', {}), dessinImporterSvg: (texte) => j('importer-svg', { texte }), dessinCadre: (champ, valeur) => j('cadre', { champ, valeur }),
      dessinObjet: (e) => j('objet', e), dessinRanger: (e) => j('ranger', e), dessinChoisir: (e) => j('choisir', e), dessinHistorique: (pas) => j('historique', { pas }),
      dessinBrouillons: (cles) => j('brouillons', { cles }),
      dessinImage: async (cle, largeur, hauteur) => { const r = await d('image', { cle, largeur, hauteur }); if ((r.headers.get('content-type') || '').includes('json')) { const e = await r.json(); throw new Error(e.error); } return r.arrayBuffer(); },
      dessinRendu: async (z) => { const r = await d('rendu', z); if ((r.headers.get('content-type') || '').includes('json')) { const e = await r.json(); throw new Error(e.error); } return r.arrayBuffer(); },
    });
  }
  if (typeof livreeProgression === 'function') window.tel.livree.onProgression(livreeProgression);
  // Démonstration (#demo=…) : mêmes gestes qu'un joueur, pour les captures
  const demo = (location.hash.match(/demo=([a-z0-9,]+)/) || [])[1];
  if (!demo) return;
  const w = (ms) => new Promise(r => setTimeout(r, ms)), d = demo.split(',');
  const jusqua = async (f, max = 60000) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < max) await w(200); };
  (async () => {
    await w(300);
    const ouvrir = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Ouvrir ETS2')); if (ouvrir) ouvrir.click();
    await w(400); go('livree'); await w(600);
    if (d.includes('vehicule')) {
      const s = document.getElementById('livreeVehicule'); s.value = s.options[1].value; s.dispatchEvent(new Event('change'));
      document.getElementById('livreeGenerer').click(); await w(300); await jusqua(() => livree.resultat && !livree.occupe);
      const t = document.getElementById('livreeTemplate'), o = [...t.options].find(x => /Globetrotter XL/.test(x.text)) || t.options[0];
      t.value = o.value; t.dispatchEvent(new Event('change')); await jusqua(() => { const v = document.getElementById('livree3dVide'); return livree.gabarit || (!v.hidden && !/Chargement/.test(v.textContent)); }); await w(500);
      const c = new OffscreenCanvas(2048, 2048), x = c.getContext('2d');
      x.fillStyle = '#1E3A5F'; x.fillRect(0, 0, 2048, 2048); x.fillStyle = '#FF8A3D'; for (let i = 0; i < 2048; i += 256) x.fillRect(0, i, 2048, 60);
      x.fillStyle = '#FFFFFF'; x.font = 'bold 220px sans-serif'; x.fillText('ESSAI', 300, 900);
      const dt = new DataTransfer(); dt.items.add(new File([await c.convertToBlob({ type: 'image/png' })], 'livree-essai.png', { type: 'image/png' }));
      const f = document.getElementById('livreeFichier'); f.files = dt.files; f.dispatchEvent(new Event('change')); await jusqua(() => livree.livrees.size > 0); await w(500);
    }
    for (const m of ['dessin', 'peinture', '3d', 'matieres']) if (d.includes(m)) atelierMode(m);
    atelierChoisirOutil('selection', false);   // état neuf : l'outil d'une capture précédente (Main en Matières) ne reste pas
    await w(500);
    if (d.includes('menu')) document.getElementById('atelierMenuBtn0').click();
    if (d.includes('espaces')) document.getElementById('atelierEspacesBtn').click();
    if (d.includes('aide')) atelierOuvrirAide();
    document.title = 'PRET';
  })();
})();
</script>`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const envoyer = (code, type, corps) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(corps); };
  if (u.pathname.startsWith('/__dessin/') && portDessin) {
    const morceaux = [];
    req.on('data', (m) => morceaux.push(m));
    req.on('end', () => {
      const corps = Buffer.concat(morceaux);   // longueur connue : le banc Rust lit Content-Length
      const av = http.request({ host: '127.0.0.1', port: portDessin, path: u.pathname.slice(9), method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': corps.length } }, (r) => { res.writeHead(r.statusCode, { 'Content-Type': r.headers['content-type'] }); r.pipe(res); });
      av.on('error', () => envoyer(502, TYPES['.json'], JSON.stringify({ ok: false, error: 'Moteur de dessin injoignable.' })));
      av.end(corps);
    });
    return;
  }
  if (u.pathname === '/__pont/vehicules') return envoyer(200, TYPES['.json'], JSON.stringify({ ok: true, data: vehicules() }));
  if (u.pathname === '/__pont/templates') {
    const id = u.searchParams.get('id') || '', v = vehicules().find(x => x.id === id);
    if (!v) return envoyer(200, TYPES['.json'], JSON.stringify({ ok: false, error: 'Véhicule inconnu.' }));
    return envoyer(200, TYPES['.json'], JSON.stringify({ ok: true, data: { id, nom: v.nom, categorie: v.categorie, dossier: id, templates: templates(id), erreurs: [] } }));
  }
  if (u.pathname.startsWith('/__gab/')) {
    let p; try { p = sur(decodeURIComponent(u.pathname.slice(7))); } catch { return envoyer(400, 'text/plain', 'adresse invalide'); }
    if (!p || !existsSync(p)) return envoyer(404, 'text/plain', 'introuvable');
    return envoyer(200, 'application/octet-stream', readFileSync(p));
  }
  let f; try { f = path.resolve(appli, '.' + decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); } catch { return envoyer(400, 'text/plain', 'adresse invalide'); }
  if (!f.startsWith(appli + path.sep) || !existsSync(f) || statSync(f).isDirectory()) return envoyer(404, 'text/plain', 'introuvable');
  let corps = readFileSync(f);
  if (f.endsWith('index.html')) corps = corps.toString('utf8').replace('</body>', PONT.replace('__DESSIN__', portDessin ? 'true' : 'false') + '</body>').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  envoyer(200, TYPES[path.extname(f)] || 'application/octet-stream', corps);
}).listen(port, '127.0.0.1', () => console.log(`Atelier avec pont simulé : http://localhost:${port}/`));
