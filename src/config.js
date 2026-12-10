'use strict';
/* Station Minuit — tous les réglages du jeu. Seul fichier à déclarer un global : SM. */
var SM = {};

SM.config = {
  version: '0.4.0',
  sauvegarde: { cle: 'station-minuit.v1' },
  nuit: {
    dureeSecondes: 360,   // durée réelle d'une nuit (minuit → 6 h)
    heureDebut: 0,
    heureFin: 6,
    nombre: 5             // nuits jouables
  },
  energie: {
    depart: 100,          // pourcentage
    // Consommation en % par seconde (une nuit dure nuit.dureeSecondes).
    conso: { base: 0.1, porte: 0.32, lumiere: 0.22, camera: 0.15 },
    barres: 5,            // barres d'usage affichées (1 = consommation de base)
    // À 0 % : noir, portes ouvertes, tension aléatoire, puis l'attaque (sauf si 6 h arrive).
    panne: { tensionMin: 10, tensionMax: 20 }
  },
  defense: {
    touches: { porteGauche: 'a', porteDroite: 'e', lumiereGauche: 'q', lumiereDroite: 'd' },
    rideau: { vitesse: 1.3, bloqueA: 0.95 },   // fraction/s ; fermé au-delà de bloqueA
    // Lampe de porte : réutilise la lumière de l'enseigne la nuit (budget de 4 lumières).
    lampe: { couleur: 0xfff0c8, intensite: 14, distance: 6.5,
      gauche: [6.9, 2.15, -9.5], droite: [-6.9, 2.15, -6.7] },
    // Panneaux de commande : position, rotation y (face au joueur), hors des lignes de vue des portes.
    panneaux: { gauche: [2.45, 1.2, -9.25, -1.94], droite: [-2.3, 1.2, -10.35, 1.59] }
  },
  // Le Pompiste : vient à une porte, y reste, attaque si elle est ouverte à la fin du délai.
  ai: {
    premiereVisite: [16, 28],   // secondes
    intervalle: [9, 20],        // entre deux visites
    presence: [7, 11],          // temps à la porte
    facteurNuit: 0.85,          // × intervalle et présence à chaque nuit suivante
    presenceMin: 3.5,
    attaque: 1.6,               // durée du sursaut avant l'écran de fin
    positions: { gauche: [8.4, -9.5, -1.5708], droite: [-8.7, -6.7, 1.5708] } // x, z, rotation y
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
  audio: { pluie: 0.22, bourdon: 0.07, gresillement: 0.012, clic: 0.06, rideau: 0.22, alerte: 0.3,
    cri: 0.55, coup: 0.6, pas: 0.25, coeur: 0.4 },
  debug: false
};
