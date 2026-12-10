'use strict';
/* Boucle principale et démarrage : ordre d'initialisation et de mise à jour des modules. */
(function () {
  var N = SM.config.nuit;
  var ordre = ['options', 'scene', 'textures', 'models', 'interior', 'lights', 'weather', 'view', 'fx', 'post',
    'doors', 'cameras', 'power', 'monster', 'ai', 'audio', 'ui', 'menu'];
  var dernier = 0, actif = false;

  function avancerNuit(dt) {
    var s = SM.state;
    if (s.phase !== 'nuit' || s.pause || s.attaque) return;
    s.temps += dt;
    s.heure = N.heureDebut + (N.heureFin - N.heureDebut) * Math.min(1, s.temps / N.dureeSecondes);
    // 6 h : victoire, même pendant une panne (la défaite passe par SM.ai.attaque).
    if (s.temps >= N.dureeSecondes) SM.loop.finNuit(true);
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
      SM.power.retablir();
      SM.state.nouvelleNuit(n);
      SM.view.reinitialiser();
      SM.doors.reinitialiser();
      SM.ai.reinitialiser();
      SM.ui.afficherSeul(null);
    },

    /** Fin de nuit : victoire à 6 h, ou défaite (cause : 'porte' ou 'panne'). */
    finNuit: function (victoire, cause) {
      var s = SM.state;
      s.phase = victoire ? 'victoire' : 'defaite';
      s.attaque = null;
      SM.doors.relacherTout();
      SM.monster.cacher();
      if (victoire) SM.save.debloquer(s.nuit + 1);
      SM.menu.afficherFin(victoire, s.nuit, cause);
    }
  };

  document.addEventListener('DOMContentLoaded', SM.loop.demarrer);
})();
