'use strict';
/* Grain et vignettage : calque CSS au-dessus du canvas (aucune passe de rendu supplémentaire). */
(function () {
  var F = SM.config.fx;
  var calme = false;

  function grain() {
    var c = document.createElement('canvas'), n = 128;
    c.width = c.height = n;
    var g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.random() * 255;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = Math.random() * 255;
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  SM.fx = {
    init: function () {
      var r = document.documentElement.style;
      r.setProperty('--grain-image', 'url(' + grain() + ')');
      r.setProperty('--vignette', F.vignette);
    },

    /** Éclair rouge de l'attaque (supprimé si « réduire les flashs »). */
    flash: function () {
      if (!calme) document.getElementById('fx').classList.add('flash');
    },

    appliquerOptions: function (o) {
      calme = !!o.reduireFlashs;
      document.documentElement.style.setProperty('--grain-opacite', o.qualite === 'haute' ? F.grain : F.grainBas);
    },

    update: function () {
      // Vignettage plus marqué pendant la nuit.
      var nuit = SM.state.phase !== 'titre';
      if (document.body.classList.contains('en-nuit') !== nuit) document.body.classList.toggle('en-nuit', nuit);
      if (!SM.state.attaque) document.getElementById('fx').classList.remove('flash');
    }
  };
})();
