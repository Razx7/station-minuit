# Station Minuit

Jeu d'horreur en 3D dans le navigateur. Vous êtes seul de garde dans une station-service
isolée, de minuit à 6 h. Surveillez les caméras, gérez l'énergie, fermez les bonnes portes
au bon moment… et tenez jusqu'à l'aube.

Univers 100 % original : modèles en géométries Three.js, textures dessinées sur canvas,
sons synthétisés en Web Audio. Aucun asset externe, aucune ressource distante.

**Jouer en ligne :** https://razx7.github.io/station-minuit/

> État actuel (v0.3.0) : menu principal sur fond 3D (la station vue de la route, de nuit,
> sous la pluie), options, avertissement, pause, et l'intérieur de la boutique en vue
> assise : comptoir, caisse, écran de surveillance, rayons, frigo éclairé, ventilateur,
> horloge à l'heure du jeu, couloir de la réserve à gauche, porte du parking à droite.
> Les caméras, les portes et les présences arrivent dans les prochaines étapes.

## Comment jouer

- En ligne : ouvrez le lien GitHub Pages ci-dessus.
- En local : ouvrez simplement `index.html` dans un navigateur récent (fonctionne en
  `file://`, sans serveur, sans build, sans npm).

Au premier lancement, un avertissement signale les sursauts, les sons forts et les
lumières qui clignotent. Survivez de 0 h 00 à 6 h 00. Si l'énergie tombe à 0 %, la nuit est perdue. Chaque nuit
réussie débloque la suivante (progression sauvegardée dans le navigateur).

## Commandes

| Action                   | Souris / clavier                      | Tactile                 |
|--------------------------|---------------------------------------|-------------------------|
| Choisir dans un menu     | clic, ou flèches haut/bas puis Entrée | toucher                 |
| Régler un curseur        | glisser, ou flèches gauche/droite     | glisser                 |
| Revenir en arrière       | Échap ou « Retour »                   | « Retour »              |
| Pause / reprendre        | Échap                                 | bouton ❚❚ en haut à droite |
| Regarder à gauche/droite | approcher la souris d'un bord, ou flèches gauche/droite (ou Q/D) | glisser du doigt |
| Caméras, portes, lampe   | *à venir*                             | *à venir*               |

Assis derrière le comptoir, le regard tourne de 75° de chaque côté (150° au total) ;
la hauteur de la souris incline légèrement la vue. La vitesse suit la sensibilité du regard.

La nuit se met aussi en pause quand l'onglet passe en arrière-plan.

## Menu principal

- **Nouvelle nuit** : repart de la nuit 1 (efface la progression).
- **Continuer** : reprend à la dernière nuit atteinte ; grisé tant qu'aucune partie n'existe.
- **Comment jouer**, **Crédits**.
- **Options** : volume général, musique, effets, sensibilité du regard, qualité
  (basse/haute : résolution et densité de pluie), réduire les flashs et les secousses
  (néons fixes, caméra du menu presque immobile). Tout est enregistré immédiatement.

## Structure

```
index.html          page unique, charge les scripts dans l'ordre
style.css           interface (écrans, HUD)
vendor/three.min.js Three.js r160 (licence : vendor/three.LICENSE)
src/config.js       tous les réglages ; déclare le seul global : SM
src/state.js        état de la partie (SM.state)
src/save.js         progression, localStorage (SM.save)
src/options.js      préférences du joueur, localStorage (SM.options)
src/loop.js         démarrage, boucle, déroulement d'une nuit (SM.loop)
src/ui.js           pile d'écrans, navigation clavier, Échap, HUD (SM.ui)
src/menu.js         titre néon, actions des menus, formulaire d'options (SM.menu)
src/scene.js        renderer, scène, caméra, brouillard (SM.scene)
src/textures.js     textures canvas (carrelage, métal, affiches…), cube partagé (SM.textures)
src/models.js       extérieur : route, auvent, pompes, enseigne, parking (SM.models)
src/interior.js     intérieur de la boutique et couloir de la réserve (SM.interior)
src/lights.js       éclairage, tube qui grésille (SM.lights)
src/weather.js      pluie (SM.weather)
src/view.js         regard assis à la première personne (SM.view)
src/fx.js           grain et vignettage, en calque CSS (SM.fx)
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
Un module qui dépend des préférences ajoute `appliquerOptions(valeurs)`, appelé par
`SM.options` à chaque changement.

## Réglages

Tout est dans `src/config.js` : durée d'une nuit (`nuit.dureeSecondes`), nombre de nuits,
énergie de départ et consommation par équipement, rendu (champ de vision, brouillard,
résolution max), caméra du menu (`menu`), pluie (`pluie`), grésillement des néons (`neon`),
intérieur (`interieur` : position assise, champ de vision, angle maximal, vitesses du regard,
brouillard, ventilateur, taille des ombres), grain et vignettage (`fx`),
préférences par défaut (`options.defaut`), niveaux des sons (`audio`), clés de sauvegarde.

Deux entrées localStorage : `station-minuit.v1` (progression) et
`station-minuit.options.v1` (préférences). Les effacer remet le jeu à neuf.

## Performances

Objectif : 60 images/s sur un téléphone moyen.

- 4 lumières dynamiques au plus (auvent, néon de la boutique, enseigne, lampadaire) et une
  lumière d'ambiance ; `tools/check.js` le vérifie.
- Ombres seulement en qualité haute (le néon de la boutique, carte de 1024 px) ; la qualité
  basse, par défaut sur écran tactile, coupe aussi la résolution à 1× et réduit la pluie.
- Un seul cube unité partagé pour les boîtes du décor, produits des rayons en une seule
  instance (`InstancedMesh`), matériaux Lambert réutilisés.
- Grain et vignettage en CSS : aucune passe de rendu supplémentaire.
- Environ 100 à 150 appels de dessin et 3 000 triangles par image (mesurés par le test).

## Vérifier

```bash
node tools/check.js
```

Le test parcourt, en bureau puis en mobile : menu (Continuer grisé, néon qui grésille),
options sauvegardées, aide, crédits, navigation clavier, avertissement, nuit (budget de
lumières, ombres selon la qualité), regard jusqu'aux butées de ±75° (souris ou glisser),
pause et reprise, puis rechargement (Continuer actif, options conservées).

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
