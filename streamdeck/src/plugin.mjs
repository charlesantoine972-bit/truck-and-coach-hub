// Plugin Stream Deck « Truck & Coach Hub — Télécommande » : une action par commande du jeu (commandes.json).
// L'appui est transmis au programme d'aide (bin/tch-touches.exe), qui envoie au jeu la touche réglée dans le
// profil du joueur (ou la touche de secours choisie dans les réglages de la touche), seulement si ETS2 ou ATS
// est au premier plan. Un appui = une touche : pas de multi-action, aucune macro.
import streamDeck, { SingletonAction } from '@elgato/streamdeck';
import { fileURLToPath } from 'node:url';
import commandes from '../commandes.json';
import touches from '../touches.json';
import { Aide } from './aide.mjs';
import { enDonnees, touche } from './dessins.mjs';
import { vue } from './vue.mjs';

export const UUID = 'fr.truckcoachhub.telecommande';
const aide = new Aide({ chemin: fileURLToPath(new URL('./tch-touches.exe', import.meta.url)) });
const contexte = { aide: false, etat: null, refus: new Map() };
const NOMS = new Map(touches.map((t) => [t.touche, t.nom]));

/** Touche de secours valide des réglages d'une touche, ou null. */
function secoursDe(reglages) {
  const s = reglages && reglages.secours;
  return s && NOMS.has(s.touche) ? { touche: s.touche, ctrl: !!s.ctrl, shift: !!s.shift, alt: !!s.alt } : null;
}
const nomSecours = (s) => (s ? [s.ctrl && 'Ctrl', s.shift && 'Maj', s.alt && 'Alt', NOMS.get(s.touche)].filter(Boolean).join('+') : '');

class CommandeDuJeu extends SingletonAction {
  constructor(c) {
    super();
    Object.defineProperty(this, 'manifestId', { value: `${UUID}.${c.id}` });
    this.c = c;
    this.reglages = new Map();   // touche du Stream Deck → réglages
    this.dessins = new Map();    // touche du Stream Deck → dernière image envoyée
  }

  async dessiner() {
    for (const a of this.actions) {
      const v = vue(this.c, contexte, nomSecours(secoursDe(this.reglages.get(a.id))));
      const image = enDonnees(touche({ icone: this.c.id, titre: this.c.titre, ...v }));
      if (this.dessins.get(a.id) === image || !a.setImage) continue;
      this.dessins.set(a.id, image);
      await a.setImage(image);
    }
  }

  async onWillAppear(ev) {
    this.reglages.set(ev.action.id, ev.payload.settings || {});
    this.dessins.delete(ev.action.id);
    await this.dessiner();
  }

  onWillDisappear(ev) {
    // Touche qui disparaît (page ou profil changé) pendant un maintien : on relâche dans le jeu.
    aide.envoyer(this.c.id, false, secoursDe(ev.payload.settings));
    this.reglages.delete(ev.action.id);
    this.dessins.delete(ev.action.id);
  }

  async onDidReceiveSettings(ev) {
    this.reglages.set(ev.action.id, ev.payload.settings || {});
    await this.dessiner();
  }

  async onKeyDown(ev) {
    if (!aide.envoyer(this.c.id, true, secoursDe(ev.payload.settings))) await ev.action.showAlert();
  }

  async onKeyUp(ev) { aide.envoyer(this.c.id, false, secoursDe(ev.payload.settings)); }
}

const actions = new Map(commandes.map((c) => [c.id, new CommandeDuJeu(c)]));
const toutDessiner = () => Promise.all([...actions.values()].map((a) => a.dessiner()));

aide.on('pret', () => { contexte.aide = true; toutDessiner(); });
aide.on('arret', () => { contexte.aide = false; contexte.etat = null; toutDessiner(); });
aide.on('etat', (e) => { contexte.etat = e; toutDessiner(); });
aide.on('commande', async (r) => {
  const a = actions.get(r.id);
  if (!a || r.ok || !r.appui) return;
  contexte.refus.set(r.id, { raison: r.raison, jusqua: Date.now() + 2500 });
  await a.dessiner();
  for (const x of a.actions) if (x.showAlert) await x.showAlert();
  setTimeout(() => a.dessiner(), 2600);
});

for (const a of actions.values()) streamDeck.actions.registerAction(a);
aide.demarrer();
streamDeck.connect();
