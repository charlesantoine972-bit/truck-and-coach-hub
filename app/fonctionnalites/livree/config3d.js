/* Atelier livrée : véhicule entier de la vue 3D, assemblé ici selon la configuration choisie (châssis, cabine ou caisse)
   à partir du catalogue écrit par tch-livree (voir tch-livree/ensemble.js) : fichier « TCH3 » version 3 suivi du JSON
   {sorteHaut, modeles: [{f, l: [[nom, x, y, z, qw, qx, qy, qz]…]}], chassis, hauts, interieurs, accessoires, series}.
   Chaque modèle est une pièce dans son propre repère ; les pièces sont posées sur les points d'attache, comme dans le jeu. */

const LIV3D_PEINTURE = [196, 200, 206];   // pièce peinte qui ne porte pas le template montré

/* Catalogue lu dans un fichier « TCH3 » version 3 ; lève une erreur sinon */
function livreeLireCatalogue(buf){
  const dv = new DataView(buf);
  if (buf.byteLength < 9 || String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'TCH3' || dv.getUint32(4, true) !== 3) throw new Error('format');
  const c = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8)));
  if (!Array.isArray(c.modeles) || !Array.isArray(c.chassis) || !Array.isArray(c.hauts) || !Array.isArray(c.series)) throw new Error('format');
  if (c.emplacements && typeof c.emplacements === 'object') Object.assign(LIV3D_NOMS_JEU, c.emplacements);
  return c;
}

const livTrouver = (l, id) => l.find(x => x.id === id) || null;
/* Noms des emplacements d'accessoires du jeu (le jeu n'en donne pas) ; sinon le code du jeu, lisible */
const LIV3D_EMPLACEMENTS = { badge: 'Badge de puissance', f_badge: 'Badge avant', f_logo: 'Logo de calandre', f_chs_logo: 'Logo du châssis', f_grill: 'Calandre',
  b_grill: 'Grille basse', f_bumper: 'Pare-chocs avant', r_bumper: 'Pare-chocs arrière', f_mirror: 'Rétroviseur avant', s_mirror: 'Rétroviseurs latéraux',
  mirror: 'Rétroviseurs', rv_mirror: 'Rétroviseur intérieur', sunshld: 'Pare-soleil', s_deflector: 'Déflecteurs latéraux', r_deflector: 'Déflecteur de toit',
  cor_def: 'Déflecteurs d’angle', sideskirt: 'Jupes latérales', r_fender: 'Ailes arrière', r_fendr_top: 'Dessus des ailes arrière',
  f_fender_cab: 'Ailes avant (cabine)', f_fender_chs: 'Ailes avant (châssis)', r_mudflap: 'Bavettes arrière', f_mudflap: 'Bavettes avant',
  tank: 'Réservoir', exhaust_m: 'Échappement', exhaust_l: 'Échappement gauche', exhaust_r: 'Échappement droit', r_chs_cover: 'Cache arrière du châssis',
  beacon: 'Gyrophare', beacon_a: 'Gyrophare', l_horn: 'Avertisseur gauche', r_horn: 'Avertisseur droit', filter: 'Filtre à air', doorstep: 'Marchepieds',
  doorhndl: 'Poignées de porte', f_intake_bar: 'Barre de prise d’air', f_intake_cab: 'Prise d’air (cabine)', f_intake_chs: 'Prise d’air (châssis)',
  f_inlay_chs: 'Garniture avant', f_light_chs: 'Phares (châssis)', f_light: 'Phares', f_light_top: 'Feux de toit', r_light: 'Feux arrière',
  f_wnd_frame: 'Cadre de pare-brise', f_turn_light: 'Clignotants avant', hl_guard: 'Protège-phares', f_equip: 'Équipement avant', swheel: 'Volant',
  steering_w: 'Volant', codrv_seat: 'Siège passager', curtain_f: 'Rideaux avant', curtains: 'Rideaux', int_display: 'Écran intérieur',
  decals: 'Autocollants', flag_l: 'Drapeau gauche', flag_r: 'Drapeau droit', trlr_cables: 'Câbles de remorque', markers: 'Feux de gabarit',
  mudflaps: 'Bavettes', f_body: 'Avant de la caisse', chs_f_l: 'Coffre avant gauche', chs_f_r: 'Coffre avant droit', chs_r_l: 'Coffre arrière gauche',
  chs_r_r: 'Coffre arrière droit', p_seats: 'Sièges passagers', carpet: 'Moquette', bus_panel: 'Girouette', r_panel: 'Panneau arrière',
  r_logo: 'Logo arrière', warnsticker: 'Autocollant d’angle mort', intlight_bgr: 'Éclairage intérieur', f_intake: 'Prise d’air',
  codrv_plate: 'Plaque côté passager', drv_plate: 'Plaque côté conducteur', doortrim: 'Garnitures de porte', frntglss_mid: 'Objet de pare-brise (milieu)',
  set_lglass: 'Objet de pare-brise (gauche)', set_glass: 'Objet de pare-brise', set_dashbrd: 'Objet du tableau de bord', intlight_bck: 'Éclairage intérieur arrière',
  l_pillow: 'Coussin', mir_guard: 'Protège-rétroviseurs', s_guard: 'Protection latérale', s_panel: 'Panneau latéral', s_strip: 'Bande latérale',
  toyac: 'Désodorisant', toybed: 'Objet sur la couchette', toybig: 'Grande peluche', toyseat: 'Objet sur le siège', toystand: 'Objet sur le tableau de bord',
  toyhang_1: 'Objet suspendu', windowtrim: 'Garniture de vitre', r_grill: 'Barre de toit', r_grill_a: 'Barre de toit', c_grill: 'Grille centrale', toydash: 'Objet du tableau de bord', toytable: 'Objet sur la tablette', cam_cabin_a: 'Caméra', p_decal: 'Autocollant', mirror_bar: 'Barre de rétroviseur' };
