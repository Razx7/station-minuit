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

    /** Bruit filtré bref (base des effets) ; renvoie le nœud de gain pour l'enchaîner. */
    bruit: function (t, duree, type, freq, q, volume, destination) {
      var c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.tampon || (this.tampon = bruitBlanc(c, 2));
      f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.setValueAtTime(volume, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      src.connect(f); f.connect(g); g.connect(destination || this.effets);
      src.start(t, Math.random()); src.stop(t + duree + 0.05);
      return g;
    },

    /** Notes métalliques inharmoniques qui s'éteignent (choc sur le rideau, fin de course). */
    metal: function (t, base, volume, duree) {
      var c = this.ctx;
      [1, 2.76, 5.4, 8.93].forEach(function (k, i) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.value = base * k;
        g.gain.setValueAtTime(volume / (i + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duree / (1 + i * 0.4));
        o.connect(g); g.connect(this.effets); o.start(t); o.stop(t + duree);
      }, this);
    },

    /** Rideau de fer qui roule : grincement cliquetant, puis choc en fin de course. */
    rideau: function (duree) {
      if (!this.ctx) return;
      var c = this.ctx, t = c.currentTime, g = this.bruit(t, duree, 'bandpass', 950, 3, A.rideau);
      var lfo = c.createOscillator(), prof = c.createGain();
      lfo.type = 'square'; lfo.frequency.value = 17; prof.gain.value = A.rideau * 0.6;
      lfo.connect(prof); prof.connect(g.gain); lfo.start(t); lfo.stop(t + duree);
      this.metal(t + duree, 95, A.rideau, 0.9);
    },

    /** Grésillement de la tablette (allumage, changement de caméra, parasites). */
    statique: function (duree) {
      if (!this.ctx) return;
      this.bruit(this.ctx.currentTime, duree, 'highpass', 2500, 0.7, A.statique);
    },

    /** Le Pompiste cogne contre un rideau fermé. */
    coup: function () {
      if (!this.ctx) return;
      var t = this.ctx.currentTime;
      for (var i = 0; i < 3; i++) {
        this.bruit(t + i * 0.32, 0.35, 'lowpass', 500, 1, A.coup);
        this.metal(t + i * 0.32, 70, A.coup * 0.5, 0.7);
      }
    },

    /** Pas lents qui approchent, du côté indiqué. */
    pas: function (cote) {
      if (!this.ctx) return;
      var c = this.ctx, t = c.currentTime, pan = c.createStereoPanner();
      pan.pan.value = cote === 'gauche' ? -0.8 : 0.8;   // gauche du joueur = haut-parleur gauche
      pan.connect(this.effets);
      for (var i = 0; i < 4; i++) this.bruit(t + i * 0.55, 0.12, 'lowpass', 350, 1, A.pas * (0.4 + i * 0.2), pan);
    },

    /** Alerte : accord strident la première fois qu'on voit le Pompiste. */
    alerte: function () {
      if (!this.ctx) return;
      var c = this.ctx, t = c.currentTime;
      [880, 932, 1245, 1319].forEach(function (f) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + 1.2);
        g.gain.setValueAtTime(A.alerte / 4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
        o.connect(g); g.connect(this.effets); o.start(t); o.stop(t + 1.3);
      }, this);
      this.bruit(t, 0.4, 'highpass', 3000, 1, A.alerte * 0.5);
    },

    /** Cri final de l'attaque. */
    cri: function () {
      if (!this.ctx) return;
      var c = this.ctx, t = c.currentTime;
      var g = this.bruit(t, 1.6, 'bandpass', 1200, 4, A.cri);
      [220, 233, 311, 466].forEach(function (f) {
        var o = c.createOscillator(), og = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.25);
        og.gain.setValueAtTime(A.cri / 5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        o.connect(og); og.connect(this.effets); o.start(t); o.stop(t + 1.6);
      }, this);
      return g;
    },

    /** Coupure de courant : moteur électrique qui s'effondre, bourdonnements coupés. */
    coupure: function () {
      if (!this.ctx) return;
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(25, t + 2);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(g); g.connect(this.effets); o.start(t); o.stop(t + 2.3);
      this.metal(t + 0.1, 60, 0.3, 1.5);
      this.coeurDans = 2.5;
    },

    update: function (dt) {
      // Le ronflement suit le tube qui grésille ; il se tait pendant la panne.
      if (this.gainGresillement) {
        this.gainGresillement.gain.value = SM.power.enPanne ? 0
          : SM.lights.tubeAllume ? A.gresillement : A.gresillement * 0.2;
      }
      // Panne : battements de cœur qui accélèrent à mesure que l'attaque approche.
      if (this.ctx && SM.power.enPanne && !SM.state.pause && !SM.state.attaque) {
        this.coeurDans -= dt;
        if (this.coeurDans <= 0) {
          var t = this.ctx.currentTime;
          this.bruit(t, 0.12, 'lowpass', 90, 1, A.coeur);
          this.bruit(t + 0.22, 0.12, 'lowpass', 80, 1, A.coeur * 0.7);
          this.coeurDans = Math.max(0.45, Math.min(1.3, SM.power.tensionRestante() / 10));
        }
      }
    }
  };
})();
