---
name: sm-blender
description: Modéliser, retoucher, animer ou rendre un modèle de Station Minuit dans Blender (script bpy ou MCP Blender en direct) et l'exporter vers le jeu — Pompiste, pompes, objets, poses, images promo.
---

# Blender pour Station Minuit

## Règle d'or : le script fait foi
- Chaque modèle = `tools/blender/<nom>.py` (bpy). Il construit tout, exporte
  `src/modeles/<nom>.js` et enregistre `tools/blender/<nom>.blend`.
- Le MCP Blender sert à **explorer, regarder, essayer** en direct. Toute retouche gardée
  doit finir **dans le script** ; une retouche faite seulement dans le `.blend` sera écrasée.
- Ne jamais lire ni éditer `src/modeles/*.js` (généré, gros, base64). Le régénérer.
- Univers 100 % original. **Aucun asset tiers** : pas de Poly Haven, Sketchfab, Hyper3D,
  bibliothèques ou images du web. Tout est construit par géométrie et code.

## Lancer un script
- Terminal (sans interface) : `pip install bpy` (une fois) puis
  `python3 tools/blender/pompiste.py`.
- Dans Blender via le MCP : `import runpy; runpy.run_path(r"<dépôt>/tools/blender/pompiste.py")`.
  ⚠ Le script **vide la scène ouverte** (purge à la main dans Blender : `read_factory_settings`
  désactiverait l'add-on MCP). Enregistrer avant tout travail non sauvegardé.

## Repère et échelle
- Mètres. Blender : Z en haut, le personnage regarde **−Y**. Export → Three : (x, z, −y),
  regard +Z. `export_sm.vers_three()` fait la conversion.
- Position du jeu (Three x, y, z) → Blender (x, −z, y). Ex. pompe en Three (2,6 ; 0 ; 0,9)
  → Blender (2,6 ; −0,9 ; 0).
- Boutique Three x∈[−7,5 ; 7,5], z∈[−11 ; −5] ; joueur assis (0 ; 1,38 ; −10,25).
- Pompiste : ~2,25 m, bassin à z 1,02, pivot de tête (cou) `COU`.

## Export (`tools/blender/export_sm.py`)
- `partie(obj, MATERIAUX, pivot, armature=None)` → maillage évalué (modificateurs
  appliqués), positions Int16 quantifiées + normales Int8 + indices Uint16, en base64.
- Groupes par matériau : la liste `MATERIAUX` (noms) doit correspondre aux matériaux créés
  côté JS (`monster.js` : tenue, peau, rouge, sombre, yeux, dents, gencive, chair).
- Couleurs par sommet : attribut de couleur « couleur » (coin ou sommet) → `c` (Uint8 RVB
  sRGB) ; les matériaux du jeu sont alors blancs avec `vertexColors: true`. Toute partie
  d'un maillage dont un matériau utilise les couleurs doit être peinte (sinon noir).
- Outils communs (`geo_sm.py`) : `anneau` (manchon déchiré), `tube`, `trait` (bande posée
  sur une surface), `peindre`, `marquer` (matériau + rôle de face).
- Formes (shape keys) → morph targets : **mettre `forme.value = 0`** (Blender 5 crée les
  clés à 1). Base exportée = forme de référence. Aucun modificateur sur un objet à formes.
- Armature : os exportés `[nom, parent, x, y, z]` (tête d'os, repos sans rotation),
  4 poids par sommet. Les **noms d'os** sont utilisés par `monster.js` : ne pas les
  renommer sans adapter `poser()` (racine, reins, dos, torse, cou, nuque, clavicule_/bras_/
  avantbras_/main_/doigt{0-3}{1-3}_ + g|d, hanche_/cuisse_/tibia_/pied_/orteils_ + g|d).
- Moins de 65 536 sommets par partie (indices 16 bits).
- Décodage en jeu : `SM.models.maillage(d)` (BufferGeometry, morphs, skin).
- Nouveau modèle : ajouter `<script src="src/modeles/<nom>.js?v=N">` dans `index.html`
  **avant** `models.js`, puis l'utiliser dans le module concerné.

## Budgets (mobile, 60 i/s)
- Personnage ≤ ~9 000 triangles (Pompiste : ~8 200) (décimer : modificateur DECIMATE). Objet de décor ≤ ~800.
  Objet répété (pompes ×4, arbres…) : une géométrie + `InstancedMesh`.
- Peu de matériaux (chaque groupe = un appel de dessin). Couleurs unies Lambert ;
  pas de textures images (canvas côté JS si besoin).
- Animation : procédurale dans le JS (os, morphs). Pas de clips Blender exportés.

## Vérifier
1. Régénérer, puis regarder : capture du viewport (MCP) **et** rendu dans le jeu.
2. `node tools/check.js --captures` → `OK : aucune erreur.` ; lire `captures/*.png`.
3. Taille de `src/modeles/<nom>.js` (< ~100 Ko), triangles affichés par le script.
4. `tools/bump-version.sh`, README (section « Modèles Blender »), commit.
