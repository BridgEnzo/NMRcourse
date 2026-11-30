// Tests de bout en bout dans un vrai navigateur (Chromium, via Playwright).
// Lancer : npm run test:navigateur   (variable CHROME = chemin d'un Chrome déjà installé, facultatif)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const ROOT = new URL('..', import.meta.url).pathname;
const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const VUES = ['accueil', 'atome', 'zeeman', 'impulsion', 'fid', 'fourier', 'ppm', 'relaxation', 'echo', 'couplage', 'matrice', 'operateurs', 'coherences', 'inept', 'dept', 'rmn2d', 'sequence', 'sequence2', 'biblio'];

// --- petit serveur de fichiers statiques, sans dépendance ---
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let n = 0, echecs = 0;
const FILTRE = process.env.FILTRE ? new RegExp(process.env.FILTRE, 'i') : null; // ex. FILTRE=menu
async function test(name, fn) {
  if (FILTRE && !FILTRE.test(name)) return;
  try { await fn(); n++; console.log('✓', name); }
  catch (e) { echecs++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    ')); }
}
/** nouvelle page, avec la liste des erreurs JavaScript et de console */
async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const pg = await ctx.newPage(); pg.erreurs = [];
  pg.on('pageerror', e => pg.erreurs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error') pg.erreurs.push(m.text()); });
  await pg.goto(BASE); await pg.waitForFunction(() => document.querySelector('#accueil.on'));
  return pg;
}
const aller = async (pg, id, ms = 500) => { await pg.evaluate(h => { location.hash = h; }, id); await pg.waitForTimeout(ms); };

for (const [nom, opts] of [['ordinateur', {}], ['téléphone', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }]]) {
  await test(`${nom} : les 19 vues s'affichent sans erreur ni débordement de page`, async () => {
    const pg = await page(opts), pb = [];
    for (const id of VUES) {
      await aller(pg, id);
      if (!(await pg.$(`#${id}.on`))) pb.push(`${id} : non affichée`);
      if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) pb.push(`${id} : la page déborde en largeur`);
    }
    assert.deepEqual([...pb, ...pg.erreurs], []);
    await pg.context().close();
  });
}

await test('ordinateur : aucune formule en erreur KaTeX ni plus large que sa boîte', async () => {
  const pg = await page(), pb = [];
  await pg.evaluate(() => document.fonts.ready); // mesure une fois les polices de KaTeX chargées
  for (const id of VUES.slice(1)) {
    await aller(pg, id, 700);
    const r = await pg.evaluate(() => ({
      err: document.querySelectorAll('.chap.on .katex-error').length,
      large: [...document.querySelectorAll('.chap.on .eq, .chap.on .live')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        .map(e => `${e.id || 'formule'} ${e.scrollWidth}/${e.clientWidth} px « ${e.textContent.replace(/\s+/g, ' ').slice(0, 40)} »`),
    }));
    if (r.err) pb.push(`${id} : ${r.err} formule(s) en erreur`);
    r.large.forEach(x => pb.push(`${id} : trop large : ${x}`));
  }
  assert.deepEqual(pb, []);
  await pg.context().close();
});

for (const theme of ['light', 'dark']) {
  await test(`accessibilité (axe-core), thème ${theme === 'light' ? 'clair' : 'sombre'} : aucune violation`, async () => {
    const pg = await page({ colorScheme: theme }), pb = [];
    await pg.addScriptTag({ content: AXE });
    for (const id of VUES) {
      await aller(pg, id, 700);
      const v = await pg.evaluate(() => axe.run(document.querySelector('.chap.on'), { resultTypes: ['violations'] })
        .then(r => r.violations.map(x => `${x.id} (${x.nodes.length}) : ${x.nodes[0].html.slice(0, 70)}`)));
      v.forEach(x => pb.push(`${id} — ${x}`));
    }
    assert.deepEqual(pb, []);
    await pg.context().close();
  });
}

await test('chaque dessin a une description pour les lecteurs d\'écran', async () => {
  const pg = await page();
  for (const id of VUES) await aller(pg, id, 250); // affiche chaque chapitre (légendes remplies au dessin)
  const sans = await pg.evaluate(() => [...document.querySelectorAll('main canvas')].filter(c => {
    const l = c.getAttribute('aria-label') || document.getElementById(c.getAttribute('aria-labelledby') || '')?.textContent || '';
    return c.getAttribute('role') !== 'img' || !l.trim();
  }).map(c => c.id));
  assert.deepEqual(sans, []);
  await pg.context().close();
});

await test('lien partageable : la séquence et ses paramètres sont chargés', async () => {
  const pg = await page();
  await aller(pg, 'sequence2?sys=CH&seq=H90x,d1.786,H180x+C180x,d1.786,H90y+C90x,aC&J=140', 1200);
  const blocs = await pg.$$eval('#u_tl .blk', b => b.length);
  assert.equal(blocs, 6, 'six blocs');
  assert.match(await pg.innerText('#u_msg'), /chargée depuis le lien/);
  assert.match(await pg.innerText('#u_v'), /Signal ¹³C/);
  await pg.context().close();
});

await test('concepteur : la carte HSQC montre le pic à (ν¹³C, ν¹H)', async () => {
  const pg = await page();
  await aller(pg, 'sequence2', 800);
  await pg.selectOption('#u_pre', 'HSQC (carte 2D)');
  await pg.waitForFunction(() => /Pic le plus intense/.test(document.querySelector('#u_2dv')?.textContent || ''), null, { timeout: 15000 });
  assert.match(await pg.innerText('#u_2dv'), /corrélation attendue/);
  await pg.context().close();
});

await test('accueil : « Reprendre » ramène au chapitre et à la position de lecture', async () => {
  const pg = await page();
  await aller(pg, 'relaxation', 800);
  await pg.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.5));
  await pg.waitForTimeout(800);
  await aller(pg, 'accueil', 500);
  assert.match(await pg.innerText('.resume'), /Relaxation/);
  await pg.click('.resume'); await pg.waitForTimeout(1000);
  const f = await pg.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight));
  assert.ok(Math.abs(f - 0.5) < 0.1, `position ${f.toFixed(2)} au lieu de 0,50`);
  await pg.context().close();
});

