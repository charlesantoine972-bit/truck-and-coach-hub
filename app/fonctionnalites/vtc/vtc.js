/* Espace du jeu → VTC (lot 11 de la 1.2) : fiche chauffeur, Discord de la VTC, Prêt pour le convoi.
   vtcOuvrir est appelée par go() (commun/navigation.js) ; les boutons sont branchés ici, une seule fois.
   Hors de l'espace Entreprise (gelé) : groupe « VTC » du menu de l'espace du jeu. */
function vtcOuvrir(view){
  const rendu = { 'vtc-fiche': renderVtcFiche, 'vtc-discord': renderVtcDiscord, 'vtc-convoi': renderVtcConvoi }[view];
  if (rendu) rendu().catch(() => {});
}
document.getElementById('vtcFichePng').onclick = () => vtcExporterFiche('png');
document.getElementById('vtcFichePdf').onclick = () => vtcExporterFiche('pdf');
brancherVtcDiscord();
brancherVtcConvoi();
