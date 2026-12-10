'use strict';
/* Regard à la première personne, assis derrière le comptoir.
   Souris près des bords (ou flèches gauche/droite) pour tourner, glisser au doigt sur mobile.
   Lacet limité à ±lacetMax, léger tangage selon la hauteur de la souris. */
(function () {
  var I = SM.config.interieur, R = SM.config.rendu;
  var max = I.lacetMax * Math.PI / 180, maxT = I.tangageMax * Math.PI / 180;
  var lacet = 0, cibleLacet = 0, tangage = 0, cibleTangage = 0, t = 0;
  var dedans = false, sens = 1, calme = false, secousse = 0, secousseMax = 1;
  var souris = null, doigt = null, touches = { gauche: false, droite: false };
  var dernierToucher = -1e9;   // les navigateurs émulent la souris après un toucher : on l'ignore

  function actif() {
    return SM.state.phase === 'nuit' && !SM.state.pause && !SM.state.attaque && !SM.cameras.ouverte &&
      SM.ui.ecranActif() === null;
  }

  function borner() { cibleLacet = Math.max(-max, Math.min(max, cibleLacet)); }

  function touche(ev, oui) {
    var k = ev.key.toLowerCase();
    if (k === 'arrowleft') touches.gauche = oui && actif();   // Q/D : lumières (doors.js)
    else if (k === 'arrowright') touches.droite = oui && actif();
  }

  SM.view = {
    init: function () {
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') {
          if (performance.now() - dernierToucher > 1000) souris = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight };
          return;
        }
        dernierToucher = performance.now();
        souris = null;
        if (doigt && e.pointerId === doigt.id && actif()) {
          // Glisser vers la droite fait tourner la vue vers la gauche, comme si on tirait le décor.
          cibleLacet += (e.clientX - doigt.x) / window.innerWidth * I.glisse * sens;
          doigt.x = e.clientX;
          borner();
        }
      });
      window.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        dernierToucher = performance.now();
        souris = null;
        if (!e.target.closest('button, input, label')) doigt = { id: e.pointerId, x: e.clientX };
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        window.addEventListener(n, function (e) { if (doigt && e.pointerId === doigt.id) doigt = null; });
      });
      document.addEventListener('mouseleave', function () { souris = null; });
      window.addEventListener('blur', function () { souris = null; touches.gauche = touches.droite = false; });
      window.addEventListener('keydown', function (e) { touche(e, true); });
      window.addEventListener('keyup', function (e) { touche(e, false); });
    },

    appliquerOptions: function (o) {
      sens = Number(o.sensibilite) || 1;
      calme = !!o.reduireFlashs;
    },

    /** Remet le regard droit devant (début de nuit). */
    reinitialiser: function () {
      lacet = cibleLacet = tangage = cibleTangage = secousse = 0;
    },

    /** Secousse de caméra (désactivée par « réduire les flashs et les secousses »). */
    secouer: function (duree) { if (!calme) { secousse = secousseMax = duree; } },

    lacet: function () { return lacet; },
    lacetMax: max,

    update: function (dt) {
      var phase = SM.state.phase;
      if (phase === 'nuit' && !dedans) { dedans = true; SM.scene.ambiance(I.brouillard, I.champVision, I.portrait); }
      if (phase === 'titre' && dedans) { dedans = false; SM.scene.ambiance(R.brouillard, R.champVision, R.portrait); }
      if (!dedans || !SM.scene.pret) return;

      if (actif()) {
        var v = 0, b = I.bord;
        if (souris) {
          if (souris.x < b) v = (b - souris.x) / b;
          else if (souris.x > 1 - b) v = -(souris.x - (1 - b)) / b;
          cibleTangage = (0.5 - souris.y) * 2 * maxT;
        }
        if (touches.gauche) v = 1;
        if (touches.droite) v = -1;
        cibleLacet += v * Math.abs(v) * I.vitesse * sens * dt;   // accélère vers le bord
        borner();
      }
      var k = 1 - Math.exp(-I.lissage * dt);
      lacet += (cibleLacet - lacet) * k;
      tangage += (cibleTangage - tangage) * k;
      t += dt;
      var s = I.siege, souffle = calme ? 0 : Math.sin(t * 1.3) * 0.006;
      var cam = SM.scene.camera;
      var a = 0;
      if (secousse > 0) { secousse = Math.max(0, secousse - dt); a = 0.04 * secousse / secousseMax; }
      cam.position.set(s[0] + (Math.random() - 0.5) * a, s[1] + souffle + (Math.random() - 0.5) * a, s[2]);
      cam.rotation.set(tangage + (Math.random() - 0.5) * a, Math.PI + lacet + (Math.random() - 0.5) * a, 0, 'YXZ');
    }
  };
})();