/* Noms donnés par le jeu (catalogue écrit par tch-livree, locale du jeu) : ils passent avant la table ci-dessus */
const LIV3D_NOMS_JEU = {};
const livreeEmplacement = (type) => LIV3D_NOMS_JEU[type] || LIV3D_EMPLACEMENTS[type] || type.replace(/_/g, ' ');
/* Cabines (ou caisses) qui vont sur un châssis : celles prévues pour lui ; sans restriction dans le jeu, celles que les
   concessionnaires montent sur ce châssis (ex. car de 13,7 m sur son châssis 6x2*4), ou toutes si aucun ne les monte */
function livreeHautsPour(cat, chassisId){
  return cat.hauts.filter(h => {
    if (!chassisId) return true;
    if (h.pour.some(u => cat.chassis.some(c => c.id === u))) return h.pour.includes(chassisId);
    const series = cat.series.filter(s => s.haut === h.id && s.chassis);
    return !series.length || series.some(s => s.chassis === chassisId);
  });
}
/* Configuration de départ : la première configuration de série du concessionnaire, sinon la première pièce de chaque sorte */
function livreeConfigDepart(cat){
  const s = cat.series.find(x => (!x.chassis || livTrouver(cat.chassis, x.chassis)) && (!x.haut || livTrouver(cat.hauts, x.haut)));
  // acc : accessoires choisis par le joueur, par emplacement (id, ou null pour « aucun ») ; les autres restent ceux de série
  if (s) return { chassis: s.chassis, haut: s.haut, acc: new Map() };
  const chassis = cat.chassis[0] ? cat.chassis[0].id : null, h = livreeHautsPour(cat, chassis)[0];
  return { chassis, haut: h ? h.id : null, acc: new Map() };
}
/* Intérieur, accessoires et roues pour une configuration : ceux de la configuration de série la plus proche
   (même châssis et même cabine, sinon même cabine, sinon même châssis), complétés par les défauts de la cabine ;
   un accessoire réservé à d'autres pièces du véhicule est écarté, un seul accessoire par type. */
