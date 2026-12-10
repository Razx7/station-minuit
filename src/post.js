'use strict';
/* Post-traitement (qualité haute seulement) : la vue du joueur est rendue dans une texture
   anticrénelée, puis recomposée par un seul shader : halo des lumières (lu dans les niveaux
   de mipmap, donc sans passe de flou), épaule douce sur les hautes lumières, étalonnage
   nuit (ombres froides, lumières chaudes), aberration chromatique sur les bords.
   Qualité basse : rendu direct, aucun coût. */
(function () {
  var P = SM.config.post;
  var cible = null, ecran = null, ortho = null, quad = null, actif = false, calme = false;
  var taille = new THREE.Vector2();

  var FRAGMENT = [
    'uniform sampler2D image; uniform float force, seuil, aberration, exposition; varying vec2 vUv;',
    'vec3 halo(vec2 uv) {',                                    // flou gratuit : niveaux de mipmap
    '  vec3 b = texture2D(image, uv, 3.0).rgb * 0.45 + texture2D(image, uv, 5.0).rgb * 0.35',
    '         + texture2D(image, uv, 7.0).rgb * 0.3;',
    '  return max(b - seuil, 0.0);',
    '}',
    'void main() {',
    '  vec2 d = vUv - 0.5, dec = d * dot(d, d) * aberration;',
    '  vec3 c = vec3(texture2D(image, vUv + dec).r, texture2D(image, vUv).g, texture2D(image, vUv - dec).b);',
    '  c = (c + halo(vUv) * force) * exposition;',
    '  vec3 h = max(c - 0.75, 0.0); c = min(c, 0.75) + h / (1.0 + h * 2.5);',   // épaule douce
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));',
    '  c = mix(c * vec3(0.92, 1.0, 1.1), c * vec3(1.06, 1.0, 0.92), smoothstep(0.02, 0.5, l));',  // étalonnage
    '  gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);',          // linéaire → écran
    '}'].join('\n');

  function dimensionner() {
    if (!cible) return;
    SM.scene.renderer.getDrawingBufferSize(taille);
    cible.setSize(taille.x, taille.y);
  }

  SM.post = {
    init: function () {
      if (!SM.scene.pret) return;
      var r = SM.scene.renderer, gl2 = r.capabilities.isWebGL2;
      var flottant = gl2 && r.extensions.has('EXT_color_buffer_float');
      cible = new THREE.WebGLRenderTarget(16, 16, {
        samples: gl2 ? 4 : 0,                                   // anticrénelage conservé
        type: flottant ? THREE.HalfFloatType : THREE.UnsignedByteType,  // halo des lumières > 1
        generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter
      });
      ecran = new THREE.Scene();
      ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: { image: { value: cible.texture }, force: { value: P.halo }, seuil: { value: P.seuil },
          aberration: { value: P.aberration }, exposition: { value: P.exposition } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: FRAGMENT, depthTest: false, depthWrite: false
      }));
      ecran.add(quad);
      window.addEventListener('resize', dimensionner);
    },

    appliquerOptions: function (o) {
      actif = o.qualite === 'haute';
      calme = !!o.reduireFlashs;
      if (quad) quad.material.uniforms.aberration.value = P.aberration * (calme ? 0.4 : 1);
      dimensionner();
    },

    estActif: function () { return actif && !!cible; },

    /** Rend la vue du joueur avec post-traitement ; false en qualité basse. */
    rendre: function () {
      if (!actif || !cible) return false;
      var r = SM.scene.renderer;
      r.getDrawingBufferSize(taille);
      if (taille.x !== cible.width || taille.y !== cible.height) cible.setSize(taille.x, taille.y);
      r.setRenderTarget(cible);
      r.render(SM.scene.scene, SM.scene.camera);
      r.setRenderTarget(null);
      r.render(ecran, ortho);
      return true;
    },

    update: function () {}
  };
})();
