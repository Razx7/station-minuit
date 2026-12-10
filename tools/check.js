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
  await page.waitForTimeout(duree);
  let e = await etat();
  attendu(e.phase === 'nuit', 'la nuit ne s\'est pas lancée (phase : ' + e.phase + ')');
  attendu(e.temps > 0, 'le temps de la nuit n\'avance pas');
  attendu(await visible('#hud'), 'HUD invisible pendant la nuit');
  await capture('nuit');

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

  // 7. Rechargement : sauvegarde et options conservées, pas de second avertissement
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
