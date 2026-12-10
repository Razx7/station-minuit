---
name: sm-3d
description: Travail 3D de Station Minuit avec Three.js r160 — décor de la station-service, modèles procéduraux, lumières, textures canvas, rendu des caméras, performances mobile.
---

# 3D Station Minuit

- `src/scene.js` : renderer, scène, caméra joueur. `src/models.js` : géométries.
  `src/lights.js` : éclairage. `src/cameras.js` : vues de surveillance.
- Three.js r160 en global `THREE` (build UMD). Ne pas lire `vendor/three.min.js` ; consulter
  la documentation r160 de mémoire (API stable : BoxGeometry, MeshStandardMaterial…).
- Aucun modèle ni image tiers : géométries combinées en `THREE.Group`, textures dessinées
  sur `<canvas>` puis `THREE.CanvasTexture`.
- Modèles organiques (personnages) : script Blender `tools/blender/<nom>.py` (module `bpy`),
  export par `export_sm.py` vers `src/modeles/<nom>.js`, décodé par `SM.models.maillage(d)`.
  Ne jamais lire ni éditer à la main le fichier généré ; regarder un rendu (Playwright).
- Ambiance : très sombre, brouillard (`config.rendu.brouillard`), néons qui grésillent.
- Mobile : peu de lumières dynamiques, ombres limitées, réutiliser géométries et matériaux,
  `pixelRatioMax` dans config.
- Vérifier visuellement : `node tools/check.js --captures`, puis lire `captures/*.png`.
