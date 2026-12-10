'use strict';
/* Station Minuit — tous les réglages du jeu. Seul fichier à déclarer un global : SM. */
var SM = {};

SM.config = {
  version: '0.1.0',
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
    fond: 0x000000,
    champVision: 70,
    pixelRatioMax: 2,
    brouillard: { couleur: 0x050403, proche: 2, loin: 18 }
  },
  audio: { volume: 0.6 },
  debug: false
};
