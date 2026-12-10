'use strict';
/* Station Minuit — tous les réglages du jeu. Seul fichier à déclarer un global : SM. */
var SM = {};

SM.config = {
  version: '0.2.0',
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
