#!/usr/bin/env node
'use strict';
/*
 * Vérification automatique de Station Minuit (Playwright, Chromium préinstallé).
 * En bureau puis en mobile, sur index.html en file:// :
 *   menu principal (Continuer grisé, néon qui grésille), options sauvegardées, aide, crédits,
 *   navigation clavier, avertissement, nuit lancée, pause (Échap / bouton), reprise,
 *   rechargement (Continuer actif, options conservées, plus d'avertissement).
 * Signale toute erreur console, exception ou ressource introuvable.
 *
 * Usage : node tools/check.js [--captures] [--duree=ms]
 *   --captures   enregistre des captures PNG dans captures/
 *   --duree=ms   temps de nuit observé après le lancement (défaut 1500)
 */
const path = require('path');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (e) {
  console.error('Playwright introuvable : installez-le (npm i -g playwright) ou utilisez un environnement qui le fournit.');
  process.exit(2);
}

const args = process.argv.slice(2);
const captures = args.includes('--captures');
const duree = Number((args.find(a => a.startsWith('--duree=')) || '=1500').split('=')[1]);
const racine = path.resolve(__dirname, '..');
const url = 'file://' + path.join(racine, 'index.html');
const dossierCaptures = path.join(racine, 'captures');
// Avertissements connus et sans conséquence : build UMD de three.min.js dépréciée,
// messages du pilote GL logiciel déclenchés par les captures d'écran.
const ignorer = [/build\/three\.min\.js" are deprecated/, /GL Driver Message/];

const profils = [
  { nom: 'bureau', options: { viewport: { width: 1280, height: 720 } } },
  { nom: 'mobile', options: playwright.devices['iPhone 13'] }
];

async function verifier(navigateur, profil) {
  const erreurs = [];
  const tactile = !!profil.options.hasTouch;
  const vue = profil.options.viewport;
  const contexte = await navigateur.newContext(profil.options);
  const page = await contexte.newPage();
  page.on('console', m => {
    if ((m.type() === 'error' || m.type() === 'warning') && !ignorer.some(r => r.test(m.text()))) {
      erreurs.push(`console.${m.type()} : ${m.text()}`);
    }
  });
  page.on('pageerror', e => erreurs.push('exception : ' + e.message));
  page.on('requestfailed', r => erreurs.push('ressource : ' + r.url()));

  const attendu = (ok, msg) => { if (!ok) erreurs.push(msg); };
  const visible = sel => page.isVisible(sel);
  const appuyer = sel => tactile ? page.tap(sel) : page.click(sel);
  const capture = nom => captures && page.screenshot({ path: path.join(dossierCaptures, `${profil.nom}-${nom}.png`) });
  const etat = () => page.evaluate(() => ({
    phase: SM.state.phase, pause: SM.state.pause, temps: SM.state.temps,
    ecran: SM.ui.ecranActif(), webgl: SM.scene.pret
  }));
  // Retour d'un sous-écran : Échap au clavier, bouton Retour au toucher.
  const revenir = async ecran => {
    if (tactile) await page.tap(`#${ecran} [data-retour]`); else await page.keyboard.press('Escape');
  };

  // 1. Menu principal
  await page.goto(url);
  await page.waitForSelector('#menu-principal [data-action="nouvelle"]', { state: 'visible', timeout: 5000 });
  attendu((await etat()).webgl, 'rendu WebGL non initialisé');
  attendu(await page.isDisabled('#btn-continuer'), '« Continuer » devrait être grisé sans sauvegarde');
  attendu(await page.evaluate(() => document.querySelectorAll('#neon .l').length === 13), 'titre néon incomplet');
  await page.waitForTimeout(800);
  await capture('menu');

  // Le néon grésille : une lettre s'éteint au moins une fois (bureau seulement, pour la durée).
  if (!tactile) {
    const eteinte = await page.waitForFunction(() => document.querySelector('#neon .l.eteinte'), null,
      { timeout: 9000, polling: 50 }).then(() => true, () => false);
    attendu(eteinte, 'aucune lettre du néon ne s\'est éteinte');
  }

  // 2. Options : réglages appliqués et sauvegardés
  await appuyer('[data-ouvrir="panneau-options"]');
  attendu(await visible('#panneau-options'), 'panneau Options non affiché');
  await page.fill('#form-options input[name="volume"]', '40');
  await appuyer('#form-options input[name="qualite"][value="basse"]');
  await appuyer('#form-options input[name="reduireFlashs"]');
  attendu(await page.evaluate(() => document.body.classList.contains('sans-flash')), 'option « réduire les flashs » non appliquée');
  await capture('options');
  await appuyer('#form-options input[name="reduireFlashs"]');
  const opt = await page.evaluate(() => JSON.parse(localStorage.getItem(SM.config.options.cle) || '{}'));
  attendu(opt.volume === 40 && opt.qualite === 'basse' && opt.reduireFlashs === false, 'options mal sauvegardées : ' + JSON.stringify(opt));
  // Bureau : retour en qualité haute (ombres) pour la suite ; mobile : reste en basse.
  if (!tactile) await appuyer('#form-options input[name="qualite"][value="haute"]');
  await revenir('panneau-options');
  attendu((await etat()).ecran === 'menu-principal', 'retour depuis Options raté');

  // 3. Comment jouer et Crédits
  for (const p of ['panneau-aide', 'panneau-credits']) {
    await appuyer(`[data-ouvrir="${p}"]`);
    attendu(await visible('#' + p), p + ' non affiché');
    await revenir(p);
  }

  // 4. Navigation clavier (bureau) : flèche bas saute « Continuer » grisé, Entrée ouvre l'aide.
  if (!tactile) {
    await page.focus('[data-action="nouvelle"]');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    attendu((await etat()).ecran === 'panneau-aide', 'navigation clavier : l\'aide ne s\'ouvre pas');
    await page.keyboard.press('Escape');
  }

  // 5. Nouvelle nuit : avertissement puis lancement
  await appuyer('[data-action="nouvelle"]');
  attendu(await visible('#ecran-avertissement'), 'avertissement absent avant la première partie');
  await capture('avertissement');
  await appuyer('[data-action="commencer"]');
  await page.evaluate(() => SM.ai.suspendre(9999));                       // le Pompiste attend les tests de défense
  if (!tactile) await page.mouse.move(vue.width / 2, vue.height / 2);   // hors des bords : regard fixe
  await page.waitForTimeout(duree);
  let e = await etat();
  attendu(e.phase === 'nuit', 'la nuit ne s\'est pas lancée (phase : ' + e.phase + ')');
  attendu(e.temps > 0, 'le temps de la nuit n\'avance pas');
  attendu(await visible('#hud'), 'HUD invisible pendant la nuit');
  await capture('nuit');

  // Budget de rendu : 4 lumières dynamiques au plus, mesures indicatives (GPU logiciel ici).
  const rendu = await page.evaluate(() => new Promise(fin => {
    let lumieres = 0;
    SM.scene.scene.traverse(o => { if (o.isLight && !o.isHemisphereLight && !o.isAmbientLight) lumieres++; });
    let images = 0; const debut = performance.now();
    (function compter() { images++; if (performance.now() - debut < 1000) requestAnimationFrame(compter); else fin({
      lumieres, images, appels: SM.scene.renderer.info.render.calls, triangles: SM.scene.renderer.info.render.triangles
    }); })();
  }));
  attendu(rendu.lumieres <= 4, rendu.lumieres + ' lumières dynamiques (4 au plus)');
  const ombres = await page.evaluate(() => [SM.scene.renderer.shadowMap.enabled, SM.options.get('qualite')]);
  attendu(ombres[0] === (ombres[1] === 'haute'), `ombres ${ombres[0] ? 'actives' : 'inactives'} en qualité ${ombres[1]}`);
  console.log(`[${profil.nom}] rendu (qualité ${ombres[1]}) : ${rendu.lumieres} lumières, ${rendu.appels} appels de dessin, ` +
    `${rendu.triangles} triangles, ~${rendu.images} images/s (GPU logiciel, indicatif)`);

  // Regard : gauche puis droite jusqu'à la butée de ±75°.
  const lacet = () => page.evaluate(() => SM.view.lacet() * 180 / Math.PI);
  const glisser = dx => page.evaluate(dx => {
    const y = innerHeight / 2, x0 = innerWidth / 2, c = document.getElementById('rendu');
    const ev = (type, x) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    ev('pointerdown', x0);
    for (let i = 1; i <= 10; i++) ev('pointermove', x0 + dx * i / 10);
    ev('pointerup', x0 + dx);
  }, dx);
  for (const [nom, signe] of [['gauche', 1], ['droite', -1]]) {
    if (tactile) { await glisser(signe * vue.width * 0.9); await glisser(signe * vue.width * 0.9); }
    else await page.mouse.move(signe > 0 ? 3 : vue.width - 3, vue.height / 2);
    await page.waitForFunction(s => Math.abs(SM.view.lacet() - s * SM.view.lacetMax) < 0.02, signe,
      { timeout: 10000 }).catch(() => {});
    const a = await lacet();
    attendu(Math.abs(Math.abs(a) - 75) < 1.5 && Math.sign(a) === signe, `regard ${nom} : ${a.toFixed(1)}° au lieu de ${signe * 75}°`);
    await capture('nuit-' + nom);
  }
  if (!tactile) await page.mouse.move(vue.width / 2, vue.height / 2);

  // 6. Pause : Échap (bureau) ou bouton (mobile), temps figé, reprise
  if (tactile) await page.tap('#btn-pause'); else await page.keyboard.press('Escape');
  e = await etat();
  attendu(e.pause && e.ecran === 'menu-pause', 'le menu pause ne s\'ouvre pas');
  await page.waitForTimeout(400);
  attendu((await etat()).temps === e.temps, 'le temps avance pendant la pause');
  await capture('pause');
  if (tactile) await page.tap('#menu-pause [data-action="reprendre"]'); else await page.keyboard.press('Escape');
  e = await etat();
  attendu(!e.pause && e.ecran === null, 'reprise après pause ratée');

  // 7. Défense : rideaux, lumières, Pompiste, panne
  const ev = f => page.evaluate(f);
  const attendre = (f, arg, ms = 10000) => page.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
  const relancer = async () => {   // écran de fin → nouvelle nuit, Pompiste tenu à l'écart
    await appuyer('#btn-suite');
    await ev(() => SM.ai.suspendre(9999));
    if (!tactile) await page.mouse.move(vue.width / 2, vue.height / 2);
  };
  attendu(await visible('#defense') === tactile, 'boutons tactiles de défense : visibilité incorrecte');
  if (!tactile) {   // regard à gauche, vers le panneau et le couloir
    await page.mouse.move(3, vue.height / 2);
    await attendre(() => SM.view.lacet() > SM.view.lacetMax - 0.02, null, 10000);
  }
  // Rideau gauche : A (bureau) ou bouton tactile ; consommation et barres d'usage
  const conso0 = await ev(() => SM.power.conso());
  if (tactile) await page.tap('[data-defense="porte-gauche"]'); else await page.keyboard.press('a');
  attendu(await attendre(() => SM.doors.fermeture('gauche') >= 0.95), 'le rideau gauche ne descend pas');
  const k = await ev(() => [SM.power.conso(), SM.config.energie.conso.porte, document.querySelectorAll('#hud-usage i.on').length]);
  attendu(Math.abs(k[0] - conso0 - k[1]) < 1e-9, 'consommation du rideau incorrecte');
  attendu(k[2] === 2, 'barres d\'usage : ' + k[2] + ' au lieu de 2');
  await capture('rideau');
  // Pompiste à la porte fermée : il cogne et repart, pas d'attaque
  await ev(() => SM.ai.forcer('gauche', 0.5));
  // temps de jeu (pas borné à 0,1 s) : à quelques images/s, il avance moins vite que l'horloge
  await attendre(() => SM.ai.position() === null || !!SM.state.attaque, null, 10000);
  e = await ev(() => ({ pos: SM.ai.position(), phase: SM.state.phase, attaque: !!SM.state.attaque }));
  attendu(e.pos === null && e.phase === 'nuit' && !e.attaque, 'rideau fermé : le Pompiste devrait repartir sans attaquer');
  if (tactile) await page.tap('[data-defense="porte-gauche"]'); else await page.keyboard.press('a');
  attendu(await attendre(() => SM.doors.fermeture('gauche') === 0), 'le rideau gauche ne remonte pas');

  // Lumière gauche maintenue : le Pompiste n'apparaît qu'éclairé, alerte la 1re fois
  await ev(() => SM.ai.forcer('gauche', 60));
  await page.waitForTimeout(200);
  attendu(!(await ev(() => SM.monster.estVisible())), 'Pompiste visible sans lumière');
  if (tactile) await page.locator('[data-defense="lumiere-gauche"]').dispatchEvent('pointerdown');
  else await page.keyboard.down('q');
  await page.waitForTimeout(400);
  e = await ev(() => ({ lum: SM.state.lumieres.gauche, lampe: SM.lights.sources.lampe.intensity, alerte: SM.ai.alerteJouee(),
    vu: SM.monster.estVisible() }));
  attendu(e.lum && e.lampe > 0, 'la lumière gauche ne s\'allume pas');
  attendu(e.vu && e.alerte, 'Pompiste invisible ou alerte absente lumière allumée');
  await capture('pompiste');
  attendu(await attendre(() => SM.monster.sourire() > 0.2), 'le sourire du Pompiste ne s\'élargit pas à la porte');
  if (tactile) await page.locator('[data-defense="lumiere-gauche"]').dispatchEvent('pointerup');
  else await page.keyboard.up('q');
  await page.waitForTimeout(150);
  attendu(!(await ev(() => SM.state.lumieres.gauche)), 'la lumière reste allumée après relâchement');

  // Bureau : clic sur le bouton PORTE du panneau 3D gauche
  if (!tactile) {
    const pos = await ev(() => {
      const b = SM.doors.boutons.find(x => x.userData.cote === 'gauche' && x.userData.type === 'porte');
      const v = b.getWorldPosition(new THREE.Vector3()).project(SM.scene.camera);
      return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
    });
    await page.mouse.click(pos[0], pos[1]);
    attendu(await ev(() => SM.state.portes.gauche), 'clic sur le panneau 3D sans effet');
    await page.mouse.click(pos[0], pos[1]);
  }

  // Porte ouverte à la fin du délai : attaque, puis écran de fin
  await ev(() => SM.ai.forcer('gauche', 0.2));
  attendu(await attendre(() => !!SM.state.attaque), 'pas d\'attaque avec le rideau levé');
  await page.waitForTimeout(350);
  await capture('attaque');
  attendu(await ev(() => SM.monster.sourire() > 0.9 && SM.monster.tension() > 0.5), 'sursaut : sourire pas grand ouvert ou bras pas tendus');
  attendu(await attendre(() => SM.state.phase === 'defaite'), 'pas d\'écran de défaite après l\'attaque');
  attendu((await page.textContent('#fin-titre')).includes('rideau'), 'message de défaite (porte) incorrect');

  // 8. Tablette : Espace ou bouton, plan cliquable, une seule caméra rendue, parasites
  await relancer();
  attendu(await visible('#btn-tablette'), 'bouton Caméras absent en jeu');
  const conso1 = await ev(() => SM.power.conso());
  if (tactile) await page.tap('#btn-tablette'); else await page.keyboard.press(' ');
  attendu(await ev(() => SM.cameras.ouverte && SM.state.cameraActive === 0), 'la tablette ne s\'ouvre pas');
  attendu(await visible('#tablette'), 'cadre de la tablette non affiché');
  attendu(Math.abs(await ev(() => SM.power.conso()) - conso1 - (await ev(() => SM.config.energie.conso.camera))) < 1e-9, 'consommation de la caméra incorrecte');
  const rendus = await ev(() => new Promise(fin => {      // espion : que rend-on pendant 3 images ?
    const r = SM.scene.renderer, orig = r.render, vus = [];
    r.render = function (sc, cam) { vus.push(cam === SM.scene.camera ? 'joueur' : cam === SM.cameras.camera ? 'cam' : 'autre'); return orig.apply(this, arguments); };
    let n = 0; (function f() { if (++n < 4) requestAnimationFrame(f); else { r.render = orig; fin(vus); } })();
  }));
  attendu(rendus.length > 0 && !rendus.includes('joueur'), 'tablette ouverte : la vue du joueur est encore rendue');
  attendu(rendus.filter(v => v === 'cam').length * 2 === rendus.length, 'rendu tablette : une caméra + le quad attendus, vu ' + rendus.join(','));
  await ev(() => SM.ai.deplacer('parking', 60));
  for (const [i, nom] of [[1, 'parking'], [0, 'pompes'], [2, 'rayons'], [3, 'reserve'], [4, 'toilettes']]) {
    await appuyer('#plan [data-cam="' + i + '"]');
    attendu(await page.evaluate(i => SM.state.cameraActive === i, i), 'plan : caméra ' + nom + ' non choisie');
    attendu((await page.textContent('#cam-nom')).includes('0' + (i + 1)), 'en-tête de caméra incorrect');
    await page.waitForTimeout(i === 1 ? 900 : 500);
    await capture('cam-' + nom);
  }
  attendu(await ev(() => SM.monster.estVisible()), 'le Pompiste devrait être visible au parking');
  await ev(() => SM.ai.deplacer('toilettes', 60));
  attendu(await ev(() => SM.cameras.niveauParasite() > 0.5), 'pas de parasite quand le Pompiste change de pièce');
  if (!tactile) {
    await page.keyboard.press('2');
    attendu(await ev(() => SM.state.cameraActive === 1), 'touche 2 : caméra parking non choisie');
    await page.keyboard.press('a');
    attendu(!(await ev(() => SM.state.portes.gauche)), 'tablette ouverte : le rideau ne doit pas bouger');
  }
  if (tactile) await page.tap('#btn-tablette'); else await page.keyboard.press(' ');
  attendu(await ev(() => !SM.cameras.ouverte && SM.state.cameraActive === null), 'la tablette ne se ferme pas');
  attendu(!(await visible('#tablette')), 'cadre de la tablette toujours affiché');
  await ev(() => { SM.ai.reinitialiser(); SM.ai.suspendre(9999); SM.cameras.ouvrir(); });

  // Panne : énergie à 0 → noir, rideaux ouverts, tension, attaque (et la tablette se ferme)
  if (tactile) await page.tap('[data-defense="porte-droite"]'); else await page.keyboard.press('e');
  await ev(() => { SM.state.energie = 0.02; });
  attendu(await attendre(() => SM.power.enPanne), 'pas de panne à 0 %');
  e = await ev(() => ({ portes: SM.state.portes.gauche || SM.state.portes.droite, neon: SM.lights.sources.neon.intensity,
    tension: SM.power.tensionRestante() }));
  attendu(!e.portes && e.neon === 0, 'panne : rideaux ou néon toujours actifs');
  attendu(!(await ev(() => SM.cameras.ouverte)), 'panne : la tablette reste ouverte');
  attendu(e.tension > 8 && e.tension <= 20, 'tension de panne hors de 10 à 20 s : ' + e.tension);
  await page.waitForTimeout(600);
  await capture('panne');
  await ev(() => SM.power.abreger(0.3));
  attendu(await attendre(() => SM.state.phase === 'defaite'), 'pas d\'attaque à la fin de la panne');
  attendu((await page.textContent('#fin-titre')).includes('courant'), 'message de défaite (panne) incorrect');

  // 6 h pendant la panne : victoire
  await relancer();
  attendu(await ev(() => !SM.power.enPanne && SM.lights.sources.neon.intensity > 0), 'éclairage non rétabli à la nuit suivante');
  await ev(() => { SM.state.energie = 0.02; });
  await attendre(() => SM.power.enPanne);
  await ev(() => { SM.state.temps = SM.config.nuit.dureeSecondes - 0.3; });
  attendu(await attendre(() => SM.state.phase === 'victoire'), '6 h pendant la panne : pas de victoire');

  // 8. Rechargement : sauvegarde et options conservées, pas de second avertissement
  await page.reload();
  await page.waitForSelector('#btn-continuer', { state: 'visible' });
  attendu(!(await page.isDisabled('#btn-continuer')), '« Continuer » reste grisé malgré la sauvegarde');
  attendu(await page.inputValue('#form-options input[name="volume"]') === '40', 'volume non conservé après rechargement');
  await appuyer('#btn-continuer');
  e = await etat();
  attendu(e.phase === 'nuit' && e.ecran === null, 'Continuer ne relance pas la nuit directement');

  await contexte.close();
  console.log(`[${profil.nom}] ${erreurs.length ? erreurs.length + ' problème(s)' : 'parcours complet OK'}`);
  return erreurs;
}

(async () => {
  if (captures) fs.mkdirSync(dossierCaptures, { recursive: true });
  const navigateur = await playwright.chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
  });
  let total = 0;
  try {
    for (const profil of profils) {
      const erreurs = await verifier(navigateur, profil);
      erreurs.forEach(e => console.log(`  ✗ [${profil.nom}] ${e}`));
      total += erreurs.length;
    }
  } finally {
    await navigateur.close();
  }
  if (captures) console.log('Captures dans ' + dossierCaptures);
  console.log(total ? `ÉCHEC : ${total} problème(s).` : 'OK : aucune erreur.');
  process.exit(total ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
