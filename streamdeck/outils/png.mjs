// Icône du plugin en PNG (le manifeste l'exige en PNG, 256 px et 512 px en @2x), dessinée à la main :
// fond sombre et camion au trait blanc, comme les icônes SVG des touches. Encodeur PNG minimal (zlib de Node).
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function bloc(type, donnees) {
  const t = Buffer.from(type, 'ascii');
  const l = Buffer.alloc(4); l.writeUInt32BE(donnees.length);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, donnees])));
  return Buffer.concat([l, t, donnees, c]);
}

/** PNG `taille` × `taille` : `pixel(x, y)` renvoie [r, g, b, a] pour des coordonnées de 0 à 1. */
export function png(taille, pixel) {
  const lignes = Buffer.alloc(taille * (taille * 4 + 1));
  for (let y = 0; y < taille; y++) {
    lignes[y * (taille * 4 + 1)] = 0;
    for (let x = 0; x < taille; x++) {
      // 4 échantillons par pixel : bords adoucis.
      let r = 0, g = 0, b = 0, a = 0;
      for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const p = pixel((x + dx) / taille, (y + dy) / taille);
        r += p[0]; g += p[1]; b += p[2]; a += p[3];
      }
      lignes.set([r / 4, g / 4, b / 4, a / 4].map(Math.round), y * (taille * 4 + 1) + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(taille, 0); ihdr.writeUInt32BE(taille, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloc('IHDR', ihdr), bloc('IDAT', deflateSync(lignes)), bloc('IEND', Buffer.alloc(0))]);
}

// Camion au trait (même dessin que l'icône SVG « camion », grille de 24 ramenée à 0–1 avec une marge).
const segments = [[2, 6, 13, 6], [13, 6, 13, 16], [13, 16, 2, 16], [2, 16, 2, 6], [13, 9, 17, 9], [17, 9, 21, 13], [21, 13, 21, 16], [21, 16, 13, 16]];
const roues = [[6, 18], [17, 18]];
function distSegment(px, py, [x1, y1, x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
export function iconePlugin(x, y) {
  const g = 11.5 + (x - 0.5) * 28, h = 13 + (y - 0.5) * 28;   // grille de 24, camion centré avec une marge
  const d = Math.min(...segments.map((s) => distSegment(g, h, s)), ...roues.map(([cx, cy]) => Math.abs(Math.hypot(g - cx, h - cy) - 2)));
  return d <= 1 ? [255, 255, 255, 255] : [28, 28, 28, 255];
}