function livreeEquipement(cat, choix){
  const s = cat.series.find(x => x.chassis === choix.chassis && x.haut === choix.haut) || cat.series.find(x => x.haut === choix.haut)
    || cat.series.find(x => x.chassis === choix.chassis) || cat.series[0] || { interieur: null, acc: [], roues: [] };
  const haut = livTrouver(cat.hauts, choix.haut), chassis = livTrouver(cat.chassis, choix.chassis);
  const unites = new Set([...cat.chassis, ...cat.hauts].map(x => x.id));
  const convient = a => !a.pour.some(u => unites.has(u)) || a.pour.includes(choix.chassis) || a.pour.includes(choix.haut);
  const parType = new Map();
  for (const id of [...s.acc, ...(chassis ? chassis.acc : []), ...(haut ? haut.acc : [])]) {
    const a = livTrouver(cat.accessoires, id);
    if (a && convient(a)) parType.set(a.type, a);   // les défauts de la cabine passent en dernier : ils l'emportent
  }
  const interieur = livTrouver(cat.interieurs, (s.haut === choix.haut && s.interieur) || (haut && haut.interieur) || s.interieur);
  // Choix du joueur, emplacement par emplacement : ignoré (mais gardé) s'il ne va plus avec la cabine ou le châssis,
  // ou si cet emplacement n'a plus de point d'attache (il ne serait pas montré et ne pourrait plus être retiré)
  // (les accessoires posés comptent : un gyrophare s'accroche à une barre de toit)
  // Les points dépendent des accessoires posés (retirer la barre de toit retire le point du gyrophare) : calcul répété
  // jusqu'à ce qu'il ne change plus ; à la fin, un accessoire sans point n'est pas gardé (il ne serait ni montré ni retirable)
  const serie = new Map(parType);
  let poses = new Map(serie);
  for (let tour = 0; tour < 4; tour++) {
    const points = livreePoints(cat, chassis, haut, interieur, ...poses.values()), suivant = new Map(serie);
    for (const [type, id] of choix.acc || []) {
      if (!points.a(type)) continue;
      if (id === null) { suivant.delete(type); continue; }
      const a = livTrouver(cat.accessoires, id);
      if (a && convient(a)) suivant.set(type, a);
    }
    const fini = suivant.size === poses.size && [...suivant].every(([t, a]) => poses.get(t) === a);
    poses = suivant;
    if (fini) break;
  }
  // Dépendances entre accessoires, comme le jeu : un accessoire dont aucun accessoire requis n'est monté est remplacé par une pièce
  // d'usine compatible du même emplacement (la « Pièce d'origine » d'abord), sinon retiré ; un accessoire monté impose ses pièces
  // liées (overrides du jeu : la grille d'origine de la cabine impose celle du châssis) et pose ses pièces par défaut là où
  // l'emplacement est vide ; répété tant que ça change
  const rang = b => (/_stock@@$/.test(b.cle || '') ? 0 : /stock/.test(b.id) ? 1 : 2);
  for (let tour = 0; tour < 8; tour++) {
    const montes = new Set([...poses.values()].map(a => a.id)), avant = [...poses].map(([t, a]) => t + a.id).join();
    for (const [type, a] of [...poses]) {
      if (livreeDependOk(cat, a, montes)) continue;
      const autres = cat.accessoires.filter(b => b.type === type && b !== a && b.usine !== false && convient(b) && livreeDependOk(cat, b, montes));
      autres.sort((x, y) => rang(x) - rang(y));
      if (autres[0]) poses.set(type, autres[0]); else poses.delete(type);
    }
    for (const a of [...poses.values()]) {
      // (seulement des pièces qui vont avec la cabine, le châssis et ce qui est monté ; jamais sur un « Aucun » du joueur)
      for (const id of a.force || []) { const f = livTrouver(cat.accessoires, id); if (f && convient(f) && livreeDependOk(cat, f, montes)) poses.set(f.type, f); }
      for (const id of a.defauts || []) {
        const f = livTrouver(cat.accessoires, id);
        if (f && !poses.has(f.type) && !(choix.acc && choix.acc.get(f.type) === null) && convient(f) && livreeDependOk(cat, f, montes)) poses.set(f.type, f);
      }
    }
    if ([...poses].map(([t, a]) => t + a.id).join() === avant) break;
  }
  const acc = [...poses.values()].filter(a => livreePoints(cat, chassis, haut, interieur, ...[...poses.values()].filter(b => b !== a)).a(a.type));
  return { interieur, acc, roues: s.roues };
}

