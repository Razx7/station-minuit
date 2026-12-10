'use strict';
/* Énergie : consommation (base + portes fermées + lumières + caméra), barres d'usage,
   panne à 0 % (noir, portes ouvertes, tension, puis attaque sauf si 6 h arrive). */
(function () {
  var E = SM.config.energie;
  var sauvegardes = [];   // [objet, propriété ou 'couleur', valeur d'origine] pour rétablir
  var tension = 0;

  function eteindreLumiere(l) { if (l) { sauvegardes.push([l, 'intensity', l.intensity]); l.intensity = 0; } }
  function eteindreMateriau(m) { if (m) { sauvegardes.push([m, 'couleur', m.color.getHex()]); m.color.setHex(0x040404); } }

  SM.power = {
    enPanne: false,

    init: function () {},

    /** Nombre d'éléments actifs, base comprise (pour les barres d'usage). */
    usage: function () {
      var s = SM.state, n = 1;
      ['gauche', 'droite'].forEach(function (c) { if (s.portes[c]) n++; if (s.lumieres[c]) n++; });
      if (s.cameraActive !== null) n++;
      return Math.min(n, E.barres);
    },

    /** Consommation actuelle en % par seconde. */
    conso: function () {
      var s = SM.state, k = E.conso, c = k.base;
      ['gauche', 'droite'].forEach(function (d) {
        if (s.portes[d]) c += k.porte;
        if (s.lumieres[d]) c += k.lumiere;
      });
      if (s.cameraActive !== null) c += k.camera;
      return c;
    },

    /** Coupure générale : tout s'éteint sauf le lampadaire (réseau public) et la veilleuse. */
    coupure: function () {
      if (this.enPanne) return;
      this.enPanne = true;
      SM.cameras.fermer();
      tension = E.panne.tensionMin + Math.random() * (E.panne.tensionMax - E.panne.tensionMin);
      var L = SM.lights.sources, M = SM.models.mat, I = SM.interior;
      [L.auvent, L.neon, L.lampe].forEach(eteindreLumiere);
      [M.tube, M.ecran, M.enseigne].forEach(eteindreMateriau);
      if (I.groupe) ['tube', 'frigo', 'afficheurCaisse', 'ecranSurveillance', 'lueurFrigo'].forEach(function (n) {
        eteindreMateriau(I.materiau(n));
      });
      SM.doors.ouvrirTout();
      SM.audio.coupure();
    },

    /** Rétablit l'éclairage (nouvelle nuit, retour au menu). */
    retablir: function () {
      while (sauvegardes.length) {
        var s = sauvegardes.pop();
        if (s[1] === 'couleur') s[0].color.setHex(s[2]); else s[0][s[1]] = s[2];
      }
      this.enPanne = false;
    },

    tensionRestante: function () { return this.enPanne ? tension : 0; },
    /** Pour les tests : abrège la tension de la panne. */
    abreger: function (n) { tension = Math.min(tension, n); },

    update: function (dt) {
      var s = SM.state;
      if (s.phase !== 'nuit' || s.pause || s.attaque) return;
      if (!this.enPanne) {
        s.energie = Math.max(0, s.energie - this.conso() * dt);
        if (s.energie <= 0) this.coupure();
        return;
      }
      tension -= dt;
      if (tension <= 0) SM.ai.attaque('panne');
    }
  };
})();
