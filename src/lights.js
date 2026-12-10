'use strict';
/* Éclairage — 4 lumières dynamiques au plus (téléphones) :
   auvent, néon verdâtre de la boutique (seul à projeter des ombres, en qualité haute),
   lueur rouge de l'enseigne, lampadaire sodium du parking. + une lumière d'ambiance. */
(function () {
  var N = SM.config.neon, I = SM.config.interieur, LP = SM.config.defense.lampe;
  var sources = {}, gres = null, chrono = 0, prochain = 2, sequence = [], calme = false, ombre = false;
  var nuit = false, enseigne = null;   // réglages de l'enseigne, restaurés au menu

  function point(couleur, intensite, distance, x, y, z) {
    var l = new THREE.PointLight(couleur, intensite, distance, 2);
    l.position.set(x, y, z);
    SM.scene.scene.add(l);
    return l;
  }

  function nouveauGresillement() {
    sequence = [];
    var n = 2 + Math.floor(Math.random() * 5);
    for (var i = 0; i < n; i++) sequence.push(0.03 + Math.random() * 0.12);
    if (Math.random() < 0.3) sequence.push(N.extinctionLongue + Math.random() * 0.8);
  }

  /** Ce qui grésille : le tube de l'auvent au menu, le néon de la boutique pendant la nuit. */
  function cible() {
    return SM.state.phase === 'nuit'
      ? { lumiere: sources.neon, base: 22, mat: SM.interior && SM.interior.groupe ? mat('tube') : null, on: 0xb8ffd2, off: 0x2c3a32 }
      : { lumiere: sources.auvent, base: 45, mat: SM.models.mat.tube, on: 0xe8f0ff, off: 0x9aa4b0 };
  }

  function mat(nom) { return SM.interior.materiau ? SM.interior.materiau(nom) : null; }

  SM.lights = {
    tubeAllume: true,
    sources: sources,

    init: function () {
      if (!SM.scene.pret) return;
      var sc = SM.scene.scene;
      sc.add(new THREE.HemisphereLight(0x22324a, 0x040404, 0.32));
      sources.auvent = point(0xe8f0ff, 45, 18, 0, 3.8, 2);
      sources.enseigne = point(0xff3b2f, 22, 13, 8.2, 5.2, 6.8);   // reste dehors : n'éclaire pas la boutique
      // La nuit, la même lumière sert de lampe de porte (on reste à 4 lumières dynamiques).
      sources.lampe = sources.enseigne;
      enseigne = { couleur: 0xff3b2f, intensite: 22, distance: 13, position: sources.enseigne.position.clone() };
      sources.lampadaire = point(0xffa53d, 38, 15, -15, 6.2, -6.6);
      var s = new THREE.SpotLight(0xa8ffcf, 22, 14, 1.2, 0.7, 2);
      s.position.set(0.6, 3.05, -7.6);
      s.target.position.set(0.8, 0, -7.4);
      s.shadow.mapSize.set(I.ombre, I.ombre);
      s.shadow.bias = -0.0006;
      s.shadow.camera.near = 0.3;
      s.shadow.camera.far = 8;
      sc.add(s); sc.add(s.target);
      sources.neon = s;
    },

    appliquerOptions: function (o) {
      calme = !!o.reduireFlashs;
      if (calme) this.allumer(true);
      var haute = o.qualite === 'haute';
      if (!SM.scene.pret || haute === ombre) return;
      ombre = haute;
      SM.scene.renderer.shadowMap.enabled = haute;
      SM.scene.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sources.neon.castShadow = haute;
      // Les matériaux doivent être recompilés quand les ombres changent.
      SM.scene.scene.traverse(function (m) {
        if (!m.material) return;
        (Array.isArray(m.material) ? m.material : [m.material]).forEach(function (x) { x.needsUpdate = true; });
      });
    },

    /** Lampe de porte : allume le côté demandé (null : éteinte). Un seul côté à la fois. */
    lampe: function (cote) {
      var l = sources.lampe;
      if (!l || !nuit || SM.power.enPanne) return;
      if (!cote) { l.intensity = 0; return; }
      l.position.fromArray(LP[cote]);
      l.intensity = LP.intensite;
    },

    /** Bascule entre l'enseigne (menu) et la lampe de porte (nuit). */
    modeNuit: function (oui) {
      var l = sources.lampe;
      nuit = oui;
      if (!l) return;
      if (oui) { l.color.setHex(LP.couleur); l.distance = LP.distance; l.intensity = 0; }
      else { l.color.setHex(enseigne.couleur); l.distance = enseigne.distance; l.intensity = enseigne.intensite; l.position.copy(enseigne.position); }
    },

    allumer: function (oui) {
      if (SM.power.enPanne) return;
      this.tubeAllume = oui;
      gres = gres || cible();
      if (gres.lumiere) gres.lumiere.intensity = oui ? gres.base : gres.base * 0.08;
      if (gres.mat) gres.mat.color.setHex(oui ? gres.on : gres.off);
    },

    update: function (dt) {
      var enNuit = SM.state.phase !== 'titre';
      if (enNuit !== nuit) this.modeNuit(enNuit);
      if (!sources.neon || calme || SM.power.enPanne) return;
      chrono += dt;
      if (sequence.length) {
        if (chrono >= sequence[0]) { chrono = 0; sequence.shift(); this.allumer(!this.tubeAllume); }
        if (!sequence.length) { this.allumer(true); gres = null; prochain = N.pauseMin + Math.random() * (N.pauseMax - N.pauseMin); }
      } else if (chrono >= prochain) {
        chrono = 0;
        gres = cible();
        nouveauGresillement();
      }
    }
  };
})();
