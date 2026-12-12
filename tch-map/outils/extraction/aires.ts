// TCH Map : aires de repos et stations-service du jeu, en coordonnées du jeu (mètres), pour l'application hôte.
import fs from 'fs';
import path from 'path';

type Point = { x: number; y: number; icon: string; type: string; secret?: boolean; dlcGuard?: number };
// Deux points du même genre à moins de 150 m : la même aire (une station a un point par pompe, un parking plusieurs places)
const PROCHE = 150;

/** Écrit `aires.json` : `{ aires: [[x, z, parking, station], …] }` (1 ou 0) ; renvoie les nombres trouvés. */
export function ecrireAires(pois: Iterable<Point>, outDir: string, gardes: Set<number>): { aires: number; stations: number } {
  const groupes: { x: number; z: number; n: number; parking: 0 | 1; station: 0 | 1 }[] = [];
  const cases = new Map<string, typeof groupes>();
  for (const p of pois) {
    const parking = p.icon === 'parking_ico', station = p.icon === 'gas_ico';
    if (p.type !== 'facility' || p.secret || !(parking || station)) continue;
    if (p.dlcGuard != null && !gardes.has(p.dlcGuard)) continue;   // DLC absente (les stations n'ont pas cette information)
    const cx = Math.floor(p.x / PROCHE), cz = Math.floor(p.y / PROCHE);
    let g: (typeof groupes)[number] | undefined;
    for (let i = -1; i <= 1 && !g; i++) for (let j = -1; j <= 1 && !g; j++) {
      g = cases.get(`${cx + i}|${cz + j}`)?.find(a => Math.hypot(a.x - p.x, a.z - p.y) <= PROCHE);
    }
    if (!g) {
      g = { x: p.x, z: p.y, n: 0, parking: 0, station: 0 };
      groupes.push(g);
      const cle = `${cx}|${cz}`;
      cases.set(cle, [...(cases.get(cle) ?? []), g]);
    }
    g.n++;
    if (parking) g.parking = 1;
    if (station) g.station = 1;
  }
  fs.writeFileSync(path.join(outDir, 'aires.json'), JSON.stringify({ aires: groupes.map(g => [Math.round(g.x), Math.round(g.z), g.parking, g.station]) }));
  return { aires: groupes.filter(g => g.parking).length, stations: groupes.filter(g => g.station).length };
}