/* Un point d'attache porte le nom de l'emplacement, parfois décliné : « r_grill_a », « r_grill_sh » (Scania, toit haut), « doorsteps », « toyhang_1 », « toyseat1 »
   (mais « f_light_chs » n'est pas un « f_light ») */
function livreeCorrespond(nom, type){
  return nom === type || (nom.startsWith(type) && /^(_[a-z]{1,2}|_?\d+|s)$/.test(nom.slice(type.length)));
}
/* Noms des points d'attache des pièces données (châssis, cabine ou caisse, intérieur, accessoires posés) ; `a(type)` dit
   si l'un d'eux convient à un emplacement */
/* Accessoires dont un accessoire dépend : son suitable_for nomme d'autres accessoires (« stock_aero.volvo.fh_2024.f_bumper »,
   soit l'accessoire « f_bumper.stock_aero ») ; il n'est posé que si l'un d'eux est monté (ex. prise d'air aéro seulement avec le
   pare-chocs aéro, badge aéro seulement avec la prise d'air aéro) */
function livreeDependances(cat, a){
  if (!cat.typesAcc) cat.typesAcc = new Set(cat.accessoires.map(x => x.type));
  return a.pour.map(u => u.split('.')).filter(s => s.length > 1 && cat.typesAcc.has(s[s.length - 1])).map(s => `${s[s.length - 1]}.${s[0]}`);
}
const livreeDependOk = (cat, a, montes) => { const d = livreeDependances(cat, a); return !d.length || d.some(x => montes.has(x)); };
function livreePoints(cat, ...pieces){
  const noms = new Set();
  for (const p of pieces) if (p && p.m >= 0 && cat.modeles[p.m]) cat.modeles[p.m].l.forEach(l => noms.add(l[0]));
  return { a: type => [...noms].some(n => livreeCorrespond(n, type)) };
}
/* Accessoires proposés, par emplacement : compatibles avec la cabine et le châssis, et avec un point d'attache de ce nom
   sur la cabine, le châssis ou l'intérieur (sinon ils ne seraient pas montrés). Map emplacement → [accessoires], triée. */
function livreeAccessoiresPour(cat, choix){
  const ch = livTrouver(cat.chassis, choix.chassis), h = livTrouver(cat.hauts, choix.haut), eq = livreeEquipement(cat, { ...choix, acc: new Map() });
  const posesActuels = livreeEquipement(cat, choix).acc, montes = new Set(posesActuels.map(a => a.id));
  const points = livreePoints(cat, ch, h, eq.interieur, ...posesActuels);
  const unites = new Set([...cat.chassis, ...cat.hauts].map(x => x.id));
  const r = new Map();
  for (const a of cat.accessoires) {
    // sans rien de visible (points d'attache seuls), ou prévu pour un autre accessoire qui n'est pas monté : pas proposé
    if (!cat.modeles[a.m] || !cat.modeles[a.m].f || !livreeDependOk(cat, a, montes)) continue;
    // sans nom dans le jeu : pièce imposée par le jeu (badge du moteur, calandre basse assortie), absente de son menu
    if (!a.cle) continue;
    if (!points.a(a.type) || (a.pour.some(u => unites.has(u)) && !a.pour.includes(choix.chassis) && !a.pour.includes(choix.haut))) continue;
    if (!r.has(a.type)) r.set(a.type, []);
    r.get(a.type).push(a);
  }
  for (const l of r.values()) l.sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
  return new Map([...r.entries()].sort((x, y) => livreeEmplacement(x[0]).localeCompare(livreeEmplacement(y[0]), 'fr')));
}

