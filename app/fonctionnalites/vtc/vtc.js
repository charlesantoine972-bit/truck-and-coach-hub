/* Entreprise → VTC (lot 11 de la 1.2) : fiche chauffeur, Discord de la VTC, Prêt pour le convoi.
   vtcOuvrir est appelée par go() (commun/navigation.js) ; les boutons sont branchés ici, une seule fois.
   Groupe « VTC » du menu d'Entreprise (demande de Charles du 10 décembre : « entreprise obtient la catégorie VTC aussi »),
   seule modification permise dans cet espace gelé ; pas de nouvelle page. */
function vtcOuvrir(view){
  const rendu = { 'vtc-fiche': renderVtcFiche, 'vtc-discord': renderVtcDiscord, 'vtc-convoi': renderVtcConvoi }[view];
  if (rendu) rendu().catch(() => {});
}
document.getElementById('vtcFichePng').onclick = () => vtcExporterFiche('png');
document.getElementById('vtcFichePdf').onclick = () => vtcExporterFiche('pdf');
brancherVtcDiscord();
brancherVtcConvoi();