for (const [nom, opts] of [['ordinateur', {}], ['téléphone', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }]]) {
  await test(`${nom} : le menu ouvert n'est recouvert par rien, sur chaque vue`, async () => {
    const pg = await page(opts), pb = [];
    for (const id of VUES) {
      await aller(pg, id, 300);
      await pg.click('#menu'); await pg.waitForTimeout(150);
      // on sonde une grille de points du menu : chacun doit appartenir au menu lui-même
      const cache = await pg.evaluate(() => {
        const p = document.getElementById('panel'), r = p.getBoundingClientRect(), out = [];
        for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) {
          const x = r.left + r.width * i / 6, y = r.top + Math.min(r.height, innerHeight - r.top - 2) * j / 6;
          const e = document.elementFromPoint(x, y);
          if (e && !p.contains(e)) out.push(e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : ''));
        }
        return [...new Set(out)];
      });
      if (cache.length) pb.push(`${id} : menu recouvert par ${cache.join(', ')}`);
      await pg.keyboard.press('Escape');
    }
    assert.deepEqual(pb, []);
    await pg.context().close();
  });
}

await test('options : thème clair/sombre appliqué aux pages et aux dessins, gardé au rechargement', async () => {
  const pg = await page({ colorScheme: 'light' });
  await aller(pg, 'impulsion', 700);
  const fond = () => pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const pixel = () => pg.evaluate(() => document.querySelector('#p_s').toDataURL()); // l'image entière du dessin
  const avant = await fond();
  await pg.click('#menu'); await pg.click('#o_theme [data-v="dark"]'); await pg.waitForTimeout(300);
  assert.notEqual(await fond(), avant, 'le fond de page change');
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'dark');
  await pg.reload(); await pg.waitForTimeout(1200);
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'dark', 'thème gardé au rechargement');
  const p1 = await pixel();
  await pg.click('#themebtn'); await pg.waitForTimeout(300); // bouton rapide : repasse en clair
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'light');
  assert.notEqual(await pixel(), p1, 'le dessin est redessiné avec les couleurs du thème');
  await pg.click('#menu'); await pg.click('#o_texte [data-v="grand"]');
  assert.equal(await pg.evaluate(() => getComputedStyle(document.body).fontSize), '18.5px', 'texte agrandi');
  await pg.context().close();
});

await browser.close(); server.close();
console.log(`\n${n} tests réussis${echecs ? `, ${echecs} en échec` : ''}`);
if (echecs) process.exit(1);
