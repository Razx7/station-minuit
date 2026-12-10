'use strict';
/* Le Pompiste : silhouette trop grande en uniforme de station, visage pâle sans traits.
   Maillage Blender (tools/blender/pompiste.py → src/modeles/pompiste.js) ; visible à la lampe. */
(function () {
  var A = SM.config.ai;
  var groupe = null, tete = null, matPeau = null, matYeux = null, t = 0, sursaut = false;

  SM.monster = {
    init: function () {
      if (!SM.scene.pret) return;
      var L = THREE.MeshLambertMaterial, M = SM.modeles.pompiste, mats = {
        tenue: new L({ color: 0x1e2a33 }), rouge: new L({ color: 0x6a1510 }), sombre: new L({ color: 0x0c0d0e }),
        peau: matPeau = new L({ color: 0xcfc6b2, emissive: 0x000000 }),
        yeux: matYeux = new THREE.MeshBasicMaterial({ color: 0x050505 })
      };
      var liste = M.materiaux.map(function (n) { return mats[n]; });
      groupe = new THREE.Group();
      groupe.add(new THREE.Mesh(SM.models.maillage(M.parties.corps), liste));   // modèle Blender
      tete = new THREE.Mesh(SM.models.maillage(M.parties.tete), liste);
      tete.position.fromArray(M.parties.tete.pivot);
      tete.rotation.z = 0.32;                                   // tête penchée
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
