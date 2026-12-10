'use strict';
/* Moteur de rendu Three.js : renderer, scène, caméra du joueur, redimensionnement. */
(function () {
  var R = SM.config.rendu, M = SM.config.menu;
  var t = 0, amplitude = M.amplitude, ratioMax = R.pixelRatioMax;
  var fov = R.champVision, portrait = R.portrait;
  var cible = null;

  SM.scene = {
    pret: false,
    renderer: null,
    scene: null,
    camera: null,

    init: function () {
      var canvas = document.getElementById('rendu');
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
      } catch (e) {
        SM.ui.message('WebGL indisponible sur cet appareil : le décor 3D ne peut pas s\'afficher.');
        return;
      }
      this.renderer.setClearColor(R.fond, 1);
      this.renderer.info.autoReset = false;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(R.fond);
      this.scene.fog = new THREE.Fog(R.brouillard.couleur, R.brouillard.proche, R.brouillard.loin);
      this.camera = new THREE.PerspectiveCamera(R.champVision, 1, 0.05, 200);
      cible = new THREE.Vector3().fromArray(M.cible);
      this.camera.position.fromArray(M.position);
      this.camera.lookAt(cible);
      this.redimensionner();
      window.addEventListener('resize', this.redimensionner.bind(this));
      this.pret = true;
    },

    appliquerOptions: function (o) {
      ratioMax = o.qualite === 'haute' ? R.pixelRatioMax : 1;
      amplitude = M.amplitude * (o.reduireFlashs ? 0.25 : 1);
      this.redimensionner();
    },

    redimensionner: function () {
      if (!this.renderer) return;
      var l = window.innerWidth, h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratioMax));
      this.renderer.setSize(l, h, false);
      this.camera.aspect = l / h;
      // Écran portrait : on élargit le champ pour garder la station visible.
      this.camera.fov = l < h ? fov * portrait : fov;
      this.camera.updateProjectionMatrix();
    },

    /** Brouillard et champ de vision : extérieur (menu) ou intérieur (nuit). */
    ambiance: function (b, champ, facteurPortrait) {
      if (!this.pret) return;
      this.scene.fog.color.setHex(b.couleur);
      this.scene.fog.near = b.proche;
      this.scene.fog.far = b.loin;
      this.scene.background.setHex(b.couleur);
      fov = champ; portrait = facteurPortrait;
      this.redimensionner();
    },

    /** Oscillation lente de la caméra au menu principal. */
    update: function (dt) {
      if (!this.pret || SM.state.phase !== 'titre') return;
      t += dt;
      var a = (t / M.periode) * Math.PI * 2, p = M.position;
      this.camera.position.set(p[0] + Math.sin(a) * amplitude, p[1] + Math.sin(a * 2) * amplitude * 0.12, p[2]);
      cible.x = M.cible[0] + Math.sin(a + 0.6) * amplitude * 0.6;
      this.camera.lookAt(cible);
    },

    rendre: function () {
      if (!this.pret) return;
      this.renderer.info.reset();                       // statistiques de l'image entière
      if (SM.cameras.rendre() || SM.post.rendre()) return;   // tablette, ou post-traitement (haute)
      this.renderer.render(this.scene, this.camera);
    }
  };
})();
