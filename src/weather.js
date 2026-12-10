'use strict';
/* Météo : pluie légère en segments de lignes autour de la caméra. */
(function () {
  var P = SM.config.pluie;
  var max = Math.max(P.gouttes.basse, P.gouttes.haute);
  var lignes = null, positions = null, vitesses = null, actives = max;

  function placer(i, hautAleatoire) {
    var k = i * 6;
    // Zone fixe autour de la station, jamais à l'intérieur de la boutique ni du couloir.
    var x = (Math.random() - 0.5) * P.zone;
    var z = -13 + Math.random() * P.zone;
    if (x > -7.8 && x < 12.3 && z > -11.3 && z < -4.7) z = -4.5 + Math.random() * (P.zone - 9);
    var y = hautAleatoire ? Math.random() * P.hauteur : P.hauteur + Math.random() * 2;
    var longueur = 0.35 + Math.random() * 0.3;
    positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
    positions[k + 3] = x + P.vent * longueur; positions[k + 4] = y - longueur; positions[k + 5] = z;
  }

  SM.weather = {
    init: function () {
      if (!SM.scene.pret) return;
      positions = new Float32Array(max * 6);
      vitesses = new Float32Array(max);
      for (var i = 0; i < max; i++) { placer(i, true); vitesses[i] = P.vitesse * (0.8 + Math.random() * 0.4); }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      lignes = new THREE.LineSegments(g, new THREE.LineBasicMaterial({
        color: 0x8fa3b5, transparent: true, opacity: 0.35, depthWrite: false
      }));
      lignes.frustumCulled = false;
      SM.scene.scene.add(lignes);
    },

    appliquerOptions: function (o) {
      actives = P.gouttes[o.qualite] || P.gouttes.basse;
      if (lignes) lignes.geometry.setDrawRange(0, actives * 2);
    },

    update: function (dt) {
      if (!lignes) return;
      for (var i = 0; i < actives; i++) {
        var k = i * 6, d = vitesses[i] * dt;
        positions[k + 1] -= d; positions[k + 4] -= d;
        positions[k] += d * P.vent; positions[k + 3] += d * P.vent;
        if (positions[k + 4] < 0) placer(i, false);
      }
      lignes.geometry.attributes.position.needsUpdate = true;
    }
  };
})();
