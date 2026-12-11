// Profils tout faits livrés dans le plugin (.streamDeckProfile = archive zip au format des profils d'Elgato,
// version 2.0 : un dossier « <id>.sdProfile », un manifeste, et un dossier par page nommé d'après l'identifiant
// de la page en base 32 suivi de « Z »). Lot 1 : Stream Deck 15 touches (MK.1 / MK.2), une page.
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Archive zip (compression « deflate ») : `fichiers` = [[chemin, Buffer]]. Date fixe : sortie reproductible. */
export function zip(fichiers) {
  const locaux = [], centraux = [];
  let decalage = 0;
  for (const [nom, donnees] of fichiers) {
    const n = Buffer.from(nom, 'utf8'), comp = deflateRawSync(donnees), crc = crc32(donnees);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(0x0800, 6); l.writeUInt16LE(8, 8);
    l.writeUInt16LE(0, 10); l.writeUInt16LE(0x5b21, 12); l.writeUInt32LE(crc, 14);
    l.writeUInt32LE(comp.length, 18); l.writeUInt32LE(donnees.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5b21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20);
    c.writeUInt32LE(donnees.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(decalage, 42);
    locaux.push(l, n, comp); centraux.push(c, n);
    decalage += 30 + n.length + comp.length;
  }
  const central = Buffer.concat(centraux);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(fichiers.length, 8); fin.writeUInt16LE(fichiers.length, 10);
  fin.writeUInt32LE(central.length, 12); fin.writeUInt32LE(decalage, 16);
  return Buffer.concat([...locaux, central, fin]);
}

/** Identifiant stable (forme UUID) tiré d'un texte : le profil est le même à chaque construction. */
export function uuid(texte) {
  const h = createHash('sha256').update(texte).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Nom de dossier d'une page : identifiant en base 32 (alphabet d'Elgato, sans « U ») puis « Z ». */
export function dossierPage(id) {
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTVW';
  let bits = '';
  for (const o of Buffer.from(id.replace(/-/g, ''), 'hex')) bits += o.toString(2).padStart(8, '0');
  bits += '00';
  let s = '';
  for (let i = 0; i < bits.length; i += 5) s += A[parseInt(bits.slice(i, i + 5), 2)];
  return s + 'Z';
}

/** Profil d'une page : `cases` = [[\"col,ligne\", uuidAction, nom]]. `modele` : code du matériel d'Elgato. */
export function profil({ nom, modele, cases }) {
  const id = uuid('profil ' + nom).toUpperCase();
  const page = uuid('page ' + nom), defaut = uuid('page par défaut ' + nom);
  const racine = `${id}.sdProfile/`;
  const actions = Object.fromEntries(cases.map(([c, action, titre]) => [c, {
    ActionID: uuid(`action ${nom} ${c}`), LinkedTitle: true, Name: titre, Settings: {}, State: 0, States: [{}], UUID: action,
  }]));
  const json = (v) => Buffer.from(JSON.stringify(v), 'utf8');
  return zip([
    [racine + 'manifest.json', json({ Device: { Model: modele, UUID: '' }, Name: nom, Pages: { Current: page, Default: defaut, Pages: [page] }, Version: '2.0' })],
    [racine + `Profiles/${dossierPage(page)}/manifest.json`, json({ Controllers: [{ Actions: actions, Type: 'Keypad' }], Icon: '', Name: '' })],
    [racine + `Profiles/${dossierPage(defaut)}/manifest.json`, json({ Controllers: [{ Actions: {}, Type: 'Keypad' }], Icon: '', Name: '' })],
  ]);
}
