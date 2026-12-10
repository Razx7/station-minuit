'use strict';
/* Le Pompiste : silhouette trop grande en uniforme de station, masque pâle, sourire à dents
   en aiguille. Maillage et squelette Blender (tools/blender/pompiste.py → src/modeles/).
   Animation procédurale des os : respiration, balancement, tête qui se tourne vers celui qui
   le regarde, tics, doigts qui pianotent, bras tendu qui fait signe à la porte, mâchoire qui
   claque, ruée du sursaut. N'est animé que s'il est visible. */
(function () {
  var A = SM.config.ai;
  var groupe = null, tete = null, bouche = null, os = {}, matPeau = null, matYeux = null, matDents = null;
  var t = 0, ta = 0, sursaut = false, aLaPorte = false, sourire = 0, calme = false;
  var lacet = 0, tension = 0, tic = 3, secousse = 0, signeTic = 1, clac = 0, salve = 5;
  var regard = new THREE.Vector3();

  /** Maillage à squelette : os Blender recréés en THREE.Bone (sans rotation au repos). */
  function corpsAnime(d, liste) {
    var m = new THREE.SkinnedMesh(SM.models.maillage(d), liste), bones = [];
    d.os.forEach(function (o) {
      var b = new THREE.Bone(), p = o[1] >= 0 ? d.os[o[1]] : [0, 0, 0, 0, 0];
      b.name = o[0];
      b.position.set(o[2] - p[2], o[3] - p[3], o[4] - p[4]);
      if (o[1] >= 0) bones[o[1]].add(b);
      bones.push(b); os[o[0]] = b;
    });
    m.add(bones[0]);
    m.updateMatrixWorld(true);
    m.bind(new THREE.Skeleton(bones));
    m.frustumCulled = false;
    return m;
  }

  function rot(nom, x, y, z) { var b = os[nom]; if (b) b.rotation.set(x, y || 0, z || 0); }

  /** Pose du squelette à l'instant ta. */
  function poser(dt) {
    var M = SM.config.monstre, souffle = Math.sin(ta * Math.PI * 2 / M.respiration);
    var amp = calme ? 0.3 : 1, k = tension;
    rot('racine', 0, 0, Math.sin(ta * 0.7) * 0.025);
    rot('reins', 0.03, 0, Math.sin(ta * 0.5) * 0.02);
    rot('torse', 0.08 + souffle * 0.035, 0, 0);                    // dos voûté qui respire
    rot('cou', 0.05 - souffle * 0.02, 0, 0);
    // Tête : se tourne lentement vers la caméra qui le regarde (joueur ou surveillance).
    (SM.cameras.ouverte ? SM.cameras.camera : SM.scene.camera).getWorldPosition(regard);
    groupe.worldToLocal(regard);
    var cible = Math.max(-1.1, Math.min(1.1, Math.atan2(regard.x, regard.z)));
    lacet += (cible - lacet) * Math.min(1, dt * M.tourneTete);
    tic -= dt;
    if (tic < 0) { tic = 1.5 + Math.random() * M.tic; secousse = 1; signeTic = Math.random() < 0.5 ? -1 : 1; }
    secousse *= Math.exp(-dt * 9);
    rot('nuque', 0.1 + secousse * 0.25 * amp, lacet, secousse * 0.5 * signeTic * amp);
    // Bras : ballants ; le droit se tend vers le joueur et fait signe d'approcher.
    ['d', 'g'].forEach(function (c, n) {
      var s = n ? 1 : -1, tendu = c === 'd' ? k : k * 0.25;
      rot('clavicule_' + c, 0, 0, s * souffle * 0.03);
      rot('bras_' + c, Math.sin(ta * 0.8 + n) * 0.05 - tendu * 1.3, 0, s * 0.05 * tendu);
      rot('avantbras_' + c, -tendu * 0.35, 0, 0);
      rot('main_' + c, -tendu * 0.25 + Math.sin(ta * 1.3 + n) * 0.08, 0, 0);
      for (var i = 0; i < 4; i++) {                                 // 4 doigts osseux
        var pianote = Math.sin(ta * (5 + i) + i * 1.9 + n * 3) * 0.18 * amp;
        var signe = c === 'd' ? Math.max(0, Math.sin(ta * 3.2 - i * 0.6)) * k * 0.9 : 0;   // « viens… »
        rot('doigt' + i + '1_' + c, -0.1 + pianote - signe, 0, s * (i - 1.5) * (0.07 + tendu * 0.1));
        rot('doigt' + i + '2_' + c, -0.15 + pianote * 0.7 - signe, 0, 0);
        rot('doigt' + i + '3_' + c, -0.2 - signe * 0.8, 0, 0);
      }
    });
    ['d', 'g'].forEach(function (c) {                              // genoux qui ploient au souffle
      rot('cuisse_' + c, -0.04 - souffle * 0.015, 0, 0);
      rot('tibia_' + c, 0.07 + souffle * 0.03, 0, 0);
    });
  }

  SM.monster = {
    init: function () {
      if (!SM.scene.pret) return;
      // Teintes, saleté et sang séché : couleurs par sommet peintes dans Blender (matériaux blancs).
      var M = SM.modeles.pompiste, D = THREE.DoubleSide;
      function L(o) { o = o || {}; o.color = 0xffffff; o.vertexColors = true; return new THREE.MeshLambertMaterial(o); }
      function P(o, brillance) {                                   // masque, chair, dents : reflet humide
        o.color = 0xffffff; o.vertexColors = true; o.specular = 0x2a2622; o.shininess = brillance;
        return new THREE.MeshPhongMaterial(o);
      }
      var mats = {
        tenue: L({ side: D }), rouge: L({ side: D }), sombre: L({ side: D }),
        chair: P({}, 18), gencive: P({ side: D }, 40),
        peau: matPeau = P({ emissive: 0x000000 }, 14),
        yeux: matYeux = new THREE.MeshBasicMaterial({ color: 0x050505 }),
        dents: matDents = P({ emissive: 0x000000, side: D }, 50)
      };
      var liste = M.materiaux.map(function (n) { return mats[n]; }), d = M.parties;
      groupe = new THREE.Group();
      groupe.add(corpsAnime(d.corps, liste));
      tete = new THREE.Mesh(SM.models.maillage(d.tete), liste);   // portée par l'os de la nuque
      var n = d.corps.os.filter(function (o) { return o[0] === 'nuque'; })[0];
      tete.position.set(d.tete.pivot[0] - n[2], d.tete.pivot[1] - n[3], d.tete.pivot[2] - n[4]);
      tete.rotation.z = 0.32;                                       // tête penchée
      bouche = new THREE.Mesh(SM.models.maillage(d.bouche), liste); // forme 0 : « sourire »
      tete.add(bouche);
      os.nuque.add(tete);
      groupe.visible = false;
      SM.scene.scene.add(groupe);
    },

    appliquerOptions: function (o) { calme = !!o.reduireFlashs; },

    /** Place le Pompiste à une porte ('gauche', 'droite') ou dans une pièce ; null le cache. */
    afficher: function (lieu) {
      if (!groupe || sursaut) return;
      if (!lieu) { groupe.visible = false; return; }
      var p = A.positions[lieu] || A.salles[lieu];
      aLaPorte = !!A.positions[lieu];
      groupe.position.set(p[0], 0, p[1]);
      groupe.rotation.set(0, p[2], 0);
      if (!groupe.visible) { lacet = 0; tension = 0; }
      groupe.visible = true;
    },

    estVisible: function () { return !!groupe && groupe.visible; },

    cacher: function () {
      if (!groupe) return;
      groupe.visible = false; sursaut = false;
      matPeau.emissive.setHex(0x000000); matYeux.color.setHex(0x050505); matDents.emissive.setHex(0x000000);
      sourire = 0; tension = 0;
    },

    /** Sursaut final : surgit face à la caméra, visage éclairé de lui-même (même dans le noir). */
    surgir: function () {
      if (!groupe) return;
      sursaut = true; t = 0;
      matPeau.emissive.setHex(0x55504a); matDents.emissive.setHex(0x5a5040);   // orbites : restent des trous noirs
      groupe.visible = true;
    },

    /** Ouverture du sourire, de 0 (rictus serré) à 1 (fendu jusqu'aux oreilles). */
    sourire: function () { return sourire; },
    /** Bras tendu vers le joueur, de 0 à 1. */
    tension: function () { return tension; },

    update: function (dt) {
      if (!groupe || !groupe.visible) return;
      ta += dt;
      // Le sourire s'élargit lentement tant qu'il attend à une porte, d'un coup au sursaut.
      var S = SM.config.monstre.sourire, but = sursaut ? 1 : aLaPorte ? S.porte : S.repos;
      sourire += Math.max(-S.vitesse * dt, Math.min((sursaut ? S.sursaut : S.vitesse) * dt, but - sourire));
      // Le bras se tend quand le sourire est assez large ; tout de suite au sursaut.
      var butBras = sursaut ? 1 : aLaPorte ? Math.max(0, Math.min(1, (sourire - 0.35) / 0.4)) : 0;
      tension += (butBras - tension) * Math.min(1, dt * (sursaut ? 8 : 1.2));
      // Mâchoire qui claque : par salves à la porte, sans arrêt au sursaut.
      salve -= dt;
      if (salve < -0.7) salve = 3 + Math.random() * 5;
      var claque = sursaut || (aLaPorte && sourire > 0.5 && salve < 0);
      clac += ((claque ? 0.5 + 0.5 * Math.sin(ta * 30) : 0) - clac) * Math.min(1, dt * 20);
      bouche.morphTargetInfluences[0] = Math.max(0, sourire - clac * 0.3);
      poser(dt);
      if (!sursaut) return;
      t += dt;
      var cam = SM.scene.camera, dir = new THREE.Vector3();
      cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
      var d = Math.max(0.45, 1.3 - t * 1.6);                     // fonce vers le joueur
      groupe.position.set(cam.position.x + dir.x * d, cam.position.y - 2.05, cam.position.z + dir.z * d);
      groupe.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
      rot('bras_g', -1.3, 0, 0.1);                                 // les deux bras en avant
      rot('torse', 0, 0, 0); rot('cou', 0, 0, 0);                  // se redresse : visage dans le cadre
      os.nuque.rotation.x = -0.12;
      tete.rotation.z = 0.32 + Math.sin(t * 40) * 0.05 * (calme ? 0.3 : 1);
    }
  };
})();
