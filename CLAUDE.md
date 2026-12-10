# Station Minuit — consignes

Jeu d'horreur 3D (survie à la caméra, station-service, de nuit). **Français partout**
(jeu, commentaires, docs, réponses). Réponses concises.

## Fichiers
- `src/config.js` : tous les réglages + seul global `SM`. Rien de « magique » ailleurs.
- `state.js` état · `save.js` localStorage · `loop.js` démarrage/boucle/nuit · `ui.js` DOM.
- `scene.js` renderer/caméra · `models.js` géométries · `lights.js` · `doors.js` ·
  `cameras.js` · `power.js` · `ai.js` · `audio.js` (Web Audio).
- `tools/check.js` test Playwright · `tools/map.sh` carte · `tools/bump-version.sh` ?v=.

## Méthode
1. Localiser : `tools/map.sh fichier [motif]`, `grep -n`.
2. Lire seulement la plage utile (hook : lecture intégrale refusée > 12 Ko, vendor/ compris).
3. Modifier de façon ciblée (Edit), sans réécrire un fichier entier.
4. Tester : `node tools/check.js` (ajouter `--captures` pour voir), puis `tools/bump-version.sh`.

## Invariants
- HTML/CSS/JS pur, scripts classiques (pas de modules ES), marche en `file://` et Pages.
- Seule dépendance : `vendor/three.min.js` (r160). Ne jamais lire ni modifier ce fichier.
- Aucun asset externe ni requête distante : géométries, textures canvas, sons synthétisés.
- Chaque fichier : `'use strict'`, IIFE, expose un seul `SM.<module>` avec `init()` et
  `update(dt)`. Aucun nouveau global. Moins de 12 Ko par fichier si possible.
- Nouveau script : l'ajouter dans `index.html` (avant `loop.js`) et dans `ordre` de loop.js.
- Univers 100 % original : aucun nom, personnage, son ou visuel d'un jeu existant.
- Bureau et mobile (tactile) toujours jouables.

## Skills
`sm-gameplay`, `sm-3d`, `sm-interface`, `sm-verifier` (dans `.claude/skills/`).
