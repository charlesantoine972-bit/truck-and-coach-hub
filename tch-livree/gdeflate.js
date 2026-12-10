'use strict';
// Décompression GDeflate (format de Microsoft DirectStorage), en JavaScript pur : c'est ainsi que les archives HashFS v2
// d'ETS2 / ATS rangent les textures. Écrit d'après le décodeur de référence (NVIDIA/libdeflate, gdeflate_decompress_template.h,
// commit 8ba9502 épinglé par microsoft/DirectStorage ; licences MIT et Apache-2.0) et le conteneur de DirectStorage
// (GDeflate/GDeflate/TileStream.h), sans en reprendre le code.
//
// Conteneur : en-tête de 8 octets (id 4, magic 0xFB, nombre de tuiles u16, champ u32 : taille de tuile sur 2 bits, taille de la
// dernière tuile sur 18 bits), puis une table de nombre-de-tuiles u32 (entrée 0 = taille compressée de la dernière tuile,
// entrée i = début de la tuile i), puis les tuiles. Chaque tuile décompresse 64 Kio indépendamment.
// Tuile : DEFLATE (variante DEFLATE64) dont les bits sont répartis sur 32 « voies » : chaque voie a son tampon de bits,
// rechargé par mots de 32 bits (petit-boutiste) pris dans l'ordre où les voies finissent leur tour.

const TUILE = 65536, VOIES = 32;
const ORDRE_PRE = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// Longueurs (symboles 257…287) et distances (0…31), DEFLATE64 : 285 à 287 = 3 + 16 bits ; distances jusqu'à 65 536
const LONG_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 3, 3, 3];
const LONG_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 16, 16, 16];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
  8193, 12289, 16385, 24577, 32769, 49153];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14];

/** Table de décodage d'un code de Huffman canonique (bits lus poids faible d'abord) : entrée = symbole << 4 | longueur. */
function table(longueurs, bitsMax) {
  const t = new Int32Array(1 << bitsMax), compte = new Array(16).fill(0);
  let utiles = 0;
  for (const l of longueurs) if (l) { compte[l]++; utiles++; }
  if (!utiles) return t;   // code vide : accepté (aucun symbole ne sera lu)
  if (utiles === 1) {      // un seul symbole : les deux mots de 1 bit le désignent
    const s = longueurs.findIndex(l => l);
    t.fill((s << 4) | 1);
    return t;
  }
  const suivant = new Array(16).fill(0);
  for (let l = 1, c = 0; l < 16; l++) { c = (c + compte[l - 1]) << 1; suivant[l] = c; }
  for (let s = 0; s < longueurs.length; s++) {
    const l = longueurs[s];
    if (!l) continue;
    if (suivant[l] >= 1 << l) throw new Error('GDeflate : code de Huffman trop rempli');
    let code = suivant[l]++, inv = 0;
    for (let k = 0; k < l; k++) { inv = (inv << 1) | (code & 1); code >>>= 1; }
    for (let k = inv; k < t.length; k += 1 << l) t[k] = (s << 4) | l;
  }
  return t;
}
let STATIQUES = null;
function tablesStatiques() {
  if (!STATIQUES) {
    const l = new Array(288);
    for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
    STATIQUES = { lit: table(l, 15), dist: table(new Array(32).fill(5), 15) };
  }
  return STATIQUES;
}

