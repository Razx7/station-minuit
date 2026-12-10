'use strict';
/* Sauvegarde locale (localStorage), tolérante aux navigateurs qui la refusent. */
(function () {
  var cle = SM.config.sauvegarde.cle;
  var defaut = { nuitMax: 1, version: SM.config.version };

  function lire() {
    try {
      var brut = window.localStorage.getItem(cle);
      if (!brut) return Object.assign({}, defaut);
      return Object.assign({}, defaut, JSON.parse(brut));
    } catch (e) {
      return Object.assign({}, defaut);
    }
  }

  function ecrire(donnees) {
    try {
      window.localStorage.setItem(cle, JSON.stringify(donnees));
      return true;
    } catch (e) {
      return false;
    }
  }

  SM.save = {
    lire: lire,
    ecrire: ecrire,
    /** Vrai si une partie a déjà été commencée sur ce navigateur. */
    existe: function () {
      try { return window.localStorage.getItem(cle) !== null; } catch (e) { return false; }
    },
    /** Nouvelle partie : repart de la nuit 1. */
    nouvelle: function () { return ecrire({ nuitMax: 1, version: SM.config.version }); },
    /** Débloque la nuit suivante après une victoire. */
    debloquer: function (n) {
      var d = lire();
      if (n > d.nuitMax) { d.nuitMax = Math.min(n, SM.config.nuit.nombre); ecrire(d); }
      return d;
    },
    effacer: function () {
      try { window.localStorage.removeItem(cle); } catch (e) { /* ignoré */ }
    }
  };
})();
