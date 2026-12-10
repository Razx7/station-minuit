'use strict';
/* Interface DOM : écran titre, HUD, écran de fin. */
(function () {
  var el = {};

  function $(id) { return document.getElementById(id); }
  function montrer(n, oui) { n.classList.toggle('cache', !oui); }

  SM.ui = {
    init: function () {
      ['ecran-titre', 'btn-jouer', 'info-nuit', 'hud', 'hud-heure', 'hud-nuit', 'hud-energie',
        'ecran-fin', 'fin-titre', 'btn-retour'].forEach(function (id) { el[id] = $(id); });
      el['btn-jouer'].addEventListener('click', function () {
        SM.audio.activer();
        SM.loop.lancerNuit(SM.save.lire().nuitMax);
      });
      el['btn-retour'].addEventListener('click', function () { SM.ui.afficherTitre(); });
      this.afficherTitre();
    },

    afficherTitre: function () {
      SM.state.phase = 'titre';
      var n = SM.save.lire().nuitMax;
      el['info-nuit'].textContent = n > 1 ? 'Reprise : nuit ' + n : '';
      montrer(el['ecran-titre'], true);
      montrer(el.hud, false);
      montrer(el['ecran-fin'], false);
    },

    afficherNuit: function () {
      montrer(el['ecran-titre'], false);
      montrer(el['ecran-fin'], false);
      montrer(el.hud, true);
    },

    afficherFin: function (victoire) {
      el['fin-titre'].textContent = victoire ? '6 h 00 — Vous avez tenu.' : 'La nuit a gagné.';
      montrer(el.hud, false);
      montrer(el['ecran-fin'], true);
    },

    message: function (txt) { if (el['info-nuit']) el['info-nuit'].textContent = txt; },

    update: function () {
      var s = SM.state;
      if (s.phase !== 'nuit') return;
      var h = Math.floor(s.heure), m = Math.floor((s.heure - h) * 60);
      el['hud-heure'].textContent = h + ' h ' + (m < 10 ? '0' : '') + m;
      el['hud-nuit'].textContent = 'Nuit ' + s.nuit;
      el['hud-energie'].textContent = 'Énergie ' + Math.ceil(s.energie) + ' %';
    }
  };
})();
