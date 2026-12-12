// Images des touches, en SVG (144 × 144, la taille @2x du SDK ; le Stream Deck les met à l'échelle de chaque
// modèle) : un grand pictogramme façon voyant de tableau de bord, et une seule ligne de texte.
import { PICTOS } from './pictos.mjs';

const C = { fond: '#1c1c1c', texte: '#ffffff', gris: '#9a9a9a', actif: '#2fb35a', alerte: '#f0b400' };
// Couleur habituelle du voyant dans un camion ; blanc s'il n'y en a pas. Elle dit QUELLE commande c'est, pas
// si elle est allumée : le plugin ne connaît pas l'état du jeu, la couleur ne change donc jamais avec un appui.
const VERT = '#3ecf6b', BLEU = '#5aa5ff', ROUGE = '#ff5c50', ORANGE = '#ffb020';
const COULEURS = {
  'clignotant-gauche': VERT, 'clignotant-droit': VERT, feux: VERT, regulateur: VERT, 'pleins-phares': BLEU,
  warnings: ROUGE, 'frein-parc': ROUGE, 'blocage-differentiel': ORANGE,
};

// Les flèches de la banque sont petites dans leur case : agrandies pour peser autant que les autres.
const ECHELLES = { 'clignotant-gauche': 1.35, 'clignotant-droit': 1.35 };
const centre = (id) => (ECHELLES[id] ? ` transform="translate(12 12) scale(${ECHELLES[id]}) translate(-12 -12)"` : '');

const picto = (id, couleur, taille, place = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${place}width="${taille}" height="${taille}" viewBox="0 0 24 24"><g fill="${couleur}"${centre(id)}>${PICTOS[id].corps.replaceAll('currentColor', couleur)}</g></svg>`;

/** Pictogramme seul, d'une couleur : liste des actions et catégorie (blanc, comme le demande Elgato). */
export const ICONES = Object.fromEntries(Object.keys(PICTOS).map((id) => [id, (couleur, taille) => picto(id, couleur, taille)]));

const echapper = (t) => String(t).replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));

/**
 * Image d'une touche. `etat` : 'neutre' (prête), 'actif' (allumé : barre et point verts), 'indispo' (grisée,
 * avec `note`), 'refus' (grisée, « ! » et note en jaune, après un appui refusé). La note prend la place du titre,
 * sauf sur une touche prête (touche de secours) : le nom de la commande reste affiché.
 */
export function touche({ icone, titre, etat = 'neutre', note = '' }) {
  const texte = note && etat !== 'neutre' ? (etat === 'refus' ? '! ' : '') + note : String(titre || '');
  const couleur = etat === 'refus' ? C.alerte : etat === 'indispo' ? C.gris : C.texte;
  // Une seule ligne, plus petite si elle est longue : lisible à 72 px.
  const long = [...texte].length;
  const taille = long > 14 ? 18 : long > 10 ? 22 : 24;
  const dessin = PICTOS[icone] ? picto(icone, etat === 'indispo' || etat === 'refus' ? C.gris : COULEURS[icone] || C.texte, 96, 'x="24" y="8" ') : '';
  const ligne = texte
    ? `<text x="72" y="130" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${taille}" font-weight="600" fill="${couleur}">${echapper(texte)}</text>`
    : '';
  const actif = etat === 'actif' ? `<rect x="0" y="136" width="144" height="8" fill="${C.actif}"/><circle cx="128" cy="16" r="7" fill="${C.actif}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${C.fond}"/>${dessin}${ligne}${actif}</svg>`;
}

/** Adresse `data:` d'une image SVG, pour setImage. */
export const enDonnees = (svg) => 'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svg);
