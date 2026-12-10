'use strict';
/* Extérieur de la station en géométries Three.js : route, auvent, pompes, enseigne, forêt. */
(function () {
  var mat = {};

  /** Boîte à partir du cube unité partagé (une seule géométrie pour tout le décor). */
  function boite(groupe, l, h, p, m, x, y, z) {
    var b = new THREE.Mesh(SM.textures.cube, m);
    b.scale.set(l, h, p);
    b.position.set(x, y, z);
    b.matrixAutoUpdate = false;
    b.updateMatrix();
    groupe.add(b);
    return b;
  }

  function plan(groupe, l, p, m, x, y, z) {
    var s = new THREE.Mesh(new THREE.PlaneGeometry(l, p), m);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, y, z);
    s.receiveShadow = true;
    groupe.add(s);
    return s;
  }

  function materiaux() {
    var L = THREE.MeshLambertMaterial, B = THREE.MeshBasicMaterial, T = SM.textures;
    mat.asphalte = new L({ map: T.get('asphalte', null, 30, 3) });
    mat.beton = new L({ map: T.get('beton', null, 6, 4) });
    mat.bardage = new L({ map: T.get('bardage', [256, 128]) });
    mat.blanc = new L({ color: 0x8d8f8c });
    mat.rouge = new L({ color: 0x7a1712 });
    mat.sombre = new L({ color: 0x17191b });
    mat.foret = new L({ color: 0x07100c });
    mat.ligne = new B({ color: 0x6d6a5c });
    mat.tube = new B({ color: 0xe8f0ff });
    mat.ecran = new B({ color: 0x3a8f6a });
    mat.enseigne = new B({ map: T.texture(256, 320, function (g, l, h) {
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
        boite(s, 0.4, 0.22, 0.02, mat.ecran, x, 1.4, z - 0.26);            // écran côté boutique
        boite(s, 0.4, 0.22, 0.02, mat.ecran, x, 1.4, z + 0.26);
        boite(s, 0.08, 0.5, 0.12, mat.sombre, x + 0.45, 0.9, z);           // pistolet
      });
    });

    // Enseigne sur mât, face à la route, assez basse pour être vue depuis la caisse
    boite(s, 0.3, 5.2, 0.3, mat.sombre, 9, 2.6, 8.5);
    var e = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), mat.enseigne);
    e.position.set(9, 6.4, 8.7); s.add(e);
    var dos = e.clone(); dos.rotation.y = Math.PI; dos.position.z = 8.4; s.add(dos);
    boite(s, 2.5, 3.1, 0.25, mat.sombre, 9, 6.4, 8.55);

    // Parking à droite de la boutique : lampadaire sodium et une voiture garée (à qui ?)
    boite(s, 0.15, 6.5, 0.15, mat.sombre, -15, 3.25, -7.5);
    boite(s, 0.15, 0.1, 1.6, mat.sombre, -15, 6.45, -6.8);
    boite(s, 1.8, 0.7, 4.2, mat.rouge, -12.5, 0.55, -6.5);
    boite(s, 1.6, 0.6, 2.2, mat.sombre, -12.5, 1.2, -6.8);
    [[-11.6, -5.2], [-13.4, -5.2], [-11.6, -7.8], [-13.4, -7.8]].forEach(function (r) {
      boite(s, 0.25, 0.6, 0.6, mat.sombre, r[0], 0.3, r[1]);
    });
    // Forêt : un seul InstancedMesh, sapins qui ondulent au vent (pivot au pied, voir update).
    var cone = new THREE.ConeGeometry(1.6, 7, 6);
    cone.translate(0, 3.5, 0);
    foret = new THREE.InstancedMesh(cone, mat.foret, 46);
    for (var i = 0; i < 46; i++) {
      var cote = i % 2 ? 1 : -1, fond = i < 26;
      sapins.push([fond ? -36 + i * 2.9 + Math.random() : cote * (14 + Math.random() * 14),
        fond ? -16 - Math.random() * 10 : -12 + Math.random() * 18, 0.8 + Math.random() * 0.9, Math.random() * 6]);
    }
    onduler(0);
    s.add(foret);
  }

  /** Toilettes : petite annexe accolée au mur droit de la boutique, porte côté parking. */
  function toilettes(s) {
    var L = THREE.MeshLambertMaterial;
    var carrelage = new L({ map: SM.textures.get('carrelage', [128, 128], 3, 3) });
    var faience = new L({ color: 0xc9c7bb }), porcelaine = new L({ color: 0xd8d6cc });
    function mur(l, h, p, x, y, z, ext) {
      var m = [faience, faience, mat.sombre, mat.sombre, faience, faience];
      m[ext] = mat.bardage;
      return boite(s, l, h, p, m, x, y, z);
    }
    mur(3.1, 2.8, 0.15, -9.15, 1.4, -11, 5);                 // fond
    mur(0.15, 2.8, 2.8, -10.7, 1.4, -9.6, 1);                // côté parking
    mur(1.1, 2.8, 0.15, -10.15, 1.4, -8.2, 4);               // façade, avec porte
    mur(1.2, 2.8, 0.15, -8.2, 1.4, -8.2, 4);
    mur(0.8, 0.6, 0.15, -9.2, 2.5, -8.2, 4);
    boite(s, 3.3, 0.15, 3.0, mat.sombre, -9.15, 2.85, -9.6);   // toit
    var porte = boite(s, 0.05, 2.1, 0.78, mat.rouge, -9.6, 1.05, -8.0);
    porte.rotation.y = 0.9; porte.updateMatrix();             // porte battante entrouverte
    plan(s, 3, 2.7, carrelage, -9.15, 0.013, -9.6);
    boite(s, 0.42, 0.42, 0.55, porcelaine, -9.9, 0.21, -10.55);   // cuvette
    boite(s, 0.46, 0.5, 0.18, porcelaine, -9.9, 0.62, -10.84);    // réservoir
    boite(s, 0.5, 0.12, 0.38, porcelaine, -8.4, 0.85, -10.75);    // lavabo
    boite(s, 0.5, 0.65, 0.02, mat.sombre, -8.4, 1.55, -10.91);    // miroir sans reflet
    boite(s, 0.3, 0.05, 0.1, mat.tube, -9.15, 2.75, -9.6);        // ampoule (sans lumière dynamique)
    var e = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({
      map: SM.textures.etiquette('WC', '#1d2b3a', '#c9d6e3') }));
    e.position.set(-8.2, 2.35, -8.12); s.add(e);
  }

  /** base64 → tableau typé (données exportées de Blender par tools/blender/export_sm.py). */
  function binaire(b64, Type) {
    var c = atob(b64), u = new Uint8Array(c.length);
    for (var i = 0; i < c.length; i++) u[i] = c.charCodeAt(i);
    return new Type(u.buffer);
  }

  /** Partie de modèle Blender → BufferGeometry (groupes = index des matériaux). */
  var lineaire = null;     // table sRGB → linéaire des couleurs par sommet

  function maillage(d) {
    var g = new THREE.BufferGeometry();
    function positions(b64) {
      var q = binaire(b64, Int16Array), p = new Float32Array(q.length);
      for (var i = 0; i < q.length; i++) p[i] = q[i] * d.s;
      return new THREE.BufferAttribute(p, 3);
    }
    g.setAttribute('position', positions(d.p));
    if (d.f) g.morphAttributes.position = d.f.map(positions);   // formes Blender (shape keys)
    g.setAttribute('normal', new THREE.BufferAttribute(binaire(d.n, Int8Array), 3, true));
    g.setIndex(new THREE.BufferAttribute(binaire(d.i, Uint16Array), 1));
    if (d.c) {                                                  // couleurs par sommet : octets sRGB → linéaire
      if (!lineaire) {
        lineaire = new Float32Array(256);
        for (var k = 0; k < 256; k++) { var x = k / 255; lineaire[k] = x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
      }
      var o = binaire(d.c, Uint8Array), c = new Float32Array(o.length);
      for (var m = 0; m < o.length; m++) c[m] = lineaire[o[m]];
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    if (d.si) {                                                 // squelette : 4 os et 4 poids par sommet
      var w = binaire(d.sw, Uint8Array), f = new Float32Array(w.length);
      for (var j = 0; j < w.length; j++) f[j] = w[j] / 255;
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(binaire(d.si, Uint8Array)), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(f, 4));
    }
    d.groupes.forEach(function (x) { g.addGroup(x[0], x[1], x[2]); });
    g.computeBoundingSphere();
    return g;
  }

  var foret = null, sapins = [], tempsVent = 0, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  var eul = new THREE.Euler(), pos = new THREE.Vector3(), ech = new THREE.Vector3();

  /** Balancement des sapins : rafales lentes, chaque arbre décalé. */
  function onduler(t) {
    for (var i = 0; i < sapins.length; i++) {
      var a = sapins[i], v = Math.sin(t * 0.55 + a[3]) * 0.025 + Math.sin(t * 1.7 + a[3] * 2) * 0.008;
      eul.set(v * 0.4, 0, v);
      m4.compose(pos.set(a[0], -0.3, a[1]), q.setFromEuler(eul), ech.setScalar(a[2]));
      foret.setMatrixAt(i, m4);
    }
    foret.instanceMatrix.needsUpdate = true;
  }

  SM.models = {
    mat: mat,
    maillage: maillage,
    groupe: null,
    boite: boite,
    plan: plan,

    init: function () {
      if (!SM.scene.pret) return;
      materiaux();
      this.groupe = new THREE.Group();
      station(this.groupe);
      toilettes(this.groupe);
      SM.scene.scene.add(this.groupe);
    },

    update: function (dt) {
      if (!foret) return;
      tempsVent += dt;
      onduler(tempsVent);
    }
  };
})();
