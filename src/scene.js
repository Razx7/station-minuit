'use strict';
/* Moteur de rendu Three.js : renderer, scène, caméra du joueur, redimensionnement. */
(function () {
  var R = SM.config.rendu;

  SM.scene = {
    pret: false,
    renderer: null,
    scene: null,
    camera: null,

    init: function () {
      var canvas = document.getElementById('rendu');
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
      } catch (e) {
        SM.ui.message('WebGL indisponible sur cet appareil.');
        return;
      }
      this.renderer.setClearColor(R.fond, 1);
      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.Fog(R.brouillard.couleur, R.brouillard.proche, R.brouillard.loin);
      this.camera = new THREE.PerspectiveCamera(R.champVision, 1, 0.05, 100);
      this.camera.position.set(0, 1.6, 0);
      this.redimensionner();
      window.addEventListener('resize', this.redimensionner.bind(this));
      this.pret = true;
    },

    redimensionner: function () {
      if (!this.renderer) return;
      var l = window.innerWidth, h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, R.pixelRatioMax));
      this.renderer.setSize(l, h, false);
      this.camera.aspect = l / h;
      this.camera.updateProjectionMatrix();
    },

    update: function (dt) {},

    rendre: function () {
      if (this.pret) this.renderer.render(this.scene, this.camera);
    }
  };
})();