/** Une tuile : `src` (Uint8Array, complétée de zéros), décompressée dans `sortie` (Uint8Array de sa taille). */
function tuile(src, sortie) {
  const bas = new Uint32Array(VOIES), haut = new Uint32Array(VOIES), reste = new Uint8Array(VOIES);
  const copieLong = new Int32Array(VOIES), copieDest = new Int32Array(VOIES), enCopie = new Uint8Array(VOIES);
  let p = 0, v = 0, o = 0;
  // Au-delà des données (et de leur marge de zéros), le flux est abîmé : arrêt plutôt qu'une boucle sans fin
  const mot = () => { if (p + 4 > src.length) throw new Error('GDeflate : flux tronqué'); const w = (src[p] | (src[p + 1] << 8) | (src[p + 2] << 16) | (src[p + 3] << 24)) >>> 0; p += 4; return w; };
  // Recharge de la voie n quand il lui reste moins de 32 bits
  const recharger = (n) => {
    if (reste[n] >= 32) return;
    const w = mot(), r = reste[n];
    if (r === 0) { bas[n] = w; haut[n] = 0; } else { bas[n] = (bas[n] | (w << r)) >>> 0; haut[n] = w >>> (32 - r); }
    reste[n] = r + 32;
  };
  const avancer = () => { recharger(v); v = (v + 1) & 31; };
  const voir = (n) => bas[v] & ((1 << n) - 1);   // n ≤ 16
  const retirer = (n) => {
    if (!n) return;
    bas[v] = ((bas[v] >>> n) | (haut[v] << (32 - n))) >>> 0;
    haut[v] >>>= n;
    reste[v] -= n;
  };
  const lire = (n) => { const x = voir(n); retirer(n); return x; };
  const symbole = (t, bits) => {
    const e = t[voir(bits)];
    if (!e) throw new Error('GDeflate : code inconnu');
    retirer(e & 15);
    return e >> 4;
  };
  // Copie différée d'une voie : sa distance est lue à son tour suivant, puis les octets sont copiés
  const copier = (dist) => {
    const d = symbole(dist, 15);
    if (d > 31) throw new Error('GDeflate : distance invalide');
    const off = DIST_BASE[d] + lire(DIST_EXTRA[d]), dst = copieDest[v], n = copieLong[v];
    if (off > dst) throw new Error('GDeflate : distance hors de la tuile');
    for (let k = 0; k < n; k++) sortie[dst + k] = sortie[dst - off + k];
    enCopie[v] = 0;
  };
  for (let n = 0; n < VOIES; n++) avancer();   // chaque voie reçoit un premier mot, dans l'ordre
  for (;;) {
    v = 0;
    const fin = lire(1), sorte = lire(2);
    recharger(0);
    let lit, dist;
    if (sorte === 0) {
      // Bloc stocké : longueur sur 16 bits (voie 0, sans alignement), puis un octet par voie à tour de rôle
      const n = lire(16);
      if (o + n > sortie.length) throw new Error('GDeflate : trop de données');
      for (let k = 0; k < n; k++) { sortie[o++] = lire(8); avancer(); }
    } else {
      if (sorte === 1) ({ lit, dist } = tablesStatiques());
      else if (sorte === 2) {
        const hlit = lire(5) + 257, hdist = lire(5) + 1, hclen = lire(4) + 4;
        recharger(0);
        const pre = new Array(19).fill(0);
        for (let i = 0; i < hclen; i++) { pre[ORDRE_PRE[i]] = lire(3); avancer(); }
        const tpre = table(pre, 7);
        v = 0;
        const l = new Array(hlit + hdist + 140).fill(0);
        for (let i = 0; i < hlit + hdist;) {
          const s = symbole(tpre, 7);
          if (s < 16) l[i++] = s;
          else if (s === 16) { if (!i) throw new Error('GDeflate : répétition sans valeur'); const r = 3 + lire(2), x = l[i - 1]; for (let k = 0; k < r; k++) l[i++] = x; }
          else if (s === 17) { const r = 3 + lire(3); for (let k = 0; k < r; k++) l[i++] = 0; }
          else { const r = 11 + lire(7); for (let k = 0; k < r; k++) l[i++] = 0; }
          avancer();
        }
        if (l.slice(hlit + hdist).some(x => x)) throw new Error('GDeflate : longueurs en trop');
        lit = table(l.slice(0, hlit), 15); dist = table(l.slice(hlit, hlit + hdist), 15);
      } else throw new Error('GDeflate : bloc de type inconnu');
      v = 0;
      // Chaque tour : la voie lit un littéral ou une longueur ; une longueur réserve sa place et la copie se fait
      // au tour suivant de la même voie (après lecture de la distance). La première fin de bloc l'emporte.
      boucle: for (;;) {
        if (!enCopie[v]) {
          const s = symbole(lit, 15);
          if (s < 256) {
            if (o >= sortie.length) throw new Error('GDeflate : trop de données');
            sortie[o++] = s;
          } else if (s === 256) break boucle;
          else {
            if (s > 287) throw new Error('GDeflate : longueur invalide');
            const n = LONG_BASE[s - 257] + lire(LONG_EXTRA[s - 257]);
            if (o + n > sortie.length) throw new Error('GDeflate : trop de données');
            copieLong[v] = n; copieDest[v] = o; o += n; enCopie[v] = 1;
          }
        } else copier(dist);
        avancer();
      }
    }
    // Fin de bloc : les copies en attente sont faites, chaque voie avance une fois
    for (let n = 0; n < VOIES; n++) { if (enCopie[v]) copier(dist); avancer(); }
    if (fin) break;
  }
  return o;
}

/** Flux GDeflate complet (conteneur à tuiles) → Buffer de `taille` octets. */
function gdeflate(entree, taille) {
  const b = Buffer.isBuffer(entree) ? entree : Buffer.from(entree);
  if (b.length < 8 || b[0] !== 4 || b[1] !== 0xfb) throw new Error('GDeflate : en-tête inconnu');
  const tuiles = b.readUInt16LE(2), champ = b.readUInt32LE(4), derniere = (champ >>> 2) & 0x3ffff;
  if (!tuiles || 8 + 4 * tuiles > b.length) throw new Error('GDeflate : table des tuiles incohérente');
  const total = tuiles * TUILE - (derniere ? TUILE - derniere : 0);
  if (taille !== undefined && taille !== total) throw new Error('GDeflate : taille annoncée différente');
  const sortie = Buffer.alloc(total), debut = 8 + 4 * tuiles;
  for (let i = 0; i < tuiles; i++) {
    const de = i ? b.readUInt32LE(8 + 4 * i) : 0;
    const long = i < tuiles - 1 ? b.readUInt32LE(8 + 4 * (i + 1)) - de : b.readUInt32LE(8);
    if (de < 0 || long < 0 || debut + de + long > b.length) throw new Error('GDeflate : tuile hors du flux');
    // Zéros après la tuile : le décodeur lit par mots de 32 bits sans borne
    const src = new Uint8Array(long + 256);
    src.set(b.subarray(debut + de, debut + de + long));
    const n = i < tuiles - 1 || !derniere ? TUILE : derniere;
    const out = sortie.subarray(i * TUILE, i * TUILE + n);
    if (tuile(src, out) !== n) throw new Error('GDeflate : tuile incomplète');
  }
  return sortie;
}

module.exports = { gdeflate };
