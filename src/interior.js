'use strict';
/* Intérieur de la boutique : coque (murs, vitre, couloir de la réserve, porte du parking),
   comptoir, caisse, écran de surveillance, étagères, frigo, ventilateur, horloge, affiches. */
(function () {
  var I = SM.config.interieur;
  var mat = {}, ombres = [];
  var ventilo = null, aiguilles = null, ecran = null, chronoEcran = 0;

  function boite(g, l, h, p, m, x, y, z, ombre) {
    var b = SM.models.boite(g, l, h, p, m, x, y, z);
    if (ombre) { b.castShadow = true; ombres.push(b); }
    b.receiveShadow = true;
    return b;
  }

  /** Mur : texture de bardage sur la face extérieure (index de face BoxGeometry), peinture ailleurs. */
  function mur(g, l, h, p, x, y, z, faceExt) {
    var m = [mat.peinture, mat.peinture, mat.sombre, mat.sombre, mat.peinture, mat.peinture];
    m[faceExt] = mat.bardage;
    return boite(g, l, h, p, m, x, y, z);
  }

  /** Plan vertical orienté (ry : rotation autour de y ; 0 = face vers +z). */
  function panneau(g, l, h, m, x, y, z, ry) {
    var p = new THREE.Mesh(new THREE.PlaneGeometry(l, h), m);
    p.position.set(x, y, z);
    p.rotation.y = ry || 0;
    g.add(p);
    return p;
  }

  function materiaux() {
    var L = THREE.MeshLambertMaterial, B = THREE.MeshBasicMaterial, T = SM.textures, M = SM.models.mat;
    mat.sombre = M.sombre;
    mat.bardage = M.bardage;
    mat.peinture = new L({ map: T.get('peinture', null, 2, 1) });
    mat.carrelage = new L({ map: T.get('carrelage', null, 7.5, 3) });
    mat.plafond = new L({ map: T.get('plafond', [128, 128], 7.5, 3) });
    mat.metal = new L({ map: T.get('metal', [128, 128]) });
    mat.plan = new L({ color: 0x2b2622 });
    mat.beige = new L({ color: 0x8f8a76 });
    mat.etagere = new L({ color: 0x5a5f63 });
    mat.produit = new L({ color: 0xffffff });
    mat.vitre = new B({ map: T.get('vitre', [256, 128], 6, 1), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    mat.frigo = new B({ map: T.get('frigo', [128, 256]) });
    mat.tube = new B({ color: 0xb8ffd2 });
    mat.tubeMort = new B({ color: 0x2c3a32 });
    mat.secours = new B({ color: 0x2fae5c });
    mat.horloge = new L({ map: T.get('horloge', [128, 128]) });
    mat.aiguille = new L({ color: 0x111111 });
    mat.caisse = new L({ map: T.get('caisse', [128, 128]) });
    mat.afficheurCaisse = new B({ map: T.get('afficheur', [128, 64]) });
    mat.lueurFrigo = new B({ map: T.get('lueur', [64, 64]), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending });
    mat.porte = new L({ map: T.get('porteReserve', [128, 256]) });
    mat.noir = new B({ color: 0x000000 });
    mat.tapis = new L({ color: 0x1d1a17 });
  }

  function coque(g) {
    // Mur avant (vitre de 12 m × 2,1 m sur les pompes), mur du fond
    mur(g, 15, 0.9, 0.2, 0, 0.45, -5, 4);
    mur(g, 15, 0.4, 0.2, 0, 3.2, -5, 4);
    mur(g, 1.5, 2.1, 0.2, 6.75, 1.95, -5, 4);
    mur(g, 1.5, 2.1, 0.2, -6.75, 1.95, -5, 4);
    panneau(g, 12, 2.1, mat.vitre, 0, 1.95, -5);
    [-2, 2].forEach(function (x) { boite(g, 0.08, 2.1, 0.12, mat.metal, x, 1.95, -5); });
    boite(g, 12, 0.06, 0.3, mat.metal, 0, 0.92, -5.05);
    mur(g, 15, 3.4, 0.2, 0, 1.7, -11, 5);

    // Mur gauche (côté +x) : ouverture du couloir de la réserve
    mur(g, 0.2, 3.4, 0.8, 7.5, 1.7, -10.6, 0);
    mur(g, 0.2, 3.4, 3.8, 7.5, 1.7, -6.9, 0);
    mur(g, 0.2, 1.1, 1.4, 7.5, 2.85, -9.5, 0);

    // Mur droit (côté −x) : porte vitrée vers le parking
    mur(g, 0.2, 3.4, 3.6, -7.5, 1.7, -9.2, 1);
    mur(g, 0.2, 3.4, 1, -7.5, 1.7, -5.5, 1);
    mur(g, 0.2, 1.1, 1.4, -7.5, 2.85, -6.7, 1);
    panneau(g, 1.4, 2.3, mat.vitre, -7.5, 1.15, -6.7, Math.PI / 2);
    [-7.4, -6.0].forEach(function (z) { boite(g, 0.12, 2.3, 0.08, mat.metal, -7.5, 1.15, z); });
    boite(g, 0.06, 0.05, 0.9, mat.metal, -7.42, 1.05, -6.7);           // barre de poussée
    boite(g, 0.9, 0.02, 1.3, mat.tapis, -6.9, 0.015, -6.7);

    // Toit, plafond, sol
    boite(g, 15.4, 0.2, 6.4, mat.sombre, 0, 3.5, -8);
    var p = new THREE.Mesh(new THREE.PlaneGeometry(15, 6), mat.plafond);
    p.rotation.x = Math.PI / 2; p.position.set(0, 3.2, -8); g.add(p);
    SM.models.plan(g, 15, 6, mat.carrelage, 0, 0.012, -8);

    // Couloir de la réserve : étroit, plus bas, sans lumière
    mur(g, 4.5, 3.4, 0.2, 9.75, 1.7, -8.7, 4);
    mur(g, 4.5, 3.4, 0.2, 9.75, 1.7, -10.3, 5);
    mur(g, 0.2, 3.4, 1.8, 12, 1.7, -9.5, 0);
    boite(g, 4.7, 0.2, 1.8, mat.sombre, 9.75, 3.5, -9.5);
    var pc = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.4), mat.plafond);
    pc.rotation.x = Math.PI / 2; pc.position.set(9.75, 2.3, -9.5); g.add(pc);
    SM.models.plan(g, 4.5, 1.4, mat.carrelage, 9.75, 0.012, -9.5);
    panneau(g, 0.9, 2.1, mat.noir, 11.88, 1.05, -9.5, -Math.PI / 2);   // vide derrière la porte
    var charniere = new THREE.Group();
    charniere.position.set(11.86, 0, -9.95);
    charniere.rotation.y = -0.35;                                       // porte entrouverte
    var porte = panneau(charniere, 0.9, 2.1, mat.porte, 0, 1.05, 0.45, -Math.PI / 2);
    porte.position.x = -0.01;
    g.add(charniere);
    boite(g, 0.05, 0.12, 0.35, mat.secours, 11.85, 2.2, -9.5);         // veilleuse de secours
  }

  function comptoir(g) {
    boite(g, 4.4, 1, 0.7, mat.metal, 0, 0.5, -8.95, true);
    boite(g, 4.6, 0.05, 0.85, mat.plan, 0, 1.025, -8.95);
    boite(g, 0.6, 1, 1.5, mat.metal, 2.5, 0.5, -9.9, true);
    boite(g, 0.75, 0.05, 1.6, mat.plan, 2.5, 1.025, -9.9);

    // Caisse enregistreuse (à droite)
    boite(g, 0.5, 0.14, 0.45, mat.sombre, -1.4, 1.12, -9.05, true);
    var clavier = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), mat.caisse);
    clavier.rotation.x = -Math.PI / 2 + 0.25; clavier.rotation.y = Math.PI;
    clavier.position.set(-1.4, 1.2, -9.12); g.add(clavier);
    boite(g, 0.05, 0.25, 0.05, mat.sombre, -1.4, 1.3, -8.88);
    boite(g, 0.36, 0.22, 0.05, mat.sombre, -1.4, 1.48, -8.88);
    panneau(g, 0.3, 0.16, mat.afficheurCaisse, -1.4, 1.48, -8.91, Math.PI);

    // Écran de surveillance (à gauche), image animée en attendant les caméras
    boite(g, 0.55, 0.45, 0.48, mat.beige, 1.25, 1.28, -8.82, true);
    boite(g, 0.35, 0.3, 0.2, mat.beige, 1.25, 1.25, -8.5);
    var c = SM.textures.canvas(128, 96, function () {});
    var tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    ecran = { canvas: c, ctx: c.getContext('2d'), texture: tx };
    mat.ecranSurveillance = new THREE.MeshBasicMaterial({ map: tx });
    panneau(g, 0.46, 0.36, mat.ecranSurveillance, 1.25, 1.28, -9.065, Math.PI);
    dessinerEcran();
  }

  /** Image de veille de l'écran : neige verdâtre et libellé de caméra. */
  function dessinerEcran() {
    var g = ecran.ctx;
    g.fillStyle = '#0b1a12'; g.fillRect(0, 0, 128, 96);
    SM.textures.bruit(g, 128, 96, 260, ['rgba(140,255,180,.25)', 'rgba(0,0,0,.4)'], 1);
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (var y = 0; y < 96; y += 3) g.fillRect(0, y, 128, 1);
    g.fillStyle = '#7dffae'; g.font = '11px monospace'; g.fillText('CAM 01  POMPES', 6, 14);
    g.fillText('PAS DE SIGNAL', 22, 54);
    ecran.texture.needsUpdate = true;
  }

  /** Gondole : socle, dos, tablettes ; renvoie les emplacements de produits. */
  function gondole(g, x, z, long, haut, axeX, places) {
    var lx = axeX ? long : 0.8, lz = axeX ? 0.7 : long;
    boite(g, lx, 0.1, lz, mat.sombre, x, 0.05, z);
    boite(g, axeX ? long : 0.05, haut, axeX ? 0.05 : long, mat.etagere, x, haut / 2, z, true);
    var niveaux = haut > 1.3 ? [0.12, 0.55, 0.98] : [0.12, 0.62];
    niveaux.forEach(function (y) {
      boite(g, lx, 0.03, lz, mat.etagere, x, y, z, true);
      [-1, 1].forEach(function (cote) {
        for (var d = -long / 2 + 0.12; d < long / 2 - 0.08; d += 0.16 + Math.random() * 0.06) {
          if (Math.random() < 0.15) continue;                            // trous dans les rayons
          var h = 0.14 + Math.random() * 0.2, prof = cote * (0.18 + Math.random() * 0.1);
          places.push([axeX ? x + d : x + prof, y + 0.015 + h / 2, axeX ? z + prof : z + d, 0.12, h, 0.12]);
        }
      });
    });
  }

  function rayons(g) {
    var places = [];
    gondole(g, 4.5, -6.9, 2.4, 1.2, false, places);   // basses : la vitre reste visible
    gondole(g, 6.3, -6.9, 2.4, 1.2, false, places);
    gondole(g, -2.9, -6.3, 2.6, 1.15, true, places);
    var couleurs = [0xb8322a, 0xd9b540, 0x3a6aa8, 0xd8d2c0, 0x3d8a4a, 0xc26a2a].map(function (c) { return new THREE.Color(c); });
    var im = new THREE.InstancedMesh(SM.textures.cube, mat.produit, places.length), o = new THREE.Object3D();
    places.forEach(function (p, i) {
      o.position.set(p[0], p[1], p[2]); o.scale.set(p[3], p[4], p[5]); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, couleurs[i % couleurs.length]);
    });
    g.add(im);

    // Frigo à boissons éclairé contre le mur droit, lueur froide au sol
    boite(g, 0.7, 2.2, 2.8, mat.metal, -7.05, 1.1, -9.4);
    [-10.33, -9.4, -8.47].forEach(function (z) {
      panneau(g, 0.86, 1.85, mat.frigo, -6.69, 1.05, z, Math.PI / 2);
      boite(g, 0.04, 1.9, 0.05, mat.metal, -6.68, 1.05, z + 0.46);
    });
    boite(g, 0.05, 0.22, 2.8, mat.tube, -6.69, 2.08, -9.4);
    var lueur = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.8), mat.lueurFrigo);
    lueur.rotation.x = -Math.PI / 2; lueur.position.set(-5.9, 0.02, -9.4); g.add(lueur);
  }

  function plafonnier(g) {
    // Néons : celui de gauche éclaire (spot dans lights.js), celui de droite est mort
    [[0.6, mat.tube], [-3.6, mat.tubeMort]].forEach(function (n) {
      boite(g, 2.4, 0.08, 0.32, mat.metal, n[0], 3.15, -7.6);
      boite(g, 2.3, 0.04, 0.12, n[1], n[0], 3.1, -7.6);
    });
    // Ventilateur sous le néon : ses pales projettent des ombres tournantes
    boite(g, 0.04, 0.3, 0.04, mat.metal, 1.4, 3.05, -7.0);
    ventilo = new THREE.Group();
    ventilo.position.set(1.4, 2.88, -7.0);
    var moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10), mat.sombre);
    ventilo.add(moyeu);
    for (var i = 0; i < 4; i++) {
      var bras = new THREE.Group(), pale = new THREE.Mesh(SM.textures.cube, mat.beige);
      pale.scale.set(0.75, 0.015, 0.14); pale.position.x = 0.45; pale.rotation.x = 0.15;
      pale.castShadow = true; ombres.push(pale);
      bras.rotation.y = i * Math.PI / 2;
      bras.add(pale); ventilo.add(bras);
    }
    g.add(ventilo);
  }

  function murs(g) {
    // Horloge sur le mur gauche, aiguilles à l'heure du jeu
    var h = new THREE.Group();
    h.position.set(7.38, 2.4, -7.2); h.rotation.y = -Math.PI / 2;
    h.add(new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), mat.horloge));
    aiguilles = [0.11, 0.17].map(function (longueur, i) {
      var pivot = new THREE.Group(), a = new THREE.Mesh(SM.textures.cube, mat.aiguille);
      a.scale.set(i ? 0.012 : 0.02, longueur, 0.01); a.position.set(0, longueur / 2 - 0.02, 0.01 + i * 0.005);
      pivot.add(a); h.add(pivot);
      return pivot;
    });
    g.add(h);

    // Affiches inventées
    var A = SM.textures, ratio = 180 / 128;
    [[2, 7.38, 1.55, -6.1, -Math.PI / 2], [0, -6.75, 1.95, -5.11, Math.PI], [3, 6.75, 1.95, -5.11, Math.PI],
      [1, 9.4, 1.5, -8.81, Math.PI]].forEach(function (a) {
      panneau(g, 0.5, 0.5 * ratio, new THREE.MeshLambertMaterial({ map: A.affiche(a[0]) }), a[1], a[2], a[3], a[4]);
    });
  }

  SM.interior = {
    groupe: null,
    ombres: ombres,
    ecran: null,
    materiau: function (nom) { return mat[nom]; },

    init: function () {
      if (!SM.scene.pret) return;
      materiaux();
      this.groupe = new THREE.Group();
      [coque, comptoir, rayons, plafonnier, murs].forEach(function (f) { f(this.groupe); }, this);
      this.ecran = ecran;
      SM.scene.scene.add(this.groupe);
    },

    update: function (dt) {
      if (!this.groupe) return;
      ventilo.rotation.y += I.ventilateur * dt;
      var h = SM.state.phase === 'nuit' ? SM.state.heure : 23.95;
      aiguilles[0].rotation.z = -(h % 12) / 12 * Math.PI * 2;
      aiguilles[1].rotation.z = -(h % 1) * Math.PI * 2;
      chronoEcran += dt;
      if (chronoEcran > 0.12 && !SM.power.enPanne) { chronoEcran = 0; dessinerEcran(); }
    }
  };
})();
