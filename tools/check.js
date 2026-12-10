#!/usr/bin/env node
'use strict';
/*
 * Vérification automatique de Station Minuit (Playwright, Chromium préinstallé).
 * Charge index.html en file:// sur bureau puis mobile, lance une nuit et signale
 * toute erreur console, exception ou ressource introuvable.
 *
 * Usage : node tools/check.js [--captures] [--duree=ms]
 *   --captures   enregistre des captures PNG dans captures/
 *   --duree=ms   temps de jeu observé après le lancement (défaut 2000)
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
const duree = Number((args.find(a => a.startsWith('--duree=')) || '=2000').split('=')[1]);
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
  const contexte = await navigateur.newContext(profil.options);
  const page = await contexte.newPage();
  page.on('console', m => {
    if ((m.type() === 'error' || m.type() === 'warning') && !ignorer.some(r => r.test(m.text()))) {
      erreurs.push(`console.${m.type()} : ${m.text()}`);
    }
  });
  page.on('pageerror', e => erreurs.push('exception : ' + e.message));
  page.on('requestfailed', r => erreurs.push('ressource : ' + r.url()));

  await page.goto(url);
  await page.waitForSelector('#btn-jouer', { state: 'visible', timeout: 5000 });
  if (captures) await page.screenshot({ path: path.join(dossierCaptures, profil.nom + '-titre.png') });

  if (profil.options.hasTouch) await page.tap('#btn-jouer'); else await page.click('#btn-jouer');
  await page.waitForTimeout(duree);
  const etat = await page.evaluate(() => ({
    phase: SM.state.phase, temps: SM.state.temps, energie: SM.state.energie,
    webgl: SM.scene.pret, hud: !document.getElementById('hud').classList.contains('cache')
  }));
  if (etat.phase !== 'nuit') erreurs.push('la nuit ne s\'est pas lancée (phase : ' + etat.phase + ')');
  if (!(etat.temps > 0)) erreurs.push('le temps de la nuit n\'avance pas');
  if (!etat.hud) erreurs.push('HUD invisible pendant la nuit');
  if (!etat.webgl) erreurs.push('rendu WebGL non initialisé');
  if (captures) await page.screenshot({ path: path.join(dossierCaptures, profil.nom + '-nuit.png') });

  await contexte.close();
  console.log(`[${profil.nom}] phase=${etat.phase} temps=${etat.temps.toFixed(2)}s énergie=${etat.energie.toFixed(1)}% webgl=${etat.webgl}`);
  return erreurs;
}

(async () => {
  if (captures) fs.mkdirSync(dossierCaptures, { recursive: true });
  const opts = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] };
  const navigateur = await playwright.chromium.launch(opts);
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