/* Petits calculs de repère (quaternions w, x, y, z) */
function liv3dTourner([w, x, y, z], [a, b, c]){
  const n = Math.hypot(w, x, y, z) || 1;
  [w, x, y, z] = [w / n, x / n, y / n, z / n];
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + (y * tz - z * ty), b + w * ty + (z * tx - x * tz), c + w * tz + (x * ty - y * tx)];
}
function liv3dComposer(t, l){
  const [w1, x1, y1, z1] = t.q, [w2, x2, y2, z2] = l.q, p = liv3dTourner(t.q, l.pos);
  return { nom: l.nom, pos: [p[0] + t.pos[0], p[1] + t.pos[1], p[2] + t.pos[2]],
    q: [w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2, w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2] };
}
/* Groupe posé sur un repère (x retourné d'abord si `miroir`) : nouvelles positions et normales */
function liv3dPoser(g, t, miroir){
  const pos = new Float32Array(g.pos.length), nor = new Float32Array(g.nor.length), s = miroir ? -1 : 1;
  for (let j = 0; j < g.pos.length; j += 3) {
    const p = liv3dTourner(t.q, [s * g.pos[j], g.pos[j + 1], g.pos[j + 2]]), q = liv3dTourner(t.q, [s * g.nor[j], g.nor[j + 1], g.nor[j + 2]]);
    for (let c = 0; c < 3; c++) { pos[j + c] = p[c] + t.pos[c]; nor[j + c] = q[c]; }
  }
  return { ...g, pos, nor };
}

/* Véhicule assemblé pour la vue 3D : {groupes, centre, rayon, textures}. `charger(i)` donne le modèle n° i (livreeLireTch3d) ;
   `porteur` = {sorte: 'chassis'|'haut'|'acc', id} : la pièce qui reçoit le template (et la livrée importée) ;
   `chargerTexture(i)` (facultatif) donne la texture du jeu n° i (livreeLireTexture) ; une texture illisible laisse la couleur simple. */
