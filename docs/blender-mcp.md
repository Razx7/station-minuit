# Travailler sur Station Minuit avec Claude Code + Blender (MCP)

Guide pour piloter Blender depuis Claude Code sur ton PC. Le skill
`.claude/skills/sm-blender/SKILL.md` contient toutes les règles techniques ; Claude Code
le charge tout seul, mais les prompts ci-dessous le rappellent quand même.

## 1. Installation (une fois)

1. Installer **Blender** (4.x ou plus récent) et **uv** (`pip install uv`, ou l'installeur
   officiel d'uv).
2. Installer un serveur MCP Blender. Le plus courant est `blender-mcp` (projet open source
   « blender-mcp » sur GitHub) : télécharger son `addon.py`, puis dans Blender
   *Édition › Préférences › Modules complémentaires › Installer depuis le disque*, et
   l'activer.
3. Dans Blender, panneau latéral (touche N) › onglet **BlenderMCP** › **Connect**.
   Décocher les intégrations d'assets externes (Poly Haven, Sketchfab, Hyper3D) : le jeu
   n'utilise aucun asset tiers.
4. Déclarer le serveur dans Claude Code, depuis le dossier du dépôt :
   ```bash
   claude mcp add blender -- uvx blender-mcp
   ```
5. Vérifier : lancer `claude`, taper `/mcp` → `blender` doit être connecté.

⚠ Ce MCP exécute du Python arbitraire dans Blender : ne l'utiliser qu'avec ce dépôt, et
enregistrer ton travail Blender avant de lancer un script du jeu (il vide la scène).

Vérifier les noms exacts des outils du MCP dans `/mcp` : en général une capture du
viewport, des infos sur la scène et un outil d'exécution de code Python.

## 2. Prompts prêts à coller

### Prompt de démarrage (à coller en premier à chaque session)

```
Tu travailles sur « Station Minuit », jeu d'horreur 3D en HTML/JS pur (Three.js r160),
dans ce dépôt. Lis CLAUDE.md, puis utilise les skills sm-blender, sm-3d et sm-verifier
(et sm-gameplay si une animation change le jeu). Réponds en français, concis.

Blender est connecté par le MCP « blender ». Règles :
- Le script tools/blender/<nom>.py fait foi : toute retouche gardée doit y finir, puis
  être régénérée (python3 tools/blender/<nom>.py, ou runpy.run_path dans Blender — ce
  script vide la scène). Ne jamais lire ni modifier src/modeles/*.js à la main.
- Aucun asset tiers (Poly Haven, Sketchfab, Hyper3D, images du web) : tout en géométrie
  et en code. Univers 100 % original.
- Budgets mobile du skill sm-blender (triangles, matériaux, InstancedMesh).
- Montre-moi des captures du viewport Blender ET du jeu (node tools/check.js --captures)
  avant de conclure. Commit et push quand c'est validé.

Commence par : exécuter tools/blender/pompiste.py dans Blender, me montrer le Pompiste
sous 4 angles (face, trois-quarts, profil, gros plan visage) en rendu Eevee, sur fond
sombre, avec un éclairage de nuit, et me dire ce que tu améliorerais.
```

### Retoucher le Pompiste

```
Skills : sm-blender, sm-3d, sm-verifier. Améliore le Pompiste dans
tools/blender/pompiste.py, sans changer les noms d'os ni la liste MATERIAUX :
- [décris ici : ex. mains plus osseuses avec phalanges marquées, uniforme déchiré,
  côtes visibles sous le tissu, casquette plus abîmée, plus de rides autour du sourire]
Garde ≤ 4 000 triangles au total. Vérifie en direct dans Blender (captures du viewport),
reporte tout dans le script, régénère, puis teste en jeu (check.js --captures : captures
pompiste, attaque, cam-parking). Montre avant/après.
```

### Nouvelle pose ou nouvelle animation

```
Skills : sm-blender, sm-gameplay, sm-verifier. Dans Blender, pose l'armature
« Squelette » du Pompiste pour essayer [ex. : griffer la vitre / ramper à quatre pattes /
tête retournée à 180°]. Montre-moi la pose en capture. Quand elle me plaît, traduis-la
en rotations d'os dans poser() de src/monster.js (os sans rotation au repos ; mêmes
noms), déclenchée [à quel moment du jeu], réglages dans config.js (monstre), atténuée
par « réduire les flashs et les secousses ». Ajoute un test dans tools/check.js.
```

### Modéliser les pompes à essence

```
Skills : sm-blender, sm-3d, sm-verifier. Crée tools/blender/pompes.py sur le modèle de
pompiste.py : une pompe à essence de station de nuit, vieillie, 100 % inventée (aucune
marque réelle) : corps arrondi, afficheur, pistolets et tuyaux, panneau de prix,
bosses et rouille. ≤ 800 triangles, 4 à 5 matériaux. Export vers src/modeles/pompe.js
(MATERIAUX cohérents avec models.js). Dans src/models.js, remplacer les 4 pompes en
boîtes (îlots x = ±2,6, z = 0,9 et 3,1 en Three) par un InstancedMesh par matériau,
garder les écrans (mat.ecran) visibles. Captures Blender + jeu (menu et nuit).
```

### Autres modèles du décor

```
Skills : sm-blender, sm-3d. Même méthode que pompes.py pour : [voiture du parking /
caisse enregistreuse / frigo / ventilateur / cuvette des toilettes]. Un script par
objet, budget ≤ 800 triangles, remplacement dans models.js ou interior.js sans changer
les positions ni l'éclairage (4 lumières max). Captures avant/après.
```

### Images promotionnelles (itch.io, Steam)

```
Skill : sm-blender. Ouvre une scène de rendu à part (ne touche pas aux scripts du jeu) :
importe le Pompiste avec runpy, puis compose 3 images en Cycles, 1920×1080 :
1) le Pompiste dans le couloir de la réserve, éclairé par une seule lampe ;
2) gros plan du sourire béant ; 3) silhouette devant la vitre sous la pluie.
Brouillard volumétrique, ambiance néon rouge et vert. Enregistre-les dans promo/ (ce
dossier n'est pas chargé par le jeu) et montre-les-moi.
```

## 3. Rappels

- Ne pas renommer les os ni réordonner `MATERIAUX` sans adapter `src/monster.js`.
- Formes (shape keys) : `value = 0` avant l'export.
- Après chaque modèle : `node tools/check.js`, `tools/bump-version.sh`, README, commit.
