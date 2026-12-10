'use strict';
/* Le Pompiste : erre de pièce en pièce (pompes, parking, toilettes, réserve), visible aux
   caméras ; chaque déplacement brouille la tablette. Depuis une pièce voisine, il vient se
   poster à une porte : il attaque si le rideau est levé à la fin du délai, sinon il cogne et
   repart. À la porte, il n'est visible que lampe allumée (alerte la 1re fois) ou aux caméras.
   Gère aussi le sursaut final. */
(function () {
  var A = SM.config.ai;
  var etat = 'absent', lieu = null, chrono = 0, vu = false;

  function hasard(p) { return p[0] + Math.random() * (p[1] - p[0]); }
  function facteur() { return Math.pow(A.facteurNuit, SM.state.nuit - 1); }
  function choix(liste) { return liste[Math.floor(Math.random() * liste.length)]; }

  /** Entre dans une pièce (visible aux caméras) : parasite sur la tablette. */
  function entrer(salle) {
    etat = 'salle'; lieu = salle;
    chrono = Math.max(A.sejourMin, hasard(A.sejour) * facteur());
    SM.monster.afficher(salle);
    SM.cameras.parasite(SM.config.cameras.parasite.monstre);
  }

  function arriver(cote) {
    etat = 'porte'; lieu = cote; vu = false;
    chrono = Math.max(A.presenceMin, hasard(A.presence) * facteur());
    SM.monster.afficher(null);
    SM.cameras.parasite(SM.config.cameras.parasite.monstre);
    SM.audio.pas(cote);
  }

  /** Pièce suivante : vers la porte avec la probabilité versPorte quand elle est voisine. */
  function avancer() {
    var voisins = A.graphe[lieu], portes = voisins.filter(function (v) { return v.indexOf('porte') === 0; });
    var suite = portes.length && Math.random() < A.versPorte ? portes[0]
      : choix(voisins.filter(function (v) { return v.indexOf('porte') !== 0; }));
    if (suite.indexOf('porte') === 0) arriver(suite.slice(6)); else entrer(suite);
  }

  SM.ai = {
    init: function () {},

    /** Début de nuit : il n'est pas encore là. */
    reinitialiser: function () {
      etat = 'absent'; lieu = null;
      chrono = hasard(A.premiereVisite) * facteur();
      SM.monster.cacher();
    },

    /** Côté de porte où il se tient (null sinon). */
    position: function () { return etat === 'porte' ? lieu : null; },
    /** Pièce où il se trouve (null s'il est absent ou à une porte). */
    salle: function () { return etat === 'salle' ? lieu : null; },
    alerteJouee: function () { return vu; },

    /** Pour les tests : éloigne le Pompiste pendant n secondes. */
    suspendre: function (n) { etat = 'absent'; lieu = null; chrono = n; SM.monster.afficher(null); },
    /** Pour les tests : le fait venir tout de suite à une porte, pour une durée donnée. */
    forcer: function (c, duree) { arriver(c); if (duree) chrono = duree; },
    /** Pour les tests : l'envoie dans une pièce, pour une durée donnée. */
    deplacer: function (salle, duree) { entrer(salle); if (duree) chrono = duree; },

    /** Sursaut final, puis écran de fin (cause : 'porte' ou 'panne'). */
    attaque: function (cause) {
      var s = SM.state;
      if (s.attaque) return;
      s.attaque = { t: 0, cause: cause };
      etat = 'absent';
      SM.cameras.fermer();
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
      if (etat === 'absent') { if (chrono <= 0) entrer(choix(A.depart)); return; }
      if (etat === 'salle') { if (chrono <= 0) avancer(); return; }

      // À la porte : visible à la lampe de ce côté (rideau levé), ou par les caméras.
      var eclaire = s.lumieres[lieu] && SM.doors.fermeture(lieu) < 0.6;
      SM.monster.afficher(eclaire || SM.cameras.ouverte ? lieu : null);
      if (eclaire && !vu) { vu = true; SM.audio.alerte(); }
      if (chrono <= 0) {
        if (SM.doors.bloque(lieu)) { SM.audio.coup(); entrer(choix(A.depart)); }
        else this.attaque('porte');
      }
    }
  };
})();
