'use strict';
/* Modèles 3D en géométries Three.js et textures dessinées sur canvas : la station vue de la route. */
(function () {
  var mat = {};

  /** Crée une texture à partir d'un dessin sur canvas. */
  function texture(l, h, dessin, repX, repY) {
    var c = document.createElement('canvas');
    c.width = l; c.height = h;
    dessin(c.getContext('2d'), l, h);
    var tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    if (repX) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repX, repY || repX); }
    return tx;
  }

  function bruit(g, l, h, n, couleurs) {
    for (var i = 0; i < n; i++) {
      g.fillStyle = couleurs[i % couleurs.length];
      g.fillRect(Math.random() * l, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
  }

  function boite(groupe, l, h, p, m, x, y, z) {
    var b = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m);
    b.position.set(x, y, z);
    groupe.add(b);
    return b;
  }

  function plan(groupe, l, p, m, x, y, z) {
    var s = new THREE.Mesh(new THREE.PlaneGeometry(l, p), m);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, y, z);
    groupe.add(s);
    return s;
  }

  function materiaux() {
    var L = THREE.MeshLambertMaterial, B = THREE.MeshBasicMaterial;
    mat.asphalte = new L({ map: texture(256, 256, function (g, l, h) {
      g.fillStyle = '#16181b'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 2200, ['#1f2226', '#0e1012', '#25292e']);
    }, 30, 3) });
    mat.beton = new L({ map: texture(256, 256, function (g, l, h) {
      g.fillStyle = '#2a2b2c'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 1500, ['#323335', '#222324']);
      g.strokeStyle = '#1b1c1d'; g.lineWidth = 2; g.strokeRect(0, 0, l, h);   // joints de dalles
      g.fillStyle = 'rgba(10,10,12,.5)';
      g.beginPath(); g.ellipse(160, 120, 60, 25, 0.3, 0, 7); g.fill();        // tache d'huile
    }, 6, 4) });
    mat.bardage = new L({ map: texture(256, 128, function (g, l, h) {
      g.fillStyle = '#5b5f5a'; g.fillRect(0, 0, l, h);
      for (var x = 0; x < l; x += 16) { g.fillStyle = '#4a4e4a'; g.fillRect(x, 0, 2, h); }
      var d = g.createLinearGradient(0, h * 0.5, 0, h);                       // salissures
      d.addColorStop(0, 'rgba(30,25,20,0)'); d.addColorStop(1, 'rgba(30,25,20,.7)');
      g.fillStyle = d; g.fillRect(0, 0, l, h);
    }, 4, 1) });
    mat.blanc = new L({ color: 0x8d8f8c });
    mat.rouge = new L({ color: 0x7a1712 });
    mat.sombre = new L({ color: 0x17191b });
    mat.foret = new L({ color: 0x07100c });
    mat.ligne = new B({ color: 0x6d6a5c, fog: true });
    mat.tube = new B({ color: 0xe8f0ff });
    mat.ecran = new B({ color: 0x3a8f6a });
    mat.vitrine = new B({ map: texture(256, 96, function (g, l, h) {
      g.fillStyle = '#9fb8c4'; g.fillRect(0, 0, l, h);                     // néons intérieurs froids
      for (var r = 0; r < 3; r++) {                                       // rayonnages
        g.fillStyle = '#4b5a60'; g.fillRect(10 + r * 85, 28, 70, 68);
        for (var i = 0; i < 18; i++) {
          g.fillStyle = ['#a33', '#cb5', '#38a', '#ddd'][i % 4];
          g.fillRect(14 + r * 85 + (i % 6) * 11, 34 + Math.floor(i / 6) * 20, 8, 12);
        }
      }
      g.fillStyle = 'rgba(0,0,0,.25)'; for (var x = 0; x < l; x += 64) g.fillRect(x, 0, 3, h); // montants
    }) });
    mat.enseigne = new B({ map: texture(256, 320, function (g, l, h) {
      g.fillStyle = '#120808'; g.fillRect(0, 0, l, h);
      g.strokeStyle = '#ff3b2f'; g.lineWidth = 6; g.strokeRect(10, 10, l - 20, 140);
      g.fillStyle = '#ff5a48'; g.textAlign = 'center';
      g.font = 'bold 44px sans-serif'; g.fillText('STATION', l / 2, 70);
      g.font = 'bold 54px sans-serif'; g.fillText('MINUIT', l / 2, 128);
      g.fillStyle = '#1b1b1b'; g.fillRect(10, 166, l - 20, 144);
      g.font = 'bold 26px monospace'; g.textAlign = 'left';
      [['GAZOLE', '1,97'], ['SP 95', '2,08'], ['SP 98', '2,15']].forEach(function (p, i) {
        g.fillStyle = '#d9d4c7'; g.fillText(p[0], 22, 205 + i * 42);
        g.fillStyle = '#f0a84a'; g.fillText(p[1], 160, 205 + i * 42);
      });
    }) });
  }

  function station(s) {
    // Route, bas-côté et ligne discontinue
    plan(s, 220, 9, mat.asphalte, 0, 0, 13);
    for (var x = -100; x < 100; x += 6) plan(s, 3, 0.15, mat.ligne, x, 0.01, 13);
    plan(s, 60, 26, mat.beton, 0, 0.005, -4);
    plan(s, 220, 80, mat.foret, 0, -0.01, -45);
    plan(s, 220, 40, mat.foret, 0, -0.01, 37);

    // Auvent : toit, bandeau rouge, tubes fluorescents, piliers
    boite(s, 13, 0.5, 8, mat.blanc, 0, 4.6, 2);
    boite(s, 13.1, 0.35, 8.1, mat.rouge, 0, 4.25, 2);
    [-3, 3].forEach(function (x) { boite(s, 3.2, 0.06, 0.18, mat.tube, x, 4.05, 2); });
    [[-5.5, -0.8], [5.5, -0.8], [-5.5, 4.8], [5.5, 4.8]].forEach(function (p) {
      boite(s, 0.35, 4.1, 0.35, mat.blanc, p[0], 2.05, p[1]);
    });

    // Îlots et pompes
    [-2.6, 2.6].forEach(function (x) {
      boite(s, 1.4, 0.2, 4, mat.beton, x, 0.1, 2);
      [0.9, 3.1].forEach(function (z) {
        boite(s, 0.8, 1.7, 0.5, mat.blanc, x, 1.05, z);
        boite(s, 0.82, 0.25, 0.52, mat.rouge, x, 1.75, z);
        boite(s, 0.4, 0.22, 0.02, mat.ecran, x, 1.4, z + 0.26);
        boite(s, 0.08, 0.5, 0.12, mat.sombre, x + 0.45, 0.9, z);           // pistolet
      });
    });

    // Boutique : murs, vitrine éclairée, porte, toit
    boite(s, 15, 4, 6, mat.bardage, 0, 2, -8);
    boite(s, 15.4, 0.4, 6.4, mat.sombre, 0, 4.2, -8);
    var v = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.2), mat.vitrine);
    v.position.set(-2, 1.6, -4.99); s.add(v);
    boite(s, 1.4, 2.4, 0.05, mat.sombre, 4, 1.2, -4.98);
    boite(s, 1.2, 0.3, 0.05, mat.tube, 4, 2.65, -4.97);                       // lumière au-dessus de la porte

    // Enseigne sur mât, face à la route
    boite(s, 0.3, 7, 0.3, mat.sombre, 9, 3.5, 8.5);
    var e = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), mat.enseigne);
    e.position.set(9, 7.2, 8.7); s.add(e);
    boite(s, 2.5, 3.1, 0.25, mat.sombre, 9, 7.2, 8.55);

    // Lampadaire au loin et lisière de forêt
    boite(s, 0.15, 6.5, 0.15, mat.sombre, -18, 3.25, 9);
    boite(s, 1.6, 0.1, 0.15, mat.sombre, -17.3, 6.45, 9);
    var cone = new THREE.ConeGeometry(1.6, 7, 6);
    for (var i = 0; i < 46; i++) {
      var a = new THREE.Mesh(cone, mat.foret), cote = i % 2 ? 1 : -1;
      var fond = i < 26;
      a.position.set(fond ? -36 + i * 2.9 + Math.random() : cote * (14 + Math.random() * 14),
        3.2, fond ? -16 - Math.random() * 10 : -12 + Math.random() * 18);
      a.scale.setScalar(0.8 + Math.random() * 0.9);
      s.add(a);
    }
  }

  SM.models = {
    mat: mat,
    groupe: null,

    init: function () {
      if (!SM.scene.pret) return;
      materiaux();
      this.groupe = new THREE.Group();
      station(this.groupe);
      SM.scene.scene.add(this.groupe);
    },

    update: function (dt) {}
  };
})();
