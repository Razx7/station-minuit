'use strict';
/* Énergie de la station : consommation selon les équipements actifs. */
(function () {
  var E = SM.config.energie;

  SM.power = {
    init: function () {},

    /** Consommation actuelle en % par seconde. */
    conso: function () {
      var s = SM.state, c = E.conso.base;
      if (s.portes.gauche) c += E.conso.porte;
      if (s.portes.droite) c += E.conso.porte;
      if (s.cameraActive !== null) c += E.conso.camera;
      return c;
    },

    update: function (dt) {
      var s = SM.state;
      if (s.phase !== 'nuit') return;
      s.energie = Math.max(0, s.energie - this.conso() * dt);
    }
  };
})();
