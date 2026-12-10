'use strict';
/* Sons synthétisés en Web Audio (aucun fichier audio). Démarré au premier geste du joueur. */
(function () {
  SM.audio = {
    ctx: null,
    maitre: null,

    init: function () {},

    /** À appeler depuis un geste utilisateur (contrainte des navigateurs). */
    activer: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.maitre = this.ctx.createGain();
      this.maitre.gain.value = SM.config.audio.volume;
      this.maitre.connect(this.ctx.destination);
    },

    /** Bip court (test et retour d'action). */
    bip: function (freq, duree) {
      if (!this.ctx) return;
      var t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.value = freq || 440;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (duree || 0.12));
      o.connect(g); g.connect(this.maitre);
      o.start(t); o.stop(t + (duree || 0.12));
    },

    update: function (dt) {}
  };
})();
