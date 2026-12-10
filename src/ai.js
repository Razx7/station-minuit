'use strict';
/* Le Pompiste : vient se poster à une porte, reste un moment, puis attaque si le rideau
   est ouvert (sinon il cogne et repart). Visible seulement lampe allumée ; alerte sonore
   la première fois qu'on le voit à chaque visite. Gère aussi le sursaut final. */
(function () {
  var A = SM.config.ai;
  var etat = 'absent', cote = null, chrono = 0, vu = false;

  function hasard(p) { return p[0] + Math.random() * (p[1] - p[0]); }
  function facteur() { return Math.pow(A.facteurNuit, SM.state.nuit - 1); }

  function arriver(c) {
    etat = 'porte'; cote = c; vu = false;
    chrono = Math.max(A.presenceMin, hasard(A.presence) * facteur());
    SM.audio.pas(c);
  }

  function partir() {
    etat = 'absent'; cote = null;
    chrono = hasard(A.intervalle) * facteur();
    SM.monster.afficher(null);
  }

  SM.ai = {
    init: function () {},

    /** Début de nuit : personne aux portes. */
    reinitialiser: function () {
      etat = 'absent'; cote = null;
      chrono = hasard(A.premiereVisite) * facteur();
      SM.monster.cacher();
    },

    /** Côté où se tient le Pompiste (null s'il est absent). */
    position: function () { return etat === 'porte' ? cote : null; },
    alerteJouee: function () { return vu; },

    /** Pour les tests : éloigne le Pompiste pendant n secondes. */
    suspendre: function (n) { etat = 'absent'; cote = null; chrono = n; SM.monster.afficher(null); },

    /** Pour les tests : le fait venir tout de suite à une porte, pour une durée donnée. */
    forcer: function (c, duree) { arriver(c); if (duree) chrono = duree; },

    /** Sursaut final, puis écran de fin (cause : 'porte' ou 'panne'). */
    attaque: function (cause) {
      var s = SM.state;
      if (s.attaque) return;
      s.attaque = { t: 0, cause: cause };
      etat = 'absent';
      SM.doors.relacherTout();
      SM.monster.surgir();
      SM.audio.cri();
      SM.view.secouer(A.attaque);
      SM.fx.flash();
    },

    update: function (dt) {
      var s = SM.state;
      if (s.attaque) {
        s.attaque.t += dt;
        if (s.attaque.t >= A.attaque) SM.loop.finNuit(false, s.attaque.cause);
        return;
      }
      if (s.phase !== 'nuit' || s.pause) return;
      if (SM.power.enPanne) { SM.monster.afficher(null); return; }   // l'attaque vient de power.js

      chrono -= dt;
      if (etat === 'absent') {
        if (chrono <= 0) arriver(Math.random() < 0.5 ? 'gauche' : 'droite');
        return;
      }
      // À la porte : visible seulement si la lampe de ce côté est allumée et le rideau levé.
      var visible = s.lumieres[cote] && SM.doors.fermeture(cote) < 0.6;
      SM.monster.afficher(visible ? cote : null);
      if (visible && !vu) { vu = true; SM.audio.alerte(); }
      if (chrono <= 0) {
        if (SM.doors.bloque(cote)) { SM.audio.coup(); partir(); }
        else this.attaque('porte');
      }
    }
  };
})();
