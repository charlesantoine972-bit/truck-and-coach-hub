// Le programme d'aide (bin/tch-touches.exe) : lancé par le plugin, il reçoit une ligne JSON par message sur
// son entrée et répond sur sa sortie. Pas de port, pas de fichier : aucun autre programme ne peut lui parler.
// S'il s'arrête, il est relancé (au plus une fois toutes les 5 s).
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';

const LIGNE_MAX = 64 * 1024;

/** Évènements : 'pret', 'arret', 'etat' (objet), 'commande' (réponse à un appui). */
export class Aide extends EventEmitter {
  constructor({ chemin, lancer = spawn, relance = 5000, periode = 2000 } = {}) {
    super();
    Object.assign(this, { chemin, lancer, relance, periode });
    this.processus = null;
    this.pret = false;
    this.arrete = false;
    this.minuteurs = [];
  }

  demarrer() {
    this.arrete = false;
    this.lancement();
    this.minuteurs.push(setInterval(() => this.ecrire({ op: 'etat' }), this.periode));
  }

  arreter() {
    this.arrete = true;
    this.minuteurs.forEach(clearInterval);
    if (this.processus) this.processus.stdin.end();
  }

  lancement() {
    if (this.arrete || this.processus) return;
    let p;
    try { p = this.lancer(this.chemin, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }); } catch { return this.plusTard(); }
    this.processus = p;
    let tampon = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (morceau) => {
      tampon += morceau;
      if (tampon.length > LIGNE_MAX) { p.kill(); return; }
      let i;
      while ((i = tampon.indexOf('\n')) >= 0) {
        const ligne = tampon.slice(0, i);
        tampon = tampon.slice(i + 1);
        let m;
        try { m = JSON.parse(ligne); } catch { continue; }
        if (m.op === 'etat') this.emit('etat', m);
        else if (m.op === 'commande') this.emit('commande', m);
      }
    });
    p.stdin.on('error', () => {});
    p.on('error', () => this.fin(p));
    p.on('exit', () => this.fin(p));
    this.pret = true;
    this.emit('pret');
    this.ecrire({ op: 'etat' });
  }

  fin(p) {
    if (this.processus !== p) return;
    this.processus = null;
    if (this.pret) { this.pret = false; this.emit('arret'); }
    this.plusTard();
  }

  plusTard() {
    if (!this.arrete) this.minuteurs.push(setTimeout(() => this.lancement(), this.relance));
  }

  ecrire(m) {
    if (!this.processus || !this.pret) return false;
    this.processus.stdin.write(JSON.stringify(m) + '\n');
    return true;
  }

  /** Touche du Stream Deck enfoncée (`appui` vrai) ou relâchée. `secours` : `{touche, ctrl, shift, alt}` ou null. */
  envoyer(id, appui, secours = null) { return this.ecrire({ op: 'commande', id, appui, secours }); }
}
