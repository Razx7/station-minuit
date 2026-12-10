'use strict';
/* Sons synthétisés en Web Audio (aucun fichier audio). Démarrés au premier geste du joueur. */
(function () {
  var A = SM.config.audio;

  function bruitBlanc(ctx, secondes) {
    var n = ctx.sampleRate * secondes, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  SM.audio = {
    ctx: null,
    maitre: null,
    musique: null,
    effets: null,
    reglages: { volume: 80, musique: 60, effets: 80 },

    init: function () {
      var self = this;
      // Les navigateurs exigent un geste du joueur avant tout son.
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
        window.addEventListener(ev, function () { self.activer(); }, { passive: true });
      });
    },

    activer: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try { this.ctx = new Ctx(); } catch (e) { return; }
      this.maitre = this.ctx.createGain();
      this.musique = this.ctx.createGain();
      this.effets = this.ctx.createGain();
      this.musique.connect(this.maitre);
      this.effets.connect(this.maitre);
      this.maitre.connect(this.ctx.destination);
      this.appliquerOptions(this.reglages);
      this.ambiance();
    },

    appliquerOptions: function (o) {
      this.reglages = o;
      if (!this.ctx) return;
      var t = this.ctx.currentTime;
      this.maitre.gain.setTargetAtTime(o.volume / 100, t, 0.05);
      this.musique.gain.setTargetAtTime(o.musique / 100, t, 0.05);
      this.effets.gain.setTargetAtTime(o.effets / 100, t, 0.05);
    },

    /** Ambiance du menu : pluie (effets), bourdon grave (musique), grésillement électrique (effets). */
    ambiance: function () {
      var c = this.ctx;
      var pluie = c.createBufferSource(), filtre = c.createBiquadFilter(), gp = c.createGain();
      pluie.buffer = bruitBlanc(c, 2);
      pluie.loop = true;
      filtre.type = 'lowpass'; filtre.frequency.value = 1400;
      gp.gain.value = A.pluie;
      pluie.connect(filtre); filtre.connect(gp); gp.connect(this.effets);
      pluie.start();

      var passe = c.createBiquadFilter(), gb = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      passe.type = 'lowpass'; passe.frequency.value = 260;
      gb.gain.value = A.bourdon;
      [55, 55.6, 82.4].forEach(function (f) {
        var o = c.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = f;
        o.connect(passe); o.start();
      });
      lfo.frequency.value = 0.07; lg.gain.value = 140;          // le filtre « respire » lentement
      lfo.connect(lg); lg.connect(passe.frequency); lfo.start();
      passe.connect(gb); gb.connect(this.musique);

      var bz = c.createOscillator(), gz = c.createGain();
      bz.type = 'square'; bz.frequency.value = 100;              // ronflement de néon (secteur 50 Hz)
      gz.gain.value = A.gresillement;
      bz.connect(gz); gz.connect(this.effets); bz.start();
      this.gainGresillement = gz;
    },

    /** Bip court : retour des menus. */
    bip: function (freq, duree) {
      if (!this.ctx) return;
      var t = this.ctx.currentTime, d = duree || 0.08, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq || 660;
      g.gain.setValueAtTime(A.clic, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(this.effets);
      o.start(t); o.stop(t + d);
    },

    update: function () {
      // Le ronflement suit le tube de l'auvent qui grésille.
      if (this.gainGresillement) {
        this.gainGresillement.gain.value = SM.lights.tubeAllume ? A.gresillement : A.gresillement * 0.2;
      }
    }
  };
})();