async function livreeAssembler(cat, choix, charger, porteur, chargerTexture){
  const ident = { pos: [0, 0, 0], q: [1, 0, 0, 0] };
  const locs = i => (i >= 0 && cat.modeles[i] ? cat.modeles[i].l.map(([nom, x, y, z, qw, qx, qy, qz]) => ({ nom, pos: [x, y, z], q: [qw, qx, qy, qz] })) : []);
  const chassis = livTrouver(cat.chassis, choix.chassis), haut = livTrouver(cat.hauts, choix.haut), eq = livreeEquipement(cat, choix);
  // Repères : châssis et cabine partagent celui du véhicule ; la caisse d'une remorque est posée sur le point « body » du châssis ;
  // l'intérieur sur le point « interior » de la cabine.
  const T = { chassis: ident, haut: ident, interieur: null };
  if (cat.sorteHaut === 'body' && chassis) T.haut = locs(chassis.m).find(l => l.nom === 'body') || ident;
  if (haut && eq.interieur) { const l = locs(haut.m).find(x => x.nom === 'interior'); if (l) T.interieur = liv3dComposer(T.haut, l); }
  const partages = porteur && porteur.sorte === 'haut' && haut && haut.id === porteur.id ? new Set(haut.partages) : new Set();
  const groupes = [];
  // `facultatif` : accessoire ou roue, dont l'échec de lecture n'empêche pas de montrer le reste du véhicule
  const ajouter = async (i, t, garder, miroir = false, facultatif = false) => {
    if (i < 0 || !cat.modeles[i].f) return;   // pièce sans rien de visible (points d'attache seuls)
    let m;
    try { m = await charger(i); } catch (e) { if (facultatif) return; throw e; }
    for (const g of m.groupes) {
      let d = g.drapeaux;
      if ((d & LIV3D_PEINT) && !garder) { d = (d & ~LIV3D_PEINT) >>> 0; if (!(d >>> 8)) d = ((d & 0xff) | (LIV3D_PEINTURE[0] << 24 >>> 0) | (LIV3D_PEINTURE[1] << 16) | (LIV3D_PEINTURE[2] << 8)) >>> 0; }
      groupes.push({ ...(t === ident && !miroir ? g : liv3dPoser(g, t, miroir)), drapeaux: d });
    }
  };
  const porte = (sorte, id) => !!porteur && porteur.sorte === sorte && porteur.id === id;
  if (chassis) await ajouter(chassis.m, T.chassis, porte('chassis', chassis.id));
  if (haut) {
    await ajouter(haut.m, T.haut, porte('haut', haut.id));
    if (haut.fen >= 0) await ajouter(haut.fen, T.haut, false);
    // Portes d'un car : peintes avec la livrée de la carrosserie
    if (haut.portes >= 0) await ajouter(haut.portes, T.haut, porte('haut', haut.id));
  }
  if (T.interieur) await ajouter(eq.interieur.m, T.interieur, false);
  // Accessoires : sur le point d'attache de leur type (cabine, châssis, intérieur) ; le modèle est fait pour le premier
  // point, retourné sur un point du côté opposé ; sans point d'attache, pas montré
  const sources = [[haut, T.haut], [chassis, T.chassis], [T.interieur && eq.interieur, T.interieur]].filter(([p]) => p);
  // Un accessoire peut s'accrocher à un autre déjà posé (gyrophare sur barre de toit, logo sur barre de prise d'air) :
  // on pose ce qui a un point, puis on recommence avec les points des accessoires posés, tant que ça avance
  let reste = [...eq.acc];
  for (let tour = 0; reste.length && tour < 4; tour++) {
    const suivants = [];
    for (const a of reste) {
      let ls = [];
      // Le nom exact d'abord ; les noms déclinés seulement à défaut (sinon un gyrophare irait aussi sur « beacon_a »)
      for (const [p, t] of sources) {
        const l = locs(p.m), exacts = l.filter(x => x.nom === a.type);
        ls = (exacts.length ? exacts : l.filter(x => livreeCorrespond(x.nom, a.type))).map(x => liv3dComposer(t, x));
        if (ls.length) break;
      }
      if (!ls.length) { suivants.push(a); continue; }
      for (const l of ls) await ajouter(a.m, l, porte('acc', a.id) || partages.has(a.id), l.pos[0] * ls[0].pos[0] < 0, !porte('acc', a.id));
      sources.push([a, ls[0]]);
    }
    if (suivants.length === reste.length) break;
    reste = suivants;
  }
  // Roues : sur chaque point « wheel_<essieu>_<n> » du châssis, pneu, jante, moyeu et écrous de ce type d'essieu dont le
  // décalage est le plus grand sans dépasser n ; la face extérieure des modèles de roue regarde vers -x
  if (chassis) for (const l of locs(chassis.m)) {
    const m = l.nom.match(/^wheel_([a-z])_(\d+)/);
    if (!m) continue;
    const n = +m[2], parSorte = new Map();
    for (const r of eq.roues) if (r.essieu === m[1] && r.offset <= n && (!parSorte.has(r.sorte) || parSorte.get(r.sorte).offset < r.offset)) parSorte.set(r.sorte, r);
    const versX = liv3dTourner(l.q, [-1, 0, 0])[0], miroir = Math.sign(versX) !== Math.sign(l.pos[0]) && l.pos[0] !== 0;
    for (const r of parSorte.values()) await ajouter(r.m, l, false, miroir, true);
  }
  if (!groupes.length) throw new Error('vide');
  const textures = new Map();
  if (chargerTexture && cat.textures) {
    const nums = [...new Set(groupes.map(g => g.tex).filter(i => i >= 0 && i < cat.textures.length))];
    // 8 à la fois : chaque texture passe par le pont de l'appli
    for (let k = 0; k < nums.length; k += 8) await Promise.all(nums.slice(k, k + 8).map(i => chargerTexture(i).then(t => textures.set(i, t), () => {})));
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const g of groupes) for (let j = 0; j < g.pos.length; j++) { const c = j % 3; if (g.pos[j] < min[c]) min[c] = g.pos[j]; if (g.pos[j] > max[c]) max[c] = g.pos[j]; }
  return { groupes, textures, centre: [0, 1, 2].map(c => (min[c] + max[c]) / 2),
    rayon: Math.max(0.1, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2) };
}
