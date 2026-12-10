'use strict';
/* État courant de la partie (aucune logique de rendu ici). */
(function () {
  var C = SM.config;

  SM.state = {
    phase: 'titre',     // titre | nuit | victoire | defaite
    nuit: 1,
    temps: 0,           // secondes écoulées dans la nuit
    heure: C.nuit.heureDebut,
    energie: C.energie.depart,
    portes: { gauche: false, droite: false },     // true = rideau fermé (ou en train de descendre)
    lumieres: { gauche: false, droite: false },
    attaque: null,      // { t, cause } pendant le sursaut final
    cameraActive: null,
    pause: false,

    /** Remet l'état à zéro pour la nuit demandée. */
    nouvelleNuit: function (n) {
      this.phase = 'nuit';
      this.nuit = n;
      this.temps = 0;
      this.heure = C.nuit.heureDebut;
      this.energie = C.energie.depart;
      this.portes.gauche = false;
      this.portes.droite = false;
      this.lumieres.gauche = this.lumieres.droite = false;
      this.attaque = null;
      this.cameraActive = null;
      this.pause = false;
    }
  };
})();
