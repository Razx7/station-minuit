---
name: sm-interface
description: Interface de Station Minuit — écrans titre et fin, HUD, boutons tactiles, styles CSS, accessibilité et responsive bureau/mobile.
---

# Interface Station Minuit

- DOM dans `index.html`, styles dans `style.css`, logique dans `src/ui.js` (`SM.ui`).
- Textes en français. Ton sobre et inquiétant ; police monospace.
- Masquer/afficher avec la classe `.cache`, jamais en style inline.
- Cibles tactiles ≥ 48 px, `env(safe-area-inset-*)`, pas de survol indispensable.
- Le HUD ne capte pas les clics (`pointer-events: none`) sauf contrôles dédiés.
- Respecter `prefers-reduced-motion`.
- Après changement CSS/JS : `tools/bump-version.sh` puis `node tools/check.js --captures`.
