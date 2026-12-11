// Images des touches, dessinées en SVG (144 × 144, la taille @2x du SDK ; le Stream Deck les met à l'échelle
// de chaque modèle). Pictogrammes dessinés pour Truck & Coach Hub au trait simple : aucune image du jeu reprise.
export const PAGES = ['conduite', 'lumieres', 'camion', 'cabine'];
const C = { fond: '#1c1c1c', texte: '#ffffff', gris: '#9a9a9a', actif: '#2fb35a', alerte: '#f0b400' };

const svg24 = (taille, corps) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">${corps}</svg>`;
const trait = (c, d) => `<g stroke="${c}" stroke-width="2">${d}</g>`;
const plein = (c, d) => `<g fill="${c}" stroke="none">${d}</g>`;

/** Pictogrammes, sur une grille de 24 (trait de 2). Pages (icônes de la liste) et commandes. */
const DESSINS = {
  // Pages
  conduite: (c) => trait(c, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M3.5 10.5h6M14.5 10.5h6M12 14.5v6"/>'),
  lumieres: (c) => trait(c, '<path d="M11 5c-4 0-6 3-6 7s2 7 6 7z"/><path d="M14 7h6M14 12h7M14 17h6"/>'),
  camion: (c) => trait(c, '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
  cabine: (c) => trait(c, '<path d="M4 20V9l4-5h9v16"/><path d="M8 4v6H4M11 13h3"/>'),
  // Commandes
  'clignotant-gauche': (c) => plein(c, '<path d="M3 12l8-7v4h10v6H11v4z"/>'),
  'clignotant-droit': (c) => plein(c, '<path d="M21 12l-8-7v4H3v6h10v4z"/>'),
  warnings: (c) => trait(c, '<path d="M12 3l10 17H2z"/><path d="M12 9.5l4.5 7.5h-9z"/>'),
  feux: (c) => trait(c, '<path d="M10 5C6 5 4 8 4 12s2 7 6 7z"/><path d="M13 9l7 2M13 13l7 2M13 17l7 2"/>'),
  'pleins-phares': (c) => trait(c, '<path d="M10 5C6 5 4 8 4 12s2 7 6 7z"/><path d="M13 7h8M13 12h8M13 17h8"/>'),
  contact: (c) => trait(c, '<circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M17 12v3.5M20 12v2.5"/>'),
  moteur: (c) => trait(c, '<path d="M5 9h3V7h6v2h3l2 3h2v5h-2l-2 2H8l-3-3H3v-5h2z"/><path d="M8 7V5h6v2"/>'),
  'frein-parc': (c) => trait(c, '<circle cx="12" cy="12" r="7"/><path d="M4 6.5a10 10 0 0 0 0 11M20 6.5a10 10 0 0 1 0 11"/><path d="M10.5 15.5v-7h2.2a2 2 0 0 1 0 4h-2.2"/>'),
  regulateur: (c) => trait(c, '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4.5-5"/><circle cx="12" cy="17" r="1"/><path d="M5 20h14"/>'),
  'frein-moteur': (c) => trait(c, '<path d="M3 6l18 12"/><path d="M15 20h6v-6"/><path d="M5 12v4M9 14v4"/>'),
  'essuie-glaces': (c) => trait(c, '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M12 18L6.5 9"/><circle cx="12" cy="18" r="1"/>'),
  'essieu-camion': (c) => trait(c, '<circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><path d="M10 17h4"/><path d="M12 12V3M8.5 6.5L12 3l3.5 3.5"/>'),
  'blocage-differentiel': (c) => trait(c, '<circle cx="12" cy="14" r="5"/><path d="M2 14h5M17 14h5"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/>'),
  carte: (c) => trait(c, '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  klaxon: (c) => trait(c, '<path d="M3 10h4l10-5v14L7 14H3z"/><path d="M7 14l1.5 5H11l-1-5"/><path d="M20 9.5v5"/>'),
};

export const ICONES = Object.fromEntries(Object.entries(DESSINS).map(([k, f]) => [k, (c, t) => svg24(t, f(c))]));

const echapper = (t) => String(t).replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));

/**
 * Image d'une touche. `etat` : 'neutre' (prête), 'actif' (allumé : barre et point verts), 'indispo' (grisée,
 * avec `note`), 'refus' (« ! » et note en jaune, après un appui refusé). `icone` : pictogramme de la commande.
 */
export function touche({ icone, titre, etat = 'neutre', note = '' }) {
  const lignes = String(titre || '').split('\n').slice(0, 2);
  const couleur = etat === 'indispo' ? C.gris : C.texte;
  // Titre plus petit si une ligne est longue (« Clignotant », « différentiel ») : lisible à 72 px.
  const long = Math.max(0, ...lignes.map((l) => [...l].length));
  const taille = long > 10 ? 18 : long > 8 ? 20 : 23;
  const y0 = (note ? 96 : 104) - (lignes.length - 1) * taille;
  const texte = lignes.map((l, i) =>
    `<text x="72" y="${y0 + i * (taille + 2)}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${taille}" font-weight="600" fill="${couleur}">${echapper(l)}</text>`).join('');
  const dessin = DESSINS[icone] ? svg24(lignes.length > 1 ? 44 : 52, DESSINS[icone](couleur)).replace('<svg ', `<svg x="${lignes.length > 1 ? 50 : 46}" y="${lignes.length > 1 ? 8 : 10}" `) : '';
  const texteBas = (etat === 'refus' ? '! ' : '') + note;
  const tailleBas = [...texteBas].length > 13 ? 16 : 19;
  const bas = note
    ? `<text x="72" y="134" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${tailleBas}" font-weight="600" fill="${etat === 'refus' ? C.alerte : C.gris}">${echapper(texteBas)}</text>`
    : '';
  const actif = etat === 'actif' ? `<rect x="0" y="136" width="144" height="8" fill="${C.actif}"/><circle cx="128" cy="16" r="7" fill="${C.actif}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${C.fond}"/>${dessin}${texte}${bas}${actif}</svg>`;
}

/** Adresse `data:` d'une image SVG, pour setImage. */
export const enDonnees = (svg) => 'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svg);
