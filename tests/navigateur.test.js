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
const VUES = ['accueil', 'd-aimant', 'd-resonance', 'd-signal', 'd-echo', 'd-fourier', 'd-molecule', 'd-voisins', 'd-spectrometre', 'd-gradient', 'd-irm', 'd-enquete', 'a-machine', 'a-shims', 'atome', 'zeeman', 'impulsion', 'fid', 'fourier', 'ppm', 'relaxation', 'echo', 'couplage', 'matrice', 'operateurs', 'coherences', 'cyclage', 'gradients', 'inept', 'dept', 'rmn2d', 'sequence', 'sequence2', 'biblio'];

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

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
let n = 0, echecs = 0;
const FILTRE = process.env.FILTRE ? new RegExp(process.env.FILTRE, 'i') : null; // ex. FILTRE=menu
async function test(name, fn) {
  if (FILTRE && !FILTRE.test(name)) return;
  try { await fn(); n++; console.log('✓', name); }
  catch (e) { echecs++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 40).join('\n    ')); }
}
/** nouvelle page, avec la liste des erreurs JavaScript et de console */
async function page({ options = {}, ...opts } = {}) { // options : réglages gardés (thème, style)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  await ctx.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) == null) localStorage.setItem(k, o[k]); }, options);
  const pg = await ctx.newPage(); pg.erreurs = [];
  pg.on('pageerror', e => pg.erreurs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error') pg.erreurs.push(m.text()); });
  await pg.goto(BASE); await pg.waitForFunction(() => document.querySelector('#accueil.on'));
  return pg;
}
const aller = async (pg, id, ms = 500) => { await pg.evaluate(h => { location.hash = h; }, id); await pg.waitForTimeout(ms); };

for (const [nom, opts] of [['ordinateur', {}], ['téléphone', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }]]) {
  await test(`${nom} : les 34 vues s'affichent sans erreur ni débordement de page`, async () => {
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

for (const style of ['aimant', 'original']) for (const theme of ['light', 'dark']) {
  await test(`accessibilité (axe-core), style ${style}, thème ${theme === 'light' ? 'clair' : 'sombre'} : aucune violation`, async () => {
    const pg = await page({ options: { 'rmnv.theme': theme, 'rmnv.style': style } }), pb = [];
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
  const pg = await page({ options: { 'rmnv.theme': 'light', 'rmnv.style': 'original' } });
  await aller(pg, 'impulsion', 700);
  const fond = () => pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const pixel = () => pg.evaluate(() => document.querySelector('#p_s').toDataURL()); // l'image entière du dessin
  const avant = await fond();
  await pg.click('#menu'); await pg.click('#o_theme [data-v="dark"]'); await pg.waitForTimeout(300);
  assert.notEqual(await fond(), avant, 'le fond de page change');
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'dark');
  await pg.reload(); await pg.waitForTimeout(1200);
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'dark', 'thème gardé au rechargement');
  await pg.click('#menu'); await pg.click('#o_style [data-v="aimant"]'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  const p1 = await pixel();
  await pg.click('#menu'); await pg.click('#o_style [data-v="original"]'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.click('#themebtn'); await pg.waitForTimeout(300); // bouton rapide : repasse en clair
  assert.equal(await pg.getAttribute('html', 'data-theme'), 'light');
  assert.equal(await pg.evaluate(() => getComputedStyle(document.querySelector('#impulsion .viz')).colorScheme), 'dark', 'la figure garde sa scène sombre');
  await pg.click('#menu'); await pg.click('#o_texte [data-v="grand"]');
  assert.equal(await pg.evaluate(() => getComputedStyle(document.body).fontSize), '19px', 'texte agrandi');
  await pg.context().close();
});

for (const [nom, opts] of [['ordinateur', {}], ['téléphone', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }], ['petit téléphone', { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }]]) {
  await test(`${nom} : figure, équation et réglages restent à l'écran pendant la lecture, sur chaque chapitre`, async () => {
    const pg = await page(opts), pb = [];
    for (const id of VUES.filter(v => !['accueil', 'biblio'].includes(v))) {
      await aller(pg, id, 500);
      await pg.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.6)); await pg.waitForTimeout(250);
      const r = await pg.evaluate(() => {
        const R = document.querySelector('.chap.on'), b = s => R.querySelector(s)?.getBoundingClientRect(), f = b('.fig'), d = b('.dock'), l = b('.fig .live'), out = [];
        if (!f || f.top < 50 || f.bottom > innerHeight || f.height < 150) out.push(`figure ${Math.round(f?.top)}–${Math.round(f?.bottom)}`);
        if (l && l.height && (l.bottom > f.bottom + 2)) out.push('équation coupée');
        if (!d || d.bottom > innerHeight + 2 || d.height < 30) out.push('réglages hors écran');
        const F = R.querySelector('.fig'); if (F.scrollHeight > F.clientHeight + 4) out.push(`figure rognée de ${F.scrollHeight - F.clientHeight} px`);
        if (innerWidth < 800 && d.top - f.bottom < 150) out.push(`texte réduit à ${Math.round(d.top - f.bottom)} px`);
        return out;
      });
      r.forEach(x => pb.push(`${id} : ${x}`));
    }
    assert.deepEqual([...pb, ...pg.erreurs], []);
    await pg.context().close();
  });
}

// Lisibilité : chaque texte écrit dans un dessin est relevé, puis on cherche ceux qui sortent du cadre ou se superposent.
const DETECTEUR = `(()=>{const P=CanvasRenderingContext2D.prototype,ft=P.fillText,cr=P.clearRect,M=new WeakMap();
P.clearRect=function(...a){if(a[2]>50)M.set(this.canvas,[]);return cr.apply(this,a)};
P.fillText=function(s,x,y,...r){const m=this.measureText(s),t=this.getTransform(),w=m.width,x0=this.textAlign==='center'?x-w/2:this.textAlign==='right'?x-w:x,a=t.transformPoint({x:x0,y:y-m.actualBoundingBoxAscent}),b=t.transformPoint({x:x0+w,y:y+m.actualBoundingBoxDescent}),l=M.get(this.canvas)||[];l.push({s:String(s),b:[a.x,a.y,b.x,b.y],k:t.a});M.set(this.canvas,l);return ft.call(this,s,x,y,...r)};
window.__lisible=()=>{const out=[];document.querySelectorAll('.chap.on .viz canvas').forEach(c=>{if(!c.clientWidth||c.closest('[hidden]')||c.classList.contains('gl'))return;const n=c.id||c.className;if(c.clientHeight<68||c.clientWidth<88)out.push(n+' trop petit : '+c.clientWidth+'×'+c.clientHeight);const L=M.get(c)||[];L.forEach((t,i)=>{const e=2.5*t.k;if(t.b[0]<-e||t.b[1]<-e||t.b[2]>c.width+e||t.b[3]>c.height+e)out.push(n+' coupé « '+t.s+' »');for(let j=0;j<i;j++){const u=L[j],dx=Math.min(t.b[2],u.b[2])-Math.max(t.b[0],u.b[0]),dy=Math.min(t.b[3],u.b[3])-Math.max(t.b[1],u.b[1]);if(dx>3*t.k&&dy>3*t.k)out.push(n+' superposés « '+u.s+' » / « '+t.s+' »')}})});return [...new Set(out)]}})()`;
for (const [nom, w, h] of [['ordinateur', 1280, 760], ['téléphone 384 × 683', 384, 683], ['grand téléphone', 430, 850], ['petit téléphone', 360, 640]]) {
  await test(`${nom} : dessins assez grands, aucun texte coupé ni superposé, à l'arrêt et pendant l'animation`, async () => {
    const pg = await page({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700 }), pb = new Set();
    await pg.addInitScript(DETECTEUR); await pg.reload(); await pg.waitForFunction(() => window.__RMNV);
    for (const id of VUES.filter(v => !['accueil', 'biblio'].includes(v))) {
      await aller(pg, id, 450); const note = async q => (await pg.evaluate(() => __lisible())).forEach(x => pb.add(`${id}${q} : ${x}`)); await note('');
      await pg.evaluate(() => { const b = document.querySelector('.chap.on .ctrl button.pri'); if (b && !b.hidden && !b.dataset.maintenir) b.click(); });
      for (let i = 0; i < 6; i++) { await pg.evaluate(() => { for (let k = 0; k < 25; k++) __RMNV.tick(0.04); }); await note(' (animation)'); }
    }
    assert.deepEqual([...pb, ...pg.erreurs], []); await pg.context().close();
  });
}

await test('animations : même durée à 60 et à 120 images par seconde', async () => {
  const pg = await page(), pb = [];
  for (const id of ['fid', 'echo', 'couplage', 'sequence', 'sequence2', 'cyclage', 'gradients', 'coherences']) {
    await aller(pg, id, 500);
    const [a, b] = await pg.evaluate(id => { const c = __RMNV.CH.find(c => c.id === id), b = document.querySelector(`#${id} .ctrl .pri`), duree = f => { if (/Pause/.test(b.textContent)) b.click(); b.click(); let t = 0; while (t < 90 && /Pause/.test(b.textContent)) { c.tick(1 / f); t += 1 / f; } return t; }; duree(60); return [duree(60), duree(120)]; }, id);
    if (Math.abs(a - b) > 0.25 || a < 3 || a > 40) pb.push(`${id} : ${a.toFixed(1)} s à 60 Hz, ${b.toFixed(1)} s à 120 Hz`);
  }
  assert.deepEqual(pb, []); await pg.context().close();
});

await test('téléphone : la figure et l\'équation ne bougent pas pendant une animation', async () => {
  const pg = await page({ viewport: { width: 384, height: 683 }, isMobile: true, hasTouch: true }), pb = [];
  for (const id of ['fid', 'fourier', 'relaxation', 'echo', 'couplage', 'matrice', 'operateurs', 'rmn2d', 'cyclage', 'gradients']) {
    await aller(pg, id, 600);
    const [H, T] = await pg.evaluate(async () => { const f = document.querySelector('.chap.on .fig'), l = f.querySelector('.live'), H = new Set(), T = new Set(); document.querySelector('.chap.on .ctrl .pri').click(); for (let i = 0; i < 70; i++) { await new Promise(r => requestAnimationFrame(r)); H.add(f.offsetHeight + '/' + l.offsetHeight); const k = l.querySelector('.katex'); if (k) T.add(getComputedStyle(k).fontSize); } return [[...H], [...T]]; });
    if (H.length > 2 || T.length > 2) pb.push(`${id} : hauteurs ${H.join(', ')} ; tailles ${T.join(', ')}`);
  }
  assert.deepEqual(pb, []); await pg.context().close();
});

await test('agrandir : la figure occupe l\'écran, puis revient ; la vitesse est gardée', async () => {
  const pg = await page({ viewport: { width: 384, height: 683 }, isMobile: true, hasTouch: true });
  await aller(pg, 'couplage', 700); const H = () => pg.evaluate(() => document.querySelector('.chap.on .fig').offsetHeight), a = await H();
  await pg.click('#couplage .poignee .agrandir'); await pg.waitForTimeout(300); const b = await H(); assert.ok(b > a * 1.4, `${a} puis ${b} px`);
  await pg.click('#couplage .poignee .agrandir'); await pg.waitForTimeout(300); assert.ok(Math.abs(await H() - a) < 3);
  await pg.evaluate(() => document.querySelector('#couplage .vit').click()); assert.match(await pg.evaluate(() => document.querySelector('#fid .vit').textContent), /½/); await pg.context().close();
});

await test('missions des chapitres cyclage et gradients : réussies par les bons réglages seulement', async () => {
  const pg = await page(); await aller(pg, 'cyclage', 500); const fait = id => pg.evaluate(i => document.querySelector(`#${i} .mission`).classList.contains('fait'), id);
  await pg.click('#y_x'); assert.equal(await fait('cyclage'), false);
  for (const [i, L] of [['1', [0, 1, 2, 3]], ['r', [0, 2, 0, 2]]]) for (let j = 0; j < 4; j++) for (let k = 0; k < L[j]; k++) await pg.click(`#y_t [data-i="${i}"][data-j="${j}"]`);
  assert.equal(await fait('cyclage'), true); await aller(pg, 'gradients', 700);
  await pg.click('#g_m [data-m=choix]'); await pg.click('#g_h'); assert.equal(await fait('gradients'), false); await pg.fill('#g_r', '0.25'); assert.equal(await fait('gradients'), true); await pg.context().close();
});

await browser.close(); server.close();
console.log(`\n${n} tests réussis${echecs ? `, ${echecs} en échec` : ''}`);
if (echecs) process.exit(1);
