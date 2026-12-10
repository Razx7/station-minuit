'use strict';
/* Textures dessinées sur canvas (aucune image externe) et cube unité partagé. */
(function () {
  function canvas(l, h, dessin) {
    var c = document.createElement('canvas');
    c.width = l; c.height = h;
    dessin(c.getContext('2d'), l, h);
    return c;
  }

  /** Texture Three.js depuis un dessin ; repX/repY pour la répéter. */
  function texture(l, h, dessin, repX, repY) {
    var tx = new THREE.CanvasTexture(canvas(l, h, dessin));
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    if (repX) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repX, repY || repX); }
    return tx;
  }

  function bruit(g, l, h, n, couleurs, taille) {
    for (var i = 0; i < n; i++) {
      var t = (taille || 3) * Math.random() + 1;
      g.fillStyle = couleurs[i % couleurs.length];
      g.fillRect(Math.random() * l, Math.random() * h, t, t);
    }
  }

  function taches(g, l, h, n, couleur, rayon) {
    for (var i = 0; i < n; i++) {
      var x = Math.random() * l, y = Math.random() * h, r = rayon * (0.4 + Math.random());
      var d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, couleur); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  var dessins = {
    carrelage: function (g, l, h) {
      var n = 4, c = l / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? '#8c8a7c' : '#b3ae98';
        g.fillRect(i * c, j * c, c, c);
      }
      bruit(g, l, h, 1800, ['rgba(40,35,25,.25)', 'rgba(255,250,230,.12)']);
      taches(g, l, h, 6, 'rgba(45,38,25,.45)', 40);
      g.strokeStyle = '#3b3a33'; g.lineWidth = 3;
      for (var k = 0; k <= n; k++) {
        g.beginPath(); g.moveTo(k * c, 0); g.lineTo(k * c, h); g.stroke();
        g.beginPath(); g.moveTo(0, k * c); g.lineTo(l, k * c); g.stroke();
      }
    },
    peinture: function (g, l, h) {
      g.fillStyle = '#7d8a78'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 900, ['rgba(30,40,30,.15)', 'rgba(220,230,210,.08)']);
      var d = g.createLinearGradient(0, h * 0.55, 0, h);
      d.addColorStop(0, 'rgba(40,35,20,0)'); d.addColorStop(1, 'rgba(40,35,20,.55)');
      g.fillStyle = d; g.fillRect(0, 0, l, h);
      taches(g, l, h, 5, 'rgba(50,60,35,.35)', 30);
      g.fillStyle = '#4a4f45'; g.fillRect(0, h - 10, l, 10);             // plinthe
    },
    plafond: function (g, l, h) {
      g.fillStyle = '#a4a493'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 1200, ['rgba(60,60,40,.2)', 'rgba(255,255,240,.1)'], 2);
      taches(g, l, h, 3, 'rgba(110,85,40,.5)', 45);                     // infiltrations
      g.strokeStyle = '#5e5f55'; g.lineWidth = 4; g.strokeRect(0, 0, l, h);
    },
    metal: function (g, l, h) {
      g.fillStyle = '#6e7274'; g.fillRect(0, 0, l, h);
      for (var y = 0; y < h; y++) {
        g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * 0.08) + ')';
        g.fillRect(0, y, l, 1);
      }
      taches(g, l, h, 4, 'rgba(60,40,20,.35)', 25);
    },
    bardage: function (g, l, h) {
      g.fillStyle = '#5b5f5a'; g.fillRect(0, 0, l, h);
      for (var x = 0; x < l; x += 16) { g.fillStyle = '#4a4e4a'; g.fillRect(x, 0, 2, h); }
      var d = g.createLinearGradient(0, h * 0.5, 0, h);
      d.addColorStop(0, 'rgba(30,25,20,0)'); d.addColorStop(1, 'rgba(30,25,20,.7)');
      g.fillStyle = d; g.fillRect(0, 0, l, h);
    },
    asphalte: function (g, l, h) {
      g.fillStyle = '#16181b'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 2200, ['#1f2226', '#0e1012', '#25292e']);
    },
    beton: function (g, l, h) {
      g.fillStyle = '#2a2b2c'; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 1500, ['#323335', '#222324']);
      g.strokeStyle = '#1b1c1d'; g.lineWidth = 2; g.strokeRect(0, 0, l, h);
      g.fillStyle = 'rgba(10,10,12,.5)';
      g.beginPath(); g.ellipse(160, 120, 60, 25, 0.3, 0, 7); g.fill();     // tache d'huile
    },
    // Vitre : traînées de pluie et gouttes, presque transparentes.
    vitre: function (g, l, h) {
      g.clearRect(0, 0, l, h);
      g.fillStyle = 'rgba(150,175,185,.07)'; g.fillRect(0, 0, l, h);
      for (var i = 0; i < 60; i++) {
        var x = Math.random() * l, y = Math.random() * h, lg = 6 + Math.random() * 40;
        g.fillStyle = 'rgba(200,220,230,' + (0.04 + Math.random() * 0.08) + ')';
        g.fillRect(x, y, 1, lg);
        g.beginPath(); g.arc(x + 0.5, y + lg, 1.3, 0, 7); g.fill();
      }
    },
    frigo: function (g, l, h) {
      g.fillStyle = '#d8eef5'; g.fillRect(0, 0, l, h);                  // éclairage froid
      var cols = ['#c22', '#2a6', '#e8c040', '#358', '#e60', '#eee'];
      for (var r = 1; r <= 5; r++) {
        var y = r * 50;
        g.fillStyle = '#8a9aa0'; g.fillRect(0, y, l, 4);                    // clayettes
        for (var i = 0; i < 9; i++) {
          var hb = 22 + (i % 3) * 5;                                       // bouteilles debout
          g.fillStyle = cols[(i + r * 2) % cols.length];
          g.fillRect(6 + i * 13.5, y - hb, 9, hb);
        }
      }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(8, 0, 6, h);       // reflet sur la porte
    },
    horloge: function (g, l, h) {
      g.fillStyle = '#e6e1d0'; g.beginPath(); g.arc(l / 2, h / 2, l / 2 - 2, 0, 7); g.fill();
      g.strokeStyle = '#222'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#222';
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * Math.PI * 2;
        g.fillRect(l / 2 + Math.sin(a) * 50 - 3, h / 2 - Math.cos(a) * 50 - 3, 6, 6);
      }
      taches(g, l, h, 2, 'rgba(120,100,50,.3)', 30);
    },
    caisse: function (g, l, h) {
      g.fillStyle = '#1a1c1a'; g.fillRect(0, 0, l, h);
      for (var i = 0; i < 16; i++) {
        g.fillStyle = i % 4 === 3 ? '#8a3a2a' : '#5d625c';
        g.fillRect(6 + (i % 4) * 30, 6 + Math.floor(i / 4) * 28, 24, 22);
      }
    },
    afficheur: function (g, l) {
      g.fillStyle = '#06140c'; g.fillRect(0, 0, l, 64);
      g.fillStyle = '#4dff9a'; g.font = 'bold 26px monospace'; g.textAlign = 'right';
      g.fillText('0,00', l - 10, 42);
    },
    lueur: function (g, l, h) {
      var d = g.createLinearGradient(0, 0, l, 0);
      d.addColorStop(0, 'rgba(170,215,235,.5)'); d.addColorStop(1, 'rgba(170,215,235,0)');
      g.fillStyle = d; g.fillRect(0, 0, l, h);
    },
    rideau: function (g, l, h) {                                       // tôle ondulée
      var d = g.createLinearGradient(0, 0, 0, h);
      d.addColorStop(0, '#8c9093'); d.addColorStop(0.5, '#4c5154'); d.addColorStop(1, '#a3a7a9');
      g.fillStyle = d; g.fillRect(0, 0, l, h);
      bruit(g, l, h, 120, ['rgba(90,60,30,.35)', 'rgba(0,0,0,.2)'], 2);   // rouille
    },
    porteReserve: function (g, l, h) {
      g.fillStyle = '#4c4a42'; g.fillRect(0, 0, l, h);
      taches(g, l, h, 6, 'rgba(20,15,10,.5)', 30);
      g.fillStyle = '#d9d4c7'; g.fillRect(l * 0.2, h * 0.2, l * 0.6, h * 0.12);
      g.fillStyle = '#2a2a2a'; g.font = 'bold 22px monospace'; g.textAlign = 'center';
      g.fillText('RÉSERVE', l / 2, h * 0.2 + 22);
      g.fillStyle = '#8a8a80'; g.fillRect(l * 0.78, h * 0.5, 14, 6);      // poignée
    }
  };

  /** Affiches inventées : [titre, sous-titre, fond, encre]. */
  var affiches = [
    ['CAFÉ', 'chaud 24 h/24 — 1,20 €', '#3b2416', '#f0d9a0'],
    ['KRAKK', 'chips goût fumée', '#c43a1a', '#ffe14d'],
    ['DISPARUE', 'Avez-vous vu Léonie ?', '#e8e4d8', '#1a1a1a'],
    ['LOTO LUNE', 'tirage chaque nuit', '#1a2a5a', '#e8e0b0']
  ];

  function dessinAffiche(a) {
    return function (g, l, h) {
      g.fillStyle = a[2]; g.fillRect(0, 0, l, h);
      g.fillStyle = a[3]; g.textAlign = 'center';
      g.font = 'bold 30px sans-serif'; g.fillText(a[0], l / 2, 48);
      if (a[0] === 'DISPARUE') {                                         // silhouette sans visage
        g.fillStyle = '#777'; g.fillRect(l * 0.25, 62, l * 0.5, 70);
        g.fillStyle = '#444'; g.beginPath(); g.arc(l / 2, 92, 20, 0, 7); g.fill();
        g.fillStyle = a[3];
      } else {
        g.beginPath(); g.arc(l / 2, 100, 32, 0, 7); g.fill();
        g.fillStyle = a[2]; g.beginPath(); g.arc(l / 2 + 10, 92, 26, 0, 7); g.fill();
        g.fillStyle = a[3];
      }
      g.font = '13px sans-serif'; g.fillText(a[1], l / 2, 160);
      taches(g, l, h, 3, 'rgba(90,70,30,.35)', 30);                       // papier jauni
    };
  }

  SM.textures = {
    cube: null,
    texture: texture,
    canvas: canvas,
    bruit: bruit,

    init: function () {
      if (typeof THREE === 'undefined') return;
      this.cube = new THREE.BoxGeometry(1, 1, 1);
    },

    /** Texture nommée (voir dessins) ; répétition facultative. */
    get: function (nom, taille, repX, repY) {
      var t = taille || [256, 256];
      return texture(t[0], t[1], dessins[nom], repX, repY);
    },

    /** Étiquette de bouton : texte centré sur fond uni. */
    etiquette: function (texte, fond, encre) {
      return texture(128, 64, function (g, l, h) {
        g.fillStyle = fond; g.fillRect(0, 0, l, h);
        g.fillStyle = encre; g.font = 'bold 22px monospace'; g.textAlign = 'center';
        g.fillText(texte, l / 2, h / 2 + 8);
      });
    },

    affiche: function (i) { return texture(128, 180, dessinAffiche(affiches[i % affiches.length])); },
    nombreAffiches: affiches.length,

    update: function () {}
  };
})();
