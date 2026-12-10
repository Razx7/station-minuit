'use strict';
/* Tablette de surveillance : 5 caméras, plan cliquable, bouton ou Espace.
   Seule la caméra affichée est rendue, en basse résolution dans une texture, puis repassée
   à l'écran par un shader : vert-gris, vision nocturne, bruit, lignes de balayage, vignette
   et parasites (changement de caméra, déplacement du Pompiste). La vue du joueur n'est pas
   rendue tant que la tablette est ouverte. */
(function () {
  var C = SM.config.cameras;
  var cible = null, camera = null, ecran = null, quad = null, ortho = null;
  var t = 0, hauteur = C.hauteur.haute, calme = false, parasite = 0;
  var dom = {}, regard = new THREE.Vector3();

  var VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var FRAGMENT = [
    'uniform sampler2D image; uniform float temps, parasite, gain, bruit; varying vec2 vUv;',
    'float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'void main() {',
    '  vec2 uv = vUv;',
    '  float bande = h(vec2(floor(uv.y * 48.0), floor(temps * 24.0)));',     // déchirures horizontales
    '  uv.x += (bande - 0.5) * 0.08 * parasite * step(0.55, bande);',
    '  vec3 c = texture2D(image, uv).rgb;',
    '  float l = pow(dot(c, vec3(0.299, 0.587, 0.114)) * gain, 0.4545);',     // linéaire → écran
    '  vec3 col = l * vec3(0.66, 0.84, 0.7) + vec3(0.02, 0.035, 0.03);',       // vert-gris
    '  float n = h(uv * vec2(731.0, 467.0) + fract(temps * 7.3)) - 0.5;',
    '  col += n * (bruit + parasite * 0.5);',
    '  col *= 0.82 + 0.18 * sin(gl_FragCoord.y * 1.7);',                       // lignes de balayage
    '  col += 0.04 * smoothstep(0.96, 1.0, fract(vUv.y * 0.7 - temps * 0.11));', // barre qui défile
    '  vec2 v = vUv - 0.5; col *= 1.0 - dot(v, v) * 1.3;',                       // vignette
    '  col = mix(col, vec3(n + 0.5) * 0.8, smoothstep(0.55, 1.0, parasite));',   // neige
    '  gl_FragColor = vec4(col, 1.0);',
    '}'].join('\n');

  function $(id) { return document.getElementById(id); }

  function dimensionner() {
    if (!cible) return;
    var aspect = window.innerWidth / window.innerHeight;
    cible.setSize(Math.round(hauteur * aspect), hauteur);
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? C.champVision * 1.35 : C.champVision;
    camera.updateProjectionMatrix();
  }

  function possible() {
    var s = SM.state;
    return s.phase === 'nuit' && !s.pause && !s.attaque && !SM.power.enPanne && SM.ui.ecranActif() === null;
  }

  /** Boîtiers des caméras dans le décor (petit corps sombre, voyant rouge). */
  function boitiers() {
    var g = new THREE.Group(), corps = new THREE.MeshLambertMaterial({ color: 0x1a1c1e });
    var voyant = new THREE.MeshBasicMaterial({ color: 0xff2a1f });
    C.liste.forEach(function (c) {
      var b = SM.models.boite(g, 0.16, 0.12, 0.26, corps, c.pos[0], c.pos[1] + 0.08, c.pos[2]);
      b.lookAt(c.cible[0], c.cible[1], c.cible[2]); b.updateMatrix();
      SM.models.boite(g, 0.03, 0.03, 0.03, voyant, c.pos[0], c.pos[1] + 0.16, c.pos[2]);
    });
    SM.scene.scene.add(g);
  }

  function choisirLibelle() {
    var c = C.liste[SM.cameras.index];
    dom.nom.textContent = 'CAM ' + ('0' + (SM.cameras.index + 1)).slice(-2) + ' · ' + c.nom.toUpperCase();
    Array.prototype.forEach.call(dom.plan.querySelectorAll('[data-cam]'), function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.cam) === SM.cameras.index));
    });
  }

  SM.cameras = {
    ouverte: false,
    index: 0,
    camera: null,

    init: function () {
      if (!SM.scene.pret) return;
      cible = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: true });
      camera = this.camera = new THREE.PerspectiveCamera(C.champVision, 1, 0.05, 120);
      ecran = new THREE.Scene();
      ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: { image: { value: cible.texture }, temps: { value: 0 }, parasite: { value: 0 },
          gain: { value: C.gain }, bruit: { value: C.bruit } },
        vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false
      }));
      ecran.add(quad);
      boitiers();
      dimensionner();
      window.addEventListener('resize', dimensionner);

      ['tablette', 'plan', 'btn-tablette'].forEach(function (id) { dom[id] = $(id); });
      dom.nom = $('cam-nom'); dom.horodatage = $('cam-horodatage');
      var self = this;
      dom['btn-tablette'].addEventListener('click', function () { self.basculer(); });
      dom.plan.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cam]');
        if (b) self.choisir(Number(b.dataset.cam));
      });
      // Espace : ouvre ou ferme (et n'active pas le bouton qui aurait le focus).
      ['keydown', 'keyup'].forEach(function (type) {
        window.addEventListener(type, function (e) {
          if (e.key !== C.touche || SM.state.phase !== 'nuit' || SM.ui.ecranActif() !== null) return;
          e.preventDefault();
          if (type === 'keydown' && !e.repeat) self.basculer();
        });
      });
      window.addEventListener('keydown', function (e) {             // 1 à 5 : caméra directe
        var n = Number(e.key);
        if (self.ouverte && n >= 1 && n <= C.liste.length) self.choisir(n - 1);
      });
    },

    appliquerOptions: function (o) {
      calme = !!o.reduireFlashs;
      hauteur = C.hauteur[o.qualite] || C.hauteur.basse;
      dimensionner();
    },

    basculer: function () { if (this.ouverte) this.fermer(); else this.ouvrir(); },

    ouvrir: function () {
      if (this.ouverte || !possible() || !cible) return;
      this.ouverte = true;
      SM.state.cameraActive = this.index;
      SM.doors.relacherTout();
      dom.tablette.classList.remove('cache');
      dom['btn-tablette'].setAttribute('aria-pressed', 'true');
      choisirLibelle();
      this.parasite(C.parasite.changement);
      SM.audio.statique(0.25);
    },

    fermer: function () {
      if (!this.ouverte) return;
      this.ouverte = false;
      SM.state.cameraActive = null;
      if (dom.tablette) dom.tablette.classList.add('cache');
      if (dom['btn-tablette']) dom['btn-tablette'].setAttribute('aria-pressed', 'false');
      SM.audio.bip(330, 0.06);
    },

    choisir: function (i) {
      if (!this.ouverte || i === this.index) return;
      this.index = i;
      SM.state.cameraActive = i;
      choisirLibelle();
      this.parasite(C.parasite.changement);
      SM.audio.statique(0.15);
    },

    /** Brouillage de l'image ; atténué si « réduire les flashs ». */
    parasite: function (force) {
      parasite = Math.max(parasite, calme ? force * 0.35 : force);
      if (this.ouverte && force >= C.parasite.monstre) SM.audio.statique(0.5);
    },
    niveauParasite: function () { return parasite; },

    /** Rend la caméra affichée ; renvoie false si la tablette est fermée. */
    rendre: function () {
      if (!this.ouverte || !cible) return false;
      var c = C.liste[this.index], b = C.balancement, r = SM.scene.renderer;
      var a = Math.sin(t / b.periode * Math.PI * 2) * b.angle * (calme ? 0.25 : 1);
      camera.position.fromArray(c.pos);
      regard.fromArray(c.cible).sub(camera.position);
      regard.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).add(camera.position);
      camera.lookAt(regard);
      r.setRenderTarget(cible);
      r.render(SM.scene.scene, camera);
      r.setRenderTarget(null);
      r.render(ecran, ortho);
      return true;
    },

    update: function (dt) {
      if (!cible) return;
      t += dt;
      var s = SM.state;
      if (this.ouverte && (s.phase !== 'nuit' || s.attaque || s.pause || SM.power.enPanne || SM.ui.ecranActif() !== null)) this.fermer();
      dom['btn-tablette'].classList.toggle('cache', s.phase !== 'nuit' || !!s.attaque || SM.ui.ecranActif() !== null);
      dom['btn-tablette'].disabled = SM.power.enPanne;
      parasite = Math.max(0, parasite - C.parasite.decroissance * dt);
      var u = quad.material.uniforms;
      u.temps.value = t; u.parasite.value = parasite;
      if (this.ouverte) {
        var h = Math.floor(s.heure), m = Math.floor((s.heure - h) * 60);
        dom.horodatage.textContent = '0' + h + ':' + ('0' + m).slice(-2);
      }
    }
  };
})();
