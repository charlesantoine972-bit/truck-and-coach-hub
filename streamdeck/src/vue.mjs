// Ce qu'affiche une touche, d'après l'état donné par le programme d'aide (fonction pure, essayée par tests/vue.test.mjs).
export const NOTES = {
  // Courtes : lisibles sur une touche de 72 px (la notice dit quoi faire pour chacune).
  'jeu-derriere': 'Jeu pas devant', admin: 'Jeu en admin', 'profil-absent': 'Profil absent', format: 'Profil illisible',
  'sans-touche': 'Non réglée', 'trop-vite': 'Trop vite', systeme: 'Refusé', inconnue: 'Inconnue',
};

/**
 * `{etat, note}` pour la commande `c`. `contexte` : `{aide, etat, refus: Map(id → {raison, jusqua})}` ;
 * `secours` : nom affiché de la touche de secours réglée sur cette touche, ou ''.
 */
export function vue(c, { aide, etat, refus }, secours = '', maintenant = Date.now()) {
  if (!aide) return { etat: 'indispo', note: 'Aide arrêtée' };
  const r = refus && refus.get(c.id);
  if (r && r.jusqua > maintenant) return { etat: 'refus', note: NOTES[r.raison] || 'Refusé' };
  if (!etat) return { etat: 'neutre', note: '' };
  if (etat.devant === 'admin') return { etat: 'indispo', note: NOTES.admin };
  const duProfil = etat.profil === 'ok' && etat.commandes && etat.commandes[c.id] === true;
  if (duProfil) return { etat: 'neutre', note: '' };
  if (secours) return { etat: 'neutre', note: secours };
  if (etat.profil && etat.profil !== 'ok') return { etat: 'indispo', note: NOTES[etat.profil] || 'Profil ?' };
  return { etat: 'indispo', note: NOTES['sans-touche'] };
}
