'use strict';
/* Préférences du joueur (volume, regard, qualité, accessibilité), sauvegardées à part. */
(function () {
  var C = SM.config.options;
  var valeurs = null;
  // Modules qui réagissent aux préférences via appliquerOptions(valeurs).
  var abonnes = ['scene', 'lights', 'weather', 'view', 'fx', 'post', 'cameras', 'monster', 'audio', 'ui', 'menu'];

  function charger() {
    var v = Object.assign({}, C.defaut);
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) v.qualite = 'basse';
    try {
      var brut = window.localStorage.getItem(C.cle);
      if (brut) Object.assign(v, JSON.parse(brut));
    } catch (e) { /* stockage indisponible : valeurs par défaut */ }
    return v;
  }

  SM.options = {
    init: function () { valeurs = charger(); },

    get: function (cle) { return valeurs[cle]; },
    tout: function () { return Object.assign({}, valeurs); },

    /** Modifie une préférence, la sauvegarde et l'applique immédiatement. */
    set: function (cle, val) {
      valeurs[cle] = val;
      try { window.localStorage.setItem(C.cle, JSON.stringify(valeurs)); } catch (e) { /* ignoré */ }
      this.appliquer();
    },

    appliquer: function () {
      abonnes.forEach(function (n) {
        if (SM[n] && SM[n].appliquerOptions) SM[n].appliquerOptions(valeurs);
      });
    },

    update: function () {}
  };
})();
