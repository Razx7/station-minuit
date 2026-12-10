'use strict';
/* Menus : titre néon, actions (nouvelle nuit, continuer, pause, fin), formulaire d'options. */
(function () {
  var N = SM.config.neon;
  var lettres = [], chrono = 0, prochain = 2, sequence = [], cible = null, calme = false;
  var attente = null;   // partie demandée pendant l'avertissement
  var form = null;

  function $(id) { return document.getElementById(id); }

  function construireNeon() {
    var h = $('neon');
    'STATION MINUIT'.split(' ').forEach(function (mot) {
      var m = document.createElement('span');
      m.className = 'mot';
      m.setAttribute('aria-hidden', 'true');
      mot.split('').forEach(function (c) {
        var l = document.createElement('span');
        l.className = 'l'; l.textContent = c;
        m.appendChild(l); lettres.push(l);
      });
      h.appendChild(m);
    });
  }

  /** Une lettre grésille : quelques bascules rapides, parfois une extinction plus longue. */
  function gresiller(dt) {
    chrono += dt;
    if (sequence.length) {
      if (chrono >= sequence[0]) { chrono = 0; sequence.shift(); cible.classList.toggle('eteinte'); }
      if (!sequence.length) {
        cible.classList.remove('eteinte');
        prochain = N.pauseMin + Math.random() * (N.pauseMax - N.pauseMin);
      }
    } else if (chrono >= prochain) {
      chrono = 0;
      cible = lettres[Math.floor(Math.random() * lettres.length)];
      var n = 2 * (1 + Math.floor(Math.random() * 3)) - 1;  // nombre impair : finit éteinte
      for (var i = 0; i < n; i++) sequence.push(0.04 + Math.random() * 0.1);
      sequence.push(Math.random() < 0.35 ? 1 + Math.random() * 2 : 0.15);
    }
  }

  function lancer(type) {
    var n = 1;
    if (type === 'nouvelle') SM.save.nouvelle();
    else n = SM.save.lire().nuitMax;
    SM.loop.lancerNuit(n);
  }

  function demander(type) {
    if (SM.options.get('avertissementVu')) { lancer(type); return; }
    attente = type;
    SM.ui.ouvrir('ecran-avertissement');
  }

  function remplirForm(o) {
    if (!form) return;
    ['volume', 'musique', 'effets', 'sensibilite'].forEach(function (k) {
      var champ = form.elements[k];
      champ.value = o[k];
      champ.nextElementSibling.textContent = k === 'sensibilite'
        ? Number(o[k]).toFixed(1).replace('.', ',') : o[k] + ' %';
    });
    form.querySelector('input[name="qualite"][value="' + o.qualite + '"]').checked = true;
    form.elements.reduireFlashs.checked = !!o.reduireFlashs;
  }

  var actions = {
    nouvelle: function () { demander('nouvelle'); },
    continuer: function () { demander('continuer'); },
    commencer: function () { SM.options.set('avertissementVu', true); lancer(attente || 'nouvelle'); attente = null; },
    pause: function () { SM.menu.pause(); },
    reprendre: function () { SM.menu.reprendre(); },
    quitter: function () { SM.power.retablir(); SM.ui.afficherTitre(); },
    suite: function () { SM.loop.lancerNuit(SM.save.lire().nuitMax); }
  };

  SM.menu = {
    init: function () {
      construireNeon();
      form = $('form-options');
      form.addEventListener('input', function (ev) {
        var c = ev.target, v = c.type === 'checkbox' ? c.checked : c.type === 'range' ? Number(c.value) : c.value;
        SM.options.set(c.name, v);
      });
      document.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-action]');
        if (!b || b.disabled || !actions[b.dataset.action]) return;
        SM.audio.bip(880, 0.08);
        actions[b.dataset.action]();
      });
      // Onglet masqué pendant la nuit : pause automatique.
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && SM.state.phase === 'nuit' && !SM.state.pause) SM.menu.pause();
      });
      SM.ui.afficherTitre();
    },

    /** Met à jour le bouton « Continuer » selon la sauvegarde. */
    actualiser: function () {
      var b = $('btn-continuer'), existe = SM.save.existe();
      b.disabled = !existe;
      $('continuer-detail').textContent = existe ? 'nuit ' + SM.save.lire().nuitMax : 'aucune sauvegarde';
    },

    pause: function () {
      SM.state.pause = true;
      SM.ui.afficherSeul('menu-pause');
    },

    reprendre: function () {
      SM.state.pause = false;
      SM.ui.afficherSeul(null);
    },

    afficherFin: function (victoire, nuit, cause) {
      var derniere = nuit >= SM.config.nuit.nombre;
      $('fin-titre').textContent = victoire
        ? (derniere ? '6 h 00. La dernière nuit est passée.' : '6 h 00. Vous avez tenu.')
        : cause === 'panne' ? 'Plus de courant. Il vous a trouvé dans le noir.' : 'Le rideau était levé.';
      var suite = $('btn-suite');
      suite.textContent = victoire ? 'Nuit suivante' : 'Réessayer la nuit ' + nuit;
      suite.classList.toggle('cache', victoire && derniere);
      SM.ui.afficherSeul('ecran-fin');
    },

    appliquerOptions: function (o) {
      calme = !!o.reduireFlashs;
      document.body.classList.toggle('sans-flash', calme);
      if (calme) lettres.forEach(function (l) { l.classList.remove('eteinte'); });
      remplirForm(o);
    },

    update: function (dt) {
      if (calme || !lettres.length || SM.ui.ecranActif() !== 'menu-principal') return;
      gresiller(dt);
    }
  };
})();
