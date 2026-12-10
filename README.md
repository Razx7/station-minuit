# Station Minuit

Jeu d'horreur en 3D dans le navigateur. Vous êtes seul de garde dans une station-service
isolée, de minuit à 6 h. Surveillez les caméras, gérez l'énergie, fermez les bonnes portes
au bon moment… et tenez jusqu'à l'aube.

Univers 100 % original : modèles en géométries Three.js, textures dessinées sur canvas,
sons synthétisés en Web Audio. Aucun asset externe, aucune ressource distante.

**Jouer en ligne :** https://razx7.github.io/station-minuit/

> État actuel : squelette (écran titre, boucle de nuit, HUD, sauvegarde). Le décor 3D,
> les caméras, les portes et les présences arrivent dans les prochaines étapes.

## Comment jouer

- En ligne : ouvrez le lien GitHub Pages ci-dessus.
- En local : ouvrez simplement `index.html` dans un navigateur récent (fonctionne en
  `file://`, sans serveur, sans build, sans npm).

Survivez de 0 h 00 à 6 h 00. Si l'énergie tombe à 0 %, la nuit est perdue. Chaque nuit
réussie débloque la suivante (progression sauvegardée dans le navigateur).

## Commandes

| Action                | Bureau            | Mobile          |
|-----------------------|-------------------|-----------------|
| Commencer la nuit     | clic sur le bouton | toucher le bouton |
| Caméras, portes, lampe | *à venir*         | *à venir*       |

## Structure

```
index.html          page unique, charge les scripts dans l'ordre
style.css           interface (écrans, HUD)
vendor/three.min.js Three.js r160 (licence : vendor/three.LICENSE)
src/config.js       tous les réglages ; déclare le seul global : SM
src/state.js        état de la partie (SM.state)
src/save.js         sauvegarde localStorage (SM.save)
src/loop.js         démarrage, boucle, déroulement d'une nuit (SM.loop)
src/ui.js           écrans titre/fin et HUD (SM.ui)
src/scene.js        renderer, scène, caméra du joueur (SM.scene)
src/models.js       modèles 3D procéduraux (SM.models)
src/lights.js       éclairage (SM.lights)
src/doors.js        portes (SM.doors)
src/cameras.js      caméras de surveillance (SM.cameras)
src/power.js        énergie (SM.power)
src/ai.js           présences nocturnes (SM.ai)
src/audio.js        sons Web Audio (SM.audio)
tools/check.js      vérification Playwright bureau + mobile
tools/map.sh        carte des fonctions d'un fichier
tools/bump-version.sh  incrémente le ?v= anti-cache d'index.html
```

Chaque module expose `init()` et `update(dt)` ; `src/loop.js` les appelle dans l'ordre.

## Réglages

Tout est dans `src/config.js` : durée d'une nuit (`nuit.dureeSecondes`), nombre de nuits,
énergie de départ et consommation par équipement, rendu (champ de vision, brouillard,
résolution max), volume audio, clé de sauvegarde.

## Vérifier

```bash
node tools/check.js
```

Option `--captures` : enregistre des PNG dans `captures/` (ignoré par git).
Option `--duree=5000` : observe la nuit plus longtemps (en ms).

## Publication

1. Après toute modification de CSS/JS : `tools/bump-version.sh` (évite le cache navigateur).
2. `node tools/check.js` doit afficher `OK`.
3. Commit et push sur `main`.
4. GitHub Pages (Settings → Pages → *Deploy from a branch* → `main` / racine) publie le jeu.

## Licence

Code sous licence MIT (voir `LICENSE`). Three.js est distribué sous licence MIT par ses
auteurs (`vendor/three.LICENSE`).
