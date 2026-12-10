'use strict';
/* Le Pompiste : silhouette trop grande en uniforme de station, visage pâle sans traits.
   Géométries partagées ; visible seulement à la lumière d'une lampe de porte. */
(function () {
  var A = SM.config.ai;
  var groupe = null, tete = null, matPeau = null, matYeux = null, t = 0, sursaut = false;

  function piece(m, l, h, p, x, y, z) {
    var b = new THREE.Mesh(SM.textures.cube, m);
    b.scale.set(l, h, p); b.position.set(x, y, z);
    groupe.add(b);
    return b;
  }

  SM.monster = {
    init: function () {
      if (!SM.scene.pret) return;
      var L = THREE.MeshLambertMaterial;
      var tenue = new L({ color: 0x1e2a33 }), sombre = new L({ color: 0x0c0d0e }), rouge = new L({ color: 0x6a1510 });
      matPeau = new L({ color: 0xcfc6b2, emissive: 0x000000 });
      matYeux = new THREE.MeshBasicMaterial({ color: 0x050505 });
      groupe = new THREE.Group();
      piece(tenue, 0.16, 1.05, 0.18, -0.13, 0.52, 0);          // jambes
      piece(tenue, 0.16, 1.05, 0.18, 0.13, 0.52, 0);
      piece(tenue, 0.5, 0.78, 0.26, 0, 1.42, 0);               // torse
      piece(rouge, 0.51, 0.08, 0.27, 0, 1.25, 0);              // bande de l'uniforme
      piece(tenue, 0.1, 0.95, 0.12, -0.33, 1.2, 0.04).rotation.z = 0.06;   // bras trop longs
      piece(tenue, 0.1, 0.95, 0.12, 0.33, 1.2, 0.04).rotation.z = -0.06;
      piece(matPeau, 0.09, 0.2, 0.09, -0.35, 0.62, 0.05);      // mains
      piece(matPeau, 0.09, 0.2, 0.09, 0.35, 0.62, 0.05);
      piece(matPeau, 0.08, 0.12, 0.08, 0, 1.86, 0);            // cou
      tete = new THREE.Group();
      tete.position.set(0, 2.0, 0); tete.rotation.z = 0.32;    // tête penchée
      var crane = new THREE.Mesh(SM.textures.cube, matPeau); crane.scale.set(0.24, 0.34, 0.26);
      var casquette = new THREE.Mesh(SM.textures.cube, rouge); casquette.scale.set(0.27, 0.07, 0.3); casquette.position.y = 0.19;
      var visiere = new THREE.Mesh(SM.textures.cube, sombre); visiere.scale.set(0.25, 0.02, 0.12); visiere.position.set(0, 0.16, 0.19);
      [-0.055, 0.055].forEach(function (x) {                   // orbites vides
        var o = new THREE.Mesh(SM.textures.cube, matYeux); o.scale.set(0.05, 0.035, 0.01); o.position.set(x, 0.03, 0.131);
        tete.add(o);
      });
      tete.add(crane, casquette, visiere);
      groupe.add(tete);
      groupe.visible = false;
      SM.scene.scene.add(groupe);
    },

    /** Place le Pompiste à une porte ('gauche', 'droite') ou dans une pièce ; null le cache. */
    afficher: function (lieu) {
      if (!groupe || sursaut) return;
      if (!lieu) { groupe.visible = false; return; }
      var p = A.positions[lieu] || A.salles[lieu];
      groupe.position.set(p[0], 0, p[1]);
      groupe.rotation.set(0, p[2], 0);
      groupe.visible = true;
    },

    estVisible: function () { return !!groupe && groupe.visible; },

    cacher: function () {
      if (!groupe) return;
      groupe.visible = false; sursaut = false;
      matPeau.emissive.setHex(0x000000); matYeux.color.setHex(0x050505);
    },

    /** Sursaut final : surgit face à la caméra, visage éclairé de lui-même (même dans le noir). */
    surgir: function () {
      if (!groupe) return;
      sursaut = true; t = 0;
      matPeau.emissive.setHex(0x3a3630); matYeux.color.setHex(0xffffff);
      groupe.visible = true;
    },

    update: function (dt) {
      if (!groupe || !sursaut) return;
      t += dt;
      var cam = SM.scene.camera, dir = new THREE.Vector3();
      cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
      var d = Math.max(0.45, 1.3 - t * 1.6);                   // fonce vers le joueur
      groupe.position.set(cam.position.x + dir.x * d, cam.position.y - 2.05, cam.position.z + dir.z * d);
      groupe.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
      tete.rotation.z = 0.32 + Math.sin(t * 40) * 0.05;
    }
  };
})();
