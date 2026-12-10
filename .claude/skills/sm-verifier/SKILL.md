---
name: sm-verifier
description: Vérifier Station Minuit avant commit — test Playwright bureau et mobile, erreurs console, captures, invariants du projet.
---

# Vérification Station Minuit

1. `node tools/check.js` → doit finir par `OK : aucune erreur.` (code 0).
2. Changement visuel : `node tools/check.js --captures`, regarder `captures/*.png`.
3. Contrôles rapides :
   - `wc -c src/*.js` : chaque fichier < 12 Ko si possible.
   - `grep -L "'use strict'" src/*.js` : doit être vide.
   - Aucune URL distante : `grep -nE "https?://" index.html src/*.js style.css`.
   - Pas de nouveau global : seul `config.js` déclare `var SM`.
4. `tools/bump-version.sh` si CSS/JS modifiés.
5. Échec : lire le message, corriger la cause, relancer. Ne jamais masquer une erreur
   en l'ajoutant à la liste `ignorer` de check.js sans raison documentée.
