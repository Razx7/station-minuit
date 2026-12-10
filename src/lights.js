'use strict';
/* Éclairage : lune froide, tubes de l'auvent (dont un qui grésille), vitrine, enseigne, lampadaire. */
(function () {
  var N = SM.config.neon;
  var tubeFaible = null, materiauTube = null;
  var chrono = 0, prochain = 2, sequence = [], calme = false;

  function point(couleur, intensite, distance, x, y, z) {
    var l = new THREE.PointLight(couleur, intensite, distance, 2);
    l.position.set(x, y, z);
    SM.scene.scene.add(l);
    return l;
  }

  /** Prépare un grésillement : alternance d'états allumé/éteint de durées aléatoires. */
  function nouveauGresillement() {
    sequence = [];
    var n = 2 + Math.floor(Math.random() * 5);
    for (var i = 0; i < n; i++) sequence.push(0.03 + Math.random() * 0.12);
    if (Math.random() < 0.3) sequence.push(N.extinctionLongue + Math.random() * 0.8);
  }

  SM.lights = {
    tubeAllume: true,

    init: function () {
      if (!SM.scene.pret) return;
      var sc = SM.scene.scene;
      sc.add(new THREE.HemisphereLight(0x2a3a55, 0x050506, 0.55));
      var lune = new THREE.DirectionalLight(0x6f85a8, 0.35);
      lune.position.set(-20, 30, 10);
      sc.add(lune);
      point(0xe8f0ff, 30, 16, -3, 3.8, 2);
      tubeFaible = point(0xe8f0ff, 30, 16, 3, 3.8, 2);
      point(0x9fc4dc, 14, 12, -2, 2.2, -3.2);       // vitrine
      point(0xff3b2f, 10, 9, 9, 7, 10);             // enseigne
      point(0xffa53d, 40, 18, -17, 6, 10);          // lampadaire sodium
      materiauTube = SM.models.mat.tube;
    },

    appliquerOptions: function (o) {
      calme = !!o.reduireFlashs;
      if (calme) this.allumer(true);
    },

    allumer: function (oui) {
      this.tubeAllume = oui;
      if (tubeFaible) tubeFaible.intensity = oui ? 30 : 2;
    },

    update: function (dt) {
      if (!tubeFaible || calme) return;
      chrono += dt;
      if (sequence.length) {
        if (chrono >= sequence[0]) { chrono = 0; sequence.shift(); this.allumer(!this.tubeAllume); }
        if (!sequence.length) { this.allumer(true); prochain = N.pauseMin + Math.random() * (N.pauseMax - N.pauseMin); }
      } else if (chrono >= prochain) {
        chrono = 0;
        nouveauGresillement();
      }
      if (materiauTube) materiauTube.color.setHex(this.tubeAllume ? 0xe8f0ff : 0x9aa4b0);
    }
  };
})();
