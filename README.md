# Station Minuit

Jeu d'horreur en 3D dans le navigateur. Vous êtes seul de garde dans une station-service
isolée, de minuit à 6 h. Surveillez les caméras, gérez l'énergie, fermez les bonnes portes
au bon moment… et tenez jusqu'à l'aube.

Univers 100 % original : décor en géométries Three.js, personnages modélisés dans Blender
par nos propres scripts, textures dessinées sur canvas, sons synthétisés en Web Audio.
Aucune ressource distante, aucun asset tiers.

**Jouer en ligne :** https://razx7.github.io/station-minuit/

> État actuel (v0.4.0) : menu, options, intérieur en vue assise et système de défense
> (rideaux de fer, lumières de porte, énergie, panne) contre le Pompiste.
> Les caméras de surveillance arrivent dans une prochaine étape.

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
| Regarder à gauche/droite | approcher la souris d'un bord, ou flèches gauche/droite | glisser du doigt |
| Rideau gauche / droit    | A / E, ou clic sur PORTE du panneau   | bouton « Porte »        |
| Lumière gauche / droite  | maintenir Q / D, ou LUMIÈRE du panneau | maintenir « Lumière »  |
| Tablette de caméras      | Espace, ou bouton « Caméras »         | bouton « Caméras »      |
| Changer de caméra        | 1 à 5, ou clic sur le plan            | toucher le plan         |

Assis derrière le comptoir, le regard tourne de 75° de chaque côté (150° au total) ;
la hauteur de la souris incline légèrement la vue. La vitesse suit la sensibilité du regard.

La nuit se met aussi en pause quand l'onglet passe en arrière-plan.

## Défense

De chaque côté du comptoir, un panneau commande la porte de ce côté : le couloir de la
réserve à gauche, la porte du parking à droite.

- **LUMIÈRE** éclaire la porte tant qu'on la maintient. Le Pompiste n'est visible qu'ainsi ;
  une alerte retentit la première fois qu'on le voit à chaque visite.
- **PORTE** baisse ou remonte un rideau de fer (animation et bruit métallique).
- Le Pompiste reste quelques secondes à une porte : si le rideau est baissé à la fin, il
  cogne et repart ; sinon, il attaque. Ses visites s'accélèrent de nuit en nuit.
- **Énergie** : de 100 % à 0 %, consommation de base plus chaque rideau baissé, chaque
  lumière allumée et la caméra. Le HUD affiche le pourcentage et 5 barres d'usage.
- **À 0 %** : tout s'éteint, les rideaux remontent, 10 à 20 secondes de tension (battements
  de cœur), puis l'attaque, sauf si 6 h arrive avant.

## Tablette de surveillance

Cinq caméras : pompes, parking, rayons, réserve, toilettes. Un plan cliquable choisit la
caméra affichée. L'image est vert-gris, granuleuse, avec des lignes de balayage et un lent
balancement. Une coupure parasite la brouille à chaque changement de caméra et quand le
Pompiste change de pièce : il part des pompes ou des toilettes, passe d'une pièce à l'autre,
puis rejoint une porte (par la réserve à gauche, par le parking à droite).

Tablette ouverte, la caméra consomme de l'énergie et les panneaux de défense sont hors de
portée. La panne ferme la tablette. Seule la caméra affichée est rendue, en basse
définition (216 lignes en qualité basse, 360 en haute), et la vue assise n'est pas
recalculée pendant ce temps.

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
src/modeles/        maillages exportés de Blender (générés, ne pas modifier à la main)
src/state.js        état de la partie (SM.state)
src/save.js         progression, localStorage (SM.save)
src/options.js      préférences du joueur, localStorage (SM.options)
src/loop.js         démarrage, boucle, déroulement d'une nuit (SM.loop)
src/ui.js           pile d'écrans, navigation clavier, Échap, HUD (SM.ui)
src/menu.js         titre néon, actions des menus, formulaire d'options (SM.menu)
src/scene.js        renderer, scène, caméra, brouillard (SM.scene)
src/textures.js     textures canvas (carrelage, métal, affiches…), cube partagé (SM.textures)
src/models.js       extérieur : route, auvent, pompes, enseigne, parking, toilettes (SM.models)
src/interior.js     intérieur de la boutique et couloir de la réserve (SM.interior)
src/lights.js       éclairage, tube qui grésille (SM.lights)
src/weather.js      pluie (SM.weather)
src/view.js         regard assis à la première personne (SM.view)
src/fx.js           grain et vignettage, en calque CSS (SM.fx)
src/post.js         post-traitement en qualité haute : halo, étalonnage, aberration (SM.post)
src/cameras.js      tablette, 5 caméras, rendu basse définition et parasites (SM.cameras)
src/doors.js        rideaux, lampes, panneaux et commandes de défense (SM.doors)
src/power.js        énergie, barres d'usage, panne (SM.power)
src/monster.js      le Pompiste : squelette animé, sourire, apparition, sursaut (SM.monster)
src/ai.js           déplacements du Pompiste de pièce en pièce, alerte, attaque (SM.ai)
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
énergie (`energie` : départ, consommation par équipement, barres, durée de la tension en
panne), défense (`defense` : touches, vitesse des rideaux, lampe, position des panneaux),
le Pompiste (`ai` : délais, pièces et trajets, temps de présence, difficulté par nuit), tablette (`cameras` : positions, résolution, balancement, parasites), rendu (champ de vision, brouillard,
résolution max), caméra du menu (`menu`), pluie (`pluie`), grésillement des néons (`neon`),
intérieur (`interieur` : position assise, champ de vision, angle maximal, vitesses du regard,
brouillard, ventilateur, taille des ombres), grain et vignettage (`fx`),
préférences par défaut (`options.defaut`), niveaux des sons (`audio`), clés de sauvegarde.

