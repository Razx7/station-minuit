---
name: sm-gameplay
description: Modifier les règles de Station Minuit — déroulement d'une nuit, énergie, portes, caméras, IA des présences, difficulté, sauvegarde. À utiliser pour tout changement de mécanique.
---

# Gameplay Station Minuit

- Fichiers : `src/state.js` (état), `src/loop.js` (horloge, fin de nuit), `src/power.js`,
  `src/doors.js`, `src/cameras.js`, `src/ai.js`, `src/save.js`.
- Toute valeur réglable va dans `src/config.js` (durées, consommations, difficulté par nuit).
- L'état vit dans `SM.state` ; les modules le lisent/modifient dans `update(dt)`. Pas de
  `setTimeout` pour la logique : tout passe par `dt` (pause et vitesse cohérentes).
- Fin de nuit : uniquement via `SM.loop.finNuit(victoire)`.
- Difficulté croissante par nuit (`SM.state.nuit`), toujours gagnable.
- Après changement : `node tools/check.js` (et `--duree=` plus long si besoin).
