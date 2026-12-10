'use strict';
/* Défense : rideaux de fer (couloir à gauche, parking à droite), lampes de porte,
   panneaux de commande 3D cliquables, boutons tactiles et raccourcis clavier. */
(function () {
  var D = SM.config.defense, cotes = ['gauche', 'droite'];
  var rideaux = {}, fermeture = { gauche: 0, droite: 0 }, enMouvement = {};
  var boutons = [], leds = {}, lentilles = {}, mat = {};
  var tenues = { gauche: {}, droite: {} };   // qui maintient la lumière : clavier, pointeur…
  var raycaster = null, ndc = null;
  // Ouvertures : x du rideau (côté intérieur), centre z, largeur.
  var ouvertures = { gauche: [7.42, -9.5, 1.4], droite: [-7.38, -6.7, 1.4] };

  function actif() {
    var s = SM.state;
    return s.phase === 'nuit' && !s.pause && !s.attaque && !SM.power.enPanne && !SM.cameras.ouverte &&
      SM.ui.ecranActif() === null;
  }

  function rideau(g, cote) {
    var o = ouvertures[cote], tx = SM.textures.get('rideau', [32, 32], 1, 14);
    var m = new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide });
    var r = new THREE.Mesh(new THREE.PlaneGeometry(o[2], 2.3), m);
    r.rotation.y = cote === 'gauche' ? -Math.PI / 2 : Math.PI / 2;
    r.position.set(o[0], 2.3, o[1]);
    r.visible = false;
    g.add(r);
    var sens = cote === 'gauche' ? -1 : 1;
    SM.models.boite(g, 0.28, 0.26, o[2] + 0.1, mat.carter, o[0] + sens * 0.14, 2.17, o[1]);   // carter du rouleau
    var lampe = SM.models.boite(g, 0.12, 0.06, 0.3, mat.lentilleOff, o[0] + sens * 0.3, 2.42, o[1]);
    lentilles[cote] = lampe;
    rideaux[cote] = r;
  }

  function panneau(g, cote) {
    var p = D.panneaux[cote], grp = new THREE.Group(), B = SM.models.boite;
    grp.position.set(p[0], p[1], p[2]);
    grp.rotation.set(-0.35, p[3], 0, 'YXZ');                      // incliné vers le joueur
    B(grp, 0.5, 0.34, 0.04, mat.plaque, 0, 0, 0);
    [['lumiere', -0.11, mat.lumiere], ['porte', 0.11, mat.porte]].forEach(function (b) {
      var m = B(grp, 0.18, 0.11, 0.05, mat.corps, b[1], -0.04, 0.03);
      m.matrixAutoUpdate = true;
      var etiquette = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8), b[2]);
      etiquette.position.z = 0.51; m.add(etiquette);              // coordonnées du cube unité (mis à l'échelle)
      m.userData = { cote: cote, type: b[0], z: 0.03 };
      boutons.push(m);
      var led = B(grp, 0.03, 0.03, 0.02, mat.ledOff, b[1], 0.1, 0.03);
      leds[cote + b[0]] = led;
    });
    if (cote === 'droite') B(g, 0.06, 1.2, 0.06, mat.carter, p[0], 0.6, p[2]);   // pied
    g.add(grp);
  }

  function materiaux() {
    var L = THREE.MeshLambertMaterial, B = THREE.MeshBasicMaterial, T = SM.textures;
    mat.carter = new L({ color: 0x3a3d40 });
    mat.plaque = new L({ color: 0x1b1d1f });
    mat.corps = new L({ color: 0x2a2c2e });
    mat.lumiere = new B({ map: T.etiquette('LUMIÈRE', '#3d3520', '#f0d890') });
    mat.porte = new B({ map: T.etiquette('PORTE', '#3d1f1c', '#ff9b8a') });
    mat.ledOff = new B({ color: 0x1a1a1a });
    mat.ledLumiere = new B({ color: 0xffd25a });
    mat.ledPorte = new B({ color: 0xff3b2f });
    mat.lentilleOff = new B({ color: 0x2a2822 });
    mat.lentilleOn = new B({ color: 0xfff3d0 });
  }

  function tenir(cote, qui, oui) {
    if (oui && actif()) tenues[cote][qui] = true; else delete tenues[cote][qui];
  }

  function basculer(cote) {
    if (!actif()) return;
    SM.state.portes[cote] = !SM.state.portes[cote];
    var reste = SM.state.portes[cote] ? 1 - fermeture[cote] : fermeture[cote];
    SM.audio.rideau(Math.max(0.2, reste / D.rideau.vitesse));
  }

  /** Bouton 3D sous le pointeur, s'il y en a un. */
  function viser(e) {
    if (!raycaster || !actif()) return null;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, SM.scene.camera);
    var h = raycaster.intersectObjects(boutons, false)[0];
    return h ? h.object.userData : null;
  }

  function clavier(e, oui) {
    var k = e.key.toLowerCase(), T = D.touches;
    if (oui && !e.repeat) {
      if (k === T.porteGauche) basculer('gauche');
      else if (k === T.porteDroite) basculer('droite');
    }
    if (k === T.lumiereGauche) tenir('gauche', 'clavier', oui);
    else if (k === T.lumiereDroite) tenir('droite', 'clavier', oui);
  }

  SM.doors = {
    boutons: boutons,

    init: function () {
      if (!SM.scene.pret) return;
      materiaux();
      var g = new THREE.Group();
      cotes.forEach(function (c) { rideau(g, c); panneau(g, c); });
      SM.scene.scene.add(g);
      raycaster = new THREE.Raycaster();
      ndc = new THREE.Vector2();

      window.addEventListener('keydown', function (e) { clavier(e, true); });
      window.addEventListener('keyup', function (e) { clavier(e, false); });
      window.addEventListener('blur', function () { SM.doors.relacherTout(); });
      // Panneaux 3D : clic sur PORTE, maintien sur LUMIÈRE.
      window.addEventListener('pointerdown', function (e) {
        if (e.target.id !== 'rendu') return;
        var b = viser(e);
        if (!b) return;
        if (b.type === 'porte') basculer(b.cote); else tenir(b.cote, 'p' + e.pointerId, true);
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        window.addEventListener(n, function (e) { cotes.forEach(function (c) { tenir(c, 'p' + e.pointerId, false); }); });
      });
      // Boutons tactiles du HUD (mobile).
      Array.prototype.forEach.call(document.querySelectorAll('[data-defense]'), function (b) {
        var p = b.getAttribute('data-defense').split('-'), type = p[0], cote = p[1];
        if (type === 'porte') b.addEventListener('click', function () { basculer(cote); });
        else {
          b.addEventListener('pointerdown', function (e) { e.preventDefault(); tenir(cote, 'hud', true); });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
            b.addEventListener(n, function () { tenir(cote, 'hud', false); });
          });
        }
      });
    },

    fermeture: function (cote) { return fermeture[cote]; },
    bloque: function (cote) { return fermeture[cote] >= D.rideau.bloqueA; },

    /** Panne : les rideaux remontent, plus de lumière. */
    ouvrirTout: function () {
      this.relacherTout();
      cotes.forEach(function (c) {
        if (SM.state.portes[c]) { SM.state.portes[c] = false; SM.audio.rideau(fermeture[c] / D.rideau.vitesse); }
      });
    },

    relacherTout: function () { tenues.gauche = {}; tenues.droite = {}; },

    /** Début de nuit : rideaux levés, lumières éteintes. */
    reinitialiser: function () {
      this.relacherTout();
      fermeture.gauche = fermeture.droite = 0;
    },

    update: function (dt) {
      if (!raycaster) return;
      var s = SM.state, actifs = actif(), allumee = null;
      cotes.forEach(function (c) {
        s.lumieres[c] = actifs && Object.keys(tenues[c]).length > 0;
        if (s.lumieres[c] && !allumee) allumee = c;   // une seule lampe physique : la gauche d'abord
        // Rideau : glisse vers sa cible, ancré en haut de l'ouverture.
        var cible = s.portes[c] ? 1 : 0, f = fermeture[c];
        f = cible > f ? Math.min(cible, f + D.rideau.vitesse * dt) : Math.max(cible, f - D.rideau.vitesse * dt);
        fermeture[c] = f;
        var r = rideaux[c];
        r.visible = f > 0.01;
        r.scale.y = Math.max(f, 0.01);
        r.position.y = 2.3 - 1.15 * f;
        r.material.map.repeat.y = 14 * f;
        leds[c + 'porte'].material = s.portes[c] ? mat.ledPorte : mat.ledOff;
        leds[c + 'lumiere'].material = s.lumieres[c] ? mat.ledLumiere : mat.ledOff;
        lentilles[c].material = s.lumieres[c] ? mat.lentilleOn : mat.lentilleOff;
        boutons.forEach(function (b) {
          if (b.userData.cote !== c) return;
          var enfonce = b.userData.type === 'porte' ? s.portes[c] : s.lumieres[c];
          b.position.z = enfonce ? 0.012 : b.userData.z;
        });
      });
      SM.lights.lampe(allumee);
      // État des boutons tactiles (aria-pressed) pour l'accessibilité et le style.
      Array.prototype.forEach.call(document.querySelectorAll('[data-defense]'), function (b) {
        var p = b.getAttribute('data-defense').split('-');
        var on = p[0] === 'porte' ? s.portes[p[1]] : s.lumieres[p[1]];
        if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
      });
    }
  };
})();