Deux entrées localStorage : `station-minuit.v1` (progression) et
`station-minuit.options.v1` (préférences). Les effacer remet le jeu à neuf.

## Performances

Objectif : 60 images/s sur un téléphone moyen.

- 4 lumières dynamiques au plus (auvent, néon de la boutique, enseigne, lampadaire) et une
  lumière d'ambiance ; `tools/check.js` le vérifie. La nuit, la lumière de l'enseigne sert
  de lampe de porte (une seule porte éclairée à la fois, la gauche si les deux).
- Ombres seulement en qualité haute (le néon de la boutique, carte de 1024 px) ; la qualité
  basse, par défaut sur écran tactile, coupe aussi la résolution à 1× et réduit la pluie.
- Un seul cube unité partagé pour les boîtes du décor, produits des rayons en une seule
  instance (`InstancedMesh`), matériaux Lambert réutilisés.
- Grain et vignettage en CSS : aucune passe de rendu supplémentaire.
- Post-traitement en qualité haute seulement, en une seule passe : la vue est rendue dans
  une texture anticrénelée, le halo des lumières est lu dans ses niveaux de mipmap (pas de
  flou à calculer), puis épaule douce, étalonnage nuit et aberration chromatique (atténuée
  par « réduire les flashs »). En qualité basse, rendu direct.
- Forêt en une seule instance (`InstancedMesh`) qui ondule au vent.
- Le Pompiste n'est animé (os, morph) que lorsqu'il est visible.
- Environ 100 à 150 appels de dessin et 3 000 triangles par image (mesurés par le test).

## Modèles Blender

Le Pompiste est modélisé dans Blender, entièrement par script : `tools/blender/pompiste.py`
(outils communs dans `geo_sm.py`). C'est un groom décharné : corps en squelette + modificateur
Peau, subdivision et allègement ; avant-bras à nu (chair sèche, tendons), mains osseuses à
4 doigts noueux et griffes recourbées ; veste à col droit, boutons, badge, ceinture rouge,
basque, manches et bas de pantalon déchirés en dents de scie, trou sur la cage thoracique
(côtes en relief), bottes hautes. Tête séparée pour pivoter au cou : masque fendillé,
orbites creuses qui coulent, casquette ronde de groom. La bouche (lèvres retroussées,
gencives, commissures déchirées, 42 dents longues et inégales dont quelques-unes cassées) est posée sur
le visage par lancer de rayons ; une forme Blender (*shape key* « sourire ») l'élargit
jusqu'aux joues. En jeu, c'est une *morph target* : le sourire s'élargit lentement tant
qu'il attend à une porte, et s'ouvre en grand au sursaut (réglages : `monstre.sourire`
dans config.js). Saleté et sang séché sont des **couleurs par sommet** (attribut Blender
« couleur ») : aucune texture image.

Le script crée aussi une **armature Blender** (48 os : colonne, cou, bras, mains, 4 doigts
par main, jambes) et pondère chaque sommet selon sa distance aux os ; le `.blend` peut donc
être posé dans Blender. En jeu, c'est un `THREE.SkinnedMesh` animé par code :
- respiration du dos voûté, balancement, genoux qui ploient ;
- tête qui se tourne lentement vers celui qui le regarde — le joueur, ou la caméra de
  surveillance qui le filme — et tics nerveux soudains ;
- doigts griffus qui pianotent sans arrêt ;
- à la porte, plus le sourire s'élargit, plus son bras se tend vers vous, doigts qui font
  signe d'approcher ; la mâchoire claque par salves ;
- au sursaut : redressé, bras en avant, gueule qui claque en continu.

Les secousses (tics, tremblement) sont atténuées par « réduire les flashs et les secousses ». `tools/blender/export_sm.py` écrit le maillage dans
`src/modeles/pompiste.js` : positions, normales et couleurs quantifiées en base64, décodées par
`SM.models.maillage()`. Pas de chargeur glTF ni de fichier binaire à télécharger : le jeu
reste une page qui marche en `file://`. Environ 8 200 triangles, 8 matériaux.

```bash
pip install bpy                      # Blender en module Python (pas besoin de l'interface)
python3 tools/blender/pompiste.py    # régénère src/modeles/pompiste.js et pompiste.blend
```

`tools/blender/pompiste.blend` s'ouvre dans Blender pour regarder ou retoucher le modèle ;
pour garder les retouches, les reporter dans le script, qui fait foi.

Pour piloter Blender en direct depuis Claude Code (MCP Blender), voir
`docs/blender-mcp.md` : installation et prompts prêts à coller.

## Vérifier

```bash
node tools/check.js
```

Le test parcourt, en bureau puis en mobile : menu (Continuer grisé, néon qui grésille),
options sauvegardées, aide, crédits, navigation clavier, avertissement, nuit (budget de
lumières, ombres selon la qualité), regard jusqu'aux butées de ±75° (souris ou glisser),
pause et reprise, défense (rideaux au clavier, au toucher et au clic sur le panneau 3D,
consommation et barres, Pompiste invisible dans le noir puis visible avec alerte, repli
devant un rideau baissé, attaque devant une porte ouverte, panne, victoire à 6 h en panne), puis rechargement (Continuer actif, options conservées).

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
