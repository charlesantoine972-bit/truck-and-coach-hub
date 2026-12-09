/* Espace du jeu → VTC → Discord de la VTC (lot 11 de la 1.2, demande de Charles).
   Le joueur colle l'adresse d'un webhook de son salon ; Rust la vérifie, la chiffre par Windows comme la clé Steam
   et ne la renvoie jamais. Rien n'est envoyé tant que l'interrupteur est éteint (essai compris).
   Envoyés ensuite : chaque livraison (trajet, cargaison, km, note, bénéfice) et le rapport de la semaine passée.
   Fonctions du pont : vtc.webhook, webhookEnregistrer, webhookEffacer, webhookActiver, webhookEssai, webhookSemaine. */

const vtcDiscordPret = () => !!(window.tel && window.tel.vtc && window.tel.vtc.webhook);
const vtcDiscordMsg = t => vtcDire(document.getElementById('vtcDiscordMsg'), t);

function vtcDiscordAfficher(e){
  const configure = !!(e && e.configure), actif = !!(e && e.actif);
  setText('vtcDiscordEtat', configure ? 'Une adresse est enregistrée. Pour la changer, colle la nouvelle ci-dessous.' : 'Aucune adresse enregistrée.');
  document.getElementById('vtcDiscordEffacer').disabled = !configure;
  const sw = document.getElementById('vtcDiscordActif');
  sw.checked = actif; sw.disabled = !configure;
  setText('vtcDiscordActifEtat', !configure ? 'Enregistre d’abord une adresse.' : actif ? 'Activé : les livraisons partent dans le salon.' : 'Désactivé : rien n’est envoyé.');
  document.getElementById('vtcDiscordEssai').disabled = !actif;
  document.getElementById('vtcDiscordSemaine').disabled = !actif;
}

async function renderVtcDiscord(){
  vtcDiscordMsg('');
  if (!vtcDiscordPret()) { vtcDiscordAfficher(null); vtcDiscordMsg('Disponible dans l’application installée.'); return; }
  const r = await window.tel.vtc.webhook();
  vtcDiscordAfficher(r && r.ok ? r.data : null);
}

/* Un appel du pont : bouton désactivé pendant l'appel, réponse annoncée dans la zone de message.
   Le focus clavier n'est jamais perdu : s'il est tombé sur la page (bouton désactivé), il revient au bouton,
   ou au champ de l'adresse si le bouton reste désactivé (après « Effacer »). */
async function vtcDiscordAppel(bouton, attente, appel, reussite){
  if (!vtcDiscordPret()) return;
  const avant = document.activeElement;
  if (bouton) bouton.disabled = true;
  vtcDiscordMsg(attente);
  let r;
  try { r = await appel(); } catch (e) { r = { ok: false, error: (e && e.message) || 'Erreur inattendue.' }; }
  await renderVtcDiscord().catch(() => {});
  vtcDiscordMsg(r.ok ? reussite(r.data) : r.error);
  const ici = document.activeElement, perdu = !ici || ici === document.body || ici.disabled;
  if (perdu && avant && avant !== document.body) (avant.disabled ? document.getElementById('vtcDiscordAdresse') : avant).focus();
}

function brancherVtcDiscord(){
  const champ = document.getElementById('vtcDiscordAdresse');
  document.getElementById('vtcDiscordForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const adresse = champ.value.trim();
    if (!adresse) { vtcDiscordMsg('Colle l’adresse du webhook dans le champ.'); champ.focus(); return; }
    vtcDiscordAppel(document.getElementById('vtcDiscordEnregistrer'), 'Enregistrement…', () => window.tel.vtc.webhookEnregistrer(adresse),
      d => { champ.value = ''; return d && d.actif ? 'Adresse enregistrée.' : 'Adresse enregistrée. Active l’envoi pour que les livraisons partent.'; });
  });
  document.getElementById('vtcDiscordEffacer').onclick = e => vtcDiscordAppel(e.currentTarget, 'Effacement…', () => window.tel.vtc.webhookEffacer(), () => 'Adresse effacée : plus rien ne sera envoyé.');
  document.getElementById('vtcDiscordActif').onchange = e => {
    const on = e.currentTarget.checked;
    vtcDiscordAppel(null, on ? 'Activation…' : 'Arrêt…', () => window.tel.vtc.webhookActiver(on), () => on ? 'Envoi activé : la prochaine livraison partira dans le salon.' : 'Envoi désactivé : rien ne sera envoyé.');
  };
  document.getElementById('vtcDiscordEssai').onclick = e => vtcDiscordAppel(e.currentTarget, 'Envoi du message d’essai…', () => window.tel.vtc.webhookEssai(), () => 'Message d’essai envoyé : regarde le salon Discord.');
  document.getElementById('vtcDiscordSemaine').onclick = e => vtcDiscordAppel(e.currentTarget, 'Envoi du rapport…', () => window.tel.vtc.webhookSemaine(), () => 'Rapport de la semaine en cours envoyé.');
}
