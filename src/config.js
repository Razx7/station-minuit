'use strict';
/* Station Minuit — tous les réglages du jeu. Seul fichier à déclarer un global : SM. */
var SM = {};

SM.config = {
  version: '0.3.0',
  sauvegarde: { cle: 'station-minuit.v1' },
  nuit: {
    dureeSecondes: 360,   // durée réelle d'une nuit (minuit → 6 h)
    heureDebut: 0,
    heureFin: 6,
    nombre: 5             // nuits jouables
  },
  energie: {
    depart: 100,          // pourcentage
    conso: { base: 0.12, porte: 0.25, camera: 0.15, lampe: 0.2 } // % par seconde
  },
  rendu: {
    fond: 0x06080b,
    champVision: 55,
    portrait: 1.45,       // champ élargi sur écran vertical
    pixelRatioMax: 2,     // qualité haute ; la qualité basse force 1
    brouillard: { couleur: 0x06080b, proche: 8, loin: 52 }
  },
  // Caméra du menu : vue depuis la route, oscillation lente.
  menu: {
    position: [-3.5, 1.7, 19],
    cible: [1, 2.6, 0],
    amplitude: 0.9,       // mètres (réduite à 25 % si « réduire les secousses »)
    periode: 22           // secondes par aller-retour
  },
  // Intérieur : vue à la première personne, assis derrière le comptoir, face à la vitre.
  interieur: {
    siege: [0, 1.38, -10.25], // position des yeux (tabouret haut)
    champVision: 72,          // degrés (vertical)
    portrait: 1.4,            // facteur d'élargissement sur écran vertical
    lacetMax: 75,             // degrés de chaque côté : 150° au total
    tangageMax: 12,           // degrés, haut/bas selon la souris
    bord: 0.2,                // part de l'écran, de chaque côté, qui fait tourner le regard
    vitesse: 1.7,             // rad/s au bord de l'écran (× sensibilité)
    glisse: 2.6,              // rad par largeur d'écran glissée au doigt (× sensibilité)
    lissage: 8,               // réactivité du regard
    brouillard: { couleur: 0x040605, proche: 3, loin: 30 },
    ventilateur: 5.5,         // rad/s
    ombre: 1024               // taille de la carte d'ombre (qualité haute)
  },
  // Grain et vignettage (calque CSS, sans coût de rendu 3D).
  fx: { grain: 0.09, grainBas: 0.05, vignette: 0.85 },
  pluie: { gouttes: { basse: 450, haute: 1500 }, zone: 34, hauteur: 16, vitesse: 15, vent: 0.12 },
  // Néons : clignotement aléatoire (désactivé si « réduire les flashs »).
  neon: { pauseMin: 1.5, pauseMax: 5, extinctionLongue: 0.2 },
  options: {
    cle: 'station-minuit.options.v1',
    defaut: {
      volume: 80, musique: 60, effets: 80,   // 0 à 100
      sensibilite: 1,                        // 0,2 à 2
      qualite: 'haute',                      // 'basse' | 'haute' (basse par défaut au tactile)
      reduireFlashs: false,
      avertissementVu: false
    }
  },
  audio: { pluie: 0.22, bourdon: 0.07, gresillement: 0.012, clic: 0.06 },
  debug: false
};
