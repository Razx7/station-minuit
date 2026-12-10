'use strict';
/* Interface DOM générique : pile d'écrans, navigation clavier, Échap, HUD. */
(function () {
  var ecrans = ['menu-principal', 'panneau-aide', 'panneau-options', 'panneau-credits',
    'ecran-avertissement', 'menu-pause', 'ecran-fin'];
  var actif = null;   // écran visible (null : jeu sans menu)
  var pile = [];      // écrans précédents, pour « Retour »
  var hud = {};

  function $(id) { return document.getElementById(id); }

  /** Éléments que les flèches haut/bas parcourent dans l'écran actif. */
  function focusables() {
    if (!actif) return [];
    return Array.prototype.filter.call(
      $(actif).querySelectorAll('button, input[type="range"], input[type="checkbox"], input[type="radio"]'),
      function (e) { return !e.disabled && (e.type !== 'radio' || e.checked); });
  }

  function montrer(id) {
    ecrans.forEach(function (e) { $(e).classList.toggle('cache', e !== id); });
    actif = id;
    var enJeu = SM.state.phase === 'nuit' && id !== 'ecran-fin';
    hud.boite.classList.toggle('cache', !enJeu);
    hud.defense.classList.toggle('cache', !enJeu || id !== null);
    var f = focusables()[0];
    if (f) f.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function naviguer(sens) {
    var liste = focusables();
    if (!liste.length) return;
    var i = liste.indexOf(document.activeElement);
    i = i < 0 ? 0 : (i + sens + liste.length) % liste.length;
    liste[i].focus();
    SM.audio.bip(520, 0.05);
  }

  function clavier(ev) {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (pile.length) SM.ui.retour();
      else if (actif === 'menu-pause') SM.menu.reprendre();
      else if (!actif && SM.state.phase === 'nuit') SM.menu.pause();
    } else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && actif) {
      ev.preventDefault();   // y compris sur les curseurs : gauche/droite les règlent
      naviguer(ev.key === 'ArrowDown' ? 1 : -1);
    }
  }

  SM.ui = {
    init: function () {
      ['boite:hud', 'heure:hud-heure', 'nuit:hud-nuit', 'energie:hud-energie', 'usage:hud-usage',
        'defense:defense'].forEach(function (c) {
        var p = c.split(':'); hud[p[0]] = $(p[1]);
      });
      document.addEventListener('keydown', clavier);
      // Survol à la souris = focus : un seul élément mis en avant, clavier et souris confondus.
      document.addEventListener('mouseover', function (ev) {
        var b = ev.target.closest && ev.target.closest('.ecran button');
        if (b && !b.disabled && document.activeElement !== b) b.focus({ preventScroll: true });
      });
      // Délégation : tout bouton [data-ouvrir] ou [data-retour] de n'importe quel écran.
      document.addEventListener('click', function (ev) {
        var b = ev.target.closest('button');
        if (!b || b.disabled) return;
        if (b.hasAttribute('data-ouvrir')) SM.ui.ouvrir(b.getAttribute('data-ouvrir'));
        else if (b.hasAttribute('data-retour')) SM.ui.retour();
        else return;
        SM.audio.bip(780, 0.07);
      });
      $('version').textContent = 'v' + SM.config.version;
    },

    /** Ouvre un sous-écran ; « Retour » ou Échap revient au précédent. */
    ouvrir: function (id) {
      if (actif) pile.push(actif);
      montrer(id);
    },

    retour: function () {
      var precedent = pile.pop();
      montrer(precedent || null);
      // Rendre le focus au bouton qui avait ouvert le sous-écran.
      var b = precedent && $(precedent).querySelector('[data-ouvrir]:focus, [data-ouvrir]');
      if (b && pile.length === 0 && document.activeElement === document.body) b.focus();
    },

    /** Affiche un seul écran (ou aucun) et vide la pile. */
    afficherSeul: function (id) {
      pile = [];
      montrer(id);
    },

    ecranActif: function () { return actif; },

    afficherTitre: function () {
      SM.state.phase = 'titre';
      SM.state.pause = false;
      SM.menu.actualiser();
      this.afficherSeul('menu-principal');
    },

    message: function (txt) { var m = $('message'); if (m) m.textContent = txt; },

    update: function () {
      var s = SM.state;
      if (s.phase !== 'nuit') return;
      var h = Math.floor(s.heure), m = Math.floor((s.heure - h) * 60);
      hud.heure.textContent = h + ' h ' + (m < 10 ? '0' : '') + m;
      hud.nuit.textContent = 'Nuit ' + s.nuit;
      hud.energie.textContent = 'Énergie ' + Math.ceil(s.energie) + ' %';
      var u = SM.power.enPanne ? 0 : SM.power.usage();
      if (hud.usage.dataset.n !== String(u)) {
        hud.usage.dataset.n = u;
        hud.usage.setAttribute('aria-label', 'Usage ' + u + ' sur ' + SM.config.energie.barres);
        Array.prototype.forEach.call(hud.usage.children, function (b, i) { b.classList.toggle('on', i < u); });
      }
    }
  };
})();
