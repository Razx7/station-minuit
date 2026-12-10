'use strict';
/* Boucle principale et démarrage : ordre d'initialisation et de mise à jour des modules. */
(function () {
  var N = SM.config.nuit;
  var ordre = ['options', 'scene', 'textures', 'models', 'interior', 'lights', 'weather', 'view', 'fx',
    'doors', 'cameras', 'power', 'ai', 'audio', 'ui', 'menu'];
  var dernier = 0, actif = false;

  function avancerNuit(dt) {
    var s = SM.state;
    if (s.phase !== 'nuit' || s.pause) return;
    s.temps += dt;
    s.heure = N.heureDebut + (N.heureFin - N.heureDebut) * Math.min(1, s.temps / N.dureeSecondes);
    if (s.temps >= N.dureeSecondes) SM.loop.finNuit(true);
    else if (s.energie <= 0) SM.loop.finNuit(false);
  }

  function image(t) {
    if (!actif) return;
    var dt = Math.min(0.1, (t - dernier) / 1000 || 0); // borne : onglet en arrière-plan
    dernier = t;
    avancerNuit(dt);
    for (var i = 0; i < ordre.length; i++) SM[ordre[i]].update(dt);
    SM.scene.rendre();
    window.requestAnimationFrame(image);
  }

  SM.loop = {
    demarrer: function () {
      ordre.forEach(function (nom) { SM[nom].init(); });
      SM.options.appliquer();
      actif = true;
      dernier = performance.now();
      window.requestAnimationFrame(image);
    },

    arreter: function () { actif = false; },

    /** Lance la nuit n et l'enregistre comme partie en cours. */
    lancerNuit: function (n) {
      var d = SM.save.lire();
      d.nuitMax = Math.max(d.nuitMax, n);
      SM.save.ecrire(d);
      SM.state.nouvelleNuit(n);
      SM.view.reinitialiser();
      SM.ui.afficherSeul(null);
    },

    finNuit: function (victoire) {
      var s = SM.state;
      s.phase = victoire ? 'victoire' : 'defaite';
      if (victoire) SM.save.debloquer(s.nuit + 1);
      SM.menu.afficherFin(victoire, s.nuit);
    }
  };

  document.addEventListener('DOMContentLoaded', SM.loop.demarrer);
})();
