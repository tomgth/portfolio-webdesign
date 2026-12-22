/* Exécuté tout de suite (avant l'affichage) : prépare les classes d'animation.
 * Aucune donnée n'est stockée sur l'appareil. */
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("no-motion");
  }
  // Filet de sécurité : si les animations ne démarrent pas, tout le contenu s'affiche.
  window.setTimeout(function () {
    if (!root.classList.contains("motion-ready")) root.classList.add("no-motion");
  }, 4000);
})();
